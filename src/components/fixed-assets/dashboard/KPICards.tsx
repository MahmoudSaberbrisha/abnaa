import { useMemo } from "react"
import { StatCard } from "@/components/StatCard"
import { Package, DollarSign, TrendingDown, Calculator } from "lucide-react"
import { Asset, formatCurrency } from "@/utils/assetHelpers"

interface Props {
  assets: Asset[]
  onDrillDown: (type: string) => void
}

export function KPICards({ assets, onDrillDown }: Props) {
  const stats = useMemo(() => {
    const nonCIP = assets.filter(a => a.acquisitionType !== "CIP")
    const capitalized = nonCIP.filter(a => a.status !== "مستبعد")
    const cipAssets = assets.filter(a => a.acquisitionType === "CIP")
    const totalCost = capitalized.reduce((s, a) => s + a.purchaseValue, 0)
    const cipValue = cipAssets.reduce((s, a) => s + a.purchaseValue, 0)
    const totalDep = capitalized.reduce((s, a) => s + a.accumulatedDepreciation, 0)
    const nbv = totalCost - totalDep
    const depreciable = capitalized.filter(a => a.usefulLife > 0)
    const monthlyDep = depreciable.reduce((s, a) => {
      return s + ((a.purchaseValue - a.salvageValue) / (a.usefulLife * 12))
    }, 0)
    const depPercent = totalCost > 0 ? (totalDep / totalCost) * 100 : 0

    const byStatus: Record<string, number> = {}
    assets.forEach(a => { byStatus[a.status] = (byStatus[a.status] || 0) + 1 })

    return { totalCost, nbv, totalDep, monthlyDep, depPercent, count: capitalized.length, byStatus, cipCount: cipAssets.length, cipValue }
  }, [assets])

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="cursor-pointer" onClick={() => onDrillDown("gross")}>
        <StatCard
          title="إجمالي تكلفة الأصول"
          value={formatCurrency(stats.totalCost)}
          icon={DollarSign}
          variant="blue"
          trend={{ value: "Gross Assets", isPositive: true }}
          subStats={[
            { label: "مفعّل", value: stats.count },
            { label: "مستبعد", value: stats.byStatus["مستبعد"] || 0 },
            { label: "CIP", value: `${stats.cipCount} (${formatCurrency(stats.cipValue)})` },
          ]}
        />
      </div>

      <div className="cursor-pointer" onClick={() => onDrillDown("nbv")}>
        <StatCard
          title="صافي القيمة الدفترية"
          value={formatCurrency(stats.nbv)}
          icon={TrendingDown}
          variant="green"
          trend={{ value: "NBV", isPositive: stats.nbv > stats.totalCost * 0.5 }}
          subStats={[
            { label: "نسبة الاستهلاك", value: `${stats.depPercent.toFixed(0)}%` },
          ]}
        />
      </div>

      <div className="cursor-pointer" onClick={() => onDrillDown("depreciation")}>
        <StatCard
          title="الإهلاك الشهري"
          value={formatCurrency(Math.round(stats.monthlyDep))}
          icon={Calculator}
          variant="yellow"
          trend={{ value: "تقديري", isPositive: false }}
          subStats={[
            { label: "مجمع الإهلاك", value: formatCurrency(stats.totalDep) },
          ]}
        />
      </div>

      <div className="cursor-pointer" onClick={() => onDrillDown("count")}>
        <StatCard
          title="عدد الأصول"
          value={stats.count}
          icon={Package}
          variant="peach"
          subStats={[
            { label: "عامل", value: stats.byStatus["نشط"] || 0 },
            { label: "صيانة", value: stats.byStatus["صيانة"] || 0 },
            { label: "معطل", value: stats.byStatus["معطل"] || 0 },
          ]}
        />
      </div>
    </div>
  )
}
