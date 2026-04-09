import { useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { AlertTriangle, Shield, ShieldAlert, ShieldCheck, Download, Info } from "lucide-react"
import { Asset, formatCurrency } from "@/utils/assetHelpers"

interface ImpairmentResult {
  asset: Asset
  riskScore: number // 0-100
  riskLevel: "منخفض" | "متوسط" | "مرتفع" | "حرج"
  factors: string[]
  estimatedFairValue: number
  impairmentLoss: number
  recommendation: string
}

function assessImpairment(asset: Asset): ImpairmentResult {
  const currentYear = new Date().getFullYear()
  const age = currentYear - new Date(asset.purchaseDate).getFullYear()
  const remainingLife = Math.max(0, asset.usefulLife - age)
  const depPercent = asset.purchaseValue > 0 ? (asset.accumulatedDepreciation / asset.purchaseValue) * 100 : 0

  let score = 0
  const factors: string[] = []

  // العمر مقابل العمر الإنتاجي
  if (remainingLife === 0) { score += 30; factors.push("تجاوز العمر الإنتاجي") }
  else if (remainingLife <= 1) { score += 15; factors.push("أقل من سنة للعمر الإنتاجي") }

  // الحالة الفيزيائية
  if (asset.condition === "تالف") { score += 25; factors.push("حالة تالفة") }
  else if (asset.condition === "يحتاج صيانة") { score += 15; factors.push("يحتاج صيانة") }
  else if (asset.condition === "مقبول") { score += 8; factors.push("حالة مقبولة فقط") }

  // الحالة التشغيلية
  if (asset.status === "معطل") { score += 20; factors.push("معطل عن العمل") }
  else if (asset.status === "مستبعد") { score += 25; factors.push("مستبعد من الخدمة") }
  else if (asset.status === "صيانة") { score += 10; factors.push("في الصيانة") }

  // نسبة الإهلاك المرتفعة
  if (depPercent >= 90) { score += 10; factors.push("إهلاك يتجاوز 90%") }

  // الضمان
  const warrantyExpired = new Date(asset.warrantyExpiry) < new Date()
  if (warrantyExpired) { score += 5; factors.push("انتهاء الضمان") }

  score = Math.min(100, score)

  const riskLevel = score >= 70 ? "حرج" : score >= 45 ? "مرتفع" : score >= 20 ? "متوسط" : "منخفض"

  // تقدير القيمة العادلة
  let fairValueMultiplier = 1
  if (riskLevel === "حرج") fairValueMultiplier = 0.3
  else if (riskLevel === "مرتفع") fairValueMultiplier = 0.6
  else if (riskLevel === "متوسط") fairValueMultiplier = 0.85
  const estimatedFairValue = Math.round(asset.currentValue * fairValueMultiplier)
  const impairmentLoss = Math.max(0, asset.currentValue - estimatedFairValue)

  const recommendations: Record<string, string> = {
    "حرج": "يجب تسجيل خسارة اضمحلال فوراً وفق IAS 36 والنظر في الاستبعاد",
    "مرتفع": "مراجعة القيمة العادلة وإجراء اختبار اضمحلال رسمي",
    "متوسط": "متابعة دورية وإعادة تقييم عند نهاية الفترة المالية",
    "منخفض": "لا يتطلب إجراء حالياً — مواصلة الاحتفاظ بالقيمة الدفترية",
  }

  return { asset, riskScore: score, riskLevel, factors, estimatedFairValue, impairmentLoss, recommendation: recommendations[riskLevel] }
}

interface Props {
  assets: Asset[]
}

export function ImpairmentTest({ assets }: Props) {
  const [showAll, setShowAll] = useState(false)

  const results = useMemo(() =>
    assets.map(assessImpairment).sort((a, b) => b.riskScore - a.riskScore),
    [assets]
  )

  const displayed = showAll ? results : results.filter(r => r.riskLevel !== "منخفض")

  const summary = useMemo(() => ({
    critical: results.filter(r => r.riskLevel === "حرج").length,
    high: results.filter(r => r.riskLevel === "مرتفع").length,
    medium: results.filter(r => r.riskLevel === "متوسط").length,
    low: results.filter(r => r.riskLevel === "منخفض").length,
    totalLoss: results.reduce((s, r) => s + r.impairmentLoss, 0),
  }), [results])

  const riskColors = {
    "حرج": "bg-destructive/10 text-destructive border-destructive/30",
    "مرتفع": "bg-warning/10 text-warning border-warning/30",
    "متوسط": "bg-amber-500/10 text-amber-600 border-amber-500/30",
    "منخفض": "bg-success/10 text-success border-success/30",
  }

  const riskIcons = {
    "حرج": <ShieldAlert className="h-5 w-5 text-destructive" />,
    "مرتفع": <AlertTriangle className="h-5 w-5 text-warning" />,
    "متوسط": <Shield className="h-5 w-5 text-amber-600" />,
    "منخفض": <ShieldCheck className="h-5 w-5 text-success" />,
  }

  const handleExport = () => {
    const BOM = "\uFEFF"
    const headers = ["كود الأصل", "اسم الأصل", "درجة المخاطر", "المستوى", "القيمة الدفترية", "القيمة العادلة المقدرة", "خسارة الاضمحلال", "عوامل الخطر", "التوصية"]
    const rows = results.map(r => [
      r.asset.id, r.asset.name, String(r.riskScore), r.riskLevel,
      String(r.asset.currentValue), String(r.estimatedFairValue), String(r.impairmentLoss),
      r.factors.join(" | "), r.recommendation,
    ])
    const csv = BOM + [headers, ...rows].map(r => r.join(",")).join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "impairment_test.csv"
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-4">
      {/* إرشادات المعيار */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="p-4 flex items-start gap-3">
          <Info className="h-5 w-5 text-primary mt-0.5 shrink-0" />
          <div className="text-sm">
            <p className="font-semibold text-primary mb-1">اختبار اضمحلال القيمة — IAS 36</p>
            <p className="text-muted-foreground">يتم تقييم مؤشرات الاضمحلال لكل أصل بناءً على: العمر الإنتاجي المتبقي، الحالة الفيزيائية، الحالة التشغيلية، نسبة الإهلاك، وحالة الضمان. تُقارن القيمة الدفترية بالقيمة العادلة المقدرة لتحديد خسارة الاضمحلال المحتملة.</p>
          </div>
        </CardContent>
      </Card>

      {/* ملخص */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { label: "حرج", count: summary.critical, color: "bg-destructive/10 text-destructive", icon: riskIcons["حرج"] },
          { label: "مرتفع", count: summary.high, color: "bg-warning/10 text-warning", icon: riskIcons["مرتفع"] },
          { label: "متوسط", count: summary.medium, color: "bg-amber-500/10 text-amber-600", icon: riskIcons["متوسط"] },
          { label: "منخفض", count: summary.low, color: "bg-success/10 text-success", icon: riskIcons["منخفض"] },
        ].map(item => (
          <Card key={item.label} className="shadow-elegant">
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${item.color}`}>{item.icon}</div>
              <div>
                <p className="text-xs text-muted-foreground">{item.label}</p>
                <p className="text-xl font-bold">{item.count}</p>
              </div>
            </CardContent>
          </Card>
        ))}
        <Card className="shadow-elegant border-destructive/20">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center">
              <AlertTriangle className="h-5 w-5 text-destructive" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">إجمالي خسائر مقدرة</p>
              <p className="text-lg font-bold text-destructive">{formatCurrency(summary.totalLoss)}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* الجدول */}
      <Card className="shadow-elegant overflow-hidden">
        <CardHeader className="border-b border-border/30 bg-muted/20">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <CardTitle className="text-base flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <ShieldAlert className="h-4 w-4 text-primary" />
              </div>
              نتائج اختبار الاضمحلال
              <Badge variant="outline" className="mr-2">{displayed.length} أصل</Badge>
            </CardTitle>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setShowAll(!showAll)}>
                {showAll ? "إخفاء المنخفض" : "عرض الكل"}
              </Button>
              <Button variant="outline" size="sm" onClick={handleExport}>
                <Download className="h-4 w-4 ml-1" /> تصدير
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead className="text-right font-semibold">الأصل</TableHead>
                <TableHead className="text-right font-semibold">درجة المخاطر</TableHead>
                <TableHead className="text-right font-semibold">المستوى</TableHead>
                <TableHead className="text-right font-semibold">القيمة الدفترية</TableHead>
                <TableHead className="text-right font-semibold">القيمة العادلة</TableHead>
                <TableHead className="text-right font-semibold">خسارة الاضمحلال</TableHead>
                <TableHead className="text-right font-semibold">عوامل الخطر</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {displayed.map(r => (
                <TableRow key={r.asset.id}>
                  <TableCell>
                    <div>
                      <span className="font-mono text-primary text-xs">{r.asset.id}</span>
                      <p className="text-sm font-medium">{r.asset.name}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Progress value={r.riskScore} className="h-2 w-16" />
                      <span className="text-xs font-mono">{r.riskScore}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge className={riskColors[r.riskLevel]} variant="outline">{r.riskLevel}</Badge>
                  </TableCell>
                  <TableCell className="text-sm">{formatCurrency(r.asset.currentValue)}</TableCell>
                  <TableCell className="text-sm">{formatCurrency(r.estimatedFairValue)}</TableCell>
                  <TableCell className={`text-sm font-medium ${r.impairmentLoss > 0 ? "text-destructive" : "text-muted-foreground"}`}>
                    {r.impairmentLoss > 0 ? formatCurrency(r.impairmentLoss) : "—"}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {r.factors.map((f, i) => (
                        <Badge key={i} variant="outline" className="text-[10px]">{f}</Badge>
                      ))}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
