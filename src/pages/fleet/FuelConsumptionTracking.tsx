import { useState, useMemo, useEffect, useCallback } from "react";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { StatCard } from "@/components/StatCard";
import { RowActionsMenu } from "@/components/RowActionsMenu";
import { FleetAIPanel } from "@/components/fleet/FleetAIPanel";
import { buildPrintHTML, buildInfoGridHTML } from "@/components/PrintFormView";
import { supabase } from "@/integrations/supabase/client";
import {
  Car, Fuel, Gauge, TrendingUp, TrendingDown, BarChart3,
  Search, Eye, FileDown, Calendar, Activity, AlertTriangle, Printer
} from "lucide-react";
import { toast } from "@/components/ui/sonner";

interface Filling {
  id: string; vehicle: string; plate_number: string; driver: string;
  filling_date: string; quantity_liters: number; total_cost: number;
  odometer_reading: number; efficiency_km_per_liter: number;
}

interface VehicleConsumption {
  vehicle: string;
  plate: string;
  totalLiters: number;
  totalCost: number;
  totalKm: number;
  fillingCount: number;
  avgEfficiency: number;
  costPerKm: number;
  monthlyAvgLiters: number;
  monthlyAvgCost: number;
  trend: "up" | "down" | "stable";
  lastFilling: string;
}

export default function FuelConsumptionTracking() {
  const [fillings, setFillings] = useState<Filling[]>([]);
  const [search, setSearch] = useState("");
  const [filterPeriod, setFilterPeriod] = useState("all");
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleConsumption | null>(null);
  const [showDetail, setShowDetail] = useState(false);

  const fetchData = useCallback(async () => {
    const { data } = await supabase.from("fuel_fillings").select("*").order("filling_date", { ascending: false });
    setFillings((data as any[]) || []);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const filteredFillings = useMemo(() => {
    if (filterPeriod === "all") return fillings;
    const now = new Date();
    const months = filterPeriod === "1m" ? 1 : filterPeriod === "3m" ? 3 : filterPeriod === "6m" ? 6 : 12;
    const cutoff = new Date(now.getFullYear(), now.getMonth() - months, 1).toISOString().split("T")[0];
    return fillings.filter(f => f.filling_date >= cutoff);
  }, [fillings, filterPeriod]);

  const vehicleConsumptions = useMemo(() => {
    const map: Record<string, {
      plate: string; liters: number; cost: number; kms: number[];
      efficiencies: number[]; count: number; dates: string[];
      firstOdo: number; lastOdo: number;
    }> = {};

    filteredFillings.forEach(f => {
      if (!map[f.vehicle]) map[f.vehicle] = { plate: f.plate_number || "", liters: 0, cost: 0, kms: [], efficiencies: [], count: 0, dates: [], firstOdo: Infinity, lastOdo: 0 };
      const v = map[f.vehicle];
      v.liters += f.quantity_liters || 0;
      v.cost += f.total_cost || 0;
      v.count++;
      v.dates.push(f.filling_date);
      if (!v.plate && f.plate_number) v.plate = f.plate_number;
      if (f.efficiency_km_per_liter > 0) v.efficiencies.push(f.efficiency_km_per_liter);
      if (f.odometer_reading > v.lastOdo) v.lastOdo = f.odometer_reading;
      if (f.odometer_reading > 0 && f.odometer_reading < v.firstOdo) v.firstOdo = f.odometer_reading;
    });

    return Object.entries(map).map(([vehicle, d]): VehicleConsumption => {
      const avgEff = d.efficiencies.length > 0 ? Math.round((d.efficiencies.reduce((a, b) => a + b, 0) / d.efficiencies.length) * 10) / 10 : 0;
      const totalKm = d.lastOdo > d.firstOdo ? d.lastOdo - d.firstOdo : 0;
      const sortedDates = [...d.dates].sort();
      const firstDate = sortedDates[0] ? new Date(sortedDates[0]) : new Date();
      const lastDate = sortedDates[sortedDates.length - 1] ? new Date(sortedDates[sortedDates.length - 1]) : new Date();
      const monthsDiff = Math.max(1, (lastDate.getFullYear() - firstDate.getFullYear()) * 12 + lastDate.getMonth() - firstDate.getMonth() + 1);

      // Trend: compare last 3 vs previous 3 efficiencies
      let trend: "up" | "down" | "stable" = "stable";
      if (d.efficiencies.length >= 6) {
        const recent = d.efficiencies.slice(0, 3).reduce((a, b) => a + b, 0) / 3;
        const older = d.efficiencies.slice(3, 6).reduce((a, b) => a + b, 0) / 3;
        trend = recent > older * 1.05 ? "up" : recent < older * 0.95 ? "down" : "stable";
      }

      return {
        vehicle, plate: d.plate,
        totalLiters: Math.round(d.liters),
        totalCost: Math.round(d.cost),
        totalKm,
        fillingCount: d.count,
        avgEfficiency: avgEff,
        costPerKm: totalKm > 0 ? Math.round((d.cost / totalKm) * 100) / 100 : 0,
        monthlyAvgLiters: Math.round(d.liters / monthsDiff),
        monthlyAvgCost: Math.round(d.cost / monthsDiff),
        trend,
        lastFilling: sortedDates[sortedDates.length - 1] || "-",
      };
    }).sort((a, b) => b.totalLiters - a.totalLiters);
  }, [filteredFillings]);

  const searched = useMemo(() => {
    if (!search) return vehicleConsumptions;
    const s = search.toLowerCase();
    return vehicleConsumptions.filter(v => v.vehicle.toLowerCase().includes(s) || v.plate.toLowerCase().includes(s));
  }, [vehicleConsumptions, search]);

  const kpis = useMemo(() => {
    const totalLiters = searched.reduce((s, v) => s + v.totalLiters, 0);
    const totalCost = searched.reduce((s, v) => s + v.totalCost, 0);
    const effs = searched.filter(v => v.avgEfficiency > 0);
    const avgEff = effs.length > 0 ? Math.round((effs.reduce((s, v) => s + v.avgEfficiency, 0) / effs.length) * 10) / 10 : 0;
    const highConsumers = searched.filter(v => v.avgEfficiency > 0 && v.avgEfficiency < 6).length;
    return { totalLiters, totalCost, avgEff, vehicleCount: searched.length, highConsumers };
  }, [searched]);

  const printVehicleReport = (v: VehicleConsumption) => {
    const content = buildInfoGridHTML([
      { label: "المركبة", value: v.vehicle },
      { label: "رقم اللوحة", value: v.plate || "-" },
      { label: "عدد التعبئات", value: String(v.fillingCount) },
      { label: "إجمالي الوقود", value: `${v.totalLiters.toLocaleString()} لتر` },
      { label: "إجمالي التكلفة", value: `${v.totalCost.toLocaleString()} ريال` },
      { label: "المسافة المقطوعة", value: v.totalKm > 0 ? `${v.totalKm.toLocaleString()} كم` : "-" },
      { label: "كفاءة الوقود", value: v.avgEfficiency > 0 ? `${v.avgEfficiency} كم/لتر` : "-" },
      { label: "التكلفة/كم", value: v.costPerKm > 0 ? `${v.costPerKm} ريال` : "-" },
      { label: "المعدل الشهري", value: `${v.monthlyAvgLiters} لتر` },
      { label: "التكلفة الشهرية", value: `${v.monthlyAvgCost.toLocaleString()} ريال` },
      { label: "آخر تعبئة", value: v.lastFilling },
      { label: "اتجاه الكفاءة", value: v.trend === "up" ? "تحسن ↑" : v.trend === "down" ? "انخفاض ↓" : "مستقر →" },
    ]);
    const html = buildPrintHTML(`تقرير استهلاك الوقود - ${v.vehicle}`, undefined, content);
    const win = window.open("", "_blank");
    if (win) { win.document.write(html); win.document.close(); win.print(); }
  };

  const exportCsv = () => {
    const headers = ["المركبة", "اللوحة", "الوقود (لتر)", "التكلفة (ريال)", "المسافة (كم)", "الكفاءة (كم/لتر)", "التكلفة/كم", "المعدل الشهري (لتر)", "آخر تعبئة"];
    const rows = searched.map(v => [v.vehicle, v.plate, v.totalLiters, v.totalCost, v.totalKm, v.avgEfficiency, v.costPerKm, v.monthlyAvgLiters, v.lastFilling]);
    const csv = "\uFEFF" + [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `متابعة_الاستهلاك_${new Date().toISOString().split("T")[0]}.csv`; a.click();
    toast.success("تم تصدير البيانات بنجاح");
  };

  const getEfficiencyBadge = (eff: number) => {
    if (eff <= 0) return <span className="text-muted-foreground">-</span>;
    if (eff < 6) return <Badge variant="outline" className="text-[10px] border-destructive text-destructive">{eff} كم/لتر</Badge>;
    if (eff < 10) return <Badge variant="outline" className="text-[10px] border-yellow-500 text-yellow-600">{eff} كم/لتر</Badge>;
    return <Badge variant="outline" className="text-[10px] border-emerald-500 text-emerald-600">{eff} كم/لتر</Badge>;
  };

  const getTrendIcon = (trend: string) => {
    if (trend === "up") return <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />;
    if (trend === "down") return <TrendingDown className="h-3.5 w-3.5 text-destructive" />;
    return <Activity className="h-3.5 w-3.5 text-muted-foreground" />;
  };

  const aiContext = `متابعة استهلاك الوقود: ${kpis.vehicleCount} مركبة، إجمالي ${kpis.totalLiters} لتر، تكلفة ${kpis.totalCost} ريال، كفاءة متوسطة ${kpis.avgEff} كم/لتر، مركبات عالية الاستهلاك: ${kpis.highConsumers}. أعلى 3 مركبات استهلاكاً: ${searched.slice(0, 3).map(v => `${v.vehicle}(${v.totalLiters}لتر)`).join(", ")}`;

  return (
    <Layout title="متابعة الاستهلاك" subtitle="تحليل استهلاك الوقود لكل مركبة ومتابعة المؤشرات الشهرية والسنوية">
      <div className="space-y-5" dir="rtl">
        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <StatCard title="عدد المركبات" value={kpis.vehicleCount} icon={Car} variant="blue" />
          <StatCard title="إجمالي الوقود" value={`${kpis.totalLiters.toLocaleString()}`} icon={Fuel} variant="emerald" subtitle="لتر" />
          <StatCard title="إجمالي التكلفة" value={`${kpis.totalCost.toLocaleString()}`} icon={BarChart3} variant="teal" subtitle="ريال" />
          <StatCard title="كفاءة متوسطة" value={`${kpis.avgEff}`} icon={Gauge} variant="sky" subtitle="كم / لتر" />
          <StatCard title="استهلاك مرتفع" value={kpis.highConsumers} icon={AlertTriangle} variant="rose" subtitle="مركبة" />
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative sm:col-span-1">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="بحث بالمركبة أو اللوحة..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
          </div>
          <Select value={filterPeriod} onValueChange={setFilterPeriod}>
            <SelectTrigger><SelectValue placeholder="الفترة" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل الفترات</SelectItem>
              <SelectItem value="1m">آخر شهر</SelectItem>
              <SelectItem value="3m">آخر 3 أشهر</SelectItem>
              <SelectItem value="6m">آخر 6 أشهر</SelectItem>
              <SelectItem value="12m">آخر سنة</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex items-center gap-2 justify-end">
            <Badge variant="outline" className="text-xs">{searched.length} مركبة</Badge>
            <Button size="sm" variant="outline" onClick={exportCsv}><FileDown className="h-4 w-4 ml-1" /> تصدير</Button>
          </div>
        </div>

        {/* Consumption Table */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Car className="h-4 w-4 text-primary" /> استهلاك الوقود لكل مركبة
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead className="text-right">المركبة</TableHead>
                  <TableHead className="text-right">اللوحة</TableHead>
                  <TableHead className="text-right">الوقود (لتر)</TableHead>
                  <TableHead className="text-right">التكلفة (ريال)</TableHead>
                  <TableHead className="text-right">المسافة (كم)</TableHead>
                  <TableHead className="text-right">الكفاءة</TableHead>
                  <TableHead className="text-right">التكلفة/كم</TableHead>
                  <TableHead className="text-right">المعدل الشهري</TableHead>
                  <TableHead className="text-right">الاتجاه</TableHead>
                  <TableHead className="text-right">إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {searched.length === 0 ? (
                  <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">لا توجد بيانات</TableCell></TableRow>
                ) : searched.map(v => (
                  <TableRow key={v.vehicle} className="hover:bg-muted/20 cursor-pointer" onClick={() => { setSelectedVehicle(v); setShowDetail(true); }}>
                    <TableCell className="text-xs font-medium">{v.vehicle}</TableCell>
                    <TableCell className="text-xs">{v.plate || "-"}</TableCell>
                    <TableCell className="text-xs font-bold">{v.totalLiters.toLocaleString()}</TableCell>
                    <TableCell className="text-xs">{v.totalCost.toLocaleString()}</TableCell>
                    <TableCell className="text-xs">{v.totalKm > 0 ? v.totalKm.toLocaleString() : "-"}</TableCell>
                    <TableCell>{getEfficiencyBadge(v.avgEfficiency)}</TableCell>
                    <TableCell className="text-xs">{v.costPerKm > 0 ? `${v.costPerKm} ريال` : "-"}</TableCell>
                    <TableCell className="text-xs">{v.monthlyAvgLiters > 0 ? `${v.monthlyAvgLiters} لتر` : "-"}</TableCell>
                    <TableCell>{getTrendIcon(v.trend)}</TableCell>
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

        {/* Efficiency Formula Card */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Gauge className="h-4 w-4 text-primary" /> معادلة كفاءة استهلاك الوقود
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <div className="bg-muted/30 rounded-lg p-4 text-center">
                  <p className="text-sm font-bold text-foreground">كفاءة الوقود = المسافة المقطوعة ÷ كمية الوقود</p>
                </div>
                <div className="text-sm space-y-1 text-muted-foreground">
                  <p className="font-bold text-foreground">المؤشرات:</p>
                  <ul className="list-disc list-inside space-y-1">
                    <li>استهلاك الوقود لكل مركبة</li>
                    <li>استهلاك الوقود لكل كيلومتر</li>
                    <li>الاستهلاك الشهري</li>
                    <li>الاستهلاك السنوي</li>
                  </ul>
                </div>
              </div>
              <div className="space-y-3">
                <p className="text-sm font-bold text-foreground">مثال:</p>
                <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                  <li>المسافة = 500 كم</li>
                  <li>الوقود = 50 لتر</li>
                </ul>
                <p className="text-sm text-muted-foreground">الكفاءة =</p>
                <div className="bg-muted/30 rounded-lg p-3 text-center">
                  <p className="text-lg font-bold text-primary">10 كم / لتر</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Monthly Consumption Bars */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Calendar className="h-4 w-4 text-primary" /> الاستهلاك الشهري حسب المركبة
            </CardTitle>
          </CardHeader>
          <CardContent>
            {searched.length === 0 ? (
              <p className="text-center text-muted-foreground text-sm py-6">لا توجد بيانات</p>
            ) : (
              <div className="space-y-2">
                {searched.slice(0, 10).map(v => {
                  const max = searched[0]?.monthlyAvgLiters || 1;
                  return (
                    <div key={v.vehicle} className="grid grid-cols-[100px_1fr_80px_90px] items-center gap-3">
                      <span className="text-xs font-medium truncate">{v.vehicle}</span>
                      <div className="bg-muted/30 rounded-full h-5 overflow-hidden">
                        <div className="bg-primary/70 h-full rounded-full flex items-center justify-end px-2"
                          style={{ width: `${Math.max((v.monthlyAvgLiters / max) * 100, 15)}%` }}>
                          <span className="text-[9px] text-primary-foreground font-bold">{v.monthlyAvgLiters} لتر/شهر</span>
                        </div>
                      </div>
                      <span className="text-[10px] text-muted-foreground text-left">{v.fillingCount} تعبئة</span>
                      <span className="text-[10px] text-muted-foreground text-left">{v.monthlyAvgCost.toLocaleString()} ريال/شهر</span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <FleetAIPanel context={aiContext} activeTab="consumption" />

        {/* Detail Sheet */}
        <Sheet open={showDetail} onOpenChange={setShowDetail}>
          <SheetContent side="left" className="w-[420px] overflow-y-auto" dir="rtl">
            {selectedVehicle && (
              <>
                <SheetHeader>
                  <SheetTitle className="flex items-center gap-2 text-base">
                    <Car className="h-5 w-5 text-primary" /> {selectedVehicle.vehicle}
                  </SheetTitle>
                </SheetHeader>
                <div className="mt-4 space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: "رقم اللوحة", value: selectedVehicle.plate || "-" },
                      { label: "عدد التعبئات", value: selectedVehicle.fillingCount },
                      { label: "إجمالي الوقود", value: `${selectedVehicle.totalLiters.toLocaleString()} لتر` },
                      { label: "إجمالي التكلفة", value: `${selectedVehicle.totalCost.toLocaleString()} ريال` },
                      { label: "المسافة المقطوعة", value: selectedVehicle.totalKm > 0 ? `${selectedVehicle.totalKm.toLocaleString()} كم` : "-" },
                      { label: "كفاءة الوقود", value: selectedVehicle.avgEfficiency > 0 ? `${selectedVehicle.avgEfficiency} كم/لتر` : "-" },
                      { label: "التكلفة/كم", value: selectedVehicle.costPerKm > 0 ? `${selectedVehicle.costPerKm} ريال` : "-" },
                      { label: "المعدل الشهري", value: `${selectedVehicle.monthlyAvgLiters} لتر` },
                      { label: "التكلفة الشهرية", value: `${selectedVehicle.monthlyAvgCost.toLocaleString()} ريال` },
                      { label: "آخر تعبئة", value: selectedVehicle.lastFilling },
                    ].map((item, i) => (
                      <div key={i} className="bg-muted/20 rounded-lg p-3">
                        <p className="text-[10px] text-muted-foreground">{item.label}</p>
                        <p className="text-sm font-bold">{item.value}</p>
                      </div>
                    ))}
                  </div>

                  <div className="bg-muted/20 rounded-lg p-3">
                    <p className="text-[10px] text-muted-foreground mb-1">اتجاه الكفاءة</p>
                    <div className="flex items-center gap-2">
                      {getTrendIcon(selectedVehicle.trend)}
                      <span className="text-sm font-medium">
                        {selectedVehicle.trend === "up" ? "تحسن في الكفاءة" : selectedVehicle.trend === "down" ? "انخفاض في الكفاءة" : "مستقر"}
                      </span>
                    </div>
                  </div>

                  {selectedVehicle.avgEfficiency > 0 && selectedVehicle.avgEfficiency < 6 && (
                    <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3">
                      <div className="flex items-center gap-2 text-destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <span className="text-xs font-bold">تنبيه: كفاءة منخفضة</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        كفاءة هذه المركبة ({selectedVehicle.avgEfficiency} كم/لتر) أقل من الحد الطبيعي. يُوصى بفحص المحرك ونظام الوقود.
                      </p>
                    </div>
                  )}
                </div>
              </>
            )}
          </SheetContent>
        </Sheet>
      </div>
    </Layout>
  );
}
