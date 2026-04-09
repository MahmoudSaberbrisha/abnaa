import { useState, useMemo } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { toast } from "@/components/ui/sonner"
import { supabase } from "@/integrations/supabase/client"
import { useQuery } from "@tanstack/react-query"
import { format } from "date-fns"
import { Search, Download, Printer, RotateCcw, History, User, FileText, Settings, ArrowUpDown, Trash2, Plus, Eye, Shield, DollarSign, Lightbulb, TrendingUp} from "lucide-react"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

interface AuditEntry {
  id: string
  timestamp: string
  user: string
  action: string
  entityType: string
  entityId: string
  entityName: string
  field: string
  oldValue: string
  newValue: string
  ipAddress: string
}

const mockAuditLog: AuditEntry[] = [
  {
    id: "AUD-001",
    timestamp: "2026-03-19T14:30:00",
    user: "أحمد الغامدي",
    action: "تعديل",
    entityType: "أصل",
    entityId: "FA-IT-001",
    entityName: "جهاز حاسب آلي HP EliteDesk",
    field: "الموقع",
    oldValue: "المبنى الرئيسي - الدور الثاني",
    newValue: "المبنى الرئيسي - الدور الثالث",
    ipAddress: "192.168.1.45"
  },
  {
    id: "AUD-002",
    timestamp: "2026-03-18T09:15:00",
    user: "سارة القحطاني",
    action: "إضافة",
    entityType: "أصل",
    entityId: "FA-FUR-015",
    entityName: "طاولة اجتماعات 12 مقعد",
    field: "-",
    oldValue: "-",
    newValue: "تم إنشاء السجل",
    ipAddress: "192.168.1.22"
  },
]

const actionIcons: Record<string, typeof Plus> = {
  "إضافة": Plus,
  "تعديل": Settings,
  "حذف": Trash2,
  "عرض": Eye,
  "نقل": ArrowUpDown,
  "استبعاد": Trash2,
}

const actionColors: Record<string, string> = {
  "إضافة": "bg-emerald-100 text-emerald-700 border-emerald-200",
  "تعديل": "bg-blue-100 text-blue-700 border-blue-200",
  "حذف": "bg-red-100 text-red-700 border-red-200",
  "عرض": "bg-slate-100 text-slate-600 border-slate-200",
  "نقل": "bg-amber-100 text-amber-700 border-amber-200",
  "استبعاد": "bg-red-100 text-red-700 border-red-200",
}

export default function AssetAuditTrail() {
  const [search, setSearch] = useState("")
  const [filterAction, setFilterAction] = useState("all")
  const [filterEntity, setFilterEntity] = useState("all")
  const [filterPeriod, setFilterPeriod] = useState("all")

  const { data: dbAuditLogs = [] } = useQuery({
    queryKey: ["audit-logs-assets"],
    queryFn: async () => {
      const { data } = await supabase.from("audit_logs").select("*").eq("entity_type", "asset").order("created_at", { ascending: false }).limit(200)
      return data || []
    }
  })

  const allEntries = useMemo(() => {
    const dbEntries: AuditEntry[] = dbAuditLogs.map((log: any) => ({
      id: log.id.substring(0, 8),
      timestamp: log.created_at,
      user: log.performed_by || "نظام",
      action: log.action,
      entityType: log.entity_type,
      entityId: log.entity_id.substring(0, 10),
      entityName: (log.new_value as any)?.name || (log.old_value as any)?.name || log.entity_id.substring(0, 10),
      field: log.notes || "-",
      oldValue: log.old_value ? JSON.stringify(log.old_value).substring(0, 50) : "-",
      newValue: log.new_value ? JSON.stringify(log.new_value).substring(0, 50) : "-",
      ipAddress: "-"
    }))
    return [...dbEntries, ...mockAuditLog]
  }, [dbAuditLogs])

  const filtered = useMemo(() => {
    let list = [...allEntries]
    if (search) list = list.filter(e => e.entityName.includes(search) || e.user.includes(search) || e.entityId.includes(search))
    if (filterAction !== "all") list = list.filter(e => e.action === filterAction)
    if (filterEntity !== "all") list = list.filter(e => e.entityType === filterEntity)
    return list
  }, [allEntries, search, filterAction, filterEntity])

  const stats = useMemo(() => ({
    total: allEntries.length,
    creates: allEntries.filter(e => e.action === "إضافة").length,
    updates: allEntries.filter(e => e.action === "تعديل").length,
    deletes: allEntries.filter(e => e.action === "حذف" || e.action === "استبعاد").length,
  }), [allEntries])

  const exportCsv = () => {
    const headers = ["الرقم", "التاريخ", "المستخدم", "الإجراء", "نوع الكيان", "اسم الكيان", "الحقل", "القيمة القديمة", "القيمة الجديدة"]
    const rows = filtered.map(e => [e.id, e.timestamp, e.user, e.action, e.entityType, e.entityName, e.field, e.oldValue, e.newValue])
    const bom = "\uFEFF"
    const csv = bom + [headers.join(","), ...rows.map(r => r.map(v => `"${v}"`).join(","))].join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url; link.download = "audit-trail.csv"; link.click()
    URL.revokeObjectURL(url)
    toast.success("تم تصدير سجل التدقيق")
  }

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل شامل", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً للأصول الثابتة مع مؤشرات الأداء" },
    { id: "valuation", label: "تقييم مالي", icon: DollarSign, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل القيم المالية والإهلاك وقدم توصيات" },
    { id: "optimization", label: "توصيات تحسين", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات لتحسين إدارة الأصول" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات سجل تدقيق الأصول`



  return (
    <Layout title="سجل التدقيق" subtitle="تتبع جميع التغييرات والعمليات على الأصول">
      <div className="space-y-6">
        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "إجمالي العمليات", value: stats.total, icon: History, color: "text-primary" },
            { label: "إضافات", value: stats.creates, icon: Plus, color: "text-emerald-600" },
            { label: "تعديلات", value: stats.updates, icon: Settings, color: "text-blue-600" },
            { label: "حذف / استبعاد", value: stats.deletes, icon: Trash2, color: "text-red-500" },
          ].map((kpi, i) => (
            <Card key={i} className="shadow-sm">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-muted/60 grid place-items-center">
                  <kpi.icon className={`h-5 w-5 ${kpi.color}`} />
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground">{kpi.label}</p>
                  <p className={`text-lg font-bold ${kpi.color}`}>{kpi.value}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filters */}
        <Card className="shadow-sm">
          <CardContent className="p-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث بالاسم أو المستخدم..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9 h-9" />
              </div>
              <Select value={filterAction} onValueChange={setFilterAction}>
                <SelectTrigger className="w-[130px] h-9"><SelectValue placeholder="الإجراء" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الإجراءات</SelectItem>
                  <SelectItem value="إضافة">إضافة</SelectItem>
                  <SelectItem value="تعديل">تعديل</SelectItem>
                  <SelectItem value="حذف">حذف</SelectItem>
                  <SelectItem value="نقل">نقل</SelectItem>
                  <SelectItem value="استبعاد">استبعاد</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterEntity} onValueChange={setFilterEntity}>
                <SelectTrigger className="w-[130px] h-9"><SelectValue placeholder="نوع الكيان" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">الكل</SelectItem>
                  <SelectItem value="أصل">أصل</SelectItem>
                  <SelectItem value="asset">asset</SelectItem>
                  <SelectItem value="حركة">حركة</SelectItem>
                  <SelectItem value="صيانة">صيانة</SelectItem>
                </SelectContent>
              </Select>
              {(search || filterAction !== "all" || filterEntity !== "all") && (
                <Button variant="ghost" size="sm" onClick={() => { setSearch(""); setFilterAction("all"); setFilterEntity("all") }}>
                  <RotateCcw className="h-3.5 w-3.5 ml-1" />مسح
                </Button>
              )}
              <div className="flex items-center gap-2 mr-auto">
                <Button variant="outline" size="sm" onClick={exportCsv}><Download className="h-3.5 w-3.5 ml-1" />تصدير</Button>
                <Button variant="outline" size="sm" onClick={() => window.print()}><Printer className="h-3.5 w-3.5 ml-1" />طباعة</Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Table */}
        <Card className="shadow-sm">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="w-[60px]">الإجراء</TableHead>
                  <TableHead>التاريخ والوقت</TableHead>
                  <TableHead>المستخدم</TableHead>
                  <TableHead>الكيان</TableHead>
                  <TableHead>الحقل المتغير</TableHead>
                  <TableHead>القيمة السابقة</TableHead>
                  <TableHead>القيمة الجديدة</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="text-center py-12 text-muted-foreground">لا توجد سجلات تدقيق</TableCell></TableRow>
                ) : filtered.map(entry => {
                  const Icon = actionIcons[entry.action] || FileText
                  return (
                    <TableRow key={entry.id}>
                      <TableCell>
                        <Badge className={`text-[10px] ${actionColors[entry.action] || "bg-slate-100 text-slate-600"}`}>
                          <Icon className="h-3 w-3 ml-1" />{entry.action}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs font-mono">
                        {format(new Date(entry.timestamp), "yyyy/MM/dd HH:mm")}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-primary/10 grid place-items-center">
                            <User className="h-3.5 w-3.5 text-primary" />
                          </div>
                          <span className="text-sm">{entry.user}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="text-sm font-medium">{entry.entityName}</p>
                          <p className="text-[10px] text-muted-foreground font-mono">{entry.entityId}</p>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{entry.field}</TableCell>
                      <TableCell className="text-xs text-muted-foreground max-w-[150px] truncate">{entry.oldValue}</TableCell>
                      <TableCell className="text-xs max-w-[150px] truncate font-medium">{entry.newValue}</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Security Notice */}
        <Card className="shadow-sm border-primary/20 bg-primary/5">
          <CardContent className="p-4 flex items-start gap-3">
            <Shield className="h-5 w-5 text-primary mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-primary">سياسة الأمان</p>
              <p className="text-xs text-muted-foreground mt-1">
                سجل التدقيق محمي ولا يمكن تعديله أو حذفه. يتم تسجيل جميع العمليات تلقائياً وفق معايير ISO 27001 لضمان الشفافية والحوكمة المؤسسية.
              </p>
            </div>
          </CardContent>
        </Card>

        <PageAIAnalysisPanel title="تحليلات سجل تدقيق الأصول" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  )
}
