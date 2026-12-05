import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  CMS_ROLE_LABELS,
  can,
  type CmsRole,
  type DashboardSummaryDto,
  type ModuleKey,
} from "@vwg/shared";
import { useAuth } from "../../lib/auth";
import { api, ApiError } from "../../lib/api";
import { Button } from "../../components/ui/Button";

export function CmsLoginPage() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    try {
      await login(username, password);
      nav("/cms/dashboard");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "เข้าสู่ระบบไม่สำเร็จ");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid min-h-screen place-items-center px-4 py-8">
      <form
        onSubmit={onSubmit}
        className="surface-card w-full max-w-md p-6 md:p-8"
      >
        <img
          className="cms-login-logo mx-auto mb-4 block w-36"
          src="/brand/logo-main-transparent-vn.png"
          alt="Niti Venue Westgate — นิติบุคคลหมู่บ้านจัดสรร"
        />
        <h1 className="font-display text-2xl font-black">เข้าสู่ระบบ</h1>
        <p className="mt-2 text-sm text-[var(--color-muted)]">สำหรับกรรมการและนิติบุคคล</p>
        <label className="mb-1 mt-6 block text-xs font-bold text-[var(--color-muted)]">
          ชื่อผู้ใช้
        </label>
        <input
          className="mb-3 w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] px-3 py-3"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
        />
        <label className="mb-1 block text-xs font-bold text-[var(--color-muted)]">
          รหัสผ่าน
        </label>
        <input
          className="mb-4 w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] px-3 py-3"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
        />
        {error ? (
          <p className="mb-3 text-sm font-semibold text-[var(--color-deficit)]">{error}</p>
        ) : null}
        <Button variant="primary" className="w-full" disabled={pending}>
          {pending ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ"}
        </Button>
      </form>
    </div>
  );
}

type ModuleCard = {
  module: ModuleKey;
  title: string;
  to: string;
  primary: (summary: DashboardSummaryDto) => string;
  secondary: (summary: DashboardSummaryDto) => string;
  attention?: (summary: DashboardSummaryDto) => number;
};

const MODULE_CARDS: ModuleCard[] = [
  {
    module: "residents",
    title: "ลูกบ้าน",
    to: "/cms/residents",
    primary: (s) => `${s.counts.residentsPending}`,
    secondary: (s) => `รออนุมัติ · อนุมัติแล้ว ${s.counts.residentsApproved}`,
    attention: (s) => s.counts.residentsPending,
  },
  {
    module: "repairs",
    title: "แจ้งซ่อม",
    to: "/cms/repairs",
    primary: (s) => `${s.counts.repairsOpen + s.counts.repairsInProgress}`,
    secondary: (s) => `เปิด/กำลังทำ · เสร็จแล้ว ${s.counts.repairsResolved}`,
    attention: (s) => s.counts.repairsOpen + s.counts.repairsInProgress,
  },
  {
    module: "booking",
    title: "จองพื้นที่",
    to: "/cms/booking",
    primary: (s) => `${s.counts.bookingsPending}`,
    secondary: (s) => `รออนุมัติ · อนุมัติแล้ว ${s.counts.bookingsApproved}`,
    attention: (s) => s.counts.bookingsPending,
  },
  {
    module: "finance",
    title: "งบการเงิน",
    to: "/cms/finance",
    primary: (s) => `${s.counts.financeDocuments}`,
    secondary: () => "เอกสาร PDF ที่เผยแพร่",
  },
  {
    module: "announcements",
    title: "ประกาศ",
    to: "/cms/announcements",
    primary: (s) => `${s.counts.announcementsPublished}`,
    secondary: (s) => `เผยแพร่แล้ว · แบบร่าง ${s.counts.announcementsDraft}`,
  },
  {
    module: "contacts",
    title: "ติดต่อ",
    to: "/cms/contacts",
    primary: (s) => `${s.counts.contactsActive}`,
    secondary: () => "รายชื่อที่เปิดใช้งาน",
  },
  {
    module: "users",
    title: "ผู้ใช้ CMS",
    to: "/cms/users",
    primary: (s) => `${s.counts.usersActive}`,
    secondary: () => "บัญชีที่ใช้งานอยู่",
  },
];

function formatThaiDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatThaiDay(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value.includes("T") ? value : `${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function greetingForHour(hour: number) {
  if (hour < 12) return "สวัสดีตอนเช้า";
  if (hour < 17) return "สวัสดีตอนบ่าย";
  return "สวัสดีตอนเย็น";
}

export function CmsDashboardPage() {
  const { user } = useAuth();
  const role = user?.role as CmsRole | undefined;
  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => api.get<{ summary: DashboardSummaryDto }>("/dashboard"),
    refetchInterval: 60_000,
  });
  const summary = data?.summary;

  const visibleCards = useMemo(
    () => MODULE_CARDS.filter((card) => role && can(role, card.module, "read")),
    [role],
  );

  const attentionItems = useMemo(() => {
    if (!summary || !role) return [];
    const items: Array<{ label: string; count: number; to: string; hint: string }> = [];
    if (can(role, "residents", "read") && summary.counts.residentsPending > 0) {
      items.push({
        label: "คำขอลูกบ้านรออนุมัติ",
        count: summary.counts.residentsPending,
        to: "/cms/residents",
        hint: "ตรวจสอบและอนุมัติสมาชิก LINE",
      });
    }
    if (can(role, "repairs", "read") && summary.counts.repairsOpen + summary.counts.repairsInProgress > 0) {
      items.push({
        label: "งานแจ้งซ่อมที่ยังไม่ปิด",
        count: summary.counts.repairsOpen + summary.counts.repairsInProgress,
        to: "/cms/repairs",
        hint: `เปิด ${summary.counts.repairsOpen} · กำลังทำ ${summary.counts.repairsInProgress}`,
      });
    }
    if (can(role, "booking", "read") && summary.counts.bookingsPending > 0) {
      items.push({
        label: "การจองรออนุมัติ",
        count: summary.counts.bookingsPending,
        to: "/cms/booking",
        hint: "ตรวจช่วงเวลาและยืนยันการจอง",
      });
    }
    return items;
  }, [role, summary]);

  const todayLabel = new Intl.DateTimeFormat("th-TH", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <div className="cms-dashboard mx-auto max-w-6xl space-y-6">
      <header className="cms-dashboard-hero">
        <div>
          <p className="cms-page-kicker">OPERATIONS OVERVIEW</p>
          <h1 className="font-display text-3xl font-extrabold">
            {greetingForHour(new Date().getHours())}
            {user?.name ? `, ${user.name}` : ""}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--color-muted)]">
            {todayLabel}
            {role ? ` · ${CMS_ROLE_LABELS[role]}` : ""} — สรุปงานที่ต้องดูแลและสถานะโมดูลหลักของระบบ
          </p>
        </div>
        <div className="cms-dashboard-hero-aside">
          <div className={`cms-dashboard-attention ${attentionItems.length ? "has-work" : ""}`}>
            <span>งานรอทำ</span>
            <strong>{isLoading ? "—" : attentionItems.reduce((sum, item) => sum + item.count, 0)}</strong>
            <small>{attentionItems.length ? "มีรายการที่ต้องตรวจ" : "ไม่มีคิวค้าง"}</small>
          </div>
          <Button
            variant="secondary"
            type="button"
            disabled={isFetching}
            onClick={() => void refetch()}
          >
            {isFetching ? "กำลังอัปเดต…" : "รีเฟรช"}
          </Button>
        </div>
      </header>

      {isError ? (
        <div className="cms-dashboard-state is-error" role="alert">
          <strong>โหลดภาพรวมไม่สำเร็จ</strong>
          <span>ลองรีเฟรชอีกครั้ง หรือเปิดหน้านี้ใหม่</span>
          <Button variant="secondary" type="button" onClick={() => void refetch()}>ลองอีกครั้ง</Button>
        </div>
      ) : null}

      {!isError ? (
        <section aria-labelledby="cms-dashboard-queue-title" className="cms-dashboard-queue">
          <div className="cms-dashboard-section-head">
            <div>
              <h2 id="cms-dashboard-queue-title" className="font-display text-xl font-bold">คิวที่ต้องดูแล</h2>
              <p>รายการที่รออนุมัติหรือยังไม่ปิดงาน</p>
            </div>
          </div>
          {isLoading ? (
            <div className="cms-dashboard-state"><strong>กำลังโหลดคิวงาน…</strong><span>รวบรวมสถานะลูกบ้าน แจ้งซ่อม และการจอง</span></div>
          ) : attentionItems.length === 0 ? (
            <div className="cms-dashboard-state is-ok">
              <strong>ไม่มีงานค้างในตอนนี้</strong>
              <span>เมื่อมีคำขอใหม่ ระบบจะแสดงไว้ตรงนี้เพื่อให้ทำงานต่อได้ทันที</span>
            </div>
          ) : (
            <div className="cms-dashboard-queue-grid">
              {attentionItems.map((item) => (
                <Link key={item.to} to={item.to} className="cms-dashboard-queue-card">
                  <div>
                    <strong>{item.label}</strong>
                    <span>{item.hint}</span>
                  </div>
                  <em>{item.count}</em>
                </Link>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {!isError ? (
        <section aria-labelledby="cms-dashboard-modules-title">
          <div className="cms-dashboard-section-head">
            <div>
              <h2 id="cms-dashboard-modules-title" className="font-display text-xl font-bold">สถานะโมดูล</h2>
              <p>ตัวเลขสำคัญของแต่ละเมนูที่คุณเข้าถึงได้</p>
            </div>
          </div>
          <div className="cms-dashboard-module-grid">
            {visibleCards.map((card) => {
              const attention = summary ? card.attention?.(summary) ?? 0 : 0;
              return (
                <Link
                  key={card.to}
                  to={card.to}
                  className={`cms-dashboard-module-card ${attention > 0 ? "needs-attention" : ""}`}
                >
                  <div className="cms-dashboard-module-top">
                    <span>{card.title}</span>
                    {attention > 0 ? <small>ต้องตรวจ</small> : null}
                  </div>
                  <strong>{isLoading || !summary ? "—" : card.primary(summary)}</strong>
                  <p>{isLoading || !summary ? "กำลังโหลด" : card.secondary(summary)}</p>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      {!isError && summary ? (
        <div className="cms-dashboard-panels">
          {role && can(role, "residents", "read") ? (
            <RecentPanel
              title="ลูกบ้านรออนุมัติ"
              empty="ยังไม่มีคำขอใหม่"
              to="/cms/residents"
              items={summary.recent.pendingResidents.map((item) => ({
                id: item.id,
                title: item.residentName,
                meta: `บ้าน ${item.houseNo} · ${item.displayName}`,
                time: formatThaiDate(item.createdAt),
              }))}
            />
          ) : null}

          {role && can(role, "repairs", "read") ? (
            <RecentPanel
              title="แจ้งซ่อมล่าสุด"
              empty="ยังไม่มีงานแจ้งซ่อมค้าง"
              to="/cms/repairs"
              items={summary.recent.openRepairs.map((item) => ({
                id: item.id,
                title: `${item.categoryName} · บ้าน ${item.houseNo}`,
                meta: item.description,
                time: `${item.status === "in_progress" ? "กำลังทำ" : "เปิด"} · ${formatThaiDate(item.createdAt)}`,
              }))}
            />
          ) : null}

          {role && can(role, "booking", "read") ? (
            <RecentPanel
              title="การจองรออนุมัติ"
              empty="ยังไม่มีการจองรอตรวจ"
              to="/cms/booking"
              items={summary.recent.pendingBookings.map((item) => ({
                id: item.id,
                title: `${item.facilityName} · บ้าน ${item.houseNo}`,
                meta: `${formatThaiDay(item.slotDate)} · ${item.startTime}-${item.endTime}`,
                time: formatThaiDate(item.createdAt),
              }))}
            />
          ) : null}

          {role && can(role, "finance", "read") ? (
            <RecentPanel
              title="เอกสารการเงินล่าสุด"
              empty="ยังไม่มีเอกสาร PDF"
              to="/cms/finance"
              items={summary.recent.latestDocuments.map((item) => ({
                id: item.id,
                title: item.title,
                meta: item.periodLabel || "ไม่ระบุงวด",
                time: formatThaiDate(item.uploadedAt),
              }))}
            />
          ) : null}

          {role && can(role, "announcements", "read") ? (
            <RecentPanel
              title="ประกาศล่าสุด"
              empty="ยังไม่มีประกาศ"
              to="/cms/announcements"
              items={summary.recent.latestAnnouncements.map((item) => ({
                id: item.id,
                title: item.title,
                meta: item.publishedAt ? "เผยแพร่แล้ว" : "แบบร่าง",
                time: formatThaiDate(item.publishedAt ?? item.createdAt),
              }))}
            />
          ) : null}
        </div>
      ) : null}

      {summary ? (
        <p className="cms-dashboard-updated" aria-live="polite">
          อัปเดตล่าสุด {formatThaiDate(summary.generatedAt)}
        </p>
      ) : null}
    </div>
  );
}

function RecentPanel({
  title,
  empty,
  to,
  items,
}: {
  title: string;
  empty: string;
  to: string;
  items: Array<{ id: string; title: string; meta: string; time: string }>;
}) {
  return (
    <section className="cms-dashboard-panel">
      <div className="cms-dashboard-panel-head">
        <h3>{title}</h3>
        <Link to={to}>ดูทั้งหมด</Link>
      </div>
      {items.length === 0 ? (
        <div className="cms-dashboard-panel-empty">{empty}</div>
      ) : (
        <ul className="cms-dashboard-panel-list">
          {items.map((item) => (
            <li key={item.id}>
              <Link to={to}>
                <strong>{item.title}</strong>
                <span>{item.meta}</span>
                <small>{item.time}</small>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
