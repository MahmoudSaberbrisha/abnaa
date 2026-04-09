import { useState, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Coffee, Calendar, Plus, Users, DoorOpen, Search, Star, Sparkles,
  Trash2, Edit, Eye, UserPlus, LogIn, LogOut, AlertCircle, Loader2,
  Building, Clock, CheckCircle2, XCircle, MapPin
} from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"
import {
  useMeetingRooms, useRoomBookings, useVisitors, useHospitalityRequests,
  useCreateRoom, useUpdateRoom,
  useCreateBooking, useUpdateBooking, useDeleteBooking,
  useCreateVisitor, useCheckinVisitor, useCheckoutVisitor,
  useCreateHospitalityRequest, useUpdateHospitalityRequest,
  useServicesAI, useServicesStats,
  type MeetingRoom, type RoomBooking, type Visitor, type HospitalityRequest,
} from "@/hooks/useServicesData"
import ReactMarkdown from "react-markdown"

const roomStatusColor = (s: string) => s === "متاح" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" : s === "محجوز" ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" : "bg-muted text-muted-foreground"
const bookingStatusColor = (s: string) => s === "مؤكد" ? "default" as const : s === "مبدئي" ? "secondary" as const : s === "ملغى" ? "destructive" as const : "outline" as const

export default function HospitalityManagement() {
  const { data: rooms, isLoading: roomsLoading } = useMeetingRooms()
  const { data: bookings, isLoading: bookingsLoading } = useRoomBookings()
  const { data: visitors, isLoading: visitorsLoading } = useVisitors()
  const { data: hospitalityReqs } = useHospitalityRequests()
  const stats = useServicesStats()

  const createRoom = useCreateRoom()
  const updateRoom = useUpdateRoom()
  const createBooking = useCreateBooking()
  const updateBooking = useUpdateBooking()
  const deleteBooking = useDeleteBooking()
  const createVisitor = useCreateVisitor()
  const checkinVisitor = useCheckinVisitor()
  const checkoutVisitor = useCheckoutVisitor()
  const createHospReq = useCreateHospitalityRequest()
  const updateHospReq = useUpdateHospitalityRequest()
  const servicesAI = useServicesAI()

  const [activeTab, setActiveTab] = useState("rooms")
  const [showNewBooking, setShowNewBooking] = useState(false)
  const [showNewVisitor, setShowNewVisitor] = useState(false)
  const [showNewRoom, setShowNewRoom] = useState(false)
  const [showAIPanel, setShowAIPanel] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [aiLoading, setAiLoading] = useState(false)
  const [selectedBooking, setSelectedBooking] = useState<RoomBooking | null>(null)
  const [selectedVisitor, setSelectedVisitor] = useState<Visitor | null>(null)
  const [search, setSearch] = useState("")
  const [preselectedRoom, setPreselectedRoom] = useState<string>("")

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
  
  const filteredVisitors = visitors?.filter(v =>
    !search || v.name.includes(search) || v.organization?.includes(search) || v.visitor_number.includes(search)
  )

  return (
    <Layout title="الخدمات اللوجستية" subtitle="حجز القاعات وإدارة الضيافة وتسجيل الزوار">
      <div className="space-y-6">
        {/* KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="القاعات المتاحة" value={`${stats.availableRooms}/${stats.totalRooms}`} icon={DoorOpen} variant="green" />
          <StatCard title="حجوزات قادمة" value={stats.upcomingBookings} icon={Calendar} variant="blue" />
          <StatCard title="زوار اليوم" value={stats.todayVisitors || stats.totalVisitors} icon={Users} variant="yellow"
            subStats={[{ label: "داخل المبنى", value: stats.visitorsInside }]} />
          <StatCard title="ضيافة مطلوبة" value={stats.pendingHospitality} icon={Coffee} variant="peach" />
        </div>

        {/* AI Quick Actions */}
        <Card className="border-primary/20 bg-gradient-to-l from-primary/5 to-transparent">
          <CardContent className="p-4 flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              <span className="font-bold text-sm">المساعد الذكي</span>
            </div>
            <div className="flex gap-2 flex-wrap">
              <Button size="sm" variant="outline" onClick={() => handleAISuggest("suggest_hospitality", { attendees: 15, meetingType: "اجتماع مجلس إدارة", duration: "3 ساعات", time: "صباحي" })}>
                <Coffee className="h-3.5 w-3.5 ml-1" /> اقتراح ضيافة
              </Button>
              <Button size="sm" variant="outline" onClick={() => handleAISuggest("optimize_booking", { title: "اجتماع جديد", attendees: 10, date: new Date().toISOString().split("T")[0], availableRooms: rooms?.map(r => ({ name: r.name, capacity: r.capacity, status: r.status })) || [] })}>
                <Calendar className="h-3.5 w-3.5 ml-1" /> تحسين الحجز
              </Button>
              <Button size="sm" variant="outline" onClick={() => handleAISuggest("predict_visitors", { avgDaily: stats.totalVisitors, peakDays: ["الأحد", "الثلاثاء"] })}>
                <Users className="h-3.5 w-3.5 ml-1" /> تنبؤ بالزوار
              </Button>
              <Button size="sm" variant="outline" onClick={() => handleAISuggest("analyze_usage", { roomOccupancy: stats.totalRooms > 0 ? Math.round(((stats.totalRooms - stats.availableRooms) / stats.totalRooms) * 100) : 0, hospitalityCost: 5000, attendanceRatio: 70 })}>
                <Star className="h-3.5 w-3.5 ml-1" /> تحليل الكفاءة
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Search */}
        <div className="flex gap-3 items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="بحث في الحجوزات والزوار..." value={search} onChange={e => setSearch(e.target.value)} className="pr-10" />
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
          <TabsList className="bg-muted/50 p-1 rounded-xl">
            <TabsTrigger value="rooms" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-4 text-sm">
              <DoorOpen className="h-4 w-4 ml-1" /> القاعات
            </TabsTrigger>
            <TabsTrigger value="bookings" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-4 text-sm">
              <Calendar className="h-4 w-4 ml-1" /> الحجوزات
            </TabsTrigger>
            <TabsTrigger value="visitors" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-4 text-sm">
              <Users className="h-4 w-4 ml-1" /> سجل الزوار
            </TabsTrigger>
            <TabsTrigger value="hospitality" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-4 text-sm">
              <Coffee className="h-4 w-4 ml-1" /> الضيافة
            </TabsTrigger>
          </TabsList>

          {/* ====== القاعات ====== */}
          <TabsContent value="rooms" className="space-y-4">
            <div className="flex justify-end">
              <Button className="btn-primary" onClick={() => setShowNewRoom(true)}>
                <Plus className="h-4 w-4 ml-1" /> إضافة قاعة
              </Button>
            </div>
            {roomsLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1,2,3].map(i => <Skeleton key={i} className="h-56 rounded-xl" />)}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {rooms?.map((room, i) => (
                  <motion.div key={room.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                    <Card className="shadow-elegant hover:shadow-lg transition-shadow">
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <Badge className={roomStatusColor(room.status)}>{room.status}</Badge>
                          <span className="font-mono text-xs text-primary">{room.name_en || ""}</span>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <h3 className="font-bold text-sm">{room.name}</h3>
                        <div className="text-xs text-muted-foreground space-y-1">
                          <p className="flex justify-between"><span>{room.facility}</span><span>المرفق</span></p>
                          <p className="flex justify-between"><span>الطابق {room.floor}</span><span>الطابق</span></p>
                          <p className="flex justify-between"><span>{room.capacity} شخص</span><span>السعة</span></p>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {(Array.isArray(room.equipment) ? room.equipment as string[] : []).map((eq, idx) => (
                            <Badge key={idx} variant="outline" className="text-[9px]">{String(eq)}</Badge>
                          ))}
                        </div>
                        <div className="flex gap-2">
                          {room.status === "متاح" && (
                            <Button size="sm" className="flex-1 btn-primary" onClick={() => {
                              setPreselectedRoom(room.id)
                              setShowNewBooking(true)
                            }}>
                              <Calendar className="h-3.5 w-3.5 ml-1" /> حجز
                            </Button>
                          )}
                          <Button size="sm" variant="outline" className="flex-1" onClick={() => {
                            const newStatus = room.status === "متاح" ? "صيانة" : "متاح"
                            updateRoom.mutate({ id: room.id, status: newStatus })
                          }}>
                            {room.status === "صيانة" ? "تفعيل" : "صيانة"}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
                {(!rooms || rooms.length === 0) && (
                  <div className="col-span-full text-center py-12 text-muted-foreground">
                    <DoorOpen className="h-12 w-12 mx-auto mb-3 opacity-30" />
                    <p>لا توجد قاعات مسجلة</p>
                  </div>
                )}
              </div>
            )}
          </TabsContent>

          {/* ====== الحجوزات ====== */}
          <TabsContent value="bookings" className="space-y-4">
            <div className="flex justify-between items-center">
              <Button className="btn-primary" onClick={() => { setPreselectedRoom(""); setShowNewBooking(true) }}>
                <Plus className="h-4 w-4 ml-1" /> حجز جديد
              </Button>
            </div>
            {bookingsLoading ? (
              <Skeleton className="h-64 rounded-xl" />
            ) : (
              <Card className="shadow-elegant">
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-right">الرقم</TableHead>
                        <TableHead className="text-right">العنوان</TableHead>
                        <TableHead className="text-right">القاعة</TableHead>
                        <TableHead className="text-right">التاريخ</TableHead>
                        <TableHead className="text-right">الوقت</TableHead>
                        <TableHead className="text-right">الحضور</TableHead>
                        <TableHead className="text-right">الحالة</TableHead>
                        <TableHead className="text-right">إجراءات</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredBookings?.map(b => (
                        <TableRow key={b.id} className="cursor-pointer hover:bg-muted/30" onClick={() => setSelectedBooking(b)}>
                          <TableCell className="font-mono text-primary text-xs">{b.booking_number}</TableCell>
                          <TableCell>
                            <div className="text-sm font-medium">{b.title}</div>
                            <div className="text-[10px] text-muted-foreground">{b.organizer}</div>
                          </TableCell>
                          <TableCell className="text-xs">{(b.room as MeetingRoom | null)?.name || "—"}</TableCell>
                          <TableCell className="text-xs">{b.booking_date}</TableCell>
                          <TableCell className="text-xs font-mono">{b.start_time?.slice(0,5)} - {b.end_time?.slice(0,5)}</TableCell>
                          <TableCell className="text-xs">{b.attendees}</TableCell>
                          <TableCell><Badge variant={bookingStatusColor(b.status)}>{b.status}</Badge></TableCell>
                          <TableCell>
                            <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                              {b.status === "مبدئي" && (
                                <Button size="sm" variant="outline" className="h-7 text-[10px]"
                                  onClick={() => updateBooking.mutate({ id: b.id, status: "مؤكد" })}
                                  disabled={updateBooking.isPending}>
                                  <CheckCircle2 className="h-3 w-3 ml-0.5" /> تأكيد
                                </Button>
                              )}
                              {(b.status === "مؤكد" || b.status === "مبدئي") && (
                                <Button size="sm" variant="destructive" className="h-7 text-[10px]"
                                  onClick={() => updateBooking.mutate({ id: b.id, status: "ملغى" })}
                                  disabled={updateBooking.isPending}>
                                  <XCircle className="h-3 w-3 ml-0.5" /> إلغاء
                                </Button>
                              )}
                              {b.status === "ملغى" && (
                                <Button size="sm" variant="ghost" className="h-7 text-[10px] text-destructive"
                                  onClick={() => deleteBooking.mutate(b.id)}
                                  disabled={deleteBooking.isPending}>
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                      {(!filteredBookings || filteredBookings.length === 0) && (
                        <TableRow>
                          <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">لا توجد حجوزات</TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* ====== الزوار ====== */}
          <TabsContent value="visitors" className="space-y-4">
            <div className="flex justify-between items-center">
              <Button className="btn-primary" onClick={() => setShowNewVisitor(true)}>
                <UserPlus className="h-4 w-4 ml-1" /> تسجيل زائر
              </Button>
            </div>
            {visitorsLoading ? (
              <Skeleton className="h-64 rounded-xl" />
            ) : (
              <Card className="shadow-elegant">
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-right">الرقم</TableHead>
                        <TableHead className="text-right">الاسم</TableHead>
                        <TableHead className="text-right">الجهة</TableHead>
                        <TableHead className="text-right">الغرض</TableHead>
                        <TableHead className="text-right">المضيف</TableHead>
                        <TableHead className="text-right">الوصول</TableHead>
                        <TableHead className="text-right">المغادرة</TableHead>
                        <TableHead className="text-right">الحالة</TableHead>
                        <TableHead className="text-right">إجراءات</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredVisitors?.map(v => (
                        <TableRow key={v.id} className={cn(v.status === "داخل المبنى" && "bg-primary/[0.03]", "cursor-pointer")} onClick={() => setSelectedVisitor(v)}>
                          <TableCell className="font-mono text-primary text-xs">{v.visitor_number}</TableCell>
                          <TableCell className="text-sm font-medium">{v.name}</TableCell>
                          <TableCell className="text-xs">{v.organization || "—"}</TableCell>
                          <TableCell className="text-xs">{v.purpose}</TableCell>
                          <TableCell className="text-xs">{v.host_name}</TableCell>
                          <TableCell className="text-xs font-mono">{v.arrival_time?.slice(0,5) || "—"}</TableCell>
                          <TableCell className="text-xs font-mono">{v.departure_time?.slice(0,5) || "—"}</TableCell>
                          <TableCell>
                            <Badge variant={v.status === "داخل المبنى" ? "default" : v.status === "غادر" ? "secondary" : "outline"}>
                              {v.status}
                              {v.badge_number && ` (${v.badge_number})`}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                              {v.status === "مسجل" && (
                                <Button size="sm" variant="outline" className="h-7 text-[10px]"
                                  onClick={() => checkinVisitor.mutate(v.id)}
                                  disabled={checkinVisitor.isPending}>
                                  <LogIn className="h-3 w-3 ml-0.5" /> دخول
                                </Button>
                              )}
                              {v.status === "داخل المبنى" && (
                                <Button size="sm" className="h-7 text-[10px]"
                                  onClick={() => checkoutVisitor.mutate(v.id)}
                                  disabled={checkoutVisitor.isPending}>
                                  <LogOut className="h-3 w-3 ml-0.5" /> مغادرة
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                      {(!filteredVisitors || filteredVisitors.length === 0) && (
                        <TableRow>
                          <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">لا يوجد زوار مسجلون</TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* ====== الضيافة ====== */}
          <TabsContent value="hospitality" className="space-y-4">
            <div className="flex justify-between items-center">
              <Button className="btn-primary" onClick={() => handleAISuggest("suggest_hospitality", { attendees: 10, meetingType: "اجتماع عمل", duration: "ساعتين", time: "صباحي" })}>
                <Sparkles className="h-4 w-4 ml-1" /> اقتراح ضيافة ذكي
              </Button>
            </div>
            <Card className="shadow-elegant">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">الرقم</TableHead>
                      <TableHead className="text-right">النوع</TableHead>
                      <TableHead className="text-right">عدد الأشخاص</TableHead>
                      <TableHead className="text-right">التاريخ</TableHead>
                      <TableHead className="text-right">الموقع</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                      <TableHead className="text-right">التكلفة</TableHead>
                      <TableHead className="text-right">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {hospitalityReqs?.map(req => (
                      <TableRow key={req.id}>
                        <TableCell className="font-mono text-primary text-xs">{req.request_number}</TableCell>
                        <TableCell className="text-xs">{req.request_type}</TableCell>
                        <TableCell className="text-xs">{req.quantity_persons}</TableCell>
                        <TableCell className="text-xs">{req.delivery_date}</TableCell>
                        <TableCell className="text-xs">{req.delivery_location || "—"}</TableCell>
                        <TableCell>
                          <Badge variant={req.status === "تم التوصيل" ? "default" : req.status === "جديد" ? "secondary" : "outline"}>
                            {req.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs font-mono">{req.estimated_cost} ر.س</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {req.status === "جديد" && (
                              <Button size="sm" variant="outline" className="h-7 text-[10px]"
                                onClick={() => updateHospReq.mutate({ id: req.id, status: "قيد التحضير" })}>
                                بدء التحضير
                              </Button>
                            )}
                            {req.status === "قيد التحضير" && (
                              <Button size="sm" className="h-7 text-[10px]"
                                onClick={() => updateHospReq.mutate({ id: req.id, status: "تم التوصيل", completed_at: new Date().toISOString() })}>
                                تم التوصيل
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {(!hospitalityReqs || hospitalityReqs.length === 0) && (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">لا توجد طلبات ضيافة</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* ====== نموذج حجز جديد ====== */}
        <Dialog open={showNewBooking} onOpenChange={setShowNewBooking}>
          <DialogContent className="max-w-lg" dir="rtl">
            <DialogHeader><DialogTitle>حجز قاعة اجتماعات</DialogTitle></DialogHeader>
            <form onSubmit={e => {
              e.preventDefault()
              const fd = new FormData(e.currentTarget)
              createBooking.mutate({
                room_id: fd.get("room") as string,
                title: fd.get("title") as string,
                organizer: fd.get("organizer") as string,
                organizer_department: fd.get("department") as string || undefined,
                booking_date: fd.get("date") as string,
                start_time: fd.get("startTime") as string,
                end_time: fd.get("endTime") as string,
                attendees: parseInt(fd.get("attendees") as string) || 1,
                meeting_type: fd.get("meetingType") as string || "اجتماع عمل",
                hospitality_needs: fd.get("hospitality") as string || undefined,
              }, {
                onSuccess: () => setShowNewBooking(false),
              })
            }} className="space-y-4">
              <div className="space-y-2"><Label>عنوان الاجتماع</Label><Input name="title" required placeholder="مثال: اجتماع الفريق الأسبوعي" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>القاعة</Label>
                  <Select name="room" defaultValue={preselectedRoom || rooms?.find(r => r.status === "متاح")?.id || ""}>
                    <SelectTrigger><SelectValue placeholder="اختر القاعة" /></SelectTrigger>
                    <SelectContent>
                      {rooms?.filter(r => r.status === "متاح").map(r => (
                        <SelectItem key={r.id} value={r.id}>{r.name} ({r.capacity})</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>المنظم</Label><Input name="organizer" required /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>القسم</Label><Input name="department" placeholder="اختياري" /></div>
                <div className="space-y-2">
                  <Label>نوع الاجتماع</Label>
                  <Select name="meetingType" defaultValue="اجتماع عمل">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="اجتماع عمل">اجتماع عمل</SelectItem>
                      <SelectItem value="اجتماع مجلس إدارة">اجتماع مجلس إدارة</SelectItem>
                      <SelectItem value="ورشة عمل">ورشة عمل</SelectItem>
                      <SelectItem value="تدريب">تدريب</SelectItem>
                      <SelectItem value="مقابلة">مقابلة</SelectItem>
                      <SelectItem value="عرض تقديمي">عرض تقديمي</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2"><Label>التاريخ</Label><Input name="date" type="date" required /></div>
                <div className="space-y-2"><Label>من</Label><Input name="startTime" type="time" required /></div>
                <div className="space-y-2"><Label>إلى</Label><Input name="endTime" type="time" required /></div>
              </div>
              <div className="space-y-2"><Label>عدد الحضور</Label><Input name="attendees" type="number" defaultValue={1} min={1} /></div>
              <div className="space-y-2"><Label>متطلبات الضيافة</Label><Textarea name="hospitality" placeholder="قهوة، شاي، معجنات..." /></div>
              <Button type="submit" className="w-full btn-primary" disabled={createBooking.isPending}>
                {createBooking.isPending ? <Loader2 className="h-4 w-4 animate-spin ml-1" /> : null}
                إنشاء الحجز
              </Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* ====== نموذج تسجيل زائر ====== */}
        <Dialog open={showNewVisitor} onOpenChange={setShowNewVisitor}>
          <DialogContent className="max-w-lg" dir="rtl">
            <DialogHeader><DialogTitle>تسجيل زائر جديد</DialogTitle></DialogHeader>
            <form onSubmit={e => {
              e.preventDefault()
              const fd = new FormData(e.currentTarget)
              createVisitor.mutate({
                name: fd.get("name") as string,
                organization: fd.get("organization") as string || undefined,
                purpose: fd.get("purpose") as string,
                host_name: fd.get("hostName") as string,
                host_department: fd.get("hostDept") as string || undefined,
                facility: fd.get("facility") as string || "المبنى الرئيسي",
                id_type: fd.get("idType") as string || "هوية وطنية",
                id_number: fd.get("idNumber") as string || undefined,
                vehicle_plate: fd.get("vehicle") as string || undefined,
              }, {
                onSuccess: () => setShowNewVisitor(false),
              })
            }} className="space-y-4">
              <div className="space-y-2"><Label>اسم الزائر</Label><Input name="name" required /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>الجهة</Label><Input name="organization" /></div>
                <div className="space-y-2"><Label>المضيف</Label><Input name="hostName" required /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>قسم المضيف</Label><Input name="hostDept" /></div>
                <div className="space-y-2"><Label>المرفق</Label><Input name="facility" defaultValue="المبنى الرئيسي" required /></div>
              </div>
              <div className="space-y-2"><Label>الغرض</Label><Input name="purpose" required placeholder="سبب الزيارة" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>نوع الهوية</Label>
                  <Select name="idType" defaultValue="هوية وطنية">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="هوية وطنية">هوية وطنية</SelectItem>
                      <SelectItem value="إقامة">إقامة</SelectItem>
                      <SelectItem value="جواز سفر">جواز سفر</SelectItem>
                      <SelectItem value="رخصة قيادة">رخصة قيادة</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>رقم الهوية</Label><Input name="idNumber" /></div>
              </div>
              <div className="space-y-2"><Label>رقم لوحة السيارة</Label><Input name="vehicle" placeholder="اختياري" /></div>
              <Button type="submit" className="w-full btn-primary" disabled={createVisitor.isPending}>
                {createVisitor.isPending ? <Loader2 className="h-4 w-4 animate-spin ml-1" /> : null}
                تسجيل الزائر
              </Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* ====== نموذج إضافة قاعة ====== */}
        <Dialog open={showNewRoom} onOpenChange={setShowNewRoom}>
          <DialogContent className="max-w-lg" dir="rtl">
            <DialogHeader><DialogTitle>إضافة قاعة جديدة</DialogTitle></DialogHeader>
            <form onSubmit={e => {
              e.preventDefault()
              const fd = new FormData(e.currentTarget)
              const equipmentStr = fd.get("equipment") as string
              createRoom.mutate({
                name: fd.get("name") as string,
                name_en: fd.get("nameEn") as string || undefined,
                facility: fd.get("facility") as string,
                floor: parseInt(fd.get("floor") as string) || 0,
                capacity: parseInt(fd.get("capacity") as string) || 10,
                equipment: equipmentStr ? equipmentStr.split(",").map(s => s.trim()) : [],
                status: "متاح",
              }, {
                onSuccess: () => setShowNewRoom(false),
              })
            }} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>اسم القاعة</Label><Input name="name" required /></div>
                <div className="space-y-2"><Label>الاسم بالإنجليزية</Label><Input name="nameEn" /></div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2"><Label>المرفق</Label><Input name="facility" required defaultValue="المبنى الرئيسي" /></div>
                <div className="space-y-2"><Label>الطابق</Label><Input name="floor" type="number" defaultValue={0} /></div>
                <div className="space-y-2"><Label>السعة</Label><Input name="capacity" type="number" defaultValue={10} min={1} /></div>
              </div>
              <div className="space-y-2"><Label>التجهيزات (مفصولة بفاصلة)</Label><Input name="equipment" placeholder="شاشة عرض, نظام صوت, ..." /></div>
              <Button type="submit" className="w-full btn-primary" disabled={createRoom.isPending}>
                {createRoom.isPending ? <Loader2 className="h-4 w-4 animate-spin ml-1" /> : null}
                إضافة القاعة
              </Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* ====== تفاصيل الحجز ====== */}
        <Sheet open={!!selectedBooking} onOpenChange={() => setSelectedBooking(null)}>
          <SheetContent side="left" className="w-[400px] sm:w-[480px]" dir="rtl">
            <SheetHeader><SheetTitle>تفاصيل الحجز</SheetTitle></SheetHeader>
            {selectedBooking && (
              <div className="space-y-4 mt-4">
                <div className="flex justify-between items-center">
                  <Badge variant={bookingStatusColor(selectedBooking.status)}>{selectedBooking.status}</Badge>
                  <span className="font-mono text-xs text-primary">{selectedBooking.booking_number}</span>
                </div>
                <h3 className="font-bold text-lg">{selectedBooking.title}</h3>
                <div className="space-y-2 text-sm">
                  <p className="flex justify-between"><span className="text-muted-foreground">المنظم</span><span>{selectedBooking.organizer}</span></p>
                  <p className="flex justify-between"><span className="text-muted-foreground">القاعة</span><span>{(selectedBooking.room as MeetingRoom | null)?.name || "—"}</span></p>
                  <p className="flex justify-between"><span className="text-muted-foreground">التاريخ</span><span>{selectedBooking.booking_date}</span></p>
                  <p className="flex justify-between"><span className="text-muted-foreground">الوقت</span><span className="font-mono">{selectedBooking.start_time?.slice(0,5)} - {selectedBooking.end_time?.slice(0,5)}</span></p>
                  <p className="flex justify-between"><span className="text-muted-foreground">الحضور</span><span>{selectedBooking.attendees}</span></p>
                  <p className="flex justify-between"><span className="text-muted-foreground">نوع الاجتماع</span><span>{selectedBooking.meeting_type || "—"}</span></p>
                  {selectedBooking.hospitality_needs && (
                    <div className="bg-muted/30 rounded-lg p-3 mt-2">
                      <p className="text-xs text-muted-foreground mb-1">متطلبات الضيافة:</p>
                      <p className="text-sm">{selectedBooking.hospitality_needs}</p>
                    </div>
                  )}
                </div>
                <div className="flex gap-2 pt-4">
                  {selectedBooking.hospitality_needs && (
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => handleAISuggest("suggest_hospitality", {
                      attendees: selectedBooking.attendees,
                      meetingType: selectedBooking.meeting_type || "اجتماع عمل",
                      notes: selectedBooking.hospitality_needs,
                    })}>
                      <Sparkles className="h-3.5 w-3.5 ml-1" /> اقتراح ذكي
                    </Button>
                  )}
                </div>
              </div>
            )}
          </SheetContent>
        </Sheet>

        {/* ====== تفاصيل الزائر ====== */}
        <Sheet open={!!selectedVisitor} onOpenChange={() => setSelectedVisitor(null)}>
          <SheetContent side="left" className="w-[400px] sm:w-[480px]" dir="rtl">
            <SheetHeader><SheetTitle>تفاصيل الزائر</SheetTitle></SheetHeader>
            {selectedVisitor && (
              <div className="space-y-4 mt-4">
                <div className="flex justify-between items-center">
                  <Badge variant={selectedVisitor.status === "داخل المبنى" ? "default" : "secondary"}>
                    {selectedVisitor.status}
                  </Badge>
                  <span className="font-mono text-xs text-primary">{selectedVisitor.visitor_number}</span>
                </div>
                <h3 className="font-bold text-lg">{selectedVisitor.name}</h3>
                <div className="space-y-2 text-sm">
                  <p className="flex justify-between"><span className="text-muted-foreground">الجهة</span><span>{selectedVisitor.organization || "—"}</span></p>
                  <p className="flex justify-between"><span className="text-muted-foreground">الغرض</span><span>{selectedVisitor.purpose}</span></p>
                  <p className="flex justify-between"><span className="text-muted-foreground">المضيف</span><span>{selectedVisitor.host_name}</span></p>
                  <p className="flex justify-between"><span className="text-muted-foreground">المرفق</span><span>{selectedVisitor.facility}</span></p>
                  <p className="flex justify-between"><span className="text-muted-foreground">تاريخ الزيارة</span><span>{selectedVisitor.visit_date}</span></p>
                  <p className="flex justify-between"><span className="text-muted-foreground">وقت الوصول</span><span className="font-mono">{selectedVisitor.arrival_time?.slice(0,5) || "—"}</span></p>
                  <p className="flex justify-between"><span className="text-muted-foreground">وقت المغادرة</span><span className="font-mono">{selectedVisitor.departure_time?.slice(0,5) || "—"}</span></p>
                  {selectedVisitor.badge_number && (
                    <p className="flex justify-between"><span className="text-muted-foreground">رقم البطاقة</span><span className="font-mono">{selectedVisitor.badge_number}</span></p>
                  )}
                  {selectedVisitor.id_number && (
                    <p className="flex justify-between"><span className="text-muted-foreground">رقم الهوية</span><span>{selectedVisitor.id_number}</span></p>
                  )}
                  {selectedVisitor.vehicle_plate && (
                    <p className="flex justify-between"><span className="text-muted-foreground">لوحة السيارة</span><span>{selectedVisitor.vehicle_plate}</span></p>
                  )}
                </div>
              </div>
            )}
          </SheetContent>
        </Sheet>

        {/* ====== لوحة الذكاء الاصطناعي ====== */}
        <Sheet open={showAIPanel} onOpenChange={setShowAIPanel}>
          <SheetContent side="left" className="w-[420px] sm:w-[520px]" dir="rtl">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                اقتراحات الذكاء الاصطناعي
              </SheetTitle>
            </SheetHeader>
            <div className="mt-4">
              {aiLoading ? (
                <div className="flex flex-col items-center justify-center py-16 gap-3">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  <p className="text-sm text-muted-foreground">جاري التحليل...</p>
                </div>
              ) : (
                <div className="prose prose-sm dark:prose-invert max-w-none bg-muted/20 rounded-lg p-4">
                  <ReactMarkdown>{aiResult}</ReactMarkdown>
                </div>
              )}
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </Layout>
  )
}
