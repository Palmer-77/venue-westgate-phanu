import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  BOOKING_STATUS_LABELS,
  formatThaiDate,
  type HouseActivityDto,
} from "@vwg/shared";
import { api } from "../../lib/api";
import { LiffMemberGate } from "../../components/liff/LiffMemberGate";
import { LiffShell } from "../../components/liff/LiffShell";

const REPAIR_STATUS_LABELS: Record<string, string> = {
  open: "รับเรื่องแล้ว",
  in_progress: "กำลังดำเนินการ",
  resolved: "แก้ไขแล้ว",
  closed: "ปิดงาน",
};

function statusLabel(item: HouseActivityDto): string {
  return item.kind === "booking"
    ? BOOKING_STATUS_LABELS[item.status as keyof typeof BOOKING_STATUS_LABELS]
    : REPAIR_STATUS_LABELS[item.status] ?? item.status;
}

export function LiffHouseActivityPage() {
  return (
    <LiffMemberGate title="กิจกรรมของบ้าน">
      {({ houseNo }) => <HouseActivityContent houseNo={houseNo} />}
    </LiffMemberGate>
  );
}

function HouseActivityContent({ houseNo }: { houseNo: string }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["house-activity", houseNo],
    queryFn: () => api.get<{ activities: HouseActivityDto[] }>("/liff/house/activity"),
  });
  const activities = data?.activities ?? [];

  return (
    <LiffShell title="กิจกรรมของบ้าน" backTo="/liff">
      <div className="mb-4 rounded-2xl border border-[var(--color-rule)] bg-[var(--vnwg-white)] p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">HOUSE ACTIVITY</p>
        <div className="mt-1 flex items-end justify-between gap-3">
          <div><h2 className="font-display text-xl font-bold">บ้าน {houseNo}</h2><p className="mt-1 text-sm text-[var(--color-muted)]">รายการของสมาชิกทุกคนที่ลงทะเบียนบ้านนี้</p></div>
          {!isLoading && !isError ? <span className="rounded-full bg-[var(--color-paper)] px-3 py-1 text-xs font-bold text-[var(--color-ink)]">{activities.length} รายการ</span> : null}
        </div>
      </div>

      {isLoading ? <p className="py-8 text-center text-sm text-[var(--color-muted)]">กำลังโหลดกิจกรรมของบ้าน…</p> : null}
      {isError ? <div className="rounded-2xl border border-[var(--color-rule)] bg-[var(--vnwg-white)] p-5 text-center"><p className="font-bold">โหลดกิจกรรมไม่สำเร็จ</p><p className="mt-1 text-sm text-[var(--color-muted)]">ลองเปิดหน้านี้อีกครั้ง</p></div> : null}
      {!isLoading && !isError && activities.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--color-rule)] bg-[var(--vnwg-white)] px-5 py-8 text-center">
          <p className="font-display text-lg font-bold">ยังไม่มีกิจกรรม</p>
          <p className="mt-1 text-sm text-[var(--color-muted)]">เมื่อสมาชิกในบ้านจองพื้นที่หรือแจ้งซ่อม รายการจะแสดงที่นี่</p>
          <div className="mt-5 flex justify-center gap-2"><Link className="rounded-xl bg-[var(--vnwg-orange)] px-4 py-2 font-bold text-white" to="/liff/booking">จองพื้นที่</Link><Link className="rounded-xl border border-[var(--vnwg-navy)] px-4 py-2 font-bold text-[var(--vnwg-navy)]" to="/liff/repairs">แจ้งซ่อม</Link></div>
        </div>
      ) : null}
      {!isLoading && !isError && activities.length > 0 ? (
        <ol className="space-y-3">
          {activities.map((item) => (
            <li key={`${item.kind}-${item.id}`} className="relative rounded-2xl border border-[var(--color-rule)] bg-[var(--vnwg-white)] p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${item.kind === "booking" ? "bg-[var(--color-brand-soft)] text-[var(--vnwg-navy)]" : "bg-[var(--vnwg-green-light)] text-[var(--vnwg-green-deep)]"}`}>{item.kind === "booking" ? "จองพื้นที่" : "แจ้งซ่อม"}</span>
                  <h3 className="mt-2 font-display font-bold">{item.title}</h3>
                </div>
                <span className="shrink-0 rounded-full bg-[var(--color-paper)] px-2.5 py-1 text-xs font-semibold text-[var(--color-ink)]">{statusLabel(item)}</span>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm text-[var(--color-muted)]">{item.description}</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-rule)] pt-3 text-xs text-[var(--color-muted)]">
                <span>ทำรายการโดย <strong className="text-[var(--color-ink)]">{item.lineDisplayName || "สมาชิกในบ้าน"}</strong></span>
                <time dateTime={item.createdAt}>{formatThaiDate(item.createdAt)}</time>
              </div>
            </li>
          ))}
        </ol>
      ) : null}
    </LiffShell>
  );
}
