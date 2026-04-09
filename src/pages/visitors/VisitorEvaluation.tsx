import { useState, useMemo } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Checkbox } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"

import { Input } from "@/components/ui/input"
import {
  Star, Plus, Loader2, BarChart3, TrendingUp, Heart, Users, Handshake,
  CheckCircle, MessageCircle, Send, Award, Target, ThumbsUp, Eye,
  Link2, Copy, Share2, Pencil, Trash2, Brain,
  ExternalLink, Phone, Settings2
} from "lucide-react"
import { EvaluationTemplateBuilder } from "@/components/visitors/EvaluationTemplateBuilder"
import { useVisitFeedback, useCreateFeedback, useAllVisitors, type VisitFeedback } from "@/hooks/useVisitorManagement"
import { supabase } from "@/integrations/supabase/client"
import { cn } from "@/lib/utils"
import { toast } from "@/components/ui/sonner"
import { VisitorAIPanel } from "@/components/visitors/VisitorAIPanel"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { useQueryClient } from "@tanstack/react-query"

// ========== Star Rating Component ==========
function StarRating({ value, onChange, label, size = "md" }: { value: number; onChange: (v: number) => void; label: string; size?: "sm" | "md" }) {
  const starSize = size === "sm" ? "h-4 w-4" : "h-6 w-6"
  const ratingLabels = ["", "ضعيف", "مقبول", "جيد", "ممتاز", "متميز"]
  return (
    <div className="flex items-center justify-between gap-3">
      <Label className="text-sm font-medium flex-1">{label}</Label>
      <div className="flex items-center gap-2">
        <div className="flex gap-0.5">
          {[1, 2, 3, 4, 5].map(i => (
            <button key={i} type="button" onClick={() => onChange(i)} className="focus:outline-none transition-transform hover:scale-110">
              <Star className={cn(starSize, "transition-colors", i <= value ? "fill-secondary text-secondary" : "text-muted-foreground/20 hover:text-secondary/40")} />
            </button>
          ))}
        </div>
        {value > 0 && <span className="text-[10px] text-muted-foreground min-w-[40px]">{ratingLabels[value]}</span>}
      </div>
    </div>
  )
}

// ========== NPS Slider ==========
function NPSSlider({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="space-y-3">
      <div className="flex gap-1">
        {Array.from({ length: 11 }, (_, i) => i).map(n => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className={cn(
              "flex-1 h-10 rounded-lg text-xs font-bold transition-all border",
              n === value ? "ring-2 ring-offset-1" : "",
              n <= 6 ? (n === value ? "bg-destructive text-destructive-foreground ring-destructive" : "bg-destructive/10 text-destructive border-destructive/20 hover:bg-destructive/20") :
              n <= 8 ? (n === value ? "bg-secondary text-secondary-foreground ring-secondary" : "bg-secondary/10 text-secondary border-secondary/20 hover:bg-secondary/20") :
              (n === value ? "bg-primary text-primary-foreground ring-primary" : "bg-primary/10 text-primary border-primary/20 hover:bg-primary/20")
            )}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="flex justify-between text-[10px] text-muted-foreground">
        <span>غير محتمل إطلاقاً</span>
        <span>محتمل جداً</span>
      </div>
    </div>
  )
}

// ========== Constants ==========
const bestAspectOptions = [
  "التعريف برسالة الجمعية", "برامج رعاية الأيتام", "المشاريع التنموية",
  "الأنشطة التعليمية", "الأنشطة الرياضية", "تنظيم الزيارة", "عرض إنجازات الجمعية",
]
const interestOptions = [
  { id: "donation", label: "التبرع للجمعية", icon: Heart },
  { id: "partnership", label: "المشاركة في الشراكات", icon: Handshake },
  { id: "volunteer", label: "التطوع", icon: Users },
  { id: "events", label: "حضور فعاليات الجمعية", icon: Star },
  { id: "follow", label: "متابعة أخبار الجمعية", icon: MessageCircle },
  { id: "info_only", label: "الاطلاع فقط", icon: Eye },
]
const supportLevels = [
  { value: "very_high", label: "مرتفعة جداً", color: "bg-primary/15 text-primary border-primary/30" },
  { value: "high", label: "مرتفعة", color: "bg-primary/10 text-primary border-primary/20" },
  { value: "medium", label: "متوسطة", color: "bg-secondary/15 text-secondary border-secondary/30" },
  { value: "low", label: "منخفضة", color: "bg-muted text-muted-foreground border-border" },
]

const interestLabels: Record<string, string> = {
  donation: "التبرع", partnership: "الشراكات", volunteer: "التطوع",
  events: "الفعاليات", follow: "المتابعة", info_only: "الاطلاع",
}

export default function VisitorEvaluation() {
  const { data: feedbacks, isLoading } = useVisitFeedback()
  const { data: visitors } = useAllVisitors()
  const createFeedback = useCreateFeedback()
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [showDetail, setShowDetail] = useState<VisitFeedback | null>(null)
  const [showSuccess, setShowSuccess] = useState(false)
  const [activeTab, setActiveTab] = useState("templates")
  const [showSendDialog, setShowSendDialog] = useState(false)
  const [sendVisitId, setSendVisitId] = useState("")
  const [editingFeedback, setEditingFeedback] = useState<VisitFeedback | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [showAI, setShowAI] = useState(false)

  const initialForm = {
    visit_id: "", overall_rating: 0, reception_rating: 0, organization_rating: 0,
    presentation_rating: 0, programs_rating: 0, team_rating: 0,
    facility_rating: 0, communication_rating: 0,
    best_aspect_choice: "", interest_areas: [] as string[],
    support_likelihood: "", nps_score: -1,
    best_aspect: "", suggestions: "",
  }
  const [form, setForm] = useState(initialForm)

  const completedVisitors = useMemo(() => visitors?.filter(v => v.status === "غادر" || v.status === "تمت بنجاح") || [], [visitors])

  // ========== Analytics ==========
  const analytics = useMemo(() => {
    const fbs = feedbacks || []
    if (!fbs.length) return null
    const avgField = (key: string) => {
      const vals = fbs.map(f => (f as any)[key] || 0).filter((v: number) => v > 0)
      return vals.length ? (vals.reduce((s: number, v: number) => s + v, 0) / vals.length) : 0
    }
    const npsScores = fbs.map(f => (f as any).nps_score).filter((v: any) => v != null && v >= 0)
    const promoters = npsScores.filter((s: number) => s >= 9).length
    const detractors = npsScores.filter((s: number) => s <= 6).length
    const npsRate = npsScores.length > 0 ? Math.round(((promoters - detractors) / npsScores.length) * 100) : 0

    const interestCounts: Record<string, number> = {}
    fbs.forEach(f => {
      const areas = (f as any).interest_areas || []
      areas.forEach((a: string) => { interestCounts[a] = (interestCounts[a] || 0) + 1 })
    })

    const aspectCounts: Record<string, number> = {}
    fbs.forEach(f => {
      const choice = (f as any).best_aspect_choice
      if (choice) aspectCounts[choice] = (aspectCounts[choice] || 0) + 1
    })
    const topAspect = Object.entries(aspectCounts).sort((a, b) => b[1] - a[1])[0]

    const satisfactionRate = fbs.length > 0 ? Math.round((fbs.filter(f => f.overall_rating >= 4).length / fbs.length) * 100) : 0
    const avgOverall = avgField("overall_rating")
    const avgPrograms = avgField("programs_rating")
    const supportScores = fbs.map(f => {
      const sl = (f as any).support_likelihood
      return sl === "very_high" ? 5 : sl === "high" ? 4 : sl === "medium" ? 3 : sl === "low" ? 2 : 0
    }).filter(v => v > 0)
    const avgSupport = supportScores.length ? supportScores.reduce((s, v) => s + v, 0) / supportScores.length : 0
    const impactScore = ((avgOverall + avgPrograms + avgSupport) / 3 * 20).toFixed(0)

    return {
      total: fbs.length, avgOverall: avgField("overall_rating").toFixed(1),
      avgReception: avgField("reception_rating").toFixed(1),
      avgOrganization: avgField("organization_rating").toFixed(1),
      avgPresentation: avgField("presentation_rating").toFixed(1),
      avgPrograms: avgField("programs_rating").toFixed(1),
      avgTeam: avgField("team_rating").toFixed(1),
      avgFacility: avgField("facility_rating").toFixed(1),
      avgCommunication: avgField("communication_rating").toFixed(1),
      satisfactionRate, npsRate,
      topAspect: topAspect ? topAspect[0] : "-",
      interestCounts, donationInterest: interestCounts["donation"] || 0,
      partnershipInterest: interestCounts["partnership"] || 0,
      volunteerInterest: interestCounts["volunteer"] || 0,
      impactScore, excellent: fbs.filter(f => f.overall_rating >= 4).length,
    }
  }, [feedbacks])

  const toggleInterest = (id: string) => {
    setForm(prev => ({
      ...prev,
      interest_areas: prev.interest_areas.includes(id)
        ? prev.interest_areas.filter(a => a !== id)
        : [...prev.interest_areas, id]
    }))
  }

  const handleSubmit = () => {
    if (!form.visit_id || form.overall_rating === 0) return
    if (editingFeedback) {
      // Update existing
      supabase.from("visit_feedback").update({
        overall_rating: form.overall_rating,
        reception_rating: form.reception_rating,
        organization_rating: form.organization_rating,
        presentation_rating: form.presentation_rating,
        programs_rating: form.programs_rating,
        team_rating: form.team_rating,
        facility_rating: form.facility_rating,
        communication_rating: form.communication_rating,
        best_aspect_choice: form.best_aspect_choice || null,
        interest_areas: form.interest_areas,
        support_likelihood: form.support_likelihood || null,
        nps_score: form.nps_score >= 0 ? form.nps_score : null,
        suggestions: form.suggestions || null,
        updated_at: new Date().toISOString(),
      } as any).eq("id", editingFeedback.id).then(({ error }) => {
        if (error) { toast.error("فشل التحديث"); return }
        toast.success("تم تحديث التقييم بنجاح")
        queryClient.invalidateQueries({ queryKey: ["visit-feedback"] })
        setShowForm(false)
        setEditingFeedback(null)
        setForm(initialForm)
      })
      return
    }
    createFeedback.mutate({
      visit_id: form.visit_id,
      overall_rating: form.overall_rating,
      reception_rating: form.reception_rating,
      organization_rating: form.organization_rating,
      presentation_rating: form.presentation_rating,
      programs_rating: form.programs_rating,
      team_rating: form.team_rating,
      facility_rating: form.facility_rating,
      communication_rating: form.communication_rating,
      best_aspect_choice: form.best_aspect_choice || undefined,
      interest_areas: form.interest_areas,
      support_likelihood: form.support_likelihood || undefined,
      nps_score: form.nps_score >= 0 ? form.nps_score : undefined,
      best_aspect: form.best_aspect || undefined,
      suggestions: form.suggestions || undefined,
    }, {
      onSuccess: () => {
        setShowForm(false)
        setShowSuccess(true)
        setForm(initialForm)
        setTimeout(() => setShowSuccess(false), 4000)
      }
    })
  }

  const handleEdit = (fb: VisitFeedback) => {
    setEditingFeedback(fb)
    setForm({
      visit_id: fb.visit_id,
      overall_rating: fb.overall_rating,
      reception_rating: fb.reception_rating,
      organization_rating: fb.organization_rating,
      presentation_rating: fb.presentation_rating,
      programs_rating: fb.programs_rating,
      team_rating: fb.team_rating,
      facility_rating: (fb as any).facility_rating || 0,
      communication_rating: (fb as any).communication_rating || 0,
      best_aspect_choice: (fb as any).best_aspect_choice || "",
      interest_areas: (fb as any).interest_areas || [],
      support_likelihood: (fb as any).support_likelihood || "",
      nps_score: (fb as any).nps_score ?? -1,
      best_aspect: fb.best_aspect || "",
      suggestions: fb.suggestions || "",
    })
    setShowForm(true)
  }

  const handleDelete = async (id: string) => {
    setDeleting(true)
    const { error } = await supabase.from("visit_feedback").delete().eq("id", id)
    setDeleting(false)
    setDeleteConfirm(null)
    if (error) { toast.error("فشل الحذف"); return }
    toast.success("تم حذف التقييم")
    queryClient.invalidateQueries({ queryKey: ["visit-feedback"] })
  }

  // ========== Send Evaluation Link ==========
  const getEvalLink = (visitId: string) => {
    const publishedUrl = "https://fixet-track.lovable.app"
    return `${publishedUrl}/evaluate/${visitId}`
  }

  const copyLink = (visitId: string) => {
    navigator.clipboard.writeText(getEvalLink(visitId))
    toast.success("تم نسخ رابط التقييم")
  }

  const sendWhatsApp = (visitId: string, phone?: string | null, name?: string) => {
    const link = getEvalLink(visitId)
    const msg = encodeURIComponent(
      `السلام عليكم ${name || ""},\n\nشكراً لزيارتكم جمعية أبناء لرعاية الأيتام.\nنأمل مشاركتنا تقييمكم لتجربة الزيارة عبر الرابط التالي:\n${link}\n\nنقدر وقتكم ومشاركتكم 🌟`
    )
    let phoneFormatted = (phone || "").replace(/\D/g, "")
    if (phoneFormatted.startsWith("05")) phoneFormatted = "966" + phoneFormatted.slice(1)
    if (phoneFormatted.startsWith("5")) phoneFormatted = "966" + phoneFormatted
    window.open(`whatsapp://send?phone=${phoneFormatted}&text=${msg}`, "_self")
  }

  const getFeedbackVisitorName = (fb: VisitFeedback) => (fb.visit as any)?.visitor?.name || "-"
  const getFeedbackVisitDate = (fb: VisitFeedback) => (fb.visit as any)?.visit_date || "-"

  const formProgress = useMemo(() => {
    let filled = 0
    const total = 6
    if (form.visit_id) filled++
    if (form.overall_rating > 0) filled++
    if (form.reception_rating > 0 || form.organization_rating > 0 || form.team_rating > 0) filled++
    if (form.best_aspect_choice) filled++
    if (form.interest_areas.length > 0) filled++
    if (form.nps_score >= 0) filled++
    return Math.round((filled / total) * 100)
  }, [form])

  // AI Stats context
  const aiStats = useMemo(() => {
    if (!analytics) return undefined
    return {
      totalVisits: analytics.total,
      thisMonth: analytics.total,
      today: 0, inside: 0,
      donors: analytics.donationInterest,
      partners: analytics.partnershipInterest,
      delegations: 0, vips: 0,
      conversionRate: `${analytics.satisfactionRate}%`,
      avgRating: analytics.avgOverall,
    }
  }, [analytics])

  return (
    <Layout title="تقييم الزوار" subtitle="تقييم تجربة الزائر في جمعية أبناء لرعاية الأيتام">
      <div className="space-y-6" dir="rtl">

        {/* Success message */}
        {showSuccess && (
          <Card className="border-primary/30 bg-primary/5">
            <CardContent className="p-5 text-center space-y-2">
              <CheckCircle className="h-10 w-10 text-primary mx-auto" />
              <h3 className="text-lg font-bold text-primary">نشكرك على مشاركتك تقييمك</h3>
              <p className="text-sm text-muted-foreground">ملاحظاتك تساعدنا في تطوير خدماتنا لخدمة الأيتام بشكل أفضل.</p>
            </CardContent>
          </Card>
        )}

        {/* Header + Actions */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Star className="h-5 w-5 text-secondary" />
            تقييم تجربة الزوار
          </h2>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => setShowAI(true)} className="gap-2">
              <Brain className="h-4 w-4" /> تحليل ذكي
            </Button>
            <Button variant="outline" onClick={() => setShowSendDialog(true)} className="gap-2">
              <Send className="h-4 w-4" /> إرسال تقييم
            </Button>
            <Button onClick={() => { setEditingFeedback(null); setForm(initialForm); setShowForm(true) }} className="gap-2 btn-brand-submit">
              <Plus className="h-4 w-4" /> تقييم جديد
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
          <TabsList className="inline-flex w-full max-w-lg h-11 gap-1 rounded-xl bg-muted/60 p-1 border border-border/50">
            <TabsTrigger value="templates" className="flex-1 gap-2 text-xs font-semibold rounded-lg data-[state=active]:bg-card data-[state=active]:shadow-sm data-[state=active]:border data-[state=active]:border-secondary/50">
              <Settings2 className="h-3.5 w-3.5" /> قوالب التقييم
            </TabsTrigger>
            <TabsTrigger value="send" className="flex-1 gap-2 text-xs font-semibold rounded-lg data-[state=active]:bg-card data-[state=active]:shadow-sm data-[state=active]:border data-[state=active]:border-secondary/50">
              <Send className="h-3.5 w-3.5" /> إرسال التقييمات
            </TabsTrigger>
            <TabsTrigger value="records" className="flex-1 gap-2 text-xs font-semibold rounded-lg data-[state=active]:bg-card data-[state=active]:shadow-sm data-[state=active]:border data-[state=active]:border-secondary/50">
              <Star className="h-3.5 w-3.5" /> سجل التقييمات
              {feedbacks?.length ? <Badge variant="secondary" className="text-[10px] h-5 px-1.5">{feedbacks.length}</Badge> : null}
            </TabsTrigger>
            <TabsTrigger value="dashboard" className="flex-1 gap-2 text-xs font-semibold rounded-lg data-[state=active]:bg-card data-[state=active]:shadow-sm data-[state=active]:border data-[state=active]:border-secondary/50">
              <BarChart3 className="h-3.5 w-3.5" /> لوحة التحليلات
            </TabsTrigger>
          </TabsList>

          {/* ========== DASHBOARD TAB ========== */}
          <TabsContent value="dashboard" className="space-y-5 mt-4">
            {!analytics ? (
              <Card><CardContent className="p-12 text-center text-muted-foreground">
                <Star className="h-12 w-12 mx-auto mb-3 opacity-20" />
                <p className="font-medium">لا توجد تقييمات بعد</p>
                <p className="text-xs mt-1">ابدأ بإرسال رابط التقييم للزوار أو إضافة تقييم جديد</p>
              </CardContent></Card>
            ) : (
              <>
                {/* KPI Row */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {[
                    { label: "إجمالي التقييمات", value: analytics.total, border: "border-s-secondary", color: "text-secondary" },
                    { label: "متوسط التقييم", value: analytics.avgOverall, border: "border-s-primary", color: "", icon: true },
                    { label: "معدل الرضا", value: `${analytics.satisfactionRate}%`, border: "border-s-primary", color: "text-primary" },
                    { label: "مؤشر NPS", value: analytics.npsRate, border: "border-s-secondary", color: analytics.npsRate >= 0 ? "text-primary" : "text-destructive" },
                    { label: "مهتمين بالتبرع", value: analytics.donationInterest, border: "border-s-destructive", color: "text-destructive" },
                    { label: "مؤشر التأثير", value: `${analytics.impactScore}%`, border: "border-s-secondary", color: "text-secondary" },
                  ].map(kpi => (
                    <Card key={kpi.label} className={cn("border-s-4", kpi.border)}>
                      <CardContent className="p-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          {kpi.icon && <Star className="h-4 w-4 fill-secondary text-secondary" />}
                          <p className={cn("text-2xl font-bold", kpi.color)}>{kpi.value}</p>
                        </div>
                        <p className="text-[10px] text-muted-foreground">{kpi.label}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* Detailed ratings + insights */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <Card>
                    <CardContent className="p-5 space-y-4">
                      <h3 className="font-bold text-sm flex items-center gap-2">
                        <BarChart3 className="h-4 w-4 text-primary" /> تقييم عناصر الزيارة
                      </h3>
                      {[
                        { label: "حسن الاستقبال", value: analytics.avgReception },
                        { label: "وضوح العرض التعريفي", value: analytics.avgPresentation },
                        { label: "تنظيم الزيارة والجولة", value: analytics.avgOrganization },
                        { label: "جودة البرامج والمشاريع", value: analytics.avgPrograms },
                        { label: "احترافية فريق العمل", value: analytics.avgTeam },
                        { label: "بيئة ومرافق الجمعية", value: analytics.avgFacility },
                        { label: "سهولة التواصل", value: analytics.avgCommunication },
                      ].map(item => (
                        <div key={item.label} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span>{item.label}</span>
                            <span className="font-bold">{item.value}/5</span>
                          </div>
                          <Progress value={(parseFloat(item.value) / 5) * 100} className="h-2" />
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  <div className="space-y-4">
                    <Card>
                      <CardContent className="p-5 space-y-3">
                        <h3 className="font-bold text-sm flex items-center gap-2">
                          <Target className="h-4 w-4 text-secondary" /> أكثر الجوانب تأثيراً
                        </h3>
                        <div className="flex items-center gap-2">
                          <Award className="h-8 w-8 text-secondary" />
                          <div>
                            <p className="font-bold text-sm">{analytics.topAspect}</p>
                            <p className="text-[10px] text-muted-foreground">الجانب الأكثر تأثيراً على الزوار</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardContent className="p-5 space-y-3">
                        <h3 className="font-bold text-sm flex items-center gap-2">
                          <TrendingUp className="h-4 w-4 text-primary" /> تحليل اهتمامات الزوار
                        </h3>
                        <div className="grid grid-cols-2 gap-2">
                          {[
                            { label: "التبرع", count: analytics.donationInterest, icon: Heart, color: "text-destructive" },
                            { label: "الشراكات", count: analytics.partnershipInterest, icon: Handshake, color: "text-primary" },
                            { label: "التطوع", count: analytics.volunteerInterest, icon: Users, color: "text-secondary" },
                            { label: "تقييمات ممتازة", count: analytics.excellent, icon: ThumbsUp, color: "text-primary" },
                          ].map(item => (
                            <div key={item.label} className="flex items-center gap-2 p-2.5 rounded-lg bg-muted/50 border border-border/50">
                              <item.icon className={cn("h-4 w-4", item.color)} />
                              <div>
                                <p className="text-sm font-bold">{item.count}</p>
                                <p className="text-[10px] text-muted-foreground">{item.label}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="border-secondary/30 bg-gradient-to-b from-secondary/5 to-transparent">
                      <CardContent className="p-5 text-center space-y-2">
                        <Award className="h-8 w-8 text-secondary mx-auto" />
                        <h3 className="font-bold text-sm">مؤشر تأثير الزائر</h3>
                        <p className="text-[10px] text-muted-foreground">Visitor Impact Score</p>
                        <p className="text-3xl font-extrabold text-secondary">{analytics.impactScore}%</p>
                        <p className="text-[10px] text-muted-foreground">= رضا الزائر + تأثير البرامج + احتمالية الدعم</p>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </>
            )}
          </TabsContent>

          {/* ========== RECORDS TAB ========== */}
          <TabsContent value="records" className="mt-4">
            <Card>
              <CardContent className="p-0">
                {isLoading ? (
                  <div className="p-6 space-y-4">{[1,2,3].map(i => <Skeleton key={i} className="h-12" />)}</div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-start w-[40px]">#</TableHead>
                        <TableHead className="text-start">رقم التقييم</TableHead>
                        <TableHead className="text-start">الزائر</TableHead>
                        <TableHead className="text-start">التقييم العام</TableHead>
                        <TableHead className="text-start">الرضا</TableHead>
                        <TableHead className="text-start">NPS</TableHead>
                        <TableHead className="text-start">الاهتمامات</TableHead>
                        <TableHead className="text-start">التاريخ</TableHead>
                        <TableHead className="text-start w-[80px]">إجراءات</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {feedbacks?.map((fb, idx) => (
                        <TableRow key={fb.id} className="hover:bg-muted/50">
                          <TableCell className="text-xs text-muted-foreground">{idx + 1}</TableCell>
                          <TableCell className="font-mono text-xs">{fb.feedback_number}</TableCell>
                          <TableCell className="font-medium text-sm">{getFeedbackVisitorName(fb)}</TableCell>
                          <TableCell>
                            <div className="flex gap-0.5">
                              {[1,2,3,4,5].map(i => (
                                <Star key={i} className={cn("h-3.5 w-3.5", i <= fb.overall_rating ? "fill-secondary text-secondary" : "text-muted-foreground/20")} />
                              ))}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary" className={cn("text-[10px]",
                              fb.overall_rating >= 4 ? "bg-primary/15 text-primary" :
                              fb.overall_rating >= 3 ? "bg-secondary/15 text-secondary" :
                              "bg-destructive/15 text-destructive"
                            )}>
                              {fb.overall_rating >= 4 ? "راضٍ" : fb.overall_rating >= 3 ? "محايد" : "غير راضٍ"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {(fb as any).nps_score != null ? (
                              <span className={cn("text-xs font-bold",
                                (fb as any).nps_score >= 9 ? "text-primary" :
                                (fb as any).nps_score >= 7 ? "text-secondary" : "text-destructive"
                              )}>{(fb as any).nps_score}/10</span>
                            ) : <span className="text-xs text-muted-foreground">-</span>}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1 flex-wrap">
                              {((fb as any).interest_areas || []).slice(0, 2).map((a: string) => (
                                <Badge key={a} variant="outline" className="text-[9px] px-1 h-5">{interestLabels[a] || a}</Badge>
                              ))}
                              {((fb as any).interest_areas || []).length > 2 && (
                                <Badge variant="outline" className="text-[9px] px-1 h-5">+{((fb as any).interest_areas).length - 2}</Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-sm" dir="ltr"><span className="float-end">{new Date(fb.created_at).toLocaleDateString("ar-SA")}</span></TableCell>
                          <TableCell>
                            <RowActionsMenu
                              onView={() => setShowDetail(fb)}
                              onEdit={() => handleEdit(fb)}
                              onDelete={() => setDeleteConfirm(fb.id)}
                              extraActions={[
                                { label: "نسخ رابط التقييم", icon: <Link2 className="h-3.5 w-3.5" />, onClick: () => copyLink(fb.visit_id) }
                              ]}
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                      {(!feedbacks || feedbacks.length === 0) && (
                        <TableRow>
                          <TableCell colSpan={9} className="text-center py-12 text-muted-foreground">
                            <Star className="h-10 w-10 mx-auto mb-2 opacity-20" />
                            لا توجد تقييمات بعد
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ========== SEND TAB ========== */}
          <TabsContent value="send" className="mt-4 space-y-4">
            <Card>
              <CardContent className="p-5 space-y-4">
                <h3 className="font-bold text-sm flex items-center gap-2">
                  <Send className="h-4 w-4 text-primary" /> إرسال رابط التقييم للزوار
                </h3>
                <p className="text-xs text-muted-foreground">
                  اختر زيارة مكتملة لإرسال رابط التقييم عبر WhatsApp أو نسخ الرابط المباشر
                </p>

                <div className="border rounded-lg divide-y">
                  {completedVisitors.length === 0 ? (
                    <div className="p-8 text-center text-muted-foreground">
                      <Users className="h-8 w-8 mx-auto mb-2 opacity-20" />
                      <p className="text-sm">لا توجد زيارات مكتملة حالياً</p>
                    </div>
                  ) : (
                    completedVisitors.slice(0, 20).map(v => {
                      const hasEval = feedbacks?.some(fb => fb.visit_id === v.id)
                      return (
                        <div key={v.id} className="flex items-center justify-between p-3 hover:bg-muted/30">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
                              <Users className="h-4 w-4 text-primary" />
                            </div>
                            <div>
                              <p className="font-medium text-sm">{v.name}</p>
                              <p className="text-[10px] text-muted-foreground">{v.visit_date} • {v.organization || v.purpose}</p>
                            </div>
                            {hasEval && <Badge className="bg-primary/10 text-primary text-[10px]">تم التقييم</Badge>}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs" onClick={() => copyLink(v.id)}>
                              <Copy className="h-3 w-3" /> نسخ الرابط
                            </Button>
                            <Button size="sm" className="h-8 gap-1.5 text-xs bg-primary hover:bg-primary/90" onClick={() => sendWhatsApp(v.id, v.phone, v.name)}>
                              <Phone className="h-3 w-3" /> WhatsApp
                            </Button>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>

                {/* Bulk send hint */}
                {completedVisitors.length > 0 && (
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary/5 border border-secondary/20">
                    <Share2 className="h-5 w-5 text-secondary flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-xs font-medium">إرسال تلقائي بعد انتهاء الزيارة</p>
                      <p className="text-[10px] text-muted-foreground">يتم إرسال رابط التقييم تلقائياً عبر WhatsApp بعد مغادرة الزائر</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ========== TEMPLATES TAB ========== */}
          <TabsContent value="templates" className="mt-4">
            <EvaluationTemplateBuilder />
          </TabsContent>
        </Tabs>
      </div>

      {/* ========== FORM SHEET ========== */}
      <Sheet open={showForm} onOpenChange={o => { if (!o) { setShowForm(false); setEditingFeedback(null) } }}>
        <SheetContent side="left" className="w-full sm:max-w-xl overflow-y-auto">
          <div className="space-y-6 pt-4">
            <SheetHeader>
              <SheetTitle className="dialog-header-brand">
                <Star className="h-5 w-5" />
                {editingFeedback ? "تعديل التقييم" : "تقييم زيارتك للجمعية"}
              </SheetTitle>
            </SheetHeader>

            {!editingFeedback && (
              <Card className="border-secondary/20 bg-gradient-to-b from-secondary/5 to-transparent">
                <CardContent className="p-4 text-center space-y-1">
                  <p className="text-sm text-muted-foreground">
                    شكرًا لزيارتك <strong className="text-foreground">جمعية أبناء لرعاية الأيتام</strong>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    نأمل أن تكون زيارتك تجربة مميزة ومُلهمة. نقدر مشاركتك لتقييمك لمساعدتنا في تطوير خدماتنا.
                  </p>
                </CardContent>
              </Card>
            )}

            <div className="space-y-1">
              <div className="flex justify-between text-[10px] text-muted-foreground">
                <span>تقدم التقييم</span>
                <span>{formProgress}%</span>
              </div>
              <Progress value={formProgress} className="h-1.5" />
            </div>

            {/* Section 1: Select Visit */}
            <div className="form-container space-y-3">
              <div className="flex items-center gap-2">
                <span className="section-number">1</span>
                <span className="section-title">اختيار الزيارة</span>
              </div>
              <Select value={form.visit_id} onValueChange={v => setForm({ ...form, visit_id: v })} disabled={!!editingFeedback}>
                <SelectTrigger><SelectValue placeholder="اختر زيارة مكتملة" /></SelectTrigger>
                <SelectContent>
                  {completedVisitors.map(v => (
                    <SelectItem key={v.id} value={v.id}>{v.name} - {v.visit_date}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Section 2: Overall Rating */}
            <div className="form-container space-y-3">
              <div className="flex items-center gap-2">
                <span className="section-number">2</span>
                <span className="section-title">التقييم العام للزيارة</span>
              </div>
              <p className="text-xs text-muted-foreground">كيف تقيم تجربتك بشكل عام أثناء زيارتك للجمعية؟</p>
              <div className="flex justify-center gap-2 py-2">
                {[1,2,3,4,5].map(i => (
                  <button key={i} type="button" onClick={() => setForm({ ...form, overall_rating: i })} className="focus:outline-none transition-transform hover:scale-110">
                    <Star className={cn("h-9 w-9 transition-colors", i <= form.overall_rating ? "fill-secondary text-secondary" : "text-muted-foreground/20 hover:text-secondary/40")} />
                  </button>
                ))}
              </div>
              {form.overall_rating > 0 && (
                <p className="text-center text-xs font-medium text-secondary">
                  {["", "ضعيف", "مقبول", "جيد", "ممتاز", "متميز"][form.overall_rating]}
                </p>
              )}
            </div>

            {/* Section 3: Best Aspect */}
            <div className="form-container space-y-3">
              <div className="flex items-center gap-2">
                <span className="section-number gold">3</span>
                <span className="section-title gold">أكثر ما أعجبك في الزيارة</span>
              </div>
              <RadioGroup value={form.best_aspect_choice} onValueChange={v => setForm({ ...form, best_aspect_choice: v })} className="space-y-1.5">
                {bestAspectOptions.map(opt => (
                  <div key={opt} className="flex items-center gap-2 p-2.5 rounded-lg border border-border/60 hover:border-secondary/40 hover:bg-secondary/5 transition-all cursor-pointer" onClick={() => setForm({ ...form, best_aspect_choice: opt })}>
                    <RadioGroupItem value={opt} id={opt} />
                    <Label htmlFor={opt} className="text-sm cursor-pointer flex-1">{opt}</Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            {/* Section 4: Detailed Ratings */}
            <div className="form-container space-y-3">
              <div className="flex items-center gap-2">
                <span className="section-number">4</span>
                <span className="section-title">تقييم عناصر الزيارة</span>
              </div>
              <div className="space-y-3">
                <StarRating label="حسن الاستقبال والترحيب" value={form.reception_rating} onChange={v => setForm({ ...form, reception_rating: v })} />
                <StarRating label="وضوح العرض التعريفي" value={form.presentation_rating} onChange={v => setForm({ ...form, presentation_rating: v })} />
                <StarRating label="تنظيم الزيارة والجولة" value={form.organization_rating} onChange={v => setForm({ ...form, organization_rating: v })} />
                <StarRating label="وضوح البرامج والمشاريع" value={form.programs_rating} onChange={v => setForm({ ...form, programs_rating: v })} />
                <StarRating label="احترافية فريق العمل" value={form.team_rating} onChange={v => setForm({ ...form, team_rating: v })} />
                <StarRating label="بيئة ومرافق الجمعية" value={form.facility_rating} onChange={v => setForm({ ...form, facility_rating: v })} />
                <StarRating label="سهولة التواصل مع الجمعية" value={form.communication_rating} onChange={v => setForm({ ...form, communication_rating: v })} />
              </div>
            </div>

            {/* Section 5: Interest Areas */}
            <div className="form-container gold space-y-3">
              <div className="flex items-center gap-2">
                <span className="section-number gold">5</span>
                <span className="section-title gold">مستوى اهتمام الزائر</span>
              </div>
              <div className="grid grid-cols-1 gap-2">
                {interestOptions.map(opt => (
                  <div key={opt.id}
                    className={cn("checkbox-item", form.interest_areas.includes(opt.id) && "border-secondary/50 bg-secondary/5")}
                    onClick={() => toggleInterest(opt.id)}
                  >
                    <Checkbox checked={form.interest_areas.includes(opt.id)} onCheckedChange={() => toggleInterest(opt.id)} />
                    <opt.icon className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">{opt.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Section 6: Support Likelihood */}
            <div className="form-container space-y-3">
              <div className="flex items-center gap-2">
                <span className="section-number">6</span>
                <span className="section-title">احتمالية دعم الجمعية</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {supportLevels.map(level => (
                  <button key={level.value} type="button" onClick={() => setForm({ ...form, support_likelihood: level.value })}
                    className={cn("p-3 rounded-lg border text-sm font-medium transition-all",
                      form.support_likelihood === level.value ? cn(level.color, "ring-2 ring-offset-1 ring-current") : "border-border hover:border-secondary/40"
                    )}>
                    {level.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Section 7: NPS */}
            <div className="form-container gold space-y-3">
              <div className="flex items-center gap-2">
                <span className="section-number gold">7</span>
                <span className="section-title gold">توصية الجمعية للآخرين</span>
              </div>
              <NPSSlider value={form.nps_score} onChange={v => setForm({ ...form, nps_score: v })} />
              {form.nps_score >= 0 && (
                <p className={cn("text-center text-xs font-medium",
                  form.nps_score >= 9 ? "text-primary" : form.nps_score >= 7 ? "text-secondary" : "text-destructive"
                )}>
                  {form.nps_score >= 9 ? "داعم قوي 💚" : form.nps_score >= 7 ? "محايد" : "غير راضٍ"}
                </p>
              )}
            </div>

            {/* Section 8: Notes */}
            <div className="form-container space-y-3">
              <div className="flex items-center gap-2">
                <span className="section-number">8</span>
                <span className="section-title">الملاحظات والاقتراحات</span>
              </div>
              <Textarea
                value={form.suggestions}
                onChange={e => setForm({ ...form, suggestions: e.target.value })}
                rows={4}
                placeholder="هل لديك أي ملاحظات أو اقتراحات لتحسين تجربة الزيارة أو برامج الجمعية؟"
                maxLength={1000}
              />
            </div>

            {/* Submit */}
            <div className="dialog-footer">
              <Button variant="outline" onClick={() => { setShowForm(false); setEditingFeedback(null) }}>إلغاء</Button>
              <Button
                onClick={handleSubmit}
                disabled={!form.visit_id || form.overall_rating === 0 || createFeedback.isPending}
                className="btn-brand-submit gap-2 px-8"
                size="lg"
              >
                {createFeedback.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                {editingFeedback ? "حفظ التعديلات" : "إرسال التقييم"}
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* ========== DETAIL SHEET ========== */}
      <Sheet open={!!showDetail} onOpenChange={o => !o && setShowDetail(null)}>
        <SheetContent side="left" className="w-full sm:max-w-lg overflow-y-auto">
          {showDetail && (
            <div className="space-y-4 pt-4">
              <SheetHeader>
                <SheetTitle className="dialog-header-brand">
                  <Eye className="h-5 w-5" />
                  تفاصيل التقييم - {showDetail.feedback_number}
                </SheetTitle>
              </SheetHeader>

              <Card>
                <CardContent className="p-4 space-y-1">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center">
                      <Star className="h-5 w-5 text-secondary" />
                    </div>
                    <div>
                      <h3 className="font-bold">{getFeedbackVisitorName(showDetail)}</h3>
                      <p className="text-xs text-muted-foreground">{getFeedbackVisitDate(showDetail)}</p>
                    </div>
                    <div className="ms-auto flex gap-0.5">
                      {[1,2,3,4,5].map(i => (
                        <Star key={i} className={cn("h-4 w-4", i <= showDetail.overall_rating ? "fill-secondary text-secondary" : "text-muted-foreground/20")} />
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" className="gap-1.5 text-xs" onClick={() => { setShowDetail(null); handleEdit(showDetail) }}>
                      <Pencil className="h-3 w-3" /> تعديل
                    </Button>
                    <Button size="sm" variant="outline" className="gap-1.5 text-xs" onClick={() => copyLink(showDetail.visit_id)}>
                      <Link2 className="h-3 w-3" /> نسخ الرابط
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <div className="space-y-3">
                {[
                  { label: "الاستقبال", value: showDetail.reception_rating },
                  { label: "العرض التعريفي", value: showDetail.presentation_rating },
                  { label: "التنظيم", value: showDetail.organization_rating },
                  { label: "البرامج", value: showDetail.programs_rating },
                  { label: "الفريق", value: showDetail.team_rating },
                  { label: "المرافق", value: (showDetail as any).facility_rating || 0 },
                  { label: "التواصل", value: (showDetail as any).communication_rating || 0 },
                ].map(item => (
                  <div key={item.label} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span>{item.label}</span>
                      <span className="font-bold">{item.value}/5</span>
                    </div>
                    <Progress value={(item.value / 5) * 100} className="h-1.5" />
                  </div>
                ))}
              </div>

              {(showDetail as any).best_aspect_choice && (
                <div className="p-3 rounded-lg bg-secondary/5 border border-secondary/20">
                  <p className="text-xs text-muted-foreground mb-1">أكثر ما أعجب الزائر:</p>
                  <p className="text-sm font-medium">{(showDetail as any).best_aspect_choice}</p>
                </div>
              )}

              {((showDetail as any).interest_areas || []).length > 0 && (
                <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
                  <p className="text-xs text-muted-foreground mb-2">مجالات الاهتمام:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {((showDetail as any).interest_areas || []).map((a: string) => (
                      <Badge key={a} variant="secondary" className="text-xs">{interestLabels[a] || a}</Badge>
                    ))}
                  </div>
                </div>
              )}

              {(showDetail as any).support_likelihood && (
                <div className="p-3 rounded-lg bg-muted/50 border border-border/50">
                  <p className="text-xs text-muted-foreground mb-1">احتمالية الدعم:</p>
                  <p className="text-sm font-medium">
                    {supportLevels.find(l => l.value === (showDetail as any).support_likelihood)?.label || (showDetail as any).support_likelihood}
                  </p>
                </div>
              )}

              {(showDetail as any).nps_score != null && (
                <div className="p-3 rounded-lg bg-muted/50 border border-border/50">
                  <p className="text-xs text-muted-foreground mb-1">مؤشر التوصية NPS:</p>
                  <p className={cn("text-lg font-bold",
                    (showDetail as any).nps_score >= 9 ? "text-primary" :
                    (showDetail as any).nps_score >= 7 ? "text-secondary" : "text-destructive"
                  )}>{(showDetail as any).nps_score}/10</p>
                </div>
              )}

              {showDetail.suggestions && (
                <div className="p-3 rounded-lg bg-muted/50 border border-border/50">
                  <p className="text-xs text-muted-foreground mb-1">اقتراحات:</p>
                  <p className="text-sm">{showDetail.suggestions}</p>
                </div>
              )}
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* ========== SEND DIALOG ========== */}
      <Dialog open={showSendDialog} onOpenChange={setShowSendDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="dialog-header-brand">
              <Send className="h-5 w-5" /> إرسال رابط التقييم
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>اختر الزيارة</Label>
              <Select value={sendVisitId} onValueChange={setSendVisitId}>
                <SelectTrigger><SelectValue placeholder="اختر زيارة مكتملة" /></SelectTrigger>
                <SelectContent>
                  {completedVisitors.map(v => (
                    <SelectItem key={v.id} value={v.id}>{v.name} - {v.visit_date}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {sendVisitId && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50 border">
                  <Link2 className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  <Input value={getEvalLink(sendVisitId)} readOnly className="text-xs border-0 bg-transparent p-0 h-auto" dir="ltr" />
                  <Button size="sm" variant="ghost" onClick={() => copyLink(sendVisitId)} className="h-7 px-2">
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" onClick={() => copyLink(sendVisitId)} className="gap-2">
                    <Copy className="h-4 w-4" /> نسخ الرابط
                  </Button>
                  <Button className="gap-2 bg-primary hover:bg-primary/90" onClick={() => {
                    const visitor = completedVisitors.find(v => v.id === sendVisitId)
                    sendWhatsApp(sendVisitId, visitor?.phone, visitor?.name)
                  }}>
                    <Phone className="h-4 w-4" /> WhatsApp
                  </Button>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* ========== DELETE CONFIRM ========== */}
      <Dialog open={!!deleteConfirm} onOpenChange={o => !o && setDeleteConfirm(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2">
              <Trash2 className="h-5 w-5" /> تأكيد الحذف
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">هل أنت متأكد من حذف هذا التقييم؟ لا يمكن التراجع عن هذا الإجراء.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirm(null)}>إلغاء</Button>
            <Button variant="destructive" onClick={() => deleteConfirm && handleDelete(deleteConfirm)} disabled={deleting} className="gap-2">
              {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              حذف
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ========== AI PANEL ========== */}
      {aiStats && <VisitorAIPanel stats={aiStats} />}
    </Layout>
  )
}
