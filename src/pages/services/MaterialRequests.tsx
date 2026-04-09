import { useState, useMemo } from "react"
import { Layout } from "@/components/Layout"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Package, BarChart3, FileText, AlertTriangle, Clock, CheckCircle2, Lightbulb, TrendingUp} from "lucide-react"
import { StatCard } from "@/components/StatCard"
import ServiceRequestsTab from "@/components/services/ServiceRequestsTab"
import MaterialStatsTab from "@/components/services/MaterialStatsTab"
import { useServiceRequests } from "@/hooks/useServicesData"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

export default function MaterialRequestsPage() {
  const [activeTab, setActiveTab] = useState("requests")
  const { data: requests } = useServiceRequests()

  const materialRequests = useMemo(() =>
    requests?.filter(r => r.request_type === "طلب تأمين مواد") || []
  , [requests])

  const stats = useMemo(() => ({
    total: materialRequests.length,
    new: materialRequests.filter(r => r.status === "جديد").length,
    processing: materialRequests.filter(r => r.status === "قيد المعالجة").length,
    completed: materialRequests.filter(r => r.status === "مكتمل").length,
  }), [materialRequests])

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل الخدمات", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً لطلبات الخدمات" },
    { id: "efficiency", label: "كفاءة الاستجابة", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل سرعة الاستجابة ومعدلات الإنجاز" },
    { id: "improvements", label: "فرص التحسين", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "حدد فرص تحسين جودة الخدمات" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات طلبات المواد`



  return (
    <Layout title="طلبات تأمين المواد" subtitle="إدارة طلبات تأمين المواد والمستلزمات">
      <div dir="rtl" className="space-y-4">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="إجمالي الطلبات" subtitle="جميع طلبات المواد" value={stats.total} icon={Package} variant="violet" unit="طلب" />
          <StatCard title="طلبات جديدة" subtitle="بانتظار المراجعة" value={stats.new} icon={AlertTriangle} variant="amber" unit="طلب" />
          <StatCard title="قيد المعالجة" subtitle="جاري العمل عليها" value={stats.processing} icon={Clock} variant="sky" unit="طلب" />
          <StatCard title="مكتملة" subtitle="تم الانتهاء منها" value={stats.completed} icon={CheckCircle2} variant="emerald" unit="طلب" />
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
          <TabsList className="w-full grid grid-cols-2 h-12 p-1 bg-background/60 backdrop-blur-sm border shadow-sm rounded-xl">
            <TabsTrigger
              value="requests"
              className="flex items-center gap-2 rounded-lg text-sm font-semibold transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md hover:scale-[1.02]"
            >
              <Package className="h-4 w-4" />
              الطلبات
            </TabsTrigger>
            <TabsTrigger
              value="stats"
              className="flex items-center gap-2 rounded-lg text-sm font-semibold transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md hover:scale-[1.02]"
            >
              <BarChart3 className="h-4 w-4" />
              الإحصائيات والتقارير
            </TabsTrigger>
          </TabsList>

          <TabsContent value="requests" className="mt-4">
            <ServiceRequestsTab mode="طلب تأمين مواد" />
          </TabsContent>

          <TabsContent value="stats" className="mt-4">
            <MaterialStatsTab />
          </TabsContent>
        </Tabs>

        <PageAIAnalysisPanel title="تحليلات طلبات المواد" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  )
}
