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
import { format } from "date-fns"
import { Plus, Search, FileText, TrendingUp, TrendingDown, BarChart3, Download, Printer, Brain, RotateCcw, CheckCircle, Clock, AlertTriangle, Sparkles, Loader2 } from "lucide-react"
import { formatCurrency } from "@/utils/assetHelpers"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts"
import { AIResultSheet } from "@/components/events/AIResultSheet"

const COLORS = ["hsl(var(--primary))", "hsl(var(--success))", "hsl(var(--warning))", "hsl(var(--destructive))"]
const methods = ["القيمة السوقية العادلة", "التكلفة الاستبدالية المهلكة", "القيمة الاستخدامية", "نموذج الدخل"]

export default function RevaluationPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [filterMethod, setFilterMethod] = useState("all")
  const [showForm, setShowForm] = useState(false)
  const [activeTab, setActiveTab] = useState("records")
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [showAiSheet, setShowAiSheet] = useState(false)

  // Fetch revaluations from DB
  const { data: records = [], isLoading } = useQuery({
    queryKey: ["asset-revaluations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("asset_revaluations")
        .select("*")
        .order("created_at", { ascending: false })
      if (error) throw error
      return data || []
    }
  })

  const { data: dbAssets = [] } = useQuery({
    queryKey: ["revaluation-assets"],
    queryFn: async () => {
      const { data } = await supabase.from("assets").select("id, name, asset_number, category, current_value, acquisition_cost").order("name")
      return data || []
    }
  })

  const [form, setForm] = useState({
    assetId: "", previousValue: 0, newValue: 0, method: "", appraiser: "", reason: "", notes: ""
  })

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (newRecord: any) => {
      const { error } = await supabase.from("asset_revaluations").insert(newRecord)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["asset-revaluations"] })
      setShowForm(false)
      setForm({ assetId: "", previousValue: 0, newValue: 0, method: "", appraiser: "", reason: "", notes: "" })
      toast.success("تم إضافة طلب إعادة التقييم بنجاح")
    },
    onError: () => toast.error("فشل في حفظ التقييم")
  })

  // Status update mutation
  const statusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("asset_revaluations").update({ status, approved_at: status === "معتمد" ? new Date().toISOString() : null }).eq("id", id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["asset-revaluations"] })
    }
  })

  const filtered = useMemo(() => {
    let list = [...records]
    if (search) list = list.filter((r: any) => r.asset_name?.includes(search) || r.asset_number?.includes(search))
    if (filterStatus !== "all") list = list.filter((r: any) => r.status === filterStatus)
    if (filterMethod !== "all") list = list.filter((r: any) => r.method === filterMethod)
    return list
  }, [records, search, filterStatus, filterMethod])

  const stats = useMemo(() => {
    const total = records.length
    const approved = records.filter((r: any) => r.status === "معتمد").length
    const pending = records.filter((r: any) => r.status === "معلق").length
    const totalIncrease = records.filter((r: any) => r.difference > 0).reduce((s: number, r: any) => s + r.difference, 0)
    const totalDecrease = records.filter((r: any) => r.difference < 0).reduce((s: number, r: any) => s + Math.abs(r.difference), 0)
    return { total, approved, pending, totalIncrease, totalDecrease }
  }, [records])

  const chartByMethod = useMemo(() => {
    const map: Record<string, number> = {}
    records.forEach((r: any) => { map[r.method] = (map[r.method] || 0) + 1 })
    return Object.entries(map).map(([name, value]) => ({ name: name.length > 15 ? name.substring(0, 15) + "…" : name, value }))
  }, [records])

  const chartByImpact = useMemo(() => [
    { name: "ارتفاع القيمة", value: stats.totalIncrease },
    { name: "انخفاض القيمة", value: stats.totalDecrease },
  ], [stats])

  const handleSubmit = () => {
    const selectedAsset = dbAssets.find((a: any) => a.id === form.assetId)
    if (!selectedAsset) {
      toast.error("يرجى اختيار أصل")
      return
    }
    createMutation.mutate({
      asset_id: form.assetId,
      asset_name: selectedAsset.name,
      asset_number: selectedAsset.asset_number,
      category: selectedAsset.category,
      previous_value: form.previousValue,
      new_value: form.newValue,
      difference: form.newValue - form.previousValue,
      method: form.method,
      appraiser: form.appraiser,
      reason: form.reason,
      notes: form.notes,
      status: "معلق"
    })
  }

  const handleApprove = (id: string) => {
    statusMutation.mutate({ id, status: "معتمد" })
    toast.success("تم اعتماد إعادة التقييم")
  }

  const handleReject = (id: string) => {
    statusMutation.mutate({ id, status: "مرفوض" })
    toast.error("تم رفض إعادة التقييم")
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "معتمد": return <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200"><CheckCircle className="h-3 w-3 ml-1" />{status}</Badge>
      case "معلق": return <Badge className="bg-amber-100 text-amber-700 border-amber-200"><Clock className="h-3 w-3 ml-1" />{status}</Badge>
      case "مرفوض": return <Badge className="bg-red-100 text-red-700 border-red-200"><AlertTriangle className="h-3 w-3 ml-1" />{status}</Badge>
      default: return <Badge variant="secondary">{status}</Badge>
    }
  }

  const exportCsv = () => {
    const headers = ["اسم الأصل", "رقم الأصل", "التصنيف", "القيمة السابقة", "القيمة الجديدة", "الفرق", "الطريقة", "المقيّم", "الحالة"]
    const rows = filtered.map((r: any) => [r.asset_name, r.asset_number, r.category, r.previous_value, r.new_value, r.difference, r.method, r.appraiser, r.status])
    const bom = "\uFEFF"
    const csv = bom + [headers.join(","), ...rows.map((r: any) => r.map((v: any) => `"${v}"`).join(","))].join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url; link.download = "revaluations.csv"; link.click()
    URL.revokeObjectURL(url)
    toast.success("تم تصدير البيانات")
  }

  // AI Analysis
  const handleAI = useCallback(async () => {
    setAiLoading(true)
    try {
      const context = records.map((r: any) =>
        `${r.asset_name}: قيمة سابقة ${r.previous_value} → جديدة ${r.new_value} (فرق: ${r.difference}) | الطريقة: ${r.method} | الحالة: ${r.status}`
      ).join("\n")

      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/fixed-assets-ai`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          prompt: "حلل سجلات إعادة تقييم الأصول وقدم:\n1) ملخص تنفيذي للوضع الحالي\n2) تحليل الأثر المالي على الميزانية\n3) مدى الالتزام بمعيار IAS 16\n4) توصيات لتحسين عملية التقييم\n5) المخاطر المحتملة",
          context,
          type: "revaluation"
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
    <Layout title="إعادة تقييم الأصول" subtitle="إعادة تقييم الأصول دورياً وفق معيار IAS 16">
      <div className="space-y-6">
        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[
            { label: "إجمالي التقييمات", value: stats.total, icon: FileText, color: "text-primary" },
            { label: "معتمدة", value: stats.approved, icon: CheckCircle, color: "text-emerald-600" },
            { label: "معلقة", value: stats.pending, icon: Clock, color: "text-amber-600" },
            { label: "زيادة القيمة", value: formatCurrency(stats.totalIncrease), icon: TrendingUp, color: "text-emerald-600" },
            { label: "انخفاض القيمة", value: formatCurrency(stats.totalDecrease), icon: TrendingDown, color: "text-red-500" },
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

        {/* Actions & Filters */}
        <Card className="shadow-sm">
          <CardContent className="p-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث بالاسم أو الرقم..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9 h-9" />
              </div>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-[130px] h-9"><SelectValue placeholder="الحالة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الحالات</SelectItem>
                  <SelectItem value="معتمد">معتمد</SelectItem>
                  <SelectItem value="معلق">معلق</SelectItem>
                  <SelectItem value="مرفوض">مرفوض</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterMethod} onValueChange={setFilterMethod}>
                <SelectTrigger className="w-[180px] h-9"><SelectValue placeholder="طريقة التقييم" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الطرق</SelectItem>
                  {methods.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                </SelectContent>
              </Select>
              {(search || filterStatus !== "all" || filterMethod !== "all") && (
                <Button variant="ghost" size="sm" onClick={() => { setSearch(""); setFilterStatus("all"); setFilterMethod("all") }}>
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
                <Button size="sm" onClick={() => setShowForm(true)}><Plus className="h-4 w-4 ml-1" />تقييم جديد</Button>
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
                      <TableHead>الأصل</TableHead>
                      <TableHead>التصنيف</TableHead>
                      <TableHead>التاريخ</TableHead>
                      <TableHead>القيمة السابقة</TableHead>
                      <TableHead>القيمة الجديدة</TableHead>
                      <TableHead>الفرق</TableHead>
                      <TableHead>الطريقة</TableHead>
                      <TableHead>الحالة</TableHead>
                      <TableHead>إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      <TableRow><TableCell colSpan={9} className="text-center py-12 text-muted-foreground">جاري التحميل...</TableCell></TableRow>
                    ) : filtered.length === 0 ? (
                      <TableRow><TableCell colSpan={9} className="text-center py-12 text-muted-foreground">لا توجد سجلات تقييم</TableCell></TableRow>
                    ) : filtered.map((r: any) => (
                      <TableRow key={r.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium text-sm">{r.asset_name}</p>
                            <p className="text-[11px] text-muted-foreground">{r.asset_number}</p>
                          </div>
                        </TableCell>
                        <TableCell><Badge variant="outline" className="text-[11px]">{r.category}</Badge></TableCell>
                        <TableCell className="text-sm">{r.revaluation_date}</TableCell>
                        <TableCell className="font-mono text-sm">{formatCurrency(r.previous_value)}</TableCell>
                        <TableCell className="font-mono text-sm">{formatCurrency(r.new_value)}</TableCell>
                        <TableCell>
                          <span className={`font-mono text-sm font-semibold ${r.difference > 0 ? "text-emerald-600" : r.difference < 0 ? "text-red-500" : ""}`}>
                            {r.difference > 0 ? "+" : ""}{formatCurrency(r.difference)}
                          </span>
                        </TableCell>
                        <TableCell className="text-[11px]">{r.method}</TableCell>
                        <TableCell>{getStatusBadge(r.status)}</TableCell>
                        <TableCell>
                          {r.status === "معلق" && (
                            <div className="flex gap-1">
                              <Button variant="ghost" size="sm" className="h-7 text-xs text-emerald-600" onClick={() => handleApprove(r.id)}>اعتماد</Button>
                              <Button variant="ghost" size="sm" className="h-7 text-xs text-red-500" onClick={() => handleReject(r.id)}>رفض</Button>
                            </div>
                          )}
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
                <CardHeader className="pb-2"><CardTitle className="text-sm">التقييمات حسب الطريقة</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie data={chartByMethod} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                        {chartByMethod.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
              <Card className="shadow-sm">
                <CardHeader className="pb-2"><CardTitle className="text-sm">تأثير إعادة التقييم</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={chartByImpact}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(v: number) => formatCurrency(v)} />
                      <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                        <Cell fill="hsl(var(--success))" />
                        <Cell fill="hsl(var(--destructive))" />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        {/* New Revaluation Dialog */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-lg" dir="rtl">
            <DialogHeader>
              <DialogTitle>إعادة تقييم أصل جديد</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>الأصل</Label>
                <Select value={form.assetId} onValueChange={v => {
                  const asset = dbAssets.find((a: any) => a.id === v)
                  setForm(prev => ({ ...prev, assetId: v, previousValue: parseFloat(String(asset?.current_value || asset?.acquisition_cost || 0)) }))
                }}>
                  <SelectTrigger><SelectValue placeholder="اختر الأصل" /></SelectTrigger>
                  <SelectContent>
                    {dbAssets.map((a: any) => <SelectItem key={a.id} value={a.id}>{a.name} ({a.asset_number})</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>القيمة الحالية (السابقة)</Label>
                  <Input type="number" value={form.previousValue} onChange={e => setForm(prev => ({ ...prev, previousValue: +e.target.value }))} />
                </div>
                <div>
                  <Label>القيمة الجديدة</Label>
                  <Input type="number" value={form.newValue} onChange={e => setForm(prev => ({ ...prev, newValue: +e.target.value }))} />
                </div>
              </div>
              {form.newValue > 0 && (
                <div className={`p-2 rounded-lg text-sm font-semibold text-center ${form.newValue - form.previousValue > 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`}>
                  الفرق: {form.newValue - form.previousValue > 0 ? "+" : ""}{formatCurrency(form.newValue - form.previousValue)}
                </div>
              )}
              <div>
                <Label>طريقة التقييم</Label>
                <Select value={form.method} onValueChange={v => setForm(prev => ({ ...prev, method: v }))}>
                  <SelectTrigger><SelectValue placeholder="اختر الطريقة" /></SelectTrigger>
                  <SelectContent>{methods.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>المقيّم / الجهة</Label>
                <Input value={form.appraiser} onChange={e => setForm(prev => ({ ...prev, appraiser: e.target.value }))} placeholder="اسم المقيّم أو المكتب" />
              </div>
              <div>
                <Label>سبب إعادة التقييم</Label>
                <Input value={form.reason} onChange={e => setForm(prev => ({ ...prev, reason: e.target.value }))} placeholder="إعادة تقييم دوري / تغير سوقي..." />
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
                حفظ التقييم
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* AI Result Sheet */}
        <AIResultSheet open={showAiSheet} onOpenChange={setShowAiSheet} result={aiResult} title="تحليل إعادة التقييم - IAS 16" loading={aiLoading} />
      </div>
    </Layout>
  )
}
