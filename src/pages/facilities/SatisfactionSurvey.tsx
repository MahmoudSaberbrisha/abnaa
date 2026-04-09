import { useState, useMemo, useCallback, useEffect } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { StatCard } from "@/components/StatCard"
import { Star, MessageSquare, ThumbsUp, ThumbsDown, Brain, Sparkles, BarChart3, Target, TrendingUp, TrendingDown, Filter, Send, Loader2, AlertTriangle, CheckCircle2 } from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import { motion, AnimatePresence } from "framer-motion"
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, BarChart, Bar, PieChart, Pie, Cell } from "recharts"
import { useSatisfactionSurveys, useAddSatisfactionSurvey, useUpdateSatisfactionSurvey } from "@/hooks/useFacilitiesData"

interface Survey {
  id: string
  respondent: string
  facility: string
  department?: string
  date: string
  cleaning: number
  maintenance: number
  hospitality: number
  security: number
  response: number
  overall_experience?: number
  recommend?: boolean
  comment?: string
  priority?: "عالية" | "متوسطة" | "منخفضة"
  status: "جديد" | "قيد المعالجة" | "مغلق"
  aiSentiment?: "إيجابي" | "سلبي" | "محايد"
}

function mapDbToSurvey(r: any): Survey {
  return {
    id: r.id,
    respondent: r.respondent || "",
    facility: r.facility || "",
    department: r.department || undefined,
    date: r.date || r.created_at?.substring(0, 10) || "",
    cleaning: r.cleaning ?? 0,
    maintenance: r.maintenance ?? 0,
    hospitality: r.hospitality ?? 0,
    security: r.security ?? 0,
    response: r.response ?? 0,
    overall_experience: r.overall_experience ?? undefined,
    recommend: r.recommend ?? undefined,
    comment: r.comment || undefined,
    priority: r.priority || undefined,
    status: r.status || "جديد",
    aiSentiment: r.ai_sentiment || undefined,
  }
}

const axes = ["cleaning", "maintenance", "hospitality", "security", "response"] as const
const axisLabels: Record<string, string> = { cleaning: "النظافة", maintenance: "الصيانة", hospitality: "الضيافة", security: "الأمن", response: "الاستجابة" }
const PIE_COLORS = ["hsl(88, 50%, 53%)", "hsl(45, 93%, 47%)", "hsl(0, 84%, 60%)"]

export default function SatisfactionSurvey() {
  const surveysQuery = useSatisfactionSurveys()
  const addSurvey = useAddSatisfactionSurvey()
  const updateSurvey = useUpdateSatisfactionSurvey()
  const dbSurveys = useMemo(() => (surveysQuery.data || []).map(mapDbToSurvey), [surveysQuery.data])
  const [surveys, setSurveys] = useState<Survey[]>([])
  useEffect(() => { if (dbSurveys.length > 0) setSurveys(dbSurveys) }, [dbSurveys])
  const [activeTab, setActiveTab] = useState("results")
  const [ratings, setRatings] = useState<Record<string, number>>({ cleaning: 0, maintenance: 0, hospitality: 0, security: 0, response: 0 })
  const [filterFacility, setFilterFacility] = useState("all")
  const [aiOpen, setAiOpen] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [aiQuestion, setAiQuestion] = useState("")
  const [aiType, setAiType] = useState<"analyze" | "sentiment" | "benchmark">("analyze")

  const filtered = useMemo(() => filterFacility === "all" ? surveys : surveys.filter(s => s.facility === filterFacility), [surveys, filterFacility])

  const stats = useMemo(() => {
    const s = filtered
    const avgOverall = s.reduce((sum, sv) => sum + axes.reduce((a, ax) => a + sv[ax], 0) / 5, 0) / s.length
    const positive = s.filter(sv => axes.reduce((a, ax) => a + sv[ax], 0) / 5 >= 4).length
    const negative = s.filter(sv => axes.reduce((a, ax) => a + sv[ax], 0) / 5 < 3).length
    const pending = s.filter(sv => sv.status !== "مغلق" && sv.comment).length
    const promoters = s.filter(sv => sv.recommend === true).length
    const detractors = s.filter(sv => sv.recommend === false).length
    const nps = Math.round(((promoters - detractors) / s.length) * 100)
    const csat = Math.round((positive / s.length) * 100)
    const withComments = s.filter(sv => sv.comment).length
    const highPriority = s.filter(sv => sv.priority === "عالية" && sv.status !== "مغلق").length
    return { avgOverall: avgOverall.toFixed(1), positive, negative, pending, total: s.length, nps, csat, withComments, highPriority, promoters, detractors }
  }, [filtered])

  const radarData = useMemo(() => {
    return axes.map(ax => ({
      axis: axisLabels[ax],
      المعدل: parseFloat((filtered.reduce((s, sv) => s + sv[ax], 0) / filtered.length).toFixed(1)),
    }))
  }, [filtered])

  const trendData = useMemo(() => {
    const months = [...new Set(surveys.map(s => s.date.substring(0, 7)))].sort()
    return months.map(m => {
      const ms = surveys.filter(s => s.date.startsWith(m))
      const avg = ms.reduce((s, sv) => s + axes.reduce((a, ax) => a + sv[ax], 0) / 5, 0) / ms.length
      return { month: m, الرضا: parseFloat(avg.toFixed(1)) }
    })
  }, [surveys])

  const facilityCompare = useMemo(() => {
    const facilities = [...new Set(surveys.map(s => s.facility))]
    return facilities.map(f => {
      const fs = surveys.filter(s => s.facility === f)
      const avg = fs.reduce((s, sv) => s + axes.reduce((a, ax) => a + sv[ax], 0) / 5, 0) / fs.length
      return { facility: f, المعدل: parseFloat(avg.toFixed(1)), عدد: fs.length }
    })
  }, [surveys])

  const sentimentData = useMemo(() => {
    const pos = surveys.filter(s => s.aiSentiment === "إيجابي").length
    const neg = surveys.filter(s => s.aiSentiment === "سلبي").length
    const neu = surveys.filter(s => s.aiSentiment === "محايد" || !s.aiSentiment).length
    return [
      { name: "إيجابي", value: pos },
      { name: "محايد", value: neu },
      { name: "سلبي", value: neg },
    ]
  }, [surveys])

  const axisCompare = useMemo(() => {
    return axes.map(ax => ({
      name: axisLabels[ax],
      المعدل: parseFloat((filtered.reduce((s, sv) => s + sv[ax], 0) / filtered.length).toFixed(1)),
      الهدف: 4.0,
    }))
  }, [filtered])

  const runAI = useCallback(async (type: string, question?: string) => {
    setAiLoading(true)
    setAiResult("")
    setAiOpen(true)
    try {
      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/satisfaction-ai`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ surveys: filtered, type, question }),
      })
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({ error: "خطأ غير معروف" }))
        toast.error(err.error || "خطأ في الذكاء الاصطناعي")
        setAiLoading(false)
        return
      }
      const reader = resp.body?.getReader()
      if (!reader) return
      const decoder = new TextDecoder()
      let buffer = ""
      let result = ""
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        let idx: number
        while ((idx = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, idx)
          buffer = buffer.slice(idx + 1)
          if (line.endsWith("\r")) line = line.slice(0, -1)
          if (!line.startsWith("data: ")) continue
          const json = line.slice(6).trim()
          if (json === "[DONE]") break
          try {
            const parsed = JSON.parse(json)
            const content = parsed.choices?.[0]?.delta?.content
            if (content) { result += content; setAiResult(result) }
          } catch { buffer = line + "\n" + buffer; break }
        }
      }
    } catch (e) {
      toast.error("خطأ في الاتصال بالذكاء الاصطناعي")
    }
    setAiLoading(false)
  }, [filtered])

  const renderStars = (count: number, onClick?: (n: number) => void) => (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map(n => (
        <Star key={n} className={cn("h-5 w-5 transition-colors", onClick ? "cursor-pointer hover:scale-110" : "", n <= count ? "text-warning fill-warning" : "text-muted")} onClick={() => onClick?.(n)} />
      ))}
    </div>
  )

  const getSentimentBadge = (s?: string) => {
    if (s === "إيجابي") return <Badge className="bg-success/10 text-success border-success/20 text-[10px]">إيجابي</Badge>
    if (s === "سلبي") return <Badge className="bg-destructive/10 text-destructive border-destructive/20 text-[10px]">سلبي</Badge>
    return <Badge variant="secondary" className="text-[10px]">محايد</Badge>
  }

  return (
    <Layout title="رضا المستفيدين" subtitle="استبيانات قياس رضا المستفيدين عن الخدمات التشغيلية وفق أفضل الممارسات العالمية">
      <div className="space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard title="معدل الرضا (CSAT)" value={`${stats.csat}%`} icon={Star} variant="green"
            trend={{ value: stats.csat >= 80 ? "ممتاز" : stats.csat >= 60 ? "جيد" : "يحتاج تحسين", isPositive: stats.csat >= 70 }} />
          <StatCard title="صافي الترويج (NPS)" value={stats.nps} icon={TrendingUp} variant="blue"
            trend={{ value: stats.nps >= 50 ? "ممتاز" : stats.nps >= 0 ? "مقبول" : "سلبي", isPositive: stats.nps >= 0 }} />
          <StatCard title="تقييمات إيجابية" value={stats.positive} icon={ThumbsUp} variant="green"
            subStats={[{ label: "من إجمالي", value: stats.total }]} />
          <StatCard title="ملاحظات عالية الأولوية" value={stats.highPriority} icon={AlertTriangle} variant="peach"
            trend={stats.highPriority > 0 ? { value: "تتطلب إجراء فوري", isPositive: false } : undefined} />
          <StatCard title="قيد المعالجة" value={stats.pending} icon={MessageSquare} variant="yellow" />
        </div>

        {/* Filter + AI Button */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <Select value={filterFacility} onValueChange={setFilterFacility}>
              <SelectTrigger className="w-48 h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع المرافق</SelectItem>
                <SelectItem value="المبنى الرئيسي">المبنى الرئيسي</SelectItem>
                <SelectItem value="مبنى الإدارة">مبنى الإدارة</SelectItem>
                <SelectItem value="المستودعات">المستودعات</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" className="gap-1.5" onClick={() => { setAiType("analyze"); runAI("analyze") }}>
              <Brain className="h-4 w-4" /> تحليل ذكي
            </Button>
            <Button size="sm" variant="outline" className="gap-1.5" onClick={() => { setAiType("sentiment"); runAI("sentiment") }}>
              <Sparkles className="h-4 w-4" /> تحليل المشاعر
            </Button>
            <Button size="sm" variant="outline" className="gap-1.5" onClick={() => { setAiType("benchmark"); runAI("benchmark") }}>
              <Target className="h-4 w-4" /> مقارنة معيارية
            </Button>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
          <TabsList className="bg-muted/50 p-1 rounded-xl">
            <TabsTrigger value="results" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-4 text-sm">النتائج والتحليل</TabsTrigger>
            <TabsTrigger value="compare" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-4 text-sm">المقارنة والمعايير</TabsTrigger>
            <TabsTrigger value="surveys" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-4 text-sm">الاستبيانات ({surveys.length})</TabsTrigger>
            <TabsTrigger value="new" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-4 text-sm">تعبئة استبيان</TabsTrigger>
          </TabsList>

          {/* Results Tab */}
          <TabsContent value="results" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="shadow-elegant">
                <CardHeader><CardTitle className="text-base flex items-center gap-2"><BarChart3 className="h-4 w-4" /> تحليل المحاور (SERVQUAL)</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart data={radarData}>
                        <PolarGrid />
                        <PolarAngleAxis dataKey="axis" tick={{ fontSize: 12 }} />
                        <PolarRadiusAxis domain={[0, 5]} />
                        <Radar name="المعدل" dataKey="المعدل" stroke="hsl(88, 50%, 53%)" fill="hsl(88, 50%, 53%)" fillOpacity={0.3} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-elegant">
                <CardHeader><CardTitle className="text-base flex items-center gap-2"><TrendingUp className="h-4 w-4" /> اتجاه الرضا (Trend Analysis)</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={trendData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                        <YAxis domain={[0, 5]} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Line type="monotone" dataKey="الرضا" stroke="hsl(88, 50%, 53%)" strokeWidth={3} dot={{ r: 5 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Axis detail cards */}
            <Card className="shadow-elegant">
              <CardHeader><CardTitle className="text-base">تفصيل المحاور مقابل الأهداف</CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
                  {radarData.map(d => {
                    const target = 4.0
                    const gap = d.المعدل - target
                    return (
                      <motion.div key={d.axis} whileHover={{ scale: 1.03 }} className="text-center p-4 rounded-xl border bg-card space-y-2">
                        <p className="text-sm font-bold">{d.axis}</p>
                        <p className={cn("text-3xl font-bold", d.المعدل >= 4 ? "text-success" : d.المعدل >= 3 ? "text-warning" : "text-destructive")}>{d.المعدل}</p>
                        {renderStars(Math.round(d.المعدل))}
                        <div className="flex items-center justify-center gap-1 text-xs">
                          {gap >= 0 ? <TrendingUp className="h-3 w-3 text-success" /> : <TrendingDown className="h-3 w-3 text-destructive" />}
                          <span className={gap >= 0 ? "text-success" : "text-destructive"}>{gap >= 0 ? "+" : ""}{gap.toFixed(1)} عن الهدف</span>
                        </div>
                      </motion.div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Compare Tab */}
          <TabsContent value="compare" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="shadow-elegant">
                <CardHeader><CardTitle className="text-base">مقارنة المرافق</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={facilityCompare}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="facility" tick={{ fontSize: 11 }} />
                        <YAxis domain={[0, 5]} />
                        <Tooltip />
                        <Bar dataKey="المعدل" fill="hsl(88, 50%, 53%)" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-elegant">
                <CardHeader><CardTitle className="text-base">توزيع المشاعر (Sentiment)</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={sentimentData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={4} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                          {sentimentData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card className="shadow-elegant">
              <CardHeader><CardTitle className="text-base">الأداء مقابل الأهداف (Gap Analysis)</CardTitle></CardHeader>
              <CardContent>
                <div className="h-[280px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={axisCompare} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" domain={[0, 5]} />
                      <YAxis type="category" dataKey="name" tick={{ fontSize: 12 }} width={70} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="المعدل" fill="hsl(88, 50%, 53%)" radius={[0, 6, 6, 0]} />
                      <Bar dataKey="الهدف" fill="hsl(45, 93%, 47%)" radius={[0, 6, 6, 0]} opacity={0.5} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Benchmarks reference */}
            <Card className="shadow-elegant">
              <CardHeader><CardTitle className="text-base">المعايير المرجعية الدولية</CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[
                    { label: "CSAT (رضا العملاء)", current: stats.csat, target: 80, unit: "%", ref: "ISO 10004" },
                    { label: "NPS (صافي الترويج)", current: stats.nps, target: 50, unit: "", ref: "Bain & Company" },
                    { label: "معدل الاستجابة", current: Math.round((stats.withComments / stats.total) * 100), target: 70, unit: "%", ref: "IFMA Best Practice" },
                  ].map(b => (
                    <div key={b.label} className="p-4 rounded-xl border bg-card space-y-3">
                      <div className="flex justify-between items-start">
                        <Badge variant="secondary" className="text-[10px]">{b.ref}</Badge>
                        <p className="text-sm font-bold">{b.label}</p>
                      </div>
                      <div className="flex items-end gap-2 justify-end">
                        <span className="text-xs text-muted-foreground">الهدف: {b.target}{b.unit}</span>
                        <span className={cn("text-2xl font-bold", b.current >= b.target ? "text-success" : "text-warning")}>{b.current}{b.unit}</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div className={cn("h-2 rounded-full transition-all", b.current >= b.target ? "bg-success" : "bg-warning")} style={{ width: `${Math.min((b.current / b.target) * 100, 100)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Surveys Tab */}
          <TabsContent value="surveys" className="space-y-4">
            <Card className="shadow-elegant">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">المستفيد</TableHead>
                      <TableHead className="text-right">المرفق</TableHead>
                      <TableHead className="text-right">التاريخ</TableHead>
                      <TableHead className="text-right">المعدل</TableHead>
                      <TableHead className="text-right">المشاعر</TableHead>
                      <TableHead className="text-right">الأولوية</TableHead>
                      <TableHead className="text-right">ملاحظات</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                      <TableHead className="text-right">إجراء</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map(sv => {
                      const avg = (axes.reduce((a, ax) => a + sv[ax], 0) / 5).toFixed(1)
                      return (
                        <TableRow key={sv.id} className={sv.priority === "عالية" && sv.status === "جديد" ? "bg-destructive/5" : ""}>
                          <TableCell className="font-medium text-sm">{sv.respondent}</TableCell>
                          <TableCell className="text-xs">{sv.facility}</TableCell>
                          <TableCell className="font-mono text-xs">{sv.date}</TableCell>
                          <TableCell>
                            <span className={cn("font-bold", parseFloat(avg) >= 4 ? "text-success" : parseFloat(avg) >= 3 ? "text-warning" : "text-destructive")}>{avg}</span>
                          </TableCell>
                          <TableCell>{getSentimentBadge(sv.aiSentiment)}</TableCell>
                          <TableCell>
                            {sv.priority && (
                              <Badge variant={sv.priority === "عالية" ? "destructive" : sv.priority === "متوسطة" ? "secondary" : "outline"} className="text-[10px]">{sv.priority}</Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-xs max-w-[200px] truncate">{sv.comment || "-"}</TableCell>
                          <TableCell>
                            <Badge variant={sv.status === "مغلق" ? "outline" : sv.status === "جديد" ? "destructive" : "secondary"}>{sv.status}</Badge>
                          </TableCell>
                          <TableCell>
                            {sv.status === "جديد" && sv.comment && (
                              <Button size="sm" variant="outline" className="h-7 text-[10px]" onClick={() => {
                                updateSurvey.mutate({ id: sv.id, status: "قيد المعالجة" })
                              }}>معالجة</Button>
                            )}
                            {sv.status === "قيد المعالجة" && (
                              <Button size="sm" className="h-7 text-[10px]" onClick={() => {
                                updateSurvey.mutate({ id: sv.id, status: "مغلق" })
                              }}>إغلاق</Button>
                            )}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* New Survey Tab */}
          <TabsContent value="new" className="space-y-4">
            <Card className="shadow-elegant max-w-2xl mx-auto">
              <CardHeader>
                <CardTitle className="text-base text-center">استبيان رضا المستفيدين</CardTitle>
                <p className="text-xs text-muted-foreground text-center">وفق معايير ISO 10004 لقياس رضا العملاء</p>
              </CardHeader>
              <CardContent>
                <form onSubmit={e => {
                  e.preventDefault()
                  const fd = new FormData(e.currentTarget)
                  if (Object.values(ratings).some(r => r === 0)) { toast.error("يرجى تقييم جميع المحاور"); return }
                  const dbRow: any = {
                    respondent: fd.get("respondent") as string,
                    facility: fd.get("facility") as string,
                    department: (fd.get("department") as string) || null,
                    date: new Date().toISOString().split("T")[0],
                    cleaning: ratings.cleaning,
                    maintenance: ratings.maintenance,
                    hospitality: ratings.hospitality,
                    security: ratings.security,
                    response: ratings.response,
                    overall_experience: parseInt(fd.get("overall") as string) || null,
                    recommend: fd.get("recommend") === "yes" ? true : fd.get("recommend") === "no" ? false : null,
                    comment: (fd.get("comment") as string) || null,
                    status: "جديد",
                  }
                  addSurvey.mutate(dbRow)
                  setRatings({ cleaning: 0, maintenance: 0, hospitality: 0, security: 0, response: 0 })
                  e.currentTarget.reset()
                }} className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2"><Label>الاسم</Label><Input name="respondent" required /></div>
                    <div className="space-y-2">
                      <Label>المرفق</Label>
                      <Select name="facility" required>
                        <SelectTrigger><SelectValue placeholder="اختر المرفق" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="المبنى الرئيسي">المبنى الرئيسي</SelectItem>
                          <SelectItem value="مبنى الإدارة">مبنى الإدارة</SelectItem>
                          <SelectItem value="المستودعات">المستودعات</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2"><Label>القسم / الإدارة</Label><Input name="department" /></div>
                    <div className="space-y-2">
                      <Label>هل توصي بالخدمة؟ (NPS)</Label>
                      <Select name="recommend">
                        <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="yes">نعم، أوصي بها</SelectItem>
                          <SelectItem value="no">لا أوصي</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <Label className="text-sm font-bold">تقييم محاور الخدمة (SERVQUAL)</Label>
                    {axes.map(ax => (
                      <div key={ax} className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/30 transition-colors">
                        <div>{renderStars(ratings[ax], (n) => setRatings(prev => ({ ...prev, [ax]: n })))}</div>
                        <Label className="text-sm font-bold">{axisLabels[ax]}</Label>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2">
                    <Label>التجربة الشاملة</Label>
                    <Select name="overall">
                      <SelectTrigger><SelectValue placeholder="قيّم تجربتك الشاملة" /></SelectTrigger>
                      <SelectContent>
                        {[5, 4, 3, 2, 1].map(n => <SelectItem key={n} value={String(n)}>{n} - {n >= 4 ? "ممتاز" : n >= 3 ? "جيد" : "ضعيف"}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2"><Label>ملاحظات إضافية</Label><Textarea name="comment" placeholder="شاركنا تجربتك وملاحظاتك لتحسين الخدمات..." rows={4} /></div>
                  <Button type="submit" className="w-full btn-primary gap-2"><Send className="h-4 w-4" /> إرسال التقييم</Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* AI Panel */}
        <AnimatePresence>
          {aiOpen && (
            <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }} className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-[500px] z-50">
              <Card className="shadow-2xl border-2 border-primary/20">
                <CardHeader className="pb-2 flex flex-row items-center justify-between">
                  <Button size="sm" variant="ghost" onClick={() => setAiOpen(false)} className="text-xs">إغلاق</Button>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Brain className="h-4 w-4 text-primary" />
                    {aiType === "analyze" ? "تحليل ذكي" : aiType === "sentiment" ? "تحليل المشاعر" : "مقارنة معيارية"}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="max-h-[350px] overflow-y-auto text-sm leading-relaxed whitespace-pre-wrap bg-muted/30 rounded-lg p-3">
                    {aiLoading && !aiResult && (
                      <div className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> جاري التحليل...</div>
                    )}
                    {aiResult || (!aiLoading && "لا توجد نتائج بعد")}
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" className="flex-1 text-xs" onClick={() => { setAiQuestion(""); runAI(aiType) }}>
                      <Sparkles className="h-3 w-3 ml-1" /> إعادة التحليل
                    </Button>
                    <Input placeholder="اسأل عن النتائج..." value={aiQuestion} onChange={e => setAiQuestion(e.target.value)} className="flex-[2] h-8 text-xs"
                      onKeyDown={e => { if (e.key === "Enter" && aiQuestion.trim()) runAI(aiType, aiQuestion) }} />
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Layout>
  )
}
