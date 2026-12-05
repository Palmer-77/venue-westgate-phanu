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

export type FinanceDocumentDto = {
  id: string;
  title: string;
  periodLabel: string | null;
  fileName: string;
  fileSize: number;
  uploadedAt: string;
  uploadedBy?: string;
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

export type HouseActivityDto = {
  id: string;
  kind: "booking" | "repair";
  title: string;
  description: string;
  status: BookingStatus | RepairTicketStatus;
  houseNo: string;
  lineUserId: string | null;
  lineDisplayName: string | null;
  createdAt: string;
  updatedAt: string;
};

export type DashboardSummaryDto = {
  generatedAt: string;
  attentionTotal: number;
  counts: {
    residentsPending: number;
    residentsApproved: number;
    repairsOpen: number;
    repairsInProgress: number;
    repairsResolved: number;
    bookingsPending: number;
    bookingsApproved: number;
    financeDocuments: number;
    announcementsPublished: number;
    announcementsDraft: number;
    contactsActive: number;
    usersActive: number;
  };
  recent: {
    pendingResidents: Array<{
      id: string;
      houseNo: string;
      residentName: string;
      displayName: string;
      createdAt: string;
    }>;
    openRepairs: Array<{
      id: string;
      houseNo: string;
      categoryName: string;
      description: string;
      status: RepairTicketStatus;
      createdAt: string;
    }>;
    pendingBookings: Array<{
      id: string;
      houseNo: string;
      facilityName: string;
      slotDate: string;
      startTime: string;
      endTime: string;
      createdAt: string;
    }>;
    latestDocuments: Array<{
      id: string;
      title: string;
      periodLabel: string | null;
      uploadedAt: string;
    }>;
    latestAnnouncements: Array<{
      id: string;
      title: string;
      publishedAt: string | null;
      createdAt: string;
    }>;
  };
};
