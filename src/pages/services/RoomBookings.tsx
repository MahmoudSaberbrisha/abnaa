// Room Bookings Management Page
import { useState, useCallback, useEffect, useMemo } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Checkbox } from "@/components/ui/checkbox"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FormTabs, type FormTabItem } from "@/components/ui/form-tabs"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Calendar as CalendarComponent } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Separator } from "@/components/ui/separator"
import {
  Calendar, Plus, Search, Sparkles, Trash2, Edit, Eye, Loader2,
  Building, Clock, CheckCircle2, XCircle, MapPin, Users, DoorOpen,
  CalendarDays, AlertTriangle, ChevronRight, ChevronLeft, Printer,
  ArrowLeftRight
} from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { EditBookingDialog } from "@/components/services/EditBookingDialog"
import { RescheduleBookingDialog } from "@/components/services/RescheduleBookingDialog"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"
import { format, addDays, startOfWeek, isSameDay, parseISO } from "date-fns"
import { ar } from "date-fns/locale"
import {
  useMeetingRooms, useRoomBookings,
  useCreateRoom, useUpdateRoom,
  useCreateBooking, useUpdateBooking, useDeleteBooking, useRescheduleBooking,
  useServicesAI, useServicesStats, useCheckBookingConflict,
  type MeetingRoom, type RoomBooking,
} from "@/hooks/useServicesData"
import ReactMarkdown from "react-markdown"
import { toast } from "@/components/ui/sonner"

const roomStatusColor = (s: string) => s === "متاح" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" : s === "محجوز" ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" : "bg-muted text-muted-foreground"
const bookingStatusColor = (s: string) => s === "مؤكد" ? "default" as const : s === "مبدئي" ? "secondary" as const : s === "ملغى" ? "destructive" as const : "outline" as const

const HOURS = Array.from({ length: 14 }, (_, i) => i + 7) // 7 AM to 20 PM

export default function RoomBookings() {
  const { data: rooms, isLoading: roomsLoading } = useMeetingRooms()
  const { data: bookings, isLoading: bookingsLoading } = useRoomBookings()
  const stats = useServicesStats()

  const createRoom = useCreateRoom()
  const updateRoom = useUpdateRoom()
  const createBooking = useCreateBooking()
  const updateBooking = useUpdateBooking()
  const deleteBooking = useDeleteBooking()
  const rescheduleBooking = useRescheduleBooking()
  const servicesAI = useServicesAI()

  const [activeTab, setActiveTab] = useState("calendar")
  const [showNewBooking, setShowNewBooking] = useState(false)
  const [showNewRoom, setShowNewRoom] = useState(false)
  const [showAIPanel, setShowAIPanel] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [aiLoading, setAiLoading] = useState(false)
  const [selectedBooking, setSelectedBooking] = useState<RoomBooking | null>(null)
  const [search, setSearch] = useState("")
  const [preselectedRoom, setPreselectedRoom] = useState<string>("")
  const [calendarDate, setCalendarDate] = useState(new Date())
  const [calendarView, setCalendarView] = useState<"day" | "week">("week")
  const [editBooking, setEditBooking] = useState<RoomBooking | null>(null)
  const [rescheduleTarget, setRescheduleTarget] = useState<RoomBooking | null>(null)
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)
  const [cancelConfirmId, setCancelConfirmId] = useState<string | null>(null)

  const handleAISuggest = useCallback(async (type: "suggest_hospitality" | "optimize_booking" | "predict_visitors" | "analyze_usage", context: Record<string, unknown>) => {
    setAiLoading(true)
    setShowAIPanel(true)
    setAiResult("")
    try {
      const result = await servicesAI.mutateAsync({ type, context })
      setAiResult(result?.suggestion || "لم يتم الحصول على اقتراحات")
    } catch {
      setAiResult("حدث خطأ أثناء الاتصال بالذكاء الاصطناعي")
    } finally {
      setAiLoading(false)
    }
  }, [servicesAI])

  const filteredBookings = bookings?.filter(b =>
    !search || b.title.includes(search) || b.organizer.includes(search) || b.booking_number.includes(search)
  )

  const handleBookRoom = (roomId: string) => {
    setPreselectedRoom(roomId)
    setShowNewBooking(true)
  }

  const getEquipmentArray = (equipment: unknown): string[] => {
    if (Array.isArray(equipment)) return equipment as string[]
    return []
  }

  const printBooking = (b: RoomBooking, room?: MeetingRoom) => {
    const w = window.open("", "_blank")
    if (!w) return
    w.document.write(`<!DOCTYPE html><html dir="rtl"><head><meta charset="UTF-8"><title>حجز قاعة - ${b.booking_number}</title>
    <style>body{font-family:'Segoe UI',Tahoma,sans-serif;padding:40px;max-width:800px;margin:auto}
    h1{text-align:center;color:#333;border-bottom:3px solid #6B8E23;padding-bottom:10px}
    .info{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:20px 0}
    .info div{padding:8px;background:#f9f9f9;border-radius:6px}
    .label{font-size:12px;color:#888;margin-bottom:2px}
    .value{font-weight:600}
    .status{display:inline-block;padding:4px 12px;border-radius:20px;font-size:13px;font-weight:bold;
      ${b.status === "مؤكد" ? "background:#d4edda;color:#155724" : b.status === "ملغى" ? "background:#f8d7da;color:#721c24" : "background:#fff3cd;color:#856404"}}
    @media print{body{padding:20px}}</style></head><body>
    <h1>🏢 حجز قاعة اجتماعات</h1>
    <div style="text-align:center;margin:16px 0"><span class="status">${b.status}</span></div>
    <div class="info">
      <div><div class="label">رقم الحجز</div><div class="value">${b.booking_number}</div></div>
      <div><div class="label">القاعة</div><div class="value">${room?.name || "-"}</div></div>
      <div><div class="label">عنوان الاجتماع</div><div class="value">${b.title}</div></div>
      <div><div class="label">نوع الاجتماع</div><div class="value">${b.meeting_type || "-"}</div></div>
      <div><div class="label">التاريخ</div><div class="value">${b.booking_date}</div></div>
      <div><div class="label">الوقت</div><div class="value">${b.start_time} - ${b.end_time}</div></div>
      <div><div class="label">عدد الحضور</div><div class="value">${b.attendees} شخص</div></div>
      <div><div class="label">المنظم</div><div class="value">${b.organizer}</div></div>
      ${b.organizer_department ? `<div><div class="label">القسم</div><div class="value">${b.organizer_department}</div></div>` : ""}
      ${b.organizer_phone ? `<div><div class="label">الجوال</div><div class="value">${b.organizer_phone}</div></div>` : ""}
    </div>
    ${b.hospitality_needs ? `<div style="margin-top:16px;padding:12px;background:#f0f9f0;border-radius:8px"><div class="label">متطلبات الضيافة</div><p>${b.hospitality_needs}</p></div>` : ""}
    ${b.setup_requirements ? `<div style="margin-top:16px;padding:12px;background:#f0f4f9;border-radius:8px"><div class="label">التجهيزات</div><p>${b.setup_requirements}</p></div>` : ""}
    <div style="margin-top:40px;display:grid;grid-template-columns:1fr 1fr;gap:40px;text-align:center">
      <div><div style="border-top:1px solid #ccc;padding-top:8px;margin-top:40px">توقيع المنظم</div></div>
      <div><div style="border-top:1px solid #ccc;padding-top:8px;margin-top:40px">توقيع إدارة المرافق</div></div>
    </div>
    <div style="text-align:center;margin-top:30px;font-size:11px;color:#aaa">تمت الطباعة: ${new Date().toLocaleDateString("ar-SA")} ${new Date().toLocaleTimeString("ar-SA")}</div>
    </body></html>`)
    w.document.close()
    w.print()
  }

  // Calendar helpers
  const weekDays = useMemo(() => {
    if (calendarView === "day") return [calendarDate]
    const start = startOfWeek(calendarDate, { weekStartsOn: 0 })
    return Array.from({ length: 7 }, (_, i) => addDays(start, i))
  }, [calendarDate, calendarView])

  const getBookingsForDayAndRoom = (day: Date, roomId: string) => {
    const dateStr = format(day, "yyyy-MM-dd")
    return (bookings || []).filter(b =>
      b.room_id === roomId &&
      b.booking_date === dateStr &&
      b.status !== "ملغى"
    )
  }

  const timeToPosition = (time: string) => {
    const [h, m] = time.split(":").map(Number)
    return ((h - 7) + m / 60) * 60 // 60px per hour
  }

  const navigateCalendar = (dir: number) => {
    const days = calendarView === "week" ? 7 : 1
    setCalendarDate(prev => addDays(prev, dir * days))
  }

  return (
    <Layout title="حجز القاعات" subtitle="إدارة قاعات الاجتماعات والحجوزات مع منع تعارض الحجوزات">
      <div className="space-y-6" dir="rtl">
        {/* KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="إجمالي القاعات" value={stats.totalRooms} icon={Building} variant="blue" />
          <StatCard title="القاعات المتاحة" value={stats.availableRooms} icon={DoorOpen} variant="green" />
          <StatCard title="حجوزات اليوم" value={stats.todayBookings} icon={CalendarDays} variant="yellow" />
          <StatCard title="إجمالي الحجوزات" value={bookings?.length || 0} icon={Clock} variant="peach" />
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full" dir="rtl">
          <div className="grid grid-cols-[1fr_auto] items-center gap-4 mb-4">
            <TabsList className="grid grid-cols-3 w-full sm:w-auto">
              <TabsTrigger value="calendar" className="gap-2">
                <CalendarDays className="h-4 w-4" />
                التقويم
              </TabsTrigger>
              <TabsTrigger value="rooms" className="gap-2">
                <Building className="h-4 w-4" />
                القاعات
              </TabsTrigger>
              <TabsTrigger value="bookings" className="gap-2">
                <Calendar className="h-4 w-4" />
                الحجوزات
              </TabsTrigger>
            </TabsList>

            <div className="grid grid-flow-col auto-cols-auto items-center gap-2">
              <div className="relative flex-1 sm:flex-initial">
                <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="بحث..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="ps-10 w-full sm:w-64"
                />
              </div>
              <Button
                variant="outline"
                size="icon"
                onClick={() => handleAISuggest("optimize_booking", { rooms, bookings })}
                title="اقتراحات ذكية"
              >
                <Sparkles className="h-4 w-4 text-primary" />
              </Button>
              {activeTab === "rooms" && (
                <Button onClick={() => setShowNewRoom(true)} className="gap-2">
                  <Plus className="h-4 w-4" />
                  إضافة قاعة
                </Button>
              )}
              <Button onClick={() => { setPreselectedRoom(""); setShowNewBooking(true) }} className="gap-2">
                <Plus className="h-4 w-4" />
                حجز جديد
              </Button>
            </div>
          </div>


          {/* Calendar Tab */}
          <TabsContent value="calendar">
            <Card>
              <CardHeader className="pb-3">
                <div className="grid grid-cols-[1fr_auto] items-center gap-4" dir="rtl">
                  <div className="grid grid-flow-col auto-cols-auto items-center gap-2 justify-start">
                    <Button variant="outline" size="icon" onClick={() => navigateCalendar(-1)}>
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="gap-2">
                          <CalendarDays className="h-4 w-4" />
                          {calendarView === "week"
                            ? `${format(weekDays[0], "d MMM", { locale: ar })} - ${format(weekDays[6], "d MMM yyyy", { locale: ar })}`
                            : format(calendarDate, "EEEE d MMMM yyyy", { locale: ar })
                          }
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <CalendarComponent
                          mode="single"
                          selected={calendarDate}
                          onSelect={(d) => d && setCalendarDate(d)}
                          className="p-3 pointer-events-auto"
                        />
                      </PopoverContent>
                    </Popover>
                    <Button variant="outline" size="icon" onClick={() => navigateCalendar(1)}>
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setCalendarDate(new Date())}>
                      اليوم
                    </Button>
                  </div>
                  <div className="grid grid-flow-col auto-cols-auto items-center gap-1">
                    <Button
                      variant={calendarView === "day" ? "default" : "ghost"}
                      size="sm"
                      onClick={() => setCalendarView("day")}
                    >
                      يوم
                    </Button>
                    <Button
                      variant={calendarView === "week" ? "default" : "ghost"}
                      size="sm"
                      onClick={() => setCalendarView("week")}
                    >
                      أسبوع
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {roomsLoading || bookingsLoading ? (
                  <Skeleton className="h-96 m-4 rounded-xl" />
                ) : (
                  <ScrollArea className="h-[600px]">
                    <div className="min-w-[800px]" dir="rtl">
                      {/* Header row - days */}
                      <div
                        className="grid border-b sticky top-0 bg-background z-10"
                        style={{ gridTemplateColumns: `8rem repeat(${weekDays.length}, minmax(0, 1fr))` }}
                      >
                        <div className="w-32 border-s p-2 text-xs font-medium text-muted-foreground text-center">
                          القاعة
                        </div>
                        {weekDays.map((day, i) => {
                          const isToday = isSameDay(day, new Date())
                          return (
                            <div
                              key={i}
                              className={cn(
                                "border-s p-2 text-center text-xs",
                                isToday && "bg-primary/5"
                              )}
                            >
                              <div className={cn("font-medium", isToday && "text-primary")}>
                                {format(day, "EEEE", { locale: ar })}
                              </div>
                              <div className={cn(
                                "text-lg font-bold mt-0.5",
                                isToday && "bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center mx-auto"
                              )}>
                                {format(day, "d")}
                              </div>
                            </div>
                          )
                        })}
                      </div>

                      {/* Room rows */}
                      {rooms?.map((room) => (
                        <div
                          key={room.id}
                          className="grid border-b hover:bg-muted/30 transition-colors"
                          style={{ gridTemplateColumns: `8rem repeat(${weekDays.length}, minmax(0, 1fr))` }}
                        >
                          <div className="w-32 border-s p-2 flex flex-col justify-center text-center">
                            <span className="text-sm font-medium truncate">{room.name}</span>
                            <span className="text-[10px] text-muted-foreground inline-flex items-center justify-center gap-0.5">
                              <Users className="h-3 w-3" /> {room.capacity}
                            </span>
                          </div>
                          {weekDays.map((day, di) => {
                            const dayBookings = getBookingsForDayAndRoom(day, room.id)
                            const isToday = isSameDay(day, new Date())
                            return (
                              <div
                                key={di}
                                className={cn(
                                  "border-s p-1 min-h-[64px] relative cursor-pointer hover:bg-primary/5 transition-colors",
                                  isToday && "bg-primary/5"
                                )}
                                onClick={() => {
                                  setPreselectedRoom(room.id)
                                  setShowNewBooking(true)
                                }}
                              >
                                <TooltipProvider>
                                  {dayBookings.map((bk) => {
                                    const statusColors = bk.status === "مؤكد"
                                      ? "bg-primary/20 border-primary text-primary-foreground dark:bg-primary/30"
                                      : bk.status === "مبدئي"
                                      ? "bg-amber-100 border-amber-400 dark:bg-amber-900/30"
                                      : "bg-muted border-muted-foreground/30"
                                    return (
                                      <Tooltip key={bk.id}>
                                        <TooltipTrigger asChild>
                                          <div
                                            className={cn(
                                              "text-[10px] px-1.5 py-0.5 rounded border mb-0.5 truncate cursor-pointer",
                                              statusColors
                                            )}
                                            onClick={(e) => {
                                              e.stopPropagation()
                                              setSelectedBooking(bk)
                                            }}
                                          >
                                            <div className="font-medium truncate">{bk.title}</div>
                                            <div className="text-muted-foreground">{bk.start_time}-{bk.end_time}</div>
                                          </div>
                                        </TooltipTrigger>
                                        <TooltipContent side="top" className="max-w-xs">
                                          <div className="text-sm space-y-1">
                                            <p className="font-bold">{bk.title}</p>
                                            <p>{bk.start_time} - {bk.end_time}</p>
                                            <p>المنظم: {bk.organizer}</p>
                                            <p>الحضور: {bk.attendees}</p>
                                            <Badge variant={bookingStatusColor(bk.status)} className="text-[10px]">{bk.status}</Badge>
                                          </div>
                                        </TooltipContent>
                                      </Tooltip>
                                    )
                                  })}
                                </TooltipProvider>
                              </div>
                            )
                          })}
                        </div>
                      ))}

                      {(!rooms || rooms.length === 0) && (
                        <div className="text-center py-12 text-muted-foreground">
                          لا توجد قاعات مسجلة - أضف قاعة أولاً
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>

            {/* Legend */}
            <div className="grid grid-flow-col auto-cols-auto items-center gap-4 mt-2 text-xs text-muted-foreground justify-start">
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded bg-primary/20 border border-primary" />
                مؤكد
              </div>
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded bg-amber-100 border border-amber-400" />
                مبدئي
              </div>
              <div className="flex items-center gap-1">
                <AlertTriangle className="h-3 w-3 text-destructive" />
                تعارض = رفض تلقائي
              </div>
            </div>
          </TabsContent>

          {/* Rooms Tab */}
          <TabsContent value="rooms">
            {roomsLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-48" />)}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {rooms?.map((room) => {
                  const equipmentArr = getEquipmentArray(room.equipment)
                  const todayBookingsCount = (bookings || []).filter(b =>
                    b.room_id === room.id &&
                    b.booking_date === format(new Date(), "yyyy-MM-dd") &&
                    b.status !== "ملغى"
                  ).length
                  return (
                    <motion.div
                      key={room.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <Card className="hover:shadow-lg transition-shadow">
                        <CardHeader className="pb-2">
                          <div className="flex items-start justify-between">
                            <div>
                              <CardTitle className="text-lg">{room.name}</CardTitle>
                              <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                                <MapPin className="h-3 w-3" />
                                {room.facility} - الطابق {room.floor}
                              </p>
                            </div>
                            <Badge className={cn("text-xs", roomStatusColor(room.status))}>
                              {room.status}
                            </Badge>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-3">
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-muted-foreground">السعة</span>
                              <span className="font-medium flex items-center gap-1">
                                <Users className="h-3 w-3" />
                                {room.capacity} شخص
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-muted-foreground">حجوزات اليوم</span>
                              <Badge variant={todayBookingsCount > 0 ? "default" : "secondary"} className="text-xs">
                                {todayBookingsCount} حجز
                              </Badge>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-muted-foreground">التجهيزات</span>
                              <div className="flex gap-1 flex-wrap justify-end">
                                {equipmentArr.slice(0, 3).map((eq, i) => (
                                  <Badge key={i} variant="outline" className="text-xs">
                                    {eq}
                                  </Badge>
                                ))}
                                {equipmentArr.length > 3 && (
                                  <Badge variant="outline" className="text-xs">
                                    +{equipmentArr.length - 3}
                                  </Badge>
                                )}
                              </div>
                            </div>
                            <div className="flex gap-2 pt-2">
                              <Button
                                size="sm"
                                className="flex-1"
                                onClick={() => handleBookRoom(room.id)}
                              >
                                حجز القاعة
                              </Button>
                              <Button size="sm" variant="outline"
                                onClick={() => {
                                  setActiveTab("calendar")
                                  // Focus on this room in calendar
                                }}
                              >
                                <CalendarDays className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  )
                })}
              </div>
            )}
          </TabsContent>

          {/* Bookings Tab */}
          <TabsContent value="bookings">
            <Card>
              <CardContent className="p-0">
                {bookingsLoading ? (
                  <div className="p-6 space-y-4">
                    {[1, 2, 3].map(i => <Skeleton key={i} className="h-12" />)}
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>رقم الحجز</TableHead>
                        <TableHead>العنوان</TableHead>
                        <TableHead>القاعة</TableHead>
                        <TableHead>التاريخ</TableHead>
                        <TableHead>الوقت</TableHead>
                        <TableHead>الحضور</TableHead>
                        <TableHead>المنظم</TableHead>
                        <TableHead>الحالة</TableHead>
                        <TableHead>الإجراءات</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredBookings?.map((booking) => {
                        const room = rooms?.find(r => r.id === booking.room_id)
                        return (
                          <TableRow key={booking.id}>
                            <TableCell className="font-mono text-xs text-primary">{booking.booking_number}</TableCell>
                            <TableCell className="font-medium">{booking.title}</TableCell>
                            <TableCell>
                              <span className="flex items-center gap-1 text-sm">
                                <Building className="h-3 w-3 text-muted-foreground" />
                                {room?.name || "-"}
                              </span>
                            </TableCell>
                            <TableCell className="text-sm">{booking.booking_date}</TableCell>
                            <TableCell className="text-sm font-mono">{booking.start_time} - {booking.end_time}</TableCell>
                            <TableCell>
                              <span className="flex items-center gap-1 text-sm">
                                <Users className="h-3 w-3" />
                                {booking.attendees}
                              </span>
                            </TableCell>
                            <TableCell className="text-sm">{booking.organizer}</TableCell>
                            <TableCell>
                              <Badge variant={bookingStatusColor(booking.status)}>
                                {booking.status}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                                <button className="action-icon view" title="معاينة" onClick={() => setSelectedBooking(booking)}>
                                  <Eye className="h-3.5 w-3.5" />
                                </button>
                                {booking.status !== "ملغى" && booking.status !== "مكتمل" && (
                                  <button className="action-icon edit" title="تعديل" onClick={() => setEditBooking(booking)}>
                                    <Edit className="h-3.5 w-3.5" />
                                  </button>
                                )}
                                {booking.status !== "ملغى" && booking.status !== "مكتمل" && (
                                  <button className="action-icon start" title="تغيير الموعد" onClick={() => setRescheduleTarget(booking)}>
                                    <ArrowLeftRight className="h-3.5 w-3.5" />
                                  </button>
                                )}
                                {booking.status === "مبدئي" && (
                                  <button className="action-icon end" title="تأكيد" onClick={() => updateBooking.mutate({ id: booking.id, status: "مؤكد" })}>
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                                {booking.status !== "ملغى" && (
                                  <button className="action-icon delete" title="إلغاء" onClick={() => setCancelConfirmId(booking.id)}>
                                    <XCircle className="h-3.5 w-3.5" />
                                  </button>
                                )}
                                <button className="action-icon delete" title="حذف" onClick={() => setDeleteConfirmId(booking.id)}>
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                                <button className="action-icon print" title="طباعة" onClick={() => printBooking(booking, rooms?.find(r => r.id === booking.room_id))}>
                                  <Printer className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </TableCell>
                          </TableRow>
                        )
                      })}
                      {(!filteredBookings || filteredBookings.length === 0) && (
                        <TableRow>
                          <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                            لا توجد حجوزات
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* New Room Dialog */}
        <NewRoomDialog
          open={showNewRoom}
          onClose={() => setShowNewRoom(false)}
          onCreate={(data) => {
            createRoom.mutate(data)
            setShowNewRoom(false)
          }}
          loading={createRoom.isPending}
        />

        {/* New Booking Dialog */}
        <NewBookingDialog
          open={showNewBooking}
          onClose={() => setShowNewBooking(false)}
          rooms={rooms || []}
          bookings={bookings || []}
          preselectedRoom={preselectedRoom}
          onCreate={(data) => {
            createBooking.mutate(data, {
              onSuccess: () => setShowNewBooking(false),
            })
          }}
          loading={createBooking.isPending}
        />

        {/* Booking Detail Sheet */}
        <Sheet open={!!selectedBooking} onOpenChange={() => setSelectedBooking(null)}>
          <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
            <SheetHeader>
              <SheetTitle>تفاصيل الحجز</SheetTitle>
            </SheetHeader>
            {selectedBooking && (() => {
              const room = rooms?.find(r => r.id === selectedBooking.room_id)
              const isActive = selectedBooking.status !== "ملغى" && selectedBooking.status !== "مكتمل"
              return (
                <div className="mt-6 space-y-4">
                  {/* Header with status */}
                  <div className="flex items-center justify-between">
                    <Badge variant={bookingStatusColor(selectedBooking.status)} className="text-sm px-3 py-1">
                      {selectedBooking.status}
                    </Badge>
                    <span className="font-mono text-xs text-primary">{selectedBooking.booking_number}</span>
                  </div>

                  <h3 className="font-bold text-lg">{selectedBooking.title}</h3>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-muted-foreground text-xs">القاعة</Label>
                      <p className="font-medium flex items-center gap-1"><Building className="h-3 w-3" /> {room?.name || "-"}</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground text-xs">نوع الاجتماع</Label>
                      <p className="font-medium">{selectedBooking.meeting_type || "-"}</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground text-xs">التاريخ</Label>
                      <p className="font-medium flex items-center gap-1"><CalendarDays className="h-3 w-3" /> {selectedBooking.booking_date}</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground text-xs">الوقت</Label>
                      <p className="font-medium flex items-center gap-1"><Clock className="h-3 w-3" /> {selectedBooking.start_time} - {selectedBooking.end_time}</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground text-xs">عدد الحضور</Label>
                      <p className="font-medium flex items-center gap-1"><Users className="h-3 w-3" /> {selectedBooking.attendees} شخص</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground text-xs">متكرر</Label>
                      <p className="font-medium">{selectedBooking.is_recurring ? (selectedBooking.recurrence_pattern || "نعم") : "لا"}</p>
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-2">
                    <Label className="text-muted-foreground text-xs font-semibold">بيانات المنظم</Label>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-muted-foreground text-xs">الاسم</Label>
                        <p className="text-sm font-medium">{selectedBooking.organizer}</p>
                      </div>
                      {selectedBooking.organizer_department && (
                        <div>
                          <Label className="text-muted-foreground text-xs">القسم</Label>
                          <p className="text-sm">{selectedBooking.organizer_department}</p>
                        </div>
                      )}
                      {selectedBooking.organizer_phone && (
                        <div>
                          <Label className="text-muted-foreground text-xs">الجوال</Label>
                          <p className="text-sm" dir="ltr">{selectedBooking.organizer_phone}</p>
                        </div>
                      )}
                      {selectedBooking.organizer_email && (
                        <div>
                          <Label className="text-muted-foreground text-xs">البريد</Label>
                          <p className="text-sm" dir="ltr">{selectedBooking.organizer_email}</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {selectedBooking.hospitality_needs && (
                    <>
                      <Separator />
                      <div>
                        <Label className="text-muted-foreground text-xs font-semibold">متطلبات الضيافة</Label>
                        <p className="text-sm mt-1 bg-muted/30 rounded-lg p-2">{selectedBooking.hospitality_needs}</p>
                      </div>
                    </>
                  )}

                  {selectedBooking.setup_requirements && (
                    <div>
                      <Label className="text-muted-foreground text-xs font-semibold">التجهيزات التقنية</Label>
                      <p className="text-sm mt-1 bg-muted/30 rounded-lg p-2">{selectedBooking.setup_requirements}</p>
                    </div>
                  )}

                  <Separator />

                  {/* Actions */}
                  <div className="space-y-2">
                    <Label className="text-muted-foreground text-xs font-semibold">الإجراءات</Label>
                    <div className="grid grid-cols-2 gap-2">
                      {selectedBooking.status === "مبدئي" && (
                        <Button
                          className="gap-2"
                          onClick={() => {
                            updateBooking.mutate({ id: selectedBooking.id, status: "مؤكد" })
                            setSelectedBooking(null)
                          }}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          تأكيد الحجز
                        </Button>
                      )}
                      {selectedBooking.status === "مؤكد" && (
                        <Button
                          variant="outline"
                          className="gap-2"
                          onClick={() => {
                            updateBooking.mutate({ id: selectedBooking.id, status: "مكتمل" })
                            setSelectedBooking(null)
                          }}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          إتمام الاجتماع
                        </Button>
                      )}
                      {isActive && (
                        <>
                          <Button variant="outline" className="gap-2" onClick={() => {
                            setEditBooking(selectedBooking)
                            setSelectedBooking(null)
                          }}>
                            <Edit className="h-4 w-4" />
                            تعديل البيانات
                          </Button>
                          <Button variant="outline" className="gap-2 text-blue-600 border-blue-200 hover:bg-blue-50 dark:hover:bg-blue-950" onClick={() => {
                            setRescheduleTarget(selectedBooking)
                            setSelectedBooking(null)
                          }}>
                            <ArrowLeftRight className="h-4 w-4" />
                            تغيير الموعد
                          </Button>
                          <Button variant="outline" className="gap-2 text-amber-600 border-amber-200 hover:bg-amber-50 dark:hover:bg-amber-950" onClick={() => {
                            setCancelConfirmId(selectedBooking.id)
                            setSelectedBooking(null)
                          }}>
                            <XCircle className="h-4 w-4" />
                            إلغاء الحجز
                          </Button>
                        </>
                      )}
                      <Button variant="outline" className="gap-2" onClick={() => printBooking(selectedBooking, room)}>
                        <Printer className="h-4 w-4" />
                        طباعة
                      </Button>
                      <Button variant="destructive" className="gap-2" onClick={() => {
                        setDeleteConfirmId(selectedBooking.id)
                        setSelectedBooking(null)
                      }}>
                        <Trash2 className="h-4 w-4" />
                        حذف
                      </Button>
                    </div>
                  </div>
                </div>
              )
            })()}
          </SheetContent>
        </Sheet>

        {/* AI Panel */}
        <Sheet open={showAIPanel} onOpenChange={setShowAIPanel}>
          <SheetContent side="right" className="w-full sm:max-w-lg">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                اقتراحات ذكية
              </SheetTitle>
            </SheetHeader>
            <div className="mt-6">
              {aiLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : (
                <div className="prose prose-sm dark:prose-invert max-w-none">
                  <ReactMarkdown>{aiResult}</ReactMarkdown>
                </div>
              )}
            </div>
          </SheetContent>
        </Sheet>

        {/* Edit Booking Dialog */}
        <EditBookingDialog
          open={!!editBooking}
          onClose={() => setEditBooking(null)}
          booking={editBooking}
          onSave={(data) => {
            updateBooking.mutate(data, { onSuccess: () => setEditBooking(null) })
          }}
          loading={updateBooking.isPending}
        />

        {/* Reschedule Booking Dialog */}
        <RescheduleBookingDialog
          open={!!rescheduleTarget}
          onClose={() => setRescheduleTarget(null)}
          booking={rescheduleTarget}
          rooms={rooms || []}
          bookings={bookings || []}
          onReschedule={(data) => {
            rescheduleBooking.mutate(data, { onSuccess: () => setRescheduleTarget(null) })
          }}
          loading={rescheduleBooking.isPending}
        />

        {/* Cancel Confirm */}
        <ConfirmDialog
          open={!!cancelConfirmId}
          onOpenChange={() => setCancelConfirmId(null)}
          title="إلغاء الحجز"
          description="هل أنت متأكد من إلغاء هذا الحجز؟ سيتم تحرير القاعة وإتاحتها لحجوزات أخرى."
          onConfirm={() => {
            if (cancelConfirmId) {
              updateBooking.mutate({ id: cancelConfirmId, status: "ملغى" }, { onSuccess: () => setCancelConfirmId(null) })
            }
          }}
        />

        {/* Delete Confirm */}
        <ConfirmDialog
          open={!!deleteConfirmId}
          onOpenChange={() => setDeleteConfirmId(null)}
          title="حذف الحجز"
          description="هل أنت متأكد من حذف هذا الحجز نهائياً؟ لا يمكن التراجع عن هذا الإجراء."
          onConfirm={() => {
            if (deleteConfirmId) {
              deleteBooking.mutate(deleteConfirmId, { onSuccess: () => setDeleteConfirmId(null) })
            }
          }}
        />
      </div>
    </Layout>
  )
}

// New Room Dialog
function NewRoomDialog({
  open,
  onClose,
  onCreate,
  loading,
}: {
  open: boolean
  onClose: () => void
  onCreate: (data: { name: string; facility: string; floor: number; capacity: number; equipment?: string[]; status?: string }) => void
  loading: boolean
}) {
  const [form, setForm] = useState({
    name: "",
    facility: "المبنى الرئيسي",
    floor: 1,
    capacity: 10,
    equipment: [] as string[],
  })

  const handleSubmit = () => {
    onCreate({
      name: form.name,
      facility: form.facility,
      floor: form.floor,
      capacity: form.capacity,
      equipment: form.equipment,
      status: "متاح",
    })
    setForm({ name: "", facility: "المبنى الرئيسي", floor: 1, capacity: 10, equipment: [] })
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>إضافة قاعة جديدة</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div>
            <Label>اسم القاعة *</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="قاعة الاجتماعات الرئيسية"
            />
          </div>
          <div>
            <Label>المرفق</Label>
            <Input
              value={form.facility}
              onChange={(e) => setForm({ ...form, facility: e.target.value })}
              placeholder="المبنى الرئيسي"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>الطابق</Label>
              <Input
                type="number"
                value={form.floor}
                onChange={(e) => setForm({ ...form, floor: parseInt(e.target.value) || 1 })}
              />
            </div>
            <div>
              <Label>السعة</Label>
              <Input
                type="number"
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: parseInt(e.target.value) || 0 })}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="destructive" onClick={onClose}>
              إلغاء
            </Button>
            <Button onClick={handleSubmit} disabled={!form.name || loading}>
              {loading && <Loader2 className="h-4 w-4 ms-2 animate-spin" />}
              إضافة
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// New Booking Dialog with conflict detection, AI suggestions, smart recommendations
function NewBookingDialog({
  open,
  onClose,
  rooms,
  bookings,
  preselectedRoom,
  onCreate,
  loading,
}: {
  open: boolean
  onClose: () => void
  rooms: MeetingRoom[]
  bookings: RoomBooking[]
  preselectedRoom: string
  onCreate: (data: {
    room_id: string; title: string; organizer: string; organizer_department?: string;
    organizer_phone?: string; organizer_email?: string; booking_date: string;
    start_time: string; end_time: string; attendees: number; meeting_type?: string;
    hospitality_needs?: string; setup_requirements?: string;
    is_recurring?: boolean; recurrence_pattern?: string; status?: string
  }) => void
  loading: boolean
}) {
  const [form, setForm] = useState({
    room_id: "",
    title: "",
    booking_date: new Date().toISOString().split("T")[0],
    start_time: "09:00",
    end_time: "10:00",
    organizer: "",
    organizer_department: "",
    organizer_phone: "",
    organizer_email: "",
    attendees: 5,
    meeting_type: "اجتماع عمل",
    needs_hospitality: false,
    hospitality_items: [] as string[],
    hospitality_notes: "",
    needs_setup: false,
    setup_items: [] as string[],
    setup_requirements: "",
    is_recurring: false,
    recurrence_pattern: "",
  })
  const [aiSuggestion, setAiSuggestion] = useState("")
  const [aiLoading, setAiLoading] = useState(false)
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [datePickerOpen, setDatePickerOpen] = useState(false)

  const servicesAI = useServicesAI()

  useEffect(() => {
    if (preselectedRoom) {
      setForm(f => ({ ...f, room_id: preselectedRoom }))
    }
  }, [preselectedRoom])

  // Reset form when dialog opens
  useEffect(() => {
    if (open) {
      setAiSuggestion("")
      setShowAdvanced(false)
    }
  }, [open])

  // Real-time conflict check
  const conflicts = useMemo(() => {
    if (!form.room_id || !form.booking_date || !form.start_time || !form.end_time) return []
    return bookings.filter(b =>
      b.room_id === form.room_id &&
      b.booking_date === form.booking_date &&
      b.status !== "ملغى" &&
      b.start_time < form.end_time &&
      b.end_time > form.start_time
    )
  }, [form.room_id, form.booking_date, form.start_time, form.end_time, bookings])

  const selectedRoom = rooms.find(r => r.id === form.room_id)
  const capacityWarning = selectedRoom && form.attendees > selectedRoom.capacity

  // Smart room recommendations based on attendees
  const recommendedRooms = useMemo(() => {
    if (!form.attendees || form.attendees <= 0) return []
    return rooms
      .filter(r => r.capacity >= form.attendees && r.status === "متاح")
      .sort((a, b) => a.capacity - b.capacity)
      .slice(0, 3)
  }, [rooms, form.attendees])

  // Duration calculation
  const duration = useMemo(() => {
    if (!form.start_time || !form.end_time) return ""
    const [sh, sm] = form.start_time.split(":").map(Number)
    const [eh, em] = form.end_time.split(":").map(Number)
    const mins = (eh * 60 + em) - (sh * 60 + sm)
    if (mins <= 0) return "⚠ وقت غير صالح"
    const h = Math.floor(mins / 60)
    const m = mins % 60
    return h > 0 ? `${h} ساعة${m > 0 ? ` و ${m} دقيقة` : ""}` : `${m} دقيقة`
  }, [form.start_time, form.end_time])

  // AI Hospitality Suggestion
  const handleAIHospitality = async () => {
    setAiLoading(true)
    setAiSuggestion("")
    try {
      const result = await servicesAI.mutateAsync({
        type: "suggest_hospitality",
        context: {
          meetingType: form.meeting_type,
          attendees: form.attendees,
          duration: duration,
          time: parseInt(form.start_time) < 12 ? "صباحي" : "مسائي",
          notes: form.hospitality_notes || form.hospitality_items.join("، ") || "لا يوجد",
        }
      })
      setAiSuggestion(result?.suggestion || "لم يتم الحصول على اقتراحات")
    } catch {
      setAiSuggestion("حدث خطأ أثناء الاتصال بالذكاء الاصطناعي")
    } finally {
      setAiLoading(false)
    }
  }

  // Validate time
  const timeInvalid = useMemo(() => {
    if (!form.start_time || !form.end_time) return false
    return form.end_time <= form.start_time
  }, [form.start_time, form.end_time])

  const handleSubmit = () => {
    if (conflicts.length > 0) {
      toast.error("لا يمكن الحجز - يوجد تعارض في نفس القاعة والوقت")
      return
    }
    if (timeInvalid) {
      toast.error("وقت الانتهاء يجب أن يكون بعد وقت البدء")
      return
    }
    onCreate({
      room_id: form.room_id,
      title: form.title,
      booking_date: form.booking_date,
      start_time: form.start_time,
      end_time: form.end_time,
      organizer: form.organizer,
      organizer_department: form.organizer_department || undefined,
      organizer_phone: form.organizer_phone || undefined,
      organizer_email: form.organizer_email || undefined,
      attendees: form.attendees,
      meeting_type: form.meeting_type || undefined,
      hospitality_needs: form.needs_hospitality ? [form.hospitality_items.join("، "), form.hospitality_notes].filter(Boolean).join(" - ") : undefined,
      setup_requirements: form.needs_setup ? [form.setup_items.join("، "), form.setup_requirements].filter(Boolean).join(" | ") : undefined,
      is_recurring: form.is_recurring,
      recurrence_pattern: form.is_recurring ? form.recurrence_pattern : undefined,
      status: "مبدئي",
    })
    setForm({
      room_id: "",
      title: "",
      booking_date: new Date().toISOString().split("T")[0],
      start_time: "09:00",
      end_time: "10:00",
      organizer: "",
      organizer_department: "",
      organizer_phone: "",
      organizer_email: "",
      attendees: 5,
      meeting_type: "اجتماع عمل",
      needs_hospitality: false,
      hospitality_items: [],
      hospitality_notes: "",
      needs_setup: false,
      setup_items: [],
      setup_requirements: "",
      is_recurring: false,
      recurrence_pattern: "",
    })
  }

  const meetingTypes = [
    "اجتماع عمل", "اجتماع مجلس إدارة", "ورشة عمل", "تدريب",
    "مقابلة", "عرض تقديمي", "مؤتمر فيديو", "اجتماع عصف ذهني", "أخرى"
  ]

  const recurrenceOptions = [
    { value: "يومي", label: "يومياً" },
    { value: "أسبوعي", label: "أسبوعياً" },
    { value: "نصف شهري", label: "كل أسبوعين" },
    { value: "شهري", label: "شهرياً" },
  ]

  const setupOptions = [
    "ترتيب مسرحي", "ترتيب دائري", "حرف U", "طاولة مربعة",
    "فصل دراسي", "بدون ترتيب خاص"
  ]

  const techEquipmentOptions = [
    "بروجكتر", "شاشة عرض", "سبورة ذكية", "نظام صوت",
    "مايكروفون", "كاميرا مؤتمرات", "لابتوب", "شاشة تلفزيون",
    "وصلة HDMI", "إنترنت سلكي", "طابعة", "سماعات خارجية"
  ]

  const toggleSetupItem = (item: string) => {
    setForm(prev => ({
      ...prev,
      setup_items: prev.setup_items.includes(item)
        ? prev.setup_items.filter(i => i !== item)
        : [...prev.setup_items, item]
    }));
  }

  const [dialogTab, setDialogTab] = useState("basic")

  // Reset tab when dialog opens
  useEffect(() => {
    if (open) setDialogTab("basic")
  }, [open])

  const isBasicValid = form.room_id && form.title && form.organizer && !timeInvalid && conflicts.length === 0

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh]" dir="rtl">
        <DialogHeader>
          <div className="dialog-header-brand">
            <CalendarDays />
            حجز قاعة جديد
          </div>
        </DialogHeader>

        <Tabs value={dialogTab} onValueChange={setDialogTab} dir="rtl">
          <FormTabs
            tabs={[
              { id: "basic", label: "البيانات الأساسية", icon: CalendarDays },
              { id: "advanced", label: "الضيافة والتجهيزات", icon: Sparkles },
            ] as FormTabItem[]}
            activeTab={dialogTab}
            onTabChange={(v) => setDialogTab(v)}
            className="mb-4"
          />

          <ScrollArea className="h-[60vh]" dir="ltr">
            {/* Tab 1: Basic Info */}
            <TabsContent value="basic" className="mt-0 space-y-5 pe-2" dir="rtl">
              {/* Section 1: Meeting Info */}
              <div className="space-y-2">
                <h4 className="section-title">
                  <div className="section-number">1</div>
                  بيانات الاجتماع
                </h4>
                <div className="form-container grid grid-cols-1 sm:grid-cols-2 gap-3" dir="rtl">
                  <div className="sm:col-span-2">
                    <Label>عنوان الاجتماع <span className="text-destructive">*</span></Label>
                    <Input
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      placeholder="مثال: اجتماع فريق التطوير الأسبوعي"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label>نوع الاجتماع</Label>
                    <Select value={form.meeting_type} onValueChange={(v) => setForm({ ...form, meeting_type: v })}>
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {meetingTypes.map(t => (
                          <SelectItem key={t} value={t}>{t}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>عدد الحضور المتوقع</Label>
                    <Input
                      type="number"
                      min={1}
                      value={form.attendees}
                      onChange={(e) => setForm({ ...form, attendees: parseInt(e.target.value) || 1 })}
                      className="mt-1"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Room Selection */}
              <div className="space-y-2">
                <h4 className="section-title">
                  <div className="section-number">2</div>
                  اختيار القاعة
                </h4>
                <div className="form-container" dir="rtl">
                  <div>
                    <Label>القاعة <span className="text-destructive">*</span></Label>
                    <Select value={form.room_id || preselectedRoom} onValueChange={(v) => setForm({ ...form, room_id: v })}>
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="اختر القاعة" />
                      </SelectTrigger>
                      <SelectContent>
                        {rooms.map((room) => (
                          <SelectItem key={room.id} value={room.id}>
                            <div className="flex items-center gap-2">
                              <Building className="h-3 w-3 text-muted-foreground" />
                              {room.name}
                              <span className="text-muted-foreground text-xs">({room.capacity} شخص)</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Smart Recommendations */}
                  {!form.room_id && recommendedRooms.length > 0 && form.attendees > 0 && (
                    <div className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground flex items-center gap-1">
                        <Sparkles className="h-3 w-3 text-primary" />
                        قاعات مقترحة لـ {form.attendees} شخص
                      </Label>
                      <div className="grid grid-cols-3 gap-2">
                        {recommendedRooms.map(r => (
                          <Button
                            key={r.id}
                            variant="outline"
                            size="sm"
                            className="text-xs gap-1"
                            onClick={() => setForm({ ...form, room_id: r.id })}
                          >
                            <Building className="h-3 w-3" />
                            {r.name} ({r.capacity})
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Capacity Warning */}
                  {capacityWarning && (
                    <div className="flex items-center gap-2 p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-sm dark:bg-amber-900/20 dark:border-amber-800 dark:text-amber-400">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      عدد الحضور ({form.attendees}) يتجاوز سعة القاعة ({selectedRoom?.capacity})
                    </div>
                  )}
                </div>
              </div>

              {/* Section 3: Date & Time */}
              <div className="space-y-2">
                <h4 className="section-title gold">
                  <div className="section-number gold">3</div>
                  التاريخ والوقت
                </h4>
                <div className="form-container gold" dir="rtl">
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <Label>التاريخ <span className="text-destructive">*</span></Label>
                      <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
                        <PopoverTrigger asChild>
                          <Button variant="outline" className="w-full mt-1 justify-start text-right font-normal text-sm">
                            <CalendarDays className="h-4 w-4 ms-2 text-muted-foreground" />
                            {form.booking_date ? format(parseISO(form.booking_date), "d MMMM yyyy", { locale: ar }) : "اختر التاريخ"}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="end">
                          <CalendarComponent
                            mode="single"
                            selected={form.booking_date ? parseISO(form.booking_date) : undefined}
                            onSelect={(d) => {
                              if (d) setForm({ ...form, booking_date: format(d, "yyyy-MM-dd") })
                              setDatePickerOpen(false)
                            }}
                            disabled={(date) => date < new Date(new Date().setHours(0,0,0,0))}
                            className="p-3 pointer-events-auto"
                          />
                        </PopoverContent>
                      </Popover>
                    </div>
                    <div>
                      <Label>من <span className="text-destructive">*</span></Label>
                      <Input
                        type="time"
                        value={form.start_time}
                        onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                        className="mt-1"
                        dir="ltr"
                      />
                    </div>
                    <div>
                      <Label>إلى <span className="text-destructive">*</span></Label>
                      <Input
                        type="time"
                        value={form.end_time}
                        onChange={(e) => setForm({ ...form, end_time: e.target.value })}
                        className="mt-1"
                        dir="ltr"
                      />
                    </div>
                  </div>

                  {/* Duration */}
                  {duration && !timeInvalid && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3 w-3" /> المدة: {duration}
                    </p>
                  )}
                  {timeInvalid && (
                    <p className="text-xs text-destructive flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3" /> وقت الانتهاء يجب أن يكون بعد وقت البدء
                    </p>
                  )}

                  {/* Conflict Warning */}
                  {conflicts.length > 0 && (
                    <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive text-sm">
                      <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold">⛔ تعارض في الحجز!</p>
                        <ul className="mt-1 space-y-0.5">
                          {conflicts.map(c => (
                            <li key={c.id}>• {c.title} ({c.start_time} - {c.end_time})</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}

                  {/* Existing bookings */}
                  {form.room_id && form.booking_date && (
                    <div>
                      <Label className="text-muted-foreground text-xs">حجوزات القاعة في هذا التاريخ</Label>
                      {(() => {
                        const existing = bookings.filter(b =>
                          b.room_id === form.room_id &&
                          b.booking_date === form.booking_date &&
                          b.status !== "ملغى"
                        )
                        if (existing.length === 0) return (
                          <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" /> لا توجد حجوزات - القاعة متاحة طوال اليوم
                          </p>
                        )
                        return (
                          <div className="mt-1 space-y-1">
                            {existing.map(b => (
                              <div key={b.id} className="grid grid-cols-[1fr_auto] items-center gap-2 text-xs bg-muted/50 rounded px-2 py-1.5">
                                <span className="flex items-center gap-1">
                                  <div className="w-2 h-2 rounded-full bg-primary/60" />
                                  {b.title}
                                </span>
                                <span className="font-mono text-muted-foreground">{b.start_time} - {b.end_time}</span>
                              </div>
                            ))}
                          </div>
                        )
                      })()}
                    </div>
                  )}

                  {/* Recurring */}
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 cursor-pointer text-sm">
                      <input
                        type="checkbox"
                        checked={form.is_recurring}
                        onChange={(e) => setForm({ ...form, is_recurring: e.target.checked })}
                        className="rounded border-input"
                      />
                      اجتماع متكرر
                    </label>
                    {form.is_recurring && (
                      <Select value={form.recurrence_pattern} onValueChange={(v) => setForm({ ...form, recurrence_pattern: v })}>
                        <SelectTrigger className="w-40 h-8 text-xs">
                          <SelectValue placeholder="نمط التكرار" />
                        </SelectTrigger>
                        <SelectContent>
                          {recurrenceOptions.map(o => (
                            <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                </div>
              </div>

              {/* Section 4: Organizer */}
              <div className="space-y-2">
                <h4 className="section-title gold">
                  <div className="section-number gold">4</div>
                  بيانات المنظم
                </h4>
                <div className="form-container gold grid grid-cols-1 sm:grid-cols-2 gap-3" dir="rtl">
                  <div>
                    <Label>اسم المنظم <span className="text-destructive">*</span></Label>
                    <Input
                      value={form.organizer}
                      onChange={(e) => setForm({ ...form, organizer: e.target.value })}
                      placeholder="الاسم الكامل"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label>القسم</Label>
                    <Input
                      value={form.organizer_department}
                      onChange={(e) => setForm({ ...form, organizer_department: e.target.value })}
                      placeholder="مثال: إدارة تقنية المعلومات"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label>رقم الجوال</Label>
                    <Input
                      value={form.organizer_phone}
                      onChange={(e) => setForm({ ...form, organizer_phone: e.target.value })}
                      placeholder="05XXXXXXXX"
                      className="mt-1"
                      dir="ltr"
                    />
                  </div>
                  <div>
                    <Label>البريد الإلكتروني</Label>
                    <Input
                      type="email"
                      value={form.organizer_email}
                      onChange={(e) => setForm({ ...form, organizer_email: e.target.value })}
                      placeholder="email@example.com"
                      className="mt-1"
                      dir="ltr"
                    />
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* Tab 2: Hospitality & Setup */}
            <TabsContent value="advanced" className="mt-0 space-y-5 pe-2" dir="rtl">
              {/* Hospitality Toggle */}
              <div className="space-y-2">
                <h4 className="section-title">
                  <div className="section-number">5</div>
                  الضيافة
                </h4>
                <div className="form-container" dir="rtl">
                  <div className="toggle-row">
                    <Label className="text-sm font-semibold">هل تحتاج ضيافة؟</Label>
                    <Switch
                      checked={form.needs_hospitality}
                      onCheckedChange={(v) => setForm({ ...form, needs_hospitality: v })}
                    />
                  </div>

                  {form.needs_hospitality && (
                    <div className="space-y-3 pt-1">
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {["قهوة عربية", "شاي", "ماء", "تمر", "عصائر", "مرطبات", "حلويات", "وجبات خفيفة", "غداء"].map(item => (
                          <label key={item} className="checkbox-item">
                            <Checkbox
                              checked={form.hospitality_items.includes(item)}
                              onCheckedChange={(checked) => {
                                setForm({
                                  ...form,
                                  hospitality_items: checked
                                    ? [...form.hospitality_items, item]
                                    : form.hospitality_items.filter(i => i !== item)
                                })
                              }}
                            />
                            {item}
                          </label>
                        ))}
                      </div>

                      <div>
                        <div className="grid grid-cols-[1fr_auto] items-center gap-2 mb-1">
                          <Label className="text-xs text-muted-foreground">ملاحظات إضافية</Label>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-xs gap-1 text-primary h-7"
                            onClick={handleAIHospitality}
                            disabled={aiLoading}
                          >
                            {aiLoading ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Sparkles className="h-3 w-3" />
                            )}
                            اقتراح ذكي بالـ AI
                          </Button>
                        </div>
                        <Textarea
                          value={form.hospitality_notes}
                          onChange={(e) => setForm({ ...form, hospitality_notes: e.target.value })}
                          placeholder="أي ملاحظات خاصة بالضيافة..."
                          rows={2}
                        />
                      </div>

                      {/* AI Suggestion */}
                      {aiSuggestion && (
                        <div className="p-3 rounded-lg bg-primary/5 border border-primary/20 space-y-2">
                          <div className="grid grid-cols-[1fr_auto] items-center gap-2">
                            <Label className="text-xs text-primary flex items-center gap-1">
                              <Sparkles className="h-3 w-3" /> اقتراح الذكاء الاصطناعي
                            </Label>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-xs h-6"
                              onClick={() => {
                                setForm({ ...form, hospitality_notes: aiSuggestion })
                                toast.success("تم تطبيق الاقتراح")
                              }}
                            >
                              تطبيق
                            </Button>
                          </div>
                          <div className="text-xs text-muted-foreground prose prose-sm dark:prose-invert max-w-none max-h-32 overflow-y-auto">
                            <ReactMarkdown>{aiSuggestion}</ReactMarkdown>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Setup Toggle */}
              <div className="space-y-2">
                <h4 className="section-title gold">
                  <div className="section-number gold">6</div>
                  التجهيزات التقنية
                </h4>
                <div className="form-container gold" dir="rtl">
                  <div className="toggle-row gold">
                    <Label className="text-sm font-semibold">هل تحتاج تجهيزات تقنية؟</Label>
                    <Switch
                      checked={form.needs_setup}
                      onCheckedChange={(v) => setForm({ ...form, needs_setup: v })}
                    />
                  </div>

                  {form.needs_setup && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {techEquipmentOptions.map(item => (
                          <label key={item} className="checkbox-item">
                            <Checkbox
                              checked={form.setup_items.includes(item)}
                              onCheckedChange={() => toggleSetupItem(item)}
                            />
                            {item}
                          </label>
                        ))}
                      </div>
                      <div>
                        <Label>نمط ترتيب القاعة</Label>
                        <Select value={form.setup_requirements} onValueChange={(v) => setForm({ ...form, setup_requirements: v })}>
                          <SelectTrigger className="mt-1">
                            <SelectValue placeholder="اختر نمط الترتيب" />
                          </SelectTrigger>
                          <SelectContent>
                            {setupOptions.map(s => (
                              <SelectItem key={s} value={s}>{s}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Summary Card */}
              {form.title && (
                <div className="space-y-2">
                  <h4 className="section-title">
                    <div className="section-number check">✓</div>
                    ملخص الحجز
                  </h4>
                  <div className="summary-card">
                    <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-sm">
                      <div>
                        <span className="text-muted-foreground text-xs">العنوان</span>
                        <p className="font-medium">{form.title}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground text-xs">القاعة</span>
                        <p className="font-medium">{selectedRoom?.name || "—"}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground text-xs">التاريخ</span>
                        <p className="font-medium">{form.booking_date ? format(parseISO(form.booking_date), "d MMMM yyyy", { locale: ar }) : "—"}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground text-xs">الوقت</span>
                        <p className="font-medium">{form.start_time} - {form.end_time}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground text-xs">المنظم</span>
                        <p className="font-medium">{form.organizer || "—"}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground text-xs">الحضور</span>
                        <p className="font-medium">{form.attendees} شخص</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </TabsContent>
          </ScrollArea>
        </Tabs>

        {/* Actions */}
        <div className="dialog-footer" dir="rtl">
          <div className="text-xs text-muted-foreground">
            {isBasicValid
              ? <span className="text-success flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> جاهز للحجز</span>
              : <span className="text-muted-foreground">أكمل الحقول المطلوبة (*)</span>
            }
          </div>
          <div className="flex gap-2">
            <Button variant="destructive" onClick={onClose}>
              إلغاء
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!isBasicValid || loading}
              className="btn-brand-submit gap-2"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {conflicts.length > 0 ? (
                <><AlertTriangle className="h-4 w-4" /> تعارض!</>
              ) : (
                <><Plus className="h-4 w-4" /> تأكيد الحجز</>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}