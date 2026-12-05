import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "../../lib/api";
import { useLiffAuth } from "../../lib/liff-auth";
import { useResidentProfile } from "../../lib/resident";
import { Button } from "../../components/ui/Button";
import { LiffShell } from "../../components/liff/LiffShell";

export function LiffRegisterPage() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const { user } = useLiffAuth();
  const { member, loading, isApproved, isPending } = useResidentProfile();
  const [houseNo, setHouseNo] = useState("");
  const [residentName, setResidentName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = useMutation({
    mutationFn: () =>
      api.post("/liff/resident/register", {
        houseNo: houseNo.trim(),
        residentName: residentName.trim(),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["resident-me"] });
      nav("/liff");
    },
    onError: (e) =>
      setError(e instanceof ApiError ? e.message : "ลงทะเบียนไม่สำเร็จ"),
  });

  if (loading) {
    return (
      <LiffShell title="ลงทะเบียนลูกบ้าน" backTo="/liff">
        <p className="text-[var(--color-muted)]">กำลังโหลด…</p>
      </LiffShell>
    );
  }

  if (isApproved && member) {
    return (
      <LiffShell title="ลงทะเบียนลูกบ้าน" backTo="/liff">
        <div className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-panel)] p-5 text-center">
          <div className="border-b-[var(--rule-bar)] border-[var(--color-rule)] pb-3 text-left text-sm font-bold text-[var(--color-muted)]">ลงทะเบียนแล้ว</div>
          <h2 className="mt-3 font-display text-lg font-extrabold">ลงทะเบียนแล้ว</h2>
          <p className="mt-2 text-sm text-[var(--color-muted)]">
            บ้าน {member.houseNo}, {member.residentName}
          </p>
          <Link to="/liff" className="mt-4 inline-block">
            <Button variant="primary">กลับหน้าหลัก</Button>
          </Link>
        </div>
      </LiffShell>
    );
  }

  if (isPending && member) {
    return (
      <LiffShell title="ลงทะเบียนลูกบ้าน" backTo="/liff">
        <div className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-panel)] p-5 text-center">
          <div className="border-b-[var(--rule-bar)] border-[var(--color-rule)] pb-3 text-left text-sm font-bold text-[var(--color-muted)]">อยู่ระหว่างตรวจสอบ</div>
          <h2 className="mt-3 font-display text-lg font-extrabold">รออนุมัติจากนิติ</h2>
          <p className="mt-2 text-sm text-[var(--color-muted)]">
            บ้าน {member.houseNo}, {member.residentName}
          </p>
          <Link to="/liff" className="mt-4 inline-block text-sm font-bold text-[var(--color-brand)]">
            กลับหน้าหลัก
          </Link>
        </div>
      </LiffShell>
    );
  }

  return (
    <LiffShell title="ลงทะเบียนลูกบ้าน" backTo="/liff">
      {user ? (
        <p className="mb-4 text-sm text-[var(--color-muted)]">
          สวัสดี {user.displayName}, กรอกข้อมูลลูกบ้านเพื่อขอใช้งาน
        </p>
      ) : null}

      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          void submit.mutate();
        }}
      >
        <label className="block text-sm">
          <span className="mb-1 block font-bold text-[var(--color-muted)]">บ้านเลขที่ *</span>
          <input
            className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-3"
            placeholder="เช่น 89/131"
            value={houseNo}
            onChange={(e) => setHouseNo(e.target.value)}
            required
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-bold text-[var(--color-muted)]">
            ชื่อ-นามสกุล (ลูกบ้าน) *
          </span>
          <input
            className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-3"
            placeholder="ชื่อที่นิติรู้จัก"
            value={residentName}
            onChange={(e) => setResidentName(e.target.value)}
            required
          />
        </label>

        <p className="text-xs text-[var(--color-muted)]">
          บ้านเลขที่เดียวกันจะถูกรวมเป็นกลุ่มเดียวกันและเห็นประวัติจอง/แจ้งซ่อมร่วมกัน แต่ละ LINE ID จะได้รับการอนุมัติแยกเป็นรายคน
        </p>

        {error ? <p className="text-sm text-[var(--color-deficit)]">{error}</p> : null}

        <Button type="submit" variant="primary" className="w-full" disabled={submit.isPending}>
          {submit.isPending ? "กำลังส่งคำขอ…" : "ส่งคำขอลงทะเบียน"}
        </Button>
      </form>
    </LiffShell>
  );
}
