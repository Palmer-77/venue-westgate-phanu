import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  RESIDENT_STATUS_LABELS,
  type HouseMemberDto,
  type ResidentMemberStatus,
} from "@vwg/shared";
import { api, ApiError } from "../../lib/api";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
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

  const { data, isLoading } = useQuery({
    queryKey: ["residents", tab],
    queryFn: () => api.get<{ members: HouseMemberDto[] }>(`/residents?status=${tab}`),
  });

  const members = data?.members ?? [];

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-2xl font-extrabold">ลูกบ้าน (LIFF)</h1>
      <p className="mt-1 text-sm text-[var(--color-muted)]">
        อนุมัติการลงทะเบียนจาก LINE — หลายคนในบ้านเดียวกันลงทะเบียนแยกได้
      </p>

      <div className="mt-4 flex rounded-[var(--radius-md)] bg-[var(--color-panel)] p-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            className={`flex-1 rounded-[var(--radius-sm)] py-2 text-sm font-bold ${
              tab === t.key
                ? "bg-[var(--color-brand-soft)] text-[var(--color-brand)]"
                : "text-[var(--color-muted)]"
            }`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <p className="mt-6 text-[var(--color-muted)]">กำลังโหลด...</p>
      ) : members.length === 0 ? (
        <Card className="mt-6 text-center text-[var(--color-muted)]">ไม่มีรายการ</Card>
      ) : (
        <div className="mt-6 space-y-3">
          {members.map((m) => (
            <MemberCard key={m.id} member={m} canUpdate={canUpdate} tab={tab} />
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
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="font-display text-lg font-extrabold">
            บ้าน {member.houseNo}
          </div>
          <div className="mt-1 text-sm">
            {member.residentName}{" "}
            <span className="text-[var(--color-muted)]">· LINE: {member.displayName}</span>
          </div>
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
    </Card>
  );
}
