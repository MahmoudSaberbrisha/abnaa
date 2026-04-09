import { useState, useEffect } from "react"
import { useParams } from "react-router-dom"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Progress } from "@/components/ui/progress"
import { Star, CheckCircle, Send, Loader2, Heart, Handshake, Users, MessageCircle, Eye } from "lucide-react"
import { cn } from "@/lib/utils"
import { supabase } from "@/integrations/supabase/client"
import abnaLogo from "@/assets/abna-logo.png"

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
  { value: "very_high", label: "مرتفعة جداً" },
  { value: "high", label: "مرتفعة" },
  { value: "medium", label: "متوسطة" },
  { value: "low", label: "منخفضة" },
]

function StarRating({ value, onChange, size = "lg" }: { value: number; onChange: (v: number) => void; size?: string }) {
  const labels = ["", "ضعيف", "مقبول", "جيد", "ممتاز", "متميز"]
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex gap-1">
        {[1,2,3,4,5].map(i => (
          <button key={i} type="button" onClick={() => onChange(i)} className="focus:outline-none transition-transform hover:scale-110">
            <Star className={cn("h-10 w-10 transition-colors", i <= value ? "fill-yellow-400 text-yellow-400" : "text-gray-300 hover:text-yellow-200")} />
          </button>
        ))}
      </div>
      {value > 0 && <span className="text-sm font-medium text-yellow-600">{labels[value]}</span>}
    </div>
  )
}

function SmallStarRating({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 border-b border-gray-100 last:border-0">
      <Label className="text-sm flex-1">{label}</Label>
      <div className="flex gap-0.5">
        {[1,2,3,4,5].map(i => (
          <button key={i} type="button" onClick={() => onChange(i)} className="focus:outline-none">
            <Star className={cn("h-5 w-5 transition-colors", i <= value ? "fill-yellow-400 text-yellow-400" : "text-gray-300 hover:text-yellow-200")} />
          </button>
        ))}
      </div>
    </div>
  )
}

export default function PublicEvaluation() {
  const { visitId } = useParams()
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [visitInfo, setVisitInfo] = useState<any>(null)
  const [loadError, setLoadError] = useState("")
  const [alreadySubmitted, setAlreadySubmitted] = useState(false)

  const [form, setForm] = useState({
    overall_rating: 0, reception_rating: 0, organization_rating: 0,
    presentation_rating: 0, programs_rating: 0, team_rating: 0,
    facility_rating: 0, communication_rating: 0,
    best_aspect_choice: "", interest_areas: [] as string[],
    support_likelihood: "", nps_score: -1, suggestions: "",
  })

  useEffect(() => {
    if (!visitId) return
    // Check visit exists and if feedback already submitted
    Promise.all([
      supabase.from("visits").select("*, visitor:visitors(name, organization)").eq("id", visitId).maybeSingle(),
      supabase.from("visit_feedback").select("id", { count: "exact", head: true }).eq("visit_id", visitId),
    ]).then(([visitRes, feedbackRes]) => {
      if (visitRes.error || !visitRes.data) setLoadError("لم يتم العثور على الزيارة")
      else setVisitInfo(visitRes.data)
      if ((feedbackRes.count || 0) > 0) setAlreadySubmitted(true)
    })
  }, [visitId])

  const toggleInterest = (id: string) => {
    setForm(prev => ({
      ...prev,
      interest_areas: prev.interest_areas.includes(id)
        ? prev.interest_areas.filter(a => a !== id)
        : [...prev.interest_areas, id]
    }))
  }

  const progress = (() => {
    let filled = 0
    if (form.overall_rating > 0) filled++
    if (form.reception_rating > 0 || form.organization_rating > 0) filled++
    if (form.best_aspect_choice) filled++
    if (form.interest_areas.length > 0) filled++
    if (form.nps_score >= 0) filled++
    if (form.support_likelihood) filled++
    return Math.round((filled / 6) * 100)
  })()

  const handleSubmit = async () => {
    if (!visitId || form.overall_rating === 0) return
    setSubmitting(true)
    try {
      const { count } = await supabase.from("visit_feedback").select("*", { count: "exact", head: true })
      const feedbackNumber = `تق-${String((count || 0) + 1).padStart(4, "0")}`
      const { error } = await supabase.from("visit_feedback").insert({
        feedback_number: feedbackNumber,
        visit_id: visitId,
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
        status: "مقدم",
        submitted_at: new Date().toISOString(),
      } as any)
      if (error) throw error
      setSubmitted(true)
    } catch (e: any) {
      console.error(e)
    } finally {
      setSubmitting(false)
    }
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-green-50 to-white flex items-center justify-center p-4" dir="rtl">
        <Card className="max-w-md w-full text-center p-8">
          <p className="text-lg text-red-600">{loadError}</p>
        </Card>
      </div>
    )
  }

  if (alreadySubmitted || submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-green-50 to-white flex items-center justify-center p-4" dir="rtl">
        <Card className="max-w-md w-full text-center p-8 space-y-4">
          <CheckCircle className="h-16 w-16 text-green-600 mx-auto" />
          <h2 className="text-2xl font-bold text-green-700">
            {alreadySubmitted && !submitted ? "تم تقديم التقييم مسبقاً" : "نشكرك على مشاركتك تقييمك"}
          </h2>
          <p className="text-gray-600">
            {alreadySubmitted && !submitted
              ? "لقد تم تقييم هذه الزيارة بالفعل. لا يمكن تقديم أكثر من تقييم واحد لنفس الزيارة."
              : "ملاحظاتك تساعدنا في تطوير خدماتنا لخدمة الأيتام بشكل أفضل."}
          </p>
          <div className="pt-4">
            <img src={abnaLogo} alt="جمعية أبناء" className="h-12 mx-auto opacity-60" />
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 via-white to-green-50/30" dir="rtl">
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">

        {/* Header */}
        <div className="text-center space-y-3">
          <img src={abnaLogo} alt="جمعية أبناء" className="h-16 mx-auto" />
          <h1 className="text-2xl font-bold text-green-800">تقييم زيارتك للجمعية</h1>
          <p className="text-sm text-gray-600 max-w-md mx-auto">
            شكرًا لزيارتك <strong>جمعية أبناء لرعاية الأيتام</strong>. نأمل أن تكون زيارتك تجربة مميزة ومُلهمة.
            نقدر مشاركتك لتقييمك لمساعدتنا في تطوير خدماتنا وبرامجنا.
          </p>
          {visitInfo && (
            <div className="inline-flex items-center gap-2 bg-green-100 text-green-800 rounded-full px-4 py-1.5 text-sm">
              <span>{(visitInfo.visitor as any)?.name}</span>
              {(visitInfo.visitor as any)?.organization && <span>• {(visitInfo.visitor as any).organization}</span>}
            </div>
          )}
        </div>

        {/* Progress */}
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-gray-500">
            <span>تقدم التقييم</span>
            <span>{progress}%</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        {/* 1: Overall Rating */}
        <Card className="shadow-sm border-green-100">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-green-600 text-white text-sm font-bold flex items-center justify-center">1</span>
              <h3 className="font-bold">التقييم العام للزيارة</h3>
            </div>
            <p className="text-sm text-gray-500">كيف تقيم تجربتك بشكل عام أثناء زيارتك للجمعية؟</p>
            <StarRating value={form.overall_rating} onChange={v => setForm({ ...form, overall_rating: v })} />
          </CardContent>
        </Card>

        {/* 2: Best Aspect */}
        <Card className="shadow-sm border-yellow-100">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-yellow-500 text-white text-sm font-bold flex items-center justify-center">2</span>
              <h3 className="font-bold">أكثر ما أعجبك في الزيارة</h3>
            </div>
            <p className="text-sm text-gray-500">أي جانب من الزيارة كان الأكثر تأثيرًا بالنسبة لك؟</p>
            <RadioGroup value={form.best_aspect_choice} onValueChange={v => setForm({ ...form, best_aspect_choice: v })} className="space-y-2">
              {bestAspectOptions.map(opt => (
                <div key={opt} className="flex items-center gap-3 p-3 rounded-lg border hover:border-green-300 hover:bg-green-50/50 transition-all cursor-pointer" onClick={() => setForm({ ...form, best_aspect_choice: opt })}>
                  <RadioGroupItem value={opt} id={`pub-${opt}`} />
                  <Label htmlFor={`pub-${opt}`} className="cursor-pointer flex-1">{opt}</Label>
                </div>
              ))}
            </RadioGroup>
          </CardContent>
        </Card>

        {/* 3: Detailed Ratings */}
        <Card className="shadow-sm border-green-100">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-green-600 text-white text-sm font-bold flex items-center justify-center">3</span>
              <h3 className="font-bold">تقييم عناصر الزيارة</h3>
            </div>
            <p className="text-sm text-gray-500">كيف تقيم الجوانب التالية من زيارتك؟</p>
            <div className="space-y-1">
              <SmallStarRating label="حسن الاستقبال والترحيب" value={form.reception_rating} onChange={v => setForm({ ...form, reception_rating: v })} />
              <SmallStarRating label="وضوح العرض التعريفي بالجمعية" value={form.presentation_rating} onChange={v => setForm({ ...form, presentation_rating: v })} />
              <SmallStarRating label="تنظيم الزيارة والجولة" value={form.organization_rating} onChange={v => setForm({ ...form, organization_rating: v })} />
              <SmallStarRating label="وضوح البرامج والمشاريع" value={form.programs_rating} onChange={v => setForm({ ...form, programs_rating: v })} />
              <SmallStarRating label="احترافية فريق العمل" value={form.team_rating} onChange={v => setForm({ ...form, team_rating: v })} />
              <SmallStarRating label="بيئة ومرافق الجمعية" value={form.facility_rating} onChange={v => setForm({ ...form, facility_rating: v })} />
              <SmallStarRating label="سهولة التواصل مع الجمعية" value={form.communication_rating} onChange={v => setForm({ ...form, communication_rating: v })} />
            </div>
          </CardContent>
        </Card>

        {/* 4: Interest Areas */}
        <Card className="shadow-sm border-yellow-100">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-yellow-500 text-white text-sm font-bold flex items-center justify-center">4</span>
              <h3 className="font-bold">مستوى اهتمام الزائر</h3>
            </div>
            <p className="text-sm text-gray-500">بعد زيارتك للجمعية، ما أكثر ما قد تهتم به مستقبلاً؟</p>
            <div className="grid grid-cols-1 gap-2">
              {interestOptions.map(opt => (
                <div key={opt.id}
                  className={cn("flex items-center gap-3 p-3 rounded-lg border transition-all cursor-pointer",
                    form.interest_areas.includes(opt.id) ? "border-green-400 bg-green-50" : "hover:border-green-200"
                  )}
                  onClick={() => toggleInterest(opt.id)}
                >
                  <Checkbox checked={form.interest_areas.includes(opt.id)} onCheckedChange={() => toggleInterest(opt.id)} />
                  <opt.icon className="h-4 w-4 text-gray-500" />
                  <span className="text-sm">{opt.label}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* 5: Support Likelihood */}
        <Card className="shadow-sm border-green-100">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-green-600 text-white text-sm font-bold flex items-center justify-center">5</span>
              <h3 className="font-bold">احتمالية دعم الجمعية</h3>
            </div>
            <p className="text-sm text-gray-500">ما مدى احتمالية دعمك للجمعية مستقبلاً؟</p>
            <div className="grid grid-cols-2 gap-3">
              {supportLevels.map(level => (
                <button key={level.value} type="button" onClick={() => setForm({ ...form, support_likelihood: level.value })}
                  className={cn("p-3 rounded-lg border text-sm font-medium transition-all",
                    form.support_likelihood === level.value ? "bg-green-600 text-white border-green-600 shadow-md" : "border-gray-200 hover:border-green-300"
                  )}>
                  {level.label}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* 6: NPS */}
        <Card className="shadow-sm border-yellow-100">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-yellow-500 text-white text-sm font-bold flex items-center justify-center">6</span>
              <h3 className="font-bold">توصية الجمعية للآخرين</h3>
            </div>
            <p className="text-sm text-gray-500">ما مدى احتمالية أن توصي الآخرين بزيارة أو دعم الجمعية؟</p>
            <div className="flex gap-1">
              {Array.from({ length: 11 }, (_, i) => i).map(n => (
                <button key={n} type="button" onClick={() => setForm({ ...form, nps_score: n })}
                  className={cn("flex-1 h-11 rounded-lg text-xs font-bold transition-all border",
                    n === form.nps_score ? "ring-2 ring-offset-1" : "",
                    n <= 6 ? (n === form.nps_score ? "bg-red-500 text-white ring-red-500" : "bg-red-50 text-red-600 border-red-200 hover:bg-red-100") :
                    n <= 8 ? (n === form.nps_score ? "bg-yellow-500 text-white ring-yellow-500" : "bg-yellow-50 text-yellow-600 border-yellow-200 hover:bg-yellow-100") :
                    (n === form.nps_score ? "bg-green-600 text-white ring-green-600" : "bg-green-50 text-green-600 border-green-200 hover:bg-green-100")
                  )}>
                  {n}
                </button>
              ))}
            </div>
            <div className="flex justify-between text-xs text-gray-400">
              <span>غير محتمل إطلاقاً</span>
              <span>محتمل جداً</span>
            </div>
            {form.nps_score >= 0 && (
              <p className={cn("text-center text-sm font-medium",
                form.nps_score >= 9 ? "text-green-600" : form.nps_score >= 7 ? "text-yellow-600" : "text-red-600"
              )}>
                {form.nps_score >= 9 ? "داعم قوي 💚" : form.nps_score >= 7 ? "محايد" : "غير راضٍ"}
              </p>
            )}
          </CardContent>
        </Card>

        {/* 7: Suggestions */}
        <Card className="shadow-sm border-green-100">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-green-600 text-white text-sm font-bold flex items-center justify-center">7</span>
              <h3 className="font-bold">الملاحظات والاقتراحات</h3>
            </div>
            <Textarea
              value={form.suggestions}
              onChange={e => setForm({ ...form, suggestions: e.target.value })}
              rows={4}
              placeholder="هل لديك أي ملاحظات أو اقتراحات لتحسين تجربة الزيارة أو برامج الجمعية؟"
              className="resize-none"
              maxLength={1000}
            />
          </CardContent>
        </Card>

        {/* Submit */}
        <div className="text-center pb-8">
          <Button
            onClick={handleSubmit}
            disabled={form.overall_rating === 0 || submitting}
            size="lg"
            className="bg-green-600 hover:bg-green-700 text-white px-12 py-6 text-lg rounded-xl shadow-lg gap-3"
          >
            {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
            إرسال التقييم
          </Button>
          <p className="text-xs text-gray-400 mt-3">تقييمك سري وسيتم استخدامه لتحسين خدماتنا فقط</p>
        </div>

      </div>
    </div>
  )
}
