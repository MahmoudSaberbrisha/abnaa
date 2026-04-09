import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { toast } from "@/components/ui/sonner"
import {
  Plus, Trash2, FileText, Users, ClipboardList, CheckCircle2, Save,
  Brain, Sparkles, GripVertical, Calendar, AlertCircle, ChevronLeft, ChevronRight
} from "lucide-react"
import { MeetingAIPanel } from "./MeetingAIPanel"
import type { Meeting, MeetingDecision, MeetingAttendee } from "@/hooks/useMeetingsData"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  meeting: Meeting | null
  onSave: (meeting: any) => void
}

const defaultUnits = [
  "وحدة كفاءة الإنفاق وترشيد الاستهلاك وإدارة المبنى",
  "إدارة المرافق والتشغيل",
  "إدارة الشؤون المالية والخدمات المساندة",
  "إدارة الموارد البشرية",
  "إدارة تقنية المعلومات",
  "إدارة الأصول والإمداد",
  "الإدارة التعليمية",
  "الإدارة العامة",
]

const defaultMeetingTypes = ["اجتماع دوري", "اجتماع طارئ", "اجتماع تنسيقي", "اجتماع تقييمي", "اجتماع تأسيسي", "ورشة عمل"]

const defaultLocations = [
  "قاعة الاجتماعات الرئيسية",
  "قاعة الاجتماعات (أ)",
  "قاعة الاجتماعات (ب)",
  "قاعة التدريب",
  "مكتب المدير العام",
  "قاعة المؤتمرات",
  "اجتماع افتراضي (عن بُعد)",
]

export function MeetingFormDialog({ open, onOpenChange, meeting, onSave }: Props) {
  const [activeTab, setActiveTab] = useState("basic")
  const [showAI, setShowAI] = useState(false)
  const [form, setForm] = useState<any>({})
  const [locations, setLocations] = useState<string[]>(defaultLocations)
  const [meetingTypes, setMeetingTypes] = useState<string[]>(defaultMeetingTypes)
  const [newLocation, setNewLocation] = useState("")
  const [showNewLocation, setShowNewLocation] = useState(false)
  const [newMeetingType, setNewMeetingType] = useState("")
  const [showNewMeetingType, setShowNewMeetingType] = useState(false)
  const [activeAIField, setActiveAIField] = useState<string | null>(null)
  const [responsibles, setResponsibles] = useState<string[]>([
    "مدير الإدارة", "رئيس القسم", "مدير المشروع", "المشرف العام", "منسق الفريق"
  ])
  const [newResponsible, setNewResponsible] = useState("")
  const [showNewResponsible, setShowNewResponsible] = useState<string | null>(null)

  useEffect(() => {
    if (meeting) {
      setForm({
        code: meeting.code,
        unit: meeting.unit,
        meeting_type: meeting.meeting_type,
        subject: meeting.subject,
        location: meeting.location || "",
        date: meeting.date,
        time_from: meeting.time_from || "10:00",
        time_to: meeting.time_to || "11:00",
        agenda: meeting.agenda || "",
        opening_notes: meeting.opening_notes || "",
        closing_notes: meeting.closing_notes || "",
        agenda_items: (meeting as any).agenda_items || [],
        decisions: meeting.decisions || [],
        attendees: meeting.attendees || [],
        notes: meeting.notes || "",
        status: meeting.status,
      })
    } else {
      const now = new Date()
      setForm({
        code: `ABNA-MOM-${now.getFullYear()}-${String(Math.floor(Math.random() * 999) + 1).padStart(3, "0")}`,
        unit: "",
        meeting_type: "اجتماع دوري",
        subject: "",
        location: "",
        date: now.toISOString().split("T")[0],
        time_from: "10:00",
        time_to: "11:00",
        agenda: "",
        opening_notes: "افتتح الاجتماع بالحمد والثناء على الله تعالى والصلاة والسلام على نبينا محمد وعلى آله وصحبه أجمعين، ثم تمت مناقشة الموضوعات المدرجة على جدول الأعمال، وخلص الاجتماع إلى النتائج والتوصيات التالية",
        agenda_items: [],
        decisions: [],
        closingNotes: "وفي ختام الاجتماع تم الاتفاق على متابعة تنفيذ التوصيات وفق المواعيد المحددة، مع رفع تقارير متابعة دورية",
        closing_notes: "وفي ختام الاجتماع تم الاتفاق على متابعة تنفيذ التوصيات وفق المواعيد المحددة، مع رفع تقارير متابعة دورية",
        attendees: [],
        notes: "",
        status: "مسودة",
      })
    }
    setActiveTab("basic")
    setShowAI(false)
  }, [meeting, open])

  const update = (key: string, value: any) => setForm((prev: any) => ({ ...prev, [key]: value }))

  const addAgendaItem = () => {
    update("agenda_items", [...(form.agenda_items || []), {
      id: crypto.randomUUID(), title: "", discussion: "", recommendation: "", duration: ""
    }])
  }

  const updateAgendaItem = (id: string, key: string, value: string) => {
    update("agenda_items", (form.agenda_items || []).map((item: any) => item.id === id ? { ...item, [key]: value } : item))
  }

  const removeAgendaItem = (id: string) => {
    update("agenda_items", (form.agenda_items || []).filter((item: any) => item.id !== id))
  }

  const addDecision = () => {
    update("decisions", [...(form.decisions || []), {
      id: crypto.randomUUID(), subject: "", decisions: "", implementationDate: "", responsible: "", status: "بانتظار"
    }])
  }

  const updateDecision = (id: string, key: string, value: string) => {
    update("decisions", (form.decisions || []).map((d: any) => d.id === id ? { ...d, [key]: value } : d))
  }

  const removeDecision = (id: string) => {
    update("decisions", (form.decisions || []).filter((d: any) => d.id !== id))
  }

  const addAttendee = () => {
    update("attendees", [...(form.attendees || []), { name: "", role: "", department: "", phone: "" }])
  }

  const updateAttendee = (index: number, key: string, value: string) => {
    const attendees = [...(form.attendees || [])]
    attendees[index] = { ...attendees[index], [key]: value }
    update("attendees", attendees)
  }

  const removeAttendee = (index: number) => {
    update("attendees", (form.attendees || []).filter((_: any, i: number) => i !== index))
  }

  const handleSave = (status?: string) => {
    if (!form.subject?.trim()) {
      toast.error("يرجى إدخال موضوع الاجتماع")
      setActiveTab("basic")
      return
    }
    if (!form.unit) {
      toast.error("يرجى اختيار الوحدة / الإدارة")
      setActiveTab("basic")
      return
    }
    onSave({ ...form, status: status || form.status })
  }

  const tabErrors = {
    basic: !form.subject?.trim() || !form.unit,
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[92vh] overflow-y-auto p-0" dir="rtl">
        <DialogHeader className="px-6 pt-6 pb-3 border-b border-border/60">
          <DialogTitle className="flex items-center gap-2 text-base font-bold">
            <FileText className="h-5 w-5 text-primary" />
            {meeting ? "تعديل محضر اجتماع" : "عقد اجتماع جديد"}
          </DialogTitle>
          <div className="flex items-center gap-3">
            <p className="text-xs text-muted-foreground">كود المحضر: <span className="font-mono font-bold text-foreground">{form.code}</span></p>
            <Button variant="ghost" size="sm" onClick={() => setShowAI(!showAI)} className="gap-1.5 text-xs font-bold h-7 rounded-md">
              <Brain className="h-3.5 w-3.5 text-primary" />
              {showAI ? "إخفاء AI" : "مساعد AI"}
            </Button>
          </div>
        </DialogHeader>

        <div className="flex gap-0">
          {/* Main Form */}
          <div className={cn("flex-1 transition-all", showAI ? "max-w-[60%]" : "max-w-full")}>
            <Tabs value={activeTab} onValueChange={setActiveTab} className="px-6 py-4" dir="rtl">
              <div className="relative mb-6">
                {/* Step Progress Bar */}
                <div className="absolute top-5 start-[12%] end-[12%] h-0.5 bg-border/60 z-0" />
                <div
                  className="absolute top-5 start-[12%] h-0.5 bg-primary z-[1] transition-all duration-500 ease-out"
                  style={{
                    width: `${(["basic", "agenda", "attendees", "decisions"].indexOf(activeTab) / 3) * 76}%`
                  }}
                />
                <TabsList className="w-full flex justify-between bg-transparent h-auto p-0 relative z-[2]">
                  {[
                    { value: "basic", icon: FileText, label: "البيانات الأساسية", hasError: tabErrors.basic },
                    { value: "agenda", icon: ClipboardList, label: "جدول الأعمال" },
                    { value: "attendees", icon: Users, label: "الحاضرون", count: (form.attendees || []).length },
                    { value: "decisions", icon: CheckCircle2, label: "القرارات والتوصيات", count: (form.decisions || []).length },
                  ].map((tab, idx) => {
                    const tabOrder = ["basic", "agenda", "attendees", "decisions"]
                    const currentIdx = tabOrder.indexOf(activeTab)
                    const isActive = activeTab === tab.value
                    const isCompleted = idx < currentIdx
                    const Icon = tab.icon
                    return (
                      <TabsTrigger
                        key={tab.value}
                        value={tab.value}
                        className={cn(
                          "flex flex-col items-center gap-1.5 bg-transparent border-0 shadow-none px-2 py-0 data-[state=active]:bg-transparent data-[state=active]:shadow-none relative group",
                        )}
                      >
                        <div className={cn(
                          "w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 border-2",
                          isActive && "bg-primary border-primary text-primary-foreground scale-110 shadow-md shadow-primary/25",
                          isCompleted && "bg-primary/15 border-primary text-primary",
                          !isActive && !isCompleted && "bg-background border-border text-muted-foreground hover:border-primary/50 hover:text-foreground",
                        )}>
                          {isCompleted ? (
                            <CheckCircle2 className="h-4.5 w-4.5" />
                          ) : (
                            <Icon className="h-4 w-4" />
                          )}
                          {tab.hasError && (
                            <span className="absolute -top-0.5 -end-0.5 w-2.5 h-2.5 bg-destructive rounded-full border-2 border-background" />
                          )}
                        </div>
                        <span className={cn(
                          "text-[10px] font-bold transition-colors whitespace-nowrap",
                          isActive && "text-primary",
                          isCompleted && "text-primary/80",
                          !isActive && !isCompleted && "text-muted-foreground",
                        )}>
                          {tab.label}
                        </span>
                        {tab.count && tab.count > 0 ? (
                          <Badge variant="secondary" className="absolute -top-1 start-1/2 text-[8px] h-3.5 px-1 min-w-[18px] justify-center">
                            {tab.count}
                          </Badge>
                        ) : null}
                      </TabsTrigger>
                    )
                  })}
                </TabsList>
              </div>

              {/* Basic Info */}
              <TabsContent value="basic" className="space-y-4 mt-0">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <Label className="text-xs font-bold text-foreground mb-1.5 block">الوحدة / الإدارة *</Label>
                    <Select value={form.unit || ""} onValueChange={v => update("unit", v)}>
                      <SelectTrigger className="rounded-lg"><SelectValue placeholder="اختر الوحدة" /></SelectTrigger>
                      <SelectContent>
                        {defaultUnits.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs font-bold text-foreground mb-1.5 block">نوع الاجتماع</Label>
                    <div className="flex gap-2">
                      <Select value={form.meeting_type || ""} onValueChange={v => update("meeting_type", v)}>
                        <SelectTrigger className="rounded-lg flex-1"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {meetingTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <Button type="button" variant="outline" size="icon" className="rounded-lg shrink-0 h-9 w-9" onClick={() => setShowNewMeetingType(true)}>
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                    {showNewMeetingType && (
                      <div className="flex gap-2 mt-2">
                        <Input value={newMeetingType} onChange={e => setNewMeetingType(e.target.value)} placeholder="أدخل نوع اجتماع جديد" className="rounded-lg text-xs" />
                        <Button type="button" size="sm" className="rounded-lg text-xs" onClick={() => {
                          if (newMeetingType.trim() && !meetingTypes.includes(newMeetingType.trim())) {
                            setMeetingTypes(prev => [...prev, newMeetingType.trim()])
                            update("meeting_type", newMeetingType.trim())
                          }
                          setNewMeetingType("")
                          setShowNewMeetingType(false)
                        }}>إضافة</Button>
                        <Button type="button" variant="ghost" size="sm" className="rounded-lg text-xs" onClick={() => { setShowNewMeetingType(false); setNewMeetingType("") }}>إلغاء</Button>
                      </div>
                    )}
                  </div>
                  <div>
                    <Label className="text-xs font-bold text-foreground mb-1.5 block">مكان الاجتماع</Label>
                    <div className="flex gap-2">
                      <Select value={form.location || ""} onValueChange={v => update("location", v)}>
                        <SelectTrigger className="rounded-lg flex-1"><SelectValue placeholder="اختر مكان الاجتماع" /></SelectTrigger>
                        <SelectContent>
                          {locations.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <Button type="button" variant="outline" size="icon" className="rounded-lg shrink-0 h-9 w-9" onClick={() => setShowNewLocation(true)}>
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                    {showNewLocation && (
                      <div className="flex gap-2 mt-2">
                        <Input value={newLocation} onChange={e => setNewLocation(e.target.value)} placeholder="أدخل مكان جديد" className="rounded-lg text-xs" />
                        <Button type="button" size="sm" className="rounded-lg text-xs" onClick={() => {
                          if (newLocation.trim() && !locations.includes(newLocation.trim())) {
                            setLocations(prev => [...prev, newLocation.trim()])
                            update("location", newLocation.trim())
                          }
                          setNewLocation("")
                          setShowNewLocation(false)
                        }}>إضافة</Button>
                        <Button type="button" variant="ghost" size="sm" className="rounded-lg text-xs" onClick={() => { setShowNewLocation(false); setNewLocation("") }}>إلغاء</Button>
                      </div>
                    )}
                  </div>
                  <div className="md:col-span-2">
                    <Label className="text-xs font-bold text-foreground mb-1.5 block">موضوع الاجتماع *</Label>
                    <Input value={form.subject || ""} onChange={e => update("subject", e.target.value)} className="rounded-lg" placeholder="أدخل موضوع الاجتماع" />
                  </div>
                  <div>
                    <Label className="text-xs font-bold text-foreground mb-1.5 block">التاريخ</Label>
                    <Input type="date" value={form.date || ""} onChange={e => update("date", e.target.value)} className="rounded-lg" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs font-bold text-foreground mb-1.5 block">من الساعة</Label>
                      <Input type="time" value={form.time_from || ""} onChange={e => update("time_from", e.target.value)} className="rounded-lg" />
                    </div>
                    <div>
                      <Label className="text-xs font-bold text-foreground mb-1.5 block">إلى الساعة</Label>
                      <Input type="time" value={form.time_to || ""} onChange={e => update("time_to", e.target.value)} className="rounded-lg" />
                    </div>
                  </div>
                  <div className="md:col-span-2">
                    <Label className="text-xs font-bold text-foreground mb-1.5 block">ملاحظات عامة</Label>
                    <Textarea value={form.notes || ""} onChange={e => update("notes", e.target.value)} rows={2} className="rounded-lg" placeholder="ملاحظات إضافية..." />
                  </div>
                </div>
              </TabsContent>

              {/* Agenda */}
              <TabsContent value="agenda" className="space-y-4 mt-0">
                <div>
                  <Label className="text-xs font-bold text-foreground mb-1.5 block">افتتاحية الاجتماع</Label>
                  <div className="relative">
                    <Textarea value={form.opening_notes || ""} onChange={e => update("opening_notes", e.target.value)} rows={3} className="rounded-lg" />
                    <Button type="button" variant="ghost" size="sm" className="absolute top-1 left-1 h-6 px-2 text-[10px] gap-1 text-primary" onClick={() => {
                      if (showAI) setActiveAIField("opening_notes")
                      else { setShowAI(true); setTimeout(() => setActiveAIField("opening_notes"), 100) }
                    }}>
                      <Sparkles className="h-3 w-3" /> AI
                    </Button>
                  </div>
                </div>

                {/* Agenda Items */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Label className="text-xs font-bold text-foreground">بنود جدول الأعمال</Label>
                    <Badge variant="secondary" className="text-[10px]">{(form.agenda_items || []).length} بند</Badge>
                  </div>
                  <div className="space-y-3">
                    {(form.agenda_items || []).map((item: any, index: number) => (
                      <Card key={item.id} className="rounded-xl border-border/60">
                        <CardContent className="p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-md">البند #{index + 1}</span>
                            <div className="flex items-center gap-1">
                              <Button type="button" variant="ghost" size="sm" className="h-6 px-2 text-[10px] gap-1 text-primary" onClick={() => {
                                if (showAI) setActiveAIField(`agenda_item_${item.id}`)
                                else { setShowAI(true); setTimeout(() => setActiveAIField(`agenda_item_${item.id}`), 100) }
                              }}>
                                <Sparkles className="h-3 w-3" /> اقتراح AI
                              </Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => removeAgendaItem(item.id)}>
                                <Trash2 className="h-3.5 w-3.5 text-destructive" />
                              </Button>
                            </div>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                            <div className="md:col-span-3">
                              <Label className="text-[10px] font-bold text-muted-foreground mb-1 block">عنوان البند</Label>
                              <Input value={item.title} onChange={e => updateAgendaItem(item.id, "title", e.target.value)} className="rounded-lg text-xs" placeholder="عنوان البند..." />
                            </div>
                            <div>
                              <Label className="text-[10px] font-bold text-muted-foreground mb-1 block">المدة (دقيقة)</Label>
                              <Input value={item.duration} onChange={e => updateAgendaItem(item.id, "duration", e.target.value)} className="rounded-lg text-xs" placeholder="15" />
                            </div>
                          </div>
                          <div>
                            <Label className="text-[10px] font-bold text-muted-foreground mb-1 block">المناقشة</Label>
                            <Textarea value={item.discussion} onChange={e => updateAgendaItem(item.id, "discussion", e.target.value)} rows={2} className="rounded-lg text-xs" placeholder="تفاصيل المناقشة..." />
                          </div>
                          <div>
                            <Label className="text-[10px] font-bold text-muted-foreground mb-1 block">التوصية</Label>
                            <Input value={item.recommendation} onChange={e => updateAgendaItem(item.id, "recommendation", e.target.value)} className="rounded-lg text-xs" placeholder="التوصية الناتجة عن هذا البند..." />
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                  <Button variant="outline" onClick={addAgendaItem} className="gap-2 rounded-lg w-full border-dashed font-bold mt-3">
                    <Plus className="h-4 w-4" /> إضافة بند
                  </Button>
                </div>

                <div>
                  <Label className="text-xs font-bold text-foreground mb-1.5 block">ختام الاجتماع</Label>
                  <div className="relative">
                    <Textarea value={form.closing_notes || ""} onChange={e => update("closing_notes", e.target.value)} rows={3} className="rounded-lg" />
                    <Button type="button" variant="ghost" size="sm" className="absolute top-1 left-1 h-6 px-2 text-[10px] gap-1 text-primary" onClick={() => {
                      if (showAI) setActiveAIField("closing_notes")
                      else { setShowAI(true); setTimeout(() => setActiveAIField("closing_notes"), 100) }
                    }}>
                      <Sparkles className="h-3 w-3" /> AI
                    </Button>
                  </div>
                </div>
              </TabsContent>

              {/* Attendees */}
              <TabsContent value="attendees" className="space-y-4 mt-0">
                <div className="space-y-2">
                  {(form.attendees || []).map((attendee: any, index: number) => (
                    <div key={index} className="grid grid-cols-[auto_1fr_1fr_auto_auto] items-center gap-3 p-3 rounded-lg border border-border/60 bg-card">
                      <span className="text-xs font-bold text-muted-foreground w-6 text-center">{index + 1}</span>
                      <Input placeholder="الاسم" value={attendee.name} onChange={e => updateAttendee(index, "name", e.target.value)} className="rounded-lg text-xs" />
                      <Input placeholder="الوظيفة" value={attendee.role} onChange={e => updateAttendee(index, "role", e.target.value)} className="rounded-lg text-xs" />
                      <Input placeholder="05xxxxxxxx" value={attendee.phone || ""} onChange={e => updateAttendee(index, "phone", e.target.value)} className="rounded-lg w-[120px] text-xs" dir="ltr" />
                      <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0" onClick={() => removeAttendee(index)}>
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
                <Button variant="outline" onClick={addAttendee} className="gap-2 rounded-lg w-full border-dashed font-bold">
                  <Plus className="h-4 w-4" /> إضافة حاضر
                </Button>
              </TabsContent>

              {/* Decisions */}
              <TabsContent value="decisions" className="space-y-4 mt-0">
                <div className="space-y-3">
                  {(form.decisions || []).map((decision: any, index: number) => (
                    <Card key={decision.id} className="rounded-xl border-border/60">
                      <CardContent className="p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-md">قرار #{index + 1}</span>
                            <Select value={decision.status || "بانتظار"} onValueChange={v => updateDecision(decision.id, "status", v)}>
                              <SelectTrigger className="h-7 w-[100px] text-[10px] rounded-md"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="بانتظار">بانتظار</SelectItem>
                                <SelectItem value="قيد التنفيذ">قيد التنفيذ</SelectItem>
                                <SelectItem value="منفذ">منفذ</SelectItem>
                                <SelectItem value="متأخر">متأخر</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => removeDecision(decision.id)}>
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </Button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <div>
                            <Label className="text-[10px] font-bold text-muted-foreground mb-1 block">الموضوع</Label>
                            <Input value={decision.subject} onChange={e => updateDecision(decision.id, "subject", e.target.value)} className="rounded-lg text-xs" />
                          </div>
                          <div>
                            <Label className="text-[10px] font-bold text-muted-foreground mb-1 block">مسؤول التنفيذ</Label>
                            <div className="flex gap-1">
                              <Select value={decision.responsible || ""} onValueChange={v => updateDecision(decision.id, "responsible", v)}>
                                <SelectTrigger className="rounded-lg text-xs flex-1"><SelectValue placeholder="اختر المسؤول" /></SelectTrigger>
                                <SelectContent>
                                  {responsibles.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                                </SelectContent>
                              </Select>
                              <Button type="button" variant="outline" size="icon" className="rounded-lg shrink-0 h-9 w-9" onClick={() => setShowNewResponsible(decision.id)}>
                                <Plus className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                            {showNewResponsible === decision.id && (
                              <div className="flex gap-1.5 mt-1.5">
                                <Input value={newResponsible} onChange={e => setNewResponsible(e.target.value)} placeholder="اسم المسؤول الجديد" className="rounded-lg text-xs" />
                                <Button type="button" size="sm" className="rounded-lg text-[10px] h-8" onClick={() => {
                                  if (newResponsible.trim() && !responsibles.includes(newResponsible.trim())) {
                                    setResponsibles(prev => [...prev, newResponsible.trim()])
                                    updateDecision(decision.id, "responsible", newResponsible.trim())
                                  }
                                  setNewResponsible("")
                                  setShowNewResponsible(null)
                                }}>إضافة</Button>
                                <Button type="button" variant="ghost" size="sm" className="rounded-lg text-[10px] h-8" onClick={() => { setShowNewResponsible(null); setNewResponsible("") }}>إلغاء</Button>
                              </div>
                            )}
                          </div>
                          <div>
                            <Label className="text-[10px] font-bold text-muted-foreground mb-1 block">موعد التنفيذ</Label>
                            <Input type="date" value={decision.implementationDate} onChange={e => updateDecision(decision.id, "implementationDate", e.target.value)} className="rounded-lg text-xs" />
                          </div>
                        </div>
                        <div>
                          <Label className="text-[10px] font-bold text-muted-foreground mb-1 block">القرارات / التوصيات</Label>
                          <Textarea value={decision.decisions} onChange={e => updateDecision(decision.id, "decisions", e.target.value)} rows={2} className="rounded-lg text-xs" />
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
                <Button variant="outline" onClick={addDecision} className="gap-2 rounded-lg w-full border-dashed font-bold">
                  <Plus className="h-4 w-4" /> إضافة قرار / توصية
                </Button>
              </TabsContent>

              {/* Tab Navigation Buttons */}
              <div className="flex items-center justify-between mt-6 pt-4 border-t border-border/40">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 rounded-lg font-bold text-xs"
                  disabled={activeTab === "basic"}
                  onClick={() => {
                    const tabs = ["basic", "agenda", "attendees", "decisions"]
                    const idx = tabs.indexOf(activeTab)
                    if (idx > 0) setActiveTab(tabs[idx - 1])
                  }}
                >
                  <ChevronRight className="h-4 w-4" />
                  السابق
                </Button>
                <span className="text-[10px] text-muted-foreground font-bold">
                  {["basic", "agenda", "attendees", "decisions"].indexOf(activeTab) + 1} / 4
                </span>
                <Button
                  variant={activeTab === "decisions" ? "default" : "outline"}
                  size="sm"
                  className="gap-1.5 rounded-lg font-bold text-xs"
                  disabled={activeTab === "decisions"}
                  onClick={() => {
                    const tabs = ["basic", "agenda", "attendees", "decisions"]
                    const idx = tabs.indexOf(activeTab)
                    if (idx < tabs.length - 1) setActiveTab(tabs[idx + 1])
                  }}
                >
                  التالي
                  <ChevronLeft className="h-4 w-4" />
                </Button>
              </div>
            </Tabs>
          </div>

          {/* AI Side Panel */}
          {showAI && (
            <div className="w-[40%] border-r border-border/60 p-4 overflow-y-auto max-h-[70vh]">
              <MeetingAIPanel
                open={true}
                onClose={() => { setShowAI(false); setActiveAIField(null) }}
                context={{
                  unit: form.unit,
                  meetingType: form.meeting_type,
                  subject: form.subject,
                  agenda: form.agenda,
                  agendaItems: form.agenda_items,
                  decisions: form.decisions,
                  activeField: activeAIField,
                }}
                onApplyAgenda={(text) => update("agenda", text)}
                onApplyToField={(field, value) => {
                  if (field === "opening_notes" || field === "closing_notes") {
                    update(field, value)
                  } else if (field.startsWith("agenda_item_")) {
                    const itemId = field.replace("agenda_item_", "")
                    const items = [...(form.agenda_items || [])]
                    const idx = items.findIndex((i: any) => i.id === itemId)
                    if (idx >= 0) {
                      try {
                        const parsed = JSON.parse(value)
                        items[idx] = { ...items[idx], ...parsed }
                      } catch {
                        items[idx] = { ...items[idx], discussion: value }
                      }
                      update("agenda_items", items)
                    }
                  }
                  setActiveAIField(null)
                }}
              />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-border/60 bg-muted/30">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="rounded-lg font-bold">إلغاء</Button>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => handleSave("مسودة")} className="gap-2 rounded-lg font-bold">
              <Save className="h-4 w-4" /> حفظ كمسودة
            </Button>
            <Button onClick={() => handleSave("منعقد")} className="gap-2 rounded-lg font-bold bg-info hover:bg-info/90 text-white">
              <CheckCircle2 className="h-4 w-4" /> تأكيد الانعقاد
            </Button>
            <Button onClick={() => handleSave("معتمد")} className="gap-2 rounded-lg font-bold">
              <CheckCircle2 className="h-4 w-4" /> اعتماد المحضر
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
