import { useQuery } from "@tanstack/react-query";
import type { AnnouncementDto, ContactDto } from "@vwg/shared";
import { api } from "../../lib/api";
import { LiffShell } from "../../components/liff/LiffShell";

export function LiffAnnouncementsPage() {
  const { data } = useQuery({
    queryKey: ["public-announcements"],
    queryFn: () =>
      api.get<{ announcements: AnnouncementDto[] }>("/public/announcements"),
  });
  return (
    <LiffShell title="ประกาศข่าวสาร" backTo="/liff">
      <div className="space-y-3">
        {(data?.announcements ?? []).map((a) => (
          <article
            key={a.id}
            className="rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-panel)] p-4"
          >
            {a.pinned ? (
              <span className="text-xs font-bold text-[var(--color-brand)]">ปักหมุด</span>
            ) : null}
            <h2 className="font-display font-bold">{a.title}</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm">{a.body}</p>
          </article>
        ))}
        {!data?.announcements?.length ? (
          <p className="text-center text-[var(--color-muted)]">ยังไม่มีประกาศ</p>
        ) : null}
      </div>
    </LiffShell>
  );
}

export function LiffContactPage() {
  const { data } = useQuery({
    queryKey: ["public-contacts"],
    queryFn: () => api.get<{ contacts: ContactDto[] }>("/public/contacts"),
  });
  return (
    <LiffShell title="ติดต่อนิติ" backTo="/liff">
      <div className="space-y-3">
        {(data?.contacts ?? []).map((c) => (
          <div
            key={c.id}
            className="border-[var(--rule-bar)] border-[var(--color-rule)] bg-[var(--color-paper-2)] p-4"
          >
            <div className="font-display font-bold">{c.name}</div>
            <div className="text-sm opacity-80">{c.roleLabel}</div>
            {c.phone ? (
              <a href={`tel:${c.phone}`} className="mt-2 block font-semibold">
                {c.phone}
              </a>
            ) : null}
            {c.lineUrl ? (
              <a
                href={c.lineUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-1 block text-sm font-semibold underline"
              >
                LINE
              </a>
            ) : null}
          </div>
        ))}
      </div>
    </LiffShell>
  );
}
