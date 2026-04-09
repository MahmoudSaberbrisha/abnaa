import { useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { BookOpen, Download, ArrowUpRight, ArrowDownRight, Building2, Landmark } from "lucide-react"
import { Asset, formatCurrency, branches, costCenters } from "@/utils/assetHelpers"
import { chartOfAccounts } from "@/data/chartOfAccounts"

interface JournalEntry {
  id: string; date: string; description: string
  type: "اقتناء" | "إهلاك" | "استبعاد" | "إعادة تقييم" | "اضمحلال"
  assetId: string; assetName: string; branch: string; costCenter: string
  lines: { account: string; accountName: string; debit: number; credit: number }[]
}

const categoryToAccount: Record<string, { assetCode: string; depCode: string; expCode: string }> = {
  "أجهزة إلكترونية": { assetCode: "1520", depCode: "1520-99", expCode: "6820" },
  "أثاث مكتبي": { assetCode: "1530", depCode: "1530-99", expCode: "6830" },
  "مركبات": { assetCode: "1540", depCode: "1540-99", expCode: "6840" },
  "معدات وتجهيزات": { assetCode: "1550", depCode: "1550-99", expCode: "6850" },
  "عقارات": { assetCode: "1510", depCode: "1510-99", expCode: "6810" },
}

function getAccountName(code: string): string {
  return chartOfAccounts.find(a => a.code === code)?.name || code
}

function generateEntries(assets: Asset[]): JournalEntry[] {
  const entries: JournalEntry[] = []
  const currentYear = new Date().getFullYear()
  assets.forEach(asset => {
    const accounts = categoryToAccount[asset.category] || { assetCode: "1500", depCode: "1500-99", expCode: "6800" }
    entries.push({
      id: `JE-ACQ-${asset.id}`, date: asset.purchaseDate,
      description: `قيد اقتناء أصل: ${asset.name}`,
      type: "اقتناء", assetId: asset.id, assetName: asset.name,
      branch: asset.branch, costCenter: asset.costCenter,
      lines: [
        { account: accounts.assetCode, accountName: getAccountName(accounts.assetCode), debit: asset.purchaseValue, credit: 0 },
        { account: "2100", accountName: "الموردون / الدائنون", debit: 0, credit: asset.purchaseValue },
      ],
    })
    const depreciableAmount = asset.purchaseValue - asset.salvageValue
    const annualDep = asset.depreciationMethod === "straight-line"
      ? depreciableAmount / asset.usefulLife
      : (asset.currentValue * asset.depreciationRate / 100)
    entries.push({
      id: `JE-DEP-${asset.id}-${currentYear}`, date: `${currentYear}-12-31`,
      description: `قيد إهلاك سنوي: ${asset.name} — ${currentYear}`,
      type: "إهلاك", assetId: asset.id, assetName: asset.name,
      branch: asset.branch, costCenter: asset.costCenter,
      lines: [
        { account: accounts.expCode, accountName: getAccountName(accounts.expCode), debit: Math.round(annualDep), credit: 0 },
        { account: accounts.depCode, accountName: getAccountName(accounts.depCode), debit: 0, credit: Math.round(annualDep) },
      ],
    })
  })
  return entries.sort((a, b) => b.date.localeCompare(a.date))
}

interface Props { assets: Asset[] }

export function JournalEntries({ assets }: Props) {
  const [filterType, setFilterType] = useState<string>("all")
  const [filterBranch, setFilterBranch] = useState<string>("all")
  const [filterCostCenter, setFilterCostCenter] = useState<string>("all")

  const entries = useMemo(() => generateEntries(assets), [assets])

  const filtered = useMemo(() => {
    let result = entries
    if (filterType !== "all") result = result.filter(e => e.type === filterType)
    if (filterBranch !== "all") result = result.filter(e => e.branch === filterBranch)
    if (filterCostCenter !== "all") result = result.filter(e => e.costCenter === filterCostCenter)
    return result
  }, [entries, filterType, filterBranch, filterCostCenter])

  const totals = useMemo(() => {
    let debit = 0, credit = 0
    filtered.forEach(e => e.lines.forEach(l => { debit += l.debit; credit += l.credit }))
    return { debit, credit, balanced: Math.abs(debit - credit) < 0.01 }
  }, [filtered])

  const typeColors: Record<string, string> = {
    "اقتناء": "bg-primary/10 text-primary",
    "إهلاك": "bg-warning/10 text-warning",
    "استبعاد": "bg-destructive/10 text-destructive",
    "إعادة تقييم": "bg-success/10 text-success",
    "اضمحلال": "bg-destructive/10 text-destructive",
  }

  const handleExport = () => {
    const BOM = "\uFEFF"
    const headers = ["رقم القيد", "التاريخ", "البيان", "النوع", "كود الأصل", "الفرع", "مركز التكلفة", "رقم الحساب", "اسم الحساب", "مدين", "دائن"]
    const rows: string[][] = []
    filtered.forEach(e => {
      const ccName = costCenters.find(c => c.code === e.costCenter)?.name || e.costCenter
      e.lines.forEach(l => {
        rows.push([e.id, e.date, e.description, e.type, e.assetId, e.branch, `${e.costCenter} - ${ccName}`, l.account, l.accountName, String(l.debit), String(l.credit)])
      })
    })
    const csv = BOM + [headers, ...rows].map(r => r.join(",")).join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url; a.download = "journal_entries.csv"; a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="shadow-elegant">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <BookOpen className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">إجمالي القيود</p>
              <p className="text-xl font-bold">{filtered.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-elegant">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-success/10 flex items-center justify-center">
              <ArrowUpRight className="h-5 w-5 text-success" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">إجمالي المدين</p>
              <p className="text-xl font-bold text-success">{formatCurrency(totals.debit)}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-elegant">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center">
              <ArrowDownRight className="h-5 w-5 text-destructive" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">إجمالي الدائن</p>
              <p className="text-xl font-bold text-destructive">{formatCurrency(totals.credit)}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Table */}
      <Card className="shadow-elegant overflow-hidden">
        <CardHeader className="border-b border-border/30 bg-muted/20">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <CardTitle className="text-base flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <BookOpen className="h-4 w-4 text-primary" />
              </div>
              دفتر قيود الأصول الثابتة
            </CardTitle>
            <div className="flex flex-wrap gap-2">
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل القيود</SelectItem>
                  <SelectItem value="اقتناء">قيود الاقتناء</SelectItem>
                  <SelectItem value="إهلاك">قيود الإهلاك</SelectItem>
                  <SelectItem value="استبعاد">قيود الاستبعاد</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterBranch} onValueChange={setFilterBranch}>
                <SelectTrigger className="w-[160px]">
                  <Building2 className="h-3.5 w-3.5 ml-1 text-muted-foreground" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الفروع</SelectItem>
                  {branches.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={filterCostCenter} onValueChange={setFilterCostCenter}>
                <SelectTrigger className="w-[200px]">
                  <Landmark className="h-3.5 w-3.5 ml-1 text-muted-foreground" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل المراكز</SelectItem>
                  {costCenters.map(c => <SelectItem key={c.code} value={c.code}>{c.code} - {c.name}</SelectItem>)}
                </SelectContent>
              </Select>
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
                <TableHead className="text-right font-semibold">رقم القيد</TableHead>
                <TableHead className="text-right font-semibold">التاريخ</TableHead>
                <TableHead className="text-right font-semibold">البيان</TableHead>
                <TableHead className="text-right font-semibold">النوع</TableHead>
                <TableHead className="text-right font-semibold">الفرع</TableHead>
                <TableHead className="text-right font-semibold">م.التكلفة</TableHead>
                <TableHead className="text-right font-semibold">رقم الحساب</TableHead>
                <TableHead className="text-right font-semibold">اسم الحساب</TableHead>
                <TableHead className="text-right font-semibold">مدين</TableHead>
                <TableHead className="text-right font-semibold">دائن</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map(entry => (
                entry.lines.map((line, li) => (
                  <TableRow key={`${entry.id}-${li}`} className={li === 0 ? "border-t-2 border-border/40" : ""}>
                    {li === 0 && (
                      <>
                        <TableCell rowSpan={entry.lines.length} className="font-mono text-primary text-xs">{entry.id}</TableCell>
                        <TableCell rowSpan={entry.lines.length} className="text-xs">{entry.date}</TableCell>
                        <TableCell rowSpan={entry.lines.length} className="text-xs max-w-[180px]">{entry.description}</TableCell>
                        <TableCell rowSpan={entry.lines.length}>
                          <Badge className={`text-[10px] ${typeColors[entry.type] || ""}`} variant="outline">{entry.type}</Badge>
                        </TableCell>
                        <TableCell rowSpan={entry.lines.length} className="text-xs">{entry.branch}</TableCell>
                        <TableCell rowSpan={entry.lines.length} className="text-xs font-mono">{entry.costCenter}</TableCell>
                      </>
                    )}
                    <TableCell className="font-mono text-xs">{line.account}</TableCell>
                    <TableCell className="text-xs">{line.accountName}</TableCell>
                    <TableCell className={`text-xs font-medium ${line.debit > 0 ? "text-success" : "text-muted-foreground"}`}>
                      {line.debit > 0 ? formatCurrency(line.debit) : "—"}
                    </TableCell>
                    <TableCell className={`text-xs font-medium ${line.credit > 0 ? "text-destructive" : "text-muted-foreground"}`}>
                      {line.credit > 0 ? formatCurrency(line.credit) : "—"}
                    </TableCell>
                  </TableRow>
                ))
              ))}
            </TableBody>
          </Table>
          <div className="flex items-center justify-between p-4 border-t bg-muted/10">
            <Badge variant={totals.balanced ? "default" : "destructive"}>
              {totals.balanced ? "✓ الميزان متوازن" : "⚠ الميزان غير متوازن"}
            </Badge>
            <div className="flex gap-6 text-sm font-semibold">
              <span className="text-success">المدين: {formatCurrency(totals.debit)}</span>
              <span className="text-destructive">الدائن: {formatCurrency(totals.credit)}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
