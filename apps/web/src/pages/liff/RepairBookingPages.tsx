import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { RepairCategoryDto } from "@vwg/shared";
import { api, ApiError } from "../../lib/api";
import { useLiffAuth } from "../../lib/liff-auth";
import { Button } from "../../components/ui/Button";
import { LiffShell } from "../../components/liff/LiffShell";
import { LiffMemberGate } from "../../components/liff/LiffMemberGate";

export function LiffRepairPage() {
  return (
    <LiffMemberGate title="แจ้งซ่อม/ปัญหา">
      {({ houseNo }) => <LiffRepairContent houseNo={houseNo} />}
    </LiffMemberGate>
  );
}

function LiffRepairContent({ houseNo }: { houseNo: string }) {
  const { user, loading, configured } = useLiffAuth();
  const qc = useQueryClient();
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const { data: cats } = useQuery({
    queryKey: ["repair-categories"],
    queryFn: () =>
      api.get<{ categories: RepairCategoryDto[] }>("/public/repair-categories"),
  });

  const submit = useMutation({
    mutationFn: () =>
      api.post("/liff/repairs", { categoryId, description }),
    onSuccess: () => {
      setDone(true);
      void qc.invalidateQueries({ queryKey: ["repair-categories"] });
      void qc.invalidateQueries({ queryKey: ["house-activity"] });
    },
    onError: (e) =>
      setError(e instanceof ApiError ? e.message : "ส่งไม่สำเร็จ"),
  });

  if (loading) {
    return (
      <LiffShell title="แจ้งซ่อม/ปัญหา" backTo="/liff">
        <p>กำลังโหลด…</p>
      </LiffShell>
    );
  }

  const greeting = user ? (
    <p className="mb-3 text-sm text-[var(--color-muted)]">
      สวัสดี {user.displayName}, บ้าน {houseNo}
    </p>
  ) : (
    <p className="mb-3 text-sm text-[var(--color-muted)]">บ้าน {houseNo}</p>
  );

  if (!configured) {
    return (
      <LiffShell title="แจ้งซ่อม/ปัญหา" backTo="/liff">
        <p className="text-sm text-[var(--color-muted)]">
          ตั้งค่า VITE_LIFF_ID เพื่อใช้งานผ่าน LINE
        </p>
        {greeting}
        <RepairForm
          categoryId={categoryId}
          setCategoryId={setCategoryId}
          description={description}
          setDescription={setDescription}
          categories={cats?.categories ?? []}
          error={error}
          done={done}
          pending={submit.isPending}
          onSubmit={() => {
            setError(null);
            void submit.mutate();
          }}
        />
      </LiffShell>
    );
  }

  return (
    <LiffShell title="แจ้งซ่อม/ปัญหา" backTo="/liff">
      {greeting}
      <RepairForm
        categoryId={categoryId}
        setCategoryId={setCategoryId}
        description={description}
        setDescription={setDescription}
        categories={cats?.categories ?? []}
        error={error}
        done={done}
        pending={submit.isPending}
        onSubmit={() => {
          setError(null);
          void submit.mutate();
        }}
      />
    </LiffShell>
  );
}

function RepairForm({
  categoryId,
  setCategoryId,
  description,
  setDescription,
  categories,
  error,
  done,
  pending,
  onSubmit,
}: {
  categoryId: string;
  setCategoryId: (v: string) => void;
  description: string;
  setDescription: (v: string) => void;
  categories: RepairCategoryDto[];
  error: string | null;
  done: boolean;
  pending: boolean;
  onSubmit: () => void;
}) {
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <Field label="หมวดหมู่">
        <select
          className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-3"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          required
        >
          <option value="">เลือกหมวดหมู่…</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="รายละเอียดปัญหา">
        <textarea
          className="min-h-[120px] w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-3"
          placeholder="อธิบายปัญหาที่พบ…"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />
      </Field>
      <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--color-line)] p-6 text-center text-sm text-[var(--color-muted)]">
        แนบรูปภาพยังไม่เปิดใช้งาน
      </div>
      {error ? <p className="text-sm text-[var(--color-deficit)]">{error}</p> : null}
      {done ? (
        <p className="text-center font-bold text-[var(--color-brand)]">ส่งเรื่องถึงนิติแล้ว</p>
      ) : (
        <Button type="submit" variant="primary" className="w-full" disabled={pending}>
          ส่งเรื่องถึงนิติ
        </Button>
      )}
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-bold text-[var(--color-muted)]">
        {label}
      </span>
      {children}
    </label>
  );
}
