import type { CmsRole } from "./roles.js";

export type UserDto = {
  id: string;
  name: string;
  username: string;
  role: CmsRole;
  active?: boolean;
};

export type LiffUserDto = {
  lineUserId: string;
  displayName: string;
  pictureUrl?: string | null;
};

export type ResidentMemberStatus = "pending" | "approved" | "rejected";

export const RESIDENT_STATUS_LABELS: Record<ResidentMemberStatus, string> = {
  pending: "รออนุมัติ",
  approved: "อนุมัติแล้ว",
  rejected: "ไม่อนุมัติ",
};

export type HouseMemberDto = {
  id: string;
  houseId: string;
  houseNo: string;
  lineUserId: string;
  displayName: string;
  residentName: string;
  status: ResidentMemberStatus;
  adminNote?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type FinanceSnapshotStatus = "draft" | "published" | "archived";

export type BudgetItem = {
  label: string;
  spent: number;
  budget: number;
};

export type BudgetOption = {
  label: string;
  items: { name: string; amount: number; note?: string }[];
  total: number;
  fundRemaining: number;
};

export type SavingsOption = {
  title: string;
  summary: string;
  details?: string;
};

export type FinanceSnapshotDto = {
  id: string;
  status: FinanceSnapshotStatus;
  periodLabel: string;
  netAmount: number;
  income: number;
  expense: number;
  runRateNet?: number | null;
  runRateIncome?: number | null;
  runRateExpense?: number | null;
  balanceSheet?: {
    assets: number;
    liabilities: number;
    equity: number;
  } | null;
  budgetItems: BudgetItem[];
  budgetOptions: BudgetOption[];
  savingsOptions: SavingsOption[];
  sourceFileHash?: string | null;
  importedBy?: string | null;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type FinanceManualInput = {
  periodLabel: string;
  income: number;
  expense: number;
  netAmount?: number;
  runRateIncome?: number | null;
  runRateExpense?: number | null;
  runRateNet?: number | null;
  balanceSheet?: {
    assets: number;
    liabilities: number;
    equity: number;
  } | null;
  budgetItems: BudgetItem[];
};

export type FinanceImportPreview = {
  warnings: string[];
  errors: string[];
  snapshot: Omit<FinanceSnapshotDto, "id" | "status" | "createdAt" | "updatedAt">;
};

export type AnnouncementDto = {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PaymentInfoDto = {
  id: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  qrImageKey?: string | null;
  instructions?: string | null;
  sortOrder: number;
  active: boolean;
};

export type PaymentPeriodStatus = "open" | "upcoming" | "closed";

export type PaymentPeriodDto = {
  id: string;
  label: string;
  amount: number;
  uploadStart: string;
  uploadEnd: string;
  status: PaymentPeriodStatus;
  instructions?: string | null;
  active: boolean;
};

export type PaymentSlipStatus = "pending" | "approved" | "rejected";

export const PAYMENT_SLIP_STATUS_LABELS: Record<PaymentSlipStatus, string> = {
  pending: "รอตรวจสอบ",
  approved: "อนุมัติแล้ว",
  rejected: "ไม่อนุมัติ",
};

export type PaymentSlipDto = {
  id: string;
  periodId: string;
  periodLabel: string;
  houseNo: string;
  amount: number;
  status: PaymentSlipStatus;
  lineUserId?: string | null;
  lineDisplayName?: string | null;
  adminNote?: string | null;
  hasImage: boolean;
  createdAt: string;
  updatedAt: string;
};

export type PublicPaymentDto = {
  accounts: PaymentInfoDto[];
  currentPeriod: PaymentPeriodDto | null;
};

export type ContactDto = {
  id: string;
  name: string;
  roleLabel: string;
  phone?: string | null;
  lineUrl?: string | null;
  sortOrder: number;
  active: boolean;
};

export type RepairCategoryDto = {
  id: string;
  name: string;
  active: boolean;
};

export type RepairTicketStatus =
  | "open"
  | "in_progress"
  | "resolved"
  | "closed";

export type RepairTicketDto = {
  id: string;
  categoryId: string;
  categoryName: string;
  houseNo: string;
  description: string;
  imageKeys: string[];
  status: RepairTicketStatus;
  lineUserId?: string | null;
  lineDisplayName?: string | null;
  adminNote?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type FacilityDto = {
  id: string;
  name: string;
  description?: string | null;
  active: boolean;
  capacity: number;
};

export type FacilityScheduleRuleDto = {
  id: string;
  facilityId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  label?: string | null;
};

export type FacilityBlockDto = {
  id: string;
  facilityId: string;
  facilityName?: string;
  blockDate: string;
  startTime?: string | null;
  endTime?: string | null;
  reason?: string | null;
};

export type AvailabilityWindowDto = {
  facilityId: string;
  facilityName: string;
  slotDate: string;
  startTime: string;
  endTime: string;
  label?: string | null;
  available: boolean;
  bookedCount: number;
  capacity: number;
};

export const DAY_OF_WEEK_LABELS = [
  "อาทิตย์",
  "จันทร์",
  "อังคาร",
  "พุธ",
  "พฤหัส",
  "ศุกร์",
  "เสาร์",
] as const;

export type BookingStatus = "pending" | "approved" | "rejected" | "cancelled";

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  pending: "รออนุมัติ",
  approved: "อนุมัติแล้ว",
  rejected: "ไม่อนุมัติ",
  cancelled: "ยกเลิก",
};

export type BookingDto = {
  id: string;
  facilityId: string;
  facilityName: string;
  slotDate: string;
  startTime: string;
  endTime: string;
  houseNo: string;
  lineUserId?: string | null;
  lineDisplayName?: string | null;
  status: BookingStatus;
  note?: string | null;
  createdAt: string;
  updatedAt: string;
};
