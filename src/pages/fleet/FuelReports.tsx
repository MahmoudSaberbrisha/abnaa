import { useState, useMemo, useCallback, useEffect } from "react"; // fuel-reports
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { StatCard } from "@/components/StatCard";
import { FleetAIPanel } from "@/components/fleet/FleetAIPanel";
import { buildPrintHTML, buildInfoGridHTML } from "@/components/PrintFormView";
import { supabase } from "@/integrations/supabase/client";
import {
  FileText, Car, Users, Fuel, CreditCard, BarChart3, TrendingUp,
  Search, Printer, FileDown, Calendar, Filter, Eye, DollarSign
} from "lucide-react";
import { toast } from "@/components/ui/sonner";

// ===== Types =====
interface Filling {
  id: string; vehicle: string; plate_number: string; driver: string;
  filling_date: string; quantity_liters: number; total_cost: number;
  odometer_reading: number; efficiency_km_per_liter: number;
  fuel_type?: string; station?: string; card_number?: string;
}

interface FuelCard {
  id: string; card_number: string; vehicle: string; driver: string;
  monthly_limit: number; current_balance: number; status: string;
  last_recharge_date?: string;
}

type ReportType = "vehicle" | "driver" | "fillings" | "cards" | "efficiency" | "monthly";

const reportTypes: { key: ReportType; label: string; icon: any; description: string }[] = [
  { key: "vehicle", label: "تقرير استهلاك الوقود لكل مركبة", icon: Car, description: "تفصيل استهلاك كل مركبة من الوقود والتكاليف" },
  { key: "driver", label: "تقرير استهلاك الوقود لكل سائق", icon: Users, description: "تحليل استهلاك كل سائق ومقارنة الأداء" },
  { key: "fillings", label: "تقرير تعبئة الوقود", icon: Fuel, description: "سجل جميع عمليات التعبئة مع التفاصيل" },
  { key: "cards", label: "تقرير شرائح الوقود", icon: CreditCard, description: "حالة الشرائح والأرصدة والاستهلاك" },
  { key: "efficiency", label: "تقرير تحليل الكفاءة", icon: BarChart3, description: "تحليل كفاءة الاستهلاك ومقارنة بالمعايير" },
  { key: "monthly", label: "تقرير التكاليف الشهرية", icon: DollarSign, description: "ملخص التكاليف الشهرية والمقارنة بين الفترات" },
];

// ===== Component =====
export default function FuelReports() {
  const [fillings, setFillings] = useState<Filling[]>([]);
  const [cards, setCards] = useState<FuelCard[]>([]);
  const [activeReport, setActiveReport] = useState<ReportType>("vehicle");
  const [search, setSearch] = useState("");
  const [filterPeriod, setFilterPeriod] = useState("all");
  const [filterMonth, setFilterMonth] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const [previewHtml, setPreviewHtml] = useState("");

  const fetchData = useCallback(async () => {
    const [fillRes, cardRes] = await Promise.all([
      supabase.from("fuel_fillings").select("*").order("filling_date", { ascending: false }),
      supabase.from("fuel_cards").select("*").order("card_number"),
    ]);
    if (fillRes.data) setFillings(fillRes.data as Filling[]);
    if (cardRes.data) setCards(cardRes.data as FuelCard[]);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // ===== Filtered Data =====
  const filteredFillings = useMemo(() => {
    let data = [...fillings];
    if (filterPeriod !== "all") {
      const now = new Date();
      const cutoff = new Date();
      if (filterPeriod === "month") cutoff.setMonth(now.getMonth() - 1);
      if (filterPeriod === "quarter") cutoff.setMonth(now.getMonth() - 3);
      if (filterPeriod === "year") cutoff.setFullYear(now.getFullYear() - 1);
      data = data.filter(f => new Date(f.filling_date) >= cutoff);
    }
    if (filterMonth) {
      data = data.filter(f => f.filling_date.startsWith(filterMonth));
    }
    if (search) {
      const s = search.toLowerCase();
      data = data.filter(f =>
        f.vehicle?.toLowerCase().includes(s) ||
        f.driver?.toLowerCase().includes(s) ||
        f.plate_number?.toLowerCase().includes(s)
      );
    }
    return data;
  }, [fillings, search, filterPeriod, filterMonth]);

  // ===== Report Data Generators =====
  const vehicleReport = useMemo(() => {
    const map = new Map<string, { vehicle: string; plate: string; totalLiters: number; totalCost: number; fillCount: number; avgEfficiency: number }>();
    filteredFillings.forEach(f => {
      const key = f.vehicle;
      const existing = map.get(key) || { vehicle: f.vehicle, plate: f.plate_number, totalLiters: 0, totalCost: 0, fillCount: 0, avgEfficiency: 0 };
      existing.totalLiters += f.quantity_liters;
      existing.totalCost += f.total_cost;
      existing.fillCount++;
      existing.avgEfficiency = (existing.avgEfficiency * (existing.fillCount - 1) + (f.efficiency_km_per_liter || 0)) / existing.fillCount;
      map.set(key, existing);
    });
    return Array.from(map.values()).sort((a, b) => b.totalCost - a.totalCost);
  }, [filteredFillings]);

  const driverReport = useMemo(() => {
    const map = new Map<string, { driver: string; totalLiters: number; totalCost: number; fillCount: number; vehicles: Set<string>; avgEfficiency: number }>();
    filteredFillings.forEach(f => {
      const key = f.driver;
      const existing = map.get(key) || { driver: f.driver, totalLiters: 0, totalCost: 0, fillCount: 0, vehicles: new Set<string>(), avgEfficiency: 0 };
      existing.totalLiters += f.quantity_liters;
      existing.totalCost += f.total_cost;
      existing.fillCount++;
      existing.vehicles.add(f.vehicle);
      existing.avgEfficiency = (existing.avgEfficiency * (existing.fillCount - 1) + (f.efficiency_km_per_liter || 0)) / existing.fillCount;
      map.set(key, existing);
    });
    return Array.from(map.values()).sort((a, b) => b.totalCost - a.totalCost);
  }, [filteredFillings]);

  const monthlyReport = useMemo(() => {
    const map = new Map<string, { month: string; totalLiters: number; totalCost: number; fillCount: number; vehicleCount: Set<string>; driverCount: Set<string> }>();
    filteredFillings.forEach(f => {
      const month = f.filling_date.substring(0, 7);
      const existing = map.get(month) || { month, totalLiters: 0, totalCost: 0, fillCount: 0, vehicleCount: new Set<string>(), driverCount: new Set<string>() };
      existing.totalLiters += f.quantity_liters;
      existing.totalCost += f.total_cost;
      existing.fillCount++;
      existing.vehicleCount.add(f.vehicle);
      existing.driverCount.add(f.driver);
      map.set(month, existing);
    });
    return Array.from(map.values()).sort((a, b) => b.month.localeCompare(a.month));
  }, [filteredFillings]);

  const efficiencyReport = useMemo(() => {
    return vehicleReport.map(v => ({
      ...v,
      rating: v.avgEfficiency >= 10 ? "ممتاز" : v.avgEfficiency >= 7 ? "جيد" : v.avgEfficiency >= 4 ? "مقبول" : "ضعيف",
      ratingColor: v.avgEfficiency >= 10 ? "default" as const : v.avgEfficiency >= 7 ? "secondary" as const : v.avgEfficiency >= 4 ? "outline" as const : "destructive" as const,
      benchmark: v.plate?.includes("باص") ? 5 : 10,
    }));
  }, [vehicleReport]);

  // ===== KPIs =====
  const kpis = useMemo(() => ({
    totalReports: reportTypes.length,
    totalFillings: filteredFillings.length,
    totalLiters: filteredFillings.reduce((s, f) => s + f.quantity_liters, 0),
    totalCost: filteredFillings.reduce((s, f) => s + f.total_cost, 0),
    activeCards: cards.filter(c => c.status === "نشطة").length,
    avgEfficiency: filteredFillings.length > 0
      ? filteredFillings.reduce((s, f) => s + (f.efficiency_km_per_liter || 0), 0) / filteredFillings.length
      : 0,
  }), [filteredFillings, cards]);

  // ===== Print Report =====
  const printReport = (title: string, content: string) => {
    const periodLabel = filterPeriod === "all" ? "جميع الفترات" : filterPeriod === "month" ? "آخر شهر" : filterPeriod === "quarter" ? "آخر ربع" : "آخر سنة";
    const html = buildPrintHTML(title, undefined, `<p style="text-align:center;color:#666;margin-bottom:12px">الفترة: ${periodLabel}</p>${content}`);
    setPreviewHtml(html);
    setShowPreview(true);
  };

  const printVehicleReport = () => {
    const rows = vehicleReport.map(v =>
      `<tr><td>${v.vehicle}</td><td>${v.plate}</td><td>${v.totalLiters.toFixed(1)}</td><td>${v.totalCost.toLocaleString()} ر.س</td><td>${v.fillCount}</td><td>${v.avgEfficiency.toFixed(1)} كم/لتر</td></tr>`
    ).join("");
    const content = `<table style="width:100%;border-collapse:collapse;font-size:12px;direction:rtl"><thead><tr style="background:#f0f0f0"><th style="border:1px solid #ddd;padding:6px">المركبة</th><th style="border:1px solid #ddd;padding:6px">اللوحة</th><th style="border:1px solid #ddd;padding:6px">الاستهلاك (لتر)</th><th style="border:1px solid #ddd;padding:6px">التكلفة</th><th style="border:1px solid #ddd;padding:6px">عدد التعبئات</th><th style="border:1px solid #ddd;padding:6px">الكفاءة</th></tr></thead><tbody>${rows}</tbody></table>`;
    printReport("تقرير استهلاك الوقود لكل مركبة", content);
  };

  const printDriverReport = () => {
    const rows = driverReport.map(d =>
      `<tr><td>${d.driver}</td><td>${d.vehicles.size}</td><td>${d.totalLiters.toFixed(1)}</td><td>${d.totalCost.toLocaleString()} ر.س</td><td>${d.fillCount}</td><td>${d.avgEfficiency.toFixed(1)} كم/لتر</td></tr>`
    ).join("");
    const content = `<table style="width:100%;border-collapse:collapse;font-size:12px;direction:rtl"><thead><tr style="background:#f0f0f0"><th style="border:1px solid #ddd;padding:6px">السائق</th><th style="border:1px solid #ddd;padding:6px">عدد المركبات</th><th style="border:1px solid #ddd;padding:6px">الاستهلاك (لتر)</th><th style="border:1px solid #ddd;padding:6px">التكلفة</th><th style="border:1px solid #ddd;padding:6px">التعبئات</th><th style="border:1px solid #ddd;padding:6px">الكفاءة</th></tr></thead><tbody>${rows}</tbody></table>`;
    printReport("تقرير استهلاك الوقود لكل سائق", content);
  };

  const printFillingsReport = () => {
    const rows = filteredFillings.map(f =>
      `<tr><td>${f.filling_date}</td><td>${f.vehicle}</td><td>${f.driver}</td><td>${f.quantity_liters}</td><td>${f.total_cost.toLocaleString()} ر.س</td><td>${f.odometer_reading?.toLocaleString() || "-"}</td><td>${f.efficiency_km_per_liter?.toFixed(1) || "-"} كم/لتر</td></tr>`
    ).join("");
    const content = `<table style="width:100%;border-collapse:collapse;font-size:11px;direction:rtl"><thead><tr style="background:#f0f0f0"><th style="border:1px solid #ddd;padding:5px">التاريخ</th><th style="border:1px solid #ddd;padding:5px">المركبة</th><th style="border:1px solid #ddd;padding:5px">السائق</th><th style="border:1px solid #ddd;padding:5px">الكمية (لتر)</th><th style="border:1px solid #ddd;padding:5px">التكلفة</th><th style="border:1px solid #ddd;padding:5px">العداد</th><th style="border:1px solid #ddd;padding:5px">الكفاءة</th></tr></thead><tbody>${rows}</tbody></table>`;
    printReport("تقرير تعبئة الوقود", content);
  };

  const printCardsReport = () => {
    const rows = cards.map(c =>
      `<tr><td>${c.card_number}</td><td>${c.vehicle}</td><td>${c.driver}</td><td>${c.monthly_limit.toLocaleString()} ر.س</td><td>${c.current_balance.toLocaleString()} ر.س</td><td>${((c.current_balance / c.monthly_limit) * 100).toFixed(0)}%</td><td>${c.status}</td></tr>`
    ).join("");
    const content = `<table style="width:100%;border-collapse:collapse;font-size:12px;direction:rtl"><thead><tr style="background:#f0f0f0"><th style="border:1px solid #ddd;padding:6px">رقم الشريحة</th><th style="border:1px solid #ddd;padding:6px">المركبة</th><th style="border:1px solid #ddd;padding:6px">السائق</th><th style="border:1px solid #ddd;padding:6px">الحد الشهري</th><th style="border:1px solid #ddd;padding:6px">الرصيد الحالي</th><th style="border:1px solid #ddd;padding:6px">نسبة الرصيد</th><th style="border:1px solid #ddd;padding:6px">الحالة</th></tr></thead><tbody>${rows}</tbody></table>`;
    printReport("تقرير شرائح الوقود", content);
  };

  const printEfficiencyReport = () => {
    const rows = efficiencyReport.map(e =>
      `<tr><td>${e.vehicle}</td><td>${e.avgEfficiency.toFixed(1)} كم/لتر</td><td>${e.benchmark} كم/لتر</td><td>${((e.avgEfficiency / e.benchmark) * 100).toFixed(0)}%</td><td>${e.rating}</td></tr>`
    ).join("");
    const content = `<table style="width:100%;border-collapse:collapse;font-size:12px;direction:rtl"><thead><tr style="background:#f0f0f0"><th style="border:1px solid #ddd;padding:6px">المركبة</th><th style="border:1px solid #ddd;padding:6px">الكفاءة الفعلية</th><th style="border:1px solid #ddd;padding:6px">المعيار المستهدف</th><th style="border:1px solid #ddd;padding:6px">نسبة التحقيق</th><th style="border:1px solid #ddd;padding:6px">التقييم</th></tr></thead><tbody>${rows}</tbody></table>`;
    printReport("تقرير تحليل الكفاءة", content);
  };

  const printMonthlyReport = () => {
    const rows = monthlyReport.map(m =>
      `<tr><td>${m.month}</td><td>${m.totalLiters.toFixed(1)}</td><td>${m.totalCost.toLocaleString()} ر.س</td><td>${m.fillCount}</td><td>${m.vehicleCount.size}</td><td>${m.driverCount.size}</td></tr>`
    ).join("");
    const content = `<table style="width:100%;border-collapse:collapse;font-size:12px;direction:rtl"><thead><tr style="background:#f0f0f0"><th style="border:1px solid #ddd;padding:6px">الشهر</th><th style="border:1px solid #ddd;padding:6px">الاستهلاك (لتر)</th><th style="border:1px solid #ddd;padding:6px">التكلفة</th><th style="border:1px solid #ddd;padding:6px">التعبئات</th><th style="border:1px solid #ddd;padding:6px">مركبات</th><th style="border:1px solid #ddd;padding:6px">سائقين</th></tr></thead><tbody>${rows}</tbody></table>`;
    printReport("تقرير التكاليف الشهرية", content);
  };

  const printActions: Record<ReportType, () => void> = {
    vehicle: printVehicleReport,
    driver: printDriverReport,
    fillings: printFillingsReport,
    cards: printCardsReport,
    efficiency: printEfficiencyReport,
    monthly: printMonthlyReport,
  };

  // ===== CSV Export =====
  const exportCsv = (headers: string[], rows: string[][], filename: string) => {
    const bom = "\uFEFF";
    const csv = bom + [headers.join(","), ...rows.map(r => r.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
    toast.success("تم تصدير التقرير بنجاح");
  };

  const exportActions: Record<ReportType, () => void> = {
    vehicle: () => exportCsv(
      ["المركبة", "اللوحة", "الاستهلاك (لتر)", "التكلفة", "عدد التعبئات", "الكفاءة"],
      vehicleReport.map(v => [v.vehicle, v.plate, v.totalLiters.toFixed(1), v.totalCost.toString(), v.fillCount.toString(), v.avgEfficiency.toFixed(1)]),
      "fuel-vehicle-report.csv"
    ),
    driver: () => exportCsv(
      ["السائق", "عدد المركبات", "الاستهلاك (لتر)", "التكلفة", "التعبئات", "الكفاءة"],
      driverReport.map(d => [d.driver, d.vehicles.size.toString(), d.totalLiters.toFixed(1), d.totalCost.toString(), d.fillCount.toString(), d.avgEfficiency.toFixed(1)]),
      "fuel-driver-report.csv"
    ),
    fillings: () => exportCsv(
      ["التاريخ", "المركبة", "السائق", "الكمية", "التكلفة", "العداد", "الكفاءة"],
      filteredFillings.map(f => [f.filling_date, f.vehicle, f.driver, f.quantity_liters.toString(), f.total_cost.toString(), (f.odometer_reading || "").toString(), (f.efficiency_km_per_liter || "").toString()]),
      "fuel-fillings-report.csv"
    ),
    cards: () => exportCsv(
      ["رقم الشريحة", "المركبة", "السائق", "الحد الشهري", "الرصيد", "الحالة"],
      cards.map(c => [c.card_number, c.vehicle, c.driver, c.monthly_limit.toString(), c.current_balance.toString(), c.status]),
      "fuel-cards-report.csv"
    ),
    efficiency: () => exportCsv(
      ["المركبة", "الكفاءة", "المعيار", "نسبة التحقيق", "التقييم"],
      efficiencyReport.map(e => [e.vehicle, e.avgEfficiency.toFixed(1), e.benchmark.toString(), ((e.avgEfficiency / e.benchmark) * 100).toFixed(0) + "%", e.rating]),
      "fuel-efficiency-report.csv"
    ),
    monthly: () => exportCsv(
      ["الشهر", "الاستهلاك (لتر)", "التكلفة", "التعبئات", "مركبات", "سائقين"],
      monthlyReport.map(m => [m.month, m.totalLiters.toFixed(1), m.totalCost.toString(), m.fillCount.toString(), m.vehicleCount.size.toString(), m.driverCount.size.toString()]),
      "fuel-monthly-report.csv"
    ),
  };

  // ===== AI Context =====
  const aiContext = `تقارير إدارة الوقود - التقرير الحالي: ${reportTypes.find(r => r.key === activeReport)?.label}
إجمالي التعبئات: ${kpis.totalFillings} | إجمالي اللترات: ${kpis.totalLiters.toFixed(0)} | إجمالي التكلفة: ${kpis.totalCost.toLocaleString()} ر.س
متوسط الكفاءة: ${kpis.avgEfficiency.toFixed(1)} كم/لتر | شرائح نشطة: ${kpis.activeCards}
أعلى مركبة استهلاكاً: ${vehicleReport[0]?.vehicle || "لا يوجد"} (${vehicleReport[0]?.totalLiters.toFixed(0) || 0} لتر)`;

  return (
    <Layout title="تقارير إدارة الوقود">
      <div className="space-y-4 p-4 md:p-6" dir="rtl">
        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard title="أنواع التقارير" value={kpis.totalReports} icon={FileText} variant="blue" />
          <StatCard title="إجمالي التعبئات" value={kpis.totalFillings} icon={Fuel} variant="emerald" />
          <StatCard title="إجمالي اللترات" value={`${kpis.totalLiters.toFixed(0)}`} icon={Fuel} variant="amber" />
          <StatCard title="إجمالي التكلفة" value={`${kpis.totalCost.toLocaleString()}`} icon={DollarSign} variant="rose" />
          <StatCard title="شرائح نشطة" value={kpis.activeCards} icon={CreditCard} variant="violet" />
          <StatCard title="متوسط الكفاءة" value={`${kpis.avgEfficiency.toFixed(1)}`} icon={TrendingUp} variant="blue" />
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-3">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="relative">
                <Search className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث بالمركبة أو السائق..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
              </div>
              <Select value={filterPeriod} onValueChange={setFilterPeriod}>
                <SelectTrigger><Filter className="h-4 w-4 ml-2" /><SelectValue placeholder="الفترة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الفترات</SelectItem>
                  <SelectItem value="month">آخر شهر</SelectItem>
                  <SelectItem value="quarter">آخر ربع سنة</SelectItem>
                  <SelectItem value="year">آخر سنة</SelectItem>
                </SelectContent>
              </Select>
              <Input type="month" value={filterMonth} onChange={e => setFilterMonth(e.target.value)} placeholder="شهر محدد" />
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" className="gap-1" onClick={() => printActions[activeReport]()}>
                  <Printer className="h-4 w-4" /> طباعة
                </Button>
                <Button variant="outline" size="sm" className="gap-1" onClick={() => exportActions[activeReport]()}>
                  <FileDown className="h-4 w-4" /> تصدير
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Report Tabs */}
        <Tabs value={activeReport} onValueChange={v => setActiveReport(v as ReportType)} className="space-y-3" dir="rtl">
          <TabsList className="!grid w-full grid-cols-3 lg:grid-cols-6" dir="rtl">
            {reportTypes.map(rt => {
              const Icon = rt.icon;
              return (
                <TabsTrigger key={rt.key} value={rt.key} className="text-xs gap-1">
                  <Icon className="h-3.5 w-3.5" /> {rt.label.replace("تقرير ", "")}
                </TabsTrigger>
              );
            })}
          </TabsList>

          {/* 1. Vehicle Report */}
          <TabsContent value="vehicle">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2"><Car className="h-5 w-5 text-primary" /> تقرير استهلاك الوقود لكل مركبة</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">#</TableHead>
                      <TableHead className="text-right">المركبة</TableHead>
                      <TableHead className="text-right">اللوحة</TableHead>
                      <TableHead className="text-right">الاستهلاك (لتر)</TableHead>
                      <TableHead className="text-right">التكلفة (ر.س)</TableHead>
                      <TableHead className="text-right">عدد التعبئات</TableHead>
                      <TableHead className="text-right">الكفاءة (كم/لتر)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {vehicleReport.length === 0 ? (
                      <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">لا توجد بيانات</TableCell></TableRow>
                    ) : vehicleReport.map((v, i) => (
                      <TableRow key={v.vehicle}>
                        <TableCell>{i + 1}</TableCell>
                        <TableCell className="font-medium">{v.vehicle}</TableCell>
                        <TableCell>{v.plate}</TableCell>
                        <TableCell>{v.totalLiters.toFixed(1)}</TableCell>
                        <TableCell>{v.totalCost.toLocaleString()}</TableCell>
                        <TableCell>{v.fillCount}</TableCell>
                        <TableCell>
                          <Badge variant={v.avgEfficiency >= 7 ? "default" : v.avgEfficiency >= 4 ? "secondary" : "destructive"}>
                            {v.avgEfficiency.toFixed(1)}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 2. Driver Report */}
          <TabsContent value="driver">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2"><Users className="h-5 w-5 text-primary" /> تقرير استهلاك الوقود لكل سائق</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">#</TableHead>
                      <TableHead className="text-right">السائق</TableHead>
                      <TableHead className="text-right">عدد المركبات</TableHead>
                      <TableHead className="text-right">الاستهلاك (لتر)</TableHead>
                      <TableHead className="text-right">التكلفة (ر.س)</TableHead>
                      <TableHead className="text-right">التعبئات</TableHead>
                      <TableHead className="text-right">الكفاءة (كم/لتر)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {driverReport.length === 0 ? (
                      <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">لا توجد بيانات</TableCell></TableRow>
                    ) : driverReport.map((d, i) => (
                      <TableRow key={d.driver}>
                        <TableCell>{i + 1}</TableCell>
                        <TableCell className="font-medium">{d.driver}</TableCell>
                        <TableCell>{d.vehicles.size}</TableCell>
                        <TableCell>{d.totalLiters.toFixed(1)}</TableCell>
                        <TableCell>{d.totalCost.toLocaleString()}</TableCell>
                        <TableCell>{d.fillCount}</TableCell>
                        <TableCell>
                          <Badge variant={d.avgEfficiency >= 7 ? "default" : "secondary"}>
                            {d.avgEfficiency.toFixed(1)}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 3. Fillings Report */}
          <TabsContent value="fillings">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2"><Fuel className="h-5 w-5 text-primary" /> تقرير تعبئة الوقود</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">#</TableHead>
                      <TableHead className="text-right">التاريخ</TableHead>
                      <TableHead className="text-right">المركبة</TableHead>
                      <TableHead className="text-right">السائق</TableHead>
                      <TableHead className="text-right">الكمية (لتر)</TableHead>
                      <TableHead className="text-right">التكلفة (ر.س)</TableHead>
                      <TableHead className="text-right">العداد</TableHead>
                      <TableHead className="text-right">الكفاءة</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredFillings.length === 0 ? (
                      <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">لا توجد بيانات</TableCell></TableRow>
                    ) : filteredFillings.map((f, i) => (
                      <TableRow key={f.id}>
                        <TableCell>{i + 1}</TableCell>
                        <TableCell>{f.filling_date}</TableCell>
                        <TableCell className="font-medium">{f.vehicle}</TableCell>
                        <TableCell>{f.driver}</TableCell>
                        <TableCell>{f.quantity_liters}</TableCell>
                        <TableCell>{f.total_cost.toLocaleString()}</TableCell>
                        <TableCell>{f.odometer_reading?.toLocaleString() || "-"}</TableCell>
                        <TableCell>{f.efficiency_km_per_liter?.toFixed(1) || "-"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 4. Cards Report */}
          <TabsContent value="cards">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2"><CreditCard className="h-5 w-5 text-primary" /> تقرير شرائح الوقود</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">#</TableHead>
                      <TableHead className="text-right">رقم الشريحة</TableHead>
                      <TableHead className="text-right">المركبة</TableHead>
                      <TableHead className="text-right">السائق</TableHead>
                      <TableHead className="text-right">الحد الشهري</TableHead>
                      <TableHead className="text-right">الرصيد الحالي</TableHead>
                      <TableHead className="text-right">نسبة الرصيد</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {cards.length === 0 ? (
                      <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">لا توجد بيانات</TableCell></TableRow>
                    ) : cards.map((c, i) => {
                      const pct = (c.current_balance / c.monthly_limit) * 100;
                      return (
                        <TableRow key={c.id}>
                          <TableCell>{i + 1}</TableCell>
                          <TableCell className="font-medium">{c.card_number}</TableCell>
                          <TableCell>{c.vehicle}</TableCell>
                          <TableCell>{c.driver}</TableCell>
                          <TableCell>{c.monthly_limit.toLocaleString()} ر.س</TableCell>
                          <TableCell>{c.current_balance.toLocaleString()} ر.س</TableCell>
                          <TableCell>
                            <Badge variant={pct > 50 ? "default" : pct > 20 ? "secondary" : "destructive"}>
                              {pct.toFixed(0)}%
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={c.status === "نشطة" ? "default" : "secondary"}>{c.status}</Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 5. Efficiency Report */}
          <TabsContent value="efficiency">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2"><BarChart3 className="h-5 w-5 text-primary" /> تقرير تحليل الكفاءة</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">#</TableHead>
                      <TableHead className="text-right">المركبة</TableHead>
                      <TableHead className="text-right">الكفاءة الفعلية</TableHead>
                      <TableHead className="text-right">المعيار المستهدف</TableHead>
                      <TableHead className="text-right">نسبة التحقيق</TableHead>
                      <TableHead className="text-right">التقييم</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {efficiencyReport.length === 0 ? (
                      <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">لا توجد بيانات</TableCell></TableRow>
                    ) : efficiencyReport.map((e, i) => (
                      <TableRow key={e.vehicle}>
                        <TableCell>{i + 1}</TableCell>
                        <TableCell className="font-medium">{e.vehicle}</TableCell>
                        <TableCell>{e.avgEfficiency.toFixed(1)} كم/لتر</TableCell>
                        <TableCell>{e.benchmark} كم/لتر</TableCell>
                        <TableCell>{((e.avgEfficiency / e.benchmark) * 100).toFixed(0)}%</TableCell>
                        <TableCell><Badge variant={e.ratingColor}>{e.rating}</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 6. Monthly Report */}
          <TabsContent value="monthly">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2"><Calendar className="h-5 w-5 text-primary" /> تقرير التكاليف الشهرية</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">#</TableHead>
                      <TableHead className="text-right">الشهر</TableHead>
                      <TableHead className="text-right">الاستهلاك (لتر)</TableHead>
                      <TableHead className="text-right">التكلفة (ر.س)</TableHead>
                      <TableHead className="text-right">عدد التعبئات</TableHead>
                      <TableHead className="text-right">عدد المركبات</TableHead>
                      <TableHead className="text-right">عدد السائقين</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {monthlyReport.length === 0 ? (
                      <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">لا توجد بيانات</TableCell></TableRow>
                    ) : monthlyReport.map((m, i) => (
                      <TableRow key={m.month}>
                        <TableCell>{i + 1}</TableCell>
                        <TableCell className="font-medium">{m.month}</TableCell>
                        <TableCell>{m.totalLiters.toFixed(1)}</TableCell>
                        <TableCell>{m.totalCost.toLocaleString()}</TableCell>
                        <TableCell>{m.fillCount}</TableCell>
                        <TableCell>{m.vehicleCount.size}</TableCell>
                        <TableCell>{m.driverCount.size}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Print Preview Sheet */}
        <Sheet open={showPreview} onOpenChange={setShowPreview}>
          <SheetContent side="left" className="w-[90vw] sm:max-w-3xl p-0">
            <SheetHeader className="p-4 border-b">
              <SheetTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5" /> معاينة التقرير
              </SheetTitle>
            </SheetHeader>
            <div className="p-2 h-[calc(100vh-80px)]">
              <div className="flex gap-2 mb-2">
                <Button size="sm" onClick={() => {
                  const w = window.open("", "_blank");
                  if (w) { w.document.write(previewHtml); w.document.close(); w.print(); }
                }}><Printer className="h-4 w-4 ml-1" /> طباعة</Button>
              </div>
              <iframe srcDoc={previewHtml} className="w-full h-full border rounded" title="print-preview" />
            </div>
          </SheetContent>
        </Sheet>

        {/* AI Panel */}
        <FleetAIPanel context={aiContext} activeTab="analysis" />
      </div>
    </Layout>
  );
}
