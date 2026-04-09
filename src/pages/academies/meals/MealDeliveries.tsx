import { useState, useMemo } from "react"
import { format } from "date-fns"
import { WorkflowMapButton } from "@/components/WorkflowMapButton"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"
import { toast } from "@/components/ui/sonner"
import { StatCard } from "@/components/StatCard"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { AIResultSheet } from "@/components/events/AIResultSheet"
import { supabase } from "@/integrations/supabase/client"
import { useAcademyMealDeliveries } from "@/hooks/useAcademyMeals"
import {
  UtensilsCrossed, Search, Plus, Eye, Printer, CheckCircle2, XCircle,
  AlertTriangle, Sparkles, ShieldCheck, Thermometer, Clock, Package,
  Calendar as CalendarIcon, Loader2, Truck, ShieldCheck as ShieldIcon, ClipboardList, ArrowRight
} from "lucide-react"
import { useNavigate } from "react-router-dom"

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL

// ─── Workflow ───
const deliveryWorkflow = [
  { key: "schedule", label: "جدولة التوريد", responsible: "مسؤول التشغيل" },
  { key: "prepare", label: "تحضير من المورد", responsible: "شركة التغذية" },
  { key: "deliver", label: "التوصيل", responsible: "شركة التغذية" },
  { key: "receive", label: "الاستلام والفحص", responsible: "المشرف الميداني" },
  { key: "inspect", label: "فحص الجودة", responsible: "مسؤول الجودة" },
  { key: "distribute", label: "التوزيع", responsible: "مشرف الأكاديمية" },
]

// ─── Types ───
type DeliveryRecord = {
  id: string; date: string; academy: string; mealType: string
  supplier: string; expectedQty: number; receivedQty: number
  deliveryTime: string; expectedTime: string; temperature: string
  qualityCheck: string; packaging: string; inspector: string
  receivedBy: string; status: string; items: string; notes: string
}

// ─── Data loaded from DB via hook ───

const statusColor = (s: string) => {
  const map: Record<string, string> = {
    "مُستلم": "bg-emerald-100 text-emerald-700", "مطابق": "bg-emerald-100 text-emerald-700",
    "مُستلم بملاحظات": "bg-amber-100 text-amber-700", "ملاحظات بسيطة": "bg-amber-100 text-amber-700",
    "مرفوض": "bg-rose-100 text-rose-700", "جيد": "bg-emerald-100 text-emerald-700",
    "مقبول": "bg-amber-100 text-amber-700", "بانتظار الاستلام": "bg-blue-100 text-blue-700",
  }
  return map[s] || "bg-muted text-muted-foreground"
}

export default function MealDeliveries() {
  const navigate = useNavigate()
  const { deliveries: dbDeliveries, updateDelivery: updateDeliveryMut, createDelivery: createDeliveryMut } = useAcademyMealDeliveries()
  const deliveries: DeliveryRecord[] = useMemo(() => dbDeliveries.map(d => ({
    id: d.id, date: d.date, academy: d.academy, mealType: d.meal_type || "",
    supplier: d.supplier || "", expectedQty: d.expected_qty || 0, receivedQty: d.received_qty || 0,
    deliveryTime: d.delivery_time || "", expectedTime: d.expected_time || "", temperature: d.temperature || "",
    qualityCheck: d.quality_check || "", packaging: d.packaging || "", inspector: d.inspector || "",
    receivedBy: d.received_by || "", status: d.status || "", items: d.items || "", notes: d.notes || "",
  })), [dbDeliveries])
  const [search, setSearch] = useState("")
  const [filterAcademy, setFilterAcademy] = useState("all")
  const [filterStatus, setFilterStatus] = useState("all")
  const [dateFrom, setDateFrom] = useState<Date | undefined>()
  const [dateTo, setDateTo] = useState<Date | undefined>()
  const [selected, setSelected] = useState<DeliveryRecord | null>(null)
  const [showNew, setShowNew] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [showAiSheet, setShowAiSheet] = useState(false)

  const filtered = useMemo(() => deliveries.filter(d => {
    if (search && !d.academy.includes(search) && !d.supplier.includes(search) && !d.id.includes(search)) return false
    if (filterAcademy !== "all" && d.academy !== filterAcademy) return false
    if (filterStatus !== "all" && d.status !== filterStatus) return false
    return true
  }), [deliveries, search, filterAcademy, filterStatus])

  const stats = useMemo(() => ({
    total: deliveries.reduce((s, d) => s + d.receivedQty, 0),
    matching: deliveries.filter(d => d.qualityCheck === "مطابق").length,
    withNotes: deliveries.filter(d => d.qualityCheck !== "مطابق").length,
    operations: deliveries.length,
  }), [deliveries])

  const handleInspect = (d: DeliveryRecord) => {
    if (d.qualityCheck === "مطابق") { toast.info("تم الفحص مسبقاً"); return }
    updateDeliveryMut.mutate({ id: d.id, quality_check: "مطابق", status: "مُستلم" })
  }

  const handleReject = (d: DeliveryRecord) => {
    updateDeliveryMut.mutate({ id: d.id, quality_check: "مرفوض", status: "مرفوض" })
  }

  const handleAI = async () => {
    setAiLoading(true); setShowAiSheet(true)
    try {
      const { data, error } = await supabase.functions.invoke("academy-meals-ai", {
        body: { type: "delivery_analysis", context: { deliveries } }
      })
      if (error) { toast.error("حدث خطأ أثناء التحليل"); setAiResult("فشل"); return }
      setAiResult(data?.analysis || "لا توجد نتائج")
    } catch { toast.error("فشل الاتصال"); setAiResult("فشل") }
    finally { setAiLoading(false) }
  }

  const handlePrint = (d: DeliveryRecord) => {
    const html = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>محضر استلام وجبات - ${d.id}</title>
    <style>body{font-family:'Segoe UI',Tahoma,sans-serif;padding:40px;direction:rtl}
    h1{color:#1a5632;border-bottom:3px solid #d4af37;padding-bottom:10px}
    table{width:100%;border-collapse:collapse;margin-top:20px}
    th,td{border:1px solid #ddd;padding:10px;text-align:right}
    th{background:#f0f9f0;font-weight:bold;width:30%}
    .header{display:flex;justify-content:space-between;align-items:center}
    .logo{font-size:24px;font-weight:bold;color:#1a5632}
    .form-code{background:#f0f9f0;padding:4px 12px;border-radius:4px;font-size:12px;color:#1a5632}
    .alert{background:#fef3c7;border:1px solid #f59e0b;border-radius:8px;padding:12px;margin-top:15px}
    @media print{body{padding:20px}}</style></head>
    <body>
    <div class="header"><span class="logo">جمعية أبناء الخيرية</span><div><span class="form-code">AC-ML-01</span><br/><span style="color:#666;font-size:13px">${new Date().toLocaleDateString("ar-SA")}</span></div></div>
    <h1>محضر استلام وجبات - ${d.id}</h1>
    <table>
    <tr><th>الأكاديمية</th><td>${d.academy}</td></tr>
    <tr><th>المورد</th><td>${d.supplier}</td></tr>
    <tr><th>نوع الوجبة</th><td>${d.mealType}</td></tr>
    <tr><th>التاريخ</th><td>${d.date}</td></tr>
    <tr><th>وقت التسليم / المتوقع</th><td>${d.deliveryTime} / ${d.expectedTime}</td></tr>
    <tr><th>الكمية المتوقعة / المستلمة</th><td>${d.expectedQty} / ${d.receivedQty}</td></tr>
    <tr><th>درجة الحرارة</th><td>${d.temperature}</td></tr>
    <tr><th>حالة التغليف</th><td>${d.packaging}</td></tr>
    <tr><th>الأصناف</th><td>${d.items}</td></tr>
    <tr><th>الفاحص</th><td>${d.inspector}</td></tr>
    <tr><th>المستلم</th><td>${d.receivedBy}</td></tr>
    <tr><th>نتيجة الفحص</th><td>${d.qualityCheck}</td></tr>
    <tr><th>الحالة</th><td>${d.status}</td></tr>
    </table>
    ${d.notes ? `<div class="alert"><strong>ملاحظات:</strong> ${d.notes}</div>` : ""}
    <div style="margin-top:40px;display:flex;justify-content:space-between">
    <div style="text-align:center"><div style="border-top:1px solid #999;width:150px;margin-top:40px;padding-top:5px">توقيع المستلم</div></div>
    <div style="text-align:center"><div style="border-top:1px solid #999;width:150px;margin-top:40px;padding-top:5px">توقيع المورد</div></div>
    <div style="text-align:center"><div style="border-top:1px solid #999;width:150px;margin-top:40px;padding-top:5px">توقيع المشرف</div></div>
    </div>
    </body></html>`
    const w = window.open("", "_blank")
    if (w) { w.document.write(html); w.document.close(); w.print() }
  }

  return (
    <Layout title="استلام وتسليم الوجبات" subtitle="تتبع عمليات استلام الوجبات اليومية وفحص المطابقة">
      <div className="space-y-5" dir="rtl">
        <WorkflowMapButton title="خريطة تدفق استلام الوجبات (AC-ML-01)" stages={deliveryWorkflow} />

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard title="وجبات اليوم" value={stats.total} icon={UtensilsCrossed} variant="emerald" subtitle="إجمالي الوجبات المستلمة" unit="وجبة" />
          <StatCard title="عمليات مطابقة" value={stats.matching} icon={CheckCircle2} variant="green" subtitle="اجتازت الفحص" unit="عملية" />
          <StatCard title="ملاحظات" value={stats.withNotes} icon={AlertTriangle} variant="amber" subtitle="تحتاج متابعة" unit="عملية" />
          <StatCard title="عمليات استلام" value={stats.operations} icon={Package} variant="sky" subtitle="اليوم" unit="عملية" />
        </div>

        {/* Filters */}
        <Card className="shadow-sm">
          <CardContent className="py-3 px-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[160px]">
                <Search className="absolute right-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث بالرقم أو الأكاديمية أو المورد..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9 h-9 text-sm" />
              </div>
              <Select value={filterAcademy} onValueChange={setFilterAcademy}>
                <SelectTrigger className="w-[150px] h-9 text-xs"><SelectValue placeholder="الأكاديمية" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الأكاديميات</SelectItem>
                  <SelectItem value="أكاديمية البنين">أكاديمية البنين</SelectItem>
                  <SelectItem value="أكاديمية البنات">أكاديمية البنات</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-[140px] h-9 text-xs"><SelectValue placeholder="الحالة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">الكل</SelectItem>
                  <SelectItem value="مُستلم">مُستلم</SelectItem>
                  <SelectItem value="مُستلم بملاحظات">بملاحظات</SelectItem>
                  <SelectItem value="مرفوض">مرفوض</SelectItem>
                </SelectContent>
              </Select>
              <Popover>
                <PopoverTrigger asChild><Button variant="outline" size="sm" className="h-9 text-xs gap-1"><CalendarIcon className="h-3.5 w-3.5" /> {dateFrom ? format(dateFrom, "yyyy-MM-dd") : "من"}</Button></PopoverTrigger>
                <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} /></PopoverContent>
              </Popover>
              <Popover>
                <PopoverTrigger asChild><Button variant="outline" size="sm" className="h-9 text-xs gap-1"><CalendarIcon className="h-3.5 w-3.5" /> {dateTo ? format(dateTo, "yyyy-MM-dd") : "إلى"}</Button></PopoverTrigger>
                <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={dateTo} onSelect={setDateTo} /></PopoverContent>
              </Popover>
            </div>
          </CardContent>
        </Card>

        {/* Main Table */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle className="text-base flex items-center gap-2"><UtensilsCrossed className="h-5 w-5 text-primary" /> سجل استلام/تسليم الوجبات</CardTitle>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => navigate("/academies/meals/needs")} className="gap-1"><ArrowRight className="h-3.5 w-3.5" /> طلبات الاحتياج</Button>
                <Button size="sm" variant="outline" onClick={handleAI} disabled={aiLoading} className="gap-1"><Sparkles className="h-3.5 w-3.5" /> {aiLoading ? "جارٍ..." : "تحليل ذكي"}</Button>
                <Button size="sm" onClick={() => setShowNew(true)} className="gap-1"><Plus className="h-3.5 w-3.5" /> تسجيل استلام</Button>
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
                {filtered.map(d => {
                  const tempNum = parseFloat(d.temperature)
                  const tempWarning = !isNaN(tempNum) && tempNum < 63
                  return (
                    <TableRow key={d.id}>
                      <TableCell className="font-mono text-xs">{d.id}</TableCell>
                      <TableCell className="font-mono text-xs">{d.date}</TableCell>
                      <TableCell className="font-medium">{d.academy}</TableCell>
                      <TableCell>{d.supplier}</TableCell>
                      <TableCell><Badge variant="outline">{d.receivedQty}/{d.expectedQty}</Badge></TableCell>
                      <TableCell className="font-mono">{d.deliveryTime}</TableCell>
                      <TableCell className={cn("font-mono", tempWarning && "text-rose-600 font-bold")}>{d.temperature} {tempWarning && <AlertTriangle className="h-3 w-3 inline text-rose-500" />}</TableCell>
                      <TableCell><Badge className={statusColor(d.qualityCheck)}>{d.qualityCheck}</Badge></TableCell>
                      <TableCell><Badge className={statusColor(d.status)}>{d.status}</Badge></TableCell>
                      <TableCell>
                        <RowActionsMenu
                          onView={() => setSelected(d)}
                          onPrint={() => handlePrint(d)}
                          extraActions={[
                            { label: "فحص مطابق", icon: <CheckCircle2 className="h-4 w-4 text-emerald-500" />, onClick: () => handleInspect(d) },
                            { label: "محضر رفض", icon: <XCircle className="h-4 w-4 text-rose-500" />, onClick: () => handleReject(d), destructive: true },
                          ]}
                        />
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Detail Sheet */}
        <Sheet open={!!selected} onOpenChange={() => setSelected(null)}>
          <SheetContent side="left" className="w-[450px] sm:w-[520px]">
            <SheetHeader><SheetTitle className="text-right pt-4">تفاصيل التوريد {selected?.id}</SheetTitle></SheetHeader>
            {selected && (
              <ScrollArea className="h-[calc(100vh-120px)] mt-4" dir="ltr">
                <div className="space-y-3 px-1" dir="rtl">
                  {[
                    ["الأكاديمية", selected.academy], ["المورد", selected.supplier],
                    ["التاريخ", selected.date], ["نوع الوجبة", selected.mealType],
                    ["الكمية المتوقعة", selected.expectedQty.toString()],
                    ["الكمية المستلمة", selected.receivedQty.toString()],
                    ["وقت التسليم", selected.deliveryTime], ["الوقت المتوقع", selected.expectedTime],
                    ["درجة الحرارة", selected.temperature], ["حالة التغليف", selected.packaging],
                    ["الأصناف", selected.items],
                    ["الفاحص", selected.inspector], ["المستلم", selected.receivedBy],
                    ["نتيجة الفحص", selected.qualityCheck], ["الحالة", selected.status],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between border-b pb-2">
                      <span className="text-sm text-muted-foreground">{k}</span>
                      <span className="text-sm font-medium">{v}</span>
                    </div>
                  ))}
                  {selected.notes && (
                    <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-lg text-sm">
                      <AlertTriangle className="h-4 w-4 text-amber-500 inline me-1" />{selected.notes}
                    </div>
                  )}
                  <Separator />
                  <div className="flex gap-2 pt-2">
                    <Button size="sm" className="flex-1 gap-1" onClick={() => handleInspect(selected)}><CheckCircle2 className="h-4 w-4" /> مطابق</Button>
                    <Button size="sm" variant="destructive" className="flex-1 gap-1" onClick={() => handleReject(selected)}><XCircle className="h-4 w-4" /> محضر رفض</Button>
                    <Button size="sm" variant="outline" className="gap-1" onClick={() => handlePrint(selected)}><Printer className="h-4 w-4" /></Button>
                  </div>
                </div>
              </ScrollArea>
            )}
          </SheetContent>
        </Sheet>

        {/* New Delivery Dialog - 2 Tabs: Reception + Inspection */}
        <Dialog open={showNew} onOpenChange={setShowNew}>
          <DialogContent className="max-w-2xl" dir="rtl">
            <DialogHeader className="dialog-header-brand"><DialogTitle className="flex items-center gap-2"><ClipboardList className="h-5 w-5" /> تسجيل استلام وجبات</DialogTitle></DialogHeader>
            <Tabs defaultValue="receive" className="w-full" dir="rtl">
              <TabsList className="grid grid-cols-2 w-full mb-3">
                <TabsTrigger value="receive" className="gap-1.5 text-xs"><Truck className="h-3.5 w-3.5" /> بيانات الاستلام</TabsTrigger>
                <TabsTrigger value="inspect" className="gap-1.5 text-xs"><ShieldIcon className="h-3.5 w-3.5" /> الفحص والجودة</TabsTrigger>
              </TabsList>

              {/* Tab 1: Reception Data */}
              <TabsContent value="receive">
                <ScrollArea className="max-h-[55vh]" dir="ltr">
                  <div className="space-y-3 p-1" dir="rtl">
                    <div className="p-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 text-xs text-muted-foreground flex items-center gap-2">
                      <ClipboardList className="h-4 w-4 text-blue-500 shrink-0" />
                      يجب إنشاء طلب احتياج معتمد ومؤكد من المورد قبل تسجيل الاستلام
                      <Button size="sm" variant="link" className="h-auto p-0 text-xs text-blue-600" onClick={() => { setShowNew(false); navigate("/academies/meals/needs") }}>
                        طلبات الاحتياج ←
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div><Label>رقم طلب الاحتياج</Label>
                        <Select><SelectTrigger><SelectValue placeholder="ربط بطلب احتياج" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="MNR-001">MNR-001 — 2026-03-16 (226 وجبة)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div><Label>الأكاديمية</Label>
                        <Select><SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                          <SelectContent><SelectItem value="أكاديمية البنين">أكاديمية البنين</SelectItem><SelectItem value="أكاديمية البنات">أكاديمية البنات</SelectItem></SelectContent>
                        </Select>
                      </div>
                      <div><Label>المورد</Label><Input defaultValue="شركة الغذاء المتكامل" /></div>
                      <div><Label>التاريخ</Label><Input type="date" defaultValue="2026-03-16" /></div>
                      <div><Label>وقت التسليم الفعلي</Label><Input type="time" /></div>
                      <div><Label>الوقت المتوقع</Label><Input type="time" defaultValue="11:30" /></div>
                      <div><Label>الكمية المتوقعة</Label><Input type="number" placeholder="120" /></div>
                      <div><Label>الكمية المستلمة</Label><Input type="number" placeholder="120" /></div>
                    </div>
                    <div><Label>الأصناف</Label><Input placeholder="أرز بالدجاج، سلطة، عصير، فاكهة..." /></div>
                    <div className="grid grid-cols-2 gap-3">
                      <div><Label>المستلم</Label><Input placeholder="اسم المستلم" /></div>
                      <div><Label>ممثل المورد</Label><Input placeholder="اسم ممثل المورد" /></div>
                    </div>
                    <div><Label>ملاحظات الاستلام</Label><Textarea placeholder="أي ملاحظات على عملية التسليم..." /></div>
                  </div>
                </ScrollArea>
              </TabsContent>

              {/* Tab 2: Inspection & Quality */}
              <TabsContent value="inspect">
                <ScrollArea className="max-h-[55vh]" dir="ltr">
                  <div className="space-y-3 p-1" dir="rtl">
                    <div className="grid grid-cols-2 gap-3">
                      <div><Label>درجة الحرارة (°C)</Label><Input placeholder="65" type="number" /></div>
                      <div><Label>حالة التغليف</Label>
                        <Select><SelectTrigger><SelectValue placeholder="الحالة" /></SelectTrigger>
                          <SelectContent><SelectItem value="جيد">جيد</SelectItem><SelectItem value="مقبول">مقبول</SelectItem><SelectItem value="مرفوض">مرفوض</SelectItem></SelectContent>
                        </Select>
                      </div>
                      <div><Label>نتيجة الفحص</Label>
                        <Select><SelectTrigger><SelectValue placeholder="النتيجة" /></SelectTrigger>
                          <SelectContent><SelectItem value="مطابق">مطابق</SelectItem><SelectItem value="ملاحظات بسيطة">ملاحظات بسيطة</SelectItem><SelectItem value="مرفوض">مرفوض</SelectItem></SelectContent>
                        </Select>
                      </div>
                      <div><Label>الفاحص</Label><Input placeholder="اسم الفاحص" /></div>
                    </div>

                    <Separator />
                    <div className="flex items-center gap-2 text-sm font-semibold text-foreground"><ShieldIcon className="h-4 w-4 text-primary" /> نقاط فحص HACCP</div>

                    <div className="space-y-2">
                      {[
                        { point: "درجة حرارة الطعام ≥ 63°C", field: "temp" },
                        { point: "سلامة التعبئة والتغليف", field: "pack" },
                        { point: "نظافة مركبة النقل", field: "vehicle" },
                        { point: "ملصقات الصلاحية واضحة", field: "labels" },
                        { point: "مظهر وطعم ورائحة الطعام", field: "sensory" },
                      ].map(p => (
                        <div key={p.field} className="flex items-center justify-between p-2.5 rounded-lg border bg-muted/30">
                          <span className="text-sm">{p.point}</span>
                          <Select>
                            <SelectTrigger className="w-[120px] h-8 text-xs"><SelectValue placeholder="النتيجة" /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="مطابق">✅ مطابق</SelectItem>
                              <SelectItem value="ملاحظة">⚠️ ملاحظة</SelectItem>
                              <SelectItem value="مخالف">❌ مخالف</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      ))}
                    </div>

                    <div><Label>ملاحظات الفحص</Label><Textarea placeholder="تفاصيل إضافية عن الفحص..." /></div>
                  </div>
                </ScrollArea>
              </TabsContent>
            </Tabs>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowNew(false)}>إلغاء</Button>
              <Button onClick={() => { setShowNew(false); toast.success("تم تسجيل الاستلام بنجاح") }} className="gap-1"><CheckCircle2 className="h-4 w-4" /> حفظ وتأكيد</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <AIResultSheet open={showAiSheet} onOpenChange={setShowAiSheet} loading={aiLoading} result={aiResult} title="تحليل ذكي — استلام الوجبات" />
      </div>
    </Layout>
  )
}
