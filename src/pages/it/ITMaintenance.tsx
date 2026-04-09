import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Wrench, BarChart3, Lightbulb, TrendingUp} from "lucide-react"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

export default function ITMaintenance() {

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل شامل", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً لبيانات تقنية المعلومات" },
    { id: "performance", label: "تحليل الأداء", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل مؤشرات الأداء وحدد نقاط التحسين" },
    { id: "recommendations", label: "توصيات ذكية", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات لتحسين الخدمات التقنية" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات صيانة تقنية المعلومات`


  return (
    <Layout title="الصيانة التقنية">
      <div className="p-6 space-y-6" dir="rtl">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-info/10">
            <Wrench className="h-6 w-6 text-info" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">الصيانة التقنية</h1>
            <p className="text-sm text-muted-foreground">إدارة صيانة الأجهزة والمعدات التقنية</p>
          </div>
        </div>
        <Card className="border-border/50">
          <CardContent className="p-12 text-center">
            <Wrench className="h-12 w-12 mx-auto mb-3 text-muted-foreground/30" />
            <p className="text-muted-foreground">سيتم تطوير هذه الصفحة قريباً</p>
          </CardContent>
        </Card>

        <PageAIAnalysisPanel title="تحليلات صيانة تقنية المعلومات" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  )
}
