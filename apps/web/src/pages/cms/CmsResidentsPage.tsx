import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  RESIDENT_STATUS_LABELS,
  type HouseMemberDto,
  type ResidentMemberStatus,
} from "@vwg/shared";
import { api, ApiError } from "../../lib/api";
import { Button } from "../../components/ui/Button";
import { useAuth } from "../../lib/auth";
import { useCan } from "../../lib/permissions";

type Tab = ResidentMemberStatus;

const TABS: { key: Tab; label: string }[] = [
  { key: "pending", label: "รออนุมัติ" },
  { key: "approved", label: "อนุมัติแล้ว" },
  { key: "rejected", label: "ไม่อนุมัติ" },
];

export function CmsResidentsPage() {
  const { user } = useAuth();
  const canUpdate = useCan(user?.role, "residents", "update");
  const [tab, setTab] = useState<Tab>("pending");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["residents", tab],
    queryFn: () => api.get<{ members: HouseMemberDto[] }>(`/residents?status=${tab}`),
  });

  const members = data?.members ?? [];
  const houseGroups = Array.from(
    members.reduce((groups, member) => {
      const group = groups.get(member.houseId) ?? { houseId: member.houseId, houseNo: member.houseNo, members: [] as HouseMemberDto[] };
      group.members.push(member);
      groups.set(member.houseId, group);
      return groups;
    }, new Map<string, { houseId: string; houseNo: string; members: HouseMemberDto[] }>()).values(),
  );

  return (
    <div className="cms-residents-page mx-auto max-w-4xl">
      <div className="cms-residents-heading">
        <div>
          <p className="cms-page-kicker">RESIDENT ACCESS</p>
          <h1 className="font-display text-3xl font-extrabold">จัดการลูกบ้าน</h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--color-muted)]">
            ดูคำขอจาก LINE และจัดสมาชิกตามบ้านเลขที่ · ยืนยัน LINE ID แยกเป็นรายคน
          </p>
        </div>
        <div className="cms-residents-count"><span>ในสถานะนี้</span><strong>{isLoading ? "—" : members.length}</strong><span>รายการ</span></div>
      </div>

      <div className="cms-resident-tabs" role="tablist" aria-label="สถานะลูกบ้าน">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className="cms-resident-tab"
            onClick={() => setTab(t.key)}
          >
            {t.label}{tab === t.key && !isLoading ? <span className="cms-tab-count">{members.length}</span> : null}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="cms-resident-state"><span className="cms-state-mark is-loading" aria-hidden="true">•••</span><strong>กำลังโหลดคำขอ</strong><span>กำลังจัดกลุ่มสมาชิกตามบ้านเลขที่</span></div>
      ) : isError ? (
        <div className="cms-resident-state"><span className="cms-state-mark is-error" aria-hidden="true">!</span><strong>โหลดรายการไม่สำเร็จ</strong><span>ลองเปิดหน้านี้อีกครั้ง</span></div>
      ) : members.length === 0 ? (
        <div className="cms-resident-state">
          <span className="cms-state-mark" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><path d="m4 14 12-9 12 9v13H4V14Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/><path d="M12 27v-8h8v8M4 14h24" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/><path d="M8 11V7h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg></span>
          <strong>{tab === "pending" ? "ไม่มีคำขอรออนุมัติ" : tab === "approved" ? "ยังไม่มีสมาชิกที่อนุมัติ" : "ไม่มีรายการที่ไม่อนุมัติ"}</strong>
          <span>{tab === "pending" ? "เมื่อมีลูกบ้านลงทะเบียนใหม่ คำขอจะถูกรวมไว้ตามบ้านเลขที่ตรงนี้" : tab === "approved" ? "สมาชิกที่ผ่านการตรวจสอบแล้วจะแสดงในรายการนี้" : "คำขอที่ไม่ผ่านการอนุมัติจะแสดงในรายการนี้"}</span>
          {tab !== "pending" ? <Button className="mt-2" onClick={() => setTab("pending")}>กลับไปคิวรออนุมัติ</Button> : <span className="cms-empty-note">สมาชิกบ้านเดียวกันจะเห็นกิจกรรมบ้านร่วมกันหลังได้รับอนุมัติ</span>}
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {houseGroups.map((group) => (
            <section key={group.houseId} className="cms-resident-house">
              <header className="flex items-center justify-between gap-3 border-b border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 py-3">
                <div><h2 className="font-display font-bold">บ้าน {group.houseNo}</h2><p className="mt-0.5 text-xs text-[var(--color-muted)]">คำขอลงทะเบียนจากบ้านเลขที่นี้</p></div>
                <span className="rounded-full bg-[var(--vnwg-white)] px-3 py-1 text-xs font-bold text-[var(--vnwg-navy)]">{group.members.length} รายการ</span>
              </header>
              {group.members.map((m) => (
                <MemberCard key={m.id} member={m} canUpdate={canUpdate} tab={tab} />
              ))}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function MemberCard({
  member,
  canUpdate,
  tab,
}: {
  member: HouseMemberDto;
  canUpdate: boolean;
  tab: Tab;
}) {
  const qc = useQueryClient();
  const [note, setNote] = useState(member.adminNote ?? "");
  const [error, setError] = useState<string | null>(null);

  const review = useMutation({
    mutationFn: (status: "approved" | "rejected") =>
      api.patch(`/residents/${member.id}`, { status, adminNote: note.trim() || undefined }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["residents"] });
    },
    onError: (e) =>
      setError(e instanceof ApiError ? e.message : "บันทึกไม่สำเร็จ"),
  });

  return (
    <div className="border-b border-[var(--color-rule)] p-4 last:border-b-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="font-display font-bold">{member.residentName}</div>
          <div className="mt-1 text-sm">
            <span className="text-[var(--color-muted)]">LINE: {member.displayName}</span>
          </div>
          <div className="mt-1 break-all text-[11px] text-[var(--color-muted)]">LINE user ID · {member.lineUserId}</div>
        </div>
        <span className="rounded-full bg-[var(--color-paper)] px-2 py-0.5 text-xs font-bold">
          {RESIDENT_STATUS_LABELS[member.status]}
        </span>
      </div>

      {tab === "pending" && canUpdate ? (
        <div className="mt-4 space-y-3 border-t border-[var(--color-line)] pt-4">
          <label className="block text-sm">
            <span className="mb-1 block font-bold text-[var(--color-muted)]">
              หมายเหตุ (ถ้าไม่อนุมัติ)
            </span>
            <input
              className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-2"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="เช่น บ้านเลขที่ไม่ตรงทะเบียน"
            />
          </label>
          {error ? <p className="text-sm text-[var(--color-deficit)]">{error}</p> : null}
          <div className="flex gap-2">
            <Button
              variant="primary"
              disabled={review.isPending}
              onClick={() => void review.mutate("approved")}
            >
              อนุมัติ
            </Button>
            <Button
              variant="secondary"
              disabled={review.isPending}
              onClick={() => void review.mutate("rejected")}
            >
              ไม่อนุมัติ
            </Button>
          </div>
        </div>
      ) : null}

      {member.adminNote && tab !== "pending" ? (
        <p className="mt-3 text-sm text-[var(--color-muted)]">
          หมายเหตุ: {member.adminNote}
        </p>
      ) : null}
    </div>
  );
}
