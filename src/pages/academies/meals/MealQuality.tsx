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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"
import { toast } from "@/components/ui/sonner"
import { StatCard } from "@/components/StatCard"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { AIResultSheet } from "@/components/events/AIResultSheet"
import { supabase } from "@/integrations/supabase/client"
import { useAcademyMealDeliveries } from "@/hooks/useAcademyMeals"
import {
  ShieldCheck, CheckCircle2, XCircle, Thermometer, AlertTriangle, Search,
  Sparkles, Calendar as CalendarIcon, Package, ClipboardCheck, Eye, Printer
} from "lucide-react"

// ─── Workflow ───
const qualityWorkflow = [
  { key: "receive", label: "استلام الشحنة", responsible: "المستلم" },
  { key: "temp", label: "قياس الحرارة", responsible: "مسؤول الجودة" },
  { key: "visual", label: "فحص بصري", responsible: "مسؤول الجودة" },
  { key: "packaging", label: "فحص التغليف", responsible: "مسؤول الجودة" },
  { key: "quantity", label: "مطابقة الكمية", responsible: "مسؤول الجودة" },
  { key: "decision", label: "القرار (قبول/رفض)", responsible: "المشرف" },
]

type InspectionRecord = {
  id: string; date: string; academy: string; supplier: string
  mealType: string; temperature: number; tempStatus: string
  packaging: string; hygiene: string; quantityMatch: boolean
  expectedQty: number; receivedQty: number; inspector: string
  result: string; notes: string; haccpPoints: { point: string; status: string }[]
  dbId?: string
}

const resultColor = (s: string) => {
  const map: Record<string, string> = {
    "مطابق": "bg-emerald-100 text-emerald-700", "ممتاز": "bg-emerald-100 text-emerald-700",
    "ملاحظات": "bg-amber-100 text-amber-700", "مقبول": "bg-amber-100 text-amber-700", "جيد": "bg-emerald-100 text-emerald-700",
    "غير مطابق": "bg-rose-100 text-rose-700", "مرفوض": "bg-rose-100 text-rose-700",
  }
  return map[s] || "bg-muted text-muted-foreground"
}

export default function MealQuality() {
  const { deliveries, updateDelivery } = useAcademyMealDeliveries()

  const inspections: InspectionRecord[] = useMemo(() => deliveries.map((d, idx) => {
    const temp = parseFloat(d.temperature || "0")
    const tempOk = temp >= 63
    const qtyMatch = (d.received_qty || 0) >= (d.expected_qty || 0)
    const qualityOk = d.quality_check === "مطابق" || d.quality_check === "جيد"
    const result = d.status === "مرفوض" ? "مرفوض" : (!tempOk || !qtyMatch || !qualityOk) ? "ملاحظات" : "مطابق"
    return {
      id: `QI-${String(idx + 1).padStart(3, "0")}`,
      dbId: d.id,
      date: d.date,
      academy: d.academy,
      supplier: d.supplier || "",
      mealType: d.meal_type || "غداء",
      temperature: temp,
      tempStatus: tempOk ? "مطابق" : "غير مطابق",
      packaging: d.packaging || "جيد",
      hygiene: d.quality_check || "جيد",
      quantityMatch: qtyMatch,
      expectedQty: d.expected_qty || 0,
      receivedQty: d.received_qty || 0,
      inspector: d.inspector || "",
      result,
      notes: d.notes || "",
      haccpPoints: [
        { point: "درجة الحرارة ≥63°C", status: tempOk ? "مطابق" : "غير مطابق" },
        { point: "نظافة العبوات", status: d.quality_check === "مطابق" ? "مطابق" : "مقبول" },
        { point: "سلامة التغليف", status: d.packaging === "جيد" ? "مطابق" : d.packaging === "مقبول" ? "مقبول" : "غير مطابق" },
        { point: "مطابقة الكمية", status: qtyMatch ? "مطابق" : "غير مطابق" },
      ],
    }
  }), [deliveries])

  const [search, setSearch] = useState("")
  const [filterAcademy, setFilterAcademy] = useState("all")
  const [filterResult, setFilterResult] = useState("all")
  const [selected, setSelected] = useState<InspectionRecord | null>(null)
  const [showNew, setShowNew] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [showAiSheet, setShowAiSheet] = useState(false)

  const handleApprove = (i: InspectionRecord) => {
    if (i.dbId) updateDelivery.mutate({ id: i.dbId, quality_check: "مطابق", status: "مُستلم" })
    toast.success(`تم اعتماد فحص ${i.id} كمطابق`)
  }

  const handleReject = (i: InspectionRecord) => {
    if (i.dbId) updateDelivery.mutate({ id: i.dbId, quality_check: "مرفوض", status: "مرفوض" })
    toast.success(`تم رفض التوريد ${i.id} — يجب إنشاء محضر رفض`)
  }

  const handleAI = async () => {
    setAiLoading(true); setShowAiSheet(true)
    try {
      const { data, error } = await supabase.functions.invoke("academy-meals-ai", {
        body: { type: "quality_analysis", context: { inspections } }
      })
      if (error) { toast.error("حدث خطأ"); setAiResult("فشل"); return }
      setAiResult(data?.analysis || "لا توجد نتائج")
    } catch { toast.error("فشل الاتصال"); setAiResult("فشل") }
    finally { setAiLoading(false) }
  }

  const handlePrint = (i: InspectionRecord) => {
    const html = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>تقرير فحص الجودة - ${i.id}</title>
    <style>body{font-family:'Segoe UI',Tahoma,sans-serif;padding:40px;direction:rtl}
    h1{color:#1a5632;border-bottom:3px solid #d4af37;padding-bottom:10px}
    table{width:100%;border-collapse:collapse;margin-top:20px}
    th,td{border:1px solid #ddd;padding:10px;text-align:right}
    th{background:#f0f9f0;font-weight:bold}
    .header{display:flex;justify-content:space-between;align-items:center}
    .logo{font-size:24px;font-weight:bold;color:#1a5632}
    .form-code{background:#f0f9f0;padding:4px 12px;border-radius:4px;font-size:12px;color:#1a5632}
    .pass{color:#059669;font-weight:bold} .fail{color:#dc2626;font-weight:bold}
    @media print{body{padding:20px}}</style></head>
    <body>
    <div class="header"><span class="logo">جمعية أبناء الخيرية</span><div><span class="form-code">AC-ML-02</span></div></div>
    <h1>تقرير فحص الجودة HACCP - ${i.id}</h1>
    <table>
    <tr><th>الأكاديمية</th><td>${i.academy}</td><th>التاريخ</th><td>${i.date}</td></tr>
    <tr><th>المورد</th><td>${i.supplier}</td><th>الفاحص</th><td>${i.inspector}</td></tr>
    <tr><th>الحرارة</th><td class="${i.temperature >= 63 ? 'pass' : 'fail'}">${i.temperature}°C</td><th>النتيجة</th><td>${i.result}</td></tr>
    </table>
    <h3 style="margin-top:20px;color:#1a5632">نقاط المراقبة HACCP</h3>
    <table><tr><th>نقطة المراقبة</th><th>النتيجة</th></tr>
    ${i.haccpPoints.map(p => `<tr><td>${p.point}</td><td class="${p.status === 'مطابق' ? 'pass' : 'fail'}">${p.status}</td></tr>`).join("")}
    </table>
    ${i.notes ? `<div style="background:#fef3c7;border:1px solid #f59e0b;border-radius:8px;padding:12px;margin-top:15px"><strong>ملاحظات:</strong> ${i.notes}</div>` : ""}
    </body></html>`
    const w = window.open("", "_blank")
    if (w) { w.document.write(html); w.document.close(); w.print() }
  }

  const filtered = useMemo(() => inspections.filter(i => {
    if (search && !i.academy.includes(search) && !i.id.includes(search)) return false
    if (filterAcademy !== "all" && i.academy !== filterAcademy) return false
    if (filterResult !== "all" && i.result !== filterResult) return false
    return true
  }), [inspections, search, filterAcademy, filterResult])

  const stats = useMemo(() => {
    const total = inspections.length
    const passed = inspections.filter(i => i.result === "مطابق").length
    const withNotes = inspections.filter(i => i.result === "ملاحظات").length
    const rejected = inspections.filter(i => i.result === "مرفوض").length
    return { total, passed, withNotes, rejected, compliance: total > 0 ? Math.round((passed / total) * 100) : 0 }
  }, [inspections])

  return (
    <Layout title="فحص جودة الوجبات" subtitle="فحص سلامة الغذاء وفق معايير HACCP">
      <div className="space-y-5" dir="rtl">
        <WorkflowMapButton title="خريطة تدفق فحص الجودة (AC-ML-02)" stages={qualityWorkflow} />

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard title="عمليات الفحص" value={stats.total} icon={ShieldCheck} variant="sky" subtitle="اليوم" unit="فحص" />
          <StatCard title="مطابق" value={stats.passed} icon={CheckCircle2} variant="emerald" subtitle="اجتاز الفحص" unit="عملية" />
          <StatCard title="ملاحظات" value={stats.withNotes} icon={AlertTriangle} variant="amber" subtitle="تحتاج متابعة" unit="عملية" />
          <StatCard title="نسبة المطابقة" value={`${stats.compliance}%`} icon={ClipboardCheck} variant="green" subtitle="HACCP Compliance" />
        </div>

        {/* Filters */}
        <Card className="shadow-sm">
          <CardContent className="py-3 px-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[160px]">
                <Search className="absolute right-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9 h-9 text-sm" />
              </div>
              <Select value={filterAcademy} onValueChange={setFilterAcademy}>
                <SelectTrigger className="w-[150px] h-9 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="all">جميع الأكاديميات</SelectItem><SelectItem value="أكاديمية البنين">البنين</SelectItem><SelectItem value="أكاديمية البنات">البنات</SelectItem></SelectContent>
              </Select>
              <Select value={filterResult} onValueChange={setFilterResult}>
                <SelectTrigger className="w-[120px] h-9 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="all">الكل</SelectItem><SelectItem value="مطابق">مطابق</SelectItem><SelectItem value="ملاحظات">ملاحظات</SelectItem><SelectItem value="مرفوض">مرفوض</SelectItem></SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Table */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle className="text-base flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary" /> فحص جودة وسلامة الوجبات (HACCP)</CardTitle>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={handleAI} disabled={aiLoading} className="gap-1"><Sparkles className="h-3.5 w-3.5" /> تحليل ذكي</Button>
                <Button size="sm" onClick={() => setShowNew(true)} className="gap-1">+ فحص جديد</Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader><TableRow>
                <TableHead>الرقم</TableHead><TableHead>الأكاديمية</TableHead><TableHead>الحرارة</TableHead><TableHead>التغليف</TableHead>
                <TableHead>النظافة</TableHead><TableHead>الكمية</TableHead><TableHead>الفاحص</TableHead><TableHead>النتيجة</TableHead><TableHead>إجراءات</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {filtered.map(i => (
                  <TableRow key={i.id}>
                    <TableCell className="font-mono text-xs">{i.id}</TableCell>
                    <TableCell className="font-medium">{i.academy}</TableCell>
                    <TableCell className={cn("font-mono", i.temperature < 63 && "text-rose-600 font-bold")}>{i.temperature}°C {i.temperature < 63 && <AlertTriangle className="h-3 w-3 inline" />}</TableCell>
                    <TableCell><Badge className={resultColor(i.packaging)}>{i.packaging}</Badge></TableCell>
                    <TableCell><Badge className={resultColor(i.hygiene)}>{i.hygiene}</Badge></TableCell>
                    <TableCell><Badge variant={i.quantityMatch ? "outline" : "destructive"}>{i.receivedQty}/{i.expectedQty}</Badge></TableCell>
                    <TableCell>{i.inspector}</TableCell>
                    <TableCell><Badge className={resultColor(i.result)}>{i.result}</Badge></TableCell>
                    <TableCell>
                      <RowActionsMenu
                        onView={() => setSelected(i)}
                        onPrint={() => handlePrint(i)}
                        extraActions={[
                          { label: "اعتماد مطابق", icon: <CheckCircle2 className="h-4 w-4 text-emerald-500" />, onClick: () => handleApprove(i) },
                          { label: "رفض", icon: <XCircle className="h-4 w-4 text-rose-500" />, onClick: () => handleReject(i), destructive: true },
                        ]}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {/* HACCP Control Points Reference */}
            <div className="mt-4 grid grid-cols-2 gap-3">
              {[
                "قياس درجة الحرارة عند الاستلام (≥63°C للأطعمة الساخنة)",
                "فحص النظافة والتغليف والعبوات",
                "مطابقة الكمية المستلمة للطلب",
                "إنشاء محضر رفض عند عدم المطابقة",
              ].map((c, idx) => (
                <div key={idx} className="flex items-center gap-2 p-2 rounded-lg bg-muted/30">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  <span className="text-xs">{c}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>


        {/* Detail Sheet */}
        <Sheet open={!!selected} onOpenChange={() => setSelected(null)}>
          <SheetContent side="left" className="w-[450px] sm:w-[520px]">
            <SheetHeader><SheetTitle className="text-right pt-4">تقرير فحص {selected?.id}</SheetTitle></SheetHeader>
            {selected && (
              <ScrollArea className="h-[calc(100vh-120px)] mt-4" dir="ltr">
                <div className="space-y-3 px-1" dir="rtl">
                  {[
                    ["الأكاديمية", selected.academy], ["المورد", selected.supplier],
                    ["التاريخ", selected.date], ["نوع الوجبة", selected.mealType],
                    ["درجة الحرارة", `${selected.temperature}°C`],
                    ["حالة التغليف", selected.packaging], ["النظافة", selected.hygiene],
                    ["الكمية", `${selected.receivedQty}/${selected.expectedQty}`],
                    ["الفاحص", selected.inspector], ["النتيجة", selected.result],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between border-b pb-2">
                      <span className="text-sm text-muted-foreground">{k}</span>
                      <span className="text-sm font-medium">{v}</span>
                    </div>
                  ))}
                  <div className="mt-3">
                    <p className="text-xs font-bold text-muted-foreground mb-2">نقاط المراقبة HACCP</p>
                    {selected.haccpPoints.map((p, idx) => (
                      <div key={idx} className="flex justify-between items-center py-1.5 border-b">
                        <span className="text-xs">{p.point}</span>
                        <Badge className={resultColor(p.status)} variant="secondary">{p.status}</Badge>
                      </div>
                    ))}
                  </div>
                  {selected.notes && (
                    <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-lg text-sm mt-2">
                      <AlertTriangle className="h-4 w-4 text-amber-500 inline me-1" />{selected.notes}
                    </div>
                  )}
                  <div className="flex gap-2 pt-3">
                    <Button size="sm" className="flex-1 gap-1" onClick={() => handleApprove(selected)}><CheckCircle2 className="h-4 w-4" /> مطابق</Button>
                    <Button size="sm" variant="destructive" className="flex-1 gap-1" onClick={() => handleReject(selected)}><XCircle className="h-4 w-4" /> رفض</Button>
                    <Button size="sm" variant="outline" className="gap-1" onClick={() => handlePrint(selected)}><Printer className="h-4 w-4" /></Button>
                  </div>
                </div>
              </ScrollArea>
            )}
          </SheetContent>
        </Sheet>

        {/* New Inspection Dialog */}
        <Dialog open={showNew} onOpenChange={setShowNew}>
          <DialogContent className="max-w-lg" dir="rtl">
            <DialogHeader className="dialog-header-brand"><DialogTitle>فحص جودة جديد</DialogTitle></DialogHeader>
            <ScrollArea className="max-h-[60vh]" dir="ltr">
              <div className="space-y-3 p-1" dir="rtl">
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>الأكاديمية</Label><Select><SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger><SelectContent><SelectItem value="أكاديمية البنين">البنين</SelectItem><SelectItem value="أكاديمية البنات">البنات</SelectItem></SelectContent></Select></div>
                  <div><Label>التاريخ</Label><Input type="date" defaultValue="2026-03-16" /></div>
                  <div><Label>درجة الحرارة (°C)</Label><Input type="number" placeholder="65" /></div>
                  <div><Label>حالة التغليف</Label><Select><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="جيد">جيد</SelectItem><SelectItem value="مقبول">مقبول</SelectItem><SelectItem value="مرفوض">مرفوض</SelectItem></SelectContent></Select></div>
                  <div><Label>النظافة</Label><Select><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="ممتاز">ممتاز</SelectItem><SelectItem value="جيد">جيد</SelectItem><SelectItem value="غير مطابق">غير مطابق</SelectItem></SelectContent></Select></div>
                  <div><Label>الفاحص</Label><Input placeholder="اسم الفاحص" /></div>
                </div>
                <div><Label>ملاحظات</Label><Textarea placeholder="ملاحظات الفحص..." /></div>
              </div>
            </ScrollArea>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowNew(false)}>إلغاء</Button>
              <Button onClick={() => { setShowNew(false); toast.success("تم تسجيل الفحص بنجاح") }}>حفظ</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <AIResultSheet open={showAiSheet} onOpenChange={setShowAiSheet} loading={aiLoading} result={aiResult} title="تحليل ذكي — جودة الوجبات HACCP" />
      </div>
    </Layout>
  )
}
