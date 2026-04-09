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
import { useAcademyMealDeliveries, useAcademyMealInvoices } from "@/hooks/useAcademyMeals"
import {
  UtensilsCrossed, Search, Plus, Eye, Printer, CheckCircle2, XCircle, Clock,
  Sparkles, Loader2, Receipt, Send, Thermometer, ShieldCheck, FileText,
  CalendarDays, DollarSign, Package, AlertTriangle
} from "lucide-react"

const statusColor = (s: string) => {
  const map: Record<string, string> = {
    "مُستلم": "bg-emerald-100 text-emerald-700", "مطابق": "bg-emerald-100 text-emerald-700",
    "مُستلم بملاحظات": "bg-amber-100 text-amber-700", "ملاحظات بسيطة": "bg-amber-100 text-amber-700",
    "مرفوض": "bg-rose-100 text-rose-700", "مسودة": "bg-slate-100 text-slate-700",
    "مرفوعة للمالية": "bg-blue-100 text-blue-700", "مدفوعة": "bg-emerald-100 text-emerald-700",
    "جيد": "bg-emerald-100 text-emerald-700", "مقبول": "bg-amber-100 text-amber-700",
  }
  return map[s] || "bg-muted text-muted-foreground"
}

const mealWorkflow = [
  { key: "input", label: "مدخلات اليوم", responsible: "مسؤول تشغيل الأكاديمية" },
  { key: "schedule", label: "إصدار الجدول اليومي", responsible: "مسؤول تشغيل الأكاديمية" },
  { key: "send", label: "إرسال للشركة/الميداني", responsible: "مسؤول تشغيل الأكاديمية" },
  { key: "execute", label: "تنفيذ", responsible: "شركة النقل" },
  { key: "document", label: "توثيق/بلاغات", responsible: "المشرف/مسؤول الأكاديمية" },
  { key: "escalate", label: "تصعيد عند التكرار", responsible: "مشرف الوحدة" },
]

export default function AcademyMealManagement() {
  const { deliveries: dbDeliveries, updateDelivery } = useAcademyMealDeliveries()
  const { invoices: dbInvoices, updateInvoice } = useAcademyMealInvoices()

  const mealDeliveries = useMemo(() => dbDeliveries.map(d => ({
    id: d.id,
    date: d.date,
    academy: d.academy,
    mealType: d.meal_type || "غداء",
    supplier: d.supplier || "",
    expectedQty: d.expected_qty || 0,
    receivedQty: d.received_qty || 0,
    deliveryTime: d.delivery_time || "",
    expectedTime: d.expected_time || "",
    temperature: d.temperature || "",
    qualityCheck: d.quality_check || "",
    packaging: d.packaging || "",
    inspector: d.inspector || "",
    receivedBy: d.received_by || "",
    status: d.status || "",
    items: d.items || "",
    notes: d.notes || "",
  })), [dbDeliveries])

  const mealInvoices = useMemo(() => dbInvoices.map(inv => ({
    id: inv.id,
    invoiceNumber: inv.invoice_number,
    supplier: inv.supplier || "",
    period: inv.period_from && inv.period_to ? `${inv.period_from} - ${inv.period_to}` : "",
    totalDays: inv.total_days || 0,
    totalMeals: inv.total_meals || 0,
    unitPrice: inv.unit_price || 0,
    totalAmount: inv.total_amount || 0,
    vatAmount: inv.vat_amount || 0,
    grandTotal: inv.grand_total || 0,
    status: inv.status || "مسودة",
    submissionDate: inv.submission_date || "",
    approvalDate: inv.approval_date || "",
    academies: inv.academies || [],
    notes: inv.notes || "",
  })), [dbInvoices])

  const [tab, setTab] = useState("deliveries")
  const [search, setSearch] = useState("")
  const [selectedDelivery, setSelectedDelivery] = useState<typeof mealDeliveries[0] | null>(null)
  const [selectedInvoice, setSelectedInvoice] = useState<typeof mealInvoices[0] | null>(null)
  const [showNewDelivery, setShowNewDelivery] = useState(false)
  const [showNewInvoice, setShowNewInvoice] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [showAiSheet, setShowAiSheet] = useState(false)

  const handleAIAnalysis = async (type: string) => {
    setAiLoading(true); setShowAiSheet(true)
    try {
      const { data, error } = await supabase.functions.invoke("academy-logistics-ai", {
        body: { type, context: { deliveries: mealDeliveries, invoices: mealInvoices } }
      })
      if (error) { toast.error("حدث خطأ أثناء التحليل"); setAiResult("فشل"); return }
      setAiResult(data?.analysis || "لا توجد نتائج")
    } catch { toast.error("فشل الاتصال"); setAiResult("فشل") }
    finally { setAiLoading(false) }
  }

  const handleQualityInspect = (d: typeof mealDeliveries[0]) => {
    if (d.qualityCheck === "مطابق") { toast.info("تم الفحص مسبقاً"); return }
    updateDelivery.mutate({ id: d.id, quality_check: "مطابق", status: "مُستلم" })
    toast.success(`تم تسجيل فحص الوجبة كمطابق`)
  }

  const handleRejectMeal = (d: typeof mealDeliveries[0]) => {
    updateDelivery.mutate({ id: d.id, quality_check: "مرفوض", status: "مرفوض" })
    toast.success(`تم إنشاء محضر رفض للتوريد`)
  }

  const handleSubmitInvoice = (inv: typeof mealInvoices[0]) => {
    if (inv.status !== "مسودة") { toast.info("الفاتورة مرفوعة مسبقاً"); return }
    updateInvoice.mutate({ id: inv.id, status: "مرفوعة للمالية", submission_date: new Date().toISOString().split("T")[0] })
    toast.success(`تم رفع الفاتورة ${inv.invoiceNumber} للمالية`)
  }

  const handlePrint = (title: string, content: string) => {
    const html = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>${title}</title>
    <style>body{font-family:'Segoe UI',Tahoma,sans-serif;padding:40px;direction:rtl}
    h1{color:#1a5632;border-bottom:3px solid #d4af37;padding-bottom:10px}
    table{width:100%;border-collapse:collapse;margin-top:20px}
    th,td{border:1px solid #ddd;padding:10px;text-align:right}
    th{background:#f0f9f0;font-weight:bold}
    @media print{body{padding:20px}}</style></head>
    <body><h1>${title}</h1>${content}</body></html>`
    const w = window.open("", "_blank")
    if (w) { w.document.write(html); w.document.close(); w.print() }
  }

  return (
    <Layout title="إدارة الوجبات والفواتير" subtitle="استلام وتسليم الوجبات وتسجيل الفواتير والمطالبات المالية">
      <div className="space-y-5" dir="rtl">
        <WorkflowMapButton title="خريطة تدفق الوجبات (AC-01)" stages={mealWorkflow} />

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: "وجبات اليوم", value: String(mealDeliveries.reduce((s, d) => s + d.receivedQty, 0) || 0), icon: UtensilsCrossed, color: "text-emerald-600" },
            { label: "نسبة المطابقة", value: mealDeliveries.length > 0 ? `${Math.round((mealDeliveries.filter(d => d.qualityCheck === "مطابق").length / mealDeliveries.length) * 100)}%` : "0%", icon: ShieldCheck, color: "text-blue-600" },
            { label: "ملاحظات مفتوحة", value: String(mealDeliveries.filter(d => d.status === "مُستلم بملاحظات").length), icon: AlertTriangle, color: "text-amber-600" },
            { label: "فواتير معلّقة", value: String(mealInvoices.filter(i => i.status === "مسودة").length), icon: Receipt, color: "text-blue-600" },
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
            <TabsTrigger value="deliveries" className="gap-1 text-xs"><UtensilsCrossed className="h-3.5 w-3.5" /> استلام/تسليم الوجبات</TabsTrigger>
            <TabsTrigger value="quality" className="gap-1 text-xs"><ShieldCheck className="h-3.5 w-3.5" /> فحص الجودة</TabsTrigger>
            <TabsTrigger value="invoices" className="gap-1 text-xs"><Receipt className="h-3.5 w-3.5" /> الفواتير والمطالبات</TabsTrigger>
          </TabsList>

          {/* ══════════ Deliveries ══════════ */}
          <TabsContent value="deliveries">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <CardTitle className="text-base flex items-center gap-2"><UtensilsCrossed className="h-5 w-5 text-primary" /> سجل استلام/تسليم الوجبات</CardTitle>
                  <div className="flex gap-2">
                    <div className="relative"><Search className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="pr-9 w-52" placeholder="بحث..." value={search} onChange={e => setSearch(e.target.value)} /></div>
                    <Button size="sm" onClick={() => setShowNewDelivery(true)} className="gap-1"><Plus className="h-3.5 w-3.5" /> تسجيل استلام</Button>
                    <Button size="sm" variant="outline" onClick={() => handleAIAnalysis("meal_analysis")} className="gap-1"><Sparkles className="h-3.5 w-3.5" /> تحليل ذكي</Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader><TableRow>
                    <TableHead>الرقم</TableHead><TableHead>التاريخ</TableHead><TableHead>الأكاديمية</TableHead><TableHead>المورد</TableHead>
                    <TableHead>الكمية</TableHead><TableHead>الوقت</TableHead><TableHead>الحرارة</TableHead><TableHead>الفحص</TableHead><TableHead>الحالة</TableHead><TableHead>إجراءات</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {mealDeliveries.filter(d => !search || d.academy.includes(search) || d.supplier.includes(search)).map(d => (
                      <TableRow key={d.id}>
                        <TableCell className="font-mono text-xs">{d.id}</TableCell>
                        <TableCell className="font-mono text-xs">{d.date}</TableCell>
                        <TableCell className="font-medium">{d.academy}</TableCell>
                        <TableCell>{d.supplier}</TableCell>
                        <TableCell><Badge variant="outline">{d.receivedQty}/{d.expectedQty}</Badge></TableCell>
                        <TableCell className="font-mono">{d.deliveryTime}</TableCell>
                        <TableCell>{d.temperature}</TableCell>
                        <TableCell><Badge className={statusColor(d.qualityCheck)}>{d.qualityCheck}</Badge></TableCell>
                        <TableCell><Badge className={statusColor(d.status)}>{d.status}</Badge></TableCell>
                        <TableCell className="flex gap-1">
                          <Button size="sm" variant="ghost" onClick={() => setSelectedDelivery(d)}><Eye className="h-4 w-4" /></Button>
                          <Button size="sm" variant="ghost" onClick={() => handleQualityInspect(d)} title="فحص مطابق"><CheckCircle2 className="h-4 w-4 text-emerald-500" /></Button>
                          <Button size="sm" variant="ghost" onClick={() => handleRejectMeal(d)} title="محضر رفض"><XCircle className="h-4 w-4 text-rose-500" /></Button>
                          <Button size="sm" variant="ghost" onClick={() => handlePrint("محضر استلام وجبات", `<table><tr><th>الأكاديمية</th><td>${d.academy}</td></tr><tr><th>المورد</th><td>${d.supplier}</td></tr><tr><th>الكمية</th><td>${d.receivedQty}/${d.expectedQty}</td></tr><tr><th>الفحص</th><td>${d.qualityCheck}</td></tr></table>`)}><Printer className="h-4 w-4" /></Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ══════════ Quality ══════════ */}
          <TabsContent value="quality">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary" /> فحص جودة وسلامة الوجبات (HACCP)</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader><TableRow>
                    <TableHead>الرقم</TableHead><TableHead>الأكاديمية</TableHead><TableHead>الحرارة</TableHead><TableHead>التغليف</TableHead>
                    <TableHead>الكمية</TableHead><TableHead>الفاحص</TableHead><TableHead>النتيجة</TableHead><TableHead>إجراءات</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {mealDeliveries.map(d => (
                      <TableRow key={d.id}>
                        <TableCell className="font-mono text-xs">{d.id}</TableCell>
                        <TableCell className="font-medium">{d.academy}</TableCell>
                        <TableCell>{d.temperature}</TableCell>
                        <TableCell><Badge className={statusColor(d.packaging)}>{d.packaging}</Badge></TableCell>
                        <TableCell>{d.receivedQty}/{d.expectedQty}</TableCell>
                        <TableCell>{d.inspector}</TableCell>
                        <TableCell><Badge className={statusColor(d.qualityCheck)}>{d.qualityCheck}</Badge></TableCell>
                        <TableCell className="flex gap-1">
                          <Button size="sm" variant="ghost" onClick={() => handleQualityInspect(d)}><CheckCircle2 className="h-4 w-4 text-emerald-500" /></Button>
                          <Button size="sm" variant="ghost" onClick={() => handleRejectMeal(d)}><XCircle className="h-4 w-4 text-rose-500" /></Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {/* Control Points */}
                <div className="mt-4 grid grid-cols-2 gap-3">
                  {[
                    "قياس درجة الحرارة عند الاستلام (≥63°C للأطعمة الساخنة)",
                    "فحص النظافة والتغليف والعبوات",
                    "مطابقة الكمية المستلمة للطلب",
                    "إنشاء محضر رفض عند عدم المطابقة",
                  ].map((c, i) => (
                    <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-muted/30">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      <span className="text-xs">{c}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ══════════ Invoices ══════════ */}
          <TabsContent value="invoices">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <CardTitle className="text-base flex items-center gap-2"><Receipt className="h-5 w-5 text-primary" /> فواتير الوجبات والمطالبات المالية</CardTitle>
                  <Button size="sm" onClick={() => setShowNewInvoice(true)} className="gap-1"><Plus className="h-3.5 w-3.5" /> فاتورة جديدة</Button>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader><TableRow>
                    <TableHead>رقم الفاتورة</TableHead><TableHead>المورد</TableHead><TableHead>الفترة</TableHead><TableHead>الأيام</TableHead>
                    <TableHead>الوجبات</TableHead><TableHead>الإجمالي</TableHead><TableHead>الضريبة</TableHead><TableHead>المجموع</TableHead><TableHead>الحالة</TableHead><TableHead>إجراءات</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {mealInvoices.map(inv => (
                      <TableRow key={inv.id}>
                        <TableCell className="font-mono text-xs">{inv.invoiceNumber}</TableCell>
                        <TableCell>{inv.supplier}</TableCell>
                        <TableCell>{inv.period}</TableCell>
                        <TableCell>{inv.totalDays}</TableCell>
                        <TableCell>{inv.totalMeals}</TableCell>
                        <TableCell className="font-mono">{inv.totalAmount.toLocaleString()} ر.س</TableCell>
                        <TableCell className="font-mono">{inv.vatAmount.toLocaleString()} ر.س</TableCell>
                        <TableCell className="font-mono font-bold">{inv.grandTotal.toLocaleString()} ر.س</TableCell>
                        <TableCell><Badge className={statusColor(inv.status)}>{inv.status}</Badge></TableCell>
                        <TableCell className="flex gap-1">
                          <Button size="sm" variant="ghost" onClick={() => setSelectedInvoice(inv)}><Eye className="h-4 w-4" /></Button>
                          <Button size="sm" variant="ghost" onClick={() => handleSubmitInvoice(inv)} title="رفع للمالية"><Send className="h-4 w-4 text-blue-500" /></Button>
                          <Button size="sm" variant="ghost" onClick={() => handlePrint("فاتورة وجبات", `<table><tr><th>الفاتورة</th><td>${inv.invoiceNumber}</td></tr><tr><th>المورد</th><td>${inv.supplier}</td></tr><tr><th>المجموع</th><td>${inv.grandTotal.toLocaleString()} ر.س</td></tr></table>`)}><Printer className="h-4 w-4" /></Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* ─── Delivery Detail Sheet ─── */}
        <Sheet open={!!selectedDelivery} onOpenChange={() => setSelectedDelivery(null)}>
          <SheetContent side="left" className="w-[450px] sm:w-[520px]">
            <SheetHeader><SheetTitle className="text-right pt-4">تفاصيل التوريد {selectedDelivery?.id}</SheetTitle></SheetHeader>
            {selectedDelivery && (
              <ScrollArea className="h-[calc(100vh-120px)] mt-4" dir="ltr">
                <div className="space-y-3 px-1" dir="rtl">
                  {[
                    ["الأكاديمية", selectedDelivery.academy], ["المورد", selectedDelivery.supplier],
                    ["التاريخ", selectedDelivery.date], ["نوع الوجبة", selectedDelivery.mealType],
                    ["الكمية المتوقعة", selectedDelivery.expectedQty.toString()],
                    ["الكمية المستلمة", selectedDelivery.receivedQty.toString()],
                    ["وقت التسليم", selectedDelivery.deliveryTime], ["الوقت المتوقع", selectedDelivery.expectedTime],
                    ["درجة الحرارة", selectedDelivery.temperature], ["التغليف", selectedDelivery.packaging],
                    ["الفاحص", selectedDelivery.inspector], ["المستلم", selectedDelivery.receivedBy],
                    ["نتيجة الفحص", selectedDelivery.qualityCheck], ["الحالة", selectedDelivery.status],
                    ["الأصناف", selectedDelivery.items],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between border-b pb-2"><span className="text-sm text-muted-foreground">{k}</span><span className="text-sm font-medium">{v}</span></div>
                  ))}
                  {selectedDelivery.notes && <div className="p-3 bg-amber-50 rounded-lg text-sm"><AlertTriangle className="h-4 w-4 text-amber-500 inline me-1" />{selectedDelivery.notes}</div>}
                  <div className="flex gap-2 pt-3">
                    <Button size="sm" className="flex-1 gap-1" onClick={() => handleQualityInspect(selectedDelivery)}><CheckCircle2 className="h-4 w-4" /> مطابق</Button>
                    <Button size="sm" variant="destructive" className="flex-1 gap-1" onClick={() => handleRejectMeal(selectedDelivery)}><XCircle className="h-4 w-4" /> محضر رفض</Button>
                  </div>
                </div>
              </ScrollArea>
            )}
          </SheetContent>
        </Sheet>

        {/* ─── Invoice Detail Sheet ─── */}
        <Sheet open={!!selectedInvoice} onOpenChange={() => setSelectedInvoice(null)}>
          <SheetContent side="left" className="w-[450px] sm:w-[520px]">
            <SheetHeader><SheetTitle className="text-right pt-4">تفاصيل الفاتورة {selectedInvoice?.invoiceNumber}</SheetTitle></SheetHeader>
            {selectedInvoice && (
              <ScrollArea className="h-[calc(100vh-120px)] mt-4" dir="ltr">
                <div className="space-y-3 px-1" dir="rtl">
                  {[
                    ["رقم الفاتورة", selectedInvoice.invoiceNumber], ["المورد", selectedInvoice.supplier],
                    ["الفترة", selectedInvoice.period], ["الأيام", selectedInvoice.totalDays.toString()],
                    ["إجمالي الوجبات", selectedInvoice.totalMeals.toString()],
                    ["سعر الوحدة", `${selectedInvoice.unitPrice} ر.س`],
                    ["الإجمالي", `${selectedInvoice.totalAmount.toLocaleString()} ر.س`],
                    ["ضريبة القيمة المضافة (15%)", `${selectedInvoice.vatAmount.toLocaleString()} ر.س`],
                    ["المجموع الكلي", `${selectedInvoice.grandTotal.toLocaleString()} ر.س`],
                    ["الأكاديميات", selectedInvoice.academies.join("، ")],
                    ["الحالة", selectedInvoice.status],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between border-b pb-2"><span className="text-sm text-muted-foreground">{k}</span><span className="text-sm font-medium">{v}</span></div>
                  ))}
                  {selectedInvoice.notes && <div className="p-3 bg-blue-50 rounded-lg text-sm">{selectedInvoice.notes}</div>}
                  <div className="flex gap-2 pt-3">
                    <Button size="sm" className="flex-1 gap-1" onClick={() => handleSubmitInvoice(selectedInvoice)}><Send className="h-4 w-4" /> رفع للمالية</Button>
                    <Button size="sm" variant="outline" className="flex-1 gap-1"><Printer className="h-4 w-4" /> طباعة</Button>
                  </div>
                </div>
              </ScrollArea>
            )}
          </SheetContent>
        </Sheet>

        {/* ─── New Delivery Dialog ─── */}
        <Dialog open={showNewDelivery} onOpenChange={setShowNewDelivery}>
          <DialogContent className="max-w-lg" dir="rtl">
            <DialogHeader><DialogTitle>تسجيل استلام وجبات</DialogTitle></DialogHeader>
            <ScrollArea className="max-h-[60vh]" dir="ltr">
              <div className="space-y-3 p-1" dir="rtl">
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>الأكاديمية</Label><Select><SelectTrigger><SelectValue placeholder="اختر الأكاديمية" /></SelectTrigger><SelectContent><SelectItem value="أكاديمية الأمل">أكاديمية الأمل</SelectItem><SelectItem value="أكاديمية النور">أكاديمية النور</SelectItem></SelectContent></Select></div>
                  <div><Label>نوع الوجبة</Label><Select defaultValue="غداء"><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="فطور">فطور</SelectItem><SelectItem value="غداء">غداء</SelectItem><SelectItem value="عشاء">عشاء</SelectItem></SelectContent></Select></div>
                  <div><Label>التاريخ</Label><Input type="date" defaultValue="2026-03-15" /></div>
                  <div><Label>وقت التسليم</Label><Input type="time" /></div>
                  <div><Label>الكمية المتوقعة</Label><Input type="number" placeholder="120" /></div>
                  <div><Label>الكمية المستلمة</Label><Input type="number" placeholder="120" /></div>
                  <div><Label>درجة الحرارة (°C)</Label><Input placeholder="65" /></div>
                  <div><Label>حالة التغليف</Label><Select><SelectTrigger><SelectValue placeholder="الحالة" /></SelectTrigger><SelectContent><SelectItem value="جيد">جيد</SelectItem><SelectItem value="مقبول">مقبول</SelectItem><SelectItem value="مرفوض">مرفوض</SelectItem></SelectContent></Select></div>
                </div>
                <div><Label>المستلم</Label><Input placeholder="اسم المستلم" /></div>
                <div><Label>الأصناف</Label><Input placeholder="أرز بالدجاج، سلطة، عصير..." /></div>
                <div><Label>ملاحظات</Label><Textarea placeholder="ملاحظات..." /></div>
              </div>
            </ScrollArea>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowNewDelivery(false)}>إلغاء</Button>
              <Button onClick={() => { toast.success("تم تسجيل الاستلام بنجاح"); setShowNewDelivery(false) }}>حفظ</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ─── New Invoice Dialog ─── */}
        <Dialog open={showNewInvoice} onOpenChange={setShowNewInvoice}>
          <DialogContent className="max-w-lg" dir="rtl">
            <DialogHeader><DialogTitle>إنشاء فاتورة وجبات</DialogTitle></DialogHeader>
            <ScrollArea className="max-h-[60vh]" dir="ltr">
              <div className="space-y-3 p-1" dir="rtl">
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>المورد</Label><Input defaultValue="شركة الغذاء المتكامل" /></div>
                  <div><Label>الفترة</Label><Input placeholder="1-15 مارس 2026" /></div>
                  <div><Label>عدد الأيام</Label><Input type="number" placeholder="10" /></div>
                  <div><Label>إجمالي الوجبات</Label><Input type="number" placeholder="2150" /></div>
                  <div><Label>سعر الوحدة (ر.س)</Label><Input type="number" placeholder="12" /></div>
                  <div><Label>الإجمالي</Label><Input readOnly placeholder="يُحسب تلقائياً" /></div>
                </div>
                <div><Label>ملاحظات</Label><Textarea placeholder="ملاحظات..." /></div>
              </div>
            </ScrollArea>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowNewInvoice(false)}>إلغاء</Button>
              <Button onClick={() => { toast.success("تم إنشاء الفاتورة بنجاح"); setShowNewInvoice(false) }}>حفظ</Button>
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
