import { useState } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Switch } from "@/components/ui/switch"
import { toast } from "@/components/ui/sonner"
import { supabase } from "@/integrations/supabase/client"
import { StatCard } from "@/components/StatCard"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { AIResultSheet } from "@/components/events/AIResultSheet"
import { useAcademyRoutes, type AcademyRoute } from "@/hooks/useAcademyRoutes"
import { statusColor, printRouteCard } from "@/utils/academyHelpers"
import {
  Search, Plus, Printer, CheckCircle2, Users, Sparkles,
  MapPin, Route, Edit, Trash2, Navigation, XCircle
} from "lucide-react"

export default function TransportRoutes() {
  const { routes: dbRoutes, isLoading, createRoute: createRouteMut, updateRoute: updateRouteMut, deleteRoute: deleteRouteMut } = useAcademyRoutes()
  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [filterAcademy, setFilterAcademy] = useState("all")
  const [selectedRoute, setSelectedRoute] = useState<any>(null)
  const [showNewRoute, setShowNewRoute] = useState(false)
  const [editingRoute, setEditingRoute] = useState<any>(null)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [showAiSheet, setShowAiSheet] = useState(false)

  // Map DB routes to UI format
  const routes = dbRoutes.map(r => ({
    id: r.id, routeName: r.route_name, academy: r.academy, driver: r.driver,
    driverPhone: r.driver_phone, vehicle: r.vehicle, vehiclePlate: r.vehicle_plate,
    totalStudents: r.total_students, pickupPoints: Array.isArray(r.pickup_stops) ? r.pickup_stops.length : 0,
    distanceKm: Number(r.distance_km), estimatedDuration: r.estimated_duration,
    startTime: r.start_time, endTime: r.end_time, status: r.status,
    supervisor: r.supervisor, supervisorPhone: r.supervisor_phone,
    companyName: r.company_name, contractNumber: r.contract_number,
    pricePerTrip: Number(r.price_per_trip), notes: r.notes, isActive: r.is_active,
    pickupStops: Array.isArray(r.pickup_stops) ? r.pickup_stops : [],
    createdDate: r.created_at?.split("T")[0] || "",
  }))

  const emptyRouteForm = {
    routeName: "", academy: "أكاديمية الأمل", driver: "", driverPhone: "",
    vehicle: "", vehiclePlate: "", totalStudents: 0, distanceKm: 0,
    estimatedDuration: 0, startTime: "06:00", endTime: "07:00",
    supervisor: "", supervisorPhone: "", companyName: "شركة النقل المتكامل",
    contractNumber: "", pricePerTrip: 0, notes: "", isActive: true,
    pickupStops: [{ name: "", studentsCount: 0, time: "06:00" }] as { name: string; studentsCount: number; time: string }[],
  }
  const [routeForm, setRouteForm] = useState(emptyRouteForm)

  const handleAIAnalysis = async () => {
    setAiLoading(true); setShowAiSheet(true)
    try {
      const { data, error } = await supabase.functions.invoke("academy-logistics-ai", { body: { type: "route_analysis", context: { routes: dbRoutes } } })
      if (error) { toast.error("حدث خطأ أثناء التحليل"); setAiResult("فشل التحليل"); return }
      setAiResult(data?.analysis || "لا توجد نتائج")
    } catch { toast.error("فشل الاتصال"); setAiResult("فشل الاتصال") }
    finally { setAiLoading(false) }
  }

  const handleSaveRoute = () => {
    if (!routeForm.routeName.trim()) { toast.error("يرجى إدخال اسم المسار"); return }
    if (!routeForm.driver.trim()) { toast.error("يرجى إدخال اسم السائق"); return }
    if (!routeForm.vehicle.trim()) { toast.error("يرجى إدخال بيانات المركبة"); return }
    const validStops = routeForm.pickupStops.filter(s => s.name.trim())
    const totalFromStops = validStops.reduce((sum, s) => sum + s.studentsCount, 0)
    const dbPayload = {
      route_name: routeForm.routeName, academy: routeForm.academy, driver: routeForm.driver,
      driver_phone: routeForm.driverPhone, vehicle: routeForm.vehicle, vehicle_plate: routeForm.vehiclePlate,
      total_students: totalFromStops || routeForm.totalStudents, distance_km: routeForm.distanceKm,
      estimated_duration: routeForm.estimatedDuration, start_time: routeForm.startTime, end_time: routeForm.endTime,
      supervisor: routeForm.supervisor, supervisor_phone: routeForm.supervisorPhone,
      company_name: routeForm.companyName, contract_number: routeForm.contractNumber,
      price_per_trip: routeForm.pricePerTrip, notes: routeForm.notes, is_active: routeForm.isActive,
      pickup_stops: validStops, status: routeForm.isActive ? "نشط" : "غير نشط",
    }
    if (editingRoute) {
      updateRouteMut.mutate({ id: editingRoute.id, ...dbPayload })
      setEditingRoute(null)
    } else {
      createRouteMut.mutate(dbPayload)
    }
    setRouteForm(emptyRouteForm); setShowNewRoute(false)
  }

  const handleEditRoute = (route: any) => {
    setEditingRoute(route)
    setRouteForm({
      routeName: route.routeName, academy: route.academy, driver: route.driver,
      driverPhone: route.driverPhone, vehicle: route.vehicle, vehiclePlate: route.vehiclePlate,
      totalStudents: route.totalStudents, distanceKm: route.distanceKm,
      estimatedDuration: route.estimatedDuration, startTime: route.startTime, endTime: route.endTime,
      supervisor: route.supervisor, supervisorPhone: route.supervisorPhone,
      companyName: route.companyName, contractNumber: route.contractNumber,
      pricePerTrip: route.pricePerTrip, notes: route.notes, isActive: route.isActive,
      pickupStops: route.pickupStops.length > 0 ? [...route.pickupStops] : [{ name: "", studentsCount: 0, time: "06:00" }],
    })
    setShowNewRoute(true)
  }

  const handleDeleteRoute = (route: any) => {
    deleteRouteMut.mutate(route.id)
    if (selectedRoute?.id === route.id) setSelectedRoute(null)
  }

  const handleToggleRouteStatus = (route: any) => {
    updateRouteMut.mutate({ id: route.id, is_active: !route.isActive, status: route.isActive ? "غير نشط" : "نشط" })
  }

  const addPickupStop = () => setRouteForm(prev => ({ ...prev, pickupStops: [...prev.pickupStops, { name: "", studentsCount: 0, time: "" }] }))
  const removePickupStop = (idx: number) => setRouteForm(prev => ({ ...prev, pickupStops: prev.pickupStops.filter((_, i) => i !== idx) }))
  const updatePickupStop = (idx: number, field: string, value: string | number) => {
    setRouteForm(prev => ({ ...prev, pickupStops: prev.pickupStops.map((s, i) => i === idx ? { ...s, [field]: value } : s) }))
  }

  const filteredRoutes = routes.filter(r => {
    if (search && !r.routeName.includes(search) && !r.academy.includes(search) && !r.driver.includes(search) && !r.id.includes(search)) return false
    if (filterStatus !== "all" && r.status !== filterStatus) return false
    if (filterAcademy !== "all" && r.academy !== filterAcademy) return false
    return true
  })

  const academies = [...new Set(routes.map(r => r.academy))]
  const totalStudents = routes.reduce((s, r) => s + r.totalStudents, 0)
  const activeRoutes = routes.filter(r => r.isActive).length
  const totalPickups = routes.reduce((s, r) => s + r.pickupPoints, 0)
  const totalDistance = routes.reduce((s, r) => s + r.distanceKm, 0)

  return (
    <Layout title="سجل المسارات">
      <div className="space-y-5" dir="rtl">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard title="مسارات نشطة" value={activeRoutes} icon={Route} variant="primary" subtitle="من إجمالي المسارات" />
          <StatCard title="إجمالي الطلاب" value={totalStudents} icon={Users} variant="blue" subtitle="في جميع المسارات" unit="طالب" />
          <StatCard title="نقاط التجميع" value={totalPickups} icon={MapPin} variant="amber" subtitle="محطات الركوب" unit="محطة" />
          <StatCard title="إجمالي المسافات" value={totalDistance} icon={Navigation} variant="green" subtitle="المسافة اليومية" unit="كم" />
        </div>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle className="text-base flex items-center gap-2"><MapPin className="h-5 w-5 text-primary" /> سجل المسارات ({filteredRoutes.length})</CardTitle>
              <div className="flex flex-wrap gap-2">
                <div className="relative"><Search className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="pr-9 w-48" placeholder="بحث..." value={search} onChange={e => setSearch(e.target.value)} /></div>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-28"><SelectValue placeholder="الحالة" /></SelectTrigger>
                  <SelectContent><SelectItem value="all">الكل</SelectItem><SelectItem value="نشط">نشط</SelectItem><SelectItem value="غير نشط">غير نشط</SelectItem></SelectContent>
                </Select>
                <Select value={filterAcademy} onValueChange={setFilterAcademy}>
                  <SelectTrigger className="w-36"><SelectValue placeholder="الأكاديمية" /></SelectTrigger>
                  <SelectContent><SelectItem value="all">كل الأكاديميات</SelectItem>{academies.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
                </Select>
                <Button size="sm" variant="outline" onClick={handleAIAnalysis} className="gap-1"><Sparkles className="h-3.5 w-3.5" /> تحليل ذكي</Button>
                <Button size="sm" onClick={() => { setEditingRoute(null); setRouteForm(emptyRouteForm); setShowNewRoute(true) }} className="gap-1"><Plus className="h-3.5 w-3.5" /> إنشاء مسار</Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader><TableRow>
                <TableHead>الرقم</TableHead><TableHead>المسار</TableHead><TableHead>الأكاديمية</TableHead><TableHead>الشركة</TableHead>
                <TableHead>السائق</TableHead><TableHead>المركبة</TableHead><TableHead>الطلاب</TableHead><TableHead>المحطات</TableHead>
                <TableHead>المسافة</TableHead><TableHead>الأوقات</TableHead><TableHead>الحالة</TableHead><TableHead>إجراءات</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {filteredRoutes.map(r => (
                  <TableRow key={r.id} className="cursor-pointer" onClick={() => setSelectedRoute(r)}>
                    <TableCell className="font-mono text-xs">{r.id}</TableCell>
                    <TableCell className="font-medium">{r.routeName}</TableCell>
                    <TableCell>{r.academy}</TableCell>
                    <TableCell className="text-xs">{r.companyName}</TableCell>
                    <TableCell>{r.driver}</TableCell>
                    <TableCell className="text-xs">{r.vehiclePlate}</TableCell>
                    <TableCell><Badge variant="outline" className="gap-1"><Users className="h-3 w-3" />{r.totalStudents}</Badge></TableCell>
                    <TableCell>{r.pickupPoints}</TableCell>
                    <TableCell>{r.distanceKm} كم</TableCell>
                    <TableCell className="text-xs font-mono">{r.startTime} - {r.endTime}</TableCell>
                    <TableCell><Badge className={statusColor(r.status)}>{r.status}</Badge></TableCell>
                    <TableCell onClick={e => e.stopPropagation()}>
                      <RowActionsMenu
                        onView={() => setSelectedRoute(r)} onEdit={() => handleEditRoute(r)} onDelete={() => handleDeleteRoute(r)}
                        printConfig={{ title: `بطاقة المسار: ${r.routeName}`, formCode: "AC-RT", getContentHTML: () => `<table><tr><th>المسار</th><td>${r.routeName}</td><th>السائق</th><td>${r.driver}</td></tr></table>` }}
                        extraActions={[{ label: r.isActive ? "تعطيل" : "تفعيل", icon: r.isActive ? <XCircle className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />, onClick: () => handleToggleRouteStatus(r) }]}
                      />
                    </TableCell>
                  </TableRow>
                ))}
                {filteredRoutes.length === 0 && <TableRow><TableCell colSpan={12} className="text-center py-8 text-muted-foreground">لا توجد مسارات مطابقة</TableCell></TableRow>}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Route Detail Sheet */}
        <Sheet open={!!selectedRoute} onOpenChange={() => setSelectedRoute(null)}>
          <SheetContent side="left" className="w-[480px] sm:w-[560px]">
            <SheetHeader><SheetTitle className="text-right pt-4 flex items-center gap-2"><Route className="h-5 w-5 text-primary" /> تفاصيل المسار {selectedRoute?.id}</SheetTitle></SheetHeader>
            {selectedRoute && (
              <ScrollArea className="h-[calc(100vh-120px)] mt-4" dir="ltr">
                <div className="space-y-4 px-1" dir="rtl">
                  <div className="form-container">
                    <h3 className="section-title"><span className="section-number">1</span> البيانات الأساسية</h3>
                    {[["رقم المسار", selectedRoute.id], ["اسم المسار", selectedRoute.routeName], ["الأكاديمية", selectedRoute.academy], ["الحالة", selectedRoute.status]].map(([k, v]) => (
                      <div key={k} className="flex justify-between border-b border-border/50 pb-1.5"><span className="text-xs text-muted-foreground">{k}</span><span className="text-sm font-medium">{v}</span></div>
                    ))}
                  </div>
                  <div className="form-container gold">
                    <h3 className="section-title gold"><span className="section-number gold">2</span> شركة النقل</h3>
                    {[["الشركة", selectedRoute.companyName], ["رقم العقد", selectedRoute.contractNumber], ["سعر الرحلة", `${selectedRoute.pricePerTrip} ر.س`]].map(([k, v]) => (
                      <div key={k} className="flex justify-between border-b border-border/50 pb-1.5"><span className="text-xs text-muted-foreground">{k}</span><span className="text-sm font-medium">{v}</span></div>
                    ))}
                  </div>
                  <div className="form-container">
                    <h3 className="section-title"><span className="section-number">3</span> السائق والمركبة</h3>
                    {[["السائق", selectedRoute.driver], ["هاتف السائق", selectedRoute.driverPhone], ["المركبة", selectedRoute.vehicle], ["لوحة المركبة", selectedRoute.vehiclePlate], ["المشرف", selectedRoute.supervisor]].map(([k, v]) => (
                      <div key={k} className="flex justify-between border-b border-border/50 pb-1.5"><span className="text-xs text-muted-foreground">{k}</span><span className="text-sm font-medium">{v}</span></div>
                    ))}
                  </div>
                  <div className="form-container gold">
                    <h3 className="section-title gold"><span className="section-number gold">4</span> محطات التجميع</h3>
                    <div className="space-y-1.5">
                      {selectedRoute.pickupStops.map((stop, i) => (
                        <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-card border border-border/30">
                          <div className="section-number w-6 h-6 text-[10px]">{i + 1}</div>
                          <div className="flex-1"><p className="text-sm font-medium">{stop.name}</p><p className="text-xs text-muted-foreground">{stop.studentsCount} طالب • {stop.time}</p></div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-2 pt-3">
                    <Button size="sm" className="flex-1 gap-1" onClick={() => printRouteCard(selectedRoute)}><Printer className="h-4 w-4" /> طباعة</Button>
                    <Button size="sm" variant="outline" className="flex-1 gap-1" onClick={() => { handleEditRoute(selectedRoute); setSelectedRoute(null) }}><Edit className="h-4 w-4" /> تعديل</Button>
                  </div>
                </div>
              </ScrollArea>
            )}
          </SheetContent>
        </Sheet>

        {/* New/Edit Route Dialog */}
        <Dialog open={showNewRoute} onOpenChange={(v) => { if (!v) { setShowNewRoute(false); setEditingRoute(null) } }}>
          <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col" dir="rtl">
            <DialogHeader><DialogTitle className="dialog-header-brand"><Route className="h-5 w-5" /> {editingRoute ? `تعديل المسار: ${editingRoute.routeName}` : "إنشاء مسار جديد"}</DialogTitle></DialogHeader>
            <Tabs defaultValue="basic" dir="rtl" className="flex-1 flex flex-col min-h-0">
              <TabsList className="grid grid-cols-2 w-full shrink-0">
                <TabsTrigger value="basic" className="gap-1 text-xs"><MapPin className="h-3.5 w-3.5" /> المسار والمحطات</TabsTrigger>
                <TabsTrigger value="details" className="gap-1 text-xs"><Users className="h-3.5 w-3.5" /> السائق والعقد</TabsTrigger>
              </TabsList>

              <TabsContent value="basic" className="flex-1 min-h-0 mt-3">
                <div className="overflow-y-auto max-h-[calc(90vh-220px)] space-y-5 py-1 pe-1">
                  <div className="form-container">
                    <h3 className="section-title"><span className="section-number">1</span> البيانات الأساسية</h3>
                    <div className="grid grid-cols-2 gap-3">
                      <div><Label className="text-xs">اسم المسار <span className="text-destructive">*</span></Label><Input placeholder="مثال: المسار الشرقي" value={routeForm.routeName} onChange={e => setRouteForm(p => ({ ...p, routeName: e.target.value }))} /></div>
                      <div><Label className="text-xs">الأكاديمية <span className="text-destructive">*</span></Label>
                        <Select value={routeForm.academy} onValueChange={v => setRouteForm(p => ({ ...p, academy: v }))}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent><SelectItem value="أكاديمية الأمل">أكاديمية الأمل</SelectItem><SelectItem value="أكاديمية النور">أكاديمية النور</SelectItem><SelectItem value="أكاديمية الرياض">أكاديمية الرياض</SelectItem></SelectContent>
                        </Select></div>
                      <div><Label className="text-xs">المسافة (كم)</Label><Input type="number" placeholder="35" value={routeForm.distanceKm || ""} onChange={e => setRouteForm(p => ({ ...p, distanceKm: +e.target.value }))} /></div>
                      <div><Label className="text-xs">المدة (دقيقة)</Label><Input type="number" placeholder="60" value={routeForm.estimatedDuration || ""} onChange={e => setRouteForm(p => ({ ...p, estimatedDuration: +e.target.value }))} /></div>
                      <div><Label className="text-xs">وقت الانطلاق</Label><Input type="time" value={routeForm.startTime} onChange={e => setRouteForm(p => ({ ...p, startTime: e.target.value }))} /></div>
                      <div><Label className="text-xs">وقت الوصول</Label><Input type="time" value={routeForm.endTime} onChange={e => setRouteForm(p => ({ ...p, endTime: e.target.value }))} /></div>
                    </div>
                  </div>
                  <div className="form-container gold">
                    <h3 className="section-title gold"><span className="section-number gold">2</span> محطات التجميع</h3>
                    <div className="space-y-2">
                      {routeForm.pickupStops.map((stop, idx) => (
                        <div key={idx} className="flex items-end gap-2 p-2 bg-card rounded-lg border border-border/30">
                          <div className="section-number w-6 h-6 text-[10px] shrink-0 mb-1">{idx + 1}</div>
                          <div className="flex-1 grid grid-cols-3 gap-2">
                            <div><Label className="text-[10px]">اسم المحطة</Label><Input className="h-8 text-xs" placeholder="محطة حي..." value={stop.name} onChange={e => updatePickupStop(idx, "name", e.target.value)} /></div>
                            <div><Label className="text-[10px]">عدد الطلاب</Label><Input className="h-8 text-xs" type="number" placeholder="5" value={stop.studentsCount || ""} onChange={e => updatePickupStop(idx, "studentsCount", +e.target.value)} /></div>
                            <div><Label className="text-[10px]">الوقت</Label><Input className="h-8 text-xs" type="time" value={stop.time} onChange={e => updatePickupStop(idx, "time", e.target.value)} /></div>
                          </div>
                          {routeForm.pickupStops.length > 1 && (
                            <Button size="sm" variant="ghost" className="h-8 w-8 p-0 shrink-0 mb-1" onClick={() => removePickupStop(idx)}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                          )}
                        </div>
                      ))}
                      <Button size="sm" variant="outline" onClick={addPickupStop} className="gap-1 w-full"><Plus className="h-3.5 w-3.5" /> إضافة محطة</Button>
                      <p className="text-xs text-muted-foreground text-center">إجمالي الطلاب: <span className="font-bold text-primary">{routeForm.pickupStops.reduce((s, st) => s + st.studentsCount, 0)}</span></p>
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="details" className="flex-1 min-h-0 mt-3">
                <div className="overflow-y-auto max-h-[calc(90vh-220px)] space-y-5 py-1 pe-1">
                  <div className="form-container">
                    <h3 className="section-title"><span className="section-number">3</span> السائق والمركبة</h3>
                    <div className="grid grid-cols-2 gap-3">
                      <div><Label className="text-xs">اسم السائق <span className="text-destructive">*</span></Label><Input placeholder="الاسم الكامل" value={routeForm.driver} onChange={e => setRouteForm(p => ({ ...p, driver: e.target.value }))} /></div>
                      <div><Label className="text-xs">هاتف السائق</Label><Input placeholder="05XXXXXXXX" value={routeForm.driverPhone} onChange={e => setRouteForm(p => ({ ...p, driverPhone: e.target.value }))} /></div>
                      <div><Label className="text-xs">المركبة <span className="text-destructive">*</span></Label><Input placeholder="حافلة HN-1234" value={routeForm.vehicle} onChange={e => setRouteForm(p => ({ ...p, vehicle: e.target.value }))} /></div>
                      <div><Label className="text-xs">لوحة المركبة</Label><Input placeholder="أ ب ج 1234" value={routeForm.vehiclePlate} onChange={e => setRouteForm(p => ({ ...p, vehiclePlate: e.target.value }))} /></div>
                      <div><Label className="text-xs">المشرف</Label><Input placeholder="اسم المشرف" value={routeForm.supervisor} onChange={e => setRouteForm(p => ({ ...p, supervisor: e.target.value }))} /></div>
                      <div><Label className="text-xs">هاتف المشرف</Label><Input placeholder="05XXXXXXXX" value={routeForm.supervisorPhone} onChange={e => setRouteForm(p => ({ ...p, supervisorPhone: e.target.value }))} /></div>
                    </div>
                  </div>
                  <div className="form-container gold">
                    <h3 className="section-title gold"><span className="section-number gold">4</span> شركة النقل والعقد</h3>
                    <div className="grid grid-cols-2 gap-3">
                      <div><Label className="text-xs">شركة النقل</Label><Input value={routeForm.companyName} onChange={e => setRouteForm(p => ({ ...p, companyName: e.target.value }))} /></div>
                      <div><Label className="text-xs">رقم العقد</Label><Input placeholder="CN-2026-XXX" value={routeForm.contractNumber} onChange={e => setRouteForm(p => ({ ...p, contractNumber: e.target.value }))} /></div>
                      <div><Label className="text-xs">سعر الرحلة (ر.س)</Label><Input type="number" placeholder="150" value={routeForm.pricePerTrip || ""} onChange={e => setRouteForm(p => ({ ...p, pricePerTrip: +e.target.value }))} /></div>
                    </div>
                  </div>
                  <div className="form-container">
                    <h3 className="section-title"><span className="section-number check">5</span> الإعدادات</h3>
                    <div className="space-y-3">
                      <div className="toggle-row"><Label className="text-sm">المسار نشط</Label><Switch checked={routeForm.isActive} onCheckedChange={v => setRouteForm(p => ({ ...p, isActive: v }))} /></div>
                      <div><Label className="text-xs">ملاحظات</Label><Textarea placeholder="ملاحظات..." value={routeForm.notes} onChange={e => setRouteForm(p => ({ ...p, notes: e.target.value }))} /></div>
                    </div>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
            <DialogFooter className="border-t pt-3 mt-2">
              <Button variant="outline" onClick={() => { setShowNewRoute(false); setEditingRoute(null) }}>إلغاء</Button>
              <Button onClick={handleSaveRoute} className="gap-1"><CheckCircle2 className="h-4 w-4" /> {editingRoute ? "تحديث" : "حفظ المسار"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <AIResultSheet open={showAiSheet} onOpenChange={setShowAiSheet} title="تحليل المسارات" subtitle="تحليل ذكي لبيانات المسارات" result={aiResult} loading={aiLoading} loadingContext="جاري تحليل المسارات..." />
      </div>
    </Layout>
  )
}
