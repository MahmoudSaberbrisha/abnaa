import { useState, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { ChevronDown, ChevronLeft, Download, Calendar } from "lucide-react"
import { Asset, formatCurrency } from "@/utils/assetHelpers"

interface DepreciationYear {
  year: number
  openingValue: number
  annualDepreciation: number
  accumulatedDepreciation: number
  closingValue: number
  monthlyDepreciation: number
}

function calculateSchedule(asset: Asset): DepreciationYear[] {
  const startYear = new Date(asset.purchaseDate).getFullYear()
  const depreciableAmount = asset.purchaseValue - asset.salvageValue
  const schedule: DepreciationYear[] = []
  let accumulated = 0

  for (let i = 0; i < asset.usefulLife; i++) {
    const year = startYear + i
    const opening = asset.purchaseValue - accumulated
    let annual = 0

    if (asset.depreciationMethod === "straight-line") {
      annual = depreciableAmount / asset.usefulLife
    } else if (asset.depreciationMethod === "declining-balance") {
      const rate = asset.depreciationRate / 100
      annual = opening * rate
      // لا تتجاوز القيمة المتبقية
      if (opening - annual < asset.salvageValue) {
        annual = opening - asset.salvageValue
      }
    } else {
      // وحدات الإنتاج - تقديري
      annual = depreciableAmount / asset.usefulLife
    }

    annual = Math.max(0, Math.round(annual * 100) / 100)
    accumulated += annual

    schedule.push({
      year,
      openingValue: Math.round(opening * 100) / 100,
      annualDepreciation: annual,
      accumulatedDepreciation: Math.round(accumulated * 100) / 100,
      closingValue: Math.round((asset.purchaseValue - accumulated) * 100) / 100,
      monthlyDepreciation: Math.round((annual / 12) * 100) / 100,
    })
  }
  return schedule
}

interface Props {
  assets: Asset[]
  categories: string[]
}

export function DepreciationSchedule({ assets, categories }: Props) {
  const [filterCategory, setFilterCategory] = useState("")
  const [expandedAsset, setExpandedAsset] = useState<string | null>(null)

  const filtered = filterCategory ? assets.filter(a => a.category === filterCategory) : assets

  const currentYear = new Date().getFullYear()

  const summaryByYear = useMemo(() => {
    const map: Record<number, { depreciation: number; bookValue: number }> = {}
    filtered.forEach(asset => {
      const schedule = calculateSchedule(asset)
      schedule.forEach(row => {
        if (!map[row.year]) map[row.year] = { depreciation: 0, bookValue: 0 }
        map[row.year].depreciation += row.annualDepreciation
        map[row.year].bookValue += row.closingValue
      })
    })
    return Object.entries(map)
      .map(([year, v]) => ({ year: Number(year), ...v }))
      .sort((a, b) => a.year - b.year)
  }, [filtered])

  const handleExport = () => {
    const BOM = "\uFEFF"
    const headers = ["كود الأصل", "اسم الأصل", "السنة", "القيمة الافتتاحية", "الإهلاك السنوي", "مجمع الإهلاك", "القيمة الدفترية", "الإهلاك الشهري"]
    const rows: string[][] = []
    filtered.forEach(asset => {
      calculateSchedule(asset).forEach(row => {
        rows.push([
          asset.id, asset.name, String(row.year),
          String(row.openingValue), String(row.annualDepreciation),
          String(row.accumulatedDepreciation), String(row.closingValue),
          String(row.monthlyDepreciation),
        ])
      })
    })
    const csv = BOM + [headers, ...rows].map(r => r.join(",")).join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "depreciation_schedule.csv"
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-4">
      {/* الملخص السنوي */}
      <Card className="shadow-elegant overflow-hidden">
        <CardHeader className="border-b border-border/30 bg-muted/20">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <CardTitle className="text-base flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <Calendar className="h-4 w-4 text-primary" />
              </div>
              ملخص الإهلاك السنوي
            </CardTitle>
            <div className="flex gap-2">
              <Select value={filterCategory || "all"} onValueChange={v => setFilterCategory(v === "all" ? "" : v)}>
                <SelectTrigger className="w-[180px]"><SelectValue placeholder="كل التصنيفات" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">الكل</SelectItem>
                  {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm" onClick={handleExport}>
                <Download className="h-4 w-4 ml-1" /> تصدير CSV
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead className="text-right font-semibold">السنة</TableHead>
                <TableHead className="text-right font-semibold">إجمالي الإهلاك السنوي</TableHead>
                <TableHead className="text-right font-semibold">القيمة الدفترية الإجمالية</TableHead>
                <TableHead className="text-right font-semibold">الحالة</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {summaryByYear.map(row => (
                <TableRow key={row.year} className={row.year === currentYear ? "bg-primary/5" : ""}>
                  <TableCell className="font-mono font-semibold">
                    {row.year}
                    {row.year === currentYear && <Badge className="mr-2 text-[10px]" variant="outline">الحالية</Badge>}
                  </TableCell>
                  <TableCell className="text-destructive font-medium">{formatCurrency(row.depreciation)}</TableCell>
                  <TableCell className="text-success font-medium">{formatCurrency(row.bookValue)}</TableCell>
                  <TableCell>
                    <Badge variant={row.year < currentYear ? "secondary" : row.year === currentYear ? "default" : "outline"}>
                      {row.year < currentYear ? "مكتمل" : row.year === currentYear ? "جاري" : "مستقبلي"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* جدول تفصيلي لكل أصل */}
      <Card className="shadow-elegant overflow-hidden">
        <CardHeader className="border-b border-border/30 bg-muted/20">
          <CardTitle className="text-base">جدول الإهلاك التفصيلي لكل أصل</CardTitle>
        </CardHeader>
        <CardContent className="p-4 space-y-2">
          {filtered.map(asset => {
            const schedule = calculateSchedule(asset)
            const depPct = (asset.accumulatedDepreciation / asset.purchaseValue) * 100
            const methodLabel = asset.depreciationMethod === "straight-line" ? "القسط الثابت" : asset.depreciationMethod === "declining-balance" ? "القسط المتناقص" : "وحدات الإنتاج"
            const isExpanded = expandedAsset === asset.id

            return (
              <Collapsible key={asset.id} open={isExpanded} onOpenChange={() => setExpandedAsset(isExpanded ? null : asset.id)}>
                <CollapsibleTrigger asChild>
                  <div className="flex items-center gap-3 p-3 rounded-lg border border-border/50 hover:bg-muted/30 cursor-pointer transition-colors">
                    {isExpanded ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronLeft className="h-4 w-4 text-muted-foreground" />}
                    <span className="font-mono text-primary text-sm">{asset.id}</span>
                    <span className="font-medium text-sm flex-1">{asset.name}</span>
                    <Badge variant="outline" className="text-xs">{methodLabel}</Badge>
                    <div className="flex items-center gap-2 min-w-[120px]">
                      <Progress value={depPct} className="h-2 w-16" />
                      <span className="text-xs text-muted-foreground">{depPct.toFixed(0)}%</span>
                    </div>
                    <span className="text-sm font-medium text-success">{formatCurrency(asset.currentValue)}</span>
                  </div>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="mr-6 mt-1 mb-3 border border-border/30 rounded-lg overflow-hidden">
                    <div className="grid grid-cols-3 gap-4 p-3 bg-muted/20 text-xs">
                      <div>تكلفة الاقتناء: <strong>{formatCurrency(asset.purchaseValue)}</strong></div>
                      <div>القيمة المتبقية: <strong>{formatCurrency(asset.salvageValue)}</strong></div>
                      <div>العمر الإنتاجي: <strong>{asset.usefulLife} سنوات</strong></div>
                    </div>
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/10 text-xs">
                          <TableHead className="text-right py-2">السنة</TableHead>
                          <TableHead className="text-right py-2">القيمة الافتتاحية</TableHead>
                          <TableHead className="text-right py-2">الإهلاك السنوي</TableHead>
                          <TableHead className="text-right py-2">الإهلاك الشهري</TableHead>
                          <TableHead className="text-right py-2">مجمع الإهلاك</TableHead>
                          <TableHead className="text-right py-2">القيمة الدفترية</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {schedule.map(row => (
                          <TableRow key={row.year} className={row.year === currentYear ? "bg-primary/5 text-xs" : "text-xs"}>
                            <TableCell className="py-2 font-mono">{row.year}</TableCell>
                            <TableCell className="py-2">{formatCurrency(row.openingValue)}</TableCell>
                            <TableCell className="py-2 text-destructive">{formatCurrency(row.annualDepreciation)}</TableCell>
                            <TableCell className="py-2 text-muted-foreground">{formatCurrency(row.monthlyDepreciation)}</TableCell>
                            <TableCell className="py-2">{formatCurrency(row.accumulatedDepreciation)}</TableCell>
                            <TableCell className="py-2 font-medium text-success">{formatCurrency(row.closingValue)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CollapsibleContent>
              </Collapsible>
            )
          })}
        </CardContent>
      </Card>
    </div>
  )
}
