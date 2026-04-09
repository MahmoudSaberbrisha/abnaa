import { useState, useMemo } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { 
  Search, Filter, FileText, Clock, User, Shield, 
  Eye, Download, ArrowRight, CheckCircle2, XCircle, 
  Edit, Trash2, Plus, RotateCcw, AlertTriangle, BarChart3, TrendingUp} from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { toast } from "@/components/ui/sonner"
import { PrintShareButtons, buildInfoGridHTML, buildTableHTML } from "@/components/PrintFormView"
import { useFacilityAuditTrail } from "@/hooks/useFacilitiesData"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

// ============ Types ============
export type AuditAction = "إنشاء" | "تعديل" | "حذف" | "اعتماد" | "رفض" | "إقفال" | "إعادة فتح" | "تصعيد" | "إسناد" | "تعليق"
export type AuditModule = "بلاغات" | "أوامر عمل" | "صيانة وقائية" | "مقاولين" | "أصول" | "مخزون" | "عُهد" | "مشتريات" | "مستخدمين"

export interface AuditEntry {
  id: string
  timestamp: string
  module: AuditModule
  action: AuditAction
  entityId: string
  entityName: string
  performedBy: string
  performedByRole: string
  approvedBy?: string
  ipAddress: string
  oldValue?: Record<string, string>
  newValue?: Record<string, string>
  notes?: string
  sessionId: string
}

// Mock data kept as fallback seed — will be replaced by DB data
const mockAuditLog: AuditEntry[] = []

// ============ Helpers ============
const getActionIcon = (action: AuditAction) => {
  const map: Record<AuditAction, typeof Plus> = {
    "إنشاء": Plus, "تعديل": Edit, "حذف": Trash2, "اعتماد": CheckCircle2,
    "رفض": XCircle, "إقفال": Shield, "إعادة فتح": RotateCcw,
    "تصعيد": AlertTriangle, "إسناد": ArrowRight, "تعليق": Clock,
  }
  return map[action] || FileText
}

const getActionColor = (action: AuditAction) => {
  const map: Record<AuditAction, string> = {
    "إنشاء": "bg-info text-info-foreground",
    "تعديل": "bg-warning text-warning-foreground",
    "حذف": "bg-destructive text-destructive-foreground",
    "اعتماد": "bg-success text-success-foreground",
    "رفض": "bg-destructive text-destructive-foreground",
    "إقفال": "bg-muted text-muted-foreground",
    "إعادة فتح": "bg-info text-info-foreground",
    "تصعيد": "bg-warning text-warning-foreground",
    "إسناد": "bg-primary text-primary-foreground",
    "تعليق": "bg-muted text-muted-foreground",
  }
  return map[action] || "bg-muted text-muted-foreground"
}

const formatAuditDate = (d: string) =>
  new Date(d).toLocaleDateString("ar-SA", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })

// ============ Component ============
export default function AuditTrail() {
  const { data: dbEntries = [] } = useFacilityAuditTrail()
  const [search, setSearch] = useState("")
  const [filterModule, setFilterModule] = useState("all")
  const [filterAction, setFilterAction] = useState("all")
  const [filterUser, setFilterUser] = useState("all")
  const [selectedEntry, setSelectedEntry] = useState<AuditEntry | null>(null)

  const auditLog: AuditEntry[] = useMemo(() => dbEntries.map((r: any) => ({
    id: r.id,
    timestamp: r.timestamp || r.created_at,
    module: r.module as AuditModule,
    action: r.action as AuditAction,
    entityId: r.entity_id || "",
    entityName: r.entity_name || "",
    performedBy: r.performed_by || "",
    performedByRole: r.performed_by_role || "",
    approvedBy: r.approved_by,
    ipAddress: r.ip_address || "",
    oldValue: r.old_value as Record<string, string> | undefined,
    newValue: r.new_value as Record<string, string> | undefined,
    notes: r.notes,
    sessionId: r.session_id || "",
  })), [dbEntries])

  const allModules: AuditModule[] = ["بلاغات", "أوامر عمل", "صيانة وقائية", "مقاولين", "أصول", "مخزون", "عُهد", "مشتريات", "مستخدمين"]
  const allActions: AuditAction[] = ["إنشاء", "تعديل", "حذف", "اعتماد", "رفض", "إقفال", "إعادة فتح", "تصعيد", "إسناد", "تعليق"]
  const allUsers = [...new Set(auditLog.map(e => e.performedBy))]

  const filtered = useMemo(() => auditLog.filter(e => {
    const matchSearch = search === "" || e.entityName.includes(search) || e.entityId.includes(search) || e.id.includes(search) || e.performedBy.includes(search)
    const matchModule = filterModule === "all" || e.module === filterModule
    const matchAction = filterAction === "all" || e.action === filterAction
    const matchUser = filterUser === "all" || e.performedBy === filterUser
    return matchSearch && matchModule && matchAction && matchUser
  }), [auditLog, search, filterModule, filterAction, filterUser])

  const todayStr = new Date().toISOString().slice(0, 10)
  const stats = useMemo(() => ({
    total: auditLog.length,
    today: auditLog.filter(e => e.timestamp.startsWith(todayStr)).length,
    approvals: auditLog.filter(e => e.action === "اعتماد").length,
    modifications: auditLog.filter(e => e.action === "تعديل").length,
  }), [auditLog, todayStr])

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "نظرة عامة", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً لبيانات المرافق مع توصيات" },
    { id: "efficiency", label: "تحليل الكفاءة", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل كفاءة العمليات وحدد فرص التحسين" },
    { id: "risks", label: "تقييم المخاطر", icon: AlertTriangle, color: "text-red-500", bgColor: "bg-red-500/10", prompt: "حدد المخاطر المحتملة وقدم خطط التخفيف" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات سجل التدقيق`



  return (
    <Layout title="سجل التدقيق (Audit Trail)" subtitle="توثيق جميع العمليات والتعديلات والاعتمادات">
      <div className="space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="إجمالي السجلات" value={stats.total} icon={FileText} variant="blue" />
          <StatCard title="سجلات اليوم" value={stats.today} icon={Clock} variant="peach" />
          <StatCard title="اعتمادات" value={stats.approvals} icon={CheckCircle2} variant="green" />
          <StatCard title="تعديلات" value={stats.modifications} icon={Edit} variant="yellow" />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="بحث بالاسم أو الرقم أو المستخدم..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
          </div>
          <Select value={filterModule} onValueChange={setFilterModule}>
            <SelectTrigger className="w-[140px]"><SelectValue placeholder="الوحدة" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">جميع الوحدات</SelectItem>
              {allModules.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filterAction} onValueChange={setFilterAction}>
            <SelectTrigger className="w-[130px]"><SelectValue placeholder="الإجراء" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">جميع الإجراءات</SelectItem>
              {allActions.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filterUser} onValueChange={setFilterUser}>
            <SelectTrigger className="w-[160px]"><SelectValue placeholder="المستخدم" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">جميع المستخدمين</SelectItem>
              {allUsers.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={() => toast.info("تصدير السجل قيد التطوير")}>
            <Download className="h-4 w-4 ml-1" /> تصدير
          </Button>
        </div>

        {/* Audit Table */}
        <Card className="shadow-elegant">
          <CardContent className="pt-6">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right w-[100px]">الرقم</TableHead>
                  <TableHead className="text-right">التاريخ والوقت</TableHead>
                  <TableHead className="text-right">الوحدة</TableHead>
                  <TableHead className="text-right">الإجراء</TableHead>
                  <TableHead className="text-right">العنصر</TableHead>
                  <TableHead className="text-right">المنفذ</TableHead>
                  <TableHead className="text-right">المعتمِد</TableHead>
                  <TableHead className="text-right w-10"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map(entry => {
                  const ActionIcon = getActionIcon(entry.action)
                  return (
                    <TableRow key={entry.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setSelectedEntry(entry)}>
                      <TableCell className="font-mono text-xs text-primary">{entry.id}</TableCell>
                      <TableCell className="text-xs">{formatAuditDate(entry.timestamp)}</TableCell>
                      <TableCell><Badge variant="outline" className="text-xs">{entry.module}</Badge></TableCell>
                      <TableCell>
                        <Badge className={`text-xs gap-1 ${getActionColor(entry.action)}`}>
                          <ActionIcon className="h-3 w-3" />
                          {entry.action}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm font-medium">{entry.entityName}</div>
                        <div className="text-xs text-muted-foreground font-mono">{entry.entityId}</div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">{entry.performedBy}</div>
                        <div className="text-xs text-muted-foreground">{entry.performedByRole}</div>
                      </TableCell>
                      <TableCell className="text-sm">
                        {entry.approvedBy ? (
                          <div className="flex items-center gap-1 text-success">
                            <CheckCircle2 className="h-3 w-3" />
                            <span className="text-xs">{entry.approvedBy}</span>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Button size="icon" variant="ghost" onClick={e => { e.stopPropagation(); setSelectedEntry(entry) }}>
                          <Eye className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })}
                {filtered.length === 0 && (
                  <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">لا توجد سجلات مطابقة</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Detail Dialog */}
        <Dialog open={!!selectedEntry} onOpenChange={() => setSelectedEntry(null)}>
          <DialogContent className="max-w-2xl">
            {selectedEntry && (() => {
              const ActionIcon = getActionIcon(selectedEntry.action)
              return (
                <>
                  <DialogHeader>
                    <DialogTitle className="grid grid-cols-[1fr_auto] items-center gap-2">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-primary">{selectedEntry.id}</span>
                        <Badge className={getActionColor(selectedEntry.action)}>
                          <ActionIcon className="h-3 w-3 ml-1" />
                          {selectedEntry.action}
                        </Badge>
                        <Badge variant="outline">{selectedEntry.module}</Badge>
                      </div>
                      <PrintShareButtons
                        title={`سجل عملية — ${selectedEntry.id}`}
                        formCode={selectedEntry.id}
                        getPrintContent={() => buildInfoGridHTML([
                          { label: "رقم السجل", value: selectedEntry.id },
                          { label: "الإجراء", value: selectedEntry.action },
                          { label: "الوحدة", value: selectedEntry.module },
                          { label: "العنصر", value: selectedEntry.entityName },
                          { label: "رقم العنصر", value: selectedEntry.entityId },
                          { label: "المنفذ", value: selectedEntry.performedBy },
                          { label: "الصفة", value: selectedEntry.performedByRole },
                          { label: "التاريخ", value: selectedEntry.timestamp },
                          { label: "IP", value: selectedEntry.ipAddress },
                        ]) + (selectedEntry.notes ? `<div class="section"><h3 class="section-title">ملاحظات</h3><p style="font-size:12px">${selectedEntry.notes}</p></div>` : "") +
                        (selectedEntry.oldValue ? buildTableHTML(["الحقل", "القيمة السابقة", "القيمة الجديدة"],
                          Object.keys(selectedEntry.oldValue).map(k => [k, selectedEntry.oldValue![k], selectedEntry.newValue?.[k] || "—"])
                        ) : "")}
                      />
                    </DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <h3 className="font-bold text-lg">{selectedEntry.entityName}</h3>
                      <p className="text-sm text-muted-foreground font-mono">{selectedEntry.entityId}</p>
                    </div>

                    <Separator />

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-muted-foreground text-xs">التاريخ والوقت</p>
                          <p className="font-medium">{formatAuditDate(selectedEntry.timestamp)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-muted-foreground text-xs">المنفذ</p>
                          <p className="font-medium">{selectedEntry.performedBy}</p>
                          <p className="text-xs text-muted-foreground">{selectedEntry.performedByRole}</p>
                        </div>
                      </div>
                      {selectedEntry.approvedBy && (
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 text-success" />
                          <div>
                            <p className="text-muted-foreground text-xs">المعتمِد</p>
                            <p className="font-medium text-success">{selectedEntry.approvedBy}</p>
                          </div>
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <Shield className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-muted-foreground text-xs">عنوان IP</p>
                          <p className="font-mono text-xs">{selectedEntry.ipAddress}</p>
                        </div>
                      </div>
                    </div>

                    {/* Changes - Before/After */}
                    {(selectedEntry.oldValue || selectedEntry.newValue) && (
                      <>
                        <Separator />
                        <div>
                          <p className="font-medium text-sm mb-3 flex items-center gap-1"><Edit className="h-4 w-4 text-warning" /> تفاصيل التغييرات</p>
                          <div className="rounded-lg border overflow-hidden">
                            <div className="grid grid-cols-3 bg-muted/50 px-3 py-2 text-xs font-bold">
                              <div className="text-right">الحقل</div>
                              <div className="text-center">القيمة السابقة</div>
                              <div className="text-center">القيمة الجديدة</div>
                            </div>
                            {(() => {
                              const allKeys = new Set([
                                ...Object.keys(selectedEntry.oldValue || {}),
                                ...Object.keys(selectedEntry.newValue || {}),
                              ])
                              return [...allKeys].map(key => (
                                <div key={key} className="grid grid-cols-3 px-3 py-2 text-sm border-t">
                                  <div className="text-right font-medium">{key}</div>
                                  <div className="text-center">
                                    {selectedEntry.oldValue?.[key] ? (
                                      <span className="px-2 py-0.5 rounded bg-destructive/10 text-destructive text-xs">{selectedEntry.oldValue[key]}</span>
                                    ) : <span className="text-muted-foreground text-xs">—</span>}
                                  </div>
                                  <div className="text-center">
                                    {selectedEntry.newValue?.[key] ? (
                                      <span className="px-2 py-0.5 rounded bg-success/10 text-success text-xs">{selectedEntry.newValue[key]}</span>
                                    ) : <span className="text-muted-foreground text-xs">—</span>}
                                  </div>
                                </div>
                              ))
                            })()}
                          </div>
                        </div>
                      </>
                    )}

                    {/* Notes */}
                    {selectedEntry.notes && (
                      <div className="p-3 bg-muted/50 rounded-lg">
                        <p className="text-xs text-muted-foreground mb-1">ملاحظات</p>
                        <p className="text-sm">{selectedEntry.notes}</p>
                      </div>
                    )}

                    <div className="text-xs text-muted-foreground">
                      Session ID: <span className="font-mono">{selectedEntry.sessionId}</span>
                    </div>
                  </div>
                </>
              )
            })()}
          </DialogContent>
        </Dialog>

        <PageAIAnalysisPanel title="تحليلات سجل التدقيق" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  )
}
