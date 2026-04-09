import { useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Asset, formatCurrency } from "@/utils/assetHelpers"
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts"

const COLORS = ["hsl(142, 44%, 28%)", "hsl(88, 50%, 53%)", "hsl(45, 85%, 55%)"]

interface Props {
  assets: Asset[]
}

export function DepreciationMethods({ assets }: Props) {
  const methods = useMemo(() => {
    const data = [
      {
        key: "straight-line" as const,
        title: "القسط الثابت (Straight-Line)",
        standard: "IAS 16",
        desc: "يوزع تكلفة الأصل بالتساوي على سنوات العمر الإنتاجي. الأكثر شيوعاً وبساطة.",
        formula: "الإهلاك السنوي = (تكلفة الأصل − القيمة المتبقية) ÷ العمر الإنتاجي",
        pros: ["بساطة الحساب والتطبيق", "ثبات المصروف عبر السنوات", "مقبول من جميع المعايير (IFRS, GAAP)"],
        cons: ["لا يعكس الاستهلاك الفعلي", "غير مناسب للأصول سريعة التقادم"],
        bestFor: "المباني، الأثاث، التجهيزات العامة",
      },
      {
        key: "declining-balance" as const,
        title: "القسط المتناقص (Declining Balance)",
        standard: "IAS 16",
        desc: "يطبق نسبة ثابتة على القيمة الدفترية المتبقية. إهلاك أعلى في السنوات الأولى.",
        formula: "الإهلاك = القيمة الدفترية × نسبة الإهلاك",
        pros: ["يعكس فقدان القيمة السريع", "مناسب ضريبياً (تسريع المصروف)", "يطابق نمط المنفعة الفعلي"],
        cons: ["تعقيد نسبي في الحساب", "عدم اتساق المصروف"],
        bestFor: "الأجهزة الإلكترونية، المركبات، البرمجيات",
      },
      {
        key: "units-of-production" as const,
        title: "وحدات الإنتاج (Units of Production)",
        standard: "IAS 16",
        desc: "يعتمد على حجم الاستخدام الفعلي بدلاً من مرور الوقت.",
        formula: "الإهلاك = (التكلفة − القيمة المتبقية) × (الوحدات الفعلية ÷ إجمالي الوحدات)",
        pros: ["أدق انعكاس للاستهلاك", "عادل عند تفاوت الاستخدام", "مرونة عالية"],
        cons: ["يتطلب تتبع الاستخدام", "صعوبة التقدير المسبق"],
        bestFor: "المولدات، آلات الطباعة، المعدات الصناعية",
      },
    ]
    return data.map(m => ({
      ...m,
      count: assets.filter(a => a.depreciationMethod === m.key).length,
      totalValue: assets.filter(a => a.depreciationMethod === m.key).reduce((s, a) => s + a.purchaseValue, 0),
      totalDep: assets.filter(a => a.depreciationMethod === m.key).reduce((s, a) => s + a.accumulatedDepreciation, 0),
    }))
  }, [assets])

  const pieData = methods.map(m => ({ name: m.title.split("(")[0].trim(), value: m.count }))

  return (
    <div className="space-y-6">
      {/* توزيع بياني */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="shadow-elegant overflow-hidden">
          <CardHeader className="border-b border-border/30 bg-muted/20">
            <CardTitle className="text-base">توزيع طرق الإهلاك</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={4} dataKey="value" strokeWidth={2} stroke="hsl(var(--background))">
                  {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid hsl(var(--border))', direction: 'rtl' }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2 mt-2">
              {methods.map((m, i) => (
                <div key={m.key} className="flex items-center gap-2 text-xs">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                  <span className="text-muted-foreground flex-1">{m.title.split("(")[0].trim()}</span>
                  <Badge variant="outline" className="text-[10px]">{m.count} أصل</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* إحصائيات مالية لكل طريقة */}
        {methods.map((m, i) => (
          <Card key={m.key} className="shadow-elegant overflow-hidden">
            <CardHeader className="border-b border-border/30" style={{ backgroundColor: `${COLORS[i]}10` }}>
              <CardTitle className="text-sm">{m.title.split("(")[0].trim()}</CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-3">
              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="bg-muted/30 rounded-lg p-3">
                  <p className="text-lg font-bold">{m.count}</p>
                  <p className="text-xs text-muted-foreground">عدد الأصول</p>
                </div>
                <div className="bg-muted/30 rounded-lg p-3">
                  <p className="text-lg font-bold text-success">{formatCurrency(m.totalValue)}</p>
                  <p className="text-xs text-muted-foreground">إجمالي التكلفة</p>
                </div>
              </div>
              <div className="bg-muted/20 rounded-lg p-3 text-center">
                <p className="text-lg font-bold text-destructive">{formatCurrency(m.totalDep)}</p>
                <p className="text-xs text-muted-foreground">مجمع الإهلاك</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* بطاقات تفصيلية */}
      <div className="grid grid-cols-1 gap-6">
        {methods.map((m, i) => (
          <Card key={m.key} className="shadow-elegant overflow-hidden">
            <CardHeader className="border-b border-border/30" style={{ backgroundColor: `${COLORS[i]}08` }}>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                  {m.title}
                </CardTitle>
                <Badge variant="outline">{m.standard}</Badge>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <p className="text-sm text-muted-foreground">{m.desc}</p>

              <div className="bg-muted/30 p-4 rounded-xl border border-border/30">
                <p className="text-xs text-muted-foreground mb-1">المعادلة</p>
                <p className="font-mono text-sm font-medium">{m.formula}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <p className="text-xs font-semibold text-success mb-2">✓ المزايا</p>
                  <ul className="space-y-1">
                    {m.pros.map((p, j) => <li key={j} className="text-xs text-muted-foreground flex items-center gap-1">• {p}</li>)}
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-semibold text-destructive mb-2">✗ القيود</p>
                  <ul className="space-y-1">
                    {m.cons.map((c, j) => <li key={j} className="text-xs text-muted-foreground flex items-center gap-1">• {c}</li>)}
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-semibold text-primary mb-2">الأنسب لـ</p>
                  <p className="text-xs text-muted-foreground">{m.bestFor}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
