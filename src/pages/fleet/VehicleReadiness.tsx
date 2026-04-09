import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Car, CheckCircle, AlertTriangle, Wrench, Shield, Calendar, FileText, BarChart3, Lightbulb, TrendingUp} from "lucide-react";
import { StatCard } from "@/components/StatCard";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

const statusColor = (s: string) => s === "جاهزة" ? "default" as const : s === "في الصيانة" ? "secondary" as const : "destructive" as const;

const VehicleReadiness = () => {
  const { data: vehicles = [], isLoading } = useQuery({
    queryKey: ["vehicle_readiness"],
    queryFn: async () => {
      const { data, error } = await supabase.from("vehicles").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  const ready = vehicles.filter((v: any) => v.status === "جاهزة").length;
  const maintenance = vehicles.filter((v: any) => v.status === "في الصيانة").length;
  const disabled = vehicles.filter((v: any) => v.status === "معطّلة").length;

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "نظرة عامة", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً للبيانات المعروضة مع توصيات تحسينية" },
    { id: "patterns", label: "تحليل الأنماط", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل الأنماط والاتجاهات في البيانات وحدد الانحرافات" },
    { id: "recommendations", label: "توصيات ذكية", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات عملية لتحسين الأداء والكفاءة" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات جاهزية المركبات`



  return (
    <Layout title="جاهزية المركبات">
      <div className="space-y-6 p-6" dir="rtl">
        <div>
          <h1 className="text-2xl font-bold text-foreground">جاهزية المركبات</h1>
          <p className="text-muted-foreground mt-1">متابعة حالة المركبات والفحوصات الدورية</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard title="إجمالي المركبات" value={vehicles.length} icon={Car} variant="blue" />
          <StatCard title="جاهزة للتشغيل" value={ready} icon={CheckCircle} variant="green" />
          <StatCard title="تحتاج صيانة" value={maintenance} icon={Wrench} variant="warning" />
          <StatCard title="معطّلة" value={disabled} icon={AlertTriangle} variant="rose" />
        </div>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">سجل المركبات وحالة الجاهزية</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">جاري تحميل البيانات...</div>
            ) : vehicles.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">لا توجد مركبات مسجلة. أضف مركبات من صفحة بيانات المركبات.</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right">اللوحة</TableHead>
                    <TableHead className="text-right">النوع</TableHead>
                    <TableHead className="text-right">الماركة</TableHead>
                    <TableHead className="text-right">السنة</TableHead>
                    <TableHead className="text-right">عداد الكيلو</TableHead>
                    <TableHead className="text-right">التأمين</TableHead>
                    <TableHead className="text-right">الرخصة</TableHead>
                    <TableHead className="text-right">الحالة</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {vehicles.map((v: any) => (
                    <TableRow key={v.id}>
                      <TableCell className="font-medium">{v.plate_number}</TableCell>
                      <TableCell>{v.type}</TableCell>
                      <TableCell>{v.brand} {v.model}</TableCell>
                      <TableCell>{v.year}</TableCell>
                      <TableCell>{(v.mileage || 0).toLocaleString()}</TableCell>
                      <TableCell className="text-xs">{v.insurance_expiry || "—"}</TableCell>
                      <TableCell className="text-xs">{v.registration_expiry || "—"}</TableCell>
                      <TableCell><Badge variant={statusColor(v.status)}>{v.status}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <PageAIAnalysisPanel title="تحليلات جاهزية المركبات" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  );
};

export default VehicleReadiness;
