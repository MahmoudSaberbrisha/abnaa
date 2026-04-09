import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Fuel, Sparkles, Wrench, TrendingDown, AlertTriangle, BarChart3, Lightbulb, TrendingUp} from "lucide-react";
import { StatCard } from "@/components/StatCard";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

const FuelAndMaintenance = () => {
  const { data: fuelRecords = [] } = useQuery({
    queryKey: ["fuel_and_maint_fuel"],
    queryFn: async () => {
      const { data } = await supabase.from("fuel_fillings").select("*").order("filling_date", { ascending: false }).limit(50);
      return data || [];
    },
  });

  const { data: reports = [] } = useQuery({
    queryKey: ["fuel_and_maint_reports"],
    queryFn: async () => {
      const { data } = await supabase.from("vehicle_maintenance_reports").select("*").order("created_at", { ascending: false }).limit(50);
      return data || [];
    },
  });

  const totalLiters = fuelRecords.reduce((s: number, f: any) => s + (f.liters || 0), 0);
  const totalFuelCost = fuelRecords.reduce((s: number, f: any) => s + (f.total_cost || 0), 0);
  const activeReports = reports.filter((r: any) => r.status !== "مغلق" && r.status !== "تم الإصلاح").length;

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "نظرة عامة", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً للبيانات المعروضة مع توصيات تحسينية" },
    { id: "patterns", label: "تحليل الأنماط", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل الأنماط والاتجاهات في البيانات وحدد الانحرافات" },
    { id: "recommendations", label: "توصيات ذكية", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات عملية لتحسين الأداء والكفاءة" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات الوقود والصيانة`



  return (
    <Layout title="الوقود والنظافة والأعطال">
      <div className="space-y-6 p-6" dir="rtl">
        <div>
          <h1 className="text-2xl font-bold text-foreground">الوقود / الأعطال</h1>
          <p className="text-muted-foreground mt-1">تتبع استهلاك الوقود وسجل الأعطال</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard title="إجمالي لترات الوقود" value={Math.round(totalLiters)} icon={Fuel} variant="peach" />
          <StatCard title="تكلفة الوقود" value={`${Math.round(totalFuelCost)} ر.س`} icon={TrendingDown} variant="green" />
          <StatCard title="إجمالي بلاغات الصيانة" value={reports.length} icon={Wrench} variant="blue" />
          <StatCard title="أعطال نشطة" value={activeReports} icon={AlertTriangle} variant="warning" />
        </div>

        <Tabs defaultValue="fuel" className="w-full">
          <TabsList>
            <TabsTrigger value="fuel"><Fuel className="h-4 w-4 ml-1" />الوقود</TabsTrigger>
            <TabsTrigger value="breakdowns"><Wrench className="h-4 w-4 ml-1" />الأعطال</TabsTrigger>
          </TabsList>

          <TabsContent value="fuel">
            <Card>
              <CardContent className="pt-4 overflow-x-auto">
                {fuelRecords.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">لا توجد سجلات وقود بعد.</div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-right">المركبة</TableHead>
                        <TableHead className="text-right">التاريخ</TableHead>
                        <TableHead className="text-right">اللترات</TableHead>
                        <TableHead className="text-right">التكلفة (ر.س)</TableHead>
                        <TableHead className="text-right">عداد الكيلو</TableHead>
                        <TableHead className="text-right">المحطة</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {fuelRecords.map((r: any) => (
                        <TableRow key={r.id}>
                          <TableCell className="font-medium">{r.vehicle_name}</TableCell>
                          <TableCell>{r.filling_date}</TableCell>
                          <TableCell>{r.liters}</TableCell>
                          <TableCell>{r.total_cost}</TableCell>
                          <TableCell>{(r.odometer_reading || 0).toLocaleString()}</TableCell>
                          <TableCell className="text-xs">{r.station || "—"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="breakdowns">
            <Card>
              <CardContent className="pt-4 overflow-x-auto">
                {reports.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">لا توجد بلاغات أعطال بعد.</div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-right">المركبة</TableHead>
                        <TableHead className="text-right">التاريخ</TableHead>
                        <TableHead className="text-right">العطل</TableHead>
                        <TableHead className="text-right">الأولوية</TableHead>
                        <TableHead className="text-right">الحالة</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {reports.map((r: any) => (
                        <TableRow key={r.id}>
                          <TableCell className="font-medium">{r.vehicle_name}</TableCell>
                          <TableCell>{r.created_at?.substring(0, 10)}</TableCell>
                          <TableCell>{r.description || r.report_number}</TableCell>
                          <TableCell>
                            <Badge variant={r.priority === "عاجل" ? "destructive" : r.priority === "متوسط" ? "secondary" : "outline"}>
                              {r.priority || "عادي"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={r.status === "مغلق" || r.status === "تم الإصلاح" ? "default" : "secondary"}>{r.status}</Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <PageAIAnalysisPanel title="تحليلات الوقود والصيانة" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  );
};

export default FuelAndMaintenance;
