import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  PAYMENT_SLIP_STATUS_LABELS,
  formatBaht,
  formatThaiDayMonth,
  type PaymentSlipDto,
  type PublicPaymentDto,
} from "@vwg/shared";
import { api, ApiError, fileToBase64 } from "../../lib/api";
import { useLiffAuth } from "../../lib/liff-auth";
import { Button } from "../../components/ui/Button";
import { LiffShell } from "../../components/liff/LiffShell";
import { LiffMemberGate } from "../../components/liff/LiffMemberGate";

const PERIOD_STATUS: Record<string, { label: string; hint: string }> = {
  open: { label: "เปิดรับสลิป", hint: "อัปโหลดสลิปได้ตอนนี้" },
  upcoming: { label: "ยังไม่เปิด", hint: "รอถึงวันเริ่มรับสลิป" },
  closed: { label: "ปิดรับแล้ว", hint: "หมดช่วงอัปโหลดแล้ว" },
};

export function LiffPaymentPage() {
  return (
    <LiffMemberGate title="ชำระค่าส่วนกลาง">
      {({ houseNo }) => <LiffPaymentContent houseNo={houseNo} />}
    </LiffMemberGate>
  );
}

function LiffPaymentContent({ houseNo }: { houseNo: string }) {
  const { user } = useLiffAuth();
  const qc = useQueryClient();
  const [tab, setTab] = useState<"pay" | "mine">("pay");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const { data } = useQuery({
    queryKey: ["public-payment"],
    queryFn: () => api.get<PublicPaymentDto>("/public/payment"),
  });

  const { data: mineData } = useQuery({
    queryKey: ["my-payment-slips"],
    queryFn: () => api.get<{ slips: PaymentSlipDto[] }>("/liff/payment/mine"),
    enabled: tab === "mine",
  });

  const period = data?.currentPeriod ?? null;
  const canUpload = period?.status === "open";

  const submit = useMutation({
    mutationFn: async (file: File) => {
      if (!period) throw new Error("ไม่มีรอบชำระ");
      const imageBase64 = await fileToBase64(file);
      return api.post("/liff/payment/slips", {
        periodId: period.id,
        amount: Number(amount),
        imageBase64,
        contentType: file.type || "image/jpeg",
      });
    },
    onSuccess: () => {
      setDone(true);
      setError(null);
      void qc.invalidateQueries({ queryKey: ["my-payment-slips"] });
    },
    onError: (e) =>
      setError(e instanceof ApiError ? e.message : "อัปโหลดไม่สำเร็จ"),
  });

  useEffect(() => {
    if (period && !amount) setAmount(String(period.amount));
  }, [period, amount]);

  return (
    <LiffShell title="ชำระค่าส่วนกลาง" backTo="/liff">
      {user ? (
        <p className="mb-3 text-sm text-[var(--color-muted)]">
          สวัสดี {user.displayName} · บ้าน {houseNo}
        </p>
      ) : (
        <p className="mb-3 text-sm text-[var(--color-muted)]">บ้าน {houseNo}</p>
      )}

      <div className="mb-4 flex rounded-[var(--radius-md)] bg-[var(--color-panel)] p-1">
        <TabBtn active={tab === "pay"} onClick={() => setTab("pay")}>
          ชำระเงิน
        </TabBtn>
        <TabBtn active={tab === "mine"} onClick={() => setTab("mine")}>
          สลิปของฉัน
        </TabBtn>
      </div>

      {tab === "mine" ? (
        <MySlipsList slips={mineData?.slips ?? []} onPay={() => setTab("pay")} />
      ) : (
        <>
          {period ? (
            <div className="mb-4 rounded-[var(--radius-lg)] bg-[var(--color-tile-yellow)] p-4">
              <div className="text-xs font-bold uppercase opacity-70">{period.label}</div>
              <div className="mt-1 font-display text-3xl font-extrabold">
                {formatBaht(period.amount)} <span className="text-lg">บาท</span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                <span className="rounded-full bg-white/60 px-2 py-0.5 text-xs font-bold">
                  {PERIOD_STATUS[period.status]?.label ?? period.status}
                </span>
                <span className="opacity-80">
                  {formatThaiDayMonth(period.uploadStart)} – {formatThaiDayMonth(period.uploadEnd)}
                </span>
              </div>
              <p className="mt-2 text-sm opacity-80">
                {PERIOD_STATUS[period.status]?.hint}
                {period.instructions ? ` · ${period.instructions}` : ""}
              </p>
            </div>
          ) : (
            <p className="mb-4 text-center text-[var(--color-muted)]">ยังไม่มีรอบชำระ</p>
          )}

          <div className="space-y-3">
            {(data?.accounts ?? []).map((acc) => (
              <div
                key={acc.id}
                className="rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-panel)] p-4"
              >
                <div className="font-display font-bold">{acc.bankName}</div>
                <div className="mt-1 text-sm">{acc.accountName}</div>
                <div className="mt-1 font-display text-xl font-extrabold tracking-wide">
                  {acc.accountNumber}
                </div>
                {acc.instructions ? (
                  <p className="mt-2 text-sm text-[var(--color-muted)]">{acc.instructions}</p>
                ) : null}
              </div>
            ))}
          </div>

          {canUpload && period && !done ? (
            <form
              className="mt-6 space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                setError(null);
                const fileInput = (e.currentTarget.elements.namedItem("slip") as HTMLInputElement)
                  ?.files?.[0];
                if (!fileInput) {
                  setError("กรุณาเลือกรูปสลิป");
                  return;
                }
                void submit.mutate(fileInput);
              }}
            >
              <h2 className="font-display font-bold">อัปโหลดสลิป</h2>
              <label className="block text-sm">
                <span className="mb-1 block font-bold text-[var(--color-muted)]">ยอดโอน (บาท) *</span>
                <input
                  className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-3"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block font-bold text-[var(--color-muted)]">รูปสลิป *</span>
                <input
                  name="slip"
                  type="file"
                  accept="image/*"
                  className="w-full text-sm"
                  required
                />
              </label>
              {error ? <p className="text-sm text-[var(--color-deficit)]">{error}</p> : null}
              <Button type="submit" variant="primary" className="w-full" disabled={submit.isPending}>
                {submit.isPending ? "กำลังส่ง..." : "ส่งสลิป"}
              </Button>
            </form>
          ) : null}

          {done ? (
            <div className="mt-6 rounded-[var(--radius-md)] bg-[var(--color-brand-soft)] p-4 text-center">
              <div className="text-3xl" aria-hidden>✅</div>
              <p className="mt-2 font-bold">ส่งสลิปแล้ว</p>
              <p className="text-sm text-[var(--color-muted)]">รอนิติตรวจสอบ</p>
              <Button className="mt-3 w-full" onClick={() => setTab("mine")}>
                ดูสลิปของฉัน
              </Button>
            </div>
          ) : null}

          {!canUpload && period && !done ? (
            <p className="mt-4 text-center text-sm text-[var(--color-muted)]">
              {period.status === "upcoming"
                ? "ยังไม่ถึงช่วงอัปโหลดสลิป"
                : "ปิดรับสลิปในรอบนี้แล้ว"}
            </p>
          ) : null}
        </>
      )}
    </LiffShell>
  );
}

function TabBtn({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className={`min-h-[var(--touch)] flex-1 rounded-[var(--radius-sm)] text-sm font-bold ${
        active
          ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
          : "text-[var(--color-muted)]"
      }`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function MySlipsList({
  slips,
  onPay,
}: {
  slips: PaymentSlipDto[];
  onPay: () => void;
}) {
  if (!slips.length) {
    return (
      <div className="space-y-4 text-center">
        <p className="text-[var(--color-muted)]">ยังไม่มีสลิปที่ส่ง</p>
        <Button variant="primary" className="w-full" onClick={onPay}>
          ไปอัปโหลดสลิป
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {slips.map((s) => (
        <article
          key={s.id}
          className="rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-panel)] p-4"
        >
          <div className="flex gap-3">
            {s.hasImage ? (
              <img
                src={`/api/liff/payment/slips/${s.id}/image`}
                alt="สลิป"
                className="h-20 w-20 shrink-0 rounded-[var(--radius-sm)] object-cover"
              />
            ) : null}
            <div className="min-w-0">
              <div className="font-display font-bold">{s.periodLabel}</div>
              <div className="text-sm">
                บ้าน {s.houseNo} · {formatBaht(s.amount)} บาท
              </div>
              <span className="mt-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">
                {PAYMENT_SLIP_STATUS_LABELS[s.status]}
              </span>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}