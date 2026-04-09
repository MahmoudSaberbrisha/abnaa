import { useState, useMemo, useEffect, useCallback } from "react";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { StatCard } from "@/components/StatCard";
import { RowActionsMenu } from "@/components/RowActionsMenu";
import { FleetAIPanel } from "@/components/fleet/FleetAIPanel";
import { buildPrintHTML, buildInfoGridHTML } from "@/components/PrintFormView";
import { supabase } from "@/integrations/supabase/client";
import {
  BarChart3, Gauge, Car, AlertTriangle, TrendingUp, Fuel,
  DollarSign, Target, Zap, FileDown, Search, Users, Eye,
  ShieldAlert, Scale, UserCheck
} from "lucide-react";
import { toast } from "@/components/ui/sonner";

interface Filling {
  id: string; vehicle: string; plate_number: string; driver: string;
  filling_date: string; quantity_liters: number; total_cost: number;
  odometer_reading: number; efficiency_km_per_liter: number;
}

const benchmarks: Record<string, number> = { "سيدان": 12, "SUV": 8, "حافلة": 5, "فان": 7, "شاحنة": 4 };

const analysisIndicators = [
  { indicator: "المركبات الأعلى استهلاكاً", goal: "كشف الهدر", icon: TrendingUp },
  { indicator: "استهلاك غير طبيعي", goal: "كشف سوء الاستخدام", icon: ShieldAlert },
  { indicator: "مقارنة المركبات", goal: "تحديد الكفاءة", icon: Scale },
  { indicator: "استهلاك السائقين", goal: "تقييم السائق", icon: UserCheck },
];


interface VehicleData {
  vehicle: string; fillings: number; totalLiters: number; totalCost: number;
  avgEfficiency: number; totalKm: number; costPerKm: number;
}

interface DriverData {
  driver: string; fillings: number; totalLiters: number; totalCost: number;
}

export default function FuelAnalysis() {
  const [fillings, setFillings] = useState<Filling[]>([]);
  const [filterPeriod, setFilterPeriod] = useState("all");
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("vehicles");
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleData | null>(null);
  const [showDetail, setShowDetail] = useState(false);

  const fetchData = useCallback(async () => {
    const { data } = await supabase.from("fuel_fillings").select("*").order("filling_date", { ascending: false });
    setFillings((data as any[]) || []);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const filteredFillings = useMemo(() => {
    if (filterPeriod === "all") return fillings;
    const now = new Date();
    const monthsBack = filterPeriod === "1m" ? 1 : filterPeriod === "3m" ? 3 : filterPeriod === "6m" ? 6 : 12;
    const cutoff = new Date(now.getFullYear(), now.getMonth() - monthsBack, 1).toISOString().split("T")[0];
    return fillings.filter(f => f.filling_date >= cutoff);
  }, [fillings, filterPeriod]);

  const vehicleAnalysis = useMemo((): VehicleData[] => {
    const map: Record<string, { fillings: number; totalLiters: number; totalCost: number; efficiencies: number[]; lastOdometer: number; firstOdometer: number }> = {};
    filteredFillings.forEach(f => {
      if (!map[f.vehicle]) map[f.vehicle] = { fillings: 0, totalLiters: 0, totalCost: 0, efficiencies: [], lastOdometer: 0, firstOdometer: Infinity };
      const v = map[f.vehicle];
      v.fillings++; v.totalLiters += f.quantity_liters || 0; v.totalCost += f.total_cost || 0;
      if (f.efficiency_km_per_liter > 0) v.efficiencies.push(f.efficiency_km_per_liter);
      if (f.odometer_reading > v.lastOdometer) v.lastOdometer = f.odometer_reading;
      if (f.odometer_reading > 0 && f.odometer_reading < v.firstOdometer) v.firstOdometer = f.odometer_reading;
    });
    return Object.entries(map).map(([vehicle, d]) => {
      const avgEff = d.efficiencies.length > 0 ? Math.round((d.efficiencies.reduce((a, b) => a + b, 0) / d.efficiencies.length) * 10) / 10 : 0;
      const totalKm = d.lastOdometer > d.firstOdometer ? d.lastOdometer - d.firstOdometer : 0;
      return { vehicle, fillings: d.fillings, totalLiters: Math.round(d.totalLiters), totalCost: Math.round(d.totalCost), avgEfficiency: avgEff, totalKm, costPerKm: totalKm > 0 ? Math.round((d.totalCost / totalKm) * 100) / 100 : 0 };
    }).sort((a, b) => b.totalLiters - a.totalLiters);
  }, [filteredFillings]);

  const driverAnalysis = useMemo((): DriverData[] => {
    const map: Record<string, { fillings: number; totalLiters: number; totalCost: number }> = {};
    filteredFillings.forEach(f => {
      if (!map[f.driver]) map[f.driver] = { fillings: 0, totalLiters: 0, totalCost: 0 };
      map[f.driver].fillings++; map[f.driver].totalLiters += f.quantity_liters || 0; map[f.driver].totalCost += f.total_cost || 0;
    });
    return Object.entries(map).map(([driver, d]) => ({ driver, ...d })).sort((a, b) => b.totalLiters - a.totalLiters);
  }, [filteredFillings]);

  const anomalies = useMemo(() => {
    const a: { type: string; vehicle: string; detail: string; severity: string }[] = [];
    const dayMap: Record<string, number> = {};
    filteredFillings.forEach(f => { const k = `${f.vehicle}|${f.filling_date}`; dayMap[k] = (dayMap[k] || 0) + 1; });
    Object.entries(dayMap).filter(([, v]) => v > 1).forEach(([k, v]) => {
      const [veh] = k.split("|"); a.push({ type: "تعبئة متكررة", vehicle: veh, detail: `${v} تعبئات في يوم واحد`, severity: "high" });
    });
    vehicleAnalysis.filter(v => v.avgEfficiency > 0 && v.avgEfficiency < 4).forEach(v => {
      a.push({ type: "كفاءة منخفضة جداً", vehicle: v.vehicle, detail: `${v.avgEfficiency} كم/لتر`, severity: "high" });
    });
    // Abnormal quantity
    const avgQty = filteredFillings.length > 0 ? filteredFillings.reduce((s, f) => s + (f.quantity_liters || 0), 0) / filteredFillings.length : 0;
    filteredFillings.filter(f => f.quantity_liters > avgQty * 2).forEach(f => {
      a.push({ type: "كمية غير طبيعية", vehicle: f.vehicle, detail: `${f.quantity_liters} لتر (المتوسط ${Math.round(avgQty)} لتر)`, severity: "medium" });
    });
    return a;
  }, [filteredFillings, vehicleAnalysis]);

  const kpis = useMemo(() => ({
    totalLiters: Math.round(filteredFillings.reduce((s, f) => s + (f.quantity_liters || 0), 0)),
    totalCost: Math.round(filteredFillings.reduce((s, f) => s + (f.total_cost || 0), 0)),
    avgEfficiency: (() => {
      const e = filteredFillings.filter(f => f.efficiency_km_per_liter > 0);
      return e.length > 0 ? Math.round((e.reduce((s, f) => s + f.efficiency_km_per_liter, 0) / e.length) * 10) / 10 : 0;
    })(),
    vehicleCount: vehicleAnalysis.length,
    driverCount: driverAnalysis.length,
    anomalyCount: anomalies.length,
    topConsumer: vehicleAnalysis[0]?.vehicle || "-",
    leastEfficient: vehicleAnalysis.filter(v => v.avgEfficiency > 0).sort((a, b) => a.avgEfficiency - b.avgEfficiency)[0]?.vehicle || "-",
  }), [filteredFillings, vehicleAnalysis, driverAnalysis, anomalies]);

  const searchedVehicles = useMemo(() => {
    if (!search) return vehicleAnalysis;
    const s = search.toLowerCase();
    return vehicleAnalysis.filter(v => v.vehicle.toLowerCase().includes(s));
  }, [vehicleAnalysis, search]);

  const searchedDrivers = useMemo(() => {
    if (!search) return driverAnalysis;
    const s = search.toLowerCase();
    return driverAnalysis.filter(d => d.driver.toLowerCase().includes(s));
  }, [driverAnalysis, search]);

  const printVehicleReport = (v: VehicleData) => {
    const content = buildInfoGridHTML([
      { label: "المركبة", value: v.vehicle },
      { label: "عدد التعبئات", value: String(v.fillings) },
      { label: "إجمالي الوقود", value: `${v.totalLiters} لتر` },
      { label: "إجمالي التكلفة", value: `${v.totalCost.toLocaleString()} ريال` },
      { label: "المسافة المقطوعة", value: v.totalKm > 0 ? `${v.totalKm.toLocaleString()} كم` : "-" },
      { label: "كفاءة الوقود", value: v.avgEfficiency > 0 ? `${v.avgEfficiency} كم/لتر` : "-" },
      { label: "التكلفة/كم", value: v.costPerKm > 0 ? `${v.costPerKm} ريال` : "-" },
    ]);
    const html = buildPrintHTML(`تقرير تحليل الوقود - ${v.vehicle}`, undefined, content);
    const win = window.open("", "_blank");
    if (win) { win.document.write(html); win.document.close(); win.print(); }
  };

  const exportCsv = () => {
    const headers = ["المركبة", "التعبئات", "الوقود (لتر)", "التكلفة (ريال)", "المسافة (كم)", "الكفاءة (كم/لتر)", "التكلفة/كم"];
    const rows = vehicleAnalysis.map(v => [v.vehicle, v.fillings, v.totalLiters, v.totalCost, v.totalKm, v.avgEfficiency, v.costPerKm]);
    const csv = "\uFEFF" + [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `تحليل_كفاءة_الوقود_${new Date().toISOString().split("T")[0]}.csv`; a.click();
    toast.success("تم تصدير البيانات بنجاح");
  };

  const getEfficiencyBadge = (eff: number) => {
    if (eff <= 0) return <span className="text-muted-foreground">-</span>;
    if (eff < 6) return <Badge variant="outline" className="text-[10px] border-destructive text-destructive">{eff} كم/لتر</Badge>;
    if (eff < 10) return <Badge variant="outline" className="text-[10px] border-yellow-500 text-yellow-600">{eff} كم/لتر</Badge>;
    return <Badge variant="outline" className="text-[10px] border-emerald-500 text-emerald-600">{eff} كم/لتر</Badge>;
  };

  const aiContext = `تحليل كفاءة الوقود: ${kpis.totalLiters} لتر إجمالي، ${kpis.totalCost} ريال تكلفة، كفاءة متوسطة ${kpis.avgEfficiency} كم/لتر، ${kpis.vehicleCount} مركبة، ${kpis.driverCount} سائق، ${kpis.anomalyCount} حالة شاذة. أعلى استهلاكاً: ${kpis.topConsumer}، أقل كفاءة: ${kpis.leastEfficient}. الحالات الشاذة: ${anomalies.map(a => `${a.type}: ${a.vehicle} (${a.detail})`).join("، ")}`;

  return (
    <Layout title="تحليل كفاءة الوقود" subtitle="مراقبة الاستهلاك واكتشاف الهدر والتلاعب">
      <div className="space-y-5" dir="rtl">
        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          <StatCard title="إجمالي الوقود" value={`${kpis.totalLiters}`} icon={Fuel} variant="blue" subtitle="لتر" />
          <StatCard title="إجمالي التكلفة" value={`${kpis.totalCost.toLocaleString()}`} icon={DollarSign} variant="emerald" subtitle="ريال" />
          <StatCard title="كفاءة متوسطة" value={`${kpis.avgEfficiency}`} icon={Gauge} variant="teal" subtitle="كم/لتر" />
          <StatCard title="عدد المركبات" value={kpis.vehicleCount} icon={Car} variant="sky" />
          <StatCard title="عدد السائقين" value={kpis.driverCount} icon={Users} variant="violet" />
          <StatCard title="حالات شاذة" value={kpis.anomalyCount} icon={AlertTriangle} variant="rose" />
          <StatCard title="أقل كفاءة" value={kpis.leastEfficient} icon={Target} variant="yellow" />
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="بحث بالمركبة أو السائق..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
          </div>
          <Select value={filterPeriod} onValueChange={setFilterPeriod}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل الفترات</SelectItem>
              <SelectItem value="1m">آخر شهر</SelectItem>
              <SelectItem value="3m">آخر 3 أشهر</SelectItem>
              <SelectItem value="6m">آخر 6 أشهر</SelectItem>
              <SelectItem value="12m">آخر سنة</SelectItem>
            </SelectContent>
          </Select>
          <div className="grid grid-flow-col auto-cols-max items-center gap-2 justify-end">
            <Badge variant="outline" className="text-xs">{filteredFillings.length} تعبئة</Badge>
            <Button size="sm" variant="outline" onClick={exportCsv}><FileDown className="h-4 w-4 ml-1" /> تصدير</Button>
          </div>
        </div>

        {/* Analysis Indicators */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm grid grid-flow-col auto-cols-max items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" /> مؤشرات التحليل
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead className="text-right">المؤشر</TableHead>
                  <TableHead className="text-right">الهدف</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {analysisIndicators.map((ind, i) => (
                  <TableRow key={i}>
                    <TableCell className="text-xs font-medium">
                      <div className="grid grid-flow-col auto-cols-max items-center gap-2">
                        <ind.icon className="h-3.5 w-3.5 text-primary" />
                        {ind.indicator}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{ind.goal}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Anomalies */}
        {anomalies.length > 0 && (
          <Card className="border-destructive/30 bg-destructive/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm grid grid-flow-col auto-cols-max items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-destructive" /> كشف التلاعب والهدر ({anomalies.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {anomalies.map((a, i) => (
                <div key={i} className={`grid grid-flow-col auto-cols-max items-center gap-2 text-xs p-2 rounded-lg ${a.severity === "high" ? "bg-destructive/10" : "bg-muted/30"}`}>
                  <AlertTriangle className="h-3 w-3 shrink-0 text-destructive" />
                  <Badge variant={a.severity === "high" ? "destructive" : "outline"} className="text-[10px]">{a.type}</Badge>
                  <span className="font-medium">{a.vehicle}</span>
                  <span className="text-muted-foreground">— {a.detail}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Tabs: Vehicles / Drivers */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-3" dir="rtl">
          <TabsList className="!grid w-full grid-cols-3 max-w-lg" dir="rtl" style={{ direction: "rtl" }}>
            <TabsTrigger value="vehicles" className="grid grid-flow-col auto-cols-max items-center gap-2 justify-center">
              <Car className="h-4 w-4" /> تحليل المركبات
            </TabsTrigger>
            <TabsTrigger value="drivers" className="grid grid-flow-col auto-cols-max items-center gap-2 justify-center">
              <Users className="h-4 w-4" /> تحليل السائقين
            </TabsTrigger>
            <TabsTrigger value="benchmarks" className="grid grid-flow-col auto-cols-max items-center gap-2 justify-center">
              <Target className="h-4 w-4" /> المعايير
            </TabsTrigger>
          </TabsList>

          {/* Vehicle Analysis Tab */}
          <TabsContent value="vehicles">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm grid grid-flow-col auto-cols-max items-center gap-2">
                  <Car className="h-4 w-4 text-primary" /> تحليل استهلاك المركبات ({searchedVehicles.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40">
                      <TableHead className="text-right">المركبة</TableHead>
                      <TableHead className="text-right">عدد التعبئات</TableHead>
                      <TableHead className="text-right">الوقود (لتر)</TableHead>
                      <TableHead className="text-right">التكلفة (ريال)</TableHead>
                      <TableHead className="text-right">المسافة (كم)</TableHead>
                      <TableHead className="text-right">الكفاءة</TableHead>
                      <TableHead className="text-right">التكلفة/كم</TableHead>
                      <TableHead className="text-right">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {searchedVehicles.length === 0 ? (
                      <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">لا توجد بيانات</TableCell></TableRow>
                    ) : searchedVehicles.map(v => (
                      <TableRow key={v.vehicle} className="hover:bg-muted/20 cursor-pointer" onClick={() => { setSelectedVehicle(v); setShowDetail(true); }}>
                        <TableCell className="text-xs font-medium">{v.vehicle}</TableCell>
                        <TableCell className="text-xs">{v.fillings}</TableCell>
                        <TableCell className="text-xs font-bold">{v.totalLiters}</TableCell>
                        <TableCell className="text-xs">{v.totalCost.toLocaleString()}</TableCell>
                        <TableCell className="text-xs">{v.totalKm > 0 ? v.totalKm.toLocaleString() : "-"}</TableCell>
                        <TableCell>{getEfficiencyBadge(v.avgEfficiency)}</TableCell>
                        <TableCell className="text-xs">{v.costPerKm > 0 ? `${v.costPerKm} ريال` : "-"}</TableCell>
                        <TableCell>
                          <RowActionsMenu
                            onView={() => { setSelectedVehicle(v); setShowDetail(true); }}
                            onPrint={() => printVehicleReport(v)}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Driver Analysis Tab */}
          <TabsContent value="drivers">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm grid grid-flow-col auto-cols-max items-center gap-2">
                  <Zap className="h-4 w-4 text-primary" /> استهلاك الوقود حسب السائق ({searchedDrivers.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {searchedDrivers.length === 0 ? (
                  <p className="text-center text-muted-foreground text-sm py-6">لا توجد بيانات</p>
                ) : (
                  <div className="space-y-2">
                    {searchedDrivers.slice(0, 15).map(d => {
                      const max = searchedDrivers[0]?.totalLiters || 1;
                      return (
                        <div key={d.driver} className="grid grid-cols-[100px_1fr_70px_90px] items-center gap-3">
                          <span className="text-xs font-medium truncate">{d.driver}</span>
                          <div className="bg-muted/30 rounded-full h-5 overflow-hidden">
                            <div className="bg-primary/70 h-full rounded-full grid items-center justify-end px-2"
                              style={{ width: `${Math.max((d.totalLiters / max) * 100, 15)}%` }}>
                              <span className="text-[9px] text-primary-foreground font-bold">{Math.round(d.totalLiters)} لتر</span>
                            </div>
                          </div>
                          <span className="text-[10px] text-muted-foreground text-left">{d.fillings} تعبئة</span>
                          <span className="text-[10px] text-muted-foreground text-left">{Math.round(d.totalCost).toLocaleString()} ريال</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Benchmarks Tab */}
          <TabsContent value="benchmarks">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm grid grid-flow-col auto-cols-max items-center gap-2">
                  <Target className="h-4 w-4 text-primary" /> معايير الاستهلاك الطبيعي
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  {Object.entries(benchmarks).map(([type, value]) => (
                    <div key={type} className="text-center p-3 bg-muted/20 rounded-lg">
                      <p className="text-lg font-bold text-primary">{value}</p>
                      <p className="text-[10px] text-muted-foreground">كم / لتر</p>
                      <p className="text-xs font-medium mt-1">{type}</p>
                    </div>
                  ))}
                </div>
                {/* Comparison with current data */}
                {vehicleAnalysis.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <p className="text-xs font-bold text-foreground">مقارنة مع البيانات الفعلية:</p>
                    {vehicleAnalysis.filter(v => v.avgEfficiency > 0).map(v => {
                      const closestBenchmark = Object.values(benchmarks).reduce((prev, curr) =>
                        Math.abs(curr - v.avgEfficiency) < Math.abs(prev - v.avgEfficiency) ? curr : prev
                      );
                      const diff = Math.round((v.avgEfficiency / closestBenchmark) * 100);
                      return (
                        <div key={v.vehicle} className="grid grid-cols-[1fr_80px_80px] items-center gap-2 text-xs p-2 bg-muted/10 rounded-lg">
                          <span className="font-medium">{v.vehicle}</span>
                          <span>{v.avgEfficiency} كم/لتر</span>
                          <Badge variant="outline" className={`text-[10px] ${diff >= 90 ? "border-emerald-500 text-emerald-600" : diff >= 70 ? "border-yellow-500 text-yellow-600" : "border-destructive text-destructive"}`}>
                            {diff}% من المعيار
                          </Badge>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <FleetAIPanel context={aiContext} activeTab="analysis" />

        {/* Detail Sheet */}
        <Sheet open={showDetail} onOpenChange={setShowDetail}>
          <SheetContent side="left" className="w-[420px] overflow-y-auto" dir="rtl">
            {selectedVehicle && (
              <>
                <SheetHeader>
                  <SheetTitle className="grid grid-flow-col auto-cols-max items-center gap-2 text-base">
                    <Car className="h-5 w-5 text-primary" /> {selectedVehicle.vehicle}
                  </SheetTitle>
                </SheetHeader>
                <div className="mt-4 space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: "عدد التعبئات", value: selectedVehicle.fillings },
                      { label: "إجمالي الوقود", value: `${selectedVehicle.totalLiters} لتر` },
                      { label: "إجمالي التكلفة", value: `${selectedVehicle.totalCost.toLocaleString()} ريال` },
                      { label: "المسافة المقطوعة", value: selectedVehicle.totalKm > 0 ? `${selectedVehicle.totalKm.toLocaleString()} كم` : "-" },
                      { label: "كفاءة الوقود", value: selectedVehicle.avgEfficiency > 0 ? `${selectedVehicle.avgEfficiency} كم/لتر` : "-" },
                      { label: "التكلفة/كم", value: selectedVehicle.costPerKm > 0 ? `${selectedVehicle.costPerKm} ريال` : "-" },
                    ].map((item, i) => (
                      <div key={i} className="bg-muted/20 rounded-lg p-3">
                        <p className="text-[10px] text-muted-foreground">{item.label}</p>
                        <p className="text-sm font-bold">{item.value}</p>
                      </div>
                    ))}
                  </div>

                  {selectedVehicle.avgEfficiency > 0 && selectedVehicle.avgEfficiency < 6 && (
                    <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3">
                      <div className="grid grid-flow-col auto-cols-max items-center gap-2 text-destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <span className="text-xs font-bold">تنبيه: كفاءة منخفضة</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        كفاءة هذه المركبة ({selectedVehicle.avgEfficiency} كم/لتر) أقل من الحد الطبيعي. يُوصى بفحص المحرك ونظام الوقود.
                      </p>
                    </div>
                  )}

                  {/* Related fillings */}
                  <div>
                    <p className="text-xs font-bold mb-2">سجل التعبئات:</p>
                    <div className="space-y-1">
                      {filteredFillings.filter(f => f.vehicle === selectedVehicle.vehicle).slice(0, 10).map(f => (
                        <div key={f.id} className="grid grid-cols-3 gap-2 text-[10px] p-2 bg-muted/10 rounded">
                          <span>{f.filling_date}</span>
                          <span className="font-bold">{f.quantity_liters} لتر</span>
                          <span>{f.total_cost} ريال</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <Button size="sm" variant="outline" className="w-full" onClick={() => printVehicleReport(selectedVehicle)}>
                    <FileDown className="h-4 w-4 ml-1" /> طباعة التقرير
                  </Button>
                </div>
              </>
            )}
          </SheetContent>
        </Sheet>
      </div>
    </Layout>
  );
}
