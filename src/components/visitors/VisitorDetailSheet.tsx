import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useState, useCallback } from "react"
import {
  Star, Users, CheckCircle2, LogIn, LogOut, Loader2, Clock, MapPin,
  Sparkles, Printer, Phone, Mail, FileText, Brain, Send, Copy, Calendar
} from "lucide-react"
import { cn } from "@/lib/utils"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"
import ReactMarkdown from "react-markdown"
import type { VisitorFull } from "@/hooks/useVisitorManagement"

const statusColor = (s: string) =>
  s === "داخل المبنى" ? "bg-emerald-100 text-emerald-700" :
  s === "غادر" ? "bg-muted text-muted-foreground" :
  s === "متوقع" ? "bg-amber-100 text-amber-700" :
  s === "مسجل" ? "bg-blue-100 text-blue-700" :
  "bg-muted text-muted-foreground"

const statusSteps = ["مسجل", "داخل المبنى", "غادر"]

interface Props {
  visitor: VisitorFull | null
  onClose: () => void
  onStartVisit: (id: string, escort?: string) => void
  onCloseVisit: (params: {
    id: string; visit_result?: string; interest_level?: string;
    wants_donation?: boolean; wants_partnership?: boolean; wants_volunteer?: boolean;
    closure_notes?: string;
  }) => void
  startLoading?: boolean
  closeLoading?: boolean
}

export function VisitorDetailSheet({ visitor, onClose, onStartVisit, onCloseVisit, startLoading, closeLoading }: Props) {
  const [closureForm, setClosureForm] = useState({
    visit_result: "", interest_level: "متوسط",
    wants_donation: false, wants_partnership: false, wants_volunteer: false,
    closure_notes: "",
  })
  const [showClosure, setShowClosure] = useState(false)
  const [escort, setEscort] = useState("")
  const [activeTab, setActiveTab] = useState("info")
  const [aiResult, setAiResult] = useState("")
  const [aiLoading, setAiLoading] = useState(false)
  const [aiType, setAiType] = useState("")

  const handleAI = useCallback(async (type: string) => {
    if (!visitor) return
    setAiLoading(true)
    setAiResult("")
    setAiType(type)
    setActiveTab("ai")
    try {
      const context: any = {
        name: visitor.name,
        organization: visitor.organization,
        jobTitle: visitor.job_title,
        visitorType: visitor.visitor_type,
        purpose: visitor.purpose,
        isVip: visitor.is_vip,
        hostName: visitor.host_name,
        companionCount: visitor.companion_count,
        needsTour: visitor.needs_tour,
        status: visitor.status,
        visitResult: visitor.visit_result,
        interestLevel: visitor.interest_level,
        wantsDonation: visitor.wants_donation,
        wantsPartnership: visitor.wants_partnership,
        wantsVolunteer: visitor.wants_volunteer,
        notes: visitor.closure_notes || visitor.notes,
        sections: Array.isArray(visitor.visit_sections) ? visitor.visit_sections.join("، ") : "",
      }
      const { data, error } = await supabase.functions.invoke("visitors-ai", {
        body: { type, context }
      })
      if (error) throw error
      setAiResult(data?.result || "لم يتم الحصول على نتائج")
    } catch {
      setAiResult("حدث خطأ أثناء الاتصال بالذكاء الاصطناعي")
    } finally {
      setAiLoading(false)
    }
  }, [visitor])

  const handlePrintBadge = useCallback(() => {
    if (!visitor) return
    const printWindow = window.open("", "_blank", "width=400,height=300")
    if (!printWindow) return
    printWindow.document.write(`
      <html dir="rtl"><head><title>بطاقة زائر</title>
      <style>
        body { font-family: Arial, sans-serif; text-align: center; padding: 20px; }
        .badge { border: 2px solid #333; border-radius: 12px; padding: 20px; max-width: 300px; margin: auto; }
        .title { font-size: 14px; color: #666; margin-bottom: 8px; }
        .name { font-size: 22px; font-weight: bold; margin: 8px 0; }
        .org { font-size: 14px; color: #444; }
        .badge-num { font-size: 28px; font-weight: bold; color: #2e7d32; margin: 12px 0; }
        .date { font-size: 12px; color: #888; }
        .vip { color: #f59e0b; font-weight: bold; }
      </style></head><body>
        <div class="badge">
          <div class="title">جمعية أبناء الخيرية</div>
          <div class="title">بطاقة زائر</div>
          ${visitor.is_vip ? '<div class="vip">⭐ VIP</div>' : ''}
          <div class="name">${visitor.name}</div>
          <div class="org">${visitor.organization || visitor.visitor_type}</div>
          <div class="badge-num">${visitor.badge_number || 'V-0000'}</div>
          <div class="date">${visitor.visit_date} | ${visitor.visit_time || ''}</div>
          <div class="title">المضيف: ${visitor.host_name}</div>
        </div>
        <script>window.print()</script>
      </body></html>
    `)
    printWindow.document.close()
    toast.success("تم فتح نافذة الطباعة")
  }, [visitor])

  const handleCopyInfo = useCallback(() => {
    if (!visitor) return
    const info = `🏷 بيانات الزائر:
الاسم: ${visitor.name}
الجهة: ${visitor.organization || "-"}
النوع: ${visitor.visitor_type}
السبب: ${visitor.purpose}
المضيف: ${visitor.host_name}
التاريخ: ${visitor.visit_date} ${visitor.visit_time || ""}
الحالة: ${visitor.status}
رقم الشارة: ${visitor.badge_number || "-"}
${visitor.is_vip ? "⭐ زائر VIP" : ""}`
    navigator.clipboard.writeText(info)
    toast.success("تم نسخ بيانات الزائر")
  }, [visitor])

  const handleSendWhatsApp = useCallback(() => {
    if (!visitor?.phone) { toast.error("لا يوجد رقم جوال"); return }
    const phone = visitor.phone.replace(/^0/, "966")
    const msg = encodeURIComponent(`مرحباً ${visitor.name}، شكراً لزيارتكم جمعية أبناء الخيرية. نأمل أن تكون الزيارة مفيدة ونتطلع للتعاون المستمر.`)
    window.open(`whatsapp://send?phone=${phone}&text=${msg}`, "_self")
  }, [visitor])

  if (!visitor) return null

  const currentStepIndex = statusSteps.indexOf(visitor.status)

  const fields = [
    { label: "الاسم", value: visitor.name },
    { label: "رقم الزائر", value: visitor.visitor_number },
    { label: "الجهة", value: visitor.organization || "-" },
    { label: "المسمى", value: visitor.job_title || "-" },
    { label: "النوع", value: visitor.visitor_type },
    { label: "الجوال", value: visitor.phone || "-" },
    { label: "البريد", value: visitor.email || "-" },
    { label: "السبب", value: visitor.purpose },
    { label: "المضيف", value: visitor.host_name },
    { label: "تاريخ الزيارة", value: visitor.visit_date },
    { label: "وقت الزيارة", value: visitor.visit_time || "-" },
    { label: "المرافقون", value: String(visitor.companion_count || 0) },
    { label: "وقت الوصول", value: visitor.arrival_time || "-" },
    { label: "وقت المغادرة", value: visitor.departure_time || "-" },
    { label: "رقم الشارة", value: visitor.badge_number || "-" },
    { label: "لوحة المركبة", value: visitor.vehicle_plate || "-" },
  ]

  const resultFields = [
    { label: "النتيجة", value: visitor.visit_result || "-" },
    { label: "مستوى الاهتمام", value: visitor.interest_level || "-" },
    { label: "يرغب بالتبرع", value: visitor.wants_donation ? "نعم ✅" : "لا" },
    { label: "يرغب بالشراكة", value: visitor.wants_partnership ? "نعم ✅" : "لا" },
    { label: "يرغب بالتطوع", value: visitor.wants_volunteer ? "نعم ✅" : "لا" },
  ]

  const aiTypeLabel = aiType === "visitor_analysis" ? "تحليل الزائر" :
    aiType === "reception_plan" ? "خطة الاستقبال" :
    aiType === "follow_up_plan" ? "خطة المتابعة" : "تحليل AI"

  return (
    <Sheet open={!!visitor} onOpenChange={() => { onClose(); setShowClosure(false); setAiResult(""); setActiveTab("info") }}>
      <SheetContent side="right" className="w-full sm:max-w-xl p-0">
        <SheetHeader className="p-4 pb-0">
          <SheetTitle className="flex items-center gap-2">
            {visitor.is_vip && <Star className="h-5 w-5 fill-amber-400 text-amber-400" />}
            تفاصيل الزائر
            <Badge className={cn("text-xs ms-auto", statusColor(visitor.status))}>{visitor.status}</Badge>
          </SheetTitle>
        </SheetHeader>

        {/* Status Progress */}
        <div className="px-4 pt-3 pb-2">
          <div className="flex items-center justify-between gap-1">
            {statusSteps.map((step, i) => (
              <div key={step} className="flex-1 flex items-center gap-1">
                <div className={cn(
                  "w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0",
                  i <= currentStepIndex ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                )}>
                  {i < currentStepIndex ? "✓" : i + 1}
                </div>
                <span className={cn("text-[10px] truncate", i <= currentStepIndex ? "text-primary font-semibold" : "text-muted-foreground")}>
                  {step}
                </span>
                {i < statusSteps.length - 1 && (
                  <div className={cn("flex-1 h-0.5 mx-1", i < currentStepIndex ? "bg-primary" : "bg-muted")} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Quick Actions Bar */}
        <div className="px-4 py-2 flex gap-1.5 flex-wrap border-b">
          <Button variant="outline" size="sm" className="gap-1 text-xs h-7" onClick={handlePrintBadge}>
            <Printer className="h-3 w-3" /> طباعة شارة
          </Button>
          <Button variant="outline" size="sm" className="gap-1 text-xs h-7" onClick={handleCopyInfo}>
            <Copy className="h-3 w-3" /> نسخ البيانات
          </Button>
          {visitor.phone && (
            <Button variant="outline" size="sm" className="gap-1 text-xs h-7" onClick={handleSendWhatsApp}>
              <Send className="h-3 w-3" /> واتساب
            </Button>
          )}
          <Button variant="outline" size="sm" className="gap-1 text-xs h-7 text-primary" onClick={() => handleAI("visitor_analysis")}>
            <Brain className="h-3 w-3" /> تحليل AI
          </Button>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl" className="flex-1">
          <TabsList className="grid grid-cols-3 mx-4 mt-2">
            <TabsTrigger value="info" className="text-xs gap-1"><FileText className="h-3 w-3" /> البيانات</TabsTrigger>
            <TabsTrigger value="actions" className="text-xs gap-1"><CheckCircle2 className="h-3 w-3" /> الإجراءات</TabsTrigger>
            <TabsTrigger value="ai" className="text-xs gap-1"><Sparkles className="h-3 w-3" /> AI</TabsTrigger>
          </TabsList>

          <ScrollArea className="h-[calc(100vh-220px)]">
            {/* Info Tab */}
            <TabsContent value="info" className="mt-0 p-4 space-y-4" dir="rtl">
              <div className="grid grid-cols-2 gap-3">
                {fields.map((f, i) => (
                  <div key={i}>
                    <Label className="text-[11px] text-muted-foreground">{f.label}</Label>
                    <p className="font-medium text-sm">{f.value}</p>
                  </div>
                ))}
              </div>

              {visitor.companion_details && Array.isArray(visitor.companion_details) && visitor.companion_details.length > 0 && (
                <div>
                  <Label className="text-xs text-muted-foreground">بيانات المرافقين</Label>
                  <div className="mt-1 space-y-1.5">
                    {(visitor.companion_details as any[]).map((c: any, i: number) => (
                      <div key={i} className="text-sm p-2 bg-muted rounded-lg flex items-center gap-3">
                        <Users className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>{c.name}</span>
                        {c.phone && <span className="text-muted-foreground font-mono text-xs">{c.phone}</span>}
                        {c.organization && <span className="text-muted-foreground text-xs">({c.organization})</span>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {visitor.visit_result && (
                <>
                  <Separator />
                  <div>
                    <Label className="text-xs font-semibold">نتيجة الزيارة</Label>
                    <div className="grid grid-cols-2 gap-3 mt-2">
                      {resultFields.map((f, i) => (
                        <div key={i}>
                          <Label className="text-[11px] text-muted-foreground">{f.label}</Label>
                          <p className="font-medium text-sm">{f.value}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {visitor.closure_notes && (
                <div>
                  <Label className="text-xs text-muted-foreground">ملاحظات الإغلاق</Label>
                  <p className="text-sm p-3 bg-muted rounded-lg mt-1">{visitor.closure_notes}</p>
                </div>
              )}
            </TabsContent>

            {/* Actions Tab */}
            <TabsContent value="actions" className="mt-0 p-4 space-y-4" dir="rtl">
              {/* Start Visit */}
              {visitor.status === "مسجل" && (
                <div className="space-y-3 p-3 border rounded-lg bg-emerald-50/50 dark:bg-emerald-900/10">
                  <h4 className="text-sm font-semibold flex items-center gap-2 text-emerald-700">
                    <LogIn className="h-4 w-4" /> بدء الزيارة
                  </h4>
                  <div>
                    <Label className="text-xs">المرافق للزيارة (اختياري)</Label>
                    <Input value={escort} onChange={e => setEscort(e.target.value)} placeholder="اسم الموظف المرافق" className="mt-1" />
                  </div>
                  <Button className="w-full gap-2" onClick={() => { onStartVisit(visitor.id, escort || undefined); setEscort("") }} disabled={startLoading}>
                    {startLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
                    تسجيل الدخول (بدء الزيارة)
                  </Button>
                </div>
              )}

              {/* Close Visit */}
              {visitor.status === "داخل المبنى" && !showClosure && (
                <div className="space-y-3 p-3 border rounded-lg">
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="h-4 w-4 text-primary" />
                    <span>الزائر داخل المبنى منذ: <strong>{visitor.arrival_time}</strong></span>
                  </div>
                  <Button variant="outline" className="w-full gap-2" onClick={() => setShowClosure(true)}>
                    <LogOut className="h-4 w-4" /> إنهاء الزيارة (مغادرة)
                  </Button>
                </div>
              )}

              {showClosure && visitor.status === "داخل المبنى" && (
                <div className="space-y-3 p-3 border rounded-lg bg-muted/30">
                  <h4 className="text-sm font-semibold flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4" /> إغلاق الزيارة
                  </h4>
                  <div>
                    <Label className="text-xs">نتيجة الزيارة</Label>
                    <Select value={closureForm.visit_result} onValueChange={v => setClosureForm(f => ({ ...f, visit_result: v }))}>
                      <SelectTrigger className="mt-1"><SelectValue placeholder="اختر النتيجة" /></SelectTrigger>
                      <SelectContent>
                        {["إيجابية - تبرع", "إيجابية - شراكة", "إيجابية - تطوع", "إيجابية - متابعة", "محايدة", "سلبية"].map(r =>
                          <SelectItem key={r} value={r}>{r}</SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">مستوى الاهتمام</Label>
                    <Select value={closureForm.interest_level} onValueChange={v => setClosureForm(f => ({ ...f, interest_level: v }))}>
                      <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {["مرتفع", "متوسط", "منخفض"].map(l =>
                          <SelectItem key={l} value={l}>{l}</SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex flex-wrap gap-4">
                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                      <Switch checked={closureForm.wants_donation} onCheckedChange={v => setClosureForm(f => ({ ...f, wants_donation: v }))} />
                      يرغب بالتبرع
                    </label>
                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                      <Switch checked={closureForm.wants_partnership} onCheckedChange={v => setClosureForm(f => ({ ...f, wants_partnership: v }))} />
                      يرغب بالشراكة
                    </label>
                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                      <Switch checked={closureForm.wants_volunteer} onCheckedChange={v => setClosureForm(f => ({ ...f, wants_volunteer: v }))} />
                      يرغب بالتطوع
                    </label>
                  </div>
                  <div>
                    <Label className="text-xs">ملاحظات الإغلاق</Label>
                    <Textarea value={closureForm.closure_notes} onChange={e => setClosureForm(f => ({ ...f, closure_notes: e.target.value }))} rows={2} className="mt-1" />
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => setShowClosure(false)}>إلغاء</Button>
                    <Button size="sm" className="gap-2 flex-1" disabled={closeLoading}
                      onClick={() => { onCloseVisit({ id: visitor.id, ...closureForm }); setShowClosure(false) }}>
                      {closeLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                      تأكيد الإغلاق
                    </Button>
                  </div>
                </div>
              )}

              {/* Post-Visit Actions */}
              {visitor.status === "غادر" && (
                <div className="space-y-3">
                  <div className="p-3 border rounded-lg bg-muted/30">
                    <h4 className="text-sm font-semibold mb-2">الزيارة مغلقة</h4>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div><span className="text-muted-foreground text-xs">وقت الوصول</span><p>{visitor.arrival_time || "-"}</p></div>
                      <div><span className="text-muted-foreground text-xs">وقت المغادرة</span><p>{visitor.departure_time || "-"}</p></div>
                    </div>
                  </div>
                  <Button variant="outline" className="w-full gap-2 text-sm" onClick={() => handleAI("follow_up_plan")}>
                    <Calendar className="h-4 w-4" /> إنشاء خطة متابعة بـ AI
                  </Button>
                  {visitor.phone && (
                    <Button variant="outline" className="w-full gap-2 text-sm" onClick={handleSendWhatsApp}>
                      <Send className="h-4 w-4" /> إرسال شكر عبر واتساب
                    </Button>
                  )}
                </div>
              )}

              {/* AI Quick Actions - always visible */}
              <Separator />
              <div className="space-y-2">
                <Label className="text-xs font-semibold flex items-center gap-1">
                  <Sparkles className="h-3 w-3 text-primary" /> أدوات الذكاء الاصطناعي
                </Label>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={() => handleAI("visitor_analysis")}>
                    <Brain className="h-3 w-3" /> تحليل الزائر
                  </Button>
                  <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={() => handleAI("reception_plan")}>
                    <MapPin className="h-3 w-3" /> خطة استقبال
                  </Button>
                  <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={() => handleAI("follow_up_plan")}>
                    <Calendar className="h-3 w-3" /> خطة متابعة
                  </Button>
                  <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={handlePrintBadge}>
                    <Printer className="h-3 w-3" /> طباعة شارة
                  </Button>
                </div>
              </div>
            </TabsContent>

            {/* AI Tab */}
            <TabsContent value="ai" className="mt-0 p-4 space-y-3" dir="rtl">
              {aiLoading ? (
                <div className="flex flex-col items-center gap-3 py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  <p className="text-sm text-muted-foreground">جارٍ تحليل بيانات الزائر...</p>
                </div>
              ) : aiResult ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-semibold flex items-center gap-1.5 text-primary">
                      <Sparkles className="h-4 w-4" /> {aiTypeLabel}
                    </Label>
                    <Button variant="ghost" size="sm" className="text-xs h-6" onClick={() => {
                      navigator.clipboard.writeText(aiResult)
                      toast.success("تم نسخ التحليل")
                    }}>
                      <Copy className="h-3 w-3 me-1" /> نسخ
                    </Button>
                  </div>
                  <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
                    <div className="prose prose-sm dark:prose-invert max-w-none text-sm">
                      <ReactMarkdown>{aiResult}</ReactMarkdown>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 space-y-3">
                  <Brain className="h-12 w-12 mx-auto text-muted-foreground/30" />
                  <p className="text-sm text-muted-foreground">اختر أحد أدوات التحليل الذكي</p>
                  <div className="grid grid-cols-1 gap-2 max-w-xs mx-auto">
                    <Button variant="outline" size="sm" className="gap-2" onClick={() => handleAI("visitor_analysis")}>
                      <Brain className="h-4 w-4" /> تحليل شامل للزائر
                    </Button>
                    <Button variant="outline" size="sm" className="gap-2" onClick={() => handleAI("reception_plan")}>
                      <MapPin className="h-4 w-4" /> خطة استقبال ذكية
                    </Button>
                    <Button variant="outline" size="sm" className="gap-2" onClick={() => handleAI("follow_up_plan")}>
                      <Calendar className="h-4 w-4" /> خطة متابعة بعد الزيارة
                    </Button>
                  </div>
                </div>
              )}
            </TabsContent>
          </ScrollArea>
        </Tabs>
      </SheetContent>
    </Sheet>
  )
}
