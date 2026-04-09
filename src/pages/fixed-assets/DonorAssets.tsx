import { useState, useMemo } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Search, Heart, Gift, Building, FileText, DollarSign, Lightbulb, TrendingUp} from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { supabase } from "@/integrations/supabase/client"
import { useQuery } from "@tanstack/react-query"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

const sourceColors: Record<string, string> = {
  "تبرع": "bg-success/10 text-success border-success/20",
  "وقف": "bg-primary/10 text-primary border-primary/20",
  "شراء": "bg-muted text-muted-foreground",
  "تحويل": "bg-accent/10 text-accent-foreground",
}

export default function DonorAssets() {
  const [searchQuery, setSearchQuery] = useState("")
  const [sourceFilter, setSourceFilter] = useState<string>("all")

  const { data: assets = [] } = useQuery({
    queryKey: ["donor-assets"],
    queryFn: async () => {
      const { data, error } = await supabase.from("assets").select("*").order("created_at", { ascending: false })
      if (error) throw error
      return data
    }
  })

  const donorAssets = useMemo(() => {
    let filtered = assets.filter((a: any) => {
      if (sourceFilter === "all") return a.acquisition_source && a.acquisition_source !== "شراء"
      return a.acquisition_source === sourceFilter
    })
    if (searchQuery) {
      const q = searchQuery.toLowerCase()
      filtered = filtered.filter((a: any) =>
        a.name?.toLowerCase().includes(q) || a.asset_number?.toLowerCase().includes(q) ||
        a.donor_name?.toLowerCase().includes(q)
      )
    }
    return filtered
  }, [assets, searchQuery, sourceFilter])

  const allAssets = assets
  const donationCount = allAssets.filter((a: any) => a.acquisition_source === "تبرع").length
  const waqfCount = allAssets.filter((a: any) => a.acquisition_source === "وقف").length
  const donationValue = allAssets.filter((a: any) => a.acquisition_source === "تبرع").reduce((s: number, a: any) => s + (parseFloat(a.acquisition_cost) || 0), 0)
  const waqfValue = allAssets.filter((a: any) => a.acquisition_source === "وقف").reduce((s: number, a: any) => s + (parseFloat(a.acquisition_cost) || 0), 0)

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل شامل", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً للأصول الثابتة مع مؤشرات الأداء" },
    { id: "valuation", label: "تقييم مالي", icon: DollarSign, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل القيم المالية والإهلاك وقدم توصيات" },
    { id: "optimization", label: "توصيات تحسين", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات لتحسين إدارة الأصول" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات أصول المانحين`



  return (
    <Layout title="أصول المانحين والأوقاف" subtitle="تتبع الأصول المتبرع بها والموقوفة مع بيانات المانحين وقيود الاستخدام">
      <div className="space-y-6" dir="rtl">
        {/* KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StatCard title="أصول متبرع بها" value={donationCount} icon={Gift} variant="green" />
          <StatCard title="أصول موقوفة" value={waqfCount} icon={Building} variant="blue" />
          <StatCard title="قيمة التبرعات" value={`${donationValue.toLocaleString("ar-SA")} ريال`} icon={Heart} variant="success" />
          <StatCard title="قيمة الأوقاف" value={`${waqfValue.toLocaleString("ar-SA")} ريال`} icon={FileText} variant="info" />
        </div>

        <Card className="shadow-elegant">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>سجل أصول المانحين ({donorAssets.length})</span>
              <div className="flex gap-2">
                <div className="relative">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="بحث بالاسم أو رقم الأصل أو المانح..." className="pr-10 w-72" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
                </div>
                <Tabs value={sourceFilter} onValueChange={setSourceFilter}>
                  <TabsList>
                    <TabsTrigger value="all">الكل</TabsTrigger>
                    <TabsTrigger value="تبرع">تبرعات</TabsTrigger>
                    <TabsTrigger value="وقف">أوقاف</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">رقم الأصل</TableHead>
                  <TableHead className="text-right">اسم الأصل</TableHead>
                  <TableHead className="text-right">المصدر</TableHead>
                  <TableHead className="text-right">اسم المانح</TableHead>
                  <TableHead className="text-right">رقم الاتفاقية</TableHead>
                  <TableHead className="text-right">قيود الاستخدام</TableHead>
                  <TableHead className="text-right">جهة الإشراف</TableHead>
                  <TableHead className="text-right">القيمة</TableHead>
                  <TableHead className="text-right">الحالة</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {donorAssets.map((a: any) => (
                  <TableRow key={a.id}>
                    <TableCell className="font-mono font-medium text-primary">{a.asset_number}</TableCell>
                    <TableCell className="font-medium">{a.name}</TableCell>
                    <TableCell><Badge className={sourceColors[a.acquisition_source] || ""}>{a.acquisition_source}</Badge></TableCell>
                    <TableCell>{a.donor_name || "—"}</TableCell>
                    <TableCell className="font-mono">{a.donor_agreement_number || "—"}</TableCell>
                    <TableCell className="max-w-[150px] truncate">{a.donor_restrictions || "—"}</TableCell>
                    <TableCell>{a.donor_supervising_entity || "—"}</TableCell>
                    <TableCell>{parseFloat(a.acquisition_cost || 0).toLocaleString("ar-SA")} ريال</TableCell>
                    <TableCell><Badge variant="outline">{a.status}</Badge></TableCell>
                  </TableRow>
                ))}
                {donorAssets.length === 0 && (
                  <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                    {sourceFilter === "all" ? "لا توجد أصول متبرع بها أو موقوفة" : `لا توجد أصول من نوع "${sourceFilter}"`}
                  </TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <PageAIAnalysisPanel title="تحليلات أصول المانحين" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  )
}
