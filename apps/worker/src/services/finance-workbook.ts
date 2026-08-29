import type { FinanceSnapshotDto } from "@vwg/shared";
import * as XLSX from "xlsx";

function setCell(sheet: XLSX.WorkSheet, ref: string, value: string | number) {
  sheet[ref] = { t: typeof value === "number" ? "n" : "s", v: value };
}

function ensureRange(sheet: XLSX.WorkSheet, ref: string) {
  const cell = XLSX.utils.decode_cell(ref);
  const cur = sheet["!ref"]
    ? XLSX.utils.decode_range(sheet["!ref"])
    : { s: { r: 0, c: 0 }, e: { r: 0, c: 0 } };
  cur.s.r = Math.min(cur.s.r, cell.r);
  cur.s.c = Math.min(cur.s.c, cell.c);
  cur.e.r = Math.max(cur.e.r, cell.r);
  cur.e.c = Math.max(cur.e.c, cell.c);
  sheet["!ref"] = XLSX.utils.encode_range(cur);
}

function writeCell(sheet: XLSX.WorkSheet, ref: string, value: string | number) {
  setCell(sheet, ref, value);
  ensureRange(sheet, ref);
}

function buildInstructionsSheet(): XLSX.WorkSheet {
  const rows = [
    ["คำแนะนำการกรอก Template งบการเงิน Venue Westgate"],
    [],
    ["1. ชีต Compare — กรอกตัวเลขในคอลัมน์ G (บังคับ) และ H (ถ้ามี run-rate)"],
    ["   · G12 = รายรับ Jan-Jul"],
    ["   · G47 = รายจ่าย Jan-Jul"],
    ["   · G48 = สุทธิ Jan-Jul"],
    ["   · H12, H47, H48 = run-rate (ไม่บังคับ)"],
    [],
    ["2. ชีต Actual Jan-Jul — งบรายการที่ยังไม่ใช้"],
    ["   · คอลัมน์ C = ชื่อรายการ (ต้องมีคำว่า ค้ำยันต้นไม้ และ เครื่องเขียน)"],
    ["   · คอลัมน์ F = ใช้ไปแล้ว (spent)"],
    ["   · คอลัมน์ G = งบประมาณ (budget)"],
    [],
    ["3. ชีต รูป2_งบฐานะ — งบฐานะการเงิน"],
    ["   · คอลัมน์ C = ชื่อรายการ (สินทรัพย์รวม / หนี้สินรวม / ทุนสะสม)"],
    ["   · คอลัมน์ G = จำนวนเงิน"],
    [],
    ["4. บันทึกเป็น .xlsx แล้วนำเข้าใน CMS → งบการเงิน"],
    ["5. ตรวจ Preview ก่อนกด บันทึกเป็น Draft → Publish"],
  ];
  return XLSX.utils.aoa_to_sheet(rows);
}

function buildCompareSheet(snapshot?: Partial<FinanceSnapshotDto>): XLSX.WorkSheet {
  const sheet: XLSX.WorkSheet = {};
  writeCell(sheet, "A1", "Compare — งบการเงิน Venue Westgate");
  writeCell(sheet, "A2", "ช่วงเวลา (อ้างอิง): Jan-Jul 2569");
  writeCell(sheet, "F10", "รายการ");
  writeCell(sheet, "G10", "ยอดจริง (บาท)");
  writeCell(sheet, "H10", "Run-rate (บาท)");

  writeCell(sheet, "F12", "รายรับ Jan-Jul");
  writeCell(sheet, "F47", "รายจ่าย Jan-Jul");
  writeCell(sheet, "F48", "สุทธิ Jan-Jul");

  if (snapshot?.income != null) {
    writeCell(sheet, "G12", snapshot.income);
  } else if (!snapshot) {
    writeCell(sheet, "G12", 1_000_000);
    writeCell(sheet, "A3", "ตัวอย่าง — แก้เป็นตัวเลขจริงก่อนนำเข้า");
  }
  if (snapshot?.expense != null) {
    writeCell(sheet, "G47", snapshot.expense);
  } else if (!snapshot) {
    writeCell(sheet, "G47", 1_034_673);
  }
  if (snapshot?.netAmount != null) {
    writeCell(sheet, "G48", snapshot.netAmount);
  } else if (!snapshot) {
    writeCell(sheet, "G48", -34_673);
  }
  if (snapshot?.runRateIncome != null) writeCell(sheet, "H12", snapshot.runRateIncome);
  if (snapshot?.runRateExpense != null) writeCell(sheet, "H47", snapshot.runRateExpense);
  if (snapshot?.runRateNet != null) writeCell(sheet, "H48", snapshot.runRateNet);

  sheet["!cols"] = [{ wch: 4 }, { wch: 4 }, { wch: 4 }, { wch: 4 }, { wch: 28 }, { wch: 18 }, { wch: 18 }];
  return sheet;
}

function buildActualSheet(snapshot?: Partial<FinanceSnapshotDto>): XLSX.WorkSheet {
  const sheet: XLSX.WorkSheet = {};
  writeCell(sheet, "A1", "Actual Jan-Jul — งบรายการ");
  writeCell(sheet, "C3", "รายการ");
  writeCell(sheet, "F3", "ใช้ไปแล้ว (F)");
  writeCell(sheet, "G3", "งบประมาณ (G)");

  const items = snapshot?.budgetItems ?? [
    { label: "ค้ำยันต้นไม้", spent: 0, budget: 69_999 },
    { label: "เครื่องเขียน-วัสดุสำนักงาน", spent: 0, budget: 18_000 },
  ];

  let row = 5;
  for (const item of items) {
    const searchLabel = item.label.includes("เครื่องเขียน") ? "เครื่องเขียน" : item.label;
    writeCell(sheet, `C${row}`, searchLabel);
    writeCell(sheet, `F${row}`, item.spent);
    writeCell(sheet, `G${row}`, item.budget);
    row += 1;
  }

  sheet["!cols"] = [{ wch: 4 }, { wch: 4 }, { wch: 32 }, { wch: 4 }, { wch: 4 }, { wch: 16 }, { wch: 16 }];
  return sheet;
}

function buildBalanceSheet(snapshot?: Partial<FinanceSnapshotDto>): XLSX.WorkSheet {
  const sheet: XLSX.WorkSheet = {};
  writeCell(sheet, "A1", "รูป2_งบฐานะ");
  writeCell(sheet, "C3", "รายการ");
  writeCell(sheet, "G3", "จำนวน (G)");

  const bs = snapshot?.balanceSheet ?? { assets: 0, liabilities: 0, equity: 0 };
  writeCell(sheet, "C5", "สินทรัพย์รวม");
  writeCell(sheet, "G5", bs.assets);
  writeCell(sheet, "C6", "หนี้สินรวม");
  writeCell(sheet, "G6", bs.liabilities);
  writeCell(sheet, "C7", "ทุนสะสม");
  writeCell(sheet, "G7", bs.equity);

  sheet["!cols"] = [{ wch: 4 }, { wch: 4 }, { wch: 24 }, { wch: 4 }, { wch: 4 }, { wch: 4 }, { wch: 18 }];
  return sheet;
}

export function buildFinanceTemplateWorkbook(): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, buildInstructionsSheet(), "คำแนะนำ");
  XLSX.utils.book_append_sheet(wb, buildCompareSheet(), "Compare");
  XLSX.utils.book_append_sheet(wb, buildActualSheet(), "Actual Jan-Jul");
  XLSX.utils.book_append_sheet(wb, buildBalanceSheet(), "รูป2_งบฐานะ");
  return wb;
}

export function buildFinanceExportWorkbook(snapshot: FinanceSnapshotDto): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, buildCompareSheet(snapshot), "Compare");
  XLSX.utils.book_append_sheet(wb, buildActualSheet(snapshot), "Actual Jan-Jul");
  XLSX.utils.book_append_sheet(wb, buildBalanceSheet(snapshot), "รูป2_งบฐานะ");
  return wb;
}

export function workbookToArrayBuffer(wb: XLSX.WorkBook): ArrayBuffer {
  const out = XLSX.write(wb, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
  return out;
}

export function workbookToBase64(wb: XLSX.WorkBook): string {
  const bytes = new Uint8Array(workbookToArrayBuffer(wb));
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

export function templateFilename(): string {
  return "venue-westgate-finance-template.xlsx";
}

export function exportFilename(snapshot: FinanceSnapshotDto): string {
  const safe = snapshot.periodLabel.replace(/[^\w\u0E00-\u0E7F-]+/g, "-");
  return `venue-westgate-finance-${safe}-${snapshot.status}.xlsx`;
}
