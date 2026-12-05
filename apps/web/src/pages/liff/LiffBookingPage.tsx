import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BOOKING_STATUS_LABELS,
  addDays,
  businessDate,
  formatThaiDayMonth,
  formatThaiWeekday,
  formatTimeRange,
  nextDays,
  type BookingDto,
  type FacilityDto,
  type AvailabilityWindowDto,
} from "@vwg/shared";
import { api, ApiError } from "../../lib/api";
import { useLiffAuth } from "../../lib/liff-auth";
import { Button } from "../../components/ui/Button";
import { LiffShell } from "../../components/liff/LiffShell";
import { LiffMemberGate } from "../../components/liff/LiffMemberGate";

type Step = "place" | "date" | "time" | "confirm" | "done";

const FACILITY_META: Record<string, { hint: string }> = {
  fac_club: {
    hint: "ห้องประชุม, จัดกิจกรรม",
  },
  fac_field: {
    hint: "ออกกำลังกาย, ใช้สนาม",
  },
};

export function LiffBookingPage() {
  return (
    <LiffMemberGate title="จองพื้นที่ส่วนกลาง">
      {({ houseNo }) => <LiffBookingContent houseNo={houseNo} />}
    </LiffMemberGate>
  );
}

function LiffBookingContent({ houseNo }: { houseNo: string }) {
  const { user, loading } = useLiffAuth();
  const qc = useQueryClient();
  const today = businessDate();

  const [step, setStep] = useState<Step>("place");
  const [facilityId, setFacilityId] = useState<string | null>(null);
  const [date, setDate] = useState<string>(today);
  const [selectedStart, setSelectedStart] = useState<string | null>(null);
  const [selectedEnd, setSelectedEnd] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BookingDto | null>(null);
  const [tab, setTab] = useState<"book" | "mine">("book");

  const dates = useMemo(() => nextDays(today, 14), [today]);
  const rangeEnd = addDays(today, 13);

  const { data: facilitiesData } = useQuery({
    queryKey: ["public-facilities"],
    queryFn: () => api.get<{ facilities: FacilityDto[] }>("/public/facilities"),
  });

  const { data: availabilityData, isFetching: slotsLoading } = useQuery({
    queryKey: ["public-availability", facilityId, today, rangeEnd],
    queryFn: () =>
      api.get<{ windows: AvailabilityWindowDto[] }>(
        `/public/availability?from=${today}&to=${rangeEnd}${facilityId ? `&facilityId=${facilityId}` : ""}`,
      ),
    enabled: !!facilityId,
  });

  const { data: mineData } = useQuery({
    queryKey: ["my-bookings"],
    queryFn: () => api.get<{ bookings: BookingDto[] }>("/liff/bookings/mine"),
    enabled: tab === "mine",
  });

  const facilities = facilitiesData?.facilities ?? [];
  const windowsForDate = (availabilityData?.windows ?? []).filter((w) => w.slotDate === date);
  const selectedWindow =
    windowsForDate.find(
      (w) => w.startTime === selectedStart && w.endTime === selectedEnd,
    ) ?? null;
  const selectedFacility = facilities.find((f) => f.id === facilityId) ?? null;

  const availabilityByDate = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const w of availabilityData?.windows ?? []) {
      if (w.available) map.set(w.slotDate, true);
      else if (!map.has(w.slotDate)) map.set(w.slotDate, false);
    }
    return map;
  }, [availabilityData?.windows]);

  const submit = useMutation({
    mutationFn: () =>
      api.post<{ booking: BookingDto }>("/liff/bookings", {
        facilityId,
        slotDate: date,
        startTime: selectedStart,
        endTime: selectedEnd,
        note: note.trim() || undefined,
      }),
    onSuccess: (res) => {
      setResult(res.booking);
      setStep("done");
      void qc.invalidateQueries({ queryKey: ["public-availability"] });
      void qc.invalidateQueries({ queryKey: ["my-bookings"] });
      void qc.invalidateQueries({ queryKey: ["house-activity"] });
    },
    onError: (e) =>
      setError(e instanceof ApiError ? e.message : "จองไม่สำเร็จ"),
  });

  function resetBooking() {
    setStep("place");
    setFacilityId(null);
    setDate(today);
    setSelectedStart(null);
    setSelectedEnd(null);
    setNote("");
    setError(null);
    setResult(null);
  }

  if (loading) {
    return (
      <LiffShell title="จองพื้นที่ส่วนกลาง" backTo="/liff">
        <p className="text-[var(--color-muted)]">กำลังโหลด…</p>
      </LiffShell>
    );
  }

  return (
    <LiffShell title="จองพื้นที่ส่วนกลาง" backTo="/liff">
      {user ? (
        <p className="mb-3 text-sm text-[var(--color-muted)]">
          สวัสดี {user.displayName}, บ้าน {houseNo}
        </p>
      ) : (
        <p className="mb-3 text-sm text-[var(--color-muted)]">บ้าน {houseNo}</p>
      )}

      <div className="mb-4 flex rounded-[var(--radius-md)] bg-[var(--color-panel)] p-1">
        <TabBtn active={tab === "book"} onClick={() => setTab("book")}>
          จองใหม่
        </TabBtn>
        <TabBtn active={tab === "mine"} onClick={() => setTab("mine")}>
          การจองของบ้าน
        </TabBtn>
      </div>

      {tab === "mine" ? (
        <MyBookingsList bookings={mineData?.bookings ?? []} onBookAgain={resetBooking} />
      ) : step === "done" && result ? (
        <SuccessPanel booking={result} onNew={resetBooking} />
      ) : (
        <>
          <StepIndicator step={step} />

          {step === "place" ? (
            <section className="space-y-3">
              <h2 className="font-display text-base font-bold">เลือกพื้นที่</h2>
              <div className="grid gap-3">
                {facilities.map((f) => {
                  const meta = FACILITY_META[f.id] ?? {
                    hint: f.description ?? "",
                  };
                  return (
                    <button
                      key={f.id}
                      type="button"
                      className="flex min-h-[var(--touch)] items-center justify-between gap-4 border-[var(--rule-bar)] border-[var(--color-rule)] bg-[var(--color-paper)] p-4 text-left hover:bg-[var(--color-accent)]"
                      onClick={() => {
                        setFacilityId(f.id);
                        setStep("date");
                        setError(null);
                      }}
                    >
                      <div className="min-w-0">
                        <div className="font-display text-lg font-extrabold">{f.name}</div>
                        <div className="text-sm opacity-75">{meta.hint}</div>
                      </div>
                      <span className="text-sm font-bold">เลือก</span>
                    </button>
                  );
                })}
              </div>
            </section>
          ) : null}

          {step === "date" && selectedFacility ? (
            <section className="space-y-3">
              <StepBack onClick={() => setStep("place")} />
              <h2 className="font-display text-base font-bold">
                เลือกวันสำหรับ {selectedFacility.name}
              </h2>
              <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                {dates.map((d) => {
                  const isToday = d === today;
                  const active = d === date;
                  const hasOpen = availabilityByDate.get(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      disabled={hasOpen === false}
                      className={`flex min-w-[72px] shrink-0 flex-col items-center rounded-[var(--radius-md)] border px-3 py-2 transition ${
                        hasOpen === false
                          ? "cursor-not-allowed border-[var(--color-line)] bg-[var(--color-paper)] opacity-40"
                          : active
                            ? "border-[var(--color-brand)] bg-[var(--color-brand-soft)] font-bold"
                            : "border-[var(--color-line)] bg-[var(--color-panel)]"
                      }`}
                      onClick={() => {
                        setDate(d);
                        setSelectedStart(null);
                        setSelectedEnd(null);
                        setStep("time");
                      }}
                    >
                      <span className="text-xs text-[var(--color-muted)]">
                        {formatThaiWeekday(d)}
                      </span>
                      <span className="text-sm">{formatThaiDayMonth(d)}</span>
                      {isToday ? (
                        <span className="mt-1 text-[10px] font-bold text-[var(--color-brand)]">
                          วันนี้
                        </span>
                      ) : hasOpen ? (
                        <span className="mt-1 text-[10px] font-bold text-[var(--color-brand)]">
                          ว่าง
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </section>
          ) : null}

          {step === "time" && selectedFacility ? (
            <section className="space-y-3">
              <StepBack
                onClick={() => {
                  setStep("date");
                  setSelectedStart(null);
    setSelectedEnd(null);
                }}
              />
              <h2 className="font-display text-base font-bold">
                เลือกเวลาในวัน {formatThaiWeekday(date)} {formatThaiDayMonth(date)}
              </h2>
              {slotsLoading ? (
                <p className="text-sm text-[var(--color-muted)]">กำลังโหลดช่วงเวลา…</p>
              ) : windowsForDate.length === 0 ? (
                <EmptySlots hint="วันนี้ไม่เปิดให้จอง ลองเลือกวันอื่น หรือติดต่อนิติ" />
              ) : (
                <div className="grid gap-2">
                  {windowsForDate.map((window) => {
                    const full = !window.available;
                    const spots = window.capacity - window.bookedCount;
                    const selected =
                      selectedStart === window.startTime &&
                      selectedEnd === window.endTime;
                    return (
                      <button
                        key={`${window.startTime}-${window.endTime}`}
                        type="button"
                        disabled={full}
                        className={`flex min-h-[var(--touch)] items-center justify-between rounded-[var(--radius-md)] border px-4 py-3 text-left transition ${
                          full
                            ? "cursor-not-allowed border-[var(--color-line)] bg-[var(--color-paper)] opacity-50"
                            : selected
                              ? "border-[var(--color-brand)] bg-[var(--color-brand-soft)]"
                              : "border-[var(--color-line)] bg-[var(--color-panel)] active:scale-[0.99]"
                        }`}
                        onClick={() => {
                          if (full) return;
                          setSelectedStart(window.startTime);
                          setSelectedEnd(window.endTime);
                          setStep("confirm");
                          setError(null);
                        }}
                      >
                        <span className="font-semibold">
                          {window.label ? `${window.label}: ` : ""}
                          {formatTimeRange(window.startTime, window.endTime)}
                        </span>
                        <span
                          className={`text-xs font-bold ${full ? "text-[var(--color-deficit)]" : "text-[var(--color-brand)]"}`}
                        >
                          {full ? "เต็ม/ปิด" : `ว่าง ${spots}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          ) : null}

          {step === "confirm" && selectedWindow && selectedFacility ? (
            <section className="space-y-4">
              <StepBack
                onClick={() => {
                  setStep("time");
                  setError(null);
                }}
              />
              <h2 className="font-display text-base font-bold">ยืนยันการจอง</h2>

              <div className="border-[var(--rule-bar)] border-[var(--color-rule)] bg-[var(--color-paper-2)] p-4">
                <div className="text-sm font-bold text-[var(--color-muted)]">สรุปรายการ</div>
                <div className="mt-1 font-display text-lg font-extrabold">
                  {selectedFacility.name}
                </div>
                <div className="mt-2 text-sm">
                  {formatThaiWeekday(selectedWindow.slotDate)}{" "}
                  {formatThaiDayMonth(selectedWindow.slotDate)}
                </div>
                <div className="text-sm font-semibold">
                  {formatTimeRange(selectedWindow.startTime, selectedWindow.endTime)}
                </div>
              </div>

              <div className="rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-paper)] p-3 text-sm">
                <span className="text-[var(--color-muted)]">บ้านเลขที่</span>
                <div className="font-bold">{houseNo}</div>
              </div>

              <label className="block">
                <span className="mb-1 block text-xs font-bold text-[var(--color-muted)]">
                  หมายเหตุ (ถ้ามี)
                </span>
                <input
                  className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-3"
                  placeholder="เช่น งานวันเกิดลูก"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </label>

              <p className="text-xs text-[var(--color-muted)]">
                หลังส่งคำขอ นิติจะตรวจสอบและแจ้งผลอนุมัติผ่าน LINE
              </p>

              {error ? (
                <p className="text-sm font-semibold text-[var(--color-deficit)]">{error}</p>
              ) : null}

              <Button
                variant="primary"
                className="w-full"
                disabled={submit.isPending}
                onClick={() => {
                  setError(null);
                  void submit.mutate();
                }}
              >
                {submit.isPending ? "กำลังส่งคำขอ…" : "ยืนยันจอง"}
              </Button>
            </section>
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
      className={`min-h-[var(--touch)] flex-1 rounded-[var(--radius-sm)] text-sm font-bold transition ${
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

function StepIndicator({ step }: { step: Step }) {
  const steps: { id: Step; label: string }[] = [
    { id: "place", label: "พื้นที่" },
    { id: "date", label: "วัน" },
    { id: "time", label: "เวลา" },
    { id: "confirm", label: "ยืนยัน" },
  ];
  const idx = steps.findIndex((s) => s.id === step);
  return (
    <div className="mb-5 flex gap-1">
      {steps.map((s, i) => (
        <div key={s.id} className="flex flex-1 flex-col items-center gap-1">
          <div
            className={`h-1.5 w-full rounded-full ${
              i <= idx ? "bg-[var(--color-brand)]" : "bg-[var(--color-line)]"
            }`}
          />
          <span
            className={`text-[10px] font-bold ${i <= idx ? "text-[var(--color-brand)]" : "text-[var(--color-muted)]"}`}
          >
            {s.label}
          </span>
        </div>
      ))}
    </div>
  );
}

function StepBack({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      className="mb-2 text-sm font-bold text-[var(--color-brand)]"
      onClick={onClick}
    >
      ← ย้อนกลับ
    </button>
  );
}

function EmptySlots({ hint }: { hint: string }) {
  return (
    <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--color-line)] p-6 text-center">
      <div className="text-sm font-bold text-[var(--color-muted)]">ช่วงเวลาว่าง</div>
      <p className="mt-2 text-sm text-[var(--color-muted)]">{hint}</p>
    </div>
  );
}

function SuccessPanel({
  booking,
  onNew,
}: {
  booking: BookingDto;
  onNew: () => void;
}) {
  return (
    <div className="space-y-4 text-center">
      <div className="border-b-[var(--rule-bar)] border-[var(--color-rule)] pb-3 text-sm font-bold text-[var(--color-muted)]">ส่งคำขอแล้ว</div>
      <h2 className="font-display text-xl font-extrabold">ส่งคำขอจองแล้ว</h2>
      <p className="text-sm text-[var(--color-muted)]">
        สถานะ: {BOOKING_STATUS_LABELS[booking.status]}
      </p>
      <div className="rounded-[var(--radius-lg)] bg-[var(--color-brand-soft)] p-4 text-left text-sm">
        <div className="font-bold">{booking.facilityName}</div>
        <div>
          {formatThaiDayMonth(booking.slotDate)}, {" "}
          {formatTimeRange(booking.startTime, booking.endTime)}
        </div>
        <div className="mt-1 text-[var(--color-muted)]">บ้าน {booking.houseNo}</div>
      </div>
      <Button variant="primary" className="w-full" onClick={onNew}>
        จองครั้งใหม่
      </Button>
    </div>
  );
}

function MyBookingsList({
  bookings,
  onBookAgain,
}: {
  bookings: BookingDto[];
  onBookAgain: () => void;
}) {
  if (!bookings.length) {
    return (
      <div className="space-y-4 text-center">
        <EmptySlots hint="ยังไม่มีการจองของสมาชิกในบ้านนี้" />
        <Button variant="primary" className="w-full" onClick={onBookAgain}>
          จองพื้นที่
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {bookings.map((b) => (
        <article
          key={b.id}
          className="rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-panel)] p-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 font-display font-bold">{b.facilityName}</div>
            <StatusBadge status={b.status} />
          </div>
          <div className="mt-1 text-sm">
            {formatThaiDayMonth(b.slotDate)}, {formatTimeRange(b.startTime, b.endTime)}
          </div>
          <div className="mt-1 text-xs text-[var(--color-muted)]">บ้าน {b.houseNo} · จองโดย {b.lineDisplayName || "สมาชิกในบ้าน"}</div>
        </article>
      ))}
    </div>
  );
}

function StatusBadge({ status }: { status: BookingDto["status"] }) {
  const colors: Record<BookingDto["status"], string> = {
    pending: "bg-[var(--color-paper-2)] text-[var(--color-ink)]",
    approved: "bg-[var(--color-accent)] text-[var(--color-accent-ink)]",
    rejected: "bg-[var(--color-deficit-bg)] text-[var(--color-deficit)]",
    cancelled: "bg-[var(--color-paper-2)] text-[var(--color-muted)]",
  };
  return (
    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${colors[status]}`}>
      {BOOKING_STATUS_LABELS[status]}
    </span>
  );
}
