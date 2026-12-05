import { Hono } from "hono";
import { cors } from "hono/cors";
import { z, ZodError } from "zod";
import { AppError, type Env, type Variables } from "./lib/env";
import { verifyPassword } from "./lib/password";
import { requirePermission, verifyLineIdToken } from "./lib/permissions";
import {
  createCmsSessionPayload,
  createLiffSessionPayload,
  readCookie,
  sessionCookieHeader,
  signSession,
  verifySession,
} from "./lib/session";
import {
  getFinanceDocumentFile,
  listFinanceDocuments,
  uploadFinanceDocument,
} from "./services/finance-documents.service";
import {
  createAnnouncement,
  deleteAnnouncement,
  deleteContact,
  listAnnouncements,
  listContacts,
  updateAnnouncement,
  upsertContact,
} from "./services/content.service";
import {
  createRepairTicket,
  listRepairCategories,
  listRepairTickets,
  updateRepairTicket,
} from "./services/repairs.service";
import {
  createBlock,
  createBooking,
  deleteBlock,
  getAvailability,
  listBlocks,
  listBookings,
  listBookingsByHouse,
  listFacilities,
  listScheduleRules,
  updateBookingStatus,
  upsertScheduleRules,
} from "./services/bookings.service";
import {
  createUser,
  deleteUser,
  getUserById,
  listUsers,
  resetUserPassword,
  updateUser,
} from "./services/users.service";
import {
  getMemberByLineUser,
  registerResident,
  requireApprovedMember,
  listMembers,
  updateMemberStatus,
} from "./services/residents.service";
import { listHouseActivity } from "./services/house-activity.service";
import { getDashboardSummary } from "./services/dashboard.service";
import { nowIso } from "@vwg/shared";

const app = new Hono<{ Bindings: Env; Variables: Variables }>();
const api = new Hono<{ Bindings: Env; Variables: Variables }>();

const PUBLIC_GET = new Set([
  "/health",
  "/auth/me",
  "/public/finance/documents",
  "/public/announcements",
  "/public/contacts",
  "/public/repair-categories",
  "/public/facilities",
  "/public/availability",
]);

api.use("*", async (c, next) => {
  await next();
  c.header("Cache-Control", "private, no-store, no-cache, must-revalidate");
});

app.use(
  "/api/*",
  cors({
    origin: (origin) => origin || "*",
    credentials: true,
  }),
);

api.onError((err, c) => {
  if (err instanceof AppError) {
    return c.json({ error: err.message }, err.status as 400);
  }
  if (err instanceof ZodError) {
    return c.json({ error: "ข้อมูลไม่ถูกต้อง" }, 400);
  }
  console.error(err);
  return c.json({ error: "เกิดข้อผิดพลาดภายในระบบ" }, 500);
});

api.get("/health", (c) => c.json({ ok: true }));

// --- Auth ---
api.post("/auth/login", async (c) => {
  const body = z
    .object({ username: z.string().min(1), password: z.string().min(1) })
    .parse(await c.req.json());

  const user = await c.env.DB.prepare(
    `SELECT id, name, username, password_hash, role, active FROM users WHERE username = ?`,
  )
    .bind(body.username.trim())
    .first<{
      id: string;
      name: string;
      username: string;
      password_hash: string;
      role: string;
      active: number;
    }>();

  if (!user || !user.active) {
    throw new AppError("ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง", 401);
  }
  const ok = await verifyPassword(body.password, user.password_hash);
  if (!ok) throw new AppError("ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง", 401);

  const payload = createCmsSessionPayload(user);
  const token = await signSession(payload, c.env.SESSION_SECRET);
  c.header("Set-Cookie", sessionCookieHeader(token, "cms"));
  return c.json({
    user: { id: user.id, name: user.name, username: user.username, role: user.role },
  });
});

api.post("/auth/liff", async (c) => {
  const body = z.object({ idToken: z.string().min(1) }).parse(await c.req.json());
  const channelId = c.env.LINE_CHANNEL_ID;
  if (!channelId) {
    throw new AppError("LINE ยังไม่ได้ตั้งค่า", 503);
  }
  const profile = await verifyLineIdToken(body.idToken, channelId);
  const ts = nowIso();
  await c.env.DB.prepare(
    `INSERT INTO liff_sessions (line_user_id, display_name, picture_url, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(line_user_id) DO UPDATE SET display_name = excluded.display_name, picture_url = excluded.picture_url, updated_at = excluded.updated_at`,
  )
    .bind(profile.sub, profile.name, profile.picture ?? null, ts)
    .run();

  const payload = createLiffSessionPayload({
    lineUserId: profile.sub,
    displayName: profile.name,
  });
  const token = await signSession(payload, c.env.SESSION_SECRET);
  c.header("Set-Cookie", sessionCookieHeader(token, "liff"));
  return c.json({
    user: {
      lineUserId: profile.sub,
      displayName: profile.name,
      pictureUrl: profile.picture ?? null,
    },
  });
});

api.post("/auth/logout", async (c) => {
  c.header("Set-Cookie", sessionCookieHeader("", "cms", true));
  c.header("Set-Cookie", sessionCookieHeader("", "liff", true), { append: true });
  return c.json({ ok: true });
});

api.get("/auth/me", async (c) => {
  const cmsToken = readCookie(c.req.header("Cookie"), "cms");
  if (cmsToken) {
    const session = await verifySession(cmsToken, c.env.SESSION_SECRET);
    if (session?.sessionType === "cms") {
      const user = await getUserById(c.env, session.sub);
      if (user?.active) {
        return c.json({ user, sessionType: "cms" });
      }
    }
  }
  const liffToken = readCookie(c.req.header("Cookie"), "liff");
  if (liffToken) {
    const session = await verifySession(liffToken, c.env.SESSION_SECRET);
    if (session?.sessionType === "liff") {
      return c.json({
        user: {
          lineUserId: session.sub,
          displayName: session.name,
        },
        sessionType: "liff",
      });
    }
  }
  return c.json({ user: null, sessionType: null });
});

api.use("*", async (c, next) => {
  const path = c.req.path.replace(/^\/api/, "") || "/";
  if (
    path.endsWith("/auth/login") ||
    path.endsWith("/auth/liff") ||
    path.endsWith("/auth/logout") ||
    path.endsWith("/auth/me") ||
    path.endsWith("/health") ||
    PUBLIC_GET.has(path)
  ) {
    return next();
  }

  const cmsToken = readCookie(c.req.header("Cookie"), "cms");

  if (path.startsWith("/liff/") || path.startsWith("/public/")) {
    const needsLiff =
      path.includes("/repairs") ||
      path.includes("/bookings") ||
      path.includes("/resident") ||
      path.includes("/house/activity");
    if (needsLiff) {
      const liffToken = readCookie(c.req.header("Cookie"), "liff");
      if (liffToken) {
        const session = await verifySession(liffToken, c.env.SESSION_SECRET);
        if (session?.sessionType === "liff") {
          c.set("userId", session.sub);
          c.set("userName", session.name);
          c.set("userRole", "resident");
          c.set("sessionType", "liff");
          c.set("lineUserId", session.sub);
          c.set("lineDisplayName", session.name);
        }
      } else if (!c.env.LINE_CHANNEL_ID) {
        c.set("userId", "dev_resident");
        c.set("userName", "Dev Resident");
        c.set("userRole", "resident");
        c.set("sessionType", "liff");
        c.set("lineUserId", "dev_resident");
        c.set("lineDisplayName", "Dev Resident");
      } else {
        throw new AppError("กรุณาเข้าสู่ระบบ LINE", 401);
      }
    }
    return next();
  }

  if (!cmsToken) throw new AppError("กรุณาเข้าสู่ระบบ", 401);
  const session = await verifySession(cmsToken, c.env.SESSION_SECRET);
  if (!session || session.sessionType !== "cms") {
    throw new AppError("กรุณาเข้าสู่ระบบ", 401);
  }
  const user = await getUserById(c.env, session.sub);
  if (!user?.active) throw new AppError("บัญชีนี้ถูกปิดใช้งานหรือไม่มีอยู่แล้ว", 401);
  c.set("userId", user.id);
  c.set("userName", user.name);
  c.set("userRole", user.role);
  c.set("sessionType", "cms");
  await next();
});

// --- Public LIFF reads ---
api.get("/public/finance/documents", async (c) =>
  c.json({ documents: await listFinanceDocuments(c.env) }),
);
api.get("/public/finance/documents/:id/file", async (c) => {
  const result = await getFinanceDocumentFile(c.env, c.req.param("id"));
  if (!result) throw new AppError("ไม่พบเอกสาร PDF", 404);
  const safeFilename = result.fileName.replace(/[\r\n"\\]/g, "_");
  const encodedFilename = encodeURIComponent(result.fileName);
  return new Response(result.object.body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${safeFilename}"; filename*=UTF-8''${encodedFilename}`,
      "Cache-Control": "public, max-age=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
});
api.get("/public/announcements", async (c) =>
  c.json({ announcements: await listAnnouncements(c.env, true) }),
);
api.get("/public/contacts", async (c) =>
  c.json({ contacts: await listContacts(c.env, true) }),
);
api.get("/public/repair-categories", async (c) =>
  c.json({ categories: await listRepairCategories(c.env, true) }),
);
api.get("/public/facilities", async (c) =>
  c.json({ facilities: await listFacilities(c.env, true) }),
);
api.get("/public/availability", async (c) => {
  const from = c.req.query("from") ?? undefined;
  const to = c.req.query("to") ?? undefined;
  const facilityId = c.req.query("facilityId") ?? undefined;
  return c.json({
    windows: await getAvailability(c.env, { fromDate: from, toDate: to, facilityId }),
  });
});

// --- LIFF resident ---
api.get("/liff/resident/me", async (c) => {
  const lineUserId = c.get("lineUserId");
  if (!lineUserId) throw new AppError("กรุณาเข้าสู่ระบบ LINE", 401);
  const member = await getMemberByLineUser(c.env, lineUserId);
  return c.json({ member });
});

api.post("/liff/resident/register", async (c) => {
  const lineUserId = c.get("lineUserId");
  const lineDisplayName = c.get("lineDisplayName");
  if (!lineUserId) throw new AppError("กรุณาเข้าสู่ระบบ LINE", 401);
  const body = z
    .object({
      houseNo: z.string().min(1),
      residentName: z.string().min(1),
    })
    .parse(await c.req.json());
  const member = await registerResident(c.env, {
    lineUserId,
    displayName: lineDisplayName ?? "ลูกบ้าน",
    houseNo: body.houseNo,
    residentName: body.residentName,
  });
  return c.json({ member }, 201);
});

// --- LIFF writes ---
api.post("/liff/repairs", async (c) => {
  const lineUserId = c.get("lineUserId");
  if (!lineUserId) throw new AppError("กรุณาเข้าสู่ระบบ LINE", 401);
  const { houseNo } = await requireApprovedMember(c.env, lineUserId);
  const body = z
    .object({
      categoryId: z.string(),
      description: z.string().min(1),
      imageKeys: z.array(z.string()).optional(),
    })
    .parse(await c.req.json());
  const ticket = await createRepairTicket(c.env, {
    ...body,
    houseNo,
    lineUserId,
    lineDisplayName: c.get("lineDisplayName"),
  });
  return c.json({ ticket }, 201);
});

api.post("/liff/bookings", async (c) => {
  const lineUserId = c.get("lineUserId");
  if (!lineUserId) throw new AppError("กรุณาเข้าสู่ระบบ LINE", 401);
  const { houseNo } = await requireApprovedMember(c.env, lineUserId);
  const body = z
    .object({
      facilityId: z.string(),
      slotDate: z.string(),
      startTime: z.string(),
      endTime: z.string(),
      note: z.string().optional(),
    })
    .parse(await c.req.json());
  const booking = await createBooking(c.env, {
    ...body,
    houseNo,
    lineUserId,
    lineDisplayName: c.get("lineDisplayName"),
  });
  return c.json({ booking }, 201);
});

api.get("/liff/bookings/mine", async (c) => {
  const lineUserId = c.get("lineUserId");
  if (!lineUserId) throw new AppError("กรุณาเข้าสู่ระบบ LINE", 401);
  const { houseNo } = await requireApprovedMember(c.env, lineUserId);
  return c.json({ bookings: await listBookingsByHouse(c.env, houseNo) });
});

api.get("/liff/house/activity", async (c) => {
  const lineUserId = c.get("lineUserId");
  if (!lineUserId) throw new AppError("กรุณาเข้าสู่ระบบ LINE", 401);
  const { houseNo } = await requireApprovedMember(c.env, lineUserId);
  return c.json({ activities: await listHouseActivity(c.env, houseNo) });
});

// --- CMS Dashboard ---
api.get("/dashboard", async (c) => {
  if (c.get("sessionType") !== "cms") {
    throw new AppError("กรุณาเข้าสู่ระบบ", 401);
  }
  return c.json({
    summary: await getDashboardSummary(c.env, c.get("userRole")),
  });
});

// --- CMS Finance ---
api.get("/finance/documents", async (c) => {
  requirePermission(c.get("userRole"), "finance", "read");
  return c.json({ documents: await listFinanceDocuments(c.env, true) });
});

api.post("/finance/documents", async (c) => {
  requirePermission(c.get("userRole"), "finance", "create");
  const form = await c.req.parseBody();
  const file = form.file;
  if (!file || typeof file === "string" || !(file instanceof File)) {
    throw new AppError("กรุณาเลือกไฟล์ PDF", 400);
  }
  const title = form.title;
  const periodLabel = form.periodLabel;
  const document = await uploadFinanceDocument(
    c.env,
    {
      file,
      title: typeof title === "string" ? title : undefined,
      periodLabel: typeof periodLabel === "string" ? periodLabel : undefined,
    },
    c.get("userId"),
    c.get("userRole"),
  );
  return c.json({ document }, 201);
});

// --- CMS Content ---
api.get("/announcements", async (c) => {
  requirePermission(c.get("userRole"), "announcements", "read");
  return c.json({ announcements: await listAnnouncements(c.env) });
});
api.post("/announcements", async (c) => {
  const body = z
    .object({
      title: z.string().min(1),
      body: z.string().min(1),
      pinned: z.boolean().optional(),
      publish: z.boolean().optional(),
      lineBroadcast: z.boolean().optional(),
    })
    .parse(await c.req.json());
  const result = await createAnnouncement(c.env, body, c.get("userRole"));
  return c.json(result, 201);
});
api.patch("/announcements/:id", async (c) => {
  const body = z
    .object({
      title: z.string().min(1).optional(),
      body: z.string().min(1).optional(),
      pinned: z.boolean().optional(),
      publish: z.boolean().optional(),
      lineBroadcast: z.boolean().optional(),
    })
    .parse(await c.req.json());
  const result = await updateAnnouncement(c.env, c.req.param("id"), body, c.get("userRole"));
  return c.json(result);
});
api.delete("/announcements/:id", async (c) => {
  await deleteAnnouncement(c.env, c.req.param("id"), c.get("userRole"));
  return c.json({ ok: true });
});

api.get("/contacts", async (c) => {
  requirePermission(c.get("userRole"), "contacts", "read");
  return c.json({ contacts: await listContacts(c.env) });
});
api.put("/contacts/:id", async (c) => {
  const body = z
    .object({
      name: z.string(),
      roleLabel: z.string(),
      phone: z.string().nullable().optional(),
      lineUrl: z.string().nullable().optional(),
      sortOrder: z.number(),
      active: z.boolean(),
    })
    .parse(await c.req.json());
  const contact = await upsertContact(
    c.env,
    { ...body, id: c.req.param("id") },
    c.get("userRole"),
  );
  return c.json({ contact });
});
api.delete("/contacts/:id", async (c) => {
  await deleteContact(c.env, c.req.param("id"), c.get("userRole"));
  return c.json({ ok: true });
});

// --- CMS Residents ---
api.get("/residents", async (c) => {
  requirePermission(c.get("userRole"), "residents", "read");
  const status = c.req.query("status") as
    | "pending"
    | "approved"
    | "rejected"
    | undefined;
  return c.json({ members: await listMembers(c.env, { status }) });
});
api.patch("/residents/:id", async (c) => {
  const body = z
    .object({
      status: z.enum(["approved", "rejected"]),
      adminNote: z.string().optional(),
    })
    .parse(await c.req.json());
  const member = await updateMemberStatus(
    c.env,
    c.req.param("id"),
    body.status,
    c.get("userRole"),
    { adminNote: body.adminNote, reviewedBy: c.get("userId") },
  );
  return c.json({ member });
});

// --- CMS Repairs ---
api.get("/repairs", async (c) => {
  requirePermission(c.get("userRole"), "repairs", "read");
  return c.json({ tickets: await listRepairTickets(c.env) });
});
api.patch("/repairs/:id", async (c) => {
  const body = z
    .object({
      status: z.enum(["open", "in_progress", "resolved", "closed"]).optional(),
      adminNote: z.string().optional(),
    })
    .parse(await c.req.json());
  const ticket = await updateRepairTicket(
    c.env,
    c.req.param("id"),
    body,
    c.get("userRole"),
  );
  return c.json({ ticket });
});

// --- CMS Booking ---
api.get("/facilities", async (c) => {
  requirePermission(c.get("userRole"), "booking", "read");
  return c.json({ facilities: await listFacilities(c.env) });
});
api.get("/schedule-rules", async (c) => {
  requirePermission(c.get("userRole"), "booking", "read");
  const facilityId = c.req.query("facilityId") ?? undefined;
  return c.json({ rules: await listScheduleRules(c.env, facilityId) });
});
api.put("/schedule-rules", async (c) => {
  const body = z
    .object({
      facilityId: z.string(),
      rules: z.array(
        z.object({
          dayOfWeek: z.number().int().min(0).max(6),
          startTime: z.string(),
          endTime: z.string(),
          label: z.string().optional(),
        }),
      ),
    })
    .parse(await c.req.json());
  const rules = await upsertScheduleRules(
    c.env,
    body.facilityId,
    body.rules,
    c.get("userRole"),
  );
  return c.json({ rules });
});
api.get("/blocks", async (c) => {
  requirePermission(c.get("userRole"), "booking", "read");
  const from = c.req.query("from") ?? undefined;
  const to = c.req.query("to") ?? undefined;
  const facilityId = c.req.query("facilityId") ?? undefined;
  return c.json({ blocks: await listBlocks(c.env, { fromDate: from, toDate: to, facilityId }) });
});
api.post("/blocks", async (c) => {
  const body = z
    .object({
      facilityId: z.string(),
      blockDate: z.string(),
      startTime: z.string().nullable().optional(),
      endTime: z.string().nullable().optional(),
      reason: z.string().optional(),
    })
    .parse(await c.req.json());
  const block = await createBlock(c.env, body, c.get("userRole"));
  return c.json({ block }, 201);
});
api.delete("/blocks/:id", async (c) => {
  await deleteBlock(c.env, c.req.param("id"), c.get("userRole"));
  return c.json({ ok: true });
});
api.get("/availability", async (c) => {
  requirePermission(c.get("userRole"), "booking", "read");
  const from = c.req.query("from") ?? undefined;
  const to = c.req.query("to") ?? undefined;
  const facilityId = c.req.query("facilityId") ?? undefined;
  return c.json({
    windows: await getAvailability(c.env, { fromDate: from, toDate: to, facilityId }),
  });
});
api.get("/bookings", async (c) => {
  requirePermission(c.get("userRole"), "booking", "read");
  const status = c.req.query("status") as
    | "pending"
    | "approved"
    | "rejected"
    | "cancelled"
    | undefined;
  return c.json({ bookings: await listBookings(c.env, status) });
});
api.patch("/bookings/:id", async (c) => {
  const body = z
    .object({ status: z.enum(["pending", "approved", "rejected", "cancelled"]) })
    .parse(await c.req.json());
  const booking = await updateBookingStatus(
    c.env,
    c.req.param("id"),
    body.status,
    c.get("userRole"),
  );
  return c.json({ booking });
});

// --- CMS Users ---
api.get("/users", async (c) => {
  requirePermission(c.get("userRole"), "users", "read");
  return c.json({ users: await listUsers(c.env, c.get("userRole")) });
});
api.post("/users", async (c) => {
  const body = z
    .object({
      name: z.string().min(1),
      username: z.string().min(1),
      password: z.string().min(4),
      role: z.enum([
        "super_admin",
        "committee",
        "finance_officer",
        "editor",
        "maintenance",
        "juristic",
      ]),
    })
    .parse(await c.req.json());
  const user = await createUser(c.env, { ...body, actorRole: c.get("userRole") });
  return c.json({ user }, 201);
});
api.patch("/users/:id", async (c) => {
  const body = z
    .object({
      name: z.string().trim().min(1).max(100).optional(),
      username: z.string().trim().min(1).max(80).optional(),
      role: z
        .enum([
          "super_admin",
          "committee",
          "finance_officer",
          "editor",
          "maintenance",
          "juristic",
        ])
        .optional(),
      active: z.boolean().optional(),
    })
    .parse(await c.req.json());
  const user = await updateUser(c.env, c.req.param("id"), {
    ...body,
    actorId: c.get("userId"),
    actorRole: c.get("userRole"),
  });
  if (user.id === c.get("userId")) {
    const token = await signSession(
      createCmsSessionPayload(user),
      c.env.SESSION_SECRET,
    );
    c.header("Set-Cookie", sessionCookieHeader(token, "cms"));
  }
  return c.json({ user });
});
api.post("/users/:id/password", async (c) => {
  const body = z.object({ password: z.string().min(4) }).parse(await c.req.json());
  await resetUserPassword(c.env, c.req.param("id"), body.password, c.get("userRole"));
  return c.json({ ok: true });
});
api.delete("/users/:id", async (c) => {
  await deleteUser(c.env, c.req.param("id"), c.get("userId"), c.get("userRole"));
  return c.json({ ok: true });
});

app.route("/api", api);

app.all("*", async (c) => c.env.ASSETS.fetch(c.req.raw));

export default app;
