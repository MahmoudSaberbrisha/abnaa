import { useState } from "react"
import { WorkflowMapButton } from "@/components/WorkflowMapButton"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import { toast } from "@/components/ui/sonner"
import { useAcademyVisitors } from "@/hooks/useAcademyTickets"
import {
  Users, Search, Plus, Eye, Printer, CheckCircle2, Clock, ShieldCheck,
  UserCheck, FileText, Phone, CalendarDays, MapPin, AlertTriangle, BarChart3, Lightbulb, TrendingUp} from "lucide-react"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

const statusColor = (s: string) => {
  const map: Record<string, string> = {
    "منتهية": "bg-slate-100 text-slate-700", "داخل المنشأة": "bg-emerald-100 text-emerald-700",
    "بانتظار الاعتماد": "bg-amber-100 text-amber-700", "مرفوض": "bg-rose-100 text-rose-700",
  }
  return map[s] || "bg-muted text-muted-foreground"
}

const visitorWorkflow = [
  { n: 1, label: "إعداد", responsible: "المنشئ" },
  { n: 2, label: "مراجعة", responsible: "مالك المسار" },
  { n: 3, label: "اعتماد", responsible: "مشرف الوحدة" },
  { n: 4, label: "تنفيذ", responsible: "التنفيذ" },
  { n: 5, label: "إقفال", responsible: "الأرشفة" },
]

const printAC06 = (v: any) => {
  const html = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>AC-06 سجل زوار الأكاديمية</title>
  <style>body{font-family:'Segoe UI',Tahoma,sans-serif;padding:30px;direction:rtl;font-size:13px}
  h1{color:#c65102;text-align:center;font-size:18px}
  h2{color:#1a5632;font-size:14px;margin:15px 0 8px}
  table{width:100%;border-collapse:collapse;margin:8px 0}
  th,td{border:1px solid #999;padding:6px 10px;text-align:right}
  th{background:#e8f5e9;font-weight:bold;color:#1a5632}
  .header-table th{background:#1a5632;color:#fff}
  .stage{display:flex;align-items:center;gap:8px;margin:8px 0;padding:8px 12px}
  .stage-num{background:#1a5632;color:#fff;width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:bold}
  .stage-label{padding:4px 12px;border-radius:4px;font-weight:bold;font-size:12px;color:#fff}
  .green{background:#1a5632}.orange{background:#f97316}
  .stage-resp{color:#666;font-size:11px;margin-right:auto}
  .arrow{text-align:center;color:#1a5632;font-size:18px}
  @media print{body{padding:15px}}</style></head>
  <body>
  <h1>سجل زوار الأكاديمية :(AC-06) نموذج</h1>
  <h2>بيانات النموذج</h2>
  <table class="header-table"><tr><th>م</th><th>الحقل</th><th>القيمة</th></tr>
  <tr><td>1</td><td>الموقع</td><td>${v.academy}</td></tr>
  <tr><td>2</td><td>التاريخ</td><td>${v.date}</td></tr>
  <tr><td>3</td><td>البيان</td><td>زيارة: ${v.purpose}</td></tr>
  <tr><td>4</td><td>عدد الطلاب</td><td>-</td></tr>
  <tr><td>5</td><td>تفاصيل/ملاحظات</td><td>${v.notes || "لا توجد"}</td></tr></table>
  <h2>بيانات الزائر</h2>
  <table><tr><th>الاسم</th><td>${v.visitorName}</td><th>الجهة</th><td>${v.organization}</td></tr>
  <tr><th>رقم الهوية</th><td>${v.idNumber}</td><th>الجوال</th><td>${v.phone}</td></tr>
  <tr><th>الغرض</th><td>${v.purpose}</td><th>المضيف</th><td>${v.hostName} - ${v.hostTitle}</td></tr>
  <tr><th>وقت الدخول</th><td>${v.entryTime}</td><th>وقت الخروج</th><td>${v.exitTime || "لم يخرج بعد"}</td></tr></table>
  <h2>:الاعتمادات والتواقيع</h2>
  <table><tr><th>المرحلة</th><th>التوقيع</th><th>الاسم/الصفة</th><th>التاريخ</th></tr>
  <tr><td>إعداد</td><td>____________</td><td>____________</td><td>__/__/____</td></tr>
  <tr><td>مراجعة</td><td>____________</td><td>____________</td><td>__/__/____</td></tr>
  <tr><td>اعتماد</td><td>____________</td><td>____________</td><td>__/__/____</td></tr>
  <tr><td>استلام/إقفال</td><td>____________</td><td>____________</td><td>__/__/____</td></tr></table>
  <h2>خريطة التدفق</h2>
  ${visitorWorkflow.map((s, i) => `
    <div class="stage"><span class="stage-num">${s.n}</span><span class="stage-label ${s.n % 2 === 0 ? 'green' : 'orange'}">${s.label}</span><span class="stage-resp">${s.responsible}</span></div>
    ${i < visitorWorkflow.length - 1 ? '<div class="arrow">↓</div>' : ''}
  `).join("")}
  </body></html>`
  const w = window.open("", "_blank")
  if (w) { w.document.write(html); w.document.close(); w.print() }
}

export default function AcademyVisitors() {
  const { visitors: dbVisitors, create: createVisitor, update: updateVisitor } = useAcademyVisitors()
  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [selectedVisitor, setSelectedVisitor] = useState<any>(null)
  const [showNewVisitor, setShowNewVisitor] = useState(false)
  const [newForm, setNewForm] = useState({ visitorName: "", idNumber: "", phone: "", organization: "", purpose: "", academy: "", hostName: "", hostTitle: "", vehiclePlate: "", notes: "" })

  const visitors = dbVisitors.map(v => ({
    id: v.id, date: v.date, visitorName: v.visitor_name, idNumber: v.id_number || "",
    phone: v.phone || "", organization: v.organization || "", purpose: v.purpose || "",
    academy: v.academy || "", hostName: v.host_name || "", hostTitle: v.host_title || "",
    entryTime: v.entry_time || "", exitTime: v.exit_time || "", vehiclePlate: v.vehicle_plate || "",
    status: v.status || "داخل المنشأة", badgeNumber: v.badge_number || "",
    approvalStage: v.approval_stage || "تنفيذ", approvedBy: v.approved_by || "", notes: v.notes || "",
  }))

  const handleCheckout = (v: any) => {
    if (v.status === "منتهية") { toast.info("الزيارة منتهية مسبقاً"); return }
    updateVisitor.mutate({ id: v.id, status: "منتهية", exit_time: new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) } as any)
  }

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل شامل", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً لبيانات الأكاديميات" },
    { id: "performance", label: "تحليل الأداء", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل مؤشرات أداء العمليات" },
    { id: "recommendations", label: "توصيات ذكية", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات لتحسين العمليات" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات زوار الأكاديميات`



  return (
    <Layout title="سجل زوار الأكاديمية (AC-06)" subtitle="تسجيل ومتابعة الزوار والمراجعين">
      <div className="space-y-5" dir="rtl">
        <WorkflowMapButton title="خريطة تدفق الزوار (AC-06)" stages={visitorWorkflow.map(s => ({ ...s, key: String(s.n) }))} />

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: "زوار اليوم", value: "2", icon: Users, color: "text-blue-600" },
            { label: "داخل المنشأة", value: "1", icon: UserCheck, color: "text-emerald-600" },
            { label: "بانتظار الاعتماد", value: "0", icon: Clock, color: "text-amber-600" },
            { label: "زيارات الأسبوع", value: "8", icon: CalendarDays, color: "text-blue-600" },
          ].map(k => (
            <Card key={k.label} className="shadow-sm"><CardContent className="py-3 px-4 flex flex-col items-center text-center gap-1">
              <k.icon className={`h-5 w-5 ${k.color}`} />
              <span className="text-xl font-extrabold">{k.value}</span>
              <span className="text-[10px] text-muted-foreground font-medium">{k.label}</span>
            </CardContent></Card>
          ))}
        </div>

        {/* Table */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle className="text-base flex items-center gap-2"><Users className="h-5 w-5 text-primary" /> سجل الزوار</CardTitle>
              <div className="flex gap-2">
                <div className="relative"><Search className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="pr-9 w-52" placeholder="بحث..." value={search} onChange={e => setSearch(e.target.value)} /></div>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-36"><SelectValue placeholder="الحالة" /></SelectTrigger>
                  <SelectContent><SelectItem value="all">الكل</SelectItem><SelectItem value="داخل المنشأة">داخل المنشأة</SelectItem><SelectItem value="منتهية">منتهية</SelectItem></SelectContent>
                </Select>
                <Button size="sm" onClick={() => setShowNewVisitor(true)} className="gap-1"><Plus className="h-3.5 w-3.5" /> زائر جديد</Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader><TableRow>
                <TableHead>الرقم</TableHead><TableHead>التاريخ</TableHead><TableHead>الزائر</TableHead><TableHead>الجهة</TableHead>
                <TableHead>الغرض</TableHead><TableHead>الأكاديمية</TableHead><TableHead>الدخول</TableHead><TableHead>الخروج</TableHead>
                <TableHead>الحالة</TableHead><TableHead>إجراءات</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {visitors.filter(v => (filterStatus === "all" || v.status === filterStatus) && (!search || v.visitorName.includes(search) || v.organization.includes(search))).map(v => (
                  <TableRow key={v.id}>
                    <TableCell className="font-mono text-xs">{v.id}</TableCell>
                    <TableCell className="font-mono text-xs">{v.date}</TableCell>
                    <TableCell className="font-medium">{v.visitorName}</TableCell>
                    <TableCell>{v.organization}</TableCell>
                    <TableCell>{v.purpose}</TableCell>
                    <TableCell>{v.academy}</TableCell>
                    <TableCell className="font-mono">{v.entryTime}</TableCell>
                    <TableCell className="font-mono">{v.exitTime || "-"}</TableCell>
                    <TableCell><Badge className={statusColor(v.status)}>{v.status}</Badge></TableCell>
                    <TableCell className="flex gap-1">
                      <Button size="sm" variant="ghost" onClick={() => setSelectedVisitor(v)}><Eye className="h-4 w-4" /></Button>
                      <Button size="sm" variant="ghost" onClick={() => handleCheckout(v)} title="تسجيل خروج"><CheckCircle2 className="h-4 w-4 text-emerald-500" /></Button>
                      <Button size="sm" variant="ghost" onClick={() => printAC06(v)} title="طباعة AC-06"><Printer className="h-4 w-4" /></Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Detail Sheet */}
        <Sheet open={!!selectedVisitor} onOpenChange={() => setSelectedVisitor(null)}>
          <SheetContent side="left" className="w-[450px] sm:w-[520px]">
            <SheetHeader><SheetTitle className="text-right pt-4">تفاصيل الزائر {selectedVisitor?.id}</SheetTitle></SheetHeader>
            {selectedVisitor && (
              <ScrollArea className="h-[calc(100vh-120px)] mt-4" dir="ltr">
                <div className="space-y-3 px-1" dir="rtl">
                  {[
                    ["الاسم", selectedVisitor.visitorName], ["رقم الهوية", selectedVisitor.idNumber],
                    ["الجوال", selectedVisitor.phone], ["الجهة", selectedVisitor.organization],
                    ["الغرض", selectedVisitor.purpose], ["الأكاديمية", selectedVisitor.academy],
                    ["المضيف", `${selectedVisitor.hostName} - ${selectedVisitor.hostTitle}`],
                    ["وقت الدخول", selectedVisitor.entryTime], ["وقت الخروج", selectedVisitor.exitTime || "لم يخرج"],
                    ["لوحة المركبة", selectedVisitor.vehiclePlate], ["رقم البطاقة", selectedVisitor.badgeNumber],
                    ["مرحلة الاعتماد", selectedVisitor.approvalStage], ["الحالة", selectedVisitor.status],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between border-b pb-2"><span className="text-sm text-muted-foreground">{k}</span><span className="text-sm font-medium">{v}</span></div>
                  ))}
                  {selectedVisitor.notes && <div className="p-3 bg-amber-50 rounded-lg text-sm"><AlertTriangle className="h-4 w-4 text-amber-500 inline me-1" />{selectedVisitor.notes}</div>}
                  {/* Workflow Progress */}
                  <div className="space-y-2 pt-3">
                    <p className="text-xs font-bold text-muted-foreground">مراحل الاعتماد</p>
                    {visitorWorkflow.map(s => {
                      const stageIdx = visitorWorkflow.findIndex(w => w.label === selectedVisitor.approvalStage)
                      const currentIdx = s.n - 1
                      const isComplete = currentIdx <= stageIdx
                      return (
                        <div key={s.n} className="flex items-center gap-2">
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${isComplete ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{s.n}</div>
                          <span className={`text-xs ${isComplete ? "font-bold" : "text-muted-foreground"}`}>{s.label}</span>
                          <span className="text-[10px] text-muted-foreground me-auto">{s.responsible}</span>
                          {isComplete && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />}
                        </div>
                      )
                    })}
                  </div>
                  <div className="flex gap-2 pt-3">
                    <Button size="sm" className="flex-1 gap-1" onClick={() => handleCheckout(selectedVisitor)}><CheckCircle2 className="h-4 w-4" /> تسجيل خروج</Button>
                    <Button size="sm" variant="outline" className="flex-1 gap-1" onClick={() => printAC06(selectedVisitor)}><Printer className="h-4 w-4" /> طباعة AC-06</Button>
                  </div>
                </div>
              </ScrollArea>
            )}
          </SheetContent>
        </Sheet>

        {/* New Visitor Dialog */}
        <Dialog open={showNewVisitor} onOpenChange={setShowNewVisitor}>
          <DialogContent className="max-w-lg" dir="rtl">
            <DialogHeader><DialogTitle>تسجيل زائر جديد</DialogTitle></DialogHeader>
            <ScrollArea className="max-h-[60vh]" dir="ltr">
              <div className="space-y-3 p-1" dir="rtl">
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>اسم الزائر</Label><Input placeholder="الاسم الكامل" /></div>
                  <div><Label>رقم الهوية</Label><Input placeholder="1098765432" /></div>
                  <div><Label>الجوال</Label><Input placeholder="0551234567" /></div>
                  <div><Label>الجهة</Label><Input placeholder="اسم الجهة" /></div>
                  <div><Label>الأكاديمية</Label><Select><SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger><SelectContent><SelectItem value="أكاديمية الأمل">أكاديمية الأمل</SelectItem><SelectItem value="أكاديمية النور">أكاديمية النور</SelectItem></SelectContent></Select></div>
                  <div><Label>غرض الزيارة</Label><Input placeholder="زيارة تفقدية" /></div>
                  <div><Label>المضيف</Label><Input placeholder="اسم المضيف" /></div>
                  <div><Label>لوحة المركبة</Label><Input placeholder="أ ب ج 1234" /></div>
                </div>
                <div><Label>ملاحظات</Label><Textarea placeholder="ملاحظات..." /></div>
              </div>
            </ScrollArea>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowNewVisitor(false)}>إلغاء</Button>
              <Button onClick={() => {
                if (!newForm.visitorName) { toast.error("يرجى إدخال اسم الزائر"); return }
                createVisitor.mutate({
                  visitor_name: newForm.visitorName, id_number: newForm.idNumber, phone: newForm.phone,
                  organization: newForm.organization, purpose: newForm.purpose, academy: newForm.academy,
                  host_name: newForm.hostName, host_title: newForm.hostTitle, vehicle_plate: newForm.vehiclePlate,
                  notes: newForm.notes, status: "داخل المنشأة", entry_time: new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
                  badge_number: `V-${String(visitors.length + 1).padStart(3, "0")}`,
                } as any)
                setShowNewVisitor(false); setNewForm({ visitorName: "", idNumber: "", phone: "", organization: "", purpose: "", academy: "", hostName: "", hostTitle: "", vehiclePlate: "", notes: "" })
              }}>حفظ</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      
        <PageAIAnalysisPanel title="تحليلات زوار الأكاديميات" actions={aiActions} buildContext={buildContext} />
</div>
      </Layout>
  )
}
