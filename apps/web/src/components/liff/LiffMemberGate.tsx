import { Link } from "react-router-dom";
import type { HouseMemberDto } from "@vwg/shared";
import { RESIDENT_STATUS_LABELS } from "@vwg/shared";
import { useResidentProfile } from "../../lib/resident";
import { LiffShell } from "../liff/LiffShell";
import { Button } from "../ui/Button";

type LiffMemberGateProps = {
  title: string;
  backTo?: string;
  children: (ctx: { houseNo: string; member: HouseMemberDto }) => React.ReactNode;
};

export function LiffMemberGate({ title, backTo = "/liff", children }: LiffMemberGateProps) {
  const { member, loading, devMode, isApproved, isPending, isRejected, needsRegister } =
    useResidentProfile();

  if (loading) {
    return (
      <LiffShell title={title} backTo={backTo}>
        <p className="text-[var(--color-muted)]">กำลังโหลด…</p>
      </LiffShell>
    );
  }

  if (devMode && !member) {
    return (
      <LiffShell title={title} backTo={backTo}>
        <DevRegisterHint />
        <RegisterPrompt />
      </LiffShell>
    );
  }

  if (devMode && member?.status === "approved") {
    return <>{children({ houseNo: member.houseNo, member })}</>;
  }

  if (devMode && member) {
    return (
      <LiffShell title={title} backTo={backTo}>
        {member.status === "pending" ? (
          <PendingScreen member={member} />
        ) : (
          <RegisterPrompt rejected adminNote={member.adminNote} />
        )}
      </LiffShell>
    );
  }

  if (needsRegister) {
    return (
      <LiffShell title={title} backTo={backTo}>
        <RegisterPrompt rejected={isRejected} adminNote={member?.adminNote} />
      </LiffShell>
    );
  }

  if (isPending && member) {
    return (
      <LiffShell title={title} backTo={backTo}>
        <PendingScreen member={member} />
      </LiffShell>
    );
  }

  if (isApproved && member) {
    return <>{children({ houseNo: member.houseNo, member })}</>;
  }

  return (
    <LiffShell title={title} backTo={backTo}>
      <RegisterPrompt />
    </LiffShell>
  );
}

function DevRegisterHint() {
  return (
    <p className="mb-4 rounded-[var(--radius-md)] border border-dashed border-[var(--color-line)] p-3 text-sm text-[var(--color-muted)]">
      โหมด dev: ลงทะเบียนทดสอบได้ที่{" "}
      <Link to="/liff/register" className="font-bold text-[var(--color-brand)]">
        /liff/register
      </Link>
      {" "}แล้วอนุมัติใน CMS
    </p>
  );
}

function RegisterPrompt({
  rejected = false,
  adminNote,
}: {
  rejected?: boolean;
  adminNote?: string | null;
}) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-panel)] p-5 text-center">
      <div className="border-b-[var(--rule-bar)] border-[var(--color-rule)] pb-3 text-left text-sm font-bold text-[var(--color-muted)]">{rejected ? "ตรวจสอบข้อมูล" : "ข้อมูลลูกบ้าน"}</div>
      <h2 className="mt-3 font-display text-lg font-extrabold">
        {rejected ? "การลงทะเบียนไม่ได้รับอนุมัติ" : "ลงทะเบียนลูกบ้านก่อนใช้งาน"}
      </h2>
      <p className="mt-2 text-sm text-[var(--color-muted)]">
        {rejected
          ? "กรุณาตรวจสอบข้อมูลและลงทะเบียนใหม่"
          : "กรอกบ้านเลขที่และชื่อของคุณ นิติจะตรวจสอบและอนุมัติก่อนใช้งานจองพื้นที่และแจ้งซ่อม"}
      </p>
      {adminNote ? (
        <p className="mt-3 rounded-[var(--radius-sm)] bg-[var(--color-paper)] p-3 text-sm">
          หมายเหตุจากนิติ: {adminNote}
        </p>
      ) : null}
      <Link to="/liff/register" className="mt-4 inline-block">
        <Button variant="primary">ลงทะเบียนลูกบ้าน</Button>
      </Link>
    </div>
  );
}

function PendingScreen({ member }: { member: HouseMemberDto }) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-panel)] p-5 text-center">
      <div className="border-b-[var(--rule-bar)] border-[var(--color-rule)] pb-3 text-left text-sm font-bold text-[var(--color-muted)]">อยู่ระหว่างตรวจสอบ</div>
      <h2 className="mt-3 font-display text-lg font-extrabold">รออนุมัติจากนิติ</h2>
      <p className="mt-2 text-sm text-[var(--color-muted)]">
        คำขอของคุณอยู่ระหว่างตรวจสอบ
      </p>
      <dl className="mt-4 space-y-2 rounded-[var(--radius-md)] bg-[var(--color-paper)] p-4 text-left text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-[var(--color-muted)]">บ้านเลขที่</dt>
          <dd className="font-bold">{member.houseNo}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-[var(--color-muted)]">ชื่อ</dt>
          <dd className="font-bold">{member.residentName}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-[var(--color-muted)]">สถานะ</dt>
          <dd className="font-bold">{RESIDENT_STATUS_LABELS[member.status]}</dd>
        </div>
      </dl>
      <Link to="/liff" className="mt-4 inline-block text-sm font-bold text-[var(--color-brand)]">
        กลับหน้าหลัก
      </Link>
    </div>
  );
}
