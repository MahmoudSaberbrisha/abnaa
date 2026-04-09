import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Barcode, QrCode, Radio, Tag, PackageCheck, Layers } from "lucide-react"
import { StatCard } from "@/components/StatCard"

interface TrackingStatsProps {
  stats: {
    totalAssets: number
    totalUnits: number
    withBarcode: number
    withQR: number
    withRFID: number
    untagged: number
    coverageRate: number
  }
  categoryStats: {
    category: string
    total: number
    totalUnits: number
    withBarcode: number
    withQR: number
    withRFID: number
    untagged: number
  }[]
}

const categoryIcons: Record<string, string> = {
  "أجهزة إلكترونية": "💻",
  "أثاث مكتبي": "🪑",
  "معدات وآلات": "⚙️",
  "مركبات": "🚗",
  "أنظمة أمنية": "🔒",
  "معدات طبية": "🏥",
}

export function TrackingStats({ stats, categoryStats }: TrackingStatsProps) {
  return (
    <div className="space-y-4">
      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard title="إجمالي الأصول" value={stats.totalAssets} icon={Layers} variant="blue" />
        <StatCard title="إجمالي الوحدات" value={stats.totalUnits} icon={PackageCheck} variant="info" />
        <StatCard title="بباركود" value={stats.withBarcode} icon={Barcode} variant="green" />
        <StatCard title="بـ QR Code" value={stats.withQR} icon={QrCode} variant="success" />
        <StatCard title="بـ RFID" value={stats.withRFID} icon={Radio} variant="peach" />
        <StatCard title="بدون ترميز" value={stats.untagged} icon={Tag} variant="warning" />
      </div>

      {/* Coverage by Category */}
      <Card className="shadow-elegant">
        <CardContent className="pt-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold">تغطية الترميز حسب التصنيف</h3>
            <Badge variant="outline" className="text-xs">
              التغطية الإجمالية: {stats.coverageRate.toFixed(0)}%
            </Badge>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {categoryStats.map(cat => {
              const coverage = cat.total > 0 ? (cat.withBarcode / cat.total) * 100 : 0
              return (
                <div key={cat.category} className="p-3 rounded-xl border bg-muted/20 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{categoryIcons[cat.category] || "📦"}</span>
                      <span className="text-sm font-medium">{cat.category}</span>
                    </div>
                    <Badge variant="secondary" className="text-xs">{cat.total} أصل</Badge>
                  </div>
                  <Progress value={coverage} className="h-2" />
                  <div className="flex justify-between text-[10px] text-muted-foreground">
                    <span>باركود: {cat.withBarcode}</span>
                    <span>QR: {cat.withQR}</span>
                    <span>RFID: {cat.withRFID}</span>
                    <span className={cat.untagged > 0 ? "text-destructive font-medium" : ""}>
                      غير مرمز: {cat.untagged}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
