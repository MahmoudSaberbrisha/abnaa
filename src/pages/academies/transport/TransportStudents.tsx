import { useState } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { toast } from "@/components/ui/sonner"
import { supabase } from "@/integrations/supabase/client"
import { StatCard } from "@/components/StatCard"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { AIResultSheet } from "@/components/events/AIResultSheet"
import { useAcademyRoutes, useAcademyStudents } from "@/hooks/useAcademyRoutes"
import { statusColor, type StudentLink } from "@/utils/academyHelpers"
import { Search, Plus, CheckCircle2, Users, Sparkles, UserPlus, UserCheck, Route, Edit, Trash2, Bus, MapPin } from "lucide-react"

export default function TransportStudents() {
  const { routes: dbRoutes } = useAcademyRoutes()
  const { students: dbStudents, isLoading, createStudent, updateStudent, deleteStudent } = useAcademyStudents()
  const [search, setSearch] = useState("")
  const [filterRoute, setFilterRoute] = useState("all")
  const [showLinkDialog, setShowLinkDialog] = useState(false)
  const [editingLink, setEditingLink] = useState<any>(null)
  const [selectedLink, setSelectedLink] = useState<any>(null)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [showAiSheet, setShowAiSheet] = useState(false)

  const routes = dbRoutes.map(r => ({ id: r.id, routeName: r.route_name, academy: r.academy }))
  const studentLinks = dbStudents.map(s => ({
    id: s.id, studentName: s.student_name, idNumber: s.id_number,
    educationLevel: s.education_level, grade: s.grade, classification: s.classification,
    neighborhood: s.neighborhood, routeId: s.route_id || "", routeName: s.route_name,
    busId: s.bus_id, busName: s.bus_name, pickupStop: s.pickup_stop,
    parentPhone: s.parent_phone, status: s.status,
  }))

  const [linkForm, setLinkForm] = useState({
    studentName: "", idNumber: "", educationLevel: "ابتدائي", grade: "", classification: "أيتام" as string,
    neighborhood: "", routeId: "RT-001", busName: "حافلة 1", pickupStop: "", parentPhone: "",
  })

  const handleAIAnalysis = async () => {
    setAiLoading(true); setShowAiSheet(true)
    try {
      const { data, error } = await supabase.functions.invoke("academy-logistics-ai", { body: { type: "student_distribution", context: { studentLinks, routes } } })
      if (error) { toast.error("حدث خطأ"); setAiResult("فشل التحليل"); return }
      setAiResult(data?.analysis || "لا توجد نتائج")
    } catch { toast.error("فشل الاتصال"); setAiResult("فشل الاتصال") }
    finally { setAiLoading(false) }
  }

  const handleSaveLink = () => {
    if (!linkForm.studentName.trim()) { toast.error("يرجى إدخال اسم الطالب"); return }
    if (!linkForm.idNumber.trim()) { toast.error("يرجى إدخال رقم الهوية"); return }
    if (!linkForm.neighborhood.trim()) { toast.error("يرجى إدخال المنطقة / الحي"); return }
    const route = routes.find(r => r.id === linkForm.routeId)
    const payload = {
      student_name: linkForm.studentName, id_number: linkForm.idNumber,
      education_level: linkForm.educationLevel, grade: linkForm.grade,
      classification: linkForm.classification, neighborhood: linkForm.neighborhood,
      route_id: linkForm.routeId || null, route_name: route?.routeName || "",
      bus_id: "BUS-001", bus_name: linkForm.busName, pickup_stop: linkForm.pickupStop,
      parent_phone: linkForm.parentPhone, status: "مرتبط",
    }
    if (editingLink) {
      updateStudent.mutate({ id: editingLink.id, ...payload })
      setEditingLink(null)
    } else {
      createStudent.mutate(payload)
    }
    setLinkForm({ studentName: "", idNumber: "", educationLevel: "ابتدائي", grade: "", classification: "أيتام", neighborhood: "", routeId: routes[0]?.id || "", busName: "حافلة 1", pickupStop: "", parentPhone: "" })
    setShowLinkDialog(false)
  }

  const handleDeleteLink = (link: any) => { deleteStudent.mutate(link.id) }
  const handleEditLink = (link: any) => {
    setEditingLink(link)
    setLinkForm({ studentName: link.studentName, idNumber: link.idNumber, educationLevel: link.educationLevel, grade: link.grade, classification: link.classification, neighborhood: link.neighborhood, routeId: link.routeId, busName: link.busName, pickupStop: link.pickupStop, parentPhone: link.parentPhone })
    setShowLinkDialog(true)
  }

  const filteredLinks = studentLinks.filter(l => {
    if (search && !l.studentName.includes(search) && !l.routeName.includes(search) && !l.neighborhood.includes(search)) return false
    if (filterRoute !== "all" && l.routeId !== filterRoute) return false
    return true
  })

  const selectedRouteStops = dbRoutes.find(r => r.id === linkForm.routeId)?.pickup_stops as any[] || []
  const routeDistribution = routes.map(r => ({ name: r.routeName, count: studentLinks.filter(l => l.routeId === r.id).length }))

  return (
    <Layout title="ربط الطلاب بالحافلات والمسارات">
      <div className="space-y-5" dir="rtl">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard title="إجمالي الطلاب المرتبطين" value={studentLinks.length} icon={UserCheck} variant="primary" subtitle="طالب مرتبط بحافلة" unit="طالب" />
          <StatCard title="المسارات المغطاة" value={new Set(studentLinks.map(l => l.routeId)).size} icon={Route} variant="blue" subtitle="مسارات بها طلاب" />
          <StatCard title="الحافلات المستخدمة" value={new Set(studentLinks.map(l => l.busName)).size} icon={Bus} variant="amber" subtitle="حافلات نشطة" />
          <StatCard title="نقاط التجمع" value={new Set(studentLinks.map(l => l.pickupStop)).size} icon={MapPin} variant="green" subtitle="محطات مستخدمة" />
        </div>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle className="text-base flex items-center gap-2"><UserPlus className="h-5 w-5 text-primary" /> ربط الطلاب ({filteredLinks.length})</CardTitle>
              <div className="flex flex-wrap gap-2">
                <div className="relative"><Search className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="pr-9 w-52" placeholder="بحث باسم الطالب..." value={search} onChange={e => setSearch(e.target.value)} /></div>
                <Select value={filterRoute} onValueChange={setFilterRoute}>
                  <SelectTrigger className="w-36"><SelectValue placeholder="المسار" /></SelectTrigger>
                  <SelectContent><SelectItem value="all">كل المسارات</SelectItem>{routes.map(r => <SelectItem key={r.id} value={r.id}>{r.routeName}</SelectItem>)}</SelectContent>
                </Select>
                <Button size="sm" variant="outline" onClick={handleAIAnalysis} className="gap-1"><Sparkles className="h-3.5 w-3.5" /> تحليل التوزيع</Button>
                <Button size="sm" onClick={() => { setEditingLink(null); setLinkForm({ studentName: "", idNumber: "", educationLevel: "ابتدائي", grade: "", classification: "أيتام", neighborhood: "", routeId: "RT-001", busName: "حافلة 1", pickupStop: "", parentPhone: "" }); setShowLinkDialog(true) }} className="gap-1"><Plus className="h-3.5 w-3.5" /> ربط طالب</Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader><TableRow>
                <TableHead>الرقم</TableHead><TableHead>اسم الطالب</TableHead><TableHead>رقم الهوية</TableHead><TableHead>التصنيف</TableHead><TableHead>المرحلة</TableHead><TableHead>الصف</TableHead><TableHead>الحي</TableHead>
                <TableHead>المسار</TableHead><TableHead>الحافلة</TableHead><TableHead>نقطة التجمع</TableHead><TableHead>هاتف ولي الأمر</TableHead>
                <TableHead>الحالة</TableHead><TableHead>إجراءات</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {filteredLinks.map(l => (
                  <TableRow key={l.id}>
                    <TableCell className="font-mono text-xs">{l.id}</TableCell>
                    <TableCell className="font-medium">{l.studentName}</TableCell>
                    <TableCell className="font-mono text-xs">{l.idNumber}</TableCell>
                    <TableCell><Badge className={l.classification === "أيتام" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}>{l.classification}</Badge></TableCell>
                    <TableCell className="text-xs">{l.educationLevel}</TableCell>
                    <TableCell>{l.grade}</TableCell>
                    <TableCell>{l.neighborhood}</TableCell>
                    <TableCell><Badge variant="outline" className="gap-1"><Route className="h-3 w-3" />{l.routeName}</Badge></TableCell>
                    <TableCell>{l.busName}</TableCell>
                    <TableCell className="text-xs">{l.pickupStop}</TableCell>
                    <TableCell className="font-mono text-xs" dir="ltr">{l.parentPhone}</TableCell>
                    <TableCell><Badge className={statusColor(l.status)}>{l.status}</Badge></TableCell>
                    <TableCell>
                      <RowActionsMenu onView={() => setSelectedLink(l)} onEdit={() => handleEditLink(l)} onDelete={() => handleDeleteLink(l)}
                        printConfig={{ title: `بطاقة ربط: ${l.studentName}`, formCode: "AC-SL", getContentHTML: () => `<table><tr><th>الطالب</th><td>${l.studentName}</td><th>الهوية</th><td>${l.idNumber}</td></tr><tr><th>المرحلة</th><td>${l.educationLevel}</td><th>الصف</th><td>${l.grade}</td></tr><tr><th>المسار</th><td>${l.routeName}</td><th>الحافلة</th><td>${l.busName}</td></tr></table>` }}
                      />
                    </TableCell>
                  </TableRow>
                ))}
                {filteredLinks.length === 0 && <TableRow><TableCell colSpan={12} className="text-center py-8 text-muted-foreground">لا توجد سجلات ربط</TableCell></TableRow>}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Detail Sheet */}
        <Sheet open={!!selectedLink} onOpenChange={() => setSelectedLink(null)}>
          <SheetContent side="left" className="w-[450px] sm:w-[520px]">
            <SheetHeader><SheetTitle className="text-right pt-4 flex items-center gap-2"><UserCheck className="h-5 w-5 text-primary" /> تفاصيل ربط الطالب</SheetTitle></SheetHeader>
            {selectedLink && (
              <ScrollArea className="h-[calc(100vh-120px)] mt-4" dir="ltr">
                <div className="space-y-4 px-1" dir="rtl">
                  <div className="form-container">
                    <h3 className="section-title"><span className="section-number">1</span> بيانات الطالب</h3>
                    {[["الرقم", selectedLink.id], ["اسم الطالب", selectedLink.studentName], ["رقم الهوية", selectedLink.idNumber], ["التصنيف", selectedLink.classification], ["المرحلة الدراسية", selectedLink.educationLevel], ["الصف", selectedLink.grade], ["الحي", selectedLink.neighborhood], ["هاتف ولي الأمر", selectedLink.parentPhone]].map(([k, v]) => (
                      <div key={k} className="flex justify-between border-b border-border/50 pb-1.5"><span className="text-xs text-muted-foreground">{k}</span><span className="text-sm font-medium">{v}</span></div>
                    ))}
                  </div>
                  <div className="form-container gold">
                    <h3 className="section-title gold"><span className="section-number gold">2</span> بيانات النقل</h3>
                    {[["المسار", selectedLink.routeName], ["الحافلة", selectedLink.busName], ["نقطة التجمع", selectedLink.pickupStop], ["الحالة", selectedLink.status]].map(([k, v]) => (
                      <div key={k} className="flex justify-between border-b border-border/50 pb-1.5"><span className="text-xs text-muted-foreground">{k}</span><span className="text-sm font-medium">{v}</span></div>
                    ))}
                  </div>
                  <div className="flex gap-2 pt-3">
                    <Button size="sm" variant="outline" className="flex-1 gap-1" onClick={() => { handleEditLink(selectedLink); setSelectedLink(null) }}><Edit className="h-4 w-4" /> تعديل</Button>
                    <Button size="sm" variant="destructive" className="flex-1 gap-1" onClick={() => { handleDeleteLink(selectedLink); setSelectedLink(null) }}><Trash2 className="h-4 w-4" /> إلغاء الربط</Button>
                  </div>
                </div>
              </ScrollArea>
            )}
          </SheetContent>
        </Sheet>

        {/* Link Dialog */}
        <Dialog open={showLinkDialog} onOpenChange={(v) => { if (!v) { setShowLinkDialog(false); setEditingLink(null) } }}>
          <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col" dir="rtl">
            <DialogHeader><DialogTitle className="dialog-header-brand"><UserPlus className="h-5 w-5" /> {editingLink ? "تعديل ربط طالب" : "ربط طالب بحافلة"}</DialogTitle></DialogHeader>
            <div className="overflow-y-auto max-h-[calc(90vh-180px)] space-y-5 py-1 pe-1">
              <div className="form-container">
                <h3 className="section-title"><span className="section-number">1</span> بيانات الطالب</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="text-xs">اسم الطالب <span className="text-destructive">*</span></Label><Input placeholder="الاسم الرباعي" value={linkForm.studentName} onChange={e => setLinkForm(p => ({ ...p, studentName: e.target.value }))} /></div>
                  <div><Label className="text-xs">رقم الهوية <span className="text-destructive">*</span></Label><Input placeholder="10 أرقام" maxLength={10} value={linkForm.idNumber} onChange={e => setLinkForm(p => ({ ...p, idNumber: e.target.value }))} /></div>
                  <div><Label className="text-xs">المرحلة الدراسية <span className="text-destructive">*</span></Label>
                    <Select value={linkForm.educationLevel} onValueChange={v => setLinkForm(p => ({ ...p, educationLevel: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="روضة">روضة</SelectItem>
                        <SelectItem value="تمهيدي">تمهيدي</SelectItem>
                        <SelectItem value="ابتدائي">ابتدائي</SelectItem>
                        <SelectItem value="متوسط">متوسط</SelectItem>
                        <SelectItem value="ثانوي">ثانوي</SelectItem>
                      </SelectContent>
                    </Select></div>
                  <div><Label className="text-xs">الصف / الشعبة</Label><Input placeholder="3/أ" value={linkForm.grade} onChange={e => setLinkForm(p => ({ ...p, grade: e.target.value }))} /></div>
                  <div><Label className="text-xs">التصنيف <span className="text-destructive">*</span></Label>
                    <Select value={linkForm.classification} onValueChange={v => setLinkForm(p => ({ ...p, classification: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="أيتام">أيتام</SelectItem>
                        <SelectItem value="غير أيتام">غير أيتام</SelectItem>
                      </SelectContent>
                    </Select></div>
                  <div><Label className="text-xs">المنطقة / الحي <span className="text-destructive">*</span></Label><Input placeholder="حي النسيم" value={linkForm.neighborhood} onChange={e => setLinkForm(p => ({ ...p, neighborhood: e.target.value }))} /></div>
                  <div><Label className="text-xs">هاتف ولي الأمر</Label><Input placeholder="05XXXXXXXX" value={linkForm.parentPhone} onChange={e => setLinkForm(p => ({ ...p, parentPhone: e.target.value }))} /></div>
                </div>
              </div>
              <div className="form-container gold">
                <h3 className="section-title gold"><span className="section-number gold">2</span> بيانات النقل والمسار</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="text-xs">المسار <span className="text-destructive">*</span></Label>
                    <Select value={linkForm.routeId} onValueChange={v => setLinkForm(p => ({ ...p, routeId: v, pickupStop: "" }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{routes.map(r => <SelectItem key={r.id} value={r.id}>{r.routeName}</SelectItem>)}</SelectContent>
                    </Select></div>
                  <div><Label className="text-xs">الحافلة <span className="text-destructive">*</span></Label>
                    <Select value={linkForm.busName} onValueChange={v => setLinkForm(p => ({ ...p, busName: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="حافلة 1">حافلة 1</SelectItem><SelectItem value="حافلة 2">حافلة 2</SelectItem><SelectItem value="حافلة 3">حافلة 3</SelectItem></SelectContent>
                    </Select></div>
                  <div className="col-span-2"><Label className="text-xs">نقطة التجمع</Label>
                    <Select value={linkForm.pickupStop} onValueChange={v => setLinkForm(p => ({ ...p, pickupStop: v }))}>
                      <SelectTrigger><SelectValue placeholder="اختر نقطة التجمع" /></SelectTrigger>
                      <SelectContent>{selectedRouteStops.map(s => <SelectItem key={s.name} value={s.name}>{s.name} ({s.studentsCount} طلاب - {s.time})</SelectItem>)}</SelectContent>
                    </Select></div>
                </div>
              </div>
            </div>
            <DialogFooter className="border-t pt-3 mt-2">
              <Button variant="outline" onClick={() => { setShowLinkDialog(false); setEditingLink(null) }}>إلغاء</Button>
              <Button onClick={handleSaveLink} className="gap-1"><CheckCircle2 className="h-4 w-4" /> {editingLink ? "تحديث" : "ربط الطالب"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <AIResultSheet open={showAiSheet} onOpenChange={setShowAiSheet} title="تحليل توزيع الطلاب" subtitle="تحليل ذكي لتوزيع الطلاب على المسارات" result={aiResult} loading={aiLoading} loadingContext="جاري التحليل..." />
      </div>
    </Layout>
  )
}
