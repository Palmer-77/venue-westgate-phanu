import {
  assertPermission,
  nowIso,
  type FinanceImportPreview,
  type FinanceManualInput,
  type FinanceSnapshotDto,
} from "@vwg/shared";
import { AppError, newId, parseJson, type Env } from "../lib/env";
import { parseFinanceWorkbook, defaultBudgetOptions, defaultSavingsOptions } from "./finance-parser";
import {
  buildFinanceExportWorkbook,
  buildFinanceTemplateWorkbook,
  exportFilename,
  templateFilename,
  workbookToArrayBuffer,
} from "./finance-workbook";

function mapSnapshot(row: Record<string, unknown>): FinanceSnapshotDto {
  return {
    id: String(row.id),
    status: row.status as FinanceSnapshotDto["status"],
    periodLabel: String(row.period_label),
    netAmount: Number(row.net_amount),
    income: Number(row.income),
    expense: Number(row.expense),
    runRateNet: row.run_rate_net == null ? null : Number(row.run_rate_net),
    runRateIncome:
      row.run_rate_income == null ? null : Number(row.run_rate_income),
    runRateExpense:
      row.run_rate_expense == null ? null : Number(row.run_rate_expense),
    balanceSheet: parseJson(String(row.balance_sheet_json ?? ""), null),
    budgetItems: parseJson(String(row.budget_items_json ?? "[]"), []),
    budgetOptions: parseJson(String(row.budget_options_json ?? "[]"), []),
    savingsOptions: parseJson(String(row.savings_options_json ?? "[]"), []),
    sourceFileHash: row.source_file_hash ? String(row.source_file_hash) : null,
    importedBy: row.imported_by ? String(row.imported_by) : null,
    publishedAt: row.published_at ? String(row.published_at) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export async function previewFinanceImport(
  base64: string,
): Promise<FinanceImportPreview> {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  return parseFinanceWorkbook(bytes.buffer);
}

export async function commitFinanceImport(
  env: Env,
  base64: string,
  userId: string,
  actorRole: string,
): Promise<FinanceSnapshotDto> {
  assertPermission(actorRole, "finance", "create");
  const preview = await previewFinanceImport(base64);
  if (preview.errors.length > 0) {
    throw new AppError(preview.errors.join("; "), 400);
  }

  const id = newId("fin");
  const ts = nowIso();
  const hashBuffer = await crypto.subtle.digest(
    "SHA-256",
    Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)),
  );
  const hash = Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  const s = preview.snapshot;
  await env.DB.prepare(
    `INSERT INTO finance_snapshots (
      id, status, period_label, net_amount, income, expense,
      run_rate_net, run_rate_income, run_rate_expense,
      balance_sheet_json, budget_items_json, budget_options_json, savings_options_json,
      source_file_hash, imported_by, created_at, updated_at
    ) VALUES (?, 'draft', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      id,
      s.periodLabel,
      s.netAmount,
      s.income,
      s.expense,
      s.runRateNet ?? null,
      s.runRateIncome ?? null,
      s.runRateExpense ?? null,
      JSON.stringify(s.balanceSheet ?? null),
      JSON.stringify(s.budgetItems),
      JSON.stringify(s.budgetOptions),
      JSON.stringify(s.savingsOptions),
      hash,
      userId,
      ts,
      ts,
    )
    .run();

  await env.DB.prepare(
    `INSERT INTO finance_import_logs (id, snapshot_id, warnings_json, errors_json, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  )
    .bind(newId("log"), id, JSON.stringify(preview.warnings), JSON.stringify([]), ts)
    .run();

  const row = await env.DB.prepare(`SELECT * FROM finance_snapshots WHERE id = ?`)
    .bind(id)
    .first();
  if (!row) throw new AppError("บันทึกไม่สำเร็จ", 500);
  return mapSnapshot(row);
}

export async function commitFinanceManual(
  env: Env,
  input: FinanceManualInput,
  userId: string,
  actorRole: string,
): Promise<FinanceSnapshotDto> {
  assertPermission(actorRole, "finance", "create");

  const netAmount = input.netAmount ?? input.income - input.expense;
  const id = newId("fin");
  const ts = nowIso();

  await env.DB.prepare(
    `INSERT INTO finance_snapshots (
      id, status, period_label, net_amount, income, expense,
      run_rate_net, run_rate_income, run_rate_expense,
      balance_sheet_json, budget_items_json, budget_options_json, savings_options_json,
      source_file_hash, imported_by, created_at, updated_at
    ) VALUES (?, 'draft', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?)`,
  )
    .bind(
      id,
      input.periodLabel.trim(),
      netAmount,
      input.income,
      input.expense,
      input.runRateNet ?? null,
      input.runRateIncome ?? null,
      input.runRateExpense ?? null,
      JSON.stringify(input.balanceSheet ?? null),
      JSON.stringify(input.budgetItems),
      JSON.stringify(defaultBudgetOptions()),
      JSON.stringify(defaultSavingsOptions()),
      userId,
      ts,
      ts,
    )
    .run();

  await env.DB.prepare(
    `INSERT INTO finance_import_logs (id, snapshot_id, warnings_json, errors_json, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  )
    .bind(newId("log"), id, JSON.stringify(["บันทึกด้วยการกรอกเอง"]), JSON.stringify([]), ts)
    .run();

  const row = await env.DB.prepare(`SELECT * FROM finance_snapshots WHERE id = ?`)
    .bind(id)
    .first();
  if (!row) throw new AppError("บันทึกไม่สำเร็จ", 500);
  return mapSnapshot(row);
}

export async function publishFinanceSnapshot(
  env: Env,
  id: string,
  actorRole: string,
): Promise<FinanceSnapshotDto> {
  assertPermission(actorRole, "finance", "publish");
  const row = await env.DB.prepare(`SELECT * FROM finance_snapshots WHERE id = ?`)
    .bind(id)
    .first();
  if (!row) throw new AppError("ไม่พบ snapshot", 404);

  const ts = nowIso();
  await env.DB.prepare(
    `UPDATE finance_snapshots SET status = 'archived', updated_at = ? WHERE status = 'published'`,
  )
    .bind(ts)
    .run();
  await env.DB.prepare(
    `UPDATE finance_snapshots SET status = 'published', published_at = ?, updated_at = ? WHERE id = ?`,
  )
    .bind(ts, ts, id)
    .run();

  const updated = await env.DB.prepare(`SELECT * FROM finance_snapshots WHERE id = ?`)
    .bind(id)
    .first();
  return mapSnapshot(updated!);
}

export async function listFinanceSnapshots(env: Env): Promise<FinanceSnapshotDto[]> {
  const { results } = await env.DB.prepare(
    `SELECT * FROM finance_snapshots ORDER BY created_at DESC LIMIT 20`,
  ).all();
  return (results ?? []).map((r) => mapSnapshot(r));
}

export async function getFinanceSnapshotById(
  env: Env,
  id: string,
): Promise<FinanceSnapshotDto | null> {
  const row = await env.DB.prepare(`SELECT * FROM finance_snapshots WHERE id = ?`)
    .bind(id)
    .first();
  return row ? mapSnapshot(row) : null;
}

export function buildFinanceTemplateFile(): { buffer: ArrayBuffer; filename: string } {
  const wb = buildFinanceTemplateWorkbook();
  return { buffer: workbookToArrayBuffer(wb), filename: templateFilename() };
}

export async function exportFinanceSnapshotFile(
  env: Env,
  id: string,
  actorRole: string,
): Promise<{ buffer: ArrayBuffer; filename: string }> {
  assertPermission(actorRole, "finance", "read");
  const snapshot = await getFinanceSnapshotById(env, id);
  if (!snapshot) throw new AppError("ไม่พบ snapshot", 404);
  const wb = buildFinanceExportWorkbook(snapshot);
  return { buffer: workbookToArrayBuffer(wb), filename: exportFilename(snapshot) };
}

export async function getPublishedFinance(env: Env): Promise<FinanceSnapshotDto | null> {
  const row = await env.DB.prepare(
    `SELECT * FROM finance_snapshots WHERE status = 'published' ORDER BY published_at DESC LIMIT 1`,
  ).first();
  return row ? mapSnapshot(row) : null;
}
