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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Plus, Search, Shield, AlertTriangle, FileText, TrendingUp, DollarSign, Lightbulb} from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { toast } from "@/components/ui/sonner"
import { supabase } from "@/integrations/supabase/client"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

const statusColors: Record<string, string> = {
  "سارية": "bg-success/10 text-success border-success/20",
  "منتهية": "bg-destructive/10 text-destructive border-destructive/20",
  "قيد التجديد": "bg-warning/10 text-warning border-warning/20",
  "ملغاة": "bg-muted text-muted-foreground",
}

const claimStatusColors: Record<string, string> = {
  "مقدمة": "bg-primary/10 text-primary",
  "قيد المراجعة": "bg-warning/10 text-warning",
  "مقبولة": "bg-success/10 text-success",
  "مرفوضة": "bg-destructive/10 text-destructive",
  "مسددة": "bg-success/10 text-success",
}

export default function AssetInsurance() {
  const [searchQuery, setSearchQuery] = useState("")
  const [showAddPolicy, setShowAddPolicy] = useState(false)
  const [showAddClaim, setShowAddClaim] = useState(false)
  const [selectedInsuranceId, setSelectedInsuranceId] = useState<string | null>(null)
  const queryClient = useQueryClient()

  const [policyForm, setPolicyForm] = useState({
    policy_number: "", provider: "", insurance_type: "شامل",
    coverage_amount: "", premium_amount: "", start_date: "", end_date: "",
    coverage_details: "", beneficiary: "", notes: ""
  })

  const [claimForm, setClaimForm] = useState({
    claim_number: "", claim_date: new Date().toISOString().split("T")[0],
    incident_date: "", incident_description: "", claim_amount: "", status: "مقدمة"
  })

  const { data: policies = [], isLoading } = useQuery({
    queryKey: ["asset-insurance"],
    queryFn: async () => {
      const { data, error } = await supabase.from("asset_insurance").select("*").order("created_at", { ascending: false })
      if (error) throw error
      return data
    }
  })

  const { data: claims = [] } = useQuery({
    queryKey: ["insurance-claims"],
    queryFn: async () => {
      const { data, error } = await supabase.from("insurance_claims").select("*").order("created_at", { ascending: false })
      if (error) throw error
      return data
    }
  })

  const addPolicyMutation = useMutation({
    mutationFn: async (form: typeof policyForm) => {
      const { error } = await supabase.from("asset_insurance").insert({
        policy_number: form.policy_number,
        provider: form.provider,
        insurance_type: form.insurance_type,
        coverage_amount: parseFloat(form.coverage_amount) || 0,
        premium_amount: parseFloat(form.premium_amount) || 0,
        start_date: form.start_date,
        end_date: form.end_date,
        coverage_details: form.coverage_details,
        beneficiary: form.beneficiary,
        notes: form.notes,
      })
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["asset-insurance"] })
      toast.success("تم إضافة بوليصة التأمين بنجاح")
      setShowAddPolicy(false)
      setPolicyForm({ policy_number: "", provider: "", insurance_type: "شامل", coverage_amount: "", premium_amount: "", start_date: "", end_date: "", coverage_details: "", beneficiary: "", notes: "" })
    },
    onError: () => toast.error("حدث خطأ أثناء الإضافة")
  })

  const addClaimMutation = useMutation({
    mutationFn: async (form: typeof claimForm) => {
      if (!selectedInsuranceId) throw new Error("No insurance selected")
      const { error } = await supabase.from("insurance_claims").insert({
        insurance_id: selectedInsuranceId,
        claim_number: form.claim_number,
        claim_date: form.claim_date,
        incident_date: form.incident_date || null,
        incident_description: form.incident_description,
        claim_amount: parseFloat(form.claim_amount) || 0,
        status: form.status,
      })
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["insurance-claims"] })
      toast.success("تم تسجيل المطالبة بنجاح")
      setShowAddClaim(false)
      setClaimForm({ claim_number: "", claim_date: new Date().toISOString().split("T")[0], incident_date: "", incident_description: "", claim_amount: "", status: "مقدمة" })
    },
    onError: () => toast.error("حدث خطأ أثناء التسجيل")
  })

  const filteredPolicies = useMemo(() => {
    if (!searchQuery) return policies
    const q = searchQuery.toLowerCase()
    return policies.filter((p: any) => p.policy_number?.toLowerCase().includes(q) || p.provider?.toLowerCase().includes(q))
  }, [policies, searchQuery])

  const now = new Date()
  const activePolicies = policies.filter((p: any) => p.status === "سارية").length
  const expiringPolicies = policies.filter((p: any) => {
    if (p.status !== "سارية") return false
    const end = new Date(p.end_date)
    const diff = (end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    return diff <= 30 && diff > 0
  }).length
  const totalCoverage = policies.reduce((s: number, p: any) => s + (parseFloat(p.coverage_amount) || 0), 0)
  const totalPremiums = policies.reduce((s: number, p: any) => s + (parseFloat(p.premium_amount) || 0), 0)

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل شامل", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً للأصول الثابتة مع مؤشرات الأداء" },
    { id: "valuation", label: "تقييم مالي", icon: DollarSign, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل القيم المالية والإهلاك وقدم توصيات" },
    { id: "optimization", label: "توصيات تحسين", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات لتحسين إدارة الأصول" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات تأمين الأصول`



  return (
    <Layout title="إدارة تأمين الأصول" subtitle="بوالص التأمين والمطالبات وتنبيهات التجديد">
      <div className="space-y-6" dir="rtl">
        {/* KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StatCard title="بوالص سارية" value={activePolicies} icon={Shield} variant="green" />
          <StatCard title="قرب الانتهاء (30 يوم)" value={expiringPolicies} icon={AlertTriangle} variant="warning" />
          <StatCard title="إجمالي التغطية" value={`${totalCoverage.toLocaleString("ar-SA")} ريال`} icon={TrendingUp} variant="blue" />
          <StatCard title="إجمالي الأقساط" value={`${totalPremiums.toLocaleString("ar-SA")} ريال`} icon={FileText} variant="peach" />
        </div>

        <Tabs defaultValue="policies" dir="rtl">
          <TabsList>
            <TabsTrigger value="policies">بوالص التأمين</TabsTrigger>
            <TabsTrigger value="claims">المطالبات</TabsTrigger>
          </TabsList>

          <TabsContent value="policies">
            <Card className="shadow-elegant">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>سجل بوالص التأمين ({filteredPolicies.length})</span>
                  <div className="flex gap-2">
                    <div className="relative">
                      <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input placeholder="بحث..." className="pr-10 w-60" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
                    </div>
                    <Button size="sm" onClick={() => setShowAddPolicy(true)}><Plus className="h-4 w-4 ml-1" />إضافة بوليصة</Button>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">رقم البوليصة</TableHead>
                      <TableHead className="text-right">شركة التأمين</TableHead>
                      <TableHead className="text-right">النوع</TableHead>
                      <TableHead className="text-right">مبلغ التغطية</TableHead>
                      <TableHead className="text-right">القسط</TableHead>
                      <TableHead className="text-right">من</TableHead>
                      <TableHead className="text-right">إلى</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                      <TableHead className="text-right">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredPolicies.map((p: any) => (
                      <TableRow key={p.id}>
                        <TableCell className="font-mono font-medium">{p.policy_number}</TableCell>
                        <TableCell>{p.provider}</TableCell>
                        <TableCell>{p.insurance_type}</TableCell>
                        <TableCell>{parseFloat(p.coverage_amount).toLocaleString("ar-SA")} ريال</TableCell>
                        <TableCell>{parseFloat(p.premium_amount).toLocaleString("ar-SA")} ريال</TableCell>
                        <TableCell>{p.start_date}</TableCell>
                        <TableCell>{p.end_date}</TableCell>
                        <TableCell><Badge className={statusColors[p.status] || ""}>{p.status}</Badge></TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm" onClick={() => { setSelectedInsuranceId(p.id); setShowAddClaim(true) }}>
                            تسجيل مطالبة
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {filteredPolicies.length === 0 && (
                      <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">لا توجد بوالص تأمين</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="claims">
            <Card className="shadow-elegant">
              <CardHeader><CardTitle>سجل المطالبات ({claims.length})</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">رقم المطالبة</TableHead>
                      <TableHead className="text-right">تاريخ المطالبة</TableHead>
                      <TableHead className="text-right">تاريخ الحادثة</TableHead>
                      <TableHead className="text-right">الوصف</TableHead>
                      <TableHead className="text-right">المبلغ المطالب</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {claims.map((c: any) => (
                      <TableRow key={c.id}>
                        <TableCell className="font-mono">{c.claim_number}</TableCell>
                        <TableCell>{c.claim_date}</TableCell>
                        <TableCell>{c.incident_date || "—"}</TableCell>
                        <TableCell className="max-w-[200px] truncate">{c.incident_description || "—"}</TableCell>
                        <TableCell>{parseFloat(c.claim_amount).toLocaleString("ar-SA")} ريال</TableCell>
                        <TableCell><Badge className={claimStatusColors[c.status] || ""}>{c.status}</Badge></TableCell>
                      </TableRow>
                    ))}
                    {claims.length === 0 && (
                      <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">لا توجد مطالبات</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Add Policy Dialog */}
        <Dialog open={showAddPolicy} onOpenChange={setShowAddPolicy}>
          <DialogContent className="max-w-2xl" dir="rtl">
            <DialogHeader>
              <DialogTitle>إضافة بوليصة تأمين</DialogTitle>
              <DialogDescription>أدخل بيانات بوليصة التأمين الجديدة</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5"><Label>رقم البوليصة *</Label><Input value={policyForm.policy_number} onChange={e => setPolicyForm(p => ({...p, policy_number: e.target.value}))} /></div>
              <div className="space-y-1.5"><Label>شركة التأمين *</Label><Input value={policyForm.provider} onChange={e => setPolicyForm(p => ({...p, provider: e.target.value}))} /></div>
              <div className="space-y-1.5"><Label>نوع التأمين</Label>
                <Select value={policyForm.insurance_type} onValueChange={v => setPolicyForm(p => ({...p, insurance_type: v}))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["شامل", "ضد الغير", "حريق", "سرقة", "كوارث طبيعية", "أخرى"].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>مبلغ التغطية</Label><Input type="number" value={policyForm.coverage_amount} onChange={e => setPolicyForm(p => ({...p, coverage_amount: e.target.value}))} /></div>
              <div className="space-y-1.5"><Label>القسط السنوي</Label><Input type="number" value={policyForm.premium_amount} onChange={e => setPolicyForm(p => ({...p, premium_amount: e.target.value}))} /></div>
              <div className="space-y-1.5"><Label>المستفيد</Label><Input value={policyForm.beneficiary} onChange={e => setPolicyForm(p => ({...p, beneficiary: e.target.value}))} /></div>
              <div className="space-y-1.5"><Label>تاريخ البداية *</Label><Input type="date" value={policyForm.start_date} onChange={e => setPolicyForm(p => ({...p, start_date: e.target.value}))} /></div>
              <div className="space-y-1.5"><Label>تاريخ الانتهاء *</Label><Input type="date" value={policyForm.end_date} onChange={e => setPolicyForm(p => ({...p, end_date: e.target.value}))} /></div>
              <div className="col-span-2 space-y-1.5"><Label>تفاصيل التغطية</Label><Textarea value={policyForm.coverage_details} onChange={e => setPolicyForm(p => ({...p, coverage_details: e.target.value}))} /></div>
              <div className="col-span-2 space-y-1.5"><Label>ملاحظات</Label><Textarea value={policyForm.notes} onChange={e => setPolicyForm(p => ({...p, notes: e.target.value}))} /></div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowAddPolicy(false)}>إلغاء</Button>
              <Button onClick={() => addPolicyMutation.mutate(policyForm)} disabled={!policyForm.policy_number || !policyForm.provider || !policyForm.start_date || !policyForm.end_date}>
                إضافة البوليصة
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Add Claim Dialog */}
        <Dialog open={showAddClaim} onOpenChange={setShowAddClaim}>
          <DialogContent className="max-w-lg" dir="rtl">
            <DialogHeader>
              <DialogTitle>تسجيل مطالبة تأمينية</DialogTitle>
              <DialogDescription>أدخل بيانات المطالبة</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4">
              <div className="space-y-1.5"><Label>رقم المطالبة *</Label><Input value={claimForm.claim_number} onChange={e => setClaimForm(p => ({...p, claim_number: e.target.value}))} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5"><Label>تاريخ المطالبة</Label><Input type="date" value={claimForm.claim_date} onChange={e => setClaimForm(p => ({...p, claim_date: e.target.value}))} /></div>
                <div className="space-y-1.5"><Label>تاريخ الحادثة</Label><Input type="date" value={claimForm.incident_date} onChange={e => setClaimForm(p => ({...p, incident_date: e.target.value}))} /></div>
              </div>
              <div className="space-y-1.5"><Label>المبلغ المطالب</Label><Input type="number" value={claimForm.claim_amount} onChange={e => setClaimForm(p => ({...p, claim_amount: e.target.value}))} /></div>
              <div className="space-y-1.5"><Label>وصف الحادثة</Label><Textarea value={claimForm.incident_description} onChange={e => setClaimForm(p => ({...p, incident_description: e.target.value}))} /></div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowAddClaim(false)}>إلغاء</Button>
              <Button onClick={() => addClaimMutation.mutate(claimForm)} disabled={!claimForm.claim_number}>تسجيل المطالبة</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <PageAIAnalysisPanel title="تحليلات تأمين الأصول" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  )
}
