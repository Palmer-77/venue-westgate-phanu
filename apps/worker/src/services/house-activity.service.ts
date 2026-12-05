import { formatThaiDayMonth, formatTimeRange, type HouseActivityDto } from "@vwg/shared";
import type { Env } from "../lib/env";

export async function listHouseActivity(
  env: Env,
  houseNo: string,
): Promise<HouseActivityDto[]> {
  const [bookings, repairs] = await Promise.all([
    env.DB.prepare(
      `SELECT b.*, f.name AS facility_name FROM bookings b
       JOIN facilities f ON f.id = b.facility_id
       WHERE b.house_no = ? ORDER BY b.created_at DESC LIMIT 100`,
    ).bind(houseNo).all<Record<string, unknown>>(),
    env.DB.prepare(
      `SELECT t.*, c.name AS category_name FROM repair_tickets t
       JOIN repair_categories c ON c.id = t.category_id
       WHERE t.house_no = ? ORDER BY t.created_at DESC LIMIT 100`,
    ).bind(houseNo).all<Record<string, unknown>>(),
  ]);

  const bookingItems: HouseActivityDto[] = (bookings.results ?? []).map((row) => ({
    id: String(row.id),
    kind: "booking",
    title: String(row.facility_name),
    description: `${formatThaiDayMonth(String(row.slot_date))} · ${formatTimeRange(String(row.start_time), String(row.end_time))}${row.note ? ` · ${String(row.note)}` : ""}`,
    status: row.status as HouseActivityDto["status"],
    houseNo: String(row.house_no),
    lineUserId: row.line_user_id ? String(row.line_user_id) : null,
    lineDisplayName: row.line_display_name ? String(row.line_display_name) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  }));
  const repairItems: HouseActivityDto[] = (repairs.results ?? []).map((row) => ({
    id: String(row.id),
    kind: "repair",
    title: String(row.category_name),
    description: String(row.description),
    status: row.status as HouseActivityDto["status"],
    houseNo: String(row.house_no),
    lineUserId: row.line_user_id ? String(row.line_user_id) : null,
    lineDisplayName: row.line_display_name ? String(row.line_display_name) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  }));

  return [...bookingItems, ...repairItems]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 100);
}
