import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { formatThaiDate, RESIDENT_STATUS_LABELS } from "@vwg/shared";
import { api } from "../../lib/api";
import { useResidentProfile } from "../../lib/resident";
import { FinanceCard, LiffShell, MenuTile } from "../../components/liff/LiffShell";
import type { FinanceSnapshotDto } from "@vwg/shared";
import { Button } from "../../components/ui/Button";

export function LiffHomePage() {
  const { member, loading: residentLoading, isApproved, isPending, needsRegister } =
    useResidentProfile();
  const { data } = useQuery({
    queryKey: ["public-finance"],
    queryFn: () =>
      api.get<{ snapshot: FinanceSnapshotDto | null }>("/public/finance"),
  });
  const snapshot = data?.snapshot;

  return (
    <LiffShell title="เมนูหลัก">
      {!residentLoading && !isApproved ? (
        <div className="mb-4 rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-panel)] p-4">
          {needsRegister ? (
            <>
              <div className="font-display font-bold">ลงทะเบียนลูกบ้าน</div>
              <p className="mt-1 text-sm text-[var(--color-muted)]">
                ลงทะเบียนและรออนุมัติจากนิติก่อนใช้ชำระเงิน จอง และแจ้งซ่อม
              </p>
              <Link to="/liff/register" className="mt-3 inline-block">
                <Button variant="primary">ลงทะเบียน</Button>
              </Link>
            </>
          ) : isPending && member ? (
            <>
              <div className="font-display font-bold">รออนุมัติจากนิติ</div>
              <p className="mt-1 text-sm text-[var(--color-muted)]">
                บ้าน {member.houseNo} · {member.residentName} —{" "}
                {RESIDENT_STATUS_LABELS[member.status]}
              </p>
            </>
          ) : null}
        </div>
      ) : null}

      {isApproved && member ? (
        <p className="mb-4 text-sm text-[var(--color-muted)]">
          บ้าน {member.houseNo} · {member.residentName}
        </p>
      ) : null}

      {snapshot ? (
        <Link to="/liff/finance" className="mb-4 block">
          <FinanceCard
            label={`สถานะการเงินล่าสุด (${snapshot.periodLabel})`}
            amount={Math.round(snapshot.netAmount)}
            updatedAt={snapshot.publishedAt}
          />
        </Link>
      ) : (
        <div className="mb-4 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-line)] p-4 text-center text-sm text-[var(--color-muted)]">
          ยังไม่มีข้อมูลงบที่เผยแพร่
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <MenuTile
          to="/liff/finance"
          title="งบการเงิน"
          subtitle="ดูสรุปล่าสุด"
          icon="📊"
          color="var(--color-tile-green)"
        />
        <MenuTile
          to="/liff/payment"
          title="ชำระค่าส่วนกลาง"
          subtitle="QR / เลขบัญชี"
          icon="💰"
          color="var(--color-tile-yellow)"
        />
        <MenuTile
          to="/liff/announcements"
          title="ประกาศข่าวสาร"
          subtitle="อัปเดตล่าสุด"
          icon="📢"
          color="var(--color-tile-blue)"
        />
        <MenuTile
          to="/liff/repairs"
          title="แจ้งซ่อม/ปัญหา"
          subtitle="ส่งเรื่องออนไลน์"
          icon="🔧"
          color="var(--color-tile-orange)"
        />
        <MenuTile
          to="/liff/booking"
          title="จองพื้นที่ส่วนกลาง"
          subtitle="สโมสร / สนาม"
          icon="📅"
          color="var(--color-tile-purple)"
        />
        <MenuTile
          to="/liff/contact"
          title="ติดต่อนิติ"
          subtitle="เบอร์ / LINE กรรมการ"
          icon="📞"
          color="var(--color-tile-pink)"
        />
      </div>
    </LiffShell>
  );
}

export function LiffFinanceHubPage() {
  const { data } = useQuery({
    queryKey: ["public-finance"],
    queryFn: () =>
      api.get<{ snapshot: FinanceSnapshotDto | null }>("/public/finance"),
  });
  const snapshot = data?.snapshot;

  return (
    <LiffShell title="งบการเงิน" backTo="/liff">
      {snapshot ? (
        <FinanceCard
          label={`สถานะการเงินล่าสุด (${snapshot.periodLabel})`}
          amount={Math.round(snapshot.netAmount)}
          updatedAt={snapshot.publishedAt}
        />
      ) : null}
      <div className="mt-4 grid gap-3">
        <Link
          to="/liff/finance/overview"
          className="rounded-[var(--radius-md)] bg-[var(--color-tile-green)] p-4 font-semibold"
        >
          ภาพรวมการเงิน
          <div className="text-xs opacity-75">เงินเข้า-ออก 7 เดือนแรก</div>
        </Link>
        <Link
          to="/liff/finance/forecast"
          className="rounded-[var(--radius-md)] bg-[var(--color-tile-blue)] p-4 font-semibold"
        >
          คาดการณ์ & งบดุล
          <div className="text-xs opacity-75">สิ้นปี 2569</div>
        </Link>
        <Link
          to="/liff/finance/budget-2570"
          className="rounded-[var(--radius-md)] bg-[var(--color-tile-yellow)] p-4 font-semibold"
        >
          แผนงบปี 2570
          <div className="text-xs opacity-75">Option 1 / Option 2</div>
        </Link>
        <Link
          to="/liff/finance/savings"
          className="rounded-[var(--radius-md)] bg-[var(--color-tile-purple)] p-4 font-semibold"
        >
          ทางเลือกประหยัดเงิน
          <div className="text-xs opacity-75">โซล่าเซลล์ / เหล็กกั้น</div>
        </Link>
      </div>
    </LiffShell>
  );
}

function useFinanceSnapshot() {
  return useQuery({
    queryKey: ["public-finance"],
    queryFn: () =>
      api.get<{ snapshot: FinanceSnapshotDto | null }>("/public/finance"),
  });
}

export function LiffFinanceOverviewPage() {
  const { data } = useFinanceSnapshot();
  const s = data?.snapshot;
  if (!s) {
    return (
      <LiffShell title="ภาพรวมการเงิน" backTo="/liff/finance">
        <p className="text-[var(--color-muted)]">ยังไม่มีข้อมูล</p>
      </LiffShell>
    );
  }
  return (
    <LiffShell title="ภาพรวมการเงิน" backTo="/liff/finance">
      <FinanceCard
        label="สุทธิ 7 เดือนแรก (หักลูกหนี้ค้างชำระแล้ว)"
        amount={Math.round(s.netAmount)}
        updatedAt={s.publishedAt}
      />
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-[var(--radius-md)] bg-[var(--color-panel)] p-3 text-center">
          <div className="text-xs text-[var(--color-muted)]">เงินเข้า</div>
          <div className="font-display text-xl font-bold">
            {Math.round(s.income).toLocaleString("th-TH")}
          </div>
        </div>
        <div className="rounded-[var(--radius-md)] bg-[var(--color-panel)] p-3 text-center">
          <div className="text-xs text-[var(--color-muted)]">เงินออก</div>
          <div className="font-display text-xl font-bold">
            {Math.round(s.expense).toLocaleString("th-TH")}
          </div>
        </div>
      </div>
      {s.budgetItems.length > 0 ? (
        <div className="mt-6">
          <h2 className="mb-3 font-display text-sm font-bold">
            รายการที่ยังไม่ได้ใช้เงินเลย
          </h2>
          <div className="space-y-3">
            {s.budgetItems.map((item) => {
              const pct =
                item.budget > 0
                  ? Math.min(100, (item.spent / item.budget) * 100)
                  : 0;
              return (
                <div key={item.label}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>{item.label}</span>
                    <span className="text-[var(--color-muted)]">
                      {Math.round(item.spent).toLocaleString()} /{" "}
                      {Math.round(item.budget).toLocaleString()}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[var(--color-line)]">
                    <div
                      className="h-full rounded-full bg-[var(--color-brand)]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
      {s.publishedAt ? (
        <p className="mt-6 text-center text-xs text-[var(--color-muted)]">
          ข้อมูลอัปเดต {formatThaiDate(s.publishedAt)}
        </p>
      ) : null}
    </LiffShell>
  );
}

export function LiffFinanceForecastPage() {
  const { data } = useFinanceSnapshot();
  const s = data?.snapshot;
  return (
    <LiffShell title="คาดการณ์ & งบดุล" backTo="/liff/finance">
      {s?.runRateNet != null ? (
        <FinanceCard
          label="สุทธิ Run-rate เต็มปี"
          amount={Math.round(s.runRateNet)}
          updatedAt={s.publishedAt}
        />
      ) : null}
      {s?.balanceSheet ? (
        <div className="mt-4 space-y-2 rounded-[var(--radius-md)] bg-[var(--color-panel)] p-4 text-sm">
          <div className="flex justify-between">
            <span>สินทรัพย์รวม</span>
            <span>{Math.round(s.balanceSheet.assets).toLocaleString("th-TH")}</span>
          </div>
          <div className="flex justify-between">
            <span>หนี้สินรวม</span>
            <span>{Math.round(s.balanceSheet.liabilities).toLocaleString("th-TH")}</span>
          </div>
          <div className="flex justify-between font-bold">
            <span>ทุนสะสมสุทธิ</span>
            <span>{Math.round(s.balanceSheet.equity).toLocaleString("th-TH")}</span>
          </div>
        </div>
      ) : (
        <p className="text-[var(--color-muted)]">ยังไม่มีข้อมูลงบดุล</p>
      )}
    </LiffShell>
  );
}

export function LiffFinanceBudgetPage() {
  const { data } = useFinanceSnapshot();
  const options = data?.snapshot?.budgetOptions ?? [];
  return (
    <LiffShell title="แผนงบปี 2570" backTo="/liff/finance">
      <div className="space-y-4">
        {options.map((opt) => (
          <div
            key={opt.label}
            className="rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-panel)] p-4"
          >
            <h2 className="font-display font-bold">{opt.label}</h2>
            <ul className="mt-2 space-y-1 text-sm">
              {opt.items.map((item) => (
                <li key={item.name} className="flex justify-between gap-2">
                  <span className="min-w-0">{item.name}</span>
                  <span className="shrink-0">{item.amount.toLocaleString("th-TH")}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 border-t border-[var(--color-line)] pt-2 text-sm font-bold">
              รวม {opt.total.toLocaleString("th-TH")} · คงเหลือ{" "}
              {opt.fundRemaining.toLocaleString("th-TH")}
            </div>
          </div>
        ))}
      </div>
    </LiffShell>
  );
}

export function LiffFinanceSavingsPage() {
  const { data } = useFinanceSnapshot();
  const items = data?.snapshot?.savingsOptions ?? [];
  return (
    <LiffShell title="ทางเลือกประหยัดเงิน" backTo="/liff/finance">
      <div className="space-y-3">
        {items.map((item) => (
          <div
            key={item.title}
            className="rounded-[var(--radius-md)] bg-[var(--color-tile-purple)] p-4"
          >
            <h2 className="font-display font-bold">{item.title}</h2>
            <p className="mt-1 text-sm">{item.summary}</p>
            {item.details ? (
              <p className="mt-2 text-xs opacity-80">{item.details}</p>
            ) : null}
          </div>
        ))}
      </div>
    </LiffShell>
  );
}
