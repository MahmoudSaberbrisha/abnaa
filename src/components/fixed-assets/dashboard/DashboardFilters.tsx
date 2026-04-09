import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Filter, X, RotateCcw } from "lucide-react"
import { categories, departments, locations } from "@/utils/assetHelpers"

export interface DashboardFilterState {
  period: string
  month: string
  location: string
  department: string
  category: string
  status: string
  acquisitionType: string
  supplier: string
}

const defaultFilters: DashboardFilterState = {
  period: "current-year",
  month: "",
  location: "",
  department: "",
  category: "",
  status: "active",
  acquisitionType: "",
  supplier: "",
}

const periods = [
  { value: "current-month", label: "الشهر الحالي" },
  { value: "current-quarter", label: "الربع الحالي" },
  { value: "current-year", label: "السنة الحالية" },
  { value: "last-year", label: "السنة السابقة" },
]

const statuses = [
  { value: "active", label: "الأصول الفعّالة" },
  { value: "all", label: "جميع الأصول" },
  { value: "نشط", label: "عامل" },
  { value: "مستودع", label: "مخزن" },
  { value: "معطل", label: "معطل" },
  { value: "مستبعد", label: "مشطوب" },
  { value: "صيانة", label: "صيانة" },
]

const acquisitionTypes = [
  { value: "شراء", label: "شراء" },
  { value: "تبرع", label: "تبرع" },
  { value: "تحويل", label: "تحويل" },
  { value: "CIP", label: "أصول قيد التنفيذ (CIP)" },
]

const suppliers = [
  "شركة التقنية المتحدة", "مكتبة جرير", "شركة الأثاث الحديث",
  "عبداللطيف جميل", "شركة التبريد الحديث"
]

interface Props {
  filters: DashboardFilterState
  onChange: (filters: DashboardFilterState) => void
}

export function DashboardFilters({ filters, onChange }: Props) {
  const [expanded, setExpanded] = useState(false)

  const activeCount = Object.entries(filters).filter(
    ([k, v]) => v && v !== defaultFilters[k as keyof DashboardFilterState]
  ).length

  const reset = () => onChange({ ...defaultFilters })

  const update = (key: keyof DashboardFilterState, value: string) => {
    onChange({ ...filters, [key]: value })
  }

  return (
    <div className="rounded-xl border bg-card p-3 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary/10 grid place-items-center">
            <Filter className="h-4 w-4 text-primary" />
          </div>
          <span className="text-sm font-semibold">الفلاتر</span>
          {activeCount > 0 && (
            <Badge variant="secondary" className="text-[10px]">{activeCount} فلتر نشط</Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          {activeCount > 0 && (
            <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={reset}>
              <RotateCcw className="h-3 w-3" /> إعادة ضبط
            </Button>
          )}
          <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => setExpanded(!expanded)}>
            {expanded ? "إخفاء" : "المزيد"}
          </Button>
        </div>
      </div>

      {/* Primary filters - always visible */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-2">
        <Select value={filters.period} onValueChange={v => update("period", v)}>
          <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="الفترة" /></SelectTrigger>
          <SelectContent>
            {periods.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
          </SelectContent>
        </Select>

        <Select value={filters.status} onValueChange={v => update("status", v)}>
          <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="حالة الأصل" /></SelectTrigger>
          <SelectContent>
            {statuses.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
          </SelectContent>
        </Select>

        <Select value={filters.category} onValueChange={v => update("category", v)}>
          <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="فئة الأصل" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">جميع الفئات</SelectItem>
            {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>

        <Select value={filters.department} onValueChange={v => update("department", v)}>
          <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="الإدارة / القسم" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">جميع الإدارات</SelectItem>
            {departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
          </SelectContent>
        </Select>

        <Select value={filters.location} onValueChange={v => update("location", v)}>
          <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="الموقع" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">جميع المواقع</SelectItem>
            {locations.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Expanded filters */}
      {expanded && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2 pt-2 border-t">
          <Select value={filters.acquisitionType} onValueChange={v => update("acquisitionType", v)}>
            <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="نوع الاقتناء" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">الكل</SelectItem>
              {acquisitionTypes.map(a => <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>)}
            </SelectContent>
          </Select>

          <Select value={filters.supplier} onValueChange={v => update("supplier", v)}>
            <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="المورد" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">جميع الموردين</SelectItem>
              {suppliers.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      )}
    </div>
  )
}

export { defaultFilters }
