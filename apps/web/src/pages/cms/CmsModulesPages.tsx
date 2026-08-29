import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AnnouncementDto,
  RepairTicketDto,
  UserDto,
} from "@vwg/shared";
import { CMS_ROLE_LABELS, type CmsRole } from "@vwg/shared";
import { api, ApiError } from "../../lib/api";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";

export function CmsAnnouncementsPage() {
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [feedback, setFeedback] = useState<{ type: "ok" | "warn" | "err"; text: string } | null>(
    null,
  );
  const { data } = useQuery({
    queryKey: ["announcements"],
    queryFn: () => api.get<{ announcements: AnnouncementDto[] }>("/announcements"),
  });
  const create = useMutation({
    mutationFn: () =>
      api.post<{
        announcement: AnnouncementDto;
        lineBroadcast?: { sent: boolean; error?: string; reason?: string; skipped?: boolean };
      }>("/announcements", { title, body, publish: true, lineBroadcast: true }),
    onSuccess: (res) => {
      setTitle("");
      setBody("");
      void qc.invalidateQueries({ queryKey: ["announcements"] });
      const lb = res.lineBroadcast;
      if (!lb) {
        setFeedback({ type: "ok", text: "เผยแพร่แล้ว" });
      } else if (lb.sent) {
        setFeedback({ type: "ok", text: "เผยแพร่แล้ว และส่ง Flex ไป LINE OA แล้ว" });
      } else if (lb.skipped) {
        setFeedback({
          type: "warn",
          text: `เผยแพร่แล้ว แต่ยังไม่ส่ง LINE: ${lb.reason ?? "ไม่ได้ตั้ง access token"}`,
        });
      } else {
        setFeedback({
          type: "err",
          text: `เผยแพร่แล้ว แต่ส่ง LINE ไม่สำเร็จ: ${lb.error ?? "unknown"}`,
        });
      }
    },
    onError: (e) =>
      setFeedback({
        type: "err",
        text: e instanceof ApiError ? e.message : "เผยแพร่ไม่สำเร็จ",
      }),
  });
  return (
    <div>
      <h1 className="font-display text-2xl font-extrabold">ประกาศข่าวสาร</h1>
      <p className="mt-1 text-sm text-[var(--color-muted)]">
        เผยแพร่แล้วจะ broadcast Flex Message ไปเพื่อน OA ทุกคน
      </p>
      <Card className="mt-4 space-y-2">
        <input
          className="w-full rounded border p-2"
          placeholder="หัวข้อ"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <textarea
          className="min-h-[100px] w-full rounded border p-2"
          placeholder="เนื้อหา"
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        {feedback ? (
          <p
            className={`text-sm font-semibold ${
              feedback.type === "ok"
                ? "text-[var(--color-brand)]"
                : feedback.type === "warn"
                  ? "text-amber-700"
                  : "text-[var(--color-deficit)]"
            }`}
          >
            {feedback.text}
          </p>
        ) : null}
        <Button
          variant="primary"
          onClick={() => {
            setFeedback(null);
            create.mutate();
          }}
          disabled={!title || !body || create.isPending}
        >
          {create.isPending ? "กำลังส่ง..." : "เผยแพร่ + ส่ง LINE"}
        </Button>
      </Card>
      <div className="mt-4 space-y-2">
        {(data?.announcements ?? []).map((a) => (
          <Card key={a.id}>
            <div className="font-bold">{a.title}</div>
            <p className="mt-1 text-sm whitespace-pre-wrap">{a.body}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function CmsRepairsPage() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["repairs"],
    queryFn: () => api.get<{ tickets: RepairTicketDto[] }>("/repairs"),
  });
  const update = useMutation({
    mutationFn: ({ id, status }: { id: string; status: RepairTicketDto["status"] }) =>
      api.patch(`/repairs/${id}`, { status }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["repairs"] }),
  });
  return (
    <div>
      <h1 className="font-display text-2xl font-extrabold">แจ้งซ่อม/ปัญหา</h1>
      <div className="mt-4 space-y-3">
        {(data?.tickets ?? []).map((t) => (
          <Card key={t.id}>
            <div className="flex flex-wrap justify-between gap-2">
              <div>
                <span className="font-bold">{t.categoryName}</span>
                <span className="ml-2 text-sm text-[var(--color-muted)]">
                  บ้าน {t.houseNo}
                </span>
                <p className="mt-2 text-sm">{t.description}</p>
                <p className="mt-1 text-xs text-[var(--color-muted)]">
                  {t.lineDisplayName ?? "—"} · {t.status}
                </p>
              </div>
              <div className="flex gap-2">
                {(["in_progress", "resolved", "closed"] as const).map((s) => (
                  <Button key={s} onClick={() => update.mutate({ id: t.id, status: s })}>
                    {s}
                  </Button>
                ))}
              </div>
            </div>
          </Card>
        ))}
        {!data?.tickets?.length ? (
          <p className="text-[var(--color-muted)]">ยังไม่มีเรื่องแจ้ง</p>
        ) : null}
      </div>
    </div>
  );
}

export function CmsUsersPage() {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<CmsRole>("editor");
  const { data } = useQuery({
    queryKey: ["users"],
    queryFn: () => api.get<{ users: UserDto[] }>("/users"),
  });
  const create = useMutation({
    mutationFn: () => api.post("/users", { name, username, password, role }),
    onSuccess: () => {
      setName("");
      setUsername("");
      setPassword("");
      void qc.invalidateQueries({ queryKey: ["users"] });
    },
  });
  return (
    <div>
      <h1 className="font-display text-2xl font-extrabold">ผู้ใช้ CMS</h1>
      <Card className="mt-4 grid gap-2 md:grid-cols-2">
        <input className="rounded border p-2" placeholder="ชื่อ" value={name} onChange={(e) => setName(e.target.value)} />
        <input className="rounded border p-2" placeholder="username" value={username} onChange={(e) => setUsername(e.target.value)} />
        <input className="rounded border p-2" placeholder="รหัสผ่าน" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <select className="rounded border p-2" value={role} onChange={(e) => setRole(e.target.value as CmsRole)}>
          {(Object.keys(CMS_ROLE_LABELS) as CmsRole[]).map((r) => (
            <option key={r} value={r}>{CMS_ROLE_LABELS[r]}</option>
          ))}
        </select>
        <Button variant="primary" className="md:col-span-2" onClick={() => create.mutate()} disabled={!name || !username || !password}>
          เพิ่มผู้ใช้
        </Button>
      </Card>
      <div className="mt-4 space-y-2">
        {(data?.users ?? []).map((u) => (
          <Card key={u.id}>
            {u.name} · @{u.username} · {CMS_ROLE_LABELS[u.role]}
            {!u.active ? " (ปิด)" : ""}
          </Card>
        ))}
      </div>
    </div>
  );
}
