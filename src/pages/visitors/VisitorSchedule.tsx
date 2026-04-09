import { useState, useMemo, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { StatCard } from "@/components/StatCard"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Skeleton } from "@/components/ui/skeleton"
import {
  CalendarDays, Plus, QrCode, Printer, CheckCircle2, Clock, Users, XCircle,
  Eye, Search, RefreshCw, Download, MessageCircle, Sparkles, ClipboardList,
  Filter, MapPin
} from "lucide-react"
import { useTours, useUpdateTour, type Tour } from "@/hooks/useVisitorManagement"
import { cn } from "@/lib/utils"
import QRCode from "qrcode"
import { toast } from "@/components/ui/sonner"
import ScheduleTourFormDialog from "@/components/visitors/ScheduleTourFormDialog"
import TourDetailSheet from "@/components/visitors/TourDetailSheet"
import { VisitorAIPanel } from "@/components/visitors/VisitorAIPanel"

const statusConfig: Record<string, { color: string; icon: typeof Clock }> = {
  "مجدولة": { color: "bg-blue-100 text-blue-700", icon: Clock },
  "جارية": { color: "bg-amber-100 text-amber-700", icon: ClipboardList },
  "تمت": { color: "bg-emerald-100 text-emerald-700", icon: CheckCircle2 },
  "ملغاة": { color: "bg-red-100 text-red-700", icon: XCircle },
}

const statusOptions = ["الكل", "مجدولة", "جارية", "تمت", "ملغاة"]

export default function VisitorSchedule() {
  const { data: tours, isLoading, refetch } = useTours()
  const updateTour = useUpdateTour()
  const [showForm, setShowForm] = useState(false)
  const [selectedTour, setSelectedTour] = useState<Tour | null>(null)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("الكل")
  const [qrDialog, setQrDialog] = useState<{ open: boolean; dataUrl: string; tourNumber: string }>({ open: false, dataUrl: "", tourNumber: "" })

  const getVisitorName = (tour: Tour) => (tour.visit as any)?.visitor?.name || "-"
  const getVisitorOrg = (tour: Tour) => (tour.visit as any)?.visitor?.organization || ""
  const getVisitorPhone = (tour: Tour) => (tour.visit as any)?.visitor?.phone || ""

  const filtered = useMemo(() => {
    return tours?.filter(t => {
      const matchSearch = !search || getVisitorName(t).includes(search) || t.tour_number.includes(search) || (t.escort_employee || "").includes(search)
      const matchStatus = statusFilter === "الكل" || t.status === statusFilter
      return matchSearch && matchStatus
    })
  }, [tours, search, statusFilter])

  const generateQR = useCallback(async (tourNumber: string, visitorName: string, tourDate: string) => {
    try {
      const qrText = `جمعية أبناء - جولة تعريفية\nرقم: ${tourNumber}\nالزائر: ${visitorName}\nالتاريخ: ${tourDate}`
      const dataUrl = await QRCode.toDataURL(qrText, { width: 300, margin: 2 })
      setQrDialog({ open: true, dataUrl, tourNumber })
    } catch { toast.error("فشل إنشاء QR") }
  }, [])

  const printBadge = useCallback((tour: Tour) => {
    const name = getVisitorName(tour)
    const org = getVisitorOrg(tour)
    const sections: string[] = Array.isArray(tour.sections_to_visit) ? tour.sections_to_visit : []
    const pw = window.open("", "_blank", "width=400,height=600")
    if (!pw) return
    pw.document.write(`<html dir="rtl"><head><title>بطاقة زائر</title><style>body{font-family:'Segoe UI',Tahoma,sans-serif;text-align:center;padding:20px}.badge{border:2px solid #5a8a1a;border-radius:12px;padding:24px;max-width:300px;margin:auto}.logo{font-size:18px;font-weight:bold;color:#5a8a1a;margin-bottom:8px}.name{font-size:22px;font-weight:bold;margin:16px 0 8px}.org{color:#666;font-size:14px}.info{margin-top:16px;font-size:13px;color:#444}.num{background:#5a8a1a;color:white;padding:8px 20px;border-radius:20px;display:inline-block;margin-top:12px;font-size:16px;font-weight:bold}</style></head><body><div class="badge"><div class="logo">جمعية أبناء</div><div style="font-size:12px;color:#888">بطاقة زائر</div><div class="name">${name}</div><div class="org">${org}</div><div class="info"><div>التاريخ: ${tour.tour_date}</div><div>الوقت: ${tour.start_time || ""}</div><div>المرافق: ${tour.escort_employee || "-"}</div><div>الأقسام: ${sections.join("، ")}</div></div><div class="num">${tour.tour_number}</div></div><script>setTimeout(()=>{window.print();window.close()},500)<\/script></body></html>`)
    pw.document.close()
  }, [])

  const sendWhatsApp = useCallback((tour: Tour) => {
    const phone = getVisitorPhone(tour)?.replace(/[^0-9+]/g, "")
    if (!phone) { toast.error("لا يوجد رقم هاتف"); return }
    const name = getVisitorName(tour)
    const msg = encodeURIComponent(`مرحباً ${name}،\nنتشرف بتأكيد موعد جولتكم التعريفية في جمعية أبناء.\n📅 التاريخ: ${tour.tour_date}\n⏰ الوقت: ${tour.start_time || "سيحدد"}\n⏱ المدة: ${tour.duration_minutes} دقيقة\n\nنتطلع لاستقبالكم!`)
    window.open(`whatsapp://send?phone=${phone}&text=${msg}`, "_self")
  }, [])

  const handleExportCSV = useCallback(() => {
    if (!filtered?.length) return
    const headers = ["رقم الجولة", "الزائر", "الجهة", "التاريخ", "الوقت", "المدة", "المرافق", "القسم المسؤول", "الحالة"]
    const rows = filtered.map(t => [t.tour_number, getVisitorName(t), getVisitorOrg(t), t.tour_date, t.start_time || "", `${t.duration_minutes} دقيقة`, t.escort_employee || "", t.responsible_department, t.status])
    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map(r => r.join(","))].join("\n")
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url; a.download = `جدولة_الزيارات_${new Date().toISOString().split("T")[0]}.csv`; a.click()
    URL.revokeObjectURL(url)
  }, [filtered])

  const todayStr = new Date().toISOString().split("T")[0]
  const scheduled = tours?.filter(t => t.status === "مجدولة").length || 0
  const inProgress = tours?.filter(t => t.status === "جارية").length || 0
  const completed = tours?.filter(t => t.status === "تمت").length || 0
  const todayCount = tours?.filter(t => t.tour_date === todayStr).length || 0
  const hasFilters = search || statusFilter !== "الكل"

  return (
    <Layout title="جدولة الزيارات" subtitle="جدولة الجولات التعريفية وزيارات الوفود">
      <div className="space-y-6" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-primary" />
            جدولة الجولات التعريفية
          </h2>
          <Button onClick={() => setShowForm(true)} className="btn-brand-submit gap-2">
            <Plus className="h-4 w-4" />
            جدولة جولة جديدة
          </Button>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <StatCard title="مجدولة" value={scheduled} icon={Clock} variant="blue" />
          <StatCard title="جارية" value={inProgress} icon={ClipboardList} variant="warning" />
          <StatCard title="مكتملة" value={completed} icon={CheckCircle2} variant="green" />
          <StatCard title="جولات اليوم" value={todayCount} icon={Users} variant="info" />
        </div>

        {/* Filters */}
        <div className="grid grid-flow-col auto-cols-auto items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="بحث بالاسم أو رقم الجولة..." value={search} onChange={e => setSearch(e.target.value)} className="ps-10" />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
            <SelectContent>
              {statusOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon" onClick={() => refetch()}><RefreshCw className="h-4 w-4" /></Button>
          <Button variant="outline" size="icon" onClick={handleExportCSV} disabled={!filtered?.length}><Download className="h-4 w-4" /></Button>
        </div>

        {hasFilters && (
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-xs gap-1">
              <Filter className="h-3 w-3" /> نتائج: {filtered?.length || 0}
            </Badge>
            <Button variant="ghost" size="sm" className="text-xs h-6" onClick={() => { setSearch(""); setStatusFilter("الكل") }}>
              <RefreshCw className="h-3 w-3 me-1" /> مسح الفلاتر
            </Button>
          </div>
        )}

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-4">{[1, 2, 3].map(i => <Skeleton key={i} className="h-12" />)}</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>رقم الجولة</TableHead>
                    <TableHead>الزائر</TableHead>
                    <TableHead>التاريخ</TableHead>
                    <TableHead>الوقت</TableHead>
                    <TableHead>المدة</TableHead>
                    <TableHead>المرافق</TableHead>
                    <TableHead>الأقسام</TableHead>
                    <TableHead>الحالة</TableHead>
                    <TableHead>الإجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered?.map(t => {
                    const cfg = statusConfig[t.status] || statusConfig["مجدولة"]
                    const sections: string[] = Array.isArray(t.sections_to_visit) ? t.sections_to_visit : []
                    return (
                      <TableRow key={t.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setSelectedTour(t)}>
                        <TableCell className="font-mono text-xs text-primary">{t.tour_number}</TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium">{getVisitorName(t)}</p>
                            {getVisitorOrg(t) && <p className="text-xs text-muted-foreground">{getVisitorOrg(t)}</p>}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm">{t.tour_date}</TableCell>
                        <TableCell className="font-mono text-sm">{t.start_time || "-"}</TableCell>
                        <TableCell className="text-sm">{t.duration_minutes} د</TableCell>
                        <TableCell className="text-sm">{t.escort_employee || "-"}</TableCell>
                        <TableCell>
                          {sections.length > 0 ? (
                            <div className="flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-muted-foreground" />
                              <span className="text-xs">{sections.length} أقسام</span>
                            </div>
                          ) : "-"}
                        </TableCell>
                        <TableCell>
                          <Badge className={cn("text-xs gap-1", cfg.color)}>
                            <cfg.icon className="h-3 w-3" />
                            {t.status}
                          </Badge>
                        </TableCell>
                        <TableCell onClick={e => e.stopPropagation()}>
                          <TooltipProvider delayDuration={200}>
                            <div className="flex gap-1">
                              <Tooltip><TooltipTrigger asChild>
                                <button className="action-icon view" onClick={() => setSelectedTour(t)}><Eye className="h-4 w-4" /></button>
                              </TooltipTrigger><TooltipContent>عرض التفاصيل</TooltipContent></Tooltip>

                              <Tooltip><TooltipTrigger asChild>
                                <button className="action-icon download" onClick={() => generateQR(t.tour_number, getVisitorName(t), t.tour_date)}>
                                  <QrCode className="h-4 w-4" />
                                </button>
                              </TooltipTrigger><TooltipContent>رمز QR</TooltipContent></Tooltip>

                              <Tooltip><TooltipTrigger asChild>
                                <button className="action-icon print" onClick={() => printBadge(t)}>
                                  <Printer className="h-4 w-4" />
                                </button>
                              </TooltipTrigger><TooltipContent>طباعة بطاقة</TooltipContent></Tooltip>

                              <Tooltip><TooltipTrigger asChild>
                                <button className="action-icon whatsapp" onClick={() => sendWhatsApp(t)} disabled={!getVisitorPhone(t)}>
                                  <MessageCircle className="h-4 w-4" />
                                </button>
                              </TooltipTrigger><TooltipContent>واتساب</TooltipContent></Tooltip>

                              {t.status === "مجدولة" && (
                                <>
                                  <Tooltip><TooltipTrigger asChild>
                                    <button className="action-icon start" onClick={() => updateTour.mutate({ id: t.id, status: "جارية" as any })}>
                                      <ClipboardList className="h-4 w-4" />
                                    </button>
                                  </TooltipTrigger><TooltipContent>بدء الجولة</TooltipContent></Tooltip>

                                  <Tooltip><TooltipTrigger asChild>
                                    <button className="action-icon view" onClick={() => updateTour.mutate({ id: t.id, status: "تمت" as any })}>
                                      <CheckCircle2 className="h-4 w-4" />
                                    </button>
                                  </TooltipTrigger><TooltipContent>إتمام</TooltipContent></Tooltip>

                                  <Tooltip><TooltipTrigger asChild>
                                    <button className="action-icon delete" onClick={() => updateTour.mutate({ id: t.id, status: "ملغاة" as any })}>
                                      <XCircle className="h-4 w-4" />
                                    </button>
                                  </TooltipTrigger><TooltipContent>إلغاء</TooltipContent></Tooltip>
                                </>
                              )}

                              {t.status === "جارية" && (
                                <Tooltip><TooltipTrigger asChild>
                                  <button className="action-icon view" onClick={() => updateTour.mutate({ id: t.id, status: "تمت" as any })}>
                                    <CheckCircle2 className="h-4 w-4" />
                                  </button>
                                </TooltipTrigger><TooltipContent>إتمام الجولة</TooltipContent></Tooltip>
                              )}
                            </div>
                          </TooltipProvider>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                  {(!filtered || filtered.length === 0) && (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-12 text-muted-foreground">
                        <CalendarDays className="h-12 w-12 mx-auto mb-3 opacity-30" />
                        {hasFilters ? "لا توجد نتائج مطابقة" : "لا توجد جولات مجدولة — اضغط \"جدولة جولة جديدة\" للبدء"}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* QR Dialog */}
        <Dialog open={qrDialog.open} onOpenChange={open => setQrDialog(prev => ({ ...prev, open }))}>
          <DialogContent className="max-w-sm text-center">
            <DialogHeader><DialogTitle>رمز QR للدخول</DialogTitle></DialogHeader>
            <div className="flex flex-col items-center gap-4">
              {qrDialog.dataUrl && <img src={qrDialog.dataUrl} alt="QR Code" className="w-64 h-64" />}
              <p className="text-sm text-muted-foreground">رقم الجولة: {qrDialog.tourNumber}</p>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => {
                  const a = document.createElement("a")
                  a.href = qrDialog.dataUrl
                  a.download = `QR_${qrDialog.tourNumber}.png`
                  a.click()
                }}>تحميل QR</Button>
                <Button variant="outline" onClick={() => {
                  const pw = window.open("", "_blank", "width=400,height=400")
                  if (!pw) return
                  pw.document.write(`<html><head><title>QR</title></head><body style="text-align:center;padding:20px"><img src="${qrDialog.dataUrl}" /><p>${qrDialog.tourNumber}</p><script>setTimeout(()=>{window.print();window.close()},500)<\/script></body></html>`)
                  pw.document.close()
                }}>طباعة QR</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Form Dialog */}
        <ScheduleTourFormDialog open={showForm} onOpenChange={setShowForm} />

        {/* Detail Sheet */}
        <TourDetailSheet tour={selectedTour} onClose={() => setSelectedTour(null)} />

        {/* AI Panel */}
        <VisitorAIPanel stats={{
          totalVisits: tours?.length || 0,
          thisMonth: tours?.filter(t => t.tour_date?.startsWith(new Date().toISOString().substring(0, 7))).length || 0,
          today: todayCount,
          inside: inProgress,
          donors: 0,
          partners: 0,
          delegations: 0,
          vips: 0,
          conversionRate: completed > 0 ? String(Math.round((completed / (tours?.length || 1)) * 100)) : "0",
          avgRating: "0",
          typeDistribution: `مجدولة: ${scheduled}، جارية: ${inProgress}، مكتملة: ${completed}`,
          resultDistribution: "",
        }} />
      </div>
    </Layout>
  )
}
