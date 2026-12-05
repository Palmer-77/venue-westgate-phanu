import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ContactDto } from "@vwg/shared";
import { api, ApiError } from "../../lib/api";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { useAuth } from "../../lib/auth";
import { useCan } from "../../lib/permissions";

export function CmsContactsPage() {
  const { user } = useAuth();
  const canCreate = useCan(user?.role, "contacts", "create");
  const canUpdate = useCan(user?.role, "contacts", "update");
  const canDelete = useCan(user?.role, "contacts", "delete");
  const [newForms, setNewForms] = useState<string[]>([]);

  const { data, isLoading } = useQuery({
    queryKey: ["contacts"],
    queryFn: () => api.get<{ contacts: ContactDto[] }>("/contacts"),
  });

  const contacts = data?.contacts ?? [];

  function addNewForm() {
    setNewForms((prev) => [...prev, crypto.randomUUID()]);
  }

  if (isLoading) {
    return <p className="text-[var(--color-muted)]">กำลังโหลด…</p>;
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-2xl font-extrabold">ติดต่อนิติ</h1>
      <p className="mt-1 text-sm text-[var(--color-muted)]">
        แก้ไขรายชื่อและช่องทางติดต่อ แล้วแสดงใน LIFF ทันทีหลังบันทึก
      </p>

      <div className="mt-6 space-y-4">
        {contacts.map((c) => (
          <ContactForm
            key={c.id}
            contact={c}
            canEdit={canCreate || canUpdate}
            canDelete={canDelete}
          />
        ))}

        {newForms.map((key) => (
          <ContactForm
            key={key}
            canEdit={canCreate}
            canDelete={false}
            onCancel={() => setNewForms((prev) => prev.filter((k) => k !== key))}
            onCreated={() => setNewForms((prev) => prev.filter((k) => k !== key))}
          />
        ))}

        {contacts.length === 0 && newForms.length === 0 ? (
          <Card className="text-center text-[var(--color-muted)]">
            ยังไม่มีรายชื่อ กดเพิ่มด้านล่าง
          </Card>
        ) : null}
      </div>

      {canCreate ? (
        <Button className="mt-4" onClick={addNewForm}>
          + เพิ่มรายชื่อ
        </Button>
      ) : null}
    </div>
  );
}

function ContactForm({
  contact,
  canEdit = true,
  canDelete = false,
  onCancel,
  onCreated,
}: {
  contact?: ContactDto;
  canEdit?: boolean;
  canDelete?: boolean;
  onCancel?: () => void;
  onCreated?: () => void;
}) {
  const qc = useQueryClient();
  const isNew = !contact;
  const [name, setName] = useState(contact?.name ?? "");
  const [roleLabel, setRoleLabel] = useState(contact?.roleLabel ?? "");
  const [phone, setPhone] = useState(contact?.phone ?? "");
  const [lineUrl, setLineUrl] = useState(contact?.lineUrl ?? "");
  const [sortOrder, setSortOrder] = useState(contact?.sortOrder ?? 1);
  const [active, setActive] = useState(contact?.active ?? true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!contact) return;
    setName(contact.name);
    setRoleLabel(contact.roleLabel);
    setPhone(contact.phone ?? "");
    setLineUrl(contact.lineUrl ?? "");
    setSortOrder(contact.sortOrder);
    setActive(contact.active);
  }, [contact]);

  const save = useMutation({
    mutationFn: () => {
      const id =
        contact?.id ?? `ct_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
      return api.put(`/contacts/${id}`, {
        name: name.trim(),
        roleLabel: roleLabel.trim(),
        phone: phone.trim() || null,
        lineUrl: lineUrl.trim() || null,
        sortOrder,
        active,
      });
    },
    onSuccess: () => {
      setMessage("บันทึกแล้ว");
      setError(null);
      void qc.invalidateQueries({ queryKey: ["contacts"] });
      void qc.invalidateQueries({ queryKey: ["public-contacts"] });
      if (isNew) onCreated?.();
    },
    onError: (e) =>
      setError(e instanceof ApiError ? e.message : "บันทึกไม่สำเร็จ"),
  });

  const remove = useMutation({
    mutationFn: () => api.delete(`/contacts/${contact!.id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["contacts"] });
      void qc.invalidateQueries({ queryKey: ["public-contacts"] });
    },
    onError: (e) =>
      setError(e instanceof ApiError ? e.message : "ลบไม่สำเร็จ"),
  });

  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display font-bold">
          {isNew ? "รายชื่อใหม่" : name || "รายชื่อ"}
        </h2>
        {!active ? (
          <span className="bg-[var(--color-paper-2)] px-2 py-0.5 text-xs font-bold text-[var(--color-muted)]">
            ซ่อนใน LIFF
          </span>
        ) : null}
      </div>

      <Field label="ชื่อ *">
        <input
          className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-2"
          value={name}
          disabled={!canEdit}
          placeholder="สำนักงานนิติ"
          onChange={(e) => setName(e.target.value)}
        />
      </Field>
      <Field label="ตำแหน่ง / หน้าที่ *">
        <input
          className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-2"
          value={roleLabel}
          disabled={!canEdit}
          placeholder="นิติบุคคล"
          onChange={(e) => setRoleLabel(e.target.value)}
        />
      </Field>
      <Field label="เบอร์โทร">
        <input
          className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-2"
          inputMode="tel"
          value={phone}
          disabled={!canEdit}
          placeholder="02-000-0000"
          onChange={(e) => setPhone(e.target.value)}
        />
      </Field>
      <Field label="ลิงก์ LINE (URL)">
        <input
          className="w-full rounded-[var(--radius-sm)] border border-[var(--color-line)] p-2"
          inputMode="url"
          value={lineUrl}
          disabled={!canEdit}
          placeholder="https://line.me/R/ti/p/username"
          onChange={(e) => setLineUrl(e.target.value)}
        />
      </Field>
      <Field label="ลำดับแสดงผล">
        <input
          type="number"
          min={1}
          className="w-24 rounded-[var(--radius-sm)] border border-[var(--color-line)] p-2"
          value={sortOrder}
          disabled={!canEdit}
          onChange={(e) => setSortOrder(Number(e.target.value) || 1)}
        />
      </Field>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={active}
          disabled={!canEdit}
          onChange={(e) => setActive(e.target.checked)}
        />
        แสดงใน LIFF
      </label>

      {message ? <p className="text-sm font-semibold text-[var(--color-brand)]">{message}</p> : null}
      {error ? <p className="text-sm text-[var(--color-deficit)]">{error}</p> : null}

      <div className="flex flex-wrap gap-2">
        {canEdit ? (
          <Button
            variant="primary"
            disabled={!name.trim() || !roleLabel.trim() || save.isPending}
            onClick={() => save.mutate()}
          >
            บันทึก
          </Button>
        ) : null}
        {canDelete && contact ? (
          <Button
            disabled={remove.isPending}
            onClick={() => {
              if (confirm(`ลบ ${contact.name}?`)) remove.mutate();
            }}
          >
            ลบ
          </Button>
        ) : null}
        {isNew && onCancel ? (
          <Button onClick={onCancel}>ยกเลิก</Button>
        ) : null}
      </div>
    </Card>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-bold text-[var(--color-muted)]">{label}</span>
      {children}
    </label>
  );
}
