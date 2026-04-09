import { Layout } from "@/components/Layout"
import { useLocation } from "react-router-dom"
import ServiceRequestsTab from "@/components/services/ServiceRequestsTab"
import { BarChart3, Lightbulb, TrendingUp } from "lucide-react"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

export default function ServiceRequests() {
  const location = useLocation()
  const defaultType = location.pathname.includes("/materials") 
    ? "طلب تأمين مواد" 
    : location.pathname.includes("/correspondence")
    ? "مراسلات"
    : location.pathname.includes("/service") 
    ? "طلب خدمة" 
    : "all"

  const title = defaultType === "طلب خدمة" 
    ? "طلبات الخدمات" 
    : defaultType === "طلب تأمين مواد" 
    ? "طلبات تأمين المواد" 
    : defaultType === "مراسلات"
    ? "المراسلات"
    : "طلبات الخدمات"

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل الخدمات", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً لطلبات الخدمات" },
    { id: "efficiency", label: "كفاءة الاستجابة", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل سرعة الاستجابة ومعدلات الإنجاز" },
    { id: "improvements", label: "فرص التحسين", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "حدد فرص تحسين جودة الخدمات" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات طلبات الخدمات`



  return (
    <Layout title={title} subtitle="طلبات الخدمات وتأمين المواد">
      <div dir="rtl">
        <ServiceRequestsTab defaultTypeFilter={defaultType} />

        <PageAIAnalysisPanel title="تحليلات طلبات الخدمات" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  )
}
