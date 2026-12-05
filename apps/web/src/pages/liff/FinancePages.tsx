import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { formatThaiDate, RESIDENT_STATUS_LABELS, type FinanceDocumentDto } from "@vwg/shared";
import { api } from "../../lib/api";
import { useResidentProfile } from "../../lib/resident";
import { LiffShell, MenuTile } from "../../components/liff/LiffShell";
import { Button } from "../../components/ui/Button";

export function LiffHomePage() {
  const { member, loading: residentLoading, isApproved, isPending, needsRegister } =
    useResidentProfile();

  return (
    <LiffShell title="เมนูหลัก">
      {!residentLoading && !isApproved ? (
        <div className="mb-4 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-panel)] p-4">
          {needsRegister ? (
            <>
              <div className="font-display font-bold">ลงทะเบียนลูกบ้าน</div>
              <p className="mt-1 text-sm text-[var(--color-muted)]">
                ลงทะเบียนและรออนุมัติจากนิติก่อนจองและแจ้งซ่อม
              </p>
              <Link to="/liff/register" className="mt-3 inline-block">
                <Button variant="primary">ลงทะเบียน</Button>
              </Link>
            </>
          ) : isPending && member ? (
            <>
              <div className="font-display font-bold">รออนุมัติจากนิติ</div>
              <p className="mt-1 text-sm text-[var(--color-muted)]">
                บ้าน {member.houseNo}, {member.residentName}, {RESIDENT_STATUS_LABELS[member.status]}
              </p>
            </>
          ) : null}
        </div>
      ) : null}

      {isApproved && member ? (
        <p className="mb-4 text-sm text-[var(--color-muted)]">
          บ้าน {member.houseNo}, {member.residentName}
        </p>
      ) : null}

      <div className="menu-grid">
        <MenuTile to="/liff/finance" title="งบการเงิน" subtitle="เปิดดูเอกสาร PDF" />
        <MenuTile to="/liff/announcements" title="ประกาศข่าวสาร" subtitle="อัปเดตล่าสุด" />
        <MenuTile to="/liff/repairs" title="แจ้งซ่อม/ปัญหา" subtitle="ส่งเรื่องออนไลน์" />
        <MenuTile to="/liff/booking" title="จองพื้นที่ส่วนกลาง" subtitle="สโมสร / สนาม" />
        <MenuTile to="/liff/activity" title="กิจกรรมของบ้าน" subtitle="รายการจองและแจ้งซ่อมของสมาชิก" />
        <MenuTile to="/liff/contact" title="ติดต่อนิติ" subtitle="เบอร์ / LINE กรรมการ" />
      </div>
    </LiffShell>
  );
}

export function LiffFinanceHubPage() {
  const [selectedDocument, setSelectedDocument] = useState<FinanceDocumentDto | null>(null);
  const { data, isLoading } = useQuery({
    queryKey: ["public-finance-documents"],
    queryFn: () => api.get<{ documents: FinanceDocumentDto[] }>("/public/finance/documents"),
  });
  const documents = data?.documents ?? [];

  return (
    <LiffShell title="งบการเงิน" backTo="/liff">
      <section className="surface-card space-y-3 p-4" aria-labelledby="finance-pdfs-title">
        <div>
          <h2 id="finance-pdfs-title" className="font-display font-bold">เอกสารงบการเงิน</h2>
          <p className="mt-1 text-sm text-[var(--color-muted)]">เลือกไฟล์ PDF เพื่อเปิดดู</p>
        </div>
        {isLoading ? <p className="text-sm text-[var(--color-muted)]">กำลังโหลดเอกสาร…</p> : null}
        {documents.map((doc) => (
          <button
            key={doc.id}
            type="button"
            className="flex min-h-14 w-full items-center justify-between gap-3 border-b border-[var(--color-rule)] px-1 py-2 text-left last:border-0"
            onClick={() => setSelectedDocument(doc)}
          >
            <span className="min-w-0">
              <span className="block truncate font-semibold">{doc.title}</span>
              <span className="block text-xs font-normal text-[var(--color-muted)]">
                {[doc.periodLabel, formatThaiDate(doc.uploadedAt)].filter(Boolean).join(" · ")}
              </span>
            </span>
            <span className="shrink-0 font-semibold text-[var(--color-brand)]">เปิด PDF</span>
          </button>
        ))}
        {data && documents.length === 0 ? (
          <p className="text-sm text-[var(--color-muted)]">ยังไม่มีเอกสารงบการเงิน</p>
        ) : null}
        {selectedDocument ? (
          <div className="space-y-2 border-t border-[var(--color-rule)] pt-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="min-w-0 truncate font-semibold">{selectedDocument.title}</h3>
              <button type="button" className="shrink-0 text-sm font-semibold text-[var(--color-brand)]" onClick={() => setSelectedDocument(null)}>
                ปิด
              </button>
            </div>
            <iframe
              className="h-[68svh] min-h-80 w-full rounded-[var(--radius-control)] border border-[var(--color-rule)] bg-[var(--vnwg-white)]"
              src={`/api/public/finance/documents/${selectedDocument.id}/file`}
              title={`Preview PDF: ${selectedDocument.title}`}
            />
            <a className="text-sm font-semibold" href={`/api/public/finance/documents/${selectedDocument.id}/file`} target="_blank" rel="noreferrer">
              เปิด PDF เต็มหน้าจอ
            </a>
          </div>
        ) : null}
      </section>
    </LiffShell>
  );
}
