import { useState, useMemo } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Progress } from "@/components/ui/progress"
import { Plus, Search, DollarSign, TrendingUp, AlertTriangle, PieChart, Lightbulb} from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { toast } from "@/components/ui/sonner"
import { supabase } from "@/integrations/supabase/client"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

export default function CapExBudget() {
  const [searchQuery, setSearchQuery] = useState("")
  const [showAdd, setShowAdd] = useState(false)
  const queryClient = useQueryClient()

  const currentYear = new Date().getFullYear().toString()
  const [form, setForm] = useState({
    fiscal_year: currentYear, budget_code: "", title: "", category: "أخرى",
    department: "", approved_amount: "", approved_by: "", notes: ""
  })

  const { data: items = [] } = useQuery({
    queryKey: ["capex-budget"],
    queryFn: async () => {
      const { data, error } = await supabase.from("capex_budget_items").select("*").order("created_at", { ascending: false })
      if (error) throw error
      return data
    }
  })

  const addMutation = useMutation({
    mutationFn: async (f: typeof form) => {
      const { error } = await supabase.from("capex_budget_items").insert({
        fiscal_year: f.fiscal_year,
        budget_code: f.budget_code,
        title: f.title,
        category: f.category,
        department: f.department,
        approved_amount: parseFloat(f.approved_amount) || 0,
        approved_by: f.approved_by,
        notes: f.notes,
      })
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["capex-budget"] })
      toast.success("تم إضافة بند الميزانية بنجاح")
      setShowAdd(false)
      setForm({ fiscal_year: currentYear, budget_code: "", title: "", category: "أخرى", department: "", approved_amount: "", approved_by: "", notes: "" })
    },
    onError: () => toast.error("حدث خطأ")
  })

  const filtered = useMemo(() => {
    if (!searchQuery) return items
    const q = searchQuery.toLowerCase()
    return items.filter((i: any) => i.title?.toLowerCase().includes(q) || i.budget_code?.toLowerCase().includes(q) || i.department?.toLowerCase().includes(q))
  }, [items, searchQuery])

  const totalApproved = items.reduce((s: number, i: any) => s + (parseFloat(i.approved_amount) || 0), 0)
  const totalConsumed = items.reduce((s: number, i: any) => s + (parseFloat(i.consumed_amount) || 0), 0)
  const totalRemaining = totalApproved - totalConsumed
  const consumptionRate = totalApproved > 0 ? Math.round((totalConsumed / totalApproved) * 100) : 0
  const alertItems = items.filter((i: any) => {
    const rate = parseFloat(i.approved_amount) > 0 ? (parseFloat(i.consumed_amount) / parseFloat(i.approved_amount)) * 100 : 0
    return rate >= 80
  }).length

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل شامل", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً للأصول الثابتة مع مؤشرات الأداء" },
    { id: "valuation", label: "تقييم مالي", icon: DollarSign, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل القيم المالية والإهلاك وقدم توصيات" },
    { id: "optimization", label: "توصيات تحسين", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات لتحسين إدارة الأصول" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات الميزانية الرأسمالية`



  return (
    <Layout title="الميزانية الرأسمالية (CapEx)" subtitle="تخطيط وتتبع بنود الميزانية الرأسمالية السنوية">
      <div className="space-y-6" dir="rtl">
        {/* KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StatCard title="إجمالي الميزانية المعتمدة" value={`${totalApproved.toLocaleString("ar-SA")} ريال`} icon={DollarSign} variant="blue" />
          <StatCard title="المتبقي" value={`${totalRemaining.toLocaleString("ar-SA")} ريال`} icon={TrendingUp} variant="green" />
          <StatCard title="نسبة الاستهلاك" value={`${consumptionRate}%`} icon={PieChart} variant="peach" />
          <StatCard title="بنود تجاوزت 80%" value={alertItems} icon={AlertTriangle} variant="warning" />
        </div>

        <Card className="shadow-elegant">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>بنود الميزانية الرأسمالية ({filtered.length})</span>
              <div className="flex gap-2">
                <div className="relative">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="بحث..." className="pr-10 w-60" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
                </div>
                <Button size="sm" onClick={() => setShowAdd(true)}><Plus className="h-4 w-4 ml-1" />إضافة بند</Button>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">رمز البند</TableHead>
                  <TableHead className="text-right">البند</TableHead>
                  <TableHead className="text-right">التصنيف</TableHead>
                  <TableHead className="text-right">القسم</TableHead>
                  <TableHead className="text-right">المعتمد</TableHead>
                  <TableHead className="text-right">المستهلك</TableHead>
                  <TableHead className="text-right">المتبقي</TableHead>
                  <TableHead className="text-right">نسبة الاستهلاك</TableHead>
                  <TableHead className="text-right">السنة</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((item: any) => {
                  const rate = parseFloat(item.approved_amount) > 0 ? Math.round((parseFloat(item.consumed_amount) / parseFloat(item.approved_amount)) * 100) : 0
                  return (
                    <TableRow key={item.id}>
                      <TableCell className="font-mono font-medium text-primary">{item.budget_code}</TableCell>
                      <TableCell className="font-medium">{item.title}</TableCell>
                      <TableCell><Badge variant="outline">{item.category}</Badge></TableCell>
                      <TableCell>{item.department || "—"}</TableCell>
                      <TableCell>{parseFloat(item.approved_amount).toLocaleString("ar-SA")}</TableCell>
                      <TableCell>{parseFloat(item.consumed_amount).toLocaleString("ar-SA")}</TableCell>
                      <TableCell className="font-medium">{parseFloat(item.remaining_amount).toLocaleString("ar-SA")}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Progress value={rate} className="h-2 w-20" />
                          <span className={`text-xs font-medium ${rate >= 80 ? "text-destructive" : rate >= 60 ? "text-warning" : "text-success"}`}>{rate}%</span>
                        </div>
                      </TableCell>
                      <TableCell>{item.fiscal_year}</TableCell>
                    </TableRow>
                  )
                })}
                {filtered.length === 0 && (
                  <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">لا توجد بنود ميزانية</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Add Dialog */}
        <Dialog open={showAdd} onOpenChange={setShowAdd}>
          <DialogContent className="max-w-lg" dir="rtl">
            <DialogHeader>
              <DialogTitle>إضافة بند ميزانية رأسمالية</DialogTitle>
              <DialogDescription>حدد تفاصيل البند المعتمد</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5"><Label>رمز البند *</Label><Input value={form.budget_code} onChange={e => setForm(p => ({...p, budget_code: e.target.value}))} placeholder="CAPEX-2026-001" /></div>
                <div className="space-y-1.5"><Label>السنة المالية</Label><Input value={form.fiscal_year} onChange={e => setForm(p => ({...p, fiscal_year: e.target.value}))} /></div>
              </div>
              <div className="space-y-1.5"><Label>اسم البند *</Label><Input value={form.title} onChange={e => setForm(p => ({...p, title: e.target.value}))} placeholder="تجديد أجهزة الحاسب" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5"><Label>التصنيف</Label>
                  <Select value={form.category} onValueChange={v => setForm(p => ({...p, category: v}))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["أجهزة ومعدات", "أثاث", "مركبات", "مباني", "برمجيات", "تجهيزات", "أخرى"].map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label>القسم</Label><Input value={form.department} onChange={e => setForm(p => ({...p, department: e.target.value}))} /></div>
              </div>
              <div className="space-y-1.5"><Label>المبلغ المعتمد *</Label><Input type="number" value={form.approved_amount} onChange={e => setForm(p => ({...p, approved_amount: e.target.value}))} /></div>
              <div className="space-y-1.5"><Label>المعتمد من</Label><Input value={form.approved_by} onChange={e => setForm(p => ({...p, approved_by: e.target.value}))} /></div>
              <div className="space-y-1.5"><Label>ملاحظات</Label><Textarea value={form.notes} onChange={e => setForm(p => ({...p, notes: e.target.value}))} /></div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowAdd(false)}>إلغاء</Button>
              <Button onClick={() => addMutation.mutate(form)} disabled={!form.budget_code || !form.title || !form.approved_amount}>إضافة البند</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <PageAIAnalysisPanel title="تحليلات الميزانية الرأسمالية" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  )
}
