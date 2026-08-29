import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  PAYMENT_SLIP_STATUS_LABELS,
  addDays,
  businessDate,
  formatBaht,
  formatThaiDayMonth,
  type PaymentInfoDto,
  type PaymentPeriodDto,
  type PaymentSlipDto,
  type PaymentSlipStatus,
} from "@vwg/shared";
import { api } from "../../lib/api";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { useCan } from "../../lib/permissions";
import { useAuth } from "../../lib/auth";

type Tab = "periods" | "slips" | "account";

const PERIOD_STATUS_LABELS: Record<PaymentPeriodDto["status"], string> = {
  open: "เปิดรับสลิป",
  upcoming: "ยังไม่เปิด",
  closed: "ปิดรับแล้ว",
};

export function CmsPaymentPage() {
  const { user } = useAuth();
  const canEdit = useCan(user?.role, "payment", "create");
  const [tab, setTab] = useState<Tab>("periods");

  const { data: slipsData } = useQuery({
    queryKey: ["payment-slips", "pending"],
    queryFn: () =>
      api.get<{ slips: PaymentSlipDto[] }>("/payment/slips?status=pending"),
  });
  const pendingCount = slipsData?.slips.length ?? 0;

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="font-display text-2xl font-extrabold">ชำระค่าส่วนกลาง</h1>
      <p className="mt-1 text-sm text-[var(--color-muted)]">
        ตั้งรอบชำระ ช่วงรับสลิป และตรวจสอบการโอน
      </p>

      <div className="mt-6 flex flex-wrap gap-2">
        <TabBtn active={tab === "periods"} onClick={() => setTab("periods")}>
          รอบชำระ
        </TabBtn>
        <TabBtn active={tab === "slips"} onClick={() => setTab("slips")} badge={pendingCount || undefined}>
          สลิปที่ส่ง
        </TabBtn>
        <TabBtn active={tab === "account"} onClick={() => setTab("account")}>
          บัญชีธนาคาร
        </TabBtn>
      </div>

      <div className="mt-6">
        {tab === "periods" ? <PeriodsTab canEdit={canEdit} /> : null}
        {tab === "slips" ? <SlipsTab canEdit={canEdit} /> : null}
        {tab === "account" ? <AccountTab canEdit={canEdit} /> : null}
      </div>
    </div>
  );
}

function TabBtn({
  active,
  onClick,
  children,
  badge,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  badge?: number;
}) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-[var(--touch)] items-center gap-2 rounded-[var(--radius-md)] px-4 text-sm font-bold ${
        active
          ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
          : "border border-[var(--color-line)] bg-[var(--color-panel)] text-[var(--color-muted)]"
      }`}
      onClick={onClick}
    >
      {children}
      {badge ? (
        <span className="rounded-full bg-[var(--color-deficit)] px-2 py-0.5 text-xs text-white">
          {badge}
        </span>
      ) : null}
    </button>
  );
}

function PeriodsTab({ canEdit }: { canEdit: boolean }) {
  const qc = useQueryClient();
  const today = businessDate();
  const [label, setLabel] = useState("ค่าส่วนกลาง");
  const [amount, setAmount] = useState("3500");
  const [uploadStart, setUploadStart] = useState(today);
  const [uploadEnd, setUploadEnd] = useState(addDays(today, 14));
  const [instructions, setInstructions] = useState("");

  const { data } = useQuery({
    queryKey: ["payment-periods"],
    queryFn: () => api.get<{ periods: PaymentPeriodDto[] }>("/payment/periods"),
  });

  const create = useMutation({
    mutationFn: () =>
      api.post("/payment/periods", {
        label: label.trim(),
        amount: Number(amount),
        uploadStart,
        uploadEnd,
        instructions: instructions.trim() || undefined,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["payment-periods"] });
      void qc.invalidateQueries({ queryKey: ["public-payment"] });
    },
  });

  return (
    <div className="space-y-6">
      {canEdit ? (
        <Card className="space-y-3">
          <h2 className="font-display font-bold">สร้างรอบชำระใหม่</h2>
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="ชื่อรอบ">
              <input className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-2" value={label} onChange={(e) => setLabel(e.target.value)} />
            </Field>
            <Field label="ยอดชำระ (บาท/บ้าน)">
              <input className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-2" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </Field>
            <Field label="เริ่มรับสลิป">
              <input type="date" className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-2" value={uploadStart} onChange={(e) => setUploadStart(e.target.value)} />
            </Field>
            <Field label="ปิดรับสลิป">
              <input type="date" className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-2" value={uploadEnd} min={uploadStart} onChange={(e) => setUploadEnd(e.target.value)} />
            </Field>
          </div>
          <Field label="คำแนะนำ (ไม่บังคับ)">
            <textarea className="w-full min-h-[80px] rounded-[var(--radius-sm)] border border-[var(--color-line)] p-2" value={instructions} onChange={(e) => setInstructions(e.target.value)} />
          </Field>
          <Button variant="primary" disabled={create.isPending} onClick={() => create.mutate()}>
            สร้างรอบชำระ
          </Button>
        </Card>
      ) : null}

      <div className="space-y-3">
        {(data?.periods ?? []).map((p) => (
          <Card key={p.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="font-display text-lg font-bold">{p.label}</div>
                <div className="mt-1 text-2xl font-extrabold text-[var(--color-brand)]">
                  {formatBaht(p.amount)} บาท
                </div>
                <div className="mt-2 text-sm text-[var(--color-muted)]">
                  รับสลิป {formatThaiDayMonth(p.uploadStart)} – {formatThaiDayMonth(p.uploadEnd)}
                </div>
                {p.instructions ? (
                  <p className="mt-2 text-sm">{p.instructions}</p>
                ) : null}
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${periodStatusColor(p.status)}`}>
                {PERIOD_STATUS_LABELS[p.status]}
              </span>
            </div>
          </Card>
        ))}
        {!data?.periods?.length ? (
          <Card className="text-center text-[var(--color-muted)]">ยังไม่มีรอบชำระ</Card>
        ) : null}
      </div>
    </div>
  );
}

function SlipsTab({ canEdit }: { canEdit: boolean }) {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<PaymentSlipStatus | "all">("pending");

  const { data } = useQuery({
    queryKey: ["payment-slips", filter],
    queryFn: () =>
      api.get<{ slips: PaymentSlipDto[] }>(
        `/payment/slips${filter === "all" ? "" : `?status=${filter}`}`,
      ),
  });

  const update = useMutation({
    mutationFn: ({ id, status }: { id: string; status: PaymentSlipStatus }) =>
      api.patch(`/payment/slips/${id}`, { status }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["payment-slips"] });
    },
  });

  const slips = data?.slips ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["pending", "รอตรวจ"],
            ["approved", "อนุมัติ"],
            ["rejected", "ไม่อนุมัติ"],
            ["all", "ทั้งหมด"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`rounded-full px-3 py-1.5 text-xs font-bold ${
              filter === id
                ? "bg-[var(--color-brand-soft)] text-[var(--color-brand)]"
                : "bg-[var(--color-paper)] text-[var(--color-muted)]"
            }`}
            onClick={() => setFilter(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {slips.length === 0 ? (
        <Card className="text-center text-[var(--color-muted)]">ไม่มีสลิปในหมวดนี้</Card>
      ) : (
        slips.map((s) => (
          <Card key={s.id}>
            <div className="flex flex-wrap gap-4">
              {s.hasImage ? (
                <img
                  src={`/api/payment/slips/${s.id}/image`}
                  alt="สลิป"
                  className="h-28 w-28 rounded-[var(--radius-sm)] border border-[var(--color-line)] object-cover"
                />
              ) : null}
              <div className="min-w-0 flex-1">
                <div className="font-display font-bold">{s.periodLabel}</div>
                <div className="mt-1 text-sm">
                  บ้าน <span className="font-bold">{s.houseNo}</span> ·{" "}
                  {formatBaht(s.amount)} บาท
                </div>
                {s.lineDisplayName ? (
                  <div className="text-xs text-[var(--color-muted)]">{s.lineDisplayName}</div>
                ) : null}
                <div className="mt-2">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${slipStatusColor(s.status)}`}>
                    {PAYMENT_SLIP_STATUS_LABELS[s.status]}
                  </span>
                </div>
                {canEdit && s.status === "pending" ? (
                  <div className="mt-3 flex gap-2">
                    <Button variant="primary" onClick={() => update.mutate({ id: s.id, status: "approved" })}>
                      อนุมัติ
                    </Button>
                    <Button onClick={() => update.mutate({ id: s.id, status: "rejected" })}>
                      ไม่อนุมัติ
                    </Button>
                  </div>
                ) : null}
              </div>
            </div>
          </Card>
        ))
      )}
    </div>
  );
}

function AccountTab({ canEdit }: { canEdit: boolean }) {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["payment-account"],
    queryFn: () =>
      api.get<{ accounts: PaymentInfoDto[] }>("/payment"),
  });
  const acc = data?.accounts[0];
  const [bankName, setBankName] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [instructions, setInstructions] = useState("");

  useEffect(() => {
    if (acc) {
      setBankName(acc.bankName);
      setAccountName(acc.accountName);
      setAccountNumber(acc.accountNumber);
      setInstructions(acc.instructions ?? "");
    }
  }, [acc]);

  const save = useMutation({
    mutationFn: () =>
      api.put(`/payment/${acc?.id ?? "pay_main"}`, {
        bankName,
        accountName,
        accountNumber,
        instructions: instructions || null,
        sortOrder: 1,
        active: true,
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["payment-account"] }),
  });

  return (
    <Card className="space-y-3">
      <h2 className="font-display font-bold">บัญชีรับโอน</h2>
      <Field label="ธนาคาร">
        <input className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-2" value={bankName} disabled={!canEdit} onChange={(e) => setBankName(e.target.value)} />
      </Field>
      <Field label="ชื่อบัญชี">
        <input className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-2" value={accountName} disabled={!canEdit} onChange={(e) => setAccountName(e.target.value)} />
      </Field>
      <Field label="เลขบัญชี">
        <input className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-2" value={accountNumber} disabled={!canEdit} onChange={(e) => setAccountNumber(e.target.value)} />
      </Field>
      <Field label="คำแนะนำ">
        <textarea className="w-full min-h-[80px] rounded-[var(--radius-sm)] border border-[var(--color-line)] p-2" value={instructions} disabled={!canEdit} onChange={(e) => setInstructions(e.target.value)} />
      </Field>
      {canEdit ? (
        <Button variant="primary" onClick={() => save.mutate()} disabled={save.isPending}>
          บันทึกบัญชี
        </Button>
      ) : null}
    </Card>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-bold text-[var(--color-muted)]">{label}</span>
      {children}
    </label>
  );
}

function periodStatusColor(status: PaymentPeriodDto["status"]): string {
  switch (status) {
    case "open":
      return "bg-green-100 text-green-800";
    case "upcoming":
      return "bg-blue-100 text-blue-800";
    case "closed":
      return "bg-gray-100 text-gray-600";
  }
}

function slipStatusColor(status: PaymentSlipStatus): string {
  switch (status) {
    case "pending":
      return "bg-amber-100 text-amber-800";
    case "approved":
      return "bg-green-100 text-green-800";
    case "rejected":
      return "bg-red-100 text-red-800";
  }
}
