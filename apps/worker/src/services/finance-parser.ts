import type {
  BudgetItem,
  BudgetOption,
  FinanceImportPreview,
  SavingsOption,
} from "@vwg/shared";
import * as XLSX from "xlsx";

function num(val: unknown): number | null {
  if (val == null || val === "") return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

function cell(
  sheet: XLSX.WorkSheet,
  ref: string,
): unknown {
  const c = sheet[ref];
  return c?.v ?? null;
}

function findRowByLabel(
  sheet: XLSX.WorkSheet,
  label: string,
  col = "C",
): number | null {
  const range = XLSX.utils.decode_range(sheet["!ref"] ?? "A1:A1");
  for (let r = range.s.r; r <= range.e.r; r++) {
    const ref = `${col}${r + 1}`;
    const val = sheet[ref]?.v;
    if (typeof val === "string" && val.includes(label)) return r + 1;
  }
  return null;
}

function parseBudgetItems(sheet: XLSX.WorkSheet | undefined): BudgetItem[] {
  if (!sheet) return [];
  const items: BudgetItem[] = [];
  const treeSupport = findRowByLabel(sheet, "ค้ำยันต้นไม้");
  const stationery = findRowByLabel(sheet, "เครื่องเขียน");
  if (treeSupport) {
    const budget = num(cell(sheet, `G${treeSupport}`)) ?? num(cell(sheet, `H${treeSupport}`)) ?? 0;
    const spent = num(cell(sheet, `F${treeSupport}`)) ?? 0;
    items.push({ label: "ค้ำยันต้นไม้", spent, budget });
  }
  if (stationery) {
    const budget = num(cell(sheet, `G${stationery}`)) ?? num(cell(sheet, `H${stationery}`)) ?? 0;
    const spent = num(cell(sheet, `F${stationery}`)) ?? 0;
    items.push({ label: "เครื่องเขียน-วัสดุสำนักงาน", spent, budget });
  }
  return items;
}

function parseBalanceSheet(sheet: XLSX.WorkSheet | undefined) {
  if (!sheet) return null;
  const assetsRow = findRowByLabel(sheet, "สินทรัพย์รวม") ?? findRowByLabel(sheet, "รวมสินทรัพย์");
  const liabilitiesRow = findRowByLabel(sheet, "หนี้สินรวม") ?? findRowByLabel(sheet, "รวมหนี้สิน");
  const equityRow = findRowByLabel(sheet, "ทุนสะสม") ?? findRowByLabel(sheet, "ทุนสะสมสุทธิ");
  const col = "G";
  const assets = assetsRow ? num(cell(sheet, `${col}${assetsRow}`)) : null;
  const liabilities = liabilitiesRow ? num(cell(sheet, `${col}${liabilitiesRow}`)) : null;
  const equity = equityRow ? num(cell(sheet, `${col}${equityRow}`)) : null;
  if (assets == null && liabilities == null && equity == null) return null;
  return {
    assets: assets ?? 0,
    liabilities: liabilities ?? 0,
    equity: equity ?? 0,
  };
}

export function defaultBudgetOptions(): BudgetOption[] {
  return [
    {
      label: "Option 1 (ประหยัดกว่า)",
      total: 342_000,
      fundRemaining: 509_690,
      items: [
        { name: "บริษัทบริหาร — เวอร์ติภัทร", amount: 64_200 * 12 / 12, note: "64,200/เดือน" },
        { name: "ไม้ค้ำยันต้นไม้ — ไม้ยูคาต่อ", amount: 12_000 },
        { name: "ซ่อมสระว่ายน้ำ+ปั๊มน้ำ", amount: 130_000 },
        { name: "ติดตั้งโซล่าเซลล์", amount: 200_000 },
      ],
    },
    {
      label: "Option 2 (มาตรฐานสูงกว่า)",
      total: 375_000,
      fundRemaining: 476_690,
      items: [
        { name: "บริษัทบริหาร — SC Able", amount: 74_900, note: "74,900/เดือน" },
        { name: "ไม้ค้ำยันต้นไม้ — อัพเกรดเหล็ก", amount: 45_000 },
        { name: "ซ่อมสระว่ายน้ำ+ปั๊มน้ำ", amount: 130_000 },
        { name: "ติดตั้งโซล่าเซลล์", amount: 200_000 },
      ],
    },
  ];
}

export function defaultSavingsOptions(): SavingsOption[] {
  return [
    {
      title: "โซล่าเซลล์ (สโมสร)",
      summary: "ประหยัด ~31,186 บาท/ปี ถ้าผลิตได้ 540 หน่วย/เดือน",
      details: "แนะนำคุ้มไว โซล่า — 175,000–210,000 บาท",
    },
    {
      title: "ไม้ค้ำยันต้นไม้ (เหล็ก vs ไม้ยูคา)",
      summary: "เทียบราคาเหล็กจริง 7 เจ้า — คุ้มทุนขึ้นกับราคาต่อต้น",
    },
    {
      title: "ไฟแสงจันทร์ → เสาโซล่าเซลล์",
      summary: "ประหยัด ~33,600–46,800 บาท/ปี",
    },
  ];
}

export function parseFinanceWorkbook(buffer: ArrayBuffer): FinanceImportPreview {
  const warnings: string[] = [];
  const errors: string[] = [];

  const wb = XLSX.read(buffer, { type: "array" });
  const compare = wb.Sheets["Compare"];
  const actual = wb.Sheets["Actual Jan-Jul"] ?? wb.Sheets["Actual Jan-Jul "];
  const balance = wb.Sheets["รูป2_งบฐานะ"];

  if (!compare) {
    errors.push('ไม่พบชีต "Compare"');
    return {
      warnings,
      errors,
      snapshot: {
        periodLabel: "Jan-Jul 2569",
        netAmount: 0,
        income: 0,
        expense: 0,
        budgetItems: [],
        budgetOptions: defaultBudgetOptions(),
        savingsOptions: defaultSavingsOptions(),
      },
    };
  }

  const income = num(cell(compare, "G12"));
  const expense = num(cell(compare, "G47"));
  const net = num(cell(compare, "G48"));
  const runRateIncome = num(cell(compare, "H12"));
  const runRateExpense = num(cell(compare, "H47"));
  const runRateNet = num(cell(compare, "H48"));

  if (income == null) errors.push("ไม่พบรายรับ G12");
  if (expense == null) errors.push("ไม่พบรายจ่าย G47");
  if (net == null) errors.push("ไม่พบสุทธิ G48");

  if (net != null && Math.abs(net - -34673.29) > 1) {
    warnings.push(
      `สุทธิ Jan-Jul (${Math.round(net).toLocaleString()}) ไม่ตรงกับค่าอ้างอิง -34,673`,
    );
  }

  const budgetItems = parseBudgetItems(actual);
  const balanceSheet = parseBalanceSheet(balance);

  if (budgetItems.length === 0) {
    warnings.push("ไม่พบรายการงบที่ยังไม่ใช้ — ใช้ค่าเริ่มต้นจาก plan");
    budgetItems.push(
      { label: "ค้ำยันต้นไม้", spent: 0, budget: 69_999 },
      { label: "เครื่องเขียน-วัสดุสำนักงาน", spent: 0, budget: 18_000 },
    );
  }

  return {
    warnings,
    errors,
    snapshot: {
      periodLabel: "Jan-Jul 2569",
      netAmount: net ?? 0,
      income: income ?? 0,
      expense: expense ?? 0,
      runRateNet,
      runRateIncome,
      runRateExpense,
      balanceSheet,
      budgetItems,
      budgetOptions: defaultBudgetOptions(),
      savingsOptions: defaultSavingsOptions(),
    },
  };
}
