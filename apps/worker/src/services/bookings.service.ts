import {
  addDays,
  assertPermission,
  nowIso,
  type AvailabilityWindowDto,
  type BookingDto,
  type BookingStatus,
  type FacilityBlockDto,
  type FacilityDto,
  type FacilityScheduleRuleDto,
} from "@vwg/shared";
import { AppError, newId, type Env } from "../lib/env";

const TZ = "Asia/Bangkok";

export type AvailabilityQuery = {
  fromDate?: string;
  toDate?: string;
  facilityId?: string;
};

export async function listFacilities(env: Env, publicOnly = false): Promise<FacilityDto[]> {
  const sql = publicOnly
    ? `SELECT * FROM facilities WHERE active = 1 ORDER BY sort_order ASC`
    : `SELECT * FROM facilities ORDER BY sort_order ASC`;
  const { results } = await env.DB.prepare(sql).all();
  return (results ?? []).map(mapFacility);
}

function mapFacility(row: Record<string, unknown>): FacilityDto {
  return {
    id: String(row.id),
    name: String(row.name),
    description: row.description ? String(row.description) : null,
    active: !!row.active,
    capacity: Number(row.capacity ?? 1),
  };
}

export async function listScheduleRules(
  env: Env,
  facilityId?: string,
): Promise<FacilityScheduleRuleDto[]> {
  const sql = facilityId
    ? `SELECT * FROM facility_schedule_rules WHERE facility_id = ? ORDER BY day_of_week, start_time`
    : `SELECT * FROM facility_schedule_rules ORDER BY facility_id, day_of_week, start_time`;
  const stmt = env.DB.prepare(sql);
  const { results } = facilityId ? await stmt.bind(facilityId).all() : await stmt.all();
  return (results ?? []).map(mapRule);
}

function mapRule(row: Record<string, unknown>): FacilityScheduleRuleDto {
  return {
    id: String(row.id),
    facilityId: String(row.facility_id),
    dayOfWeek: Number(row.day_of_week),
    startTime: String(row.start_time),
    endTime: String(row.end_time),
    label: row.label ? String(row.label) : null,
  };
}

export async function upsertScheduleRules(
  env: Env,
  facilityId: string,
  rules: { dayOfWeek: number; startTime: string; endTime: string; label?: string }[],
  actorRole: string,
): Promise<FacilityScheduleRuleDto[]> {
  assertPermission(actorRole, "booking", "create");
  const ts = nowIso();
  await env.DB.prepare(`DELETE FROM facility_schedule_rules WHERE facility_id = ?`)
    .bind(facilityId)
    .run();

  for (const rule of rules) {
    await env.DB.prepare(
      `INSERT INTO facility_schedule_rules (id, facility_id, day_of_week, start_time, end_time, label, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        newId("rule"),
        facilityId,
        rule.dayOfWeek,
        rule.startTime,
        rule.endTime,
        rule.label ?? null,
        ts,
        ts,
      )
      .run();
  }
  return listScheduleRules(env, facilityId);
}

export async function listBlocks(
  env: Env,
  query: { fromDate?: string; toDate?: string; facilityId?: string } = {},
): Promise<FacilityBlockDto[]> {
  const conditions: string[] = [];
  const binds: string[] = [];

  if (query.fromDate) {
    conditions.push("b.block_date >= ?");
    binds.push(query.fromDate);
  }
  if (query.toDate) {
    conditions.push("b.block_date <= ?");
    binds.push(query.toDate);
  }
  if (query.facilityId) {
    conditions.push("b.facility_id = ?");
    binds.push(query.facilityId);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const sql = `
    SELECT b.*, f.name as facility_name
    FROM facility_blocks b
    JOIN facilities f ON f.id = b.facility_id
    ${where}
    ORDER BY b.block_date ASC, b.start_time ASC
    LIMIT 100`;

  const stmt = env.DB.prepare(sql);
  const { results } =
    binds.length > 0 ? await stmt.bind(...binds).all() : await stmt.all();
  return (results ?? []).map(mapBlock);
}

function mapBlock(row: Record<string, unknown>): FacilityBlockDto {
  return {
    id: String(row.id),
    facilityId: String(row.facility_id),
    facilityName: row.facility_name ? String(row.facility_name) : undefined,
    blockDate: String(row.block_date),
    startTime: row.start_time ? String(row.start_time) : null,
    endTime: row.end_time ? String(row.end_time) : null,
    reason: row.reason ? String(row.reason) : null,
  };
}

export async function createBlock(
  env: Env,
  input: {
    facilityId: string;
    blockDate: string;
    startTime?: string | null;
    endTime?: string | null;
    reason?: string;
  },
  actorRole: string,
): Promise<FacilityBlockDto> {
  assertPermission(actorRole, "booking", "create");
  const id = newId("block");
  const ts = nowIso();
  await env.DB.prepare(
    `INSERT INTO facility_blocks (id, facility_id, block_date, start_time, end_time, reason, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      id,
      input.facilityId,
      input.blockDate,
      input.startTime ?? null,
      input.endTime ?? null,
      input.reason?.trim() || null,
      ts,
      ts,
    )
    .run();
  const blocks = await listBlocks(env, { facilityId: input.facilityId });
  return blocks.find((b) => b.id === id)!;
}

export async function deleteBlock(
  env: Env,
  id: string,
  actorRole: string,
): Promise<void> {
  assertPermission(actorRole, "booking", "delete");
  await env.DB.prepare(`DELETE FROM facility_blocks WHERE id = ?`).bind(id).run();
}

export async function getAvailability(
  env: Env,
  query: AvailabilityQuery,
): Promise<AvailabilityWindowDto[]> {
  const facilities = await listFacilities(env, true);
  const targetFacilities = query.facilityId
    ? facilities.filter((f) => f.id === query.facilityId)
    : facilities;

  if (!targetFacilities.length) return [];

  const fromDate = query.fromDate ?? businessDateLocal();
  const toDate = query.toDate ?? addDays(fromDate, 13);

  const allRules = await listScheduleRules(env);
  const allBlocks = await listBlocks(env, { fromDate, toDate, facilityId: query.facilityId });
  const activeBookings = await listActiveBookingsInRange(env, fromDate, toDate, query.facilityId);

  const windows: AvailabilityWindowDto[] = [];

  for (const facility of targetFacilities) {
    const rules = allRules.filter((r) => r.facilityId === facility.id);
    const blocks = allBlocks.filter((b) => b.facilityId === facility.id);
    const bookings = activeBookings.filter((b) => b.facilityId === facility.id);

    let date = fromDate;
    while (date <= toDate) {
      const dow = dayOfWeekBangkok(date);
      const dayRules = rules.filter((r) => r.dayOfWeek === dow);

      for (const rule of dayRules) {
        const blocked = isBlocked(blocks, date, rule.startTime, rule.endTime);
        const bookedCount = countOverlappingBookings(
          bookings,
          date,
          rule.startTime,
          rule.endTime,
        );
        windows.push({
          facilityId: facility.id,
          facilityName: facility.name,
          slotDate: date,
          startTime: rule.startTime,
          endTime: rule.endTime,
          label: rule.label,
          available: !blocked && bookedCount < facility.capacity,
          bookedCount,
          capacity: facility.capacity,
        });
      }
      date = addDays(date, 1);
    }
  }

  return windows.sort((a, b) =>
    a.slotDate === b.slotDate
      ? a.startTime.localeCompare(b.startTime)
      : a.slotDate.localeCompare(b.slotDate),
  );
}

async function listActiveBookingsInRange(
  env: Env,
  fromDate: string,
  toDate: string,
  facilityId?: string,
): Promise<
  { facilityId: string; slotDate: string; startTime: string; endTime: string }[]
> {
  const sql = facilityId
    ? `SELECT facility_id, slot_date, start_time, end_time FROM bookings
       WHERE facility_id = ? AND slot_date >= ? AND slot_date <= ? AND status IN ('pending','approved')`
    : `SELECT facility_id, slot_date, start_time, end_time FROM bookings
       WHERE slot_date >= ? AND slot_date <= ? AND status IN ('pending','approved')`;
  const stmt = env.DB.prepare(sql);
  const { results } = facilityId
    ? await stmt.bind(facilityId, fromDate, toDate).all()
    : await stmt.bind(fromDate, toDate).all();
  return (results ?? []).map((r) => ({
    facilityId: String(r.facility_id),
    slotDate: String(r.slot_date),
    startTime: String(r.start_time),
    endTime: String(r.end_time),
  }));
}

function isBlocked(
  blocks: FacilityBlockDto[],
  date: string,
  startTime: string,
  endTime: string,
): boolean {
  return blocks.some((b) => {
    if (b.blockDate !== date) return false;
    if (!b.startTime || !b.endTime) return true;
    return timesOverlap(startTime, endTime, b.startTime, b.endTime);
  });
}

function countOverlappingBookings(
  bookings: { slotDate: string; startTime: string; endTime: string }[],
  date: string,
  startTime: string,
  endTime: string,
): number {
  return bookings.filter(
    (b) =>
      b.slotDate === date && timesOverlap(startTime, endTime, b.startTime, b.endTime),
  ).length;
}

function timesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return aStart < bEnd && bStart < aEnd;
}

function dayOfWeekBangkok(dateStr: string): number {
  const d = new Date(`${dateStr}T12:00:00+07:00`);
  return d.getUTCDay();
}

function businessDateLocal(from = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(from);
}

export async function listBookings(
  env: Env,
  status?: BookingStatus,
): Promise<BookingDto[]> {
  const sql = status
    ? `SELECT b.*, f.name as facility_name
       FROM bookings b
       JOIN facilities f ON f.id = b.facility_id
       WHERE b.status = ?
       ORDER BY b.created_at DESC LIMIT 100`
    : `SELECT b.*, f.name as facility_name
       FROM bookings b
       JOIN facilities f ON f.id = b.facility_id
       ORDER BY b.created_at DESC LIMIT 100`;
  const stmt = env.DB.prepare(sql);
  const { results } = status ? await stmt.bind(status).all() : await stmt.all();
  return (results ?? []).map(mapBooking);
}

export async function listBookingsByLineUser(
  env: Env,
  lineUserId: string,
): Promise<BookingDto[]> {
  const { results } = await env.DB.prepare(
    `SELECT b.*, f.name as facility_name
     FROM bookings b
     JOIN facilities f ON f.id = b.facility_id
     WHERE b.line_user_id = ?
     ORDER BY b.slot_date DESC, b.start_time DESC
     LIMIT 20`,
  )
    .bind(lineUserId)
    .all();
  return (results ?? []).map(mapBooking);
}

function mapBooking(row: Record<string, unknown>): BookingDto {
  return {
    id: String(row.id),
    facilityId: String(row.facility_id),
    facilityName: String(row.facility_name),
    slotDate: String(row.slot_date),
    startTime: String(row.start_time),
    endTime: String(row.end_time),
    houseNo: String(row.house_no),
    lineUserId: row.line_user_id ? String(row.line_user_id) : null,
    lineDisplayName: row.line_display_name ? String(row.line_display_name) : null,
    status: row.status as BookingStatus,
    note: row.note ? String(row.note) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export async function createBooking(
  env: Env,
  input: {
    facilityId: string;
    slotDate: string;
    startTime: string;
    endTime: string;
    houseNo: string;
    note?: string;
    lineUserId?: string;
    lineDisplayName?: string;
  },
): Promise<BookingDto> {
  const facility = await env.DB.prepare(`SELECT * FROM facilities WHERE id = ? AND active = 1`)
    .bind(input.facilityId)
    .first<Record<string, unknown>>();
  if (!facility) throw new AppError("ไม่พบพื้นที่นี้", 404);

  const availability = await getAvailability(env, {
    facilityId: input.facilityId,
    fromDate: input.slotDate,
    toDate: input.slotDate,
  });

  const window = availability.find(
    (w) =>
      w.startTime === input.startTime &&
      w.endTime === input.endTime &&
      w.slotDate === input.slotDate,
  );

  if (!window) {
    throw new AppError("ช่วงเวลานี้ไม่อยู่ในตารางเปิด", 400);
  }
  if (!window.available) {
    throw new AppError("ช่วงเวลานี้ไม่ว่างหรือถูกปิด", 409);
  }

  const id = newId("bk");
  const ts = nowIso();
  await env.DB.prepare(
    `INSERT INTO bookings (id, facility_id, slot_date, start_time, end_time, house_no, line_user_id, line_display_name, status, note, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?)`,
  )
    .bind(
      id,
      input.facilityId,
      input.slotDate,
      input.startTime,
      input.endTime,
      input.houseNo.trim(),
      input.lineUserId ?? null,
      input.lineDisplayName ?? null,
      input.note?.trim() || null,
      ts,
      ts,
    )
    .run();

  return mapBooking({
    id,
    facility_id: input.facilityId,
    facility_name: facility.name,
    slot_date: input.slotDate,
    start_time: input.startTime,
    end_time: input.endTime,
    house_no: input.houseNo,
    line_user_id: input.lineUserId ?? null,
    line_display_name: input.lineDisplayName ?? null,
    status: "pending",
    note: input.note ?? null,
    created_at: ts,
    updated_at: ts,
  });
}

export async function updateBookingStatus(
  env: Env,
  id: string,
  status: BookingStatus,
  actorRole: string,
): Promise<BookingDto> {
  assertPermission(actorRole, "booking", "update");
  const existing = await env.DB.prepare(
    `SELECT b.*, f.name as facility_name
     FROM bookings b
     JOIN facilities f ON f.id = b.facility_id WHERE b.id = ?`,
  )
    .bind(id)
    .first();
  if (!existing) throw new AppError("ไม่พบการจอง", 404);
  const ts = nowIso();
  await env.DB.prepare(`UPDATE bookings SET status = ?, updated_at = ? WHERE id = ?`)
    .bind(status, ts, id)
    .run();
  return mapBooking({ ...existing, status, updated_at: ts });
}

export function countPendingBookings(bookings: BookingDto[]): number {
  return bookings.filter((b) => b.status === "pending").length;
}
