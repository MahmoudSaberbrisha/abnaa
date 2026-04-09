import { useState, useMemo, useEffect, useCallback } from "react";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatCard } from "@/components/StatCard";
import { FleetAIPanel } from "@/components/fleet/FleetAIPanel";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";
import { useNavigate } from "react-router-dom";
import {
  Fuel, CreditCard, AlertTriangle, DollarSign,
  Car, BarChart3, Gauge, RefreshCw, Activity,
  ChevronLeft, FileDown, Users, TrendingUp, TrendingDown,
  ShieldAlert, Clock
} from "lucide-react";

interface FuelCard { id: string; card_number: string; fuel_company: string; vehicle: string; plate_number: string; driver: string; monthly_limit: number; current_balance: number; status: string; }
interface FuelFilling { id: string; vehicle: string; driver: string; filling_date: string; quantity_liters: number; total_cost: number; odometer_reading: number; efficiency_km_per_liter: number; }
interface FuelRecharge { id: string; recharge_number: string; amount: number; status: string; recharge_date: string; }

const smartAlertTypes = [
  { icon: TrendingUp, label: "تنبيه استهلاك مرتفع", color: "text-destructive" },
  { icon: CreditCard, label: "شريحة وقود قاربت على النفاد", color: "text-yellow-600" },
  { icon: Clock, label: "تعبئة متكررة خلال يوم واحد", color: "text-destructive" },
  { icon: ShieldAlert, label: "تعبئة بدون تسجيل رحلة", color: "text-yellow-600" },
];

export default function FuelDashboard() {
  const navigate = useNavigate();
  const [cards, setCards] = useState<FuelCard[]>([]);
  const [fillings, setFillings] = useState<FuelFilling[]>([]);
  const [recharges, setRecharges] = useState<FuelRecharge[]>([]);
  const [filterPeriod, setFilterPeriod] = useState("month");

  const fetchData = useCallback(async () => {
    const [c, f, r] = await Promise.all([
      supabase.from("fuel_cards").select("*"),
      supabase.from("fuel_fillings").select("*").order("filling_date", { ascending: false }),
      supabase.from("fuel_recharges").select("*").order("recharge_date", { ascending: false }),
    ]);
    setCards((c.data as any[]) || []);
    setFillings((f.data as any[]) || []);
    setRecharges((r.data as any[]) || []);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Period-filtered fillings
  const periodFillings = useMemo(() => {
    if (filterPeriod === "all") return fillings;
    const now = new Date();
    const months = filterPeriod === "month" ? 1 : filterPeriod === "quarter" ? 3 : 12;
    const cutoff = new Date(now.getFullYear(), now.getMonth() - months, 1).toISOString().split("T")[0];
    return fillings.filter(f => f.filling_date >= cutoff);
  }, [fillings, filterPeriod]);

  // Previous period for comparison
  const prevPeriodFillings = useMemo(() => {
    const now = new Date();
    const months = filterPeriod === "month" ? 1 : filterPeriod === "quarter" ? 3 : filterPeriod === "year" ? 12 : 0;
    if (months === 0) return [];
    const cutoffEnd = new Date(now.getFullYear(), now.getMonth() - months, 1).toISOString().split("T")[0];
    const cutoffStart = new Date(now.getFullYear(), now.getMonth() - months * 2, 1).toISOString().split("T")[0];
    return fillings.filter(f => f.filling_date >= cutoffStart && f.filling_date < cutoffEnd);
  }, [fillings, filterPeriod]);

  const kpis = useMemo(() => {
    const totalFuel = Math.round(periodFillings.reduce((s, f) => s + (f.quantity_liters || 0), 0));
    const totalCost = Math.round(periodFillings.reduce((s, f) => s + (f.total_cost || 0), 0));
    const prevFuel = Math.round(prevPeriodFillings.reduce((s, f) => s + (f.quantity_liters || 0), 0));
    const prevCost = Math.round(prevPeriodFillings.reduce((s, f) => s + (f.total_cost || 0), 0));

    const activeCards = cards.filter(c => c.status === "نشطة").length;
    const lowBalance = cards.filter(c => c.status === "نشطة" && c.current_balance < c.monthly_limit * 0.2).length;

    const effs = periodFillings.filter(f => f.efficiency_km_per_liter > 0);
    const avgEff = effs.length > 0 ? Math.round((effs.reduce((s, f) => s + f.efficiency_km_per_liter, 0) / effs.length) * 10) / 10 : 0;
    const prevEffs = prevPeriodFillings.filter(f => f.efficiency_km_per_liter > 0);
    const prevAvgEff = prevEffs.length > 0 ? Math.round((prevEffs.reduce((s, f) => s + f.efficiency_km_per_liter, 0) / prevEffs.length) * 10) / 10 : 0;

    const topVehicleMap = periodFillings.reduce((acc, f) => { acc[f.vehicle] = (acc[f.vehicle] || 0) + (f.quantity_liters || 0); return acc; }, {} as Record<string, number>);
    const topVehicle = Object.entries(topVehicleMap).sort((a, b) => b[1] - a[1])[0];
    const topVehicleName = topVehicle?.[0] || "-";

    const leastEfficientMap: Record<string, { total: number; count: number }> = {};
    periodFillings.filter(f => f.efficiency_km_per_liter > 0).forEach(f => {
      if (!leastEfficientMap[f.vehicle]) leastEfficientMap[f.vehicle] = { total: 0, count: 0 };
      leastEfficientMap[f.vehicle].total += f.efficiency_km_per_liter;
      leastEfficientMap[f.vehicle].count++;
    });
    const leastEfficient = Object.entries(leastEfficientMap)
      .map(([v, d]) => ({ v, avg: d.total / d.count }))
      .sort((a, b) => a.avg - b.avg)[0]?.v || "-";

    const fuelTrend = prevFuel > 0 ? Math.round(((totalFuel - prevFuel) / prevFuel) * 100) : 0;
    const costTrend = prevCost > 0 ? Math.round(((totalCost - prevCost) / prevCost) * 100) : 0;
    const effTrend = prevAvgEff > 0 ? Math.round(((avgEff - prevAvgEff) / prevAvgEff) * 100) : 0;

    const uniqueDrivers = new Set(periodFillings.map(f => f.driver)).size;

    return {
      totalFuel, totalCost, activeCards, lowBalance, avgEff,
      topVehicleName, leastEfficient, totalFillings: periodFillings.length,
      pendingRecharges: recharges.filter(r => r.status === "جديد" || r.status === "قيد المراجعة").length,
      fuelTrend, costTrend, effTrend, uniqueDrivers,
    };
  }, [cards, periodFillings, prevPeriodFillings, recharges]);

  // Smart Alerts
  const alerts = useMemo(() => {
    const a: { type: string; message: string; severity: string; icon: typeof AlertTriangle }[] = [];

    // Low balance cards
    cards.filter(c => c.status === "نشطة" && c.current_balance < c.monthly_limit * 0.2).forEach(c => {
      a.push({ type: "شريحة وقود قاربت على النفاد", message: `شريحة ${c.card_number} (${c.vehicle}) - الرصيد: ${c.current_balance} ريال`, severity: "warning", icon: CreditCard });
    });

    // Duplicate fillings same day
    const dayMap: Record<string, number> = {};
    periodFillings.forEach(f => { const key = `${f.vehicle}|${f.filling_date}`; dayMap[key] = (dayMap[key] || 0) + 1; });
    Object.entries(dayMap).filter(([, v]) => v > 1).forEach(([k, v]) => {
      const [veh] = k.split("|");
      a.push({ type: "تعبئة متكررة خلال يوم واحد", message: `${v} تعبئات لـ ${veh} في يوم واحد`, severity: "danger", icon: Clock });
    });

    // High consumption vehicles (above average by 50%)
    const avgQty = periodFillings.length > 0 ? periodFillings.reduce((s, f) => s + (f.quantity_liters || 0), 0) / periodFillings.length : 0;
    periodFillings.filter(f => f.quantity_liters > avgQty * 1.5 && avgQty > 0).forEach(f => {
      a.push({ type: "تنبيه استهلاك مرتفع", message: `${f.vehicle} - ${f.quantity_liters} لتر (المتوسط ${Math.round(avgQty)} لتر)`, severity: "danger", icon: TrendingUp });
    });

    // Filling without trip (no odometer change)
    periodFillings.filter(f => !f.odometer_reading || f.odometer_reading === 0).forEach(f => {
      a.push({ type: "تعبئة بدون تسجيل رحلة", message: `${f.vehicle} بتاريخ ${f.filling_date} - بدون قراءة عداد`, severity: "warning", icon: ShieldAlert });
    });

    return a;
  }, [cards, periodFillings]);

  // Vehicle consumption analysis
  const vehicleConsumption = useMemo(() => {
    const map: Record<string, { fuel: number; cost: number; count: number }> = {};
    periodFillings.forEach(f => {
      if (!map[f.vehicle]) map[f.vehicle] = { fuel: 0, cost: 0, count: 0 };
      map[f.vehicle].fuel += f.quantity_liters || 0;
      map[f.vehicle].cost += f.total_cost || 0;
      map[f.vehicle].count++;
    });
    return Object.entries(map).sort((a, b) => b[1].fuel - a[1].fuel).slice(0, 8);
  }, [periodFillings]);

  const getTrendBadge = (trend: number, inverse = false) => {
    if (trend === 0) return null;
    const isPositive = inverse ? trend < 0 : trend > 0;
    return (
      <Badge variant="outline" className={`text-[9px] ${isPositive ? "border-emerald-500 text-emerald-600" : "border-destructive text-destructive"}`}>
        {trend > 0 ? "+" : ""}{trend}%
        {isPositive ? <TrendingUp className="h-2.5 w-2.5 ms-0.5" /> : <TrendingDown className="h-2.5 w-2.5 ms-0.5" />}
      </Badge>
    );
  };

  const exportDashboardCsv = () => {
    const headers = ["المؤشر", "القيمة"];
    const rows = [
      ["إجمالي الوقود (لتر)", kpis.totalFuel],
      ["إجمالي التكلفة (ريال)", kpis.totalCost],
      ["متوسط الكفاءة (كم/لتر)", kpis.avgEff],
      ["شرائح نشطة", kpis.activeCards],
      ["رصيد منخفض", kpis.lowBalance],
      ["عدد التعبئات", kpis.totalFillings],
      ["أعلى استهلاكاً", kpis.topVehicleName],
      ["أقل كفاءة", kpis.leastEfficient],
    ];
    const csv = "\uFEFF" + [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `لوحة_الوقود_${new Date().toISOString().split("T")[0]}.csv`; a.click();
    toast.success("تم تصدير البيانات بنجاح");
  };

  const aiContext = `لوحة تحكم إدارة الوقود: ${kpis.activeCards} شريحة نشطة، ${kpis.totalFillings} تعبئة، إجمالي الوقود ${kpis.totalFuel} لتر بتكلفة ${kpis.totalCost} ريال، كفاءة متوسطة ${kpis.avgEff} كم/لتر، ${kpis.lowBalance} شريحة رصيدها منخفض، ${alerts.length} تنبيه ذكي، أعلى استهلاكاً: ${kpis.topVehicleName}، أقل كفاءة: ${kpis.leastEfficient}، ${kpis.uniqueDrivers} سائق نشط. التنبيهات: ${alerts.map(a => a.type).join("، ")}`;

  return (
    <Layout title="إدارة الوقود" subtitle="لوحة التحكم والمراقبة">
      <div className="space-y-5" dir="rtl">
        {/* Period Filter + Export */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Select value={filterPeriod} onValueChange={setFilterPeriod}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="month">الشهر الحالي</SelectItem>
              <SelectItem value="quarter">آخر 3 أشهر</SelectItem>
              <SelectItem value="year">آخر سنة</SelectItem>
              <SelectItem value="all">كل الفترات</SelectItem>
            </SelectContent>
          </Select>
          <div className="grid grid-flow-col auto-cols-max items-center gap-2">
            <Badge variant="outline" className="text-xs">{periodFillings.length} تعبئة</Badge>
            <Badge variant="outline" className="text-xs">{kpis.uniqueDrivers} سائق</Badge>
          </div>
          <div className="grid grid-flow-col auto-cols-max items-center gap-2 justify-end">
            <Button size="sm" variant="outline" onClick={exportDashboardCsv}><FileDown className="h-4 w-4 ml-1" /> تصدير</Button>
            <Button size="sm" variant="outline" onClick={fetchData}><RefreshCw className="h-4 w-4 ml-1" /> تحديث</Button>
          </div>
        </div>

        {/* KPIs with trends */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          <StatCard title="إجمالي الوقود" value={`${kpis.totalFuel}`} icon={Fuel} variant="blue" subtitle="لتر"
            trend={kpis.fuelTrend !== 0 ? { value: `${Math.abs(kpis.fuelTrend)}%`, isPositive: kpis.fuelTrend < 0 } : undefined} />
          <StatCard title="إجمالي التكلفة" value={`${kpis.totalCost.toLocaleString()}`} icon={DollarSign} variant="emerald" subtitle="ريال"
            trend={kpis.costTrend !== 0 ? { value: `${Math.abs(kpis.costTrend)}%`, isPositive: kpis.costTrend < 0 } : undefined} />
          <StatCard title="كفاءة متوسطة" value={`${kpis.avgEff}`} icon={Gauge} variant="teal" subtitle="كم/لتر"
            trend={kpis.effTrend !== 0 ? { value: `${Math.abs(kpis.effTrend)}%`, isPositive: kpis.effTrend > 0 } : undefined} />
          <StatCard title="شرائح نشطة" value={kpis.activeCards} icon={CreditCard} variant="sky" />
          <StatCard title="رصيد منخفض" value={kpis.lowBalance} icon={AlertTriangle} variant="rose" />
          <StatCard title="عدد السائقين" value={kpis.uniqueDrivers} icon={Users} variant="violet" />
          <StatCard title="أعلى استهلاكاً" value={kpis.topVehicleName} icon={Car} variant="yellow" />
          <StatCard title="أقل كفاءة" value={kpis.leastEfficient} icon={Activity} variant="peach" />
        </div>

        {/* Quick Links */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            { label: "شرائح الوقود", sub: "إدارة البطاقات", url: "/fleet/fuel/cards", icon: CreditCard, color: "border-s-primary" },
            { label: "تسجيل تعبئة", sub: "تعبئات الوقود", url: "/fleet/fuel/fillings", icon: Fuel, color: "border-s-emerald-500" },
            { label: "شحن الشرائح", sub: "طلبات الشحن", url: "/fleet/fuel/recharges", icon: RefreshCw, color: "border-s-sky-500" },
            { label: "متابعة الاستهلاك", sub: "تحليل المركبات", url: "/fleet/fuel/consumption", icon: Activity, color: "border-s-violet-500" },
            { label: "تحليل الكفاءة", sub: "تقارير وتحليلات", url: "/fleet/fuel/analysis", icon: BarChart3, color: "border-s-amber-500" },
          ].map(link => (
            <Card key={link.url} className={`cursor-pointer hover:shadow-md transition-shadow border-s-4 ${link.color}`} onClick={() => navigate(link.url)}>
              <CardContent className="p-3 grid grid-flow-col auto-cols-max items-center gap-3">
                <div className="bg-muted/30 p-2 rounded-lg"><link.icon className="h-4 w-4 text-primary" /></div>
                <div><p className="font-bold text-xs">{link.label}</p><p className="text-[10px] text-muted-foreground">{link.sub}</p></div>
                <ChevronLeft className="h-4 w-4 text-muted-foreground" />
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Smart Alerts */}
        <Card className={alerts.length > 0 ? "border-destructive/30 bg-destructive/5" : ""}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm grid grid-flow-col auto-cols-max items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-destructive" /> التنبيهات الذكية ({alerts.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {alerts.length === 0 ? (
              <div className="space-y-2">
                <p className="text-center text-muted-foreground text-sm py-2">لا توجد تنبيهات حالياً ✅</p>
                <p className="text-[10px] text-muted-foreground text-center">أنواع التنبيهات المراقبة:</p>
                <div className="grid grid-cols-2 gap-2">
                  {smartAlertTypes.map((t, i) => (
                    <div key={i} className="grid grid-flow-col auto-cols-max items-center gap-2 text-xs p-2 bg-muted/20 rounded-lg">
                      <t.icon className={`h-3.5 w-3.5 ${t.color}`} />
                      <span>{t.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {alerts.slice(0, 8).map((a, i) => (
                  <div key={i} className={`grid grid-flow-col auto-cols-max items-center gap-2 text-xs p-2 rounded-lg ${a.severity === "danger" ? "bg-destructive/10" : "bg-muted/30"}`}>
                    <a.icon className={`h-3.5 w-3.5 shrink-0 ${a.severity === "danger" ? "text-destructive" : "text-yellow-600"}`} />
                    <Badge variant={a.severity === "danger" ? "destructive" : "outline"} className="text-[9px]">{a.type}</Badge>
                    <span className="text-muted-foreground">{a.message}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Vehicle Consumption */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm grid grid-flow-col auto-cols-max items-center gap-2">
                <BarChart3 className="h-4 w-4 text-primary" /> استهلاك الوقود حسب المركبة
              </CardTitle>
            </CardHeader>
            <CardContent>
              {vehicleConsumption.length === 0 ? (
                <p className="text-center text-muted-foreground text-sm py-8">لا توجد بيانات</p>
              ) : (
                <div className="space-y-2">
                  {vehicleConsumption.map(([vehicle, data]) => {
                    const maxFuel = vehicleConsumption[0]?.[1]?.fuel || 1;
                    return (
                      <div key={vehicle} className="grid grid-cols-[100px_1fr_70px] items-center gap-3">
                        <span className="text-xs font-medium truncate">{vehicle}</span>
                        <div className="bg-muted/30 rounded-full h-5 overflow-hidden">
                          <div className="bg-primary/80 h-full rounded-full grid items-center justify-end px-2 transition-all"
                            style={{ width: `${Math.max((data.fuel / maxFuel) * 100, 15)}%` }}>
                            <span className="text-[9px] text-primary-foreground font-bold">{Math.round(data.fuel)} لتر</span>
                          </div>
                        </div>
                        <span className="text-[10px] text-muted-foreground text-left">{Math.round(data.cost).toLocaleString()} ر</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Fuel Cards Status */}
          <Card>
            <CardHeader className="pb-2">
              <div className="grid grid-flow-col auto-cols-max items-center justify-between w-full">
                <CardTitle className="text-sm grid grid-flow-col auto-cols-max items-center gap-2">
                  <CreditCard className="h-4 w-4 text-primary" /> حالة شرائح الوقود
                </CardTitle>
                <Button variant="ghost" size="sm" className="text-xs" onClick={() => navigate("/fleet/fuel/cards")}>عرض الكل</Button>
              </div>
            </CardHeader>
            <CardContent>
              {cards.length === 0 ? (
                <p className="text-center text-muted-foreground text-sm py-8">لا توجد شرائح مسجلة</p>
              ) : (
                <div className="space-y-2">
                  {cards.filter(c => c.status === "نشطة").slice(0, 6).map(c => {
                    const pct = c.monthly_limit > 0 ? Math.round((c.current_balance / c.monthly_limit) * 100) : 0;
                    return (
                      <div key={c.id} className="grid grid-cols-[8px_1fr_50px] items-center gap-3 p-2 rounded-lg bg-muted/20">
                        <div className={`w-2 h-2 rounded-full ${pct < 20 ? "bg-destructive" : pct < 50 ? "bg-yellow-500" : "bg-emerald-500"}`} />
                        <div className="min-w-0">
                          <div className="grid grid-flow-col auto-cols-max items-center justify-between">
                            <span className="text-xs font-medium truncate">{c.vehicle}</span>
                            <span className="text-[10px] text-muted-foreground">{c.card_number}</span>
                          </div>
                          <div className="w-full bg-muted/40 rounded-full h-1.5 mt-1">
                            <div className={`h-full rounded-full transition-all ${pct < 20 ? "bg-destructive" : pct < 50 ? "bg-yellow-500" : "bg-emerald-500"}`}
                              style={{ width: `${Math.min(pct, 100)}%` }} />
                          </div>
                        </div>
                        <span className="text-xs font-bold text-left">{pct}%</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Dashboard Indicators Table */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm grid grid-flow-col auto-cols-max items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" /> مؤشرات لوحة التحكم
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead className="text-right">المؤشر</TableHead>
                  <TableHead className="text-right">الوصف</TableHead>
                  <TableHead className="text-right">القيمة</TableHead>
                  <TableHead className="text-right">الاتجاه</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="text-xs font-medium">إجمالي الوقود المصروف</TableCell>
                  <TableCell className="text-xs text-muted-foreground">الفترة المحددة</TableCell>
                  <TableCell className="text-xs font-bold">{kpis.totalFuel} لتر</TableCell>
                  <TableCell>{getTrendBadge(kpis.fuelTrend, true)}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="text-xs font-medium">إجمالي التكلفة</TableCell>
                  <TableCell className="text-xs text-muted-foreground">الفترة المحددة</TableCell>
                  <TableCell className="text-xs font-bold">{kpis.totalCost.toLocaleString()} ريال</TableCell>
                  <TableCell>{getTrendBadge(kpis.costTrend, true)}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="text-xs font-medium">متوسط استهلاك المركبات</TableCell>
                  <TableCell className="text-xs text-muted-foreground">كم/لتر</TableCell>
                  <TableCell className="text-xs font-bold">{kpis.avgEff} كم/لتر</TableCell>
                  <TableCell>{getTrendBadge(kpis.effTrend)}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="text-xs font-medium">أعلى مركبة استهلاكاً</TableCell>
                  <TableCell className="text-xs text-muted-foreground">تحليل</TableCell>
                  <TableCell className="text-xs font-bold">{kpis.topVehicleName}</TableCell>
                  <TableCell><Badge variant="outline" className="text-[9px] cursor-pointer" onClick={() => navigate("/fleet/fuel/analysis")}>تحليل</Badge></TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="text-xs font-medium">أقل مركبة كفاءة</TableCell>
                  <TableCell className="text-xs text-muted-foreground">تحليل</TableCell>
                  <TableCell className="text-xs font-bold">{kpis.leastEfficient}</TableCell>
                  <TableCell><Badge variant="outline" className="text-[9px] cursor-pointer" onClick={() => navigate("/fleet/fuel/analysis")}>تحليل</Badge></TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Recent Fillings */}
        <Card>
          <CardHeader className="pb-2">
            <div className="grid grid-flow-col auto-cols-max items-center justify-between w-full">
              <CardTitle className="text-sm grid grid-flow-col auto-cols-max items-center gap-2">
                <Fuel className="h-4 w-4 text-primary" /> آخر التعبئات
              </CardTitle>
              <Button variant="ghost" size="sm" className="text-xs" onClick={() => navigate("/fleet/fuel/fillings")}>عرض الكل</Button>
            </div>
          </CardHeader>
          <CardContent>
            {fillings.length === 0 ? (
              <p className="text-center text-muted-foreground text-sm py-6">لا توجد تعبئات مسجلة</p>
            ) : (
              <div className="space-y-2">
                {fillings.slice(0, 5).map(f => (
                  <div key={f.id} className="grid grid-cols-[auto_1fr_auto_auto_auto_auto] items-center gap-3 text-xs p-2 rounded-lg hover:bg-muted/20">
                    <Fuel className="h-4 w-4 text-primary shrink-0" />
                    <div className="min-w-0">
                      <span className="font-medium">{f.vehicle}</span>
                      <span className="text-muted-foreground ms-2">{f.driver}</span>
                    </div>
                    <span className="text-muted-foreground">{f.filling_date}</span>
                    <span className="font-bold text-primary">{f.quantity_liters} لتر</span>
                    <span className="text-muted-foreground">{f.total_cost} ريال</span>
                    {f.efficiency_km_per_liter > 0 && (
                      <Badge variant="outline" className="text-[9px]">{f.efficiency_km_per_liter} كم/لتر</Badge>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <FleetAIPanel context={aiContext} activeTab="consumption" />
      </div>
    </Layout>
  );
}
