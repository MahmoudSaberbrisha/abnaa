import { useState, useMemo } from "react"
import { WorkflowMapButton } from "@/components/WorkflowMapButton"
import { Layout } from "@/components/Layout"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
import { supabase } from "@/integrations/supabase/client"
import { useAcademyTransportTickets, useAcademyMealTickets } from "@/hooks/useAcademyTickets"
import {
  AlertTriangle, Search, Plus, Eye, Printer, CheckCircle2, XCircle, Clock,
  ShieldCheck, Sparkles, Loader2, AlertCircle, Users, Phone, FileText
} from "lucide-react"

const statusColor = (s: string) => {
  const map: Record<string, string> = {
    "معتمد": "bg-emerald-100 text-emerald-700", "مغلق": "bg-slate-200 text-slate-700",
    "قيد المعالجة": "bg-blue-100 text-blue-700", "بانتظار الاعتماد": "bg-amber-100 text-amber-700",
    "مفتوح": "bg-rose-100 text-rose-700", "طارئ": "bg-rose-100 text-rose-700",
    "عادي": "bg-sky-100 text-sky-700", "مرفوض": "bg-rose-100 text-rose-700",
    "تم الحل": "bg-emerald-100 text-emerald-700",
  }
  return map[s] || "bg-muted text-muted-foreground"
}

const ticketWorkflow = [
  { key: "report", label: "بلاغ جديد", responsible: "المُبلّغ" },
  { key: "classify", label: "تصنيف وتوجيه", responsible: "مسؤول التشغيل" },
  { key: "process", label: "معالجة", responsible: "الجهة المختصة" },
  { key: "escalate", label: "تصعيد (عند الحاجة)", responsible: "المشرف" },
  { key: "resolve", label: "حل وتوثيق", responsible: "المنفذ" },
  { key: "close", label: "إقفال ومراجعة", responsible: "مسؤول التشغيل" },
]

export default function AcademyTickets() {
  const { tickets: dbTransportTickets, update: updateTransportTicket, create: createTransportTicket } = useAcademyTransportTickets()
  const { tickets: dbMealTickets } = useAcademyMealTickets()
  const [tab, setTab] = useState("tickets")
  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [selectedTicket, setSelectedTicket] = useState<any>(null)
  const [selectedEx, setSelectedEx] = useState<any>(null)
  const [showNewTicket, setShowNewTicket] = useState(false)
  const [showNewException, setShowNewException] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [showAiSheet, setShowAiSheet] = useState(false)
  const [newTicketForm, setNewTicketForm] = useState({ type: "نقل", title: "", academy: "", priority: "عادي", description: "" })

  // Merge both ticket types for the combined view
  const allTickets = useMemo(() => {
    const transport = dbTransportTickets.map(t => ({
      id: t.ticket_number, type: "نقل", title: t.title, academy: t.academy || "",
      priority: t.priority || "عادي", status: t.status || "مفتوح",
      reportedBy: t.reporter || "", date: t.created_at?.split("T")[0] || "",
      slaHours: t.sla_hours || 8, elapsedHours: 0,
      assignedTo: t.assignee || "", resolution: t.corrective_action || "", dbId: t.id, source: "transport" as const,
    }))
    const meals = dbMealTickets.map(t => ({
      id: t.ticket_number, type: "وجبات", title: t.title, academy: t.academy || "",
      priority: t.priority || "عادي", status: t.status || "مفتوح",
      reportedBy: t.reporter || "", date: t.created_at?.split("T")[0] || "",
      slaHours: t.sla_hours || 8, elapsedHours: 0,
      assignedTo: t.assignee || "", resolution: t.corrective_action || "", dbId: t.id, source: "meal" as const,
    }))
    return [...transport, ...meals]
  }, [dbTransportTickets, dbMealTickets])

  // Mock exceptions (no separate table)
  const mockExceptions = [
    { id: "EX-001", type: "تسليم طالب", studentName: "عبدالله محمد", academy: "أكاديمية البنين", reason: "طلب ولي الأمر تسليم مبكر", approver: "ولي أمر", status: "معتمد", date: "2026-03-15", approvedBy: "محمد أحمد (والد)", phone: "0551234567" },
    { id: "EX-002", type: "تغيير مسار", studentName: "سارة خالد", academy: "أكاديمية البنات", reason: "تغيير عنوان السكن مؤقتاً", approver: "إدارة أكاديمية", status: "بانتظار الاعتماد", date: "2026-03-15", approvedBy: "-", phone: "0559876543" },
  ]

  const handleAIAnalysis = async (type: string) => {
    setAiLoading(true); setShowAiSheet(true)
    try {
      const { data, error } = await supabase.functions.invoke("academy-logistics-ai", {
        body: { type, context: { tickets: allTickets, exceptions: mockExceptions } }
      })
      if (error) {
        if (error.message?.includes("429")) toast.error("تم تجاوز حد الطلبات، حاول لاحقاً")
        else if (error.message?.includes("402")) toast.error("يرجى إضافة رصيد لاستخدام الذكاء الاصطناعي")
        else toast.error("حدث خطأ أثناء التحليل")
        setAiResult("فشل التحليل"); return
      }
      setAiResult(data?.analysis || "لا توجد نتائج")
    } catch { toast.error("فشل الاتصال"); setAiResult("فشل") }
    finally { setAiLoading(false) }
  }

  const handleCloseTicket = (t: any) => {
    if (t.status === "مفتوح") { toast.error("لا يمكن إغلاق بلاغ لم تتم معالجته بعد"); return }
    if (t.source === "transport") {
      updateTransportTicket.mutate({ id: t.dbId, status: "مغلق" })
    }
    toast.success(`تم إغلاق البلاغ ${t.id}`)
  }

  const handleApproveException = (ex: any) => {
    if (ex.status === "معتمد") { toast.info("الاستثناء معتمد مسبقاً"); return }
    toast.success(`تم اعتماد الاستثناء ${ex.id}`)
  }

  const handleRejectException = (ex: any) => {
    if (ex.status === "مرفوض") { toast.info("الاستثناء مرفوض مسبقاً"); return }
    toast.success(`تم رفض الاستثناء ${ex.id}`)
  }

  const handleNotify = (type: string, id: string) => {
    toast.success(`تم إرسال إشعار ${type} للبلاغ ${id}`)
  }

  const handlePrint = (title: string, content: string) => {
    const html = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>${title}</title>
    <style>body{font-family:'Segoe UI',Tahoma,sans-serif;padding:40px;direction:rtl}
    h1{color:#1a5632;border-bottom:3px solid #d4af37;padding-bottom:10px}
    table{width:100%;border-collapse:collapse;margin-top:20px}
    th,td{border:1px solid #ddd;padding:10px;text-align:right}
    th{background:#f0f9f0;font-weight:bold}
    .header{display:flex;justify-content:space-between;align-items:center}
    .logo{font-size:24px;font-weight:bold;color:#1a5632}
    .date{color:#666;font-size:13px}
    @media print{body{padding:20px}}</style></head>
    <body><div class="header"><span class="logo">جمعية أبناء الخيرية</span><span class="date">${new Date().toLocaleDateString("ar-SA")}</span></div>
    <h1>${title}</h1>${content}</body></html>`
    const w = window.open("", "_blank")
    if (w) { w.document.write(html); w.document.close(); w.print() }
  }

  return (
    <Layout title="البلاغات والاستثناءات" subtitle="إدارة البلاغات التشغيلية والاستثناءات ومتابعة SLA">
      <div className="space-y-5" dir="rtl">
        <WorkflowMapButton title="خريطة تدفق البلاغات والاستثناءات" stages={ticketWorkflow} />

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: "بلاغات مفتوحة", value: allTickets.filter(t => t.status === "مفتوح").length.toString(), icon: AlertTriangle, color: "text-rose-600" },
            { label: "قيد المعالجة", value: allTickets.filter(t => t.status === "قيد المعالجة").length.toString(), icon: Clock, color: "text-blue-600" },
            { label: "استثناءات معلّقة", value: mockExceptions.filter(e => e.status === "بانتظار الاعتماد").length.toString(), icon: ShieldCheck, color: "text-amber-600" },
            { label: "نسبة الالتزام بـ SLA", value: allTickets.length > 0 ? `${Math.round((allTickets.filter(t => t.status !== "مفتوح").length / allTickets.length) * 100)}%` : "100%", icon: CheckCircle2, color: "text-emerald-600" },
          ].map(k => (
            <Card key={k.label} className="shadow-sm"><CardContent className="py-3 px-4 flex flex-col items-center text-center gap-1">
              <k.icon className={`h-5 w-5 ${k.color}`} />
              <span className="text-xl font-extrabold">{k.value}</span>
              <span className="text-[10px] text-muted-foreground font-medium">{k.label}</span>
            </CardContent></Card>
          ))}
        </div>

        <Tabs value={tab} onValueChange={setTab} dir="rtl">
          <TabsList className="grid grid-cols-3 w-full">
            <TabsTrigger value="tickets" className="gap-1 text-xs"><AlertTriangle className="h-3.5 w-3.5" /> البلاغات</TabsTrigger>
            <TabsTrigger value="exceptions" className="gap-1 text-xs"><ShieldCheck className="h-3.5 w-3.5" /> الاستثناءات</TabsTrigger>
            <TabsTrigger value="sla" className="gap-1 text-xs"><Clock className="h-3.5 w-3.5" /> SLA والتصعيد</TabsTrigger>
          </TabsList>

          {/* ══════════ Tickets ══════════ */}
          <TabsContent value="tickets">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <CardTitle className="text-base flex items-center gap-2"><AlertTriangle className="h-5 w-5 text-primary" /> البلاغات التشغيلية</CardTitle>
                  <div className="flex gap-2">
                    <div className="relative"><Search className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="pr-9 w-52" placeholder="بحث..." value={search} onChange={e => setSearch(e.target.value)} /></div>
                    <Select value={filterStatus} onValueChange={setFilterStatus}>
                      <SelectTrigger className="w-32"><SelectValue placeholder="الحالة" /></SelectTrigger>
                      <SelectContent><SelectItem value="all">الكل</SelectItem><SelectItem value="مفتوح">مفتوح</SelectItem><SelectItem value="قيد المعالجة">قيد المعالجة</SelectItem><SelectItem value="مغلق">مغلق</SelectItem></SelectContent>
                    </Select>
                    <Button size="sm" onClick={() => setShowNewTicket(true)} className="gap-1"><Plus className="h-3.5 w-3.5" /> بلاغ جديد</Button>
                    <Button size="sm" variant="outline" onClick={() => handleAIAnalysis("ticket_analysis")} className="gap-1"><Sparkles className="h-3.5 w-3.5" /> تحليل ذكي</Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader><TableRow>
                    <TableHead>الرقم</TableHead><TableHead>النوع</TableHead><TableHead>العنوان</TableHead><TableHead>الأكاديمية</TableHead>
                    <TableHead>الأولوية</TableHead><TableHead>SLA</TableHead><TableHead>الحالة</TableHead><TableHead>إجراءات</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {allTickets.filter(t => (filterStatus === "all" || t.status === filterStatus) && (!search || t.title.includes(search) || t.academy.includes(search))).map(t => (
                      <TableRow key={t.id}>
                        <TableCell className="font-mono text-xs">{t.id}</TableCell>
                        <TableCell><Badge variant="outline">{t.type}</Badge></TableCell>
                        <TableCell className="font-medium">{t.title}</TableCell>
                        <TableCell>{t.academy}</TableCell>
                        <TableCell><Badge className={statusColor(t.priority)}>
                          {t.priority === "طارئ" ? <AlertTriangle className="h-3 w-3 inline me-1" /> : <Clock className="h-3 w-3 inline me-1" />}{t.priority}
                        </Badge></TableCell>
                        <TableCell>
                          <div className="flex flex-col text-xs">
                            <span>{t.elapsedHours}/{t.slaHours} ساعة</span>
                            <div className="w-16 h-1.5 bg-muted rounded-full mt-1">
                              <div className="h-full rounded-full transition-all" style={{ width: `${Math.min((t.elapsedHours / t.slaHours) * 100, 100)}%`, backgroundColor: t.elapsedHours / t.slaHours > 0.8 ? "#ef4444" : "#10b981" }} />
                            </div>
                          </div>
                        </TableCell>
                        <TableCell><Badge className={statusColor(t.status)}>{t.status}</Badge></TableCell>
                        <TableCell className="flex gap-1">
                          <Button size="sm" variant="ghost" onClick={() => setSelectedTicket(t)}><Eye className="h-4 w-4" /></Button>
                          <Button size="sm" variant="ghost" onClick={() => handleNotify("تصعيد", t.id)} title="تصعيد"><AlertCircle className="h-4 w-4 text-amber-500" /></Button>
                          <Button size="sm" variant="ghost" onClick={() => handleCloseTicket(t)} title="إغلاق"><CheckCircle2 className="h-4 w-4 text-emerald-500" /></Button>
                          <Button size="sm" variant="ghost" onClick={() => handlePrint("تقرير بلاغ", `<table><tr><th>الرقم</th><td>${t.id}</td></tr><tr><th>العنوان</th><td>${t.title}</td></tr><tr><th>الحالة</th><td>${t.status}</td></tr></table>`)}><Printer className="h-4 w-4" /></Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ══════════ Exceptions ══════════ */}
          <TabsContent value="exceptions">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <CardTitle className="text-base flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary" /> إدارة الاستثناءات</CardTitle>
                  <div className="flex gap-2">
                    <div className="relative"><Search className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="pr-9 w-52" placeholder="بحث..." value={search} onChange={e => setSearch(e.target.value)} /></div>
                    <Button size="sm" onClick={() => setShowNewException(true)} className="gap-1"><Plus className="h-3.5 w-3.5" /> استثناء جديد</Button>
                    <Button size="sm" variant="outline" onClick={() => handleAIAnalysis("exception_analysis")} className="gap-1"><Sparkles className="h-3.5 w-3.5" /> تحليل ذكي</Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader><TableRow>
                    <TableHead>الرقم</TableHead><TableHead>النوع</TableHead><TableHead>الطالب</TableHead><TableHead>الأكاديمية</TableHead>
                    <TableHead>السبب</TableHead><TableHead>جهة الاعتماد</TableHead><TableHead>الحالة</TableHead><TableHead>إجراءات</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {mockExceptions.filter(ex => !search || ex.studentName.includes(search) || ex.academy.includes(search)).map(ex => (
                      <TableRow key={ex.id}>
                        <TableCell className="font-mono text-xs">{ex.id}</TableCell>
                        <TableCell><Badge variant="outline">{ex.type}</Badge></TableCell>
                        <TableCell className="font-medium">{ex.studentName}</TableCell>
                        <TableCell>{ex.academy}</TableCell>
                        <TableCell className="max-w-[200px] truncate">{ex.reason}</TableCell>
                        <TableCell>{ex.approver}</TableCell>
                        <TableCell><Badge className={statusColor(ex.status)}>{ex.status}</Badge></TableCell>
                        <TableCell className="flex gap-1">
                          <Button size="sm" variant="ghost" onClick={() => setSelectedEx(ex)}><Eye className="h-4 w-4" /></Button>
                          <Button size="sm" variant="ghost" onClick={() => handleApproveException(ex)} title="اعتماد"><CheckCircle2 className="h-4 w-4 text-emerald-500" /></Button>
                          <Button size="sm" variant="ghost" onClick={() => handleRejectException(ex)} title="رفض"><XCircle className="h-4 w-4 text-rose-500" /></Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ══════════ SLA & Escalation ══════════ */}
          <TabsContent value="sla">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader><CardTitle className="text-sm flex items-center gap-2"><Clock className="h-4 w-4 text-primary" /> مستويات SLA والتصعيد</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  {[
                    { label: "بلاغ طارئ: SLA 2 ساعات", level: "المستوى 1 → مدير التشغيل" },
                    { label: "بلاغ عادي: SLA 8 ساعات", level: "المستوى 1 → المشرف المباشر" },
                    { label: "تصعيد تلقائي عند تجاوز SLA", level: "المستوى 2 → مدير الإدارة" },
                    { label: "تصعيد نهائي: 24 ساعة", level: "المستوى 3 → المدير العام" },
                  ].map((s, i) => (
                    <div key={i} className="p-3 rounded-lg bg-muted/30 space-y-1">
                      <span className="text-sm font-medium">{s.label}</span>
                      <p className="text-[11px] text-muted-foreground">{s.level}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-sm flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary" /> مصفوفة اعتماد الاستثناءات</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  {[
                    { type: "تسليم مبكر/متأخر", approver: "ولي الأمر + مشرف الأكاديمية" },
                    { type: "تغيير مسار نقل", approver: "إدارة الأكاديمية" },
                    { type: "إلغاء وجبة", approver: "مسؤول التغذية + المشرف" },
                    { type: "استثناء أمني", approver: "مدير الأكاديمية + مشرف الأمن" },
                  ].map((s, i) => (
                    <div key={i} className="p-3 rounded-lg bg-muted/30 space-y-1">
                      <span className="text-sm font-medium">{s.type}</span>
                      <p className="text-[11px] text-muted-foreground">جهة الاعتماد: {s.approver}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card className="md:col-span-2">
                <CardHeader><CardTitle className="text-sm flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary" /> نقاط تحكم التسليم والاستلام</CardTitle></CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      "التحقق من هوية المستلم المعتمد",
                      "منع التسليم لغير المصرح لهم",
                      "تسجيل وقت التسليم والاستلام",
                      "توثيق الاستثناءات بالمبررات",
                      "تدقيق أسبوعي للاستثناءات",
                      "مراجعة بلاغات SLA المتجاوزة",
                    ].map((c, i) => (
                      <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-muted/30">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        <span className="text-xs">{c}</span>
                        <Badge className="bg-emerald-100 text-emerald-700 ms-auto text-[10px]">مفعّل</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        {/* ─── Ticket Detail Sheet ─── */}
        <Sheet open={!!selectedTicket} onOpenChange={() => setSelectedTicket(null)}>
          <SheetContent side="left" className="w-[420px] sm:w-[480px]">
            <SheetHeader><SheetTitle className="text-right pt-4">تفاصيل البلاغ {selectedTicket?.id}</SheetTitle></SheetHeader>
            {selectedTicket && (
              <ScrollArea className="h-[calc(100vh-120px)] mt-4" dir="ltr">
                <div className="space-y-4 px-1" dir="rtl">
                  {[
                    ["العنوان", selectedTicket.title], ["النوع", selectedTicket.type], ["الأكاديمية", selectedTicket.academy],
                    ["الأولوية", selectedTicket.priority], ["الحالة", selectedTicket.status], ["مقدم البلاغ", selectedTicket.reportedBy],
                    ["مسند إلى", selectedTicket.assignedTo], ["SLA", `${selectedTicket.slaHours} ساعات`], ["المنقضي", `${selectedTicket.elapsedHours} ساعة`],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between border-b pb-2"><span className="text-sm text-muted-foreground">{k}</span><span className="text-sm font-medium">{v}</span></div>
                  ))}
                  {/* Workflow progress */}
                  <div className="space-y-2 pt-2">
                    <p className="text-xs font-bold text-muted-foreground">مراحل التدفق</p>
                    {ticketWorkflow.map((s, i) => {
                      const statusMap: Record<string, number> = { "مفتوح": 0, "قيد المعالجة": 2, "مغلق": 5 }
                      const current = statusMap[selectedTicket.status] ?? 0
                      const isComplete = i <= current
                      return (
                        <div key={s.key} className="flex items-center gap-2">
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${isComplete ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{i + 1}</div>
                          <span className={`text-xs ${isComplete ? "font-bold" : "text-muted-foreground"}`}>{s.label}</span>
                          <span className="text-[10px] text-muted-foreground ms-auto">{s.responsible}</span>
                          {isComplete && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />}
                        </div>
                      )
                    })}
                  </div>
                  {selectedTicket.resolution && <div className="p-3 bg-blue-50 rounded-lg text-sm"><span className="font-medium">المعالجة: </span>{selectedTicket.resolution}</div>}
                  <div className="flex gap-2 pt-2">
                    <Button size="sm" variant="outline" className="flex-1 gap-1" onClick={() => handleNotify("تصعيد", selectedTicket.id)}><AlertCircle className="h-4 w-4" /> تصعيد</Button>
                    <Button size="sm" className="flex-1 gap-1" onClick={() => handleCloseTicket(selectedTicket)}><CheckCircle2 className="h-4 w-4" /> إغلاق</Button>
                  </div>
                </div>
              </ScrollArea>
            )}
          </SheetContent>
        </Sheet>

        {/* ─── Exception Detail Sheet ─── */}
        <Sheet open={!!selectedEx} onOpenChange={() => setSelectedEx(null)}>
          <SheetContent side="left" className="w-[420px] sm:w-[480px]">
            <SheetHeader><SheetTitle className="text-right pt-4">تفاصيل الاستثناء {selectedEx?.id}</SheetTitle></SheetHeader>
            {selectedEx && (
              <ScrollArea className="h-[calc(100vh-120px)] mt-4" dir="ltr">
                <div className="space-y-4 px-1" dir="rtl">
                  {[
                    ["النوع", selectedEx.type], ["الطالب", selectedEx.studentName], ["الأكاديمية", selectedEx.academy],
                    ["السبب", selectedEx.reason], ["جهة الاعتماد", selectedEx.approver], ["الحالة", selectedEx.status],
                    ["المعتمد", selectedEx.approvedBy], ["الهاتف", selectedEx.phone],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between border-b pb-2"><span className="text-sm text-muted-foreground">{k}</span><span className="text-sm font-medium">{v}</span></div>
                  ))}
                  <div className="flex gap-2 pt-2">
                    <Button size="sm" className="flex-1 gap-1" onClick={() => handleApproveException(selectedEx)}><CheckCircle2 className="h-4 w-4" /> اعتماد</Button>
                    <Button size="sm" variant="destructive" className="flex-1 gap-1" onClick={() => handleRejectException(selectedEx)}><XCircle className="h-4 w-4" /> رفض</Button>
                  </div>
                </div>
              </ScrollArea>
            )}
          </SheetContent>
        </Sheet>

        {/* ─── New Ticket Dialog ─── */}
        <Dialog open={showNewTicket} onOpenChange={setShowNewTicket}>
          <DialogContent className="max-w-md" dir="rtl">
            <DialogHeader><DialogTitle>بلاغ جديد</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>النوع</Label><Select defaultValue="نقل"><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="نقل">نقل</SelectItem><SelectItem value="وجبات">وجبات</SelectItem><SelectItem value="أمن">أمن</SelectItem></SelectContent></Select></div>
              <div><Label>العنوان</Label><Input placeholder="وصف مختصر للبلاغ" /></div>
              <div><Label>الأكاديمية</Label><Select><SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger><SelectContent><SelectItem value="أكاديمية الأمل">أكاديمية الأمل</SelectItem><SelectItem value="أكاديمية النور">أكاديمية النور</SelectItem></SelectContent></Select></div>
              <div><Label>الأولوية</Label><Select defaultValue="عادي"><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="طارئ">طارئ</SelectItem><SelectItem value="عادي">عادي</SelectItem></SelectContent></Select></div>
              <div><Label>التفاصيل</Label><Textarea placeholder="تفاصيل البلاغ..." /></div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowNewTicket(false)}>إلغاء</Button>
              <Button onClick={() => {
                if (!newTicketForm.title || !newTicketForm.academy) { toast.error("يرجى تعبئة الحقول المطلوبة"); return }
                createTransportTicket.mutate({
                  title: newTicketForm.title, category: newTicketForm.type, academy: newTicketForm.academy,
                  priority: newTicketForm.priority, status: "مفتوح", description: newTicketForm.description,
                  reporter: "المشرف", sla_hours: newTicketForm.priority === "طارئ" ? 2 : 8,
                } as any)
                setShowNewTicket(false)
                setNewTicketForm({ type: "نقل", title: "", academy: "", priority: "عادي", description: "" })
              }}>إرسال البلاغ</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ─── New Exception Dialog ─── */}
        <Dialog open={showNewException} onOpenChange={setShowNewException}>
          <DialogContent className="max-w-md" dir="rtl">
            <DialogHeader><DialogTitle>استثناء جديد</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>النوع</Label><Select defaultValue="تسليم طالب"><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="تسليم طالب">تسليم طالب</SelectItem><SelectItem value="تغيير مسار">تغيير مسار</SelectItem><SelectItem value="إلغاء وجبة">إلغاء وجبة</SelectItem></SelectContent></Select></div>
              <div><Label>اسم الطالب</Label><Input placeholder="الاسم الكامل" /></div>
              <div><Label>الأكاديمية</Label><Select><SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger><SelectContent><SelectItem value="أكاديمية الأمل">أكاديمية الأمل</SelectItem><SelectItem value="أكاديمية النور">أكاديمية النور</SelectItem></SelectContent></Select></div>
              <div><Label>السبب</Label><Textarea placeholder="سبب الاستثناء..." /></div>
              <div><Label>رقم التواصل</Label><Input placeholder="0551234567" /></div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowNewException(false)}>إلغاء</Button>
              <Button onClick={() => { toast.success("تم تسجيل الاستثناء بنجاح"); setShowNewException(false) }}>حفظ</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ─── AI Sheet ─── */}
        <Sheet open={showAiSheet} onOpenChange={setShowAiSheet}>
          <SheetContent side="left" className="w-[500px] sm:w-[600px]">
            <SheetHeader><SheetTitle className="text-right pt-4 flex items-center gap-2"><Sparkles className="h-5 w-5 text-primary" /> التحليل الذكي</SheetTitle></SheetHeader>
            <ScrollArea className="h-[calc(100vh-120px)] mt-4" dir="ltr">
              <div className="px-1" dir="rtl">
                {aiLoading ? (
                  <div className="flex flex-col items-center justify-center h-48 gap-3"><Loader2 className="h-8 w-8 animate-spin text-primary" /><span className="text-sm text-muted-foreground">جاري التحليل...</span></div>
                ) : (
                  <div className="prose prose-sm max-w-none whitespace-pre-wrap text-sm leading-relaxed">{aiResult}</div>
                )}
              </div>
            </ScrollArea>
          </SheetContent>
        </Sheet>
      </div>
    </Layout>
  )
}
