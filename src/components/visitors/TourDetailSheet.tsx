import { useState, useMemo } from "react"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"
import {
  CalendarDays, Clock, Users, MapPin, QrCode, Printer, MessageCircle,
  CheckCircle2, XCircle, Copy, Sparkles, Loader2, Send, ClipboardList
} from "lucide-react"
import { type Tour, useTourProgress, useCreateTourSteps, useUpdateTourStep, useUpdateTour } from "@/hooks/useVisitorManagement"
import { cn } from "@/lib/utils"
import { toast } from "@/components/ui/sonner"
import { supabase } from "@/integrations/supabase/client"
import QRCode from "qrcode"
import ReactMarkdown from "react-markdown"

const statusConfig: Record<string, { color: string; icon: typeof Clock; label: string }> = {
  "مجدولة": { color: "bg-blue-100 text-blue-700", icon: Clock, label: "مجدولة" },
  "جارية": { color: "bg-amber-100 text-amber-700", icon: ClipboardList, label: "جارية" },
  "تمت": { color: "bg-emerald-100 text-emerald-700", icon: CheckCircle2, label: "مكتملة" },
  "ملغاة": { color: "bg-red-100 text-red-700", icon: XCircle, label: "ملغاة" },
}

interface Props {
  tour: Tour | null
  onClose: () => void
}

export default function TourDetailSheet({ tour, onClose }: Props) {
  const updateTour = useUpdateTour()
  const { data: steps, isLoading: stepsLoading } = useTourProgress(tour?.id)
  const createSteps = useCreateTourSteps()
  const updateStep = useUpdateTourStep()

  const [activeTab, setActiveTab] = useState("info")
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [tourNotes, setTourNotes] = useState("")

  if (!tour) return null

  const visitor = (tour.visit as any)?.visitor
  const visitorName = visitor?.name || "-"
  const visitorOrg = visitor?.organization || ""
  const visitorPhone = visitor?.phone || ""
  const sections: string[] = Array.isArray(tour.sections_to_visit) ? tour.sections_to_visit : []
  const cfg = statusConfig[tour.status] || statusConfig["مجدولة"]

  const handleInitSteps = () => {
    if (!sections.length) { toast.error("لا توجد أقسام محددة"); return }
    const stepsData = sections.map((s, i) => ({
      tour_id: tour.id,
      step_id: `step-${i + 1}`,
      step_label: s,
      step_order: i + 1,
    }))
    createSteps.mutate(stepsData, {
      onSuccess: () => toast.success("تم إنشاء خطوات الجولة"),
    })
  }

  const handleCompleteStep = (stepId: string) => {
    updateStep.mutate({
      id: stepId,
      status: "مكتمل",
      completed_at: new Date().toISOString(),
    })
  }

  const handleStartTour = () => {
    updateTour.mutate({ id: tour.id, status: "جارية" as any }, {
      onSuccess: () => {
        toast.success("تم بدء الجولة")
        if (!steps?.length && sections.length) handleInitSteps()
      },
    })
  }

  const handleCompleteTour = () => {
    updateTour.mutate({
      id: tour.id,
      status: "تمت" as any,
      notes: tourNotes || tour.notes || undefined,
    }, {
      onSuccess: () => { toast.success("تم إتمام الجولة"); onClose() },
    })
  }

  const handleCancelTour = () => {
    updateTour.mutate({ id: tour.id, status: "ملغاة" as any }, {
      onSuccess: () => { toast.success("تم إلغاء الجولة"); onClose() },
    })
  }

  const generateQR = async () => {
    try {
      const qrText = `جمعية أبناء - جولة تعريفية\nرقم: ${tour.tour_number}\nالزائر: ${visitorName}\nالتاريخ: ${tour.tour_date}`
      const dataUrl = await QRCode.toDataURL(qrText, { width: 300, margin: 2 })
      const a = document.createElement("a")
      a.href = dataUrl
      a.download = `QR_${tour.tour_number}.png`
      a.click()
      toast.success("تم تحميل رمز QR")
    } catch { toast.error("فشل إنشاء QR") }
  }

  const printBadge = () => {
    const pw = window.open("", "_blank", "width=400,height=600")
    if (!pw) return
    pw.document.write(`<html dir="rtl"><head><title>بطاقة زائر</title><style>body{font-family:'Segoe UI',Tahoma,sans-serif;text-align:center;padding:20px}.badge{border:2px solid #5a8a1a;border-radius:12px;padding:24px;max-width:300px;margin:auto}.logo{font-size:18px;font-weight:bold;color:#5a8a1a;margin-bottom:8px}.name{font-size:22px;font-weight:bold;margin:16px 0 8px}.org{color:#666;font-size:14px}.info{margin-top:16px;font-size:13px;color:#444}.num{background:#5a8a1a;color:white;padding:8px 20px;border-radius:20px;display:inline-block;margin-top:12px;font-size:16px;font-weight:bold}</style></head><body><div class="badge"><div class="logo">جمعية أبناء</div><div style="font-size:12px;color:#888">بطاقة زائر - جولة تعريفية</div><div class="name">${visitorName}</div><div class="org">${visitorOrg}</div><div class="info"><div>التاريخ: ${tour.tour_date}</div><div>الوقت: ${tour.start_time || ""}</div><div>المدة: ${tour.duration_minutes} دقيقة</div><div>المرافق: ${tour.escort_employee || "-"}</div><div>الأقسام: ${sections.join("، ")}</div></div><div class="num">${tour.tour_number}</div></div><script>setTimeout(()=>{window.print();window.close()},500)<\/script></body></html>`)
    pw.document.close()
  }

  const sendWhatsApp = () => {
    if (!visitorPhone) { toast.error("لا يوجد رقم هاتف"); return }
    const phone = visitorPhone.replace(/[^0-9+]/g, "")
    const msg = encodeURIComponent(`مرحباً ${visitorName}،\nنتشرف بتأكيد موعد جولتكم التعريفية في جمعية أبناء.\n📅 التاريخ: ${tour.tour_date}\n⏰ الوقت: ${tour.start_time || "سيحدد لاحقاً"}\n⏱ المدة: ${tour.duration_minutes} دقيقة\n👤 المرافق: ${tour.escort_employee || "سيحدد لاحقاً"}\n\nنتطلع لاستقبالكم!`)
    window.open(`whatsapp://send?phone=${phone}&text=${msg}`, "_self")
  }

  const copyInfo = () => {
    const text = `جولة: ${tour.tour_number}\nالزائر: ${visitorName}\nالجهة: ${visitorOrg}\nالتاريخ: ${tour.tour_date}\nالوقت: ${tour.start_time || "-"}\nالمدة: ${tour.duration_minutes} دقيقة\nالمرافق: ${tour.escort_employee || "-"}\nالأقسام: ${sections.join("، ")}\nالحالة: ${tour.status}`
    navigator.clipboard.writeText(text)
    toast.success("تم نسخ البيانات")
  }

  const runAI = async (type: string) => {
    setAiLoading(true)
    setAiResult("")
    setActiveTab("ai")
    try {
      const { data, error } = await supabase.functions.invoke("visitors-ai", {
        body: {
          type,
          context: {
            name: visitorName,
            organization: visitorOrg,
            visitorType: visitor?.visitor_type || "زائر تعريفي",
            purpose: (tour.visit as any)?.purpose || "جولة تعريفية",
            isVip: visitor?.is_vip || false,
            hostName: (tour.visit as any)?.host_name || "",
            companionCount: (tour.visit as any)?.companion_count || 0,
            needsTour: true,
            sections: sections.join("، "),
            escortEmployee: tour.escort_employee || "",
            duration: tour.duration_minutes,
            tourDate: tour.tour_date,
            status: tour.status,
            visitResult: (tour.visit as any)?.visit_result || "",
            interestLevel: (tour.visit as any)?.interest_level || "متوسط",
            wantsDonation: (tour.visit as any)?.wants_donation || false,
            wantsPartnership: (tour.visit as any)?.wants_partnership || false,
            wantsVolunteer: (tour.visit as any)?.wants_volunteer || false,
            notes: tour.notes || "",
          },
        },
      })
      if (error) throw error
      setAiResult(data.result || "لم يتم الحصول على نتيجة")
    } catch (err: any) {
      setAiResult("حدث خطأ أثناء التحليل: " + (err.message || ""))
    } finally {
      setAiLoading(false)
    }
  }

  const completedSteps = steps?.filter(s => s.status === "مكتمل").length || 0
  const totalSteps = steps?.length || 0
  const progressPct = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0

  return (
    <Sheet open={!!tour} onOpenChange={() => onClose()}>
      <SheetContent side="left" className="w-full sm:max-w-xl overflow-y-auto p-0" dir="rtl">
        {/* Header */}
        <div className="p-5 bg-gradient-to-l from-primary/5 to-primary/10 border-b">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2 text-base">
              <CalendarDays className="h-5 w-5 text-primary" />
              تفاصيل الجولة التعريفية
            </SheetTitle>
          </SheetHeader>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div>
              <p className="text-xs text-muted-foreground">رقم الجولة</p>
              <p className="font-mono font-bold text-primary">{tour.tour_number}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">الحالة</p>
              <Badge className={cn("text-xs gap-1 mt-0.5", cfg.color)}>
                <cfg.icon className="h-3 w-3" />
                {cfg.label}
              </Badge>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">الزائر</p>
              <p className="font-semibold">{visitorName}</p>
              {visitorOrg && <p className="text-xs text-muted-foreground">{visitorOrg}</p>}
            </div>
            <div>
              <p className="text-xs text-muted-foreground">التاريخ والوقت</p>
              <p className="font-medium">{tour.tour_date} — {tour.start_time || "-"}</p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex gap-1.5 mt-3 flex-wrap">
            <Button size="sm" variant="outline" className="gap-1 text-xs" onClick={printBadge}>
              <Printer className="h-3.5 w-3.5" /> بطاقة
            </Button>
            <Button size="sm" variant="outline" className="gap-1 text-xs" onClick={generateQR}>
              <QrCode className="h-3.5 w-3.5" /> QR
            </Button>
            <Button size="sm" variant="outline" className="gap-1 text-xs" onClick={sendWhatsApp} disabled={!visitorPhone}>
              <MessageCircle className="h-3.5 w-3.5" /> واتساب
            </Button>
            <Button size="sm" variant="outline" className="gap-1 text-xs" onClick={copyInfo}>
              <Copy className="h-3.5 w-3.5" /> نسخ
            </Button>
            <Button size="sm" variant="outline" className="gap-1 text-xs" onClick={() => runAI("reception_plan")}>
              <Sparkles className="h-3.5 w-3.5" /> خطة استقبال
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="tabs-brand" dir="rtl">
          <TabsList className="w-full grid grid-cols-3 rounded-none">
            <TabsTrigger value="info">المعلومات</TabsTrigger>
            <TabsTrigger value="progress">تقدم الجولة</TabsTrigger>
            <TabsTrigger value="ai">الذكاء الاصطناعي</TabsTrigger>
          </TabsList>

          {/* Info Tab */}
          <TabsContent value="info" className="p-4 space-y-4">
            <div className="form-container">
              <h4 className="section-title">
                <div className="section-number">1</div>
                بيانات الجولة
              </h4>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-muted-foreground text-xs">المدة:</span><p className="font-medium">{tour.duration_minutes} دقيقة</p></div>
                <div><span className="text-muted-foreground text-xs">المرافق:</span><p className="font-medium">{tour.escort_employee || "-"}</p></div>
                <div><span className="text-muted-foreground text-xs">القسم المسؤول:</span><p className="font-medium">{tour.responsible_department}</p></div>
                <div><span className="text-muted-foreground text-xs">التذكير:</span><p className="font-medium">{tour.enable_reminder ? "مفعّل" : "معطّل"}</p></div>
              </div>
            </div>

            <div className="form-container gold">
              <h4 className="section-title gold">
                <div className="section-number gold">2</div>
                الأقسام المطلوب زيارتها
              </h4>
              <div className="flex flex-wrap gap-2">
                {sections.map((s, i) => (
                  <Badge key={i} variant="outline" className="text-xs gap-1">
                    <MapPin className="h-3 w-3" /> {s}
                  </Badge>
                ))}
                {sections.length === 0 && <p className="text-sm text-muted-foreground">لم تُحدد أقسام</p>}
              </div>
            </div>

            {tour.notes && (
              <div className="form-container">
                <h4 className="section-title">
                  <div className="section-number">3</div>
                  ملاحظات
                </h4>
                <p className="text-sm">{tour.notes}</p>
              </div>
            )}

            {/* Status Actions */}
            <div className="dialog-footer">
              {tour.status === "مجدولة" && (
                <div className="flex gap-2 w-full">
                  <Button className="btn-brand-submit flex-1 gap-2" onClick={handleStartTour}>
                    <ClipboardList className="h-4 w-4" /> بدء الجولة
                  </Button>
                  <Button variant="destructive" className="gap-2" onClick={handleCancelTour}>
                    <XCircle className="h-4 w-4" /> إلغاء
                  </Button>
                </div>
              )}
              {tour.status === "جارية" && (
                <div className="flex gap-2 w-full flex-col">
                  <div>
                    <Label className="text-xs">ملاحظات الإتمام</Label>
                    <Textarea value={tourNotes} onChange={e => setTourNotes(e.target.value)} rows={2} placeholder="ملاحظات ختامية..." />
                  </div>
                  <Button className="btn-brand-submit w-full gap-2" onClick={handleCompleteTour}>
                    <CheckCircle2 className="h-4 w-4" /> إتمام الجولة
                  </Button>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Progress Tab */}
          <TabsContent value="progress" className="p-4 space-y-4">
            {tour.status === "مجدولة" && (
              <div className="text-center py-8">
                <Clock className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
                <p className="text-muted-foreground text-sm">لم تبدأ الجولة بعد</p>
                <Button className="mt-3 btn-brand-submit gap-2" onClick={handleStartTour}>
                  <ClipboardList className="h-4 w-4" /> بدء الجولة الآن
                </Button>
              </div>
            )}

            {(tour.status === "جارية" || tour.status === "تمت") && (
              <>
                {/* Progress bar */}
                <div className="form-container">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="section-title">
                      <div className="section-number">📊</div>
                      نسبة الإنجاز
                    </h4>
                    <span className="text-sm font-bold text-primary">{progressPct}%</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-l from-primary to-primary/70 transition-all duration-500" style={{ width: `${progressPct}%` }} />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{completedSteps} من {totalSteps} خطوة مكتملة</p>
                </div>

                {stepsLoading ? (
                  <div className="space-y-3">{[1, 2, 3].map(i => <Skeleton key={i} className="h-14" />)}</div>
                ) : steps && steps.length > 0 ? (
                  <div className="space-y-2">
                    {steps.map((step, i) => (
                      <div key={step.id} className={cn("flex items-center gap-3 p-3 rounded-lg border transition-all", step.status === "مكتمل" ? "bg-emerald-50 border-emerald-200" : "bg-background border-border")}>
                        <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0", step.status === "مكتمل" ? "bg-emerald-500 text-white" : "bg-muted text-muted-foreground")}>
                          {step.status === "مكتمل" ? "✓" : i + 1}
                        </div>
                        <div className="flex-1">
                          <p className={cn("text-sm font-medium", step.status === "مكتمل" && "line-through text-muted-foreground")}>
                            {step.step_label}
                          </p>
                          {step.completed_at && (
                            <p className="text-xs text-muted-foreground">
                              {new Date(step.completed_at).toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" })}
                            </p>
                          )}
                        </div>
                        {step.status !== "مكتمل" && tour.status === "جارية" && (
                          <Button size="sm" variant="outline" className="gap-1 text-xs" onClick={() => handleCompleteStep(step.id)}>
                            <CheckCircle2 className="h-3.5 w-3.5" /> إتمام
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6">
                    <p className="text-sm text-muted-foreground mb-3">لم يتم إنشاء خطوات الجولة</p>
                    {sections.length > 0 && tour.status === "جارية" && (
                      <Button variant="outline" className="gap-2" onClick={handleInitSteps} disabled={createSteps.isPending}>
                        {createSteps.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ClipboardList className="h-4 w-4" />}
                        إنشاء خطوات من الأقسام المحددة
                      </Button>
                    )}
                  </div>
                )}
              </>
            )}
          </TabsContent>

          {/* AI Tab */}
          <TabsContent value="ai" className="p-4 space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" className="gap-2 text-xs h-auto py-2" onClick={() => runAI("reception_plan")} disabled={aiLoading}>
                <Sparkles className="h-3.5 w-3.5" /> خطة استقبال
              </Button>
              <Button variant="outline" className="gap-2 text-xs h-auto py-2" onClick={() => runAI("visitor_analysis")} disabled={aiLoading}>
                <Sparkles className="h-3.5 w-3.5" /> تحليل الزائر
              </Button>
              <Button variant="outline" className="gap-2 text-xs h-auto py-2" onClick={() => runAI("follow_up_plan")} disabled={aiLoading}>
                <Sparkles className="h-3.5 w-3.5" /> خطة متابعة
              </Button>
              <Button variant="outline" className="gap-2 text-xs h-auto py-2" onClick={() => runAI("conversion_optimization")} disabled={aiLoading}>
                <Sparkles className="h-3.5 w-3.5" /> تحسين التحويل
              </Button>
            </div>

            {aiLoading && (
              <div className="flex items-center justify-center gap-2 py-8">
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
                <span className="text-sm text-muted-foreground">جاري التحليل...</span>
              </div>
            )}

            {aiResult && !aiLoading && (
              <div className="summary-card prose prose-sm max-w-none text-sm" dir="rtl">
                <ReactMarkdown>{aiResult}</ReactMarkdown>
              </div>
            )}

            {!aiResult && !aiLoading && (
              <div className="text-center py-8">
                <Sparkles className="h-10 w-10 mx-auto text-muted-foreground/30 mb-3" />
                <p className="text-sm text-muted-foreground">اضغط على أحد الخيارات أعلاه للحصول على تحليل ذكي</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  )
}
