import { useState, useMemo, useEffect } from "react"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import { FormTabs } from "@/components/ui/form-tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { AddFacilityDialog } from "@/components/facilities/AddFacilityDialog"
import { EditFacilityDialog } from "@/components/facilities/EditFacilityDialog"
import { 
  Building, CheckCircle2, Wrench, XCircle, Plus, Search, Eye, Edit, 
  MapPin, Phone, Mail, FileText, Calendar, Users, Layers, 
  AlertTriangle, Shield, DollarSign, BarChart3, Trash2, TrendingUp} from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { Facility, FacilityDocument, formatDate, formatCurrencySAR } from "@/utils/facilitiesHelpers"
import { useFacilities } from "@/hooks/useFacilitiesData"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"
import { PrintShareButtons, buildInfoGridHTML, buildTableHTML, buildSignaturesHTML } from "@/components/PrintFormView"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

const facilityTypes = ["إداري", "تعليمي", "مستودع", "فعاليات", "سكني", "تجاري", "صناعي"] as const

// Helper: calculate days until expiry
const getDaysUntilExpiry = (expiryDate: string) => {
  const now = new Date()
  const expiry = new Date(expiryDate)
  return Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
}

const getDocAlertStatus = (expiryDate: string) => {
  const days = getDaysUntilExpiry(expiryDate)
  if (days < 0) return { label: "منتهي", color: "bg-destructive text-destructive-foreground", urgent: true }
  if (days <= 30) return { label: `ينتهي خلال ${days} يوم`, color: "bg-warning text-warning-foreground", urgent: true }
  return { label: "ساري", color: "bg-success text-success-foreground", urgent: false }
}

const statusColor = (s: string) => {
  if (s === "تشغيلي") return "bg-success text-success-foreground"
  if (s === "صيانة") return "bg-warning text-warning-foreground"
  return "bg-destructive text-destructive-foreground"
}

const conditionColor = (c: string) => {
  if (c === "ممتاز") return "bg-success text-success-foreground"
  if (c === "جيد") return "bg-info text-info-foreground"
  if (c === "مقبول") return "bg-warning text-warning-foreground"
  return "bg-destructive text-destructive-foreground"
}

const docStatusColor = (s: string) => {
  if (s === "ساري") return "bg-success text-success-foreground"
  if (s === "قيد التجديد") return "bg-warning text-warning-foreground"
  return "bg-destructive text-destructive-foreground"
}

export default function FacilitiesRegister() {
  const facilitiesQuery = useFacilities()
  const dbFacilities = (facilitiesQuery.data || []).map((f: any) => ({
    id: f.id,
    name: f.name || "",
    type: f.type || "إداري",
    location: f.location || "",
    address: f.address || "",
    area: f.area || 0,
    builtUpArea: f.built_up_area || 0,
    landArea: f.land_area || 0,
    floors: f.floors || 1,
    rooms: (f.rooms as any[]) || [],
    status: f.status || "تشغيلي",
    condition: f.condition || "جيد",
    constructionYear: f.construction_year || 2020,
    manager: f.manager || "",
    contacts: (f.contacts as any[]) || [],
    systems: (f.systems as string[]) || [],
    documents: (f.documents as any[]) || [],
    lastInspection: f.last_inspection || "",
    nextInspection: f.next_inspection || "",
    occupancyRate: f.occupancy_rate || 0,
    monthlyOperatingCost: f.monthly_operating_cost || 0,
    notes: f.notes || "",
  })) as Facility[]
  const [facilities, setFacilities] = useState<Facility[]>([])
  
  useEffect(() => {
    if (dbFacilities.length > 0) setFacilities(dbFacilities)
  }, [facilitiesQuery.data])
  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState<string>("all")
  const [filterType, setFilterType] = useState<string>("all")
  const [selectedFacility, setSelectedFacility] = useState<Facility | null>(null)
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [editingFacility, setEditingFacility] = useState<Facility | null>(null)

  const filtered = useMemo(() => facilities.filter(f => {
    const matchSearch = !search || f.name.includes(search) || f.id.includes(search) || f.location.includes(search)
    const matchStatus = filterStatus === "all" || f.status === filterStatus
    const matchType = filterType === "all" || f.type === filterType
    return matchSearch && matchStatus && matchType
  }), [facilities, search, filterStatus, filterType])

  // Expiry alerts: docs expiring within 30 days or already expired
  const expiryAlerts = useMemo(() => {
    const alerts: { facility: string; doc: string; days: number; status: string }[] = []
    facilities.forEach(f => {
      f.documents.forEach(d => {
        const days = getDaysUntilExpiry(d.expiryDate)
        if (days <= 30) {
          alerts.push({ facility: f.name, doc: d.name, days, status: days < 0 ? "منتهي" : "قريب الانتهاء" })
        }
      })
    })
    return alerts.sort((a, b) => a.days - b.days)
  }, [facilities])

  const stats = useMemo(() => ({
    total: facilities.length,
    operational: facilities.filter(f => f.status === "تشغيلي").length,
    maintenance: facilities.filter(f => f.status === "صيانة").length,
    totalArea: facilities.reduce((s, f) => s + f.area, 0),
    totalCost: facilities.reduce((s, f) => s + f.monthlyOperatingCost, 0),
    expiredDocs: facilities.reduce((s, f) => s + f.documents.filter(d => getDaysUntilExpiry(d.expiryDate) < 0).length, 0),
    expiringDocs: facilities.reduce((s, f) => s + f.documents.filter(d => { const days = getDaysUntilExpiry(d.expiryDate); return days >= 0 && days <= 30 }).length, 0),
  }), [facilities])

  const handleAddFacility = (facility: Facility) => {
    setFacilities(prev => [facility, ...prev])
  }

  const handleEditFacility = (facility: Facility) => {
    setFacilities(prev => prev.map(f => f.id === facility.id ? facility : f))
    // Update selected facility if viewing
    if (selectedFacility?.id === facility.id) {
      setSelectedFacility(facility)
    }
  }

  const [deleteId, setDeleteId] = useState<string | null>(null)

  const handleDelete = (id: string) => {
    setDeleteId(id)
  }

  const confirmDelete = () => {
    if (deleteId) {
      setFacilities(prev => prev.filter(f => f.id !== deleteId))
      toast.success("تم حذف المرفق")
      setDeleteId(null)
    }
  }

  const handleStatusChange = (id: string, newStatus: Facility["status"]) => {
    setFacilities(prev => prev.map(f => f.id === id ? { ...f, status: newStatus } : f))
    toast.success(`تم تحديث حالة المرفق إلى: ${newStatus}`)
    setSelectedFacility(prev => prev && prev.id === id ? { ...prev, status: newStatus } : prev)
  }

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "نظرة عامة", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً لبيانات المرافق مع توصيات" },
    { id: "efficiency", label: "تحليل الكفاءة", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل كفاءة العمليات وحدد فرص التحسين" },
    { id: "risks", label: "تقييم المخاطر", icon: AlertTriangle, color: "text-red-500", bgColor: "bg-red-500/10", prompt: "حدد المخاطر المحتملة وقدم خطط التخفيف" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات سجل المرافق`



  return (
    <Layout title="سجل المرافق" subtitle="إدارة المباني والمرافق وأنظمتها ووثائقها">
      <div className="space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="إجمالي المرافق" value={stats.total} icon={Building} variant="blue"
            subStats={[
              { label: "تشغيلي", value: stats.operational },
              { label: "صيانة", value: stats.maintenance },
            ]} />
          <StatCard title="إجمالي المساحة" value={`${stats.totalArea.toLocaleString("ar-SA")} م²`} icon={Layers} variant="green" />
          <StatCard title="تكاليف التشغيل الشهرية" value={formatCurrencySAR(stats.totalCost)} icon={DollarSign} variant="yellow" />
          <StatCard title="وثائق تحتاج اهتمام" value={stats.expiredDocs + stats.expiringDocs} icon={AlertTriangle} variant="peach"
            subStats={[
              { label: "منتهية", value: stats.expiredDocs },
              { label: "قريبة الانتهاء", value: stats.expiringDocs },
            ]}
            trend={(stats.expiredDocs + stats.expiringDocs) > 0 ? { value: "تتطلب متابعة", isPositive: false } : undefined} />
        </div>

        {/* Expiry Alerts Banner */}
        {expiryAlerts.length > 0 && (
          <Card className="border-warning/50 bg-warning/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle className="h-5 w-5 text-warning" />
                <h3 className="font-semibold text-sm">تنبيهات الوثائق والتراخيص ({expiryAlerts.length})</h3>
              </div>
              <div className="space-y-2 max-h-[120px] overflow-y-auto">
                {expiryAlerts.map((alert, i) => (
                  <div key={i} className={`flex items-center justify-between text-xs px-3 py-2 rounded-lg ${alert.days < 0 ? 'bg-destructive/10 text-destructive' : 'bg-warning/10 text-warning-foreground'}`}>
                    <span className="font-medium">{alert.facility} — {alert.doc}</span>
                    <Badge variant="outline" className={`text-[10px] ${alert.days < 0 ? 'border-destructive text-destructive' : 'border-warning text-warning-foreground'}`}>
                      {alert.days < 0 ? `منتهي منذ ${Math.abs(alert.days)} يوم` : `ينتهي خلال ${alert.days} يوم`}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Toolbar */}
        <Card className="shadow-elegant">
          <CardContent className="p-4">
            <div className="flex flex-wrap gap-3 items-center justify-between">
              <div className="flex flex-wrap gap-3 items-center flex-1">
                <div className="relative flex-1 min-w-[220px] max-w-md">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="بحث بالاسم أو الرقم أو الموقع..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
                </div>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-[140px]"><SelectValue placeholder="الحالة" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل الحالات</SelectItem>
                    <SelectItem value="تشغيلي">تشغيلي</SelectItem>
                    <SelectItem value="صيانة">صيانة</SelectItem>
                    <SelectItem value="متوقف">متوقف</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterType} onValueChange={setFilterType}>
                  <SelectTrigger className="w-[140px]"><SelectValue placeholder="النوع" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل الأنواع</SelectItem>
                    {facilityTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <Button className="btn-primary" onClick={() => setShowAddDialog(true)}>
                <Plus className="h-4 w-4 ml-1" /> إضافة مرفق
              </Button>
              <AddFacilityDialog
                open={showAddDialog}
                onOpenChange={setShowAddDialog}
                onAdd={handleAddFacility}
                facilityCount={facilities.length}
              />
            </div>
          </CardContent>
        </Card>

        {/* Facilities Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((f, i) => (
            <motion.div key={f.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card className="shadow-elegant hover:shadow-strong transition-all cursor-pointer" onClick={() => setSelectedFacility(f)}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex gap-2">
                      <Badge className={statusColor(f.status)}>{f.status}</Badge>
                      <Badge className={conditionColor(f.condition)}>{f.condition}</Badge>
                    </div>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Building className="h-5 w-5 text-primary" /> {f.name}
                    </CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <MapPin className="h-3 w-3" /> {f.location}
                    </div>
                    <div className="text-left font-mono text-xs text-primary">{f.id}</div>
                    <div><span className="text-muted-foreground">النوع:</span> {f.type}</div>
                    <div><span className="text-muted-foreground">المساحة:</span> {f.area.toLocaleString("ar-SA")} م²</div>
                    <div><span className="text-muted-foreground">الطوابق:</span> {f.floors}</div>
                    <div><span className="text-muted-foreground">الغرف:</span> {f.rooms.length}</div>
                  </div>

                  {/* Occupancy */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-muted-foreground">نسبة الإشغال</span>
                      <span className="font-medium">{f.occupancyRate}%</span>
                    </div>
                    <Progress value={f.occupancyRate} className="h-2" />
                  </div>

                  {/* Systems */}
                  <div className="flex flex-wrap gap-1">
                    {f.systems.slice(0, 4).map(s => <Badge key={s} variant="outline" className="text-xs">{s}</Badge>)}
                    {f.systems.length > 4 && <Badge variant="outline" className="text-xs">+{f.systems.length - 4}</Badge>}
                  </div>

                  {/* Doc alerts */}
                  {(() => {
                    const expired = f.documents.filter(d => getDaysUntilExpiry(d.expiryDate) < 0).length
                    const expiring = f.documents.filter(d => { const days = getDaysUntilExpiry(d.expiryDate); return days >= 0 && days <= 30 }).length
                    return (
                      <>
                        {expired > 0 && (
                          <div className="flex items-center gap-1 text-xs text-destructive bg-destructive/10 px-2 py-1 rounded-lg">
                            <AlertTriangle className="h-3 w-3" /> {expired} وثيقة منتهية
                          </div>
                        )}
                        {expiring > 0 && (
                          <div className="flex items-center gap-1 text-xs bg-warning/10 px-2 py-1 rounded-lg">
                            <AlertTriangle className="h-3 w-3 text-warning" /> {expiring} وثيقة تنتهي خلال 30 يوم
                          </div>
                        )}
                      </>
                    )
                  })()}

                  <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t">
                    <span>المسؤول: {f.manager}</span>
                    <span>{formatCurrencySAR(f.monthlyOperatingCost)}/شهر</span>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
          {filtered.length === 0 && (
            <div className="col-span-2 text-center py-12 text-muted-foreground">لا توجد مرافق مطابقة للبحث</div>
          )}
        </div>

        {/* Facility Detail Dialog */}
        <Dialog open={!!selectedFacility} onOpenChange={() => setSelectedFacility(null)}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            {selectedFacility && (
              <>
                <DialogHeader>
                  <DialogTitle className="grid grid-cols-[1fr_auto] items-center gap-2">
                    <div className="flex items-center gap-3 flex-wrap">
                      <Building className="h-6 w-6 text-primary" />
                      <span className="text-lg">{selectedFacility.name}</span>
                      <span className="font-mono text-sm text-primary">{selectedFacility.id}</span>
                      <Badge className={statusColor(selectedFacility.status)}>{selectedFacility.status}</Badge>
                      <Badge className={conditionColor(selectedFacility.condition)}>{selectedFacility.condition}</Badge>
                    </div>
                    <PrintShareButtons
                      title={`بيانات مرفق — ${selectedFacility.name}`}
                      formCode={selectedFacility.id}
                      getPrintContent={() => buildInfoGridHTML([
                        { label: "رقم المرفق", value: selectedFacility.id },
                        { label: "الاسم", value: selectedFacility.name },
                        { label: "النوع", value: selectedFacility.type },
                        { label: "الحالة", value: selectedFacility.status },
                        { label: "الحالة الإنشائية", value: selectedFacility.condition },
                        { label: "المساحة", value: `${selectedFacility.area} م²` },
                        { label: "عدد الطوابق", value: String(selectedFacility.floors) },
                        { label: "عدد الغرف", value: String(selectedFacility.rooms.length) },
                        { label: "العنوان", value: selectedFacility.address },
                        { label: "المدير", value: selectedFacility.manager },
                        { label: "الهاتف", value: selectedFacility.contacts?.[0]?.phone || "—" },
                      ]) + buildTableHTML(["الغرفة", "النوع", "الطابق", "السعة"],
                        selectedFacility.rooms.map(r => [r.name, r.type, String(r.floor), String(r.capacity)])
                      )}
                    />
                  </DialogTitle>
                </DialogHeader>

                <Tabs defaultValue="info" className="mt-4" dir="rtl">
                  <FormTabs
                    tabs={[
                      { id: "info", label: "المعلومات", icon: FileText },
                      { id: "location", label: "الموقع", icon: MapPin },
                      { id: "rooms", label: `الغرف (${selectedFacility.rooms.length})`, icon: Building },
                      { id: "systems", label: "الأنظمة", icon: Shield },
                      { id: "docs", label: `الوثائق (${selectedFacility.documents.length})`, icon: FileText },
                      { id: "contacts", label: "جهات الاتصال", icon: Users },
                    ]}
                    activeTab={"info"}
                    onTabChange={() => {}}
                  />

                  {/* Info Tab */}
                  <TabsContent value="info" className="space-y-4" dir="rtl">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4 text-sm">
                      <div className="space-y-1">
                        <p className="text-muted-foreground text-xs">النوع</p>
                        <p className="font-medium">{selectedFacility.type}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-muted-foreground text-xs">الموقع</p>
                        <p className="font-medium flex items-center gap-1"><MapPin className="h-3 w-3" /> {selectedFacility.location}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-muted-foreground text-xs">العنوان</p>
                        <p className="font-medium text-xs">{selectedFacility.address}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-muted-foreground text-xs">المسؤول</p>
                        <p className="font-medium">{selectedFacility.manager}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-muted-foreground text-xs">سنة البناء</p>
                        <p className="font-medium">{selectedFacility.constructionYear}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-muted-foreground text-xs">التفتيش التالي</p>
                        <p className="font-medium">{formatDate(selectedFacility.nextInspection)}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-muted-foreground text-xs">المساحة الإجمالية</p>
                        <p className="font-bold text-lg">{selectedFacility.area.toLocaleString("ar-SA")} م²</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-muted-foreground text-xs">المساحة المبنية</p>
                        <p className="font-medium">{selectedFacility.builtUpArea.toLocaleString("ar-SA")} م²</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-muted-foreground text-xs">مساحة الأرض</p>
                        <p className="font-medium">{selectedFacility.landArea.toLocaleString("ar-SA")} م²</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-muted-foreground text-xs">الطوابق</p>
                        <p className="font-medium">{selectedFacility.floors}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-muted-foreground text-xs">آخر تفتيش</p>
                        <p className="font-medium">{formatDate(selectedFacility.lastInspection)}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-muted-foreground text-xs">التكلفة الشهرية</p>
                        <p className="font-bold text-primary">{formatCurrencySAR(selectedFacility.monthlyOperatingCost)}</p>
                      </div>
                    </div>

                    {/* Occupancy */}
                    <div className="p-4 rounded-xl border bg-muted/30">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium">نسبة الإشغال</span>
                        <span className="text-sm font-bold">{selectedFacility.occupancyRate}%</span>
                      </div>
                      <Progress value={selectedFacility.occupancyRate} className="h-3" />
                    </div>

                    {selectedFacility.notes && (
                      <div className="p-3 bg-muted/50 rounded-lg text-sm text-muted-foreground">
                        <strong>ملاحظات:</strong> {selectedFacility.notes}
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex gap-2 pt-2 flex-wrap">
                      <Button variant="outline" onClick={() => { setEditingFacility(selectedFacility); setSelectedFacility(null) }}>
                        <Edit className="h-4 w-4 ml-1" /> تعديل البيانات
                      </Button>
                      <Select onValueChange={(v) => handleStatusChange(selectedFacility.id, v as Facility["status"])}>
                        <SelectTrigger className="w-[160px]"><SelectValue placeholder="تغيير الحالة" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="تشغيلي">تشغيلي</SelectItem>
                          <SelectItem value="صيانة">صيانة</SelectItem>
                          <SelectItem value="متوقف">متوقف</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button variant="outline" onClick={() => toast.info("جدولة تفتيش قيد التطوير")}>
                        <Calendar className="h-4 w-4 ml-1" /> جدولة تفتيش
                      </Button>
                      <Button variant="outline" onClick={() => toast.success("تم تصدير بيانات المرفق")}>
                        <FileText className="h-4 w-4 ml-1" /> تصدير
                      </Button>
                      <Button variant="destructive" size="sm" onClick={() => { handleDelete(selectedFacility.id); setSelectedFacility(null) }}>
                        <Trash2 className="h-4 w-4 ml-1" /> حذف
                      </Button>
                    </div>
                  </TabsContent>

                  {/* Location Tab */}
                  <TabsContent value="location" className="space-y-4" dir="rtl">
                    {(() => {
                      const loc = selectedFacility.facilityLocation
                      return loc ? (
                        <>
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4 text-sm">
                            <div className="space-y-1">
                              <p className="text-muted-foreground text-xs">المنطقة</p>
                              <p className="font-medium">{loc.region || "—"}</p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-muted-foreground text-xs">المدينة</p>
                              <p className="font-medium">{loc.city || "—"}</p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-muted-foreground text-xs">الحي</p>
                              <p className="font-medium">{loc.neighborhood || "—"}</p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-muted-foreground text-xs">الشارع</p>
                              <p className="font-medium">{loc.street || "—"}</p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-muted-foreground text-xs">الرمز البريدي</p>
                              <p className="font-medium">{loc.postalCode || "—"}</p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-muted-foreground text-xs">الإحداثيات</p>
                              <p className="font-medium font-mono text-xs" dir="ltr">{loc.lat && loc.lng ? `${loc.lat}, ${loc.lng}` : "—"}</p>
                            </div>
                          </div>
                          {loc.lat && loc.lng && (
                            <div className="rounded-xl overflow-hidden border h-[300px]">
                              <iframe
                                width="100%"
                                height="100%"
                                style={{ border: 0 }}
                                loading="lazy"
                                src={`https://www.openstreetmap.org/export/embed.html?bbox=${loc.lng - 0.01},${loc.lat - 0.01},${loc.lng + 0.01},${loc.lat + 0.01}&layer=mapnik&marker=${loc.lat},${loc.lng}`}
                              />
                            </div>
                          )}
                        </>
                      ) : (
                        <p className="text-center py-6 text-muted-foreground">لم يتم تحديد موقع لهذا المرفق</p>
                      )
                    })()}
                  </TabsContent>

                  {/* Rooms Tab */}
                  <TabsContent value="rooms">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-right">اسم الغرفة</TableHead>
                          <TableHead className="text-right">الطابق</TableHead>
                          <TableHead className="text-right">النوع</TableHead>
                          <TableHead className="text-right">المساحة (م²)</TableHead>
                          <TableHead className="text-right">السعة</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedFacility.rooms.map((room, i) => (
                          <TableRow key={i}>
                            <TableCell className="font-medium">{room.name}</TableCell>
                            <TableCell>{room.floor === 0 ? "أرضي" : `الطابق ${room.floor}`}</TableCell>
                            <TableCell><Badge variant="outline">{room.type}</Badge></TableCell>
                            <TableCell>{room.area}</TableCell>
                            <TableCell>{room.capacity ? `${room.capacity} شخص` : "—"}</TableCell>
                          </TableRow>
                        ))}
                        {selectedFacility.rooms.length === 0 && (
                          <TableRow><TableCell colSpan={5} className="text-center py-6 text-muted-foreground">لم تُسجَّل غرف بعد</TableCell></TableRow>
                        )}
                      </TableBody>
                    </Table>
                    <div className="mt-3 p-3 rounded-lg bg-muted/30 text-sm flex justify-between">
                      <span>إجمالي الغرف: <strong>{selectedFacility.rooms.length}</strong></span>
                      <span>إجمالي مساحة الغرف: <strong>{selectedFacility.rooms.reduce((s, r) => s + r.area, 0)} م²</strong></span>
                      <span>إجمالي السعة: <strong>{selectedFacility.rooms.reduce((s, r) => s + (r.capacity || 0), 0)} شخص</strong></span>
                    </div>
                  </TabsContent>

                  {/* Systems Tab */}
                  <TabsContent value="systems">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {selectedFacility.systems.map((sys, i) => (
                        <div key={i} className="p-4 rounded-xl border bg-card flex items-center gap-3 hover:shadow-sm transition-shadow">
                          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                            <Shield className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <p className="font-medium text-sm">{sys}</p>
                            <p className="text-xs text-muted-foreground">نشط</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </TabsContent>

                  {/* Docs Tab */}
                  <TabsContent value="docs">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-right">اسم الوثيقة</TableHead>
                          <TableHead className="text-right">النوع</TableHead>
                          <TableHead className="text-right">تاريخ الإصدار</TableHead>
                          <TableHead className="text-right">تاريخ الانتهاء</TableHead>
                          <TableHead className="text-right">الحالة</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedFacility.documents.map((doc, i) => {
                          const alert = getDocAlertStatus(doc.expiryDate)
                          return (
                          <TableRow key={i} className={alert.urgent ? "bg-destructive/5" : ""}>
                            <TableCell className="font-medium">{doc.name}</TableCell>
                            <TableCell><Badge variant="outline">{doc.type}</Badge></TableCell>
                            <TableCell className="text-sm">{formatDate(doc.issueDate)}</TableCell>
                            <TableCell className="text-sm">{formatDate(doc.expiryDate)}</TableCell>
                            <TableCell>
                              <Badge className={alert.color}>{alert.label}</Badge>
                            </TableCell>
                          </TableRow>
                          )
                        })}
                        {selectedFacility.documents.length === 0 && (
                          <TableRow><TableCell colSpan={5} className="text-center py-6 text-muted-foreground">لم تُرفق وثائق بعد</TableCell></TableRow>
                        )}
                      </TableBody>
                    </Table>
                    {selectedFacility.documents.some(d => getDaysUntilExpiry(d.expiryDate) <= 30) && (
                      <div className="mt-3 space-y-2">
                        {selectedFacility.documents.filter(d => getDaysUntilExpiry(d.expiryDate) < 0).length > 0 && (
                          <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-sm text-destructive flex items-center gap-2">
                            <AlertTriangle className="h-4 w-4" />
                            يوجد {selectedFacility.documents.filter(d => getDaysUntilExpiry(d.expiryDate) < 0).length} وثيقة منتهية الصلاحية تتطلب تجديد فوري
                          </div>
                        )}
                        {selectedFacility.documents.filter(d => { const days = getDaysUntilExpiry(d.expiryDate); return days >= 0 && days <= 30 }).length > 0 && (
                          <div className="p-3 rounded-lg bg-warning/10 border border-warning/20 text-sm flex items-center gap-2">
                            <AlertTriangle className="h-4 w-4 text-warning" />
                            <span>يوجد {selectedFacility.documents.filter(d => { const days = getDaysUntilExpiry(d.expiryDate); return days >= 0 && days <= 30 }).length} وثيقة ستنتهي خلال 30 يوم</span>
                          </div>
                        )}
                      </div>
                    )}
                  </TabsContent>

                  {/* Contacts Tab */}
                  <TabsContent value="contacts">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {selectedFacility.contacts.map((c, i) => (
                        <div key={i} className="p-4 rounded-xl border bg-card space-y-2">
                          <div className="flex items-center gap-2">
                            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                              <Users className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                              <p className="font-medium">{c.name}</p>
                              <p className="text-xs text-muted-foreground">{c.role}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4 text-sm">
                            <span className="flex items-center gap-1"><Phone className="h-3 w-3" /> {c.phone}</span>
                            <span className="flex items-center gap-1"><Mail className="h-3 w-3" /> {c.email}</span>
                          </div>
                        </div>
                      ))}
                      {selectedFacility.contacts.length === 0 && (
                        <p className="text-center py-6 text-muted-foreground col-span-2">لم تُسجَّل جهات اتصال بعد</p>
                      )}
                    </div>
                  </TabsContent>
                </Tabs>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* Edit Facility Dialog */}
        {editingFacility && (
          <EditFacilityDialog
            open={!!editingFacility}
            onOpenChange={(v) => { if (!v) setEditingFacility(null) }}
            facility={editingFacility}
            onSave={handleEditFacility}
          />
        )}
        {/* تأكيد الحذف */}
        <ConfirmDialog
          open={!!deleteId}
          onOpenChange={(v) => { if (!v) setDeleteId(null) }}
          onConfirm={confirmDelete}
          title="حذف المرفق"
          description="هل أنت متأكد من حذف هذا المرفق؟ سيتم حذف جميع البيانات المرتبطة به نهائياً ولا يمكن التراجع عن هذا الإجراء."
          confirmText="حذف"
          cancelText="إلغاء"
          variant="danger"
        />

        <PageAIAnalysisPanel title="تحليلات سجل المرافق" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  )
}
