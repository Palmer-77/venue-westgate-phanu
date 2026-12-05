import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AnnouncementDto,
  RepairTicketDto,
  UserDto,
} from "@vwg/shared";
import { CMS_ROLE_LABELS, formatThaiDate, type CmsRole } from "@vwg/shared";
import { api, ApiError } from "../../lib/api";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { useAuth } from "../../lib/auth";

export function CmsAnnouncementsPage() {
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [feedback, setFeedback] = useState<{ type: "ok" | "warn" | "err"; text: string } | null>(
    null,
  );
  const { data, isLoading, isError } = useQuery({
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
    <div className="cms-announcements-page mx-auto max-w-6xl">
      <div className="cms-announcements-heading">
        <div><p className="cms-page-kicker">COMMUNITY UPDATES</p><h1 className="font-display text-3xl font-extrabold">ประกาศข่าวสาร</h1><p className="mt-2 text-sm text-[var(--color-muted)]">เขียนครั้งเดียว เผยแพร่ทั้งในระบบและ LINE OA</p></div>
        <div className="cms-broadcast-mark"><span aria-hidden="true">↗</span><div><strong>Broadcast</strong><small>ส่งถึงเพื่อน OA ทุกคน</small></div></div>
      </div>

      <div className="cms-announcement-workbench">
        <Card className="cms-announcement-compose p-0">
          <div className="cms-announcement-card-heading"><span className="cms-compose-icon" aria-hidden="true">✎</span><div><h2 className="font-display font-bold">เขียนประกาศใหม่</h2><p>ข้อความนี้จะถูกส่งเป็น Flex Message ใน LINE</p></div></div>
          <form className="grid gap-4 p-5" onSubmit={(event) => { event.preventDefault(); setFeedback(null); create.mutate(); }}>
            <label className="cms-field">หัวข้อประกาศ<input placeholder="เช่น ปิดปรับปรุงสโมสรชั่วคราว" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} /></label>
            <label className="cms-field">รายละเอียด<textarea className="cms-announcement-textarea" placeholder="เขียนรายละเอียด วันเวลา หรือสิ่งที่ลูกบ้านควรทราบ…" value={body} onChange={(e) => setBody(e.target.value)} required maxLength={2000} /></label>
            <div className="flex items-center justify-between gap-3 text-xs text-[var(--color-muted)]"><span>ตรวจตัวอย่างด้านข้างก่อนเผยแพร่</span><span>{body.length}/2000</span></div>
            {feedback ? <p className={`cms-announcement-feedback is-${feedback.type}`} role="status" aria-live="polite"><span aria-hidden="true">{feedback.type === "ok" ? "✓" : "!"}</span>{feedback.text}</p> : null}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-rule)] pt-4"><span className="text-xs text-[var(--color-muted)]">เผยแพร่แล้วจะส่งให้เพื่อน OA ทุกคนทันที</span><Button variant="primary" type="submit" disabled={!title.trim() || !body.trim() || create.isPending}>{create.isPending ? "กำลังส่งประกาศ…" : "เผยแพร่และส่ง LINE"}</Button></div>
          </form>
        </Card>

        <aside className="cms-announcement-preview" aria-label="ตัวอย่างประกาศใน LINE">
          <div className="cms-preview-top"><div><p className="cms-preview-kicker">LIVE PREVIEW</p><h2 className="font-display font-bold">ตัวอย่างใน LINE</h2></div><span className="cms-line-chip">LINE OA</span></div>
          <div className="cms-line-preview"><div className="cms-line-account"><span className="cms-line-avatar">N</span><div><strong>Niti Venue Westgate</strong><small>Official Account</small></div></div><div className="cms-line-bubble"><strong>{title.trim() || "หัวข้อประกาศของคุณ"}</strong><p>{body.trim() || "รายละเอียดประกาศจะแสดงตรงนี้ พิมพ์ข้อความเพื่อดูตัวอย่างก่อนส่ง"}</p><span>ส่งให้ลูกบ้านทุกคน</span></div><div className="cms-line-time">ตัวอย่างข้อความประกาศ</div></div>
          <div className="cms-preview-tip"><span aria-hidden="true">i</span><p>ประกาศจะถูกบันทึกในระบบ และส่งถึงเพื่อน LINE OA ตามข้อความตัวอย่างนี้</p></div>
        </aside>
      </div>

      <section className="cms-announcement-history">
        <div className="cms-history-heading"><div><h2 className="font-display text-xl font-bold">ประกาศล่าสุด</h2><p>รายการที่เผยแพร่ในระบบ</p></div><span>{data?.announcements.length ?? 0} รายการ</span></div>
        {isLoading ? <div className="cms-history-empty">กำลังโหลดประกาศ…</div> : null}
        {isError ? <div className="cms-history-empty is-error">โหลดรายการไม่สำเร็จ ลองเปิดหน้านี้อีกครั้ง</div> : null}
        {!isLoading && !isError && (data?.announcements.length ?? 0) === 0 ? <div className="cms-history-empty"><strong>ยังไม่มีประกาศ</strong><span>ประกาศที่เผยแพร่จะถูกเก็บไว้ให้ตรวจสอบย้อนหลัง</span></div> : null}
        <div className="cms-announcement-list">{(data?.announcements ?? []).map((a) => <article className="cms-announcement-item" key={a.id}><div className="cms-announcement-date">{formatThaiDate(a.publishedAt || a.createdAt)}</div><div className="cms-announcement-item-copy"><strong>{a.title}</strong><p>{a.body}</p></div><span className="cms-published-chip">เผยแพร่แล้ว</span></article>)}</div>
      </section>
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
                  LINE: {t.lineDisplayName ?? "ไม่ระบุชื่อ"}, {t.status}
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
  const { user: currentUser, refresh } = useAuth();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<CmsRole>("editor");
  const [search, setSearch] = useState("");
  const [editingUser, setEditingUser] = useState<UserDto | null>(null);
  const [deletingUser, setDeletingUser] = useState<UserDto | null>(null);
  const [formMessage, setFormMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [rowMessage, setRowMessage] = useState<string | null>(null);
  const canManage = currentUser?.role === "super_admin";
  const { data, isLoading, isError } = useQuery({
    queryKey: ["users"],
    queryFn: () => api.get<{ users: UserDto[] }>("/users"),
  });
  const create = useMutation({
    mutationFn: () => api.post<{ user: UserDto }>("/users", { name, username, password, role }),
    onSuccess: () => {
      setName("");
      setUsername("");
      setPassword("");
      setFormMessage({ type: "success", text: `เพิ่มบัญชี ${username.trim()} เรียบร้อยแล้ว` });
      void qc.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (error) => setFormMessage({ type: "error", text: error instanceof ApiError ? error.message : "เพิ่มผู้ใช้ไม่สำเร็จ" }),
  });
  const update = useMutation({
    mutationFn: ({ id, changes }: { id: string; changes: { name?: string; username?: string; role?: CmsRole; active?: boolean } }) =>
      api.patch<{ user: UserDto }>(`/users/${id}`, changes),
    onSuccess: () => {
      setRowMessage("บันทึกข้อมูลผู้ใช้แล้ว");
      void qc.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (error) => setRowMessage(error instanceof ApiError ? error.message : "บันทึกการเปลี่ยนแปลงไม่สำเร็จ"),
  });
  const resetPassword = useMutation({
    mutationFn: ({ id, password }: { id: string; password: string }) =>
      api.post(`/users/${id}/password`, { password }),
    onSuccess: () => setRowMessage("เปลี่ยนรหัสผ่านผู้ใช้แล้ว"),
  });
  const deleteAccount = useMutation({
    mutationFn: (id: string) => api.delete(`/users/${id}`),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["users"] }),
  });
  const users = data?.users ?? [];
  const filteredUsers = users.filter((item) =>
    `${item.name} ${item.username} ${CMS_ROLE_LABELS[item.role]}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()),
  );
  const activeCount = users.filter((item) => item.active).length;
  return (
    <div className="cms-users-page mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="cms-eyebrow">WORKSPACE ACCESS</p>
          <h1 className="font-display text-3xl font-extrabold">ผู้ใช้ CMS</h1>
          <p className="mt-2 max-w-xl text-sm text-[var(--color-muted)]">จัดการบัญชีเจ้าหน้าที่และกำหนดสิทธิ์เข้าถึงข้อมูลของแต่ละฝ่าย</p>
        </div>
        <span className="cms-role-note">จัดการได้โดย Super Admin</span>
      </div>

      <div className="grid gap-3 sm:grid-cols-3" aria-label="สรุปผู้ใช้">
        <Card className="cms-user-stat"><span>บัญชีทั้งหมด</span><strong>{users.length}</strong></Card>
        <Card className="cms-user-stat"><span>ใช้งานอยู่</span><strong>{activeCount}</strong></Card>
        <Card className="cms-user-stat"><span>ปิดใช้งาน</span><strong>{users.length - activeCount}</strong></Card>
      </div>

      {canManage ? (
        <Card className="cms-user-create overflow-hidden p-0">
          <div className="cms-section-heading">
            <div className="cms-section-icon" aria-hidden="true">＋</div>
            <div><h2 className="font-display text-lg font-bold">เพิ่มบัญชีเจ้าหน้าที่</h2><p className="mt-1 text-sm text-[var(--color-muted)]">กำหนดชื่อผู้ใช้และบทบาทสำหรับการเข้าใช้งานครั้งแรก</p></div>
          </div>
          <form className="grid gap-4 p-5 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); setFormMessage(null); create.mutate(); }}>
            <label className="cms-field">ชื่อที่แสดง<input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="เช่น คุณสมชาย ใจดี" required maxLength={100} /></label>
            <label className="cms-field">ชื่อผู้ใช้<input autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} placeholder="ภาษาอังกฤษหรือตัวเลข" required maxLength={80} /></label>
            <label className="cms-field">รหัสผ่านเริ่มต้น<input autoComplete="new-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="อย่างน้อย 4 ตัวอักษร" required minLength={4} /></label>
            <label className="cms-field">บทบาท<select value={role} onChange={(event) => setRole(event.target.value as CmsRole)}>{(Object.keys(CMS_ROLE_LABELS) as CmsRole[]).map((itemRole) => <option key={itemRole} value={itemRole}>{CMS_ROLE_LABELS[itemRole]}</option>)}</select></label>
            <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
              <div aria-live="polite" className={`min-h-6 text-sm font-medium ${formMessage?.type === "error" ? "text-[var(--color-deficit)]" : "text-[var(--color-success)]"}`}>{formMessage?.text ?? ""}</div>
              <Button variant="primary" type="submit" disabled={!name.trim() || !username.trim() || password.length < 4 || create.isPending}>
                {create.isPending ? "กำลังเพิ่มบัญชี…" : "เพิ่มผู้ใช้"}
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      <section aria-labelledby="cms-users-list-title">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div><h2 id="cms-users-list-title" className="font-display text-xl font-bold">บัญชีผู้ใช้</h2><p className="mt-1 text-sm text-[var(--color-muted)]">ค้นหา ตรวจสอบ และปรับสิทธิ์การใช้งาน</p></div>
          <label className="cms-search">ค้นหาผู้ใช้<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ชื่อ หรือ username" /></label>
        </div>
        <div className="cms-user-list" aria-live="polite">
          {filteredUsers.map((item) => {
            const isSelf = item.id === currentUser?.id;
            return (
              <article className={`cms-user-row ${!item.active ? "is-inactive" : ""}`} key={item.id}>
                <div className="cms-user-avatar" aria-hidden="true">{item.name.slice(0, 1)}</div>
                <div className="cms-user-identity"><strong>{item.name}</strong><span>@{item.username}{isSelf ? " · บัญชีของคุณ" : ""}</span></div>
                <div className="cms-user-controls">
                  {canManage ? <label className="cms-role-control"><span className="sr-only">บทบาทของ {item.name}</span><select aria-label={`บทบาทของ ${item.name}`} value={item.role} disabled={isSelf || update.isPending} onChange={(event) => { setRowMessage(null); update.mutate({ id: item.id, changes: { role: event.target.value as CmsRole } }); }}>{(Object.keys(CMS_ROLE_LABELS) as CmsRole[]).map((itemRole) => <option key={itemRole} value={itemRole}>{CMS_ROLE_LABELS[itemRole]}</option>)}</select></label> : <span className="cms-role-pill">{CMS_ROLE_LABELS[item.role]}</span>}
                  {canManage ? <button className={`cms-status-toggle ${item.active ? "is-on" : "is-off"}`} type="button" disabled={isSelf || update.isPending} aria-pressed={item.active} onClick={() => { setRowMessage(null); update.mutate({ id: item.id, changes: { active: !item.active } }); }}><span className="cms-status-dot" />{item.active ? "ใช้งาน" : "ปิดอยู่"}</button> : <span className={`cms-status-pill ${item.active ? "is-on" : "is-off"}`}>{item.active ? "ใช้งาน" : "ปิดอยู่"}</span>}
                  {canManage ? <Button variant="ghost" type="button" disabled={update.isPending || resetPassword.isPending} onClick={() => { setRowMessage(null); setEditingUser(item); }}>แก้ไข</Button> : null}
                  {canManage ? <Button variant="secondary" type="button" className="border-[var(--color-deficit)] text-[var(--color-deficit)] hover:bg-[var(--color-deficit)] hover:text-[var(--vnwg-white)]" disabled={isSelf || deleteAccount.isPending} title={isSelf ? "ลบบัญชีที่กำลังใช้งานอยู่ไม่ได้" : undefined} onClick={() => { setRowMessage(null); setDeletingUser(item); }}>ลบ</Button> : null}
                </div>
              </article>
            );
          })}
          {isLoading ? <div className="cms-user-empty"><strong>กำลังโหลดรายชื่อ…</strong><span>กำลังดึงข้อมูลบัญชีผู้ใช้</span></div> : null}
          {isError ? <div className="cms-user-empty"><strong>โหลดรายชื่อไม่สำเร็จ</strong><span>ลองรีเฟรชหน้านี้อีกครั้ง</span></div> : null}
          {!isLoading && !isError && !filteredUsers.length ? <div className="cms-user-empty"><strong>{users.length ? "ไม่พบผู้ใช้ที่ตรงกัน" : "ยังไม่มีบัญชีผู้ใช้"}</strong><span>{users.length ? "ลองค้นหาด้วยชื่อหรือ username อื่น" : "เพิ่มบัญชีเจ้าหน้าที่เพื่อเริ่มจัดการระบบ"}</span></div> : null}
        </div>
        {rowMessage ? <p className="mt-3 text-sm font-medium text-[var(--color-muted)]" role="status">{rowMessage}</p> : null}
      </section>
      {editingUser ? (
        <CmsUserEditDialog
          key={editingUser.id}
          user={editingUser}
          isSelf={editingUser.id === currentUser?.id}
          saving={update.isPending}
          resettingPassword={resetPassword.isPending}
          onClose={() => setEditingUser(null)}
          onSave={async (changes) => {
            await update.mutateAsync({ id: editingUser.id, changes });
            if (editingUser.id === currentUser?.id) await refresh();
            setEditingUser(null);
          }}
          onResetPassword={async (newPassword) => {
            await resetPassword.mutateAsync({ id: editingUser.id, password: newPassword });
          }}
        />
      ) : null}
      {deletingUser ? (
        <CmsUserDeleteDialog
          key={deletingUser.id}
          user={deletingUser}
          deleting={deleteAccount.isPending}
          onClose={() => setDeletingUser(null)}
          onDelete={async () => {
            await deleteAccount.mutateAsync(deletingUser.id);
            setDeletingUser(null);
            setRowMessage(`ลบบัญชี ${deletingUser.username} แล้ว`);
          }}
        />
      ) : null}
    </div>
  );
}

type CmsUserChanges = {
  name: string;
  username: string;
  role: CmsRole;
  active: boolean;
};

function CmsUserEditDialog({
  user,
  isSelf,
  saving,
  resettingPassword,
  onClose,
  onSave,
  onResetPassword,
}: {
  user: UserDto;
  isSelf: boolean;
  saving: boolean;
  resettingPassword: boolean;
  onClose: () => void;
  onSave: (changes: CmsUserChanges) => Promise<void>;
  onResetPassword: (password: string) => Promise<void>;
}) {
  const [name, setName] = useState(user.name);
  const [username, setUsername] = useState(user.username);
  const [role, setRole] = useState<CmsRole>(user.role);
  const [active, setActive] = useState(user.active !== false);
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function submitChanges(event: React.FormEvent) {
    event.preventDefault();
    setFeedback(null);
    try {
      await onSave({ name: name.trim(), username: username.trim(), role, active });
    } catch (error) {
      setFeedback({
        type: "error",
        text: error instanceof ApiError ? error.message : "บันทึกข้อมูลผู้ใช้ไม่สำเร็จ",
      });
    }
  }

  async function submitPassword(event: React.FormEvent) {
    event.preventDefault();
    setFeedback(null);
    if (password !== passwordConfirmation) {
      setFeedback({ type: "error", text: "รหัสผ่านใหม่กับการยืนยันไม่ตรงกัน" });
      return;
    }
    try {
      await onResetPassword(password);
      setPassword("");
      setPasswordConfirmation("");
      setFeedback({ type: "success", text: "เปลี่ยนรหัสผ่านแล้ว" });
    } catch (error) {
      setFeedback({
        type: "error",
        text: error instanceof ApiError ? error.message : "เปลี่ยนรหัสผ่านไม่สำเร็จ",
      });
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[color-mix(in_srgb,var(--vnwg-navy)_56%,transparent)] p-4"
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
      onKeyDown={(event) => { if (event.key === "Escape") onClose(); }}
      role="presentation"
    >
      <section
        aria-labelledby="cms-user-edit-title"
        aria-modal="true"
        className="my-6 max-h-[calc(100svh-3rem)] w-full max-w-2xl overflow-y-auto rounded-[var(--radius-card)] border border-[var(--color-rule)] bg-[var(--vnwg-cream)] p-5 shadow-2xl sm:p-7"
        role="dialog"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="cms-eyebrow">ACCOUNT SETTINGS</p>
            <h2 id="cms-user-edit-title" className="font-display text-2xl font-extrabold">แก้ไขบัญชีผู้ใช้</h2>
            <p className="mt-1 text-sm text-[var(--color-muted)]">ปรับข้อมูลและสิทธิ์ของ @{user.username}</p>
          </div>
          <Button variant="ghost" type="button" onClick={onClose} aria-label="ปิดหน้าต่างแก้ไข">ปิด</Button>
        </div>

        <form className="grid gap-4 rounded-[var(--radius-card)] border border-[var(--color-rule)] bg-[var(--vnwg-white)] p-4 sm:grid-cols-2 sm:p-5" onSubmit={(event) => void submitChanges(event)}>
          <label className="cms-field">ชื่อที่แสดง<input autoFocus autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} required maxLength={100} /></label>
          <label className="cms-field">ชื่อผู้ใช้<input autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required maxLength={80} /></label>
          <label className="cms-field">บทบาท<select value={role} disabled={isSelf} onChange={(event) => setRole(event.target.value as CmsRole)}>{(Object.keys(CMS_ROLE_LABELS) as CmsRole[]).map((itemRole) => <option key={itemRole} value={itemRole}>{CMS_ROLE_LABELS[itemRole]}</option>)}</select>{isSelf ? <span className="text-xs font-normal text-[var(--color-muted)]">เปลี่ยนบทบาทตัวเองไม่ได้</span> : null}</label>
          <label className="cms-field">สถานะบัญชี<select value={active ? "active" : "inactive"} disabled={isSelf} onChange={(event) => setActive(event.target.value === "active")}><option value="active">ใช้งาน</option><option value="inactive">ปิดใช้งาน</option></select>{isSelf ? <span className="text-xs font-normal text-[var(--color-muted)]">ปิดบัญชีตัวเองไม่ได้</span> : null}</label>
          {feedback ? <p className={`sm:col-span-2 text-sm font-semibold ${feedback.type === "error" ? "text-[var(--color-deficit)]" : "text-[var(--color-success)]"}`} role="status">{feedback.text}</p> : null}
          <div className="flex justify-end gap-2 border-t border-[var(--color-rule)] pt-4 sm:col-span-2">
            <Button variant="secondary" type="button" onClick={onClose}>ยกเลิก</Button>
            <Button variant="primary" type="submit" disabled={!name.trim() || !username.trim() || saving}>{saving ? "กำลังบันทึก…" : "บันทึกข้อมูล"}</Button>
          </div>
        </form>

        <form className="mt-4 grid gap-4 rounded-[var(--radius-card)] border border-[var(--color-rule)] bg-[var(--vnwg-white)] p-4 sm:grid-cols-2 sm:p-5" onSubmit={(event) => void submitPassword(event)}>
          <div className="sm:col-span-2"><h3 className="font-display font-bold">เปลี่ยนรหัสผ่าน</h3><p className="mt-1 text-xs text-[var(--color-muted)]">แยกจากการแก้ข้อมูลบัญชี · อย่างน้อย 4 ตัวอักษร</p></div>
          <label className="cms-field">รหัสผ่านใหม่<input autoComplete="new-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={4} required /></label>
          <label className="cms-field">ยืนยันรหัสผ่านใหม่<input autoComplete="new-password" type="password" value={passwordConfirmation} onChange={(event) => setPasswordConfirmation(event.target.value)} minLength={4} required /></label>
          <div className="flex justify-end sm:col-span-2"><Button variant="secondary" type="submit" disabled={password.length < 4 || passwordConfirmation.length < 4 || resettingPassword}>{resettingPassword ? "กำลังเปลี่ยน…" : "เปลี่ยนรหัสผ่าน"}</Button></div>
        </form>
      </section>
    </div>
  );
}

function CmsUserDeleteDialog({
  user,
  deleting,
  onClose,
  onDelete,
}: {
  user: UserDto;
  deleting: boolean;
  onClose: () => void;
  onDelete: () => Promise<void>;
}) {
  const [error, setError] = useState<string | null>(null);

  async function confirmDelete() {
    setError(null);
    try {
      await onDelete();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "ลบบัญชีไม่สำเร็จ");
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[color-mix(in_srgb,var(--vnwg-navy)_56%,transparent)] p-4"
      onClick={(event) => { if (!deleting && event.target === event.currentTarget) onClose(); }}
      onKeyDown={(event) => { if (!deleting && event.key === "Escape") onClose(); }}
      role="presentation"
    >
      <section
        aria-labelledby="cms-user-delete-title"
        aria-modal="true"
        className="my-6 w-full max-w-lg rounded-[var(--radius-card)] border border-[var(--color-rule)] bg-[var(--vnwg-cream)] p-5 shadow-2xl sm:p-7"
        role="dialog"
      >
        <p className="cms-eyebrow">REMOVE ACCOUNT</p>
        <h2 id="cms-user-delete-title" className="mt-1 font-display text-2xl font-extrabold">ยืนยันการลบบัญชี</h2>
        <p className="mt-3 text-sm leading-6 text-[var(--color-muted)]">
          ต้องการลบบัญชี <strong className="text-[var(--vnwg-navy)]">{user.name} (@{user.username})</strong> ถาวรหรือไม่? หากมีประวัติการเงินหรือการอนุมัติลูกบ้าน ระบบจะปฏิเสธการลบเพื่อเก็บประวัติไว้ และสามารถปิดบัญชีแทนได้
        </p>
        {error ? <p className="mt-4 rounded-[var(--radius-sm)] border border-[var(--color-deficit)] bg-[var(--vnwg-white)] p-3 text-sm font-semibold text-[var(--color-deficit)]" role="alert">{error}</p> : null}
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" type="button" disabled={deleting} onClick={onClose}>ยกเลิก</Button>
          <Button variant="secondary" type="button" className="border-[var(--color-deficit)] bg-[var(--color-deficit)] text-[var(--vnwg-white)] hover:bg-[var(--vnwg-navy)] hover:text-[var(--vnwg-white)]" disabled={deleting} onClick={() => void confirmDelete()}>
            {deleting ? "กำลังลบ…" : "ลบบัญชีถาวร"}
          </Button>
        </div>
      </section>
    </div>
  );
}
