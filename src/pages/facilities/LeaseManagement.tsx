import { useState, useMemo } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { StatCard } from "@/components/StatCard"
import { 
  Plus, Search, FileText, DollarSign, Calendar, AlertTriangle,
  CheckCircle2, Building, Clock, Bell, Brain, Loader2, BarChart3, TrendingUp} from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { useLeaseContracts, useAddLeaseContract, useUpdateLeaseContract, useDeleteLeaseContract, analyzeFacilitiesData } from "@/hooks/useFacilitiesData"

const formatCurrency = (v: number) => v.toLocaleString("ar-SA", { style: "currency", currency: "SAR", maximumFractionDigits: 0 })

export default function LeaseManagement() {
  const { data: leases = [], isLoading } = useLeaseContracts()
  const addMutation = useAddLeaseContract()
  const updateMutation = useUpdateLeaseContract()
  const deleteMutation = useDeleteLeaseContract()

  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [selectedLease, setSelectedLease] = useState<any | null>(null)
  const [showDetails, setShowDetails] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [editLease, setEditLease] = useState<any | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [aiResult, setAiResult] = useState("")
  const [aiLoading, setAiLoading] = useState(false)

  const filtered = useMemo(() => {
    return leases.filter((l: any) => {


      if (search && !l.facility_name?.includes(search) && !l.contract_number?.includes(search) && !l.landlord?.includes(search)) return false
      if (filterStatus !== "all" && l.status !== filterStatus) return false
      return true
    })
  }, [leases, search, filterStatus])

  const stats = useMemo(() => {
    const active = leases.filter((l: any) => l.status === "ساري").length
    const expiring = leases.filter((l: any) => l.status === "قارب على الانتهاء").length
    const totalAnnual = leases.filter((l: any) => l.status === "ساري" || l.status === "قارب على الانتهاء").reduce((s: number, l: any) => s + (l.annual_rent || 0), 0)
    const totalArea = leases.reduce((s: number, l: any) => s + (l.area_sqm || 0), 0)
    return { total: leases.length, active, expiring, totalAnnual, totalArea }
  }, [leases])

  const statusColor = (s: string) => {
    if (s === "ساري") return "bg-success/15 text-success border-success/30"
    if (s === "قارب على الانتهاء") return "bg-warning/15 text-warning border-warning/30"
    if (s === "منتهي") return "bg-destructive/15 text-destructive border-destructive/30"
    return "bg-muted text-muted-foreground"
  }

  const daysRemaining = (endDate: string) => {
    if (!endDate) return 0
    const diff = Math.ceil((new Date(endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    return diff
  }

  const handleSave = (ev: React.FormEvent<HTMLFormElement>) => {
    ev.preventDefault()
    const fd = new FormData(ev.currentTarget)
    const monthly = Number(fd.get("monthlyRent")) || 0
    const contract: any = {
      facility_name: fd.get("facilityName") as string,
      address: fd.get("address") as string,
      landlord: fd.get("landlord") as string,
      landlord_contact: fd.get("landlordContact") as string,
      lease_type: fd.get("leaseType") as string,
      start_date: fd.get("startDate") as string,
      end_date: fd.get("endDate") as string,
      renewal_date: fd.get("renewalDate") as string || null,
      monthly_rent: monthly,
      annual_rent: monthly * 12,
      payment_frequency: fd.get("paymentFrequency") as string,
      status: fd.get("status") as string,
      auto_renew: fd.get("autoRenew") === "نعم",
      area_sqm: Number(fd.get("area")) || 0,
      usage: fd.get("usage") as string,
      contract_number: fd.get("contractNumber") as string,
      notes: fd.get("notes") as string || "",
    }
    if (editLease) {
      updateMutation.mutate({ id: editLease.id, ...contract })
    } else {
      addMutation.mutate(contract)
    }
    setShowForm(false)
    setEditLease(null)
  }

  const handleAI = async () => {
    setAiLoading(true)
    setAiResult("")
    try {
      const response = await analyzeFacilitiesData("general", "حلل عقود الإيجار التالية وقدم توصيات للتجديد وتحسين التكاليف", leases)
      const reader = response.body?.getReader()
      const decoder = new TextDecoder()
      let result = ""
      if (reader) {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          const chunk = decoder.decode(value)
          const lines = chunk.split("\n")
          for (const line of lines) {
            if (line.startsWith("data: ") && !line.includes("[DONE]")) {
              try {
                const json = JSON.parse(line.slice(6))
                const content = json.choices?.[0]?.delta?.content || ""
                result += content
                setAiResult(result)
              } catch {}
            }
          }
        }
      }
    } catch (e) {
      toast.error("فشل في تحليل البيانات")
    } finally {
      setAiLoading(false)
    }
  }

  if (isLoading) {


    return (
      <Layout title="إدارة عقود إيجار المرافق" subtitle="تتبع عقود الإيجار والتواريخ والتجديدات">
        <div className="flex items-center justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      </Layout>
    )
  }

  return (
    <Layout title="إدارة عقود إيجار المرافق" subtitle="تتبع عقود الإيجار والتواريخ والتجديدات">
      <div className="space-y-6" dir="rtl">
        {/* KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="إجمالي العقود" value={stats.total} icon={FileText} variant="blue"
            subStats={[{ label: "ساري", value: stats.active }, { label: "قارب على الانتهاء", value: stats.expiring }]}
          />
          <StatCard title="إجمالي الإيجار السنوي" value={formatCurrency(stats.totalAnnual)} icon={DollarSign} variant="green" />
          <StatCard title="عقود تحتاج تجديد" value={stats.expiring} icon={Bell} variant="yellow"
            trend={stats.expiring > 0 ? { value: "تحتاج متابعة", isPositive: false } : undefined}
          />
          <StatCard title="إجمالي المساحات" value={`${stats.totalArea.toLocaleString()} م²`} icon={Building} variant="peach" />
        </div>

        {/* Controls */}
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="بحث..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
          </div>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">جميع الحالات</SelectItem>
              <SelectItem value="ساري">ساري</SelectItem>
              <SelectItem value="قارب على الانتهاء">قارب على الانتهاء</SelectItem>
              <SelectItem value="منتهي">منتهي</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={handleAI} disabled={aiLoading}>
            {aiLoading ? <Loader2 className="h-4 w-4 ml-1 animate-spin" /> : <Brain className="h-4 w-4 ml-1" />}
            تحليل ذكي
          </Button>
          <Button onClick={() => { setEditLease(null); setShowForm(true) }}><Plus className="h-4 w-4 ml-1" /> عقد جديد</Button>
        </div>

        {/* AI Result */}
        {aiResult && (
          <Card className="border-primary/20 bg-primary/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Brain className="h-5 w-5 text-primary" />
                <span className="font-semibold text-primary">تحليل الذكاء الاصطناعي</span>
              </div>
              <div className="text-sm whitespace-pre-wrap leading-relaxed">{aiResult}</div>
            </CardContent>
          </Card>
        )}

        {/* Table */}
        <Card className="shadow-elegant">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">رقم العقد</TableHead>
                  <TableHead className="text-right">المرفق</TableHead>
                  <TableHead className="text-right">المؤجر</TableHead>
                  <TableHead className="text-right">نوع العقد</TableHead>
                  <TableHead className="text-right">الإيجار الشهري</TableHead>
                  <TableHead className="text-right">تاريخ الانتهاء</TableHead>
                  <TableHead className="text-right">المتبقي</TableHead>
                  <TableHead className="text-right">الحالة</TableHead>
                  <TableHead className="text-right w-10"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((l: any) => {
                  const days = daysRemaining(l.end_date)
                  return (
                    <TableRow key={l.id} className="cursor-pointer hover:bg-muted/40" onClick={() => { setSelectedLease(l); setShowDetails(true) }}>
                      <TableCell className="font-mono text-xs">{l.contract_number || '-'}</TableCell>
                      <TableCell className="font-medium">{l.facility_name}</TableCell>
                      <TableCell className="text-xs">{l.landlord}</TableCell>
                      <TableCell><Badge variant="outline" className="text-xs">{l.lease_type}</Badge></TableCell>
                      <TableCell>{(l.monthly_rent || 0) > 0 ? formatCurrency(l.monthly_rent) : 'مجاني'}</TableCell>
                      <TableCell className="text-xs">{l.end_date}</TableCell>
                      <TableCell className={cn("text-xs font-medium", days < 90 ? "text-destructive" : days < 180 ? "text-warning" : "text-success")}>{days > 0 ? `${days} يوم` : 'منتهي'}</TableCell>
                      <TableCell><Badge variant="outline" className={cn("text-xs", statusColor(l.status))}>{l.status}</Badge></TableCell>
                      <TableCell onClick={e => e.stopPropagation()}>
                        <RowActionsMenu onView={() => { setSelectedLease(l); setShowDetails(true) }} onEdit={() => { setEditLease(l); setShowForm(true) }} onDelete={() => setDeleteId(l.id)} />
                      </TableCell>
                    </TableRow>
                  )
                })}
                {filtered.length === 0 && <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">لا توجد عقود</TableCell></TableRow>}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Details */}
        <Dialog open={showDetails} onOpenChange={setShowDetails}>
          <DialogContent className="max-w-lg" dir="rtl">
            <DialogHeader><DialogTitle>تفاصيل العقد — {selectedLease?.contract_number}</DialogTitle></DialogHeader>
            {selectedLease && (
              <div className="space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-3">
                  <div><p className="text-xs text-muted-foreground">المرفق</p><p className="font-medium">{selectedLease.facility_name}</p></div>
                  <div><p className="text-xs text-muted-foreground">العنوان</p><p className="font-medium">{selectedLease.address}</p></div>
                  <div><p className="text-xs text-muted-foreground">المؤجر</p><p className="font-medium">{selectedLease.landlord}</p></div>
                  <div><p className="text-xs text-muted-foreground">رقم التواصل</p><p className="font-medium">{selectedLease.landlord_contact}</p></div>
                  <div><p className="text-xs text-muted-foreground">نوع العقد</p><Badge variant="outline">{selectedLease.lease_type}</Badge></div>
                  <div><p className="text-xs text-muted-foreground">رقم العقد</p><p className="font-medium">{selectedLease.contract_number}</p></div>
                  <div><p className="text-xs text-muted-foreground">بداية العقد</p><p className="font-medium">{selectedLease.start_date}</p></div>
                  <div><p className="text-xs text-muted-foreground">نهاية العقد</p><p className="font-medium">{selectedLease.end_date}</p></div>
                  <div><p className="text-xs text-muted-foreground">الإيجار الشهري</p><p className="font-medium">{formatCurrency(selectedLease.monthly_rent || 0)}</p></div>
                  <div><p className="text-xs text-muted-foreground">الإيجار السنوي</p><p className="font-medium">{formatCurrency(selectedLease.annual_rent || 0)}</p></div>
                  <div><p className="text-xs text-muted-foreground">دورية السداد</p><p className="font-medium">{selectedLease.payment_frequency}</p></div>
                  <div><p className="text-xs text-muted-foreground">المساحة</p><p className="font-medium">{selectedLease.area_sqm} م²</p></div>
                  <div><p className="text-xs text-muted-foreground">الاستخدام</p><p className="font-medium">{selectedLease.usage}</p></div>
                  <div><p className="text-xs text-muted-foreground">تجديد تلقائي</p><Badge variant="outline">{selectedLease.auto_renew ? "نعم" : "لا"}</Badge></div>
                  <div><p className="text-xs text-muted-foreground">موعد التجديد</p><p className="font-medium">{selectedLease.renewal_date}</p></div>
                  <div><p className="text-xs text-muted-foreground">الحالة</p><Badge variant="outline" className={statusColor(selectedLease.status)}>{selectedLease.status}</Badge></div>
                </div>
                {selectedLease.notes && <div><p className="text-xs text-muted-foreground mb-1">ملاحظات</p><p>{selectedLease.notes}</p></div>}
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Form */}
        <Dialog open={showForm} onOpenChange={v => { setShowForm(v); if (!v) setEditLease(null) }}>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto" dir="rtl">
            <DialogHeader><DialogTitle>{editLease ? "تعديل العقد" : "إضافة عقد إيجار جديد"}</DialogTitle></DialogHeader>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label>اسم المرفق *</Label><Input name="facilityName" defaultValue={editLease?.facility_name} required /></div>
                <div className="space-y-2"><Label>رقم العقد</Label><Input name="contractNumber" defaultValue={editLease?.contract_number} /></div>
                <div className="space-y-2 col-span-2"><Label>العنوان</Label><Input name="address" defaultValue={editLease?.address} /></div>
                <div className="space-y-2"><Label>المؤجر *</Label><Input name="landlord" defaultValue={editLease?.landlord} required /></div>
                <div className="space-y-2"><Label>رقم التواصل</Label><Input name="landlordContact" defaultValue={editLease?.landlord_contact} /></div>
                <div className="space-y-2"><Label>نوع العقد</Label>
                  <Select name="leaseType" defaultValue={editLease?.lease_type || "إيجار"}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["إيجار", "تملك", "انتفاع", "وقف"].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>الاستخدام</Label><Input name="usage" defaultValue={editLease?.usage} /></div>
                <div className="space-y-2"><Label>بداية العقد *</Label><Input name="startDate" type="date" defaultValue={editLease?.start_date} required /></div>
                <div className="space-y-2"><Label>نهاية العقد *</Label><Input name="endDate" type="date" defaultValue={editLease?.end_date} required /></div>
                <div className="space-y-2"><Label>موعد التجديد</Label><Input name="renewalDate" type="date" defaultValue={editLease?.renewal_date} /></div>
                <div className="space-y-2"><Label>الإيجار الشهري</Label><Input name="monthlyRent" type="number" defaultValue={editLease?.monthly_rent || 0} /></div>
                <div className="space-y-2"><Label>دورية السداد</Label>
                  <Select name="paymentFrequency" defaultValue={editLease?.payment_frequency || "شهري"}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["شهري", "ربع سنوي", "نصف سنوي", "سنوي"].map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>المساحة (م²)</Label><Input name="area" type="number" defaultValue={editLease?.area_sqm || 0} /></div>
                <div className="space-y-2"><Label>تجديد تلقائي</Label>
                  <Select name="autoRenew" defaultValue={editLease?.auto_renew ? "نعم" : "لا"}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="نعم">نعم</SelectItem>
                      <SelectItem value="لا">لا</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>الحالة</Label>
                  <Select name="status" defaultValue={editLease?.status || "ساري"}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["ساري", "قارب على الانتهاء", "منتهي", "متوقف"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2"><Label>ملاحظات</Label><Textarea name="notes" defaultValue={editLease?.notes} rows={2} /></div>
              <div className="flex gap-2">
                <Button type="submit" className="flex-1" disabled={addMutation.isPending || updateMutation.isPending}>
                  {(addMutation.isPending || updateMutation.isPending) && <Loader2 className="h-4 w-4 ml-1 animate-spin" />}
                  {editLease ? "حفظ" : "إضافة العقد"}
                </Button>
                <Button type="button" variant="outline" className="flex-1" onClick={() => { setShowForm(false); setEditLease(null) }}>إلغاء</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <ConfirmDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)} title="حذف العقد" description="هل أنت متأكد من حذف هذا العقد؟"
          onConfirm={() => { if (deleteId) deleteMutation.mutate(deleteId); setDeleteId(null) }}
        />


      </div>
      </Layout>
  )
}
