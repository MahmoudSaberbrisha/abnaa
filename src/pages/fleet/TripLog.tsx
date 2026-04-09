import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MapPin, Clock, Car, Users, Calendar, BarChart3, Lightbulb, TrendingUp} from "lucide-react";
import { StatCard } from "@/components/StatCard";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

const TripLog = () => {
  const { data: movements = [], isLoading } = useQuery({
    queryKey: ["trip_log_movements"],
    queryFn: async () => {
      const { data } = await supabase.from("vehicle_movements").select("*").order("departure_date", { ascending: false }).limit(50);
      return data || [];
    },
  });

  const today = new Date().toISOString().substring(0, 10);
  const todayTrips = movements.filter((t: any) => t.departure_date === today);
  const totalKm = movements.reduce((sum: number, t: any) => sum + (t.distance_km || 0), 0);
  const totalPassengers = movements.reduce((sum: number, t: any) => sum + (t.passengers || 0), 0);

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "نظرة عامة", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً للبيانات المعروضة مع توصيات تحسينية" },
    { id: "patterns", label: "تحليل الأنماط", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل الأنماط والاتجاهات في البيانات وحدد الانحرافات" },
    { id: "recommendations", label: "توصيات ذكية", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات عملية لتحسين الأداء والكفاءة" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات سجل الرحلات`



  return (
    <Layout title="سجل الرحلات">
      <div className="space-y-6 p-6" dir="rtl">
        <div>
          <h1 className="text-2xl font-bold text-foreground">سجل الرحلات</h1>
          <p className="text-muted-foreground mt-1">توثيق جميع الرحلات والتنقلات اليومية</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard title="رحلات اليوم" value={todayTrips.length} icon={Calendar} variant="blue" />
          <StatCard title="كم مقطوعة" value={totalKm} icon={MapPin} variant="info" />
          <StatCard title="إجمالي الركاب" value={totalPassengers} icon={Users} variant="green" />
          <StatCard title="إجمالي الرحلات" value={movements.length} icon={Car} variant="peach" />
        </div>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">سجل الرحلات</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">جاري تحميل البيانات...</div>
            ) : movements.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">لا توجد رحلات مسجلة بعد.</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right">التاريخ</TableHead>
                    <TableHead className="text-right">المركبة</TableHead>
                    <TableHead className="text-right">السائق</TableHead>
                    <TableHead className="text-right">من</TableHead>
                    <TableHead className="text-right">إلى</TableHead>
                    <TableHead className="text-right">المغادرة</TableHead>
                    <TableHead className="text-right">الوصول</TableHead>
                    <TableHead className="text-right">المسافة</TableHead>
                    <TableHead className="text-right">الغرض</TableHead>
                    <TableHead className="text-right">الحالة</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {movements.map((t: any) => (
                    <TableRow key={t.id}>
                      <TableCell className="text-xs">{t.departure_date}</TableCell>
                      <TableCell className="font-medium">{t.vehicle}</TableCell>
                      <TableCell>{t.driver}</TableCell>
                      <TableCell className="text-xs">{t.departure_location || "—"}</TableCell>
                      <TableCell className="text-xs">{t.arrival_location || "—"}</TableCell>
                      <TableCell><Clock className="inline h-3 w-3 ml-1" />{t.departure_time || "—"}</TableCell>
                      <TableCell>{t.arrival_time || "—"}</TableCell>
                      <TableCell>{t.distance_km ? `${t.distance_km} كم` : "—"}</TableCell>
                      <TableCell className="text-xs">{t.purpose || "—"}</TableCell>
                      <TableCell>
                        <Badge variant={t.status === "مكتملة" || t.status === "مكتمل" ? "default" : "secondary"}>{t.status}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <PageAIAnalysisPanel title="تحليلات سجل الرحلات" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  );
};

export default TripLog;
