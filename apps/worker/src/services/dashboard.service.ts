import { nowIso, type DashboardSummaryDto } from "@vwg/shared";
import type { Env } from "../lib/env";

async function count(
  env: Env,
  sql: string,
  ...binds: (string | number)[]
): Promise<number> {
  const stmt = env.DB.prepare(sql);
  const row = binds.length
    ? await stmt.bind(...binds).first<{ count: number }>()
    : await stmt.first<{ count: number }>();
  return Number(row?.count ?? 0);
}

export async function getDashboardSummary(
  env: Env,
  viewerRole: string,
): Promise<DashboardSummaryDto> {
  const usersCountSql =
    viewerRole === "super_admin"
      ? `SELECT COUNT(*) AS count FROM users WHERE active = 1`
      : `SELECT COUNT(*) AS count FROM users WHERE active = 1 AND role != 'super_admin'`;

  const [
    residentsPending,
    residentsApproved,
    repairsOpen,
    repairsInProgress,
    repairsResolved,
    bookingsPending,
    bookingsApproved,
    financeDocuments,
    announcementsPublished,
    announcementsDraft,
    contactsActive,
    usersActive,
    pendingResidents,
    openRepairs,
    pendingBookings,
    latestDocuments,
    latestAnnouncements,
  ] = await Promise.all([
    count(env, `SELECT COUNT(*) AS count FROM house_members WHERE status = 'pending'`),
    count(env, `SELECT COUNT(*) AS count FROM house_members WHERE status = 'approved'`),
    count(env, `SELECT COUNT(*) AS count FROM repair_tickets WHERE status = 'open'`),
    count(env, `SELECT COUNT(*) AS count FROM repair_tickets WHERE status = 'in_progress'`),
    count(env, `SELECT COUNT(*) AS count FROM repair_tickets WHERE status = 'resolved'`),
    count(env, `SELECT COUNT(*) AS count FROM bookings WHERE status = 'pending'`),
    count(env, `SELECT COUNT(*) AS count FROM bookings WHERE status = 'approved'`),
    count(env, `SELECT COUNT(*) AS count FROM finance_documents`),
    count(
      env,
      `SELECT COUNT(*) AS count FROM announcements WHERE published_at IS NOT NULL`,
    ),
    count(
      env,
      `SELECT COUNT(*) AS count FROM announcements WHERE published_at IS NULL`,
    ),
    count(env, `SELECT COUNT(*) AS count FROM contacts WHERE active = 1`),
    count(env, usersCountSql),
    env.DB.prepare(
      `SELECT m.id, h.house_no, m.resident_name, m.display_name, m.created_at
       FROM house_members m
       JOIN houses h ON h.id = m.house_id
       WHERE m.status = 'pending'
       ORDER BY m.created_at DESC
       LIMIT 5`,
    ).all(),
    env.DB.prepare(
      `SELECT t.id, t.house_no, c.name AS category_name, t.description, t.status, t.created_at
       FROM repair_tickets t
       JOIN repair_categories c ON c.id = t.category_id
       WHERE t.status IN ('open', 'in_progress')
       ORDER BY t.created_at DESC
       LIMIT 5`,
    ).all(),
    env.DB.prepare(
      `SELECT b.id, b.house_no, f.name AS facility_name, b.slot_date, b.start_time, b.end_time, b.created_at
       FROM bookings b
       JOIN facilities f ON f.id = b.facility_id
       WHERE b.status = 'pending'
       ORDER BY b.created_at DESC
       LIMIT 5`,
    ).all(),
    env.DB.prepare(
      `SELECT id, title, period_label, uploaded_at
       FROM finance_documents
       ORDER BY uploaded_at DESC
       LIMIT 3`,
    ).all(),
    env.DB.prepare(
      `SELECT id, title, published_at, created_at
       FROM announcements
       ORDER BY COALESCE(published_at, created_at) DESC
       LIMIT 3`,
    ).all(),
  ]);

  const attentionTotal = residentsPending + repairsOpen + repairsInProgress + bookingsPending;

  return {
    generatedAt: nowIso(),
    attentionTotal,
    counts: {
      residentsPending,
      residentsApproved,
      repairsOpen,
      repairsInProgress,
      repairsResolved,
      bookingsPending,
      bookingsApproved,
      financeDocuments,
      announcementsPublished,
      announcementsDraft,
      contactsActive,
      usersActive,
    },
    recent: {
      pendingResidents: (pendingResidents.results ?? []).map((row) => ({
        id: String(row.id),
        houseNo: String(row.house_no),
        residentName: String(row.resident_name),
        displayName: String(row.display_name),
        createdAt: String(row.created_at),
      })),
      openRepairs: (openRepairs.results ?? []).map((row) => ({
        id: String(row.id),
        houseNo: String(row.house_no),
        categoryName: String(row.category_name),
        description: String(row.description),
        status: row.status as "open" | "in_progress",
        createdAt: String(row.created_at),
      })),
      pendingBookings: (pendingBookings.results ?? []).map((row) => ({
        id: String(row.id),
        houseNo: String(row.house_no),
        facilityName: String(row.facility_name),
        slotDate: String(row.slot_date),
        startTime: String(row.start_time),
        endTime: String(row.end_time),
        createdAt: String(row.created_at),
      })),
      latestDocuments: (latestDocuments.results ?? []).map((row) => ({
        id: String(row.id),
        title: String(row.title),
        periodLabel: row.period_label ? String(row.period_label) : null,
        uploadedAt: String(row.uploaded_at),
      })),
      latestAnnouncements: (latestAnnouncements.results ?? []).map((row) => ({
        id: String(row.id),
        title: String(row.title),
        publishedAt: row.published_at ? String(row.published_at) : null,
        createdAt: String(row.created_at),
      })),
    },
  };
}
