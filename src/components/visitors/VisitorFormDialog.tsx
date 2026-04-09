import { useState, useEffect, useMemo, useCallback } from "react"
import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import {
  UserPlus, Loader2, Users, Plus, Trash2, Upload, Sparkles,
  CheckCircle2, User, CalendarDays, MapPin
} from "lucide-react"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"
import ReactMarkdown from "react-markdown"

const visitorTypes = ["متبرع", "شريك", "متطوع", "زائر تعريفي", "إعلام", "وفد رسمي", "مستفيد محتمل"]
const purposeOptions = ["تعارف", "شراكة", "زيارة ميدانية", "إعلام", "تبرع", "تطوع", "دعم برامج", "أخرى"]
const sections = ["مكاتب الإدارة", "مرافق الأيتام", "الأنشطة التعليمية", "الأنشطة الرياضية", "المشاريع التنموية", "قاعة الاجتماعات", "المعرض التعريفي للجمعية"]

interface Companion { name: string; phone: string; organization: string }

interface Props {
  open: boolean
  onClose: () => void
  onCreate: (data: any) => void
  loading: boolean
  editData?: any
}

const initialForm = {
  name: "", phone: "", email: "", organization: "", job_title: "",
  visitor_type: "زائر تعريفي", purpose: "", host_name: "", host_department: "",
  host_phone: "", facility: "المبنى الرئيسي",
  visit_date: new Date().toISOString().split("T")[0],
  visit_time: "09:00",
  tour_duration: "",
  reception_employee: "",
  reminder_enabled: false,
  reminder_time: "30",
  companion_count: 0, needs_tour: false, vehicle_plate: "", notes: "",
  selectedSections: [] as string[],
  id_type: "", id_number: "",
}

export function VisitorFormDialog({ open, onClose, onCreate, loading, editData }: Props) {
  const [form, setForm] = useState({ ...initialForm })
  const [companions, setCompanions] = useState<Companion[]>([])
  const [businessCard, setBusinessCard] = useState<File | null>(null)
  const [dialogTab, setDialogTab] = useState("basic")
  const [aiSuggestion, setAiSuggestion] = useState("")
  const [aiLoading, setAiLoading] = useState(false)

  useEffect(() => {
    if (open) {
      setDialogTab("basic")
      setAiSuggestion("")
      if (editData) {
        setForm({
          name: editData.name || "",
          phone: editData.phone || "",
          email: editData.email || "",
          organization: editData.organization || "",
          job_title: editData.job_title || "",
          visitor_type: editData.visitor_type || "زائر تعريفي",
          purpose: editData.purpose || "",
          host_name: editData.host_name || "",
          host_department: editData.host_department || "",
          host_phone: editData.host_phone || "",
          facility: editData.facility || "المبنى الرئيسي",
          visit_date: editData.visit_date || new Date().toISOString().split("T")[0],
          visit_time: editData.visit_time || "09:00",
          tour_duration: editData.tour_duration || "",
          reception_employee: editData.reception_employee || "",
          reminder_enabled: editData.reminder_enabled || false,
          reminder_time: editData.reminder_time || "30",
          companion_count: editData.companion_count || 0,
          needs_tour: editData.needs_tour || false,
          vehicle_plate: editData.vehicle_plate || "",
          notes: editData.notes || "",
          selectedSections: editData.selectedSections || [],
          id_type: editData.id_type || "",
          id_number: editData.id_number || "",
        })
        setCompanions(editData.companions ? JSON.parse(typeof editData.companions === "string" ? editData.companions : JSON.stringify(editData.companions)) : [])
      } else {
        setForm({ ...initialForm })
        setCompanions([])
      }
    }
  }, [open, editData])

  const toggleSection = (s: string) => {
    setForm(prev => ({
      ...prev,
      selectedSections: prev.selectedSections.includes(s)
        ? prev.selectedSections.filter(x => x !== s)
        : [...prev.selectedSections, s]
    }))
  }

  const addCompanion = () => {
    setCompanions(prev => [...prev, { name: "", phone: "", organization: "" }])
    setForm(prev => ({ ...prev, companion_count: prev.companion_count + 1 }))
  }

  const removeCompanion = (index: number) => {
    setCompanions(prev => prev.filter((_, i) => i !== index))
    setForm(prev => ({ ...prev, companion_count: Math.max(0, prev.companion_count - 1) }))
  }

  const updateCompanion = (index: number, field: keyof Companion, value: string) => {
    setCompanions(prev => prev.map((c, i) => i === index ? { ...c, [field]: value } : c))
  }

  const resetForm = () => {
    setForm({ ...initialForm })
    setCompanions([])
    setBusinessCard(null)
    setAiSuggestion("")
  }

  const handleSubmit = () => {
    if (!form.name || !form.purpose || !form.host_name) return
    onCreate({
      name: form.name,
      phone: form.phone || undefined,
      email: form.email || undefined,
      organization: form.organization || undefined,
      job_title: form.job_title || undefined,
      visitor_type: form.visitor_type,
      purpose: form.purpose,
      host_name: form.host_name,
      host_department: form.host_department || undefined,
      host_phone: form.host_phone || undefined,
      facility: form.facility,
      visit_date: form.visit_date,
      visit_time: form.visit_time,
      tour_duration: form.tour_duration || undefined,
      reception_employee: form.reception_employee || undefined,
      reminder_enabled: form.reminder_enabled,
      reminder_time: form.reminder_enabled ? form.reminder_time : undefined,
      companion_count: form.companion_count,
      companion_details: companions.filter(c => c.name),
      needs_tour: form.needs_tour,
      visit_sections: form.selectedSections,
      vehicle_plate: form.vehicle_plate || undefined,
      notes: form.notes || undefined,
    })
    resetForm()
  }

  const handleAISuggest = useCallback(async () => {
    setAiLoading(true)
    setAiSuggestion("")
    try {
      const { data, error } = await supabase.functions.invoke("visitors-ai", {
        body: {
          type: "reception_plan",
          context: {
            visitorType: form.visitor_type,
            purpose: form.purpose,
            organization: form.organization,
            companionCount: form.companion_count,
            needsTour: form.needs_tour,
            sections: form.selectedSections.join("، "),
          }
        }
      })
      if (error) throw error
      setAiSuggestion(data?.result || "لم يتم الحصول على اقتراحات")
    } catch {
      setAiSuggestion("حدث خطأ أثناء الاتصال بالذكاء الاصطناعي")
    } finally {
      setAiLoading(false)
    }
  }, [form])

  const isBasicValid = form.name && form.purpose && form.host_name

  const isVipDetected = useMemo(() => {
    const vipKeywords = ["أمير", "وزير", "مدير عام", "رئيس مجلس", "رجل أعمال", "سفير", "محافظ"]
    return vipKeywords.some(k => form.job_title?.includes(k) || form.name?.includes(k)) || form.visitor_type === "وفد رسمي"
  }, [form.name, form.job_title, form.visitor_type])

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) { resetForm(); onClose() } }}>
      <DialogContent className="max-w-2xl max-h-[90vh]" dir="rtl">
        <DialogHeader>
          <div className="dialog-header-brand">
            <UserPlus />
            {editData ? "تعديل بيانات الزائر" : "تسجيل زائر جديد"}
          </div>
        </DialogHeader>

        <Tabs value={dialogTab} onValueChange={setDialogTab} dir="rtl" className="tabs-brand w-full">
          <TabsList className="grid grid-cols-3 w-full mb-4">
            <TabsTrigger value="basic" className="gap-1.5 text-xs sm:text-sm">
              <User className="h-4 w-4" />
              بيانات الزائر
            </TabsTrigger>
            <TabsTrigger value="visit" className="gap-1.5 text-xs sm:text-sm">
              <CalendarDays className="h-4 w-4" />
              تفاصيل الزيارة
            </TabsTrigger>
            <TabsTrigger value="tour" className="gap-1.5 text-xs sm:text-sm">
              <MapPin className="h-4 w-4" />
              الجولة والملاحظات
            </TabsTrigger>
          </TabsList>

          <ScrollArea className="h-[60vh]" dir="ltr">
            {/* ===== Tab 1: Visitor Info ===== */}
            <TabsContent value="basic" className="mt-0 space-y-5 pe-2" dir="rtl">
              <div className="space-y-2">
                <h4 className="section-title">
                  <div className="section-number">1</div>
                  بيانات الزائر
                </h4>
                <div className="form-container grid grid-cols-1 sm:grid-cols-2 gap-3" dir="rtl">
                  <div className="sm:col-span-2">
                    <Label>الاسم الكامل <span className="text-destructive">*</span></Label>
                    <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="الاسم الكامل للزائر" className="mt-1" />
                  </div>
                  <div>
                    <Label>رقم الجوال</Label>
                    <Input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="05xxxxxxxx" dir="ltr" className="mt-1" />
                  </div>
                  <div>
                    <Label>البريد الإلكتروني</Label>
                    <Input value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="email@example.com" dir="ltr" className="mt-1" />
                  </div>
                  <div>
                    <Label>جهة العمل</Label>
                    <Input value={form.organization} onChange={e => setForm({ ...form, organization: e.target.value })} placeholder="اسم الجهة" className="mt-1" />
                  </div>
                  <div>
                    <Label>المسمى الوظيفي</Label>
                    <Input value={form.job_title} onChange={e => setForm({ ...form, job_title: e.target.value })} placeholder="المسمى الوظيفي" className="mt-1" />
                  </div>
                  <div>
                    <Label>نوع الزائر <span className="text-destructive">*</span></Label>
                    <Select value={form.visitor_type} onValueChange={v => setForm({ ...form, visitor_type: v })}>
                      <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>{visitorTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>سبب الزيارة <span className="text-destructive">*</span></Label>
                    <Select value={form.purpose} onValueChange={v => setForm({ ...form, purpose: v })}>
                      <SelectTrigger className="mt-1"><SelectValue placeholder="اختر السبب" /></SelectTrigger>
                      <SelectContent>{purposeOptions.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>

                  {isVipDetected && (
                    <div className="sm:col-span-2 flex items-center gap-2 p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-sm dark:bg-amber-900/20 dark:border-amber-800 dark:text-amber-400">
                      <span className="text-lg">⭐</span>
                      تم اكتشاف زائر VIP تلقائياً - سيتم إبلاغ الإدارة
                    </div>
                  )}

                  <div className="sm:col-span-2">
                    <Label>رفع بطاقة عمل</Label>
                    <label className="flex items-center gap-2 cursor-pointer border border-dashed rounded-lg p-2.5 hover:bg-muted/50 transition-colors mt-1">
                      <Upload className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">{businessCard ? businessCard.name : "اختر ملف"}</span>
                      <input type="file" accept="image/*,.pdf" className="hidden" onChange={e => setBusinessCard(e.target.files?.[0] || null)} />
                    </label>
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* ===== Tab 2: Visit Details ===== */}
            <TabsContent value="visit" className="mt-0 space-y-5 pe-2" dir="rtl">
              {/* Visit Schedule */}
              <div className="space-y-2">
                <h4 className="section-title gold">
                  <div className="section-number gold">2</div>
                  موعد وتفاصيل الزيارة
                </h4>
                <div className="form-container gold grid grid-cols-1 sm:grid-cols-3 gap-3" dir="rtl">
                  <div>
                    <Label>تاريخ الزيارة <span className="text-destructive">*</span></Label>
                    <Input type="date" value={form.visit_date} onChange={e => setForm({ ...form, visit_date: e.target.value })} className="mt-1" />
                  </div>
                  <div>
                    <Label>وقت الزيارة <span className="text-destructive">*</span></Label>
                    <Input type="time" value={form.visit_time} onChange={e => setForm({ ...form, visit_time: e.target.value })} dir="ltr" className="mt-1" />
                  </div>
                  <div>
                    <Label>الوقت المستغرق للجولة</Label>
                    <Select value={form.tour_duration} onValueChange={v => setForm({ ...form, tour_duration: v })}>
                      <SelectTrigger className="mt-1"><SelectValue placeholder="اختر المدة" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="15">15 دقيقة</SelectItem>
                        <SelectItem value="30">30 دقيقة</SelectItem>
                        <SelectItem value="45">45 دقيقة</SelectItem>
                        <SelectItem value="60">ساعة</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>موظف الاستقبال</Label>
                    <Input value={form.reception_employee} onChange={e => setForm({ ...form, reception_employee: e.target.value })} placeholder="يُضاف تلقائياً أو يدوياً" className="mt-1" />
                  </div>
                  <div>
                    <Label>لوحة المركبة</Label>
                    <Input value={form.vehicle_plate} onChange={e => setForm({ ...form, vehicle_plate: e.target.value })} placeholder="أ ب ج 1234" className="mt-1" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <Label>إشعار تذكير قبل الموعد</Label>
                    <div className="flex items-center gap-2 mt-1">
                      <Switch checked={form.reminder_enabled} onCheckedChange={v => setForm({ ...form, reminder_enabled: v })} />
                      {form.reminder_enabled && (
                        <Select value={form.reminder_time} onValueChange={v => setForm({ ...form, reminder_time: v })}>
                          <SelectTrigger className="w-28 h-8"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="15">15 دقيقة</SelectItem>
                            <SelectItem value="30">30 دقيقة</SelectItem>
                            <SelectItem value="60">ساعة</SelectItem>
                            <SelectItem value="120">ساعتين</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Host Info */}
              <div className="space-y-2">
                <h4 className="section-title">
                  <div className="section-number">3</div>
                  بيانات المضيف
                </h4>
                <div className="form-container grid grid-cols-1 sm:grid-cols-2 gap-3" dir="rtl">
                  <div>
                    <Label>اسم المضيف <span className="text-destructive">*</span></Label>
                    <Input value={form.host_name} onChange={e => setForm({ ...form, host_name: e.target.value })} placeholder="الموظف المستضيف" className="mt-1" />
                  </div>
                  <div>
                    <Label>قسم المضيف</Label>
                    <Input value={form.host_department} onChange={e => setForm({ ...form, host_department: e.target.value })} placeholder="الإدارة / القسم" className="mt-1" />
                  </div>
                  <div>
                    <Label>هاتف المضيف</Label>
                    <Input value={form.host_phone} onChange={e => setForm({ ...form, host_phone: e.target.value })} placeholder="05xxxxxxxx" dir="ltr" className="mt-1" />
                  </div>
                </div>
              </div>

              {/* Companions */}
              <div className="space-y-2">
                <h4 className="section-title gold">
                  <div className="section-number gold">4</div>
                  المرافقون
                </h4>
                <div className="form-container gold" dir="rtl">
                  <div className="toggle-row gold">
                    <Label className="text-sm font-semibold flex items-center gap-2">
                      <Users className="h-4 w-4" /> المرافقون ({companions.length})
                    </Label>
                    <Button variant="outline" size="sm" onClick={addCompanion} className="gap-1 h-7 text-xs">
                      <Plus className="h-3 w-3" /> إضافة مرافق
                    </Button>
                  </div>
                  {companions.map((c, i) => (
                    <div key={i} className="flex items-start gap-2 p-2 border rounded-lg">
                      <div className="flex-1 grid grid-cols-3 gap-2">
                        <Input value={c.name} onChange={e => updateCompanion(i, "name", e.target.value)} placeholder="الاسم" className="h-8 text-sm" />
                        <Input value={c.phone} onChange={e => updateCompanion(i, "phone", e.target.value)} placeholder="الجوال" dir="ltr" className="h-8 text-sm" />
                        <Input value={c.organization} onChange={e => updateCompanion(i, "organization", e.target.value)} placeholder="الجهة" className="h-8 text-sm" />
                      </div>
                      <Button variant="ghost" size="icon" className="text-destructive h-8 w-8" onClick={() => removeCompanion(i)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                  {companions.length === 0 && (
                    <p className="text-xs text-muted-foreground text-center py-3">لا يوجد مرافقون - اضغط "إضافة مرافق" لإضافتهم</p>
                  )}
                </div>
              </div>
            </TabsContent>

            {/* ===== Tab 3: Tour & Notes ===== */}
            <TabsContent value="tour" className="mt-0 space-y-5 pe-2" dir="rtl">
              {/* Tour */}
              <div className="space-y-2">
                <h4 className="section-title gold">
                  <div className="section-number gold">5</div>
                  الجولة التعريفية
                </h4>
                <div className="form-container gold" dir="rtl">
                  <div className="toggle-row gold">
                    <Label className="text-sm font-semibold">هل ترغب بجدولة جولة تعريفية؟</Label>
                    <Switch checked={form.needs_tour} onCheckedChange={v => setForm({ ...form, needs_tour: v })} />
                  </div>

                  {form.needs_tour && (
                    <div className="space-y-3 pt-1">
                      <Label className="text-xs text-muted-foreground">اختر الأقسام المطلوب زيارتها</Label>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {sections.map(s => (
                          <label key={s} className="checkbox-item">
                            <Checkbox checked={form.selectedSections.includes(s)} onCheckedChange={() => toggleSection(s)} />
                            {s}
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Notes & AI */}
              <div className="space-y-2">
                <h4 className="section-title">
                  <div className="section-number">6</div>
                  ملاحظات واقتراحات
                </h4>
                <div className="form-container" dir="rtl">
                  <div>
                    <div className="grid grid-cols-[1fr_auto] items-center gap-2 mb-1">
                      <Label className="text-xs text-muted-foreground">ملاحظات إضافية</Label>
                      <Button
                        variant="ghost" size="sm"
                        className="text-xs gap-1 text-primary h-7"
                        onClick={handleAISuggest}
                        disabled={aiLoading || !form.visitor_type || !form.purpose}
                      >
                        {aiLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                        اقتراح خطة استقبال بالـ AI
                      </Button>
                    </div>
                    <Textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="أي ملاحظات خاصة بالزيارة..." rows={2} />
                  </div>

                  {aiSuggestion && (
                    <div className="p-3 rounded-lg bg-primary/5 border border-primary/20 space-y-2">
                      <div className="grid grid-cols-[1fr_auto] items-center gap-2">
                        <Label className="text-xs text-primary flex items-center gap-1">
                          <Sparkles className="h-3 w-3" /> اقتراح الذكاء الاصطناعي
                        </Label>
                        <Button variant="ghost" size="sm" className="text-xs h-6"
                          onClick={() => { setForm({ ...form, notes: aiSuggestion }); toast.success("تم تطبيق الاقتراح") }}>
                          تطبيق
                        </Button>
                      </div>
                      <div className="text-xs text-muted-foreground prose prose-sm dark:prose-invert max-w-none max-h-32 overflow-y-auto">
                        <ReactMarkdown>{aiSuggestion}</ReactMarkdown>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Summary */}
              {form.name && (
                <div className="space-y-2">
                  <h4 className="section-title">
                    <div className="section-number check">✓</div>
                    ملخص التسجيل
                  </h4>
                  <div className="summary-card">
                    <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-sm">
                      <div>
                        <span className="text-muted-foreground text-xs">الاسم</span>
                        <p className="font-medium">{form.name}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground text-xs">النوع</span>
                        <p className="font-medium">{form.visitor_type}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground text-xs">الجهة</span>
                        <p className="font-medium">{form.organization || "—"}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground text-xs">السبب</span>
                        <p className="font-medium">{form.purpose || "—"}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground text-xs">المضيف</span>
                        <p className="font-medium">{form.host_name || "—"}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground text-xs">التاريخ</span>
                        <p className="font-medium">{form.visit_date} - {form.visit_time}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground text-xs">المرافقون</span>
                        <p className="font-medium">{companions.length} مرافق</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground text-xs">جولة تعريفية</span>
                        <p className="font-medium">{form.needs_tour ? `نعم (${form.selectedSections.length} قسم)` : "لا"}</p>
                      </div>
                    </div>
                    {isVipDetected && (
                      <Badge className="mt-2 bg-amber-100 text-amber-700">⭐ زائر VIP</Badge>
                    )}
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
              ? <span className="text-success flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> جاهز للتسجيل</span>
              : <span>أكمل الحقول المطلوبة (*)</span>
            }
          </div>
          <div className="flex gap-2">
            <Button variant="destructive" onClick={() => { resetForm(); onClose() }}>إلغاء</Button>
            <Button onClick={handleSubmit} disabled={!isBasicValid || loading} className="btn-brand-submit gap-2">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <UserPlus className="h-4 w-4" /> حفظ وتسجيل
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
