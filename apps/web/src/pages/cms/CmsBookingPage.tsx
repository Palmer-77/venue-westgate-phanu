import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BOOKING_STATUS_LABELS,
  DAY_OF_WEEK_LABELS,
  addDays,
  businessDate,
  formatThaiDayMonth,
  formatTimeRange,
  type BookingDto,
  type BookingStatus,
  type FacilityBlockDto,
  type FacilityScheduleRuleDto,
} from "@vwg/shared";
import { api } from "../../lib/api";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { useCan } from "../../lib/permissions";
import { useAuth } from "../../lib/auth";

type Tab = "requests" | "hours" | "blocks";

const TIME_PRESETS = [
  { id: "morning", label: "เช้า", startTime: "09:00", endTime: "12:00" },
  { id: "afternoon", label: "บ่าย", startTime: "13:00", endTime: "17:00" },
  { id: "evening", label: "เย็น", startTime: "17:00", endTime: "21:00" },
] as const;

export function CmsBookingPage() {
  const { user } = useAuth();
  const canEdit = useCan(user?.role, "booking", "create");
  const [tab, setTab] = useState<Tab>("requests");

  const { data: bookingsData } = useQuery({
    queryKey: ["bookings"],
    queryFn: () => api.get<{ bookings: BookingDto[] }>("/bookings"),
  });
  const pendingCount = (bookingsData?.bookings ?? []).filter(
    (b) => b.status === "pending",
  ).length;

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="font-display text-2xl font-extrabold">จองพื้นที่ส่วนกลาง</h1>
      <p className="mt-1 text-sm text-[var(--color-muted)]">
        ตั้งเวลาเปิดประจำครั้งเดียว ลูกบ้านจองได้ทันที ปิดเฉพาะวันพิเศษเมื่อจำเป็น
      </p>

      <div className="mt-6 flex flex-wrap gap-2">
        <TabButton
          active={tab === "requests"}
          onClick={() => setTab("requests")}
          badge={pendingCount || undefined}
        >
          คำขอจอง
        </TabButton>
        <TabButton active={tab === "hours"} onClick={() => setTab("hours")}>
          เวลาเปิดประจำ
        </TabButton>
        <TabButton active={tab === "blocks"} onClick={() => setTab("blocks")}>
          ปิดวันพิเศษ
        </TabButton>
      </div>

      <div className="mt-6">
        {tab === "requests" ? <RequestsTab /> : null}
        {tab === "hours" ? <HoursTab canEdit={canEdit} /> : null}
        {tab === "blocks" ? <BlocksTab canEdit={canEdit} /> : null}
      </div>
    </div>
  );
}

function TabButton({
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
      className={`inline-flex min-h-[var(--touch)] items-center gap-2 rounded-[var(--radius-md)] px-4 text-sm font-bold transition ${
        active
          ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
          : "border border-[var(--color-line)] bg-[var(--color-panel)] text-[var(--color-muted)]"
      }`}
      onClick={onClick}
    >
      {children}
      {badge ? (
        <span className="rounded-full bg-[var(--color-deficit)] px-2 py-0.5 text-xs text-[var(--vnwg-white)]">
          {badge}
        </span>
      ) : null}
    </button>
  );
}

function RequestsTab() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<BookingStatus | "all">("pending");

  const { data } = useQuery({
    queryKey: ["bookings"],
    queryFn: () => api.get<{ bookings: BookingDto[] }>("/bookings"),
  });

  const update = useMutation({
    mutationFn: ({ id, status }: { id: string; status: BookingStatus }) =>
      api.patch(`/bookings/${id}`, { status }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["bookings"] }),
  });

  const bookings = (data?.bookings ?? []).filter(
    (b) => filter === "all" || b.status === filter,
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["pending", "รออนุมัติ"],
            ["approved", "อนุมัติแล้ว"],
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

      {bookings.length === 0 ? (
        <Card className="text-center text-[var(--color-muted)]">
          ไม่มีรายการในหมวดนี้
        </Card>
      ) : (
        bookings.map((b) => (
          <Card key={b.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="font-display text-lg font-bold">{b.facilityName}</div>
                <div className="mt-1 text-sm">
                  {formatThaiDayMonth(b.slotDate)}, {" "}
                  {formatTimeRange(b.startTime, b.endTime)}
                </div>
                <div className="mt-2 text-sm">
                  บ้าน <span className="font-bold">{b.houseNo}</span>
                  {b.lineDisplayName ? (
                    <span className="text-[var(--color-muted)]">, LINE: {b.lineDisplayName}</span>
                  ) : null}
                </div>
                {b.note ? (
                  <p className="mt-2 rounded-[var(--radius-sm)] bg-[var(--color-paper)] p-2 text-sm">
                    {b.note}
                  </p>
                ) : null}
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusColor(b.status)}`}>
                {BOOKING_STATUS_LABELS[b.status]}
              </span>
            </div>

            {b.status === "pending" ? (
              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  variant="primary"
                  onClick={() => update.mutate({ id: b.id, status: "approved" })}
                  disabled={update.isPending}
                >
                  อนุมัติ
                </Button>
                <Button
                  onClick={() => update.mutate({ id: b.id, status: "rejected" })}
                  disabled={update.isPending}
                >
                  ไม่อนุมัติ
                </Button>
              </div>
            ) : null}
          </Card>
        ))
      )}
    </div>
  );
}

type DayGrid = Record<number, Set<string>>;

function buildGrid(rules: FacilityScheduleRuleDto[]): DayGrid {
  const grid: DayGrid = {};
  for (let d = 0; d < 7; d++) grid[d] = new Set();
  for (const rule of rules) {
    const preset = TIME_PRESETS.find(
      (p) => p.startTime === rule.startTime && p.endTime === rule.endTime,
    );
    if (preset) grid[rule.dayOfWeek]?.add(preset.id);
  }
  return grid;
}

function gridToRules(facilityId: string, grid: DayGrid) {
  const rules: {
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    label: string;
  }[] = [];
  for (let day = 0; day < 7; day++) {
    for (const presetId of grid[day] ?? []) {
      const preset = TIME_PRESETS.find((p) => p.id === presetId)!;
      rules.push({
        dayOfWeek: day,
        startTime: preset.startTime,
        endTime: preset.endTime,
        label: preset.label,
      });
    }
  }
  void facilityId;
  return rules;
}

function HoursTab({ canEdit }: { canEdit: boolean }) {
  const qc = useQueryClient();
  const [facilityId, setFacilityId] = useState("fac_club");
  const [grid, setGrid] = useState<DayGrid>(() => buildGrid([]));
  const [message, setMessage] = useState<string | null>(null);

  const { data: facilities } = useQuery({
    queryKey: ["facilities"],
    queryFn: () => api.get<{ facilities: { id: string; name: string }[] }>("/facilities"),
  });

  const { data: rulesData } = useQuery({
    queryKey: ["schedule-rules", facilityId],
    queryFn: () =>
      api.get<{ rules: FacilityScheduleRuleDto[] }>(
        `/schedule-rules?facilityId=${facilityId}`,
      ),
  });

  useEffect(() => {
    setGrid(buildGrid(rulesData?.rules ?? []));
  }, [rulesData?.rules, facilityId]);

  const save = useMutation({
    mutationFn: () =>
      api.put("/schedule-rules", {
        facilityId,
        rules: gridToRules(facilityId, grid),
      }),
    onSuccess: () => {
      setMessage("บันทึกตารางเปิดแล้ว");
      void qc.invalidateQueries({ queryKey: ["schedule-rules"] });
      void qc.invalidateQueries({ queryKey: ["availability"] });
    },
  });

  function toggle(day: number, presetId: string) {
    if (!canEdit) return;
    setGrid((prev) => {
      const next = { ...prev, [day]: new Set(prev[day]) };
      if (next[day].has(presetId)) next[day].delete(presetId);
      else next[day].add(presetId);
      return next;
    });
    setMessage(null);
  }

  function applyWeekdays() {
    if (!canEdit) return;
    setGrid((prev) => {
      const next: DayGrid = { ...prev };
      for (let d = 1; d <= 5; d++) {
        next[d] = new Set(["morning", "afternoon", "evening"]);
      }
      return next;
    });
  }

  return (
    <div className="space-y-4">
      <Card className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <label className="block text-sm">
            <span className="mb-1 block font-bold text-[var(--color-muted)]">พื้นที่</span>
            <select
              className="rounded-[var(--radius-sm)] border p-2"
              value={facilityId}
              onChange={(e) => setFacilityId(e.target.value)}
            >
              {(facilities?.facilities ?? []).map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </label>
          {canEdit ? (
            <button
              type="button"
              className="text-sm font-bold text-[var(--color-brand)]"
              onClick={applyWeekdays}
            >
              ตั้งวันทำงานทุกช่วง
            </button>
          ) : null}
        </div>

        <p className="text-sm text-[var(--color-muted)]">
          เลือกช่วงเวลาที่เปิดให้จองในแต่ละวัน ระบบจะใช้ซ้ำทุกสัปดาห์โดยอัตโนมัติ
        </p>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <thead>
              <tr className="text-left text-[var(--color-muted)]">
                <th className="pb-2 pr-2 font-bold">วัน</th>
                {TIME_PRESETS.map((p) => (
                  <th key={p.id} className="pb-2 px-1 font-bold text-center">
                    {p.label}
                    <div className="text-[10px] font-normal">
                      {formatTimeRange(p.startTime, p.endTime)}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DAY_OF_WEEK_LABELS.map((label, day) => (
                <tr key={label} className="border-t border-[var(--color-line)]">
                  <td className="py-3 pr-2 font-semibold">{label}</td>
                  {TIME_PRESETS.map((p) => {
                    const on = grid[day]?.has(p.id);
                    return (
                      <td key={p.id} className="py-3 px-1 text-center">
                        <button
                          type="button"
                          disabled={!canEdit}
                          className={`h-10 w-full max-w-[88px] rounded-[var(--radius-md)] text-xs font-bold transition ${
                            on
                              ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                              : "border border-[var(--color-line)] bg-[var(--color-panel)] text-[var(--color-muted)]"
                          }`}
                          onClick={() => toggle(day, p.id)}
                        >
                          {on ? "เปิด" : "ปิด"}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {canEdit ? (
          <Button
            variant="primary"
            disabled={save.isPending}
            onClick={() => {
              setMessage(null);
              save.mutate();
            }}
          >
            บันทึกตารางเปิด
          </Button>
        ) : null}
        {message ? (
          <p className="text-sm font-semibold text-[var(--color-brand)]">{message}</p>
        ) : null}
      </Card>
    </div>
  );
}

function BlocksTab({ canEdit }: { canEdit: boolean }) {
  const qc = useQueryClient();
  const today = businessDate();
  const [facilityId, setFacilityId] = useState("fac_club");
  const [blockDate, setBlockDate] = useState(today);
  const [wholeDay, setWholeDay] = useState(true);
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const { data: facilities } = useQuery({
    queryKey: ["facilities"],
    queryFn: () => api.get<{ facilities: { id: string; name: string }[] }>("/facilities"),
  });

  const { data: blocksData } = useQuery({
    queryKey: ["blocks", today],
    queryFn: () =>
      api.get<{ blocks: FacilityBlockDto[] }>(
        `/blocks?from=${today}&to=${addDays(today, 60)}`,
      ),
  });

  const create = useMutation({
    mutationFn: () =>
      api.post("/blocks", {
        facilityId,
        blockDate,
        startTime: wholeDay ? null : "09:00",
        endTime: wholeDay ? null : "21:00",
        reason: reason.trim() || undefined,
      }),
    onSuccess: () => {
      setMessage("ปิดวันเรียบร้อย");
      setReason("");
      void qc.invalidateQueries({ queryKey: ["blocks"] });
      void qc.invalidateQueries({ queryKey: ["availability"] });
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/blocks/${id}`),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["blocks"] }),
  });

  const blocks = useMemo(
    () =>
      (blocksData?.blocks ?? []).filter(
        (b) => facilityId === "all" || b.facilityId === facilityId,
      ),
    [blocksData?.blocks, facilityId],
  );

  return (
    <div className="space-y-6">
      {canEdit ? (
        <Card className="space-y-4">
          <h2 className="font-display font-bold">ปิดวันพิเศษ</h2>
          <p className="text-sm text-[var(--color-muted)]">
            ใช้เมื่อซ่อมบำรุงหรือมีกิจกรรม ลูกบ้านจะจองวันนั้นไม่ได้
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            <label className="block text-sm">
              <span className="mb-1 block font-bold text-[var(--color-muted)]">พื้นที่</span>
              <select
                className="w-full rounded-[var(--radius-sm)] border p-2"
                value={facilityId}
                onChange={(e) => setFacilityId(e.target.value)}
              >
                {(facilities?.facilities ?? []).map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-bold text-[var(--color-muted)]">วันที่</span>
              <input
                type="date"
                className="w-full rounded-[var(--radius-sm)] border p-2"
                value={blockDate}
                min={today}
                onChange={(e) => setBlockDate(e.target.value)}
              />
            </label>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={wholeDay}
              onChange={(e) => setWholeDay(e.target.checked)}
            />
            ปิดทั้งวัน
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-bold text-[var(--color-muted)]">เหตุผล (ไม่บังคับ)</span>
            <input
              className="w-full rounded-[var(--radius-sm)] border p-2"
              value={reason}
              placeholder="เช่น ซ่อมบำรุงสนาม"
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <Button
            variant="primary"
            disabled={create.isPending}
            onClick={() => {
              setMessage(null);
              create.mutate();
            }}
          >
            บันทึกการปิด
          </Button>
          {message ? (
            <p className="text-sm font-semibold text-[var(--color-brand)]">{message}</p>
          ) : null}
        </Card>
      ) : null}

      <div className="space-y-2">
        <h2 className="font-display text-sm font-bold text-[var(--color-muted)]">
          วันที่ปิด (60 วันข้างหน้า)
        </h2>
        {blocks.length === 0 ? (
          <Card className="text-center text-[var(--color-muted)]">ยังไม่มีวันปิด</Card>
        ) : (
          blocks.map((b) => (
            <Card key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{b.facilityName}</span>
                <span>{formatThaiDayMonth(b.blockDate)}</span>
                <span className="text-sm">
                  {!b.startTime ? "ทั้งวัน" : formatTimeRange(b.startTime, b.endTime!)}
                </span>
                {b.reason ? (
                  <p className="mt-1 text-sm text-[var(--color-muted)]">{b.reason}</p>
                ) : null}
              </div>
              {canEdit ? (
                <button
                  type="button"
                  className="text-xs font-bold text-[var(--color-deficit)]"
                  onClick={() => remove.mutate(b.id)}
                >
                  ลบ
                </button>
              ) : null}
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

function statusColor(status: BookingStatus): string {
  switch (status) {
    case "pending":
      return "bg-[var(--color-paper-2)] text-[var(--color-ink)]";
    case "approved":
      return "bg-[var(--color-accent)] text-[var(--color-accent-ink)]";
    case "rejected":
      return "bg-[var(--color-deficit-bg)] text-[var(--color-deficit)]";
    default:
      return "bg-[var(--color-paper-2)] text-[var(--color-muted)]";
  }
}
