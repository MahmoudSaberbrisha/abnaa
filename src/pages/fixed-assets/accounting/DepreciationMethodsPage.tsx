import { Layout } from "@/components/Layout"
import { useAssets } from "@/hooks/useAssetsData"
import { mapDbAssetToUi } from "@/utils/assetHelpers"
import { DepreciationMethods } from "@/components/fixed-assets/accounting/DepreciationMethods"
import { DollarSign, Lightbulb, TrendingUp } from "lucide-react"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

export default function DepreciationMethodsPage() {
  const { data: dbAssets } = useAssets()
  const assets = (dbAssets || []).map(mapDbAssetToUi)

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل شامل", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً للأصول الثابتة مع مؤشرات الأداء" },
    { id: "valuation", label: "تقييم مالي", icon: DollarSign, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل القيم المالية والإهلاك وقدم توصيات" },
    { id: "optimization", label: "توصيات تحسين", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات لتحسين إدارة الأصول" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات طرق الإهلاك`



  return (
    <Layout title="طرق الإهلاك" subtitle="مقارنة وتوزيع طرق الإهلاك المعتمدة">
      <DepreciationMethods assets={assets} />
        <PageAIAnalysisPanel title="تحليلات طرق الإهلاك" actions={aiActions} buildContext={buildContext} />
      </Layout>
  )
}
