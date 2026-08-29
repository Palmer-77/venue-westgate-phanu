import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FinanceManualInput, FinanceSnapshotDto } from "@vwg/shared";
import { api, ApiError, downloadFile, fileToBase64 } from "../../lib/api";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";

type InputMode = "manual" | "excel";

function parseNum(raw: string): number | null {
  const n = Number(raw.replace(/,/g, "").trim());
  return Number.isFinite(n) ? n : null;
}

const DEFAULT_BUDGET_ITEMS: FinanceManualInput["budgetItems"] = [
  { label: "ค้ำยันต้นไม้", spent: 0, budget: 69_999 },
  { label: "เครื่องเขียน-วัสดุสำนักงาน", spent: 0, budget: 18_000 },
];

export function CmsFinancePage() {
  const qc = useQueryClient();
  const [mode, setMode] = useState<InputMode>("manual");
  const [preview, setPreview] = useState<{
    warnings: string[];
    errors: string[];
    snapshot: FinanceSnapshotDto;
  } | null>(null);
  const [fileB64, setFileB64] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);

  const { data } = useQuery({
    queryKey: ["finance-snapshots"],
    queryFn: () =>
      api.get<{ snapshots: FinanceSnapshotDto[] }>("/finance/snapshots"),
  });

  const previewMut = useMutation({
    mutationFn: (b64: string) =>
      api.post<{ preview: typeof preview }>("/finance/import/preview", {
        fileBase64: b64,
      }),
    onSuccess: (res) => {
      setPreview(res.preview as NonNullable<typeof preview>);
      setError(null);
    },
    onError: (e) =>
      setError(e instanceof ApiError ? e.message : "Preview ล้มเหลว"),
  });

  const commitMut = useMutation({
    mutationFn: () =>
      api.post("/finance/import/commit", { fileBase64: fileB64 }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["finance-snapshots"] });
      setPreview(null);
      setFileB64(null);
    },
  });

  const publishMut = useMutation({
    mutationFn: (id: string) => api.post(`/finance/snapshots/${id}/publish`),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["finance-snapshots"] }),
  });

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const b64 = await fileToBase64(file);
    setFileB64(b64);
    previewMut.mutate(b64);
  }

  async function handleDownloadTemplate() {
    setDownloadError(null);
    setDownloading("template");
    try {
      await downloadFile("/finance/template", "venue-westgate-finance-template.xlsx");
    } catch (e) {
      setDownloadError(e instanceof ApiError ? e.message : "ดาวน์โหลด template ล้มเหลว");
    } finally {
      setDownloading(null);
    }
  }

  async function handleExport(snapshot: FinanceSnapshotDto) {
    setDownloadError(null);
    setDownloading(snapshot.id);
    try {
      const safe = snapshot.periodLabel.replace(/[^\w\u0E00-\u0E7F-]+/g, "-");
      await downloadFile(
        `/finance/snapshots/${snapshot.id}/export`,
        `venue-westgate-finance-${safe}-${snapshot.status}.xlsx`,
      );
    } catch (e) {
      setDownloadError(e instanceof ApiError ? e.message : "Export ล้มเหลว");
    } finally {
      setDownloading(null);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-2xl font-extrabold">งบการเงิน</h1>
      <p className="mt-1 text-sm text-[var(--color-muted)]">
        กรอกเองใน CMS หรือนำเข้าจาก Excel — Publish แล้ว LIFF จะแสดงผล
      </p>

      <div className="mt-6 flex gap-2 rounded-[var(--radius-md)] bg-[var(--color-panel)] p-1">
        <ModeBtn active={mode === "manual"} onClick={() => setMode("manual")}>
          กรอกเอง
        </ModeBtn>
        <ModeBtn active={mode === "excel"} onClick={() => setMode("excel")}>
          นำเข้า Excel
        </ModeBtn>
      </div>

      {downloadError ? (
        <p className="mt-3 text-sm text-[var(--color-deficit)]">{downloadError}</p>
      ) : null}

      {mode === "manual" ? (
        <ManualFinanceForm
          onSuccess={() => void qc.invalidateQueries({ queryKey: ["finance-snapshots"] })}
        />
      ) : (
        <>
          <Card className="mt-4 space-y-4">
            <div>
              <h2 className="font-display font-bold">Template Excel</h2>
              <p className="mt-1 text-sm text-[var(--color-muted)]">
                ดาวน์โหลด template กรอกใน Excel แล้วนำเข้า
              </p>
            </div>
            <Button
              disabled={downloading === "template"}
              onClick={() => void handleDownloadTemplate()}
            >
              {downloading === "template" ? "กำลังดาวน์โหลด..." : "ดาวน์โหลด Template"}
            </Button>
          </Card>

          <Card className="mt-4 space-y-3">
            <div>
              <h2 className="font-display font-bold">นำเข้าไฟล์</h2>
              <p className="mt-1 text-sm text-[var(--color-muted)]">
                เลือกไฟล์ .xlsx ที่กรอกจาก template
              </p>
            </div>
            <input
              type="file"
              accept=".xlsx,.xls"
              className="block w-full text-sm"
              onChange={onFile}
            />
            {error ? <p className="text-sm text-[var(--color-deficit)]">{error}</p> : null}
          </Card>

          {preview ? (
            <Card className="mt-4">
              <h2 className="font-display font-bold">Preview</h2>
              <p className="mt-2 text-2xl font-extrabold text-[var(--color-deficit)]">
                {Math.round(preview.snapshot.netAmount).toLocaleString("th-TH")} บาท
              </p>
              <p className="text-sm">
                รายรับ {Math.round(preview.snapshot.income).toLocaleString()} · รายจ่าย{" "}
                {Math.round(preview.snapshot.expense).toLocaleString()}
              </p>
              {preview.warnings.map((w) => (
                <p key={w} className="mt-1 text-xs text-amber-700">
                  ⚠ {w}
                </p>
              ))}
              {preview.errors.map((e) => (
                <p key={e} className="mt-1 text-xs text-[var(--color-deficit)]">
                  ✕ {e}
                </p>
              ))}
              <Button
                variant="primary"
                className="mt-4"
                disabled={!!preview.errors.length || commitMut.isPending}
                onClick={() => commitMut.mutate()}
              >
                บันทึกเป็น Draft
              </Button>
            </Card>
          ) : null}
        </>
      )}

      <SnapshotList
        snapshots={data?.snapshots ?? []}
        downloading={downloading}
        onExport={handleExport}
        onPublish={(id) => publishMut.mutate(id)}
        publishPending={publishMut.isPending}
      />
    </div>
  );
}

function ModeBtn({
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

function ManualFinanceForm({ onSuccess }: { onSuccess: () => void }) {
  const [periodLabel, setPeriodLabel] = useState("Jan-Jul 2569");
  const [income, setIncome] = useState("1000000");
  const [expense, setExpense] = useState("1034673");
  const [netAmount, setNetAmount] = useState("-34673");
  const [netManual, setNetManual] = useState(false);
  const [showRunRate, setShowRunRate] = useState(false);
  const [runRateIncome, setRunRateIncome] = useState("");
  const [runRateExpense, setRunRateExpense] = useState("");
  const [runRateNet, setRunRateNet] = useState("");
  const [showBalance, setShowBalance] = useState(false);
  const [assets, setAssets] = useState("");
  const [liabilities, setLiabilities] = useState("");
  const [equity, setEquity] = useState("");
  const [budgetItems, setBudgetItems] = useState(DEFAULT_BUDGET_ITEMS);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (netManual) return;
    const inc = parseNum(income);
    const exp = parseNum(expense);
    if (inc != null && exp != null) setNetAmount(String(inc - exp));
  }, [income, expense, netManual]);

  const save = useMutation({
    mutationFn: (body: FinanceManualInput) =>
      api.post("/finance/manual/commit", body),
    onSuccess: () => {
      setFormError(null);
      onSuccess();
    },
    onError: (e) =>
      setFormError(e instanceof ApiError ? e.message : "บันทึกไม่สำเร็จ"),
  });

  function updateBudgetItem(
    index: number,
    field: "spent" | "budget",
    value: string,
  ) {
    const n = parseNum(value);
    setBudgetItems((items) =>
      items.map((item, i) =>
        i === index ? { ...item, [field]: n ?? 0 } : item,
      ),
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const inc = parseNum(income);
    const exp = parseNum(expense);
    const net = parseNum(netAmount);
    if (inc == null || exp == null || net == null) {
      setFormError("กรุณากรอกตัวเลขรายรับ รายจ่าย และสุทธิให้ถูกต้อง");
      return;
    }
    if (!periodLabel.trim()) {
      setFormError("กรุณาระบุช่วงเวลา");
      return;
    }

    const body: FinanceManualInput = {
      periodLabel: periodLabel.trim(),
      income: inc,
      expense: exp,
      netAmount: net,
      budgetItems,
    };

    if (showRunRate) {
      body.runRateIncome = parseNum(runRateIncome);
      body.runRateExpense = parseNum(runRateExpense);
      body.runRateNet = parseNum(runRateNet);
    }

    if (showBalance) {
      const a = parseNum(assets);
      const l = parseNum(liabilities);
      const eq = parseNum(equity);
      if (a != null || l != null || eq != null) {
        body.balanceSheet = {
          assets: a ?? 0,
          liabilities: l ?? 0,
          equity: eq ?? 0,
        };
      }
    }

    save.mutate(body);
  }

  return (
    <form className="mt-4 space-y-4" onSubmit={handleSubmit}>
      <Card className="space-y-4">
        <h2 className="font-display font-bold">ข้อมูลหลัก</h2>
        <Field label="ช่วงเวลา">
          <input
            className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-2"
            value={periodLabel}
            onChange={(e) => setPeriodLabel(e.target.value)}
            placeholder="Jan-Jul 2569"
            required
          />
        </Field>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="รายรับ (บาท)">
            <input
              className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-2"
              inputMode="decimal"
              value={income}
              onChange={(e) => setIncome(e.target.value)}
              required
            />
          </Field>
          <Field label="รายจ่าย (บาท)">
            <input
              className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-2"
              inputMode="decimal"
              value={expense}
              onChange={(e) => setExpense(e.target.value)}
              required
            />
          </Field>
          <Field label="สุทธิ (บาท)">
            <input
              className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-2"
              inputMode="decimal"
              value={netAmount}
              onChange={(e) => {
                setNetManual(true);
                setNetAmount(e.target.value);
              }}
              required
            />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={!netManual}
            onChange={(e) => {
              setNetManual(!e.target.checked);
              if (e.target.checked) {
                const inc = parseNum(income);
                const exp = parseNum(expense);
                if (inc != null && exp != null) setNetAmount(String(inc - exp));
              }
            }}
          />
          คำนวณสุทธิอัตโนมัติ (รายรับ − รายจ่าย)
        </label>
        {!netManual && parseNum(income) != null && parseNum(expense) != null ? (
          <p className="text-sm font-semibold text-[var(--color-deficit)]">
            สุทธิ: {parseNum(netAmount)?.toLocaleString("th-TH")} บาท
          </p>
        ) : null}
      </Card>

      <Card className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display font-bold">งบรายการที่ยังไม่ใช้</h2>
        </div>
        {budgetItems.map((item, i) => (
          <div key={item.label} className="grid gap-2 sm:grid-cols-3 sm:items-end">
            <Field label="รายการ">
              <input className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] bg-[var(--color-paper)] p-2" value={item.label} readOnly />
            </Field>
            <Field label="ใช้ไปแล้ว (บาท)">
              <input
                className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-2"
                inputMode="decimal"
                value={item.spent || item.spent === 0 ? String(item.spent) : ""}
                onChange={(e) => updateBudgetItem(i, "spent", e.target.value)}
              />
            </Field>
            <Field label="งบประมาณ (บาท)">
              <input
                className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-2"
                inputMode="decimal"
                value={item.budget || item.budget === 0 ? String(item.budget) : ""}
                onChange={(e) => updateBudgetItem(i, "budget", e.target.value)}
              />
            </Field>
          </div>
        ))}
      </Card>

      <Card className="space-y-3">
        <label className="flex items-center gap-2 text-sm font-bold">
          <input
            type="checkbox"
            checked={showRunRate}
            onChange={(e) => setShowRunRate(e.target.checked)}
          />
          กรอก Run-rate (ไม่บังคับ)
        </label>
        {showRunRate ? (
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Run-rate รายรับ">
              <input
                className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-2"
                inputMode="decimal"
                value={runRateIncome}
                onChange={(e) => setRunRateIncome(e.target.value)}
              />
            </Field>
            <Field label="Run-rate รายจ่าย">
              <input
                className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-2"
                inputMode="decimal"
                value={runRateExpense}
                onChange={(e) => setRunRateExpense(e.target.value)}
              />
            </Field>
            <Field label="Run-rate สุทธิ">
              <input
                className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-2"
                inputMode="decimal"
                value={runRateNet}
                onChange={(e) => setRunRateNet(e.target.value)}
              />
            </Field>
          </div>
        ) : null}
      </Card>

      <Card className="space-y-3">
        <label className="flex items-center gap-2 text-sm font-bold">
          <input
            type="checkbox"
            checked={showBalance}
            onChange={(e) => setShowBalance(e.target.checked)}
          />
          กรอกงบฐานะ (ไม่บังคับ)
        </label>
        {showBalance ? (
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="สินทรัพย์รวม">
              <input
                className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-2"
                inputMode="decimal"
                value={assets}
                onChange={(e) => setAssets(e.target.value)}
              />
            </Field>
            <Field label="หนี้สินรวม">
              <input
                className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-2"
                inputMode="decimal"
                value={liabilities}
                onChange={(e) => setLiabilities(e.target.value)}
              />
            </Field>
            <Field label="ทุนสะสม">
              <input
                className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-2"
                inputMode="decimal"
                value={equity}
                onChange={(e) => setEquity(e.target.value)}
              />
            </Field>
          </div>
        ) : null}
      </Card>

      {formError ? (
        <p className="text-sm text-[var(--color-deficit)]">{formError}</p>
      ) : null}

      <Button type="submit" variant="primary" disabled={save.isPending}>
        {save.isPending ? "กำลังบันทึก..." : "บันทึกเป็น Draft"}
      </Button>
    </form>
  );
}

function SnapshotList({
  snapshots,
  downloading,
  onExport,
  onPublish,
  publishPending,
}: {
  snapshots: FinanceSnapshotDto[];
  downloading: string | null;
  onExport: (s: FinanceSnapshotDto) => void;
  onPublish: (id: string) => void;
  publishPending: boolean;
}) {
  return (
    <div className="mt-8 space-y-3">
      <h2 className="font-display font-bold">Snapshots</h2>
      {snapshots.length === 0 ? (
        <Card className="text-center text-sm text-[var(--color-muted)]">
          ยังไม่มีข้อมูล — กรอกเองหรือนำเข้า Excel
        </Card>
      ) : (
        snapshots.map((s) => (
          <Card key={s.id}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="font-bold">{s.periodLabel}</span>
                <span
                  className={`ml-2 rounded-full px-2 py-0.5 text-xs font-bold uppercase ${
                    s.status === "published"
                      ? "bg-green-100 text-green-800"
                      : s.status === "draft"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {s.status}
                </span>
                <div className="mt-1 text-lg font-extrabold">
                  {Math.round(s.netAmount).toLocaleString("th-TH")} บาท
                </div>
                <div className="text-xs text-[var(--color-muted)]">
                  รายรับ {Math.round(s.income).toLocaleString()} · รายจ่าย{" "}
                  {Math.round(s.expense).toLocaleString()}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button disabled={downloading === s.id} onClick={() => void onExport(s)}>
                  {downloading === s.id ? "กำลัง Export..." : "Export Excel"}
                </Button>
                {s.status === "draft" ? (
                  <Button
                    variant="primary"
                    onClick={() => onPublish(s.id)}
                    disabled={publishPending}
                  >
                    Publish
                  </Button>
                ) : null}
              </div>
            </div>
          </Card>
        ))
      )}
    </div>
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
