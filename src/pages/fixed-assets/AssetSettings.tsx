import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Settings, FileText, Users, QrCode, Bell, Palette, DollarSign, Lightbulb, TrendingUp} from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

const settingSections = [
  {
    title: "سياسات التكويد",
    icon: QrCode,
    desc: "إعداد قواعد توليد أكواد الأصول والباركود",
    items: [
      "نمط الكود: [فئة]-[تسلسلي] مثال: ELC-PC-001",
      "توليد تلقائي عند الاستلام",
      "دعم Barcode / QR Code / RFID",
    ]
  },
  {
    title: "سياسات الإهلاك",
    icon: Settings,
    desc: "تعريف طرق الإهلاك وربطها بالتصنيفات",
    items: [
      "القسط الثابت (Straight-Line)",
      "القسط المتناقص (Declining Balance)",
      "وحدات الإنتاج (Units of Production)",
      "إقفال شهري/سنوي تلقائي",
    ]
  },
  {
    title: "مصفوفة الصلاحيات",
    icon: Users,
    desc: "تعيين أدوار الموافقة لكل نوع عملية",
    items: [
      "اقتناء: مدير قسم → مالية → مشتريات",
      "استبعاد: لجنة → مدير مالي → مدير عام",
      "حركات: مدير قسم → مدير عمليات",
      "جرد: لجنة جرد → مدير مالي",
    ]
  },
  {
    title: "التنبيهات والإشعارات",
    icon: Bell,
    desc: "إعداد تنبيهات تلقائية للأحداث المهمة",
    items: [
      "انتهاء الضمان (قبل 90 يوم)",
      "استحقاق صيانة وقائية",
      "تجاوز العمر الإنتاجي",
      "أصول بدون عهدة أو موقع",
    ]
  },
  {
    title: "قوالب النماذج والطباعة",
    icon: FileText,
    desc: "تصميم قوالب المحاضر والتقارير",
    items: [
      "محضر استلام أصل",
      "محضر تسليم عهدة",
      "محضر جرد",
      "محضر استبعاد/شطب",
    ]
  },
]

export default function AssetSettings() {

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل شامل", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً للأصول الثابتة مع مؤشرات الأداء" },
    { id: "valuation", label: "تقييم مالي", icon: DollarSign, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل القيم المالية والإهلاك وقدم توصيات" },
    { id: "optimization", label: "توصيات تحسين", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات لتحسين إدارة الأصول" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات إعدادات الأصول`


  return (
    <Layout title="إعدادات الأصول الثابتة" subtitle="سياسات التكويد، الإهلاك، الصلاحيات، والتكاملات">
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {settingSections.map(section => (
            <Card key={section.title} className="shadow-elegant hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <section.icon className="h-5 w-5 text-primary" />
                  </div>
                  {section.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">{section.desc}</p>
                <ul className="space-y-1.5">
                  {section.items.map((item, i) => (
                    <li key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary/40 mt-1.5 flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
                <Button variant="outline" size="sm" className="w-full" onClick={() => toast.info(`إعدادات ${section.title} قيد التطوير`)}>
                  <Settings className="h-3 w-3 ml-1" /> إدارة
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        <PageAIAnalysisPanel title="تحليلات إعدادات الأصول" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  )
}
