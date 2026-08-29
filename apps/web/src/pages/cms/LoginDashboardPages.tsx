import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/auth";
import { ApiError } from "../../lib/api";
import { Button } from "../../components/ui/Button";

export function CmsLoginPage() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    try {
      await login(username, password);
      nav("/cms/dashboard");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "เข้าสู่ระบบไม่สำเร็จ");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid min-h-screen place-items-center px-4">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-md rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-panel)] p-6 shadow-[var(--shadow-card)]"
      >
        <h1 className="font-display text-2xl font-extrabold">Venue Westgate CMS</h1>
        <p className="mt-1 text-sm text-[var(--color-muted)]">เข้าสู่ระบบกรรมการ/นิติ</p>
        <label className="mb-1 mt-6 block text-xs font-bold text-[var(--color-muted)]">
          ชื่อผู้ใช้
        </label>
        <input
          className="mb-3 w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] px-3 py-3"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
        />
        <label className="mb-1 block text-xs font-bold text-[var(--color-muted)]">
          รหัสผ่าน
        </label>
        <input
          className="mb-4 w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] px-3 py-3"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
        />
        {error ? (
          <p className="mb-3 text-sm font-semibold text-[var(--color-deficit)]">{error}</p>
        ) : null}
        <Button variant="primary" className="w-full" disabled={pending}>
          {pending ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
        </Button>
        <p className="mt-4 text-center text-xs text-[var(--color-muted)]">
          demo: admin / 1234
        </p>
      </form>
    </div>
  );
}

export function CmsDashboardPage() {
  return (
    <div>
      <h1 className="font-display text-2xl font-extrabold">ภาพรวม CMS</h1>
      <p className="mt-2 text-[var(--color-muted)]">
        จัดการงบการเงิน ประกาศ แจ้งซ่อม และจองพื้นที่ส่วนกลาง
      </p>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {[
          { title: "งบการเงิน", desc: "Import Excel → Preview → Publish", to: "/cms/finance" },
          { title: "ประกาศ", desc: "CRUD ข่าวสารลูกบ้าน", to: "/cms/announcements" },
          { title: "แจ้งซ่อม", desc: "Inbox เรื่องจาก LIFF", to: "/cms/repairs" },
          { title: "ลูกบ้าน", desc: "อนุมัติการลงทะเบียน LINE", to: "/cms/residents" },
          { title: "จองพื้นที่", desc: "Slot + อนุมัติการจอง", to: "/cms/booking" },
        ].map((item) => (
          <a
            key={item.to}
            href={item.to}
            className="rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-panel)] p-4 hover:border-[var(--color-brand)]"
          >
            <div className="font-display font-bold">{item.title}</div>
            <div className="mt-1 text-sm text-[var(--color-muted)]">{item.desc}</div>
          </a>
        ))}
      </div>
    </div>
  );
}
