import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { BarChart3, FileText, Download, TrendingUp, Lightbulb} from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

export default function Reports() {

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل شامل", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً للبيانات المعروضة" },
    { id: "patterns", label: "تحليل الأنماط", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل الأنماط والاتجاهات" },
    { id: "recommendations", label: "توصيات ذكية", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات عملية للتحسين" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات التقارير`


  return (
    <Layout 
      title="التقارير والإحصائيات"
      subtitle="تقارير شاملة عن الأصول والعهد"
    >
      <div className="space-y-6" dir="rtl">
        <Card className="shadow-elegant">
          <CardHeader>
            <CardTitle className="grid grid-flow-col auto-cols-max items-center gap-2">
              <BarChart3 className="h-6 w-6 text-primary" />
              التقارير والإحصائيات
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground">
              هذه الصفحة قيد التطوير. ستتيح لك إنشاء تقارير شاملة ومفصلة.
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Button 
                className="h-20 grid place-items-center gap-2" 
                variant="outline"
                onClick={() => toast.success("تم تصدير تقرير الأصول بصيغة Excel")}
              >
                <FileText className="h-6 w-6" />
                تقرير الأصول
              </Button>
              
              <Button 
                className="h-20 grid place-items-center gap-2" 
                variant="outline"
                onClick={() => toast.success("تم تصدير تقرير العهد بصيغة PDF")}
              >
                <Download className="h-6 w-6" />
                تقرير العهد
              </Button>
              
              <Button 
                className="h-20 grid place-items-center gap-2" 
                variant="outline"
                onClick={() => toast.info("جاري تطوير تقرير الإحصائيات المتقدمة")}
              >
                <TrendingUp className="h-6 w-6" />
                إحصائيات متقدمة
              </Button>
            </div>
          </CardContent>
        </Card>

        <PageAIAnalysisPanel title="تحليلات التقارير" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  )
}
