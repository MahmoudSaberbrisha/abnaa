import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Building, Plus, MapPin, QrCode, BarChart3, Lightbulb, TrendingUp} from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

export default function Locations() {

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل شامل", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً للبيانات المعروضة" },
    { id: "patterns", label: "تحليل الأنماط", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل الأنماط والاتجاهات" },
    { id: "recommendations", label: "توصيات ذكية", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات عملية للتحسين" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات المواقع`


  return (
    <Layout 
      title="إدارة المواقع"
      subtitle="تنظيم وإدارة مواقع الأصول"
    >
      <div className="space-y-6" dir="rtl">
        <Card className="shadow-elegant">
          <CardHeader>
            <CardTitle className="grid grid-flow-col auto-cols-max items-center gap-2">
              <Building className="h-6 w-6 text-primary" />
              إدارة المواقع
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground">
              هذه الصفحة قيد التطوير. ستتيح لك إدارة جميع مواقع الأصول في المنظمة.
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Button 
                className="h-20 grid place-items-center gap-2" 
                variant="outline"
                onClick={() => toast.info("جاري تطوير ميزة إضافة موقع جديد")}
              >
                <Plus className="h-6 w-6" />
                إضافة موقع جديد
              </Button>
              
              <Button 
                className="h-20 grid place-items-center gap-2" 
                variant="outline"
                onClick={() => toast.info("جاري تطوير ميزة خريطة المواقع")}
              >
                <MapPin className="h-6 w-6" />
                خريطة المواقع
              </Button>
              
              <Button 
                className="h-20 grid place-items-center gap-2" 
                variant="outline"
                onClick={() => toast.info("جاري تطوير ميزة طباعة باركود المواقع")}
              >
                <QrCode className="h-6 w-6" />
                باركود المواقع
              </Button>
            </div>
          </CardContent>
        </Card>

        <PageAIAnalysisPanel title="تحليلات المواقع" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  )
}
