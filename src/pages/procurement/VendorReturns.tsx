import { useState, useMemo, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "@/components/ui/sonner"
import { supabase } from "@/integrations/supabase/client"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Plus, Search, Download, Printer, RotateCcw, Package, Truck, CheckCircle, Clock, AlertTriangle, XCircle, BarChart3, FileText, ArrowLeft, Brain, Loader2 } from "lucide-react"
import { formatCurrency } from "@/utils/assetHelpers"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts"
import { AIResultSheet } from "@/components/events/AIResultSheet"

const COLORS = ["hsl(var(--primary))", "hsl(var(--success))", "hsl(var(--warning))", "hsl(var(--destructive))", "hsl(var(--muted-foreground))"]

export default function VendorReturns() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [filterType, setFilterType] = useState("all")
  const [filterVendor, setFilterVendor] = useState("all")
  const [showForm, setShowForm] = useState(false)
  const [activeTab, setActiveTab] = useState("records")
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [showAiSheet, setShowAiSheet] = useState(false)

  const [form, setForm] = useState({
    poNumber: "", vendor: "", itemName: "", quantity: 1, unitPrice: 0, reason: "", returnType: "", notes: ""
  })

  // Fetch from DB
  const { data: records = [], isLoading } = useQuery({
    queryKey: ["vendor-returns"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vendor_returns")
        .select("*")
        .order("created_at", { ascending: false })
      if (error) throw error
      return data || []
    }
  })

  const vendors = useMemo(() => Array.from(new Set(records.map((r: any) => r.vendor))), [records])

  const filtered = useMemo(() => {
    let list = [...records]
    if (search) list = list.filter((r: any) => r.item_name?.includes(search) || r.rma_number?.includes(search) || r.vendor?.includes(search))
    if (filterStatus !== "all") list = list.filter((r: any) => r.status === filterStatus)
    if (filterType !== "all") list = list.filter((r: any) => r.return_type === filterType)
    if (filterVendor !== "all") list = list.filter((r: any) => r.vendor === filterVendor)
    return list
  }, [records, search, filterStatus, filterType, filterVendor])

  const stats = useMemo(() => ({
    total: records.length,
    inProgress: records.filter((r: any) => r.status !== "مكتمل" && r.status !== "مرفوض").length,
    completed: records.filter((r: any) => r.status === "مكتمل").length,
    totalValue: records.reduce((s: number, r: any) => s + (r.total_value || 0), 0),
    recoveredValue: records.filter((r: any) => r.status === "مكتمل").reduce((s: number, r: any) => s + (r.total_value || 0), 0),
  }), [records])

  const chartByType = useMemo(() => {
    const map: Record<string, number> = {}
    records.forEach((r: any) => { map[r.return_type] = (map[r.return_type] || 0) + 1 })
    return Object.entries(map).map(([name, value]) => ({ name, value }))
  }, [records])

  const chartByStatus = useMemo(() => {
    const map: Record<string, number> = {}
    records.forEach((r: any) => { map[r.status] = (map[r.status] || 0) + 1 })
    return Object.entries(map).map(([name, value]) => ({ name, value }))
  }, [records])

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (newRecord: any) => {
      const { error } = await supabase.from("vendor_returns").insert(newRecord)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vendor-returns"] })
      setShowForm(false)
      setForm({ poNumber: "", vendor: "", itemName: "", quantity: 1, unitPrice: 0, reason: "", returnType: "", notes: "" })
      toast.success("تم إنشاء طلب الإرجاع بنجاح")
    },
    onError: () => toast.error("فشل في حفظ الطلب")
  })

  // Status update mutation
  const statusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("vendor_returns").update({ status }).eq("id", id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vendor-returns"] })
      toast.success("تم تحديث الحالة")
    }
  })

  const handleSubmit = () => {
    if (!form.itemName || !form.vendor) {
      toast.error("يرجى تعبئة جميع الحقول المطلوبة")
      return
    }
    const rmaNumber = `RMA-${new Date().getFullYear()}-${String(records.length + 1).padStart(3, "0")}`
    createMutation.mutate({
      rma_number: rmaNumber,
      po_number: form.poNumber,
      vendor: form.vendor,
      item_name: form.itemName,
      quantity: form.quantity,
      unit_price: form.unitPrice,
      total_value: form.quantity * form.unitPrice,
      reason: form.reason,
      return_type: form.returnType || "استبدال",
      notes: form.notes,
      status: "قيد المعالجة"
    })
  }

  const getStatusBadge = (status: string) => {
    const map: Record<string, { icon: typeof CheckCircle; className: string }> = {
      "قيد المعالجة": { icon: Clock, className: "bg-amber-100 text-amber-700 border-amber-200" },
      "تم الشحن": { icon: Truck, className: "bg-blue-100 text-blue-700 border-blue-200" },
      "مستلم عند المورد": { icon: Package, className: "bg-purple-100 text-purple-700 border-purple-200" },
      "مكتمل": { icon: CheckCircle, className: "bg-emerald-100 text-emerald-700 border-emerald-200" },
      "مرفوض": { icon: XCircle, className: "bg-red-100 text-red-700 border-red-200" },
    }
    const config = map[status] || { icon: Clock, className: "bg-slate-100 text-slate-600" }
    const Icon = config.icon
    return <Badge className={config.className}><Icon className="h-3 w-3 ml-1" />{status}</Badge>
  }

  const exportCsv = () => {
    const headers = ["رقم RMA", "أمر الشراء", "المورد", "الصنف", "الكمية", "القيمة", "السبب", "النوع", "الحالة"]
    const rows = filtered.map((r: any) => [r.rma_number, r.po_number, r.vendor, r.item_name, r.quantity, r.total_value, r.reason, r.return_type, r.status])
    const bom = "\uFEFF"
    const csv = bom + [headers.join(","), ...rows.map((r: any) => r.map((v: any) => `"${v}"`).join(","))].join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url; link.download = "vendor-returns.csv"; link.click()
    URL.revokeObjectURL(url)
    toast.success("تم تصدير البيانات")
  }

  // AI Analysis
  const handleAI = useCallback(async () => {
    setAiLoading(true)
    try {
      const context = records.map((r: any) =>
        `${r.rma_number}: ${r.item_name} | المورد: ${r.vendor} | النوع: ${r.return_type} | القيمة: ${r.total_value} | الحالة: ${r.status} | السبب: ${r.reason}`
      ).join("\n")

      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/procurement-ai`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          prompt: "حلل بيانات مرتجعات الموردين وقدم:\n1) ملخص تنفيذي\n2) تحليل أسباب الإرجاع الأكثر تكراراً\n3) تقييم أداء الموردين بناءً على معدل المرتجعات\n4) القيمة المالية المستردة والمعلقة\n5) توصيات لتقليل المرتجعات مستقبلاً",
          context,
          type: "returns"
        }),
      })
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}))
        toast.error(err.error || "خطأ في التحليل")
        setAiLoading(false)
        return
      }
      const reader = resp.body?.getReader()
      if (!reader) return
      const decoder = new TextDecoder()
      let buffer = ""
      let result = ""
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        let idx: number
        while ((idx = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, idx)
          buffer = buffer.slice(idx + 1)
          if (line.endsWith("\r")) line = line.slice(0, -1)
          if (!line.startsWith("data: ")) continue
          const json = line.slice(6).trim()
          if (json === "[DONE]") break
          try {
            const parsed = JSON.parse(json)
            const content = parsed.choices?.[0]?.delta?.content
            if (content) { result += content; setAiResult(result) }
          } catch { buffer = line + "\n" + buffer; break }
        }
      }
      setShowAiSheet(true)
    } catch {
      toast.error("فشل في الاتصال بالذكاء الاصطناعي")
    }
    setAiLoading(false)
  }, [records])

  return (
    <Layout title="مرتجعات الموردين (RMA)" subtitle="إدارة دورة إرجاع المواد والتعويضات">
      <div className="space-y-6">
        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[
            { label: "إجمالي الطلبات", value: stats.total, icon: FileText, color: "text-primary" },
            { label: "قيد المعالجة", value: stats.inProgress, icon: Clock, color: "text-amber-600" },
            { label: "مكتملة", value: stats.completed, icon: CheckCircle, color: "text-emerald-600" },
            { label: "إجمالي قيمة المرتجعات", value: formatCurrency(stats.totalValue), icon: Package, color: "text-blue-600" },
            { label: "القيمة المستردة", value: formatCurrency(stats.recoveredValue), icon: ArrowLeft, color: "text-emerald-600" },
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
                <Input placeholder="بحث بالصنف أو الرقم أو المورد..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9 h-9" />
              </div>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-[140px] h-9"><SelectValue placeholder="الحالة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الحالات</SelectItem>
                  <SelectItem value="قيد المعالجة">قيد المعالجة</SelectItem>
                  <SelectItem value="تم الشحن">تم الشحن</SelectItem>
                  <SelectItem value="مستلم عند المورد">مستلم عند المورد</SelectItem>
                  <SelectItem value="مكتمل">مكتمل</SelectItem>
                  <SelectItem value="مرفوض">مرفوض</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-[130px] h-9"><SelectValue placeholder="النوع" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الأنواع</SelectItem>
                  <SelectItem value="استبدال">استبدال</SelectItem>
                  <SelectItem value="استرداد مالي">استرداد مالي</SelectItem>
                  <SelectItem value="إصلاح">إصلاح</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterVendor} onValueChange={setFilterVendor}>
                <SelectTrigger className="w-[160px] h-9"><SelectValue placeholder="المورد" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الموردين</SelectItem>
                  {vendors.map((v: any) => <SelectItem key={v} value={v}>{v.length > 20 ? v.substring(0, 20) + "…" : v}</SelectItem>)}
                </SelectContent>
              </Select>
              {(search || filterStatus !== "all" || filterType !== "all" || filterVendor !== "all") && (
                <Button variant="ghost" size="sm" onClick={() => { setSearch(""); setFilterStatus("all"); setFilterType("all"); setFilterVendor("all") }}>
                  <RotateCcw className="h-3.5 w-3.5 ml-1" />مسح
                </Button>
              )}
              <div className="flex items-center gap-2 mr-auto">
                <Button variant="outline" size="sm" onClick={() => handleAI()} disabled={aiLoading}>
                  {aiLoading ? <Loader2 className="h-3.5 w-3.5 ml-1 animate-spin" /> : <Brain className="h-3.5 w-3.5 ml-1" />}
                  تحليل ذكي
                </Button>
                <Button variant="outline" size="sm" onClick={exportCsv}><Download className="h-3.5 w-3.5 ml-1" />تصدير</Button>
                <Button variant="outline" size="sm" onClick={() => window.print()}><Printer className="h-3.5 w-3.5 ml-1" />طباعة</Button>
                <Button size="sm" onClick={() => setShowForm(true)}><Plus className="h-4 w-4 ml-1" />طلب إرجاع جديد</Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid grid-cols-2 w-[300px]">
            <TabsTrigger value="records"><FileText className="h-3.5 w-3.5 ml-1" />السجلات</TabsTrigger>
            <TabsTrigger value="analytics"><BarChart3 className="h-3.5 w-3.5 ml-1" />التحليلات</TabsTrigger>
          </TabsList>

          <TabsContent value="records" className="mt-4">
            <Card className="shadow-sm">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead>رقم RMA</TableHead>
                      <TableHead>المورد</TableHead>
                      <TableHead>الصنف</TableHead>
                      <TableHead>الكمية</TableHead>
                      <TableHead>القيمة</TableHead>
                      <TableHead>السبب</TableHead>
                      <TableHead>النوع</TableHead>
                      <TableHead>الحالة</TableHead>
                      <TableHead>إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      <TableRow><TableCell colSpan={9} className="text-center py-12 text-muted-foreground">جاري التحميل...</TableCell></TableRow>
                    ) : filtered.length === 0 ? (
                      <TableRow><TableCell colSpan={9} className="text-center py-12 text-muted-foreground">لا توجد سجلات مرتجعات</TableCell></TableRow>
                    ) : filtered.map((r: any) => (
                      <TableRow key={r.id}>
                        <TableCell>
                          <div>
                            <p className="font-mono text-xs font-semibold">{r.rma_number}</p>
                            <p className="text-[10px] text-muted-foreground">{r.po_number}</p>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm">{r.vendor}</TableCell>
                        <TableCell className="text-sm font-medium">{r.item_name}</TableCell>
                        <TableCell className="text-sm tabular-nums">{r.quantity}</TableCell>
                        <TableCell className="font-mono text-sm">{formatCurrency(r.total_value)}</TableCell>
                        <TableCell className="text-[11px] max-w-[150px] truncate">{r.reason}</TableCell>
                        <TableCell><Badge variant="outline" className="text-[10px]">{r.return_type}</Badge></TableCell>
                        <TableCell>{getStatusBadge(r.status)}</TableCell>
                        <TableCell>
                          <Select value="" onValueChange={v => statusMutation.mutate({ id: r.id, status: v })}>
                            <SelectTrigger className="h-7 w-[110px] text-[11px]"><SelectValue placeholder="تحديث" /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="تم الشحن">تم الشحن</SelectItem>
                              <SelectItem value="مستلم عند المورد">مستلم عند المورد</SelectItem>
                              <SelectItem value="مكتمل">مكتمل</SelectItem>
                              <SelectItem value="مرفوض">مرفوض</SelectItem>
                            </SelectContent>
                          </Select>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics" className="mt-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <Card className="shadow-sm">
                <CardHeader className="pb-2"><CardTitle className="text-sm">المرتجعات حسب النوع</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie data={chartByType} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                        {chartByType.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
              <Card className="shadow-sm">
                <CardHeader className="pb-2"><CardTitle className="text-sm">المرتجعات حسب الحالة</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={chartByStatus}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                        {chartByStatus.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        {/* New RMA Dialog */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-lg" dir="rtl">
            <DialogHeader>
              <DialogTitle>طلب إرجاع جديد (RMA)</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>رقم أمر الشراء</Label>
                  <Input value={form.poNumber} onChange={e => setForm(prev => ({ ...prev, poNumber: e.target.value }))} placeholder="PO-2026-XXX" />
                </div>
                <div>
                  <Label>المورد</Label>
                  <Input value={form.vendor} onChange={e => setForm(prev => ({ ...prev, vendor: e.target.value }))} placeholder="اسم المورد" />
                </div>
              </div>
              <div>
                <Label>اسم الصنف</Label>
                <Input value={form.itemName} onChange={e => setForm(prev => ({ ...prev, itemName: e.target.value }))} placeholder="اسم المادة أو الصنف" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>الكمية</Label>
                  <Input type="number" min={1} value={form.quantity} onChange={e => setForm(prev => ({ ...prev, quantity: +e.target.value }))} />
                </div>
                <div>
                  <Label>سعر الوحدة</Label>
                  <Input type="number" value={form.unitPrice} onChange={e => setForm(prev => ({ ...prev, unitPrice: +e.target.value }))} />
                </div>
              </div>
              {form.quantity > 0 && form.unitPrice > 0 && (
                <div className="p-2 rounded-lg bg-muted/50 text-sm text-center font-semibold">
                  إجمالي القيمة: {formatCurrency(form.quantity * form.unitPrice)}
                </div>
              )}
              <div>
                <Label>نوع الإرجاع</Label>
                <Select value={form.returnType} onValueChange={v => setForm(prev => ({ ...prev, returnType: v }))}>
                  <SelectTrigger><SelectValue placeholder="اختر النوع" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="استبدال">استبدال</SelectItem>
                    <SelectItem value="استرداد مالي">استرداد مالي</SelectItem>
                    <SelectItem value="إصلاح">إصلاح</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>سبب الإرجاع</Label>
                <Textarea value={form.reason} onChange={e => setForm(prev => ({ ...prev, reason: e.target.value }))} rows={2} placeholder="عيب تصنيع / عدم مطابقة / تلف..." />
              </div>
              <div>
                <Label>ملاحظات</Label>
                <Textarea value={form.notes} onChange={e => setForm(prev => ({ ...prev, notes: e.target.value }))} rows={2} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowForm(false)}>إلغاء</Button>
              <Button onClick={handleSubmit} disabled={createMutation.isPending}>
                {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin ml-1" /> : null}
                إنشاء طلب الإرجاع
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* AI Result Sheet */}
        <AIResultSheet open={showAiSheet} onOpenChange={setShowAiSheet} result={aiResult} title="تحليل مرتجعات الموردين" loading={aiLoading} />
      </div>
    </Layout>
  )
}
