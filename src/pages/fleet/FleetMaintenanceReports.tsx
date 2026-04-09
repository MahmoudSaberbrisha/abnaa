import { useState, useMemo, useCallback, useEffect } from "react";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { StatCard } from "@/components/StatCard";
import { FleetAIPanel } from "@/components/fleet/FleetAIPanel";
import { supabase } from "@/integrations/supabase/client";
import {
  FileText, Car, Users, Wrench, DollarSign, BarChart3,
  Search, Printer, FileDown, Filter, Calendar, RefreshCw,
  Eye, TrendingUp, AlertTriangle, Gauge, Package, Clock,
  ChevronLeft, Star, Activity
} from "lucide-react";
import { toast } from "@/components/ui/sonner";
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, AreaChart, Area, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from "recharts";

const COLORS = ["hsl(var(--primary))", "hsl(var(--secondary))", "hsl(142,71%,45%)", "hsl(220,90%,56%)", "hsl(0,84%,60%)", "hsl(280,67%,55%)", "hsl(30,90%,55%)"];

type WO = {
  id: string; work_order_number: string; vehicle_name: string; plate_number: string | null;
  maintenance_type: string; workshop: string | null; workshop_type: string | null;
  assigned_technician: string | null; start_date: string | null; expected_end_date: string | null;
  actual_end_date: string | null; estimated_cost: number | null; actual_cost: number | null;
  progress: number | null; status: string; parts_used: any; closure_result: string | null;
  notes: string | null; created_at: string;
};

type Report = {
  id: string; report_number: string; vehicle_name: string; plate_number: string | null;
  driver: string | null; report_date: string; issue_type: string; issue_description: string;
  priority: string; status: string; source: string | null; notes: string | null; created_at: string;
};

type SpareInvoice = {
  id: string; invoice_number: string; vendor: string; vehicle_name: string | null;
  invoice_date: string; parts: any; subtotal: number; vat_amount: number;
  grand_total: number; payment_status: string; notes: string | null;
};

export default function FleetMaintenanceReports() {
  const [workOrders, setWorkOrders] = useState<WO[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [spareInvoices, setSpareInvoices] = useState<SpareInvoice[]>([]);
  const [search, setSearch] = useState("");
  const [filterPeriod, setFilterPeriod] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [activeReport, setActiveReport] = useState("maintenance");
  const [detailItem, setDetailItem] = useState<any | null>(null);
  const [detailType, setDetailType] = useState<string>("");

  const fetchData = useCallback(async () => {
    const [w, r, sp] = await Promise.all([
      supabase.from("vehicle_work_orders").select("*").order("created_at", { ascending: false }),
      supabase.from("vehicle_maintenance_reports").select("*").order("created_at", { ascending: false }),
      supabase.from("spare_parts_invoices").select("*").order("created_at", { ascending: false }),
    ]);
    if (w.data) setWorkOrders(w.data as WO[]);
    if (r.data) setReports(r.data as Report[]);
    if (sp.data) setSpareInvoices(sp.data as SpareInvoice[]);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const filterByPeriod = (date: string | null) => {
    if (!date || filterPeriod === "all") return true;
    const d = new Date(date);
    const now = new Date();
    if (filterPeriod === "month") { const c = new Date(); c.setMonth(now.getMonth() - 1); return d >= c; }
    if (filterPeriod === "quarter") { const c = new Date(); c.setMonth(now.getMonth() - 3); return d >= c; }
    if (filterPeriod === "year") { const c = new Date(); c.setFullYear(now.getFullYear() - 1); return d >= c; }
    return true;
  };

  // Filtered data
  const filteredWO = useMemo(() => workOrders.filter(w => {
    if (!filterByPeriod(w.start_date || w.created_at)) return false;
    if (search && !w.vehicle_name?.includes(search) && !w.work_order_number?.includes(search) && !w.workshop?.includes(search)) return false;
    if (filterStatus !== "all" && w.status !== filterStatus) return false;
    return true;
  }), [workOrders, search, filterPeriod, filterStatus]);

  const filteredReports = useMemo(() => reports.filter(r => {
    if (!filterByPeriod(r.report_date || r.created_at)) return false;
    if (search && !r.vehicle_name?.includes(search) && !r.report_number?.includes(search)) return false;
    if (filterStatus !== "all" && r.status !== filterStatus) return false;
    return true;
  }), [reports, search, filterPeriod, filterStatus]);

  const filteredSpare = useMemo(() => spareInvoices.filter(s => {
    if (!filterByPeriod(s.invoice_date)) return false;
    if (search && !s.vendor?.includes(search) && !s.invoice_number?.includes(search) && !s.vehicle_name?.includes(search)) return false;
    return true;
  }), [spareInvoices, search, filterPeriod]);

  // ===== KPIs =====
  const kpis = useMemo(() => {
    const totalCostWO = filteredWO.reduce((s, w) => s + (w.actual_cost || w.estimated_cost || 0), 0);
    const totalCostSpare = filteredSpare.reduce((s, sp) => s + (sp.grand_total || 0), 0);
    const closedWO = filteredWO.filter(w => w.status === "مغلق");
    const avgDays = closedWO.length > 0
      ? closedWO.reduce((s, w) => {
          const start = new Date(w.start_date || w.created_at);
          const end = new Date(w.actual_end_date || w.created_at);
          return s + Math.max(1, Math.ceil((end.getTime() - start.getTime()) / 86400000));
        }, 0) / closedWO.length
      : 0;
    const urgentReports = filteredReports.filter(r => r.priority === "عاجل" || r.priority === "حرج").length;
    const uniqueVehicles = new Set(filteredWO.map(w => w.vehicle_name)).size;
    const costVariance = filteredWO.reduce((s, w) => s + ((w.actual_cost || 0) - (w.estimated_cost || 0)), 0);
    return {
      totalOrders: filteredWO.length,
      totalReports: filteredReports.length,
      totalCost: totalCostWO + totalCostSpare,
      maintenanceCost: totalCostWO,
      spareCost: totalCostSpare,
      avgRepairDays: avgDays.toFixed(1),
      urgentReports,
      uniqueVehicles,
      closedOrders: closedWO.length,
      costVariance,
    };
  }, [filteredWO, filteredReports, filteredSpare]);

  // ===== Report 1: Vehicle Maintenance Summary =====
  const vehicleSummary = useMemo(() => {
    const map = new Map<string, { vehicle: string; woCount: number; reportCount: number; totalCost: number; avgDays: number; days: number[] }>();
    filteredWO.forEach(w => {
      const e = map.get(w.vehicle_name) || { vehicle: w.vehicle_name, woCount: 0, reportCount: 0, totalCost: 0, avgDays: 0, days: [] };
      e.woCount++;
      e.totalCost += (w.actual_cost || w.estimated_cost || 0);
      if (w.start_date && w.actual_end_date) {
        e.days.push(Math.max(1, Math.ceil((new Date(w.actual_end_date).getTime() - new Date(w.start_date).getTime()) / 86400000)));
      }
      map.set(w.vehicle_name, e);
    });
    filteredReports.forEach(r => {
      const e = map.get(r.vehicle_name);
      if (e) e.reportCount++;
      else map.set(r.vehicle_name, { vehicle: r.vehicle_name, woCount: 0, reportCount: 1, totalCost: 0, avgDays: 0, days: [] });
    });
    return Array.from(map.values()).map(v => ({
      ...v,
      avgDays: v.days.length > 0 ? (v.days.reduce((a, b) => a + b, 0) / v.days.length).toFixed(1) : "-",
    })).sort((a, b) => b.totalCost - a.totalCost);
  }, [filteredWO, filteredReports]);

  // ===== Report 2: Cost Report =====
  const costReport = useMemo(() => filteredWO.map(w => ({
    ...w,
    diff: (w.actual_cost || 0) - (w.estimated_cost || 0),
  })), [filteredWO]);

  // ===== Report 3: Faults Report =====
  const faultsByType = useMemo(() => {
    const map: Record<string, number> = {};
    filteredReports.forEach(r => { map[r.issue_type] = (map[r.issue_type] || 0) + 1; });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [filteredReports]);

  // ===== Report 4: Spare Parts Report =====
  const spareSummary = useMemo(() => {
    const vendorMap = new Map<string, { vendor: string; invoiceCount: number; totalCost: number; partsCount: number }>();
    filteredSpare.forEach(s => {
      const e = vendorMap.get(s.vendor) || { vendor: s.vendor, invoiceCount: 0, totalCost: 0, partsCount: 0 };
      e.invoiceCount++;
      e.totalCost += (s.grand_total || 0);
      e.partsCount += Array.isArray(s.parts) ? s.parts.length : 0;
      vendorMap.set(s.vendor, e);
    });
    return Array.from(vendorMap.values()).sort((a, b) => b.totalCost - a.totalCost);
  }, [filteredSpare]);

  // ===== Report 5: Workshop Report =====
  const workshopData = useMemo(() => {
    const map = new Map<string, { workshop: string; type: string; count: number; cost: number; avgDays: number; days: number[] }>();
    filteredWO.filter(w => w.workshop).forEach(w => {
      const e = map.get(w.workshop!) || { workshop: w.workshop!, type: w.workshop_type || "-", count: 0, cost: 0, avgDays: 0, days: [] };
      e.count++;
      e.cost += (w.actual_cost || w.estimated_cost || 0);
      if (w.start_date && w.actual_end_date) {
        e.days.push(Math.max(1, Math.ceil((new Date(w.actual_end_date).getTime() - new Date(w.start_date).getTime()) / 86400000)));
      }
      map.set(w.workshop!, e);
    });
    return Array.from(map.values()).map(v => ({
      ...v,
      avgDays: v.days.length > 0 ? (v.days.reduce((a, b) => a + b, 0) / v.days.length).toFixed(1) : "-",
    })).sort((a, b) => b.cost - a.cost);
  }, [filteredWO]);

  // ===== Report 6: Vehicle Performance =====
  const performanceData = useMemo(() => {
    return vehicleSummary.map(v => {
      const faultCount = filteredReports.filter(r => r.vehicle_name === v.vehicle).length;
      const costPerFault = faultCount > 0 ? Math.round(v.totalCost / faultCount) : 0;
      let rating: string;
      let score: number;
      if (faultCount <= 1 && v.totalCost < 5000) { rating = "ممتاز"; score = 5; }
      else if (faultCount <= 3 && v.totalCost < 15000) { rating = "جيد"; score = 3; }
      else { rating = "يحتاج متابعة"; score = 1; }
      return { ...v, faultCount, costPerFault, rating, score };
    });
  }, [vehicleSummary, filteredReports]);

  // ===== Charts =====
  const costByMonth = useMemo(() => {
    const map: Record<string, number> = {};
    filteredWO.forEach(w => {
      const d = w.start_date || w.created_at;
      const key = d?.substring(0, 7) || "";
      if (key) map[key] = (map[key] || 0) + (w.actual_cost || w.estimated_cost || 0);
    });
    return Object.entries(map).sort().slice(-6).map(([month, cost]) => ({ month: month.substring(5), cost }));
  }, [filteredWO]);

  const statusDist = useMemo(() => {
    const map: Record<string, number> = {};
    filteredWO.forEach(w => { map[w.status] = (map[w.status] || 0) + 1; });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [filteredWO]);

  const maintenanceTypeDist = useMemo(() => {
    const map: Record<string, number> = {};
    filteredWO.forEach(w => { map[w.maintenance_type] = (map[w.maintenance_type] || 0) + 1; });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [filteredWO]);

  // ===== Export =====
  const exportCsv = (headers: string[], rows: string[][], filename: string) => {
    if (!rows.length) return toast.error("لا توجد بيانات للتصدير");
    const csv = "\uFEFF" + [headers.join(","), ...rows.map(r => r.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = filename; a.click();
    toast.success("تم تصدير التقرير");
  };

  const getExportData = () => {
    switch (activeReport) {
      case "maintenance": return { headers: ["المركبة", "أوامر العمل", "البلاغات", "التكلفة", "متوسط الأيام"], rows: vehicleSummary.map(v => [v.vehicle, String(v.woCount), String(v.reportCount), String(v.totalCost), String(v.avgDays)]) };
      case "costs": return { headers: ["رقم الأمر", "المركبة", "النوع", "الورشة", "التقديرية", "الفعلية", "الفرق"], rows: costReport.map(w => [w.work_order_number, w.vehicle_name, w.maintenance_type, w.workshop || "-", String(w.estimated_cost || 0), String(w.actual_cost || 0), String(w.diff)]) };
      case "faults": return { headers: ["رقم البلاغ", "المركبة", "النوع", "الوصف", "الأولوية", "التاريخ", "الحالة"], rows: filteredReports.map(r => [r.report_number, r.vehicle_name, r.issue_type, r.issue_description, r.priority, r.report_date, r.status]) };
      case "spare": return { headers: ["رقم الفاتورة", "المورد", "المركبة", "التاريخ", "الإجمالي", "حالة السداد"], rows: filteredSpare.map(s => [s.invoice_number, s.vendor, s.vehicle_name || "-", s.invoice_date, String(s.grand_total), s.payment_status]) };
      case "workshops": return { headers: ["الورشة", "النوع", "عدد الأوامر", "التكلفة", "متوسط الأيام"], rows: workshopData.map(w => [w.workshop, w.type, String(w.count), String(w.cost), String(w.avgDays)]) };
      case "performance": return { headers: ["المركبة", "الأعطال", "التكلفة", "تكلفة/عطل", "التقييم"], rows: performanceData.map(v => [v.vehicle, String(v.faultCount), String(v.totalCost), String(v.costPerFault), v.rating]) };
      default: return { headers: [], rows: [] };
    }
  };

  // ===== Print =====
  const printReport = () => {
    const { headers, rows } = getExportData();
    if (!rows.length) return toast.error("لا توجد بيانات للطباعة");
    const reportNames: Record<string, string> = {
      maintenance: "تقرير صيانة المركبات",
      costs: "تقرير تكلفة الصيانة",
      faults: "تقرير الأعطال",
      spare: "تقرير قطع الغيار",
      workshops: "تقرير الورش",
      performance: "تقرير أداء المركبات",
    };
    const title = reportNames[activeReport] || "تقرير";
    const thStyle = 'style="border:1px solid #ddd;padding:8px 10px;background:#f0fdf4;font-size:11px;text-align:right;white-space:nowrap"';
    const tdStyle = 'style="border:1px solid #ddd;padding:6px 10px;font-size:11px;text-align:right"';
    const tableRows = rows.map(r => `<tr>${r.map(c => `<td ${tdStyle}>${c}</td>`).join("")}</tr>`).join("");
    const headerRow = headers.map(h => `<th ${thStyle}>${h}</th>`).join("");
    const statsHtml = `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:12px 0">
      <div style="background:#f9fafb;padding:8px;border-radius:6px;text-align:center"><div style="font-size:10px;color:#666">أوامر العمل</div><div style="font-size:16px;font-weight:bold;color:#166534">${kpis.totalOrders}</div></div>
      <div style="background:#f9fafb;padding:8px;border-radius:6px;text-align:center"><div style="font-size:10px;color:#666">البلاغات</div><div style="font-size:16px;font-weight:bold;color:#b45309">${kpis.totalReports}</div></div>
      <div style="background:#f9fafb;padding:8px;border-radius:6px;text-align:center"><div style="font-size:10px;color:#666">إجمالي التكاليف</div><div style="font-size:16px;font-weight:bold;color:#dc2626">${kpis.totalCost.toLocaleString()} ر.س</div></div>
      <div style="background:#f9fafb;padding:8px;border-radius:6px;text-align:center"><div style="font-size:10px;color:#666">المركبات</div><div style="font-size:16px;font-weight:bold;color:#2563eb">${kpis.uniqueVehicles}</div></div>
    </div>`;
    const html = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>${title}</title>
    <style>body{font-family:Cairo,sans-serif;padding:30px;direction:rtl;max-width:1000px;margin:auto}
    h1{color:#166534;border-bottom:3px solid #166534;padding-bottom:8px;font-size:18px}
    table{width:100%;border-collapse:collapse;margin:12px 0}
    @media print{body{padding:15px}}</style></head><body>
    <h1>📊 ${title}</h1>
    <p style="font-size:10px;color:#666">F-VEH-RPT | ${new Date().toLocaleDateString("ar-SA")} | الفترة: ${filterPeriod === "all" ? "جميع الفترات" : filterPeriod === "month" ? "آخر شهر" : filterPeriod === "quarter" ? "آخر ربع سنة" : "آخر سنة"}</p>
    ${statsHtml}
    <table><thead><tr>${headerRow}</tr></thead><tbody>${tableRows}</tbody></table>
    <div style="margin-top:40px;display:grid;grid-template-columns:1fr 1fr 1fr;text-align:center;font-size:10px;color:#666">
      <div><div style="border-top:1px solid #ccc;padding-top:4px;margin-top:30px">مدير الأسطول</div></div>
      <div><div style="border-top:1px solid #ccc;padding-top:4px;margin-top:30px">المدير المالي</div></div>
      <div><div style="border-top:1px solid #ccc;padding-top:4px;margin-top:30px">الاعتماد</div></div>
    </div></body></html>`;
    const win = window.open("", "_blank");
    if (win) { win.document.write(html); win.document.close(); win.print(); }
  };

  const openDetail = (item: any, type: string) => { setDetailItem(item); setDetailType(type); };

  const reportTabs = [
    { key: "maintenance", label: "صيانة المركبات", icon: Car },
    { key: "costs", label: "تكلفة الصيانة", icon: DollarSign },
    { key: "faults", label: "الأعطال", icon: AlertTriangle },
    { key: "spare", label: "قطع الغيار", icon: Package },
    { key: "workshops", label: "الورش", icon: Users },
    { key: "performance", label: "أداء المركبات", icon: BarChart3 },
  ];

  const aiContext = `تقارير صيانة المركبات:\nأوامر عمل: ${kpis.totalOrders} | بلاغات: ${kpis.totalReports}\nإجمالي التكاليف: ${kpis.totalCost.toLocaleString()} ر.س (صيانة: ${kpis.maintenanceCost.toLocaleString()} + قطع غيار: ${kpis.spareCost.toLocaleString()})\nمتوسط مدة الإصلاح: ${kpis.avgRepairDays} يوم | بلاغات عاجلة: ${kpis.urgentReports}\nانحراف التكاليف: ${kpis.costVariance.toLocaleString()} ر.س | مركبات مشمولة: ${kpis.uniqueVehicles}`;

  return (
    <Layout title="تقارير صيانة المركبات">
      <div className="space-y-4 p-4 md:p-6" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" /> تقارير صيانة المركبات
            </h1>
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              <Badge variant="outline" className="text-[10px]">F-VEH-RPT</Badge>
              تحليل شامل لعمليات الصيانة والتكاليف والأداء
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => { fetchData(); toast.success("تم تحديث البيانات"); }} className="gap-1">
              <RefreshCw className="h-3.5 w-3.5" /> تحديث
            </Button>
            <Button variant="outline" size="sm" onClick={() => { const { headers, rows } = getExportData(); exportCsv(headers, rows, `fleet-report-${activeReport}.csv`); }} className="gap-1">
              <FileDown className="h-3.5 w-3.5" /> تصدير
            </Button>
            <Button variant="outline" size="sm" onClick={printReport} className="gap-1">
              <Printer className="h-3.5 w-3.5" /> طباعة
            </Button>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          <StatCard title="أوامر العمل" value={kpis.totalOrders} icon={Wrench} variant="blue" />
          <StatCard title="البلاغات" value={kpis.totalReports} icon={FileText} variant="amber" />
          <StatCard title="تكاليف الصيانة" value={kpis.maintenanceCost.toLocaleString()} icon={DollarSign} variant="rose" unit="ر.س" />
          <StatCard title="تكاليف القطع" value={kpis.spareCost.toLocaleString()} icon={Package} variant="violet" unit="ر.س" />
          <StatCard title="متوسط الإصلاح" value={kpis.avgRepairDays} icon={Clock} variant="cyan" unit="يوم" />
          <StatCard title="بلاغات عاجلة" value={kpis.urgentReports} icon={AlertTriangle} variant={kpis.urgentReports > 0 ? "rose" : "emerald"} />
          <StatCard title="انحراف التكاليف" value={kpis.costVariance.toLocaleString()} icon={TrendingUp} variant={kpis.costVariance > 0 ? "rose" : "emerald"} unit="ر.س" />
          <StatCard title="مركبات" value={kpis.uniqueVehicles} icon={Car} variant="primary" />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><TrendingUp className="h-4 w-4 text-primary" /> اتجاه التكاليف الشهرية</CardTitle></CardHeader>
            <CardContent>
              {costByMonth.length > 0 ? (
                <ResponsiveContainer width="100%" height={180}>
                  <AreaChart data={costByMonth}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" fontSize={10} />
                    <YAxis fontSize={10} />
                    <Tooltip formatter={(v: number) => `${v.toLocaleString()} ر.س`} />
                    <Area type="monotone" dataKey="cost" stroke="hsl(var(--primary))" fill="hsl(var(--primary)/0.2)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : <p className="text-center text-muted-foreground py-10 text-sm">لا توجد بيانات</p>}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Activity className="h-4 w-4 text-secondary" /> حالة أوامر العمل</CardTitle></CardHeader>
            <CardContent>
              {statusDist.length > 0 ? (
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie data={statusDist} cx="50%" cy="50%" innerRadius={35} outerRadius={65} paddingAngle={3} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                      {statusDist.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : <p className="text-center text-muted-foreground py-10 text-sm">لا توجد بيانات</p>}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Wrench className="h-4 w-4 text-accent-foreground" /> أنواع الصيانة</CardTitle></CardHeader>
            <CardContent>
              {maintenanceTypeDist.length > 0 ? (
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={maintenanceTypeDist}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" fontSize={9} />
                    <YAxis fontSize={10} />
                    <Tooltip />
                    <Bar dataKey="value" fill="hsl(var(--secondary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : <p className="text-center text-muted-foreground py-10 text-sm">لا توجد بيانات</p>}
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-3">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث بالمركبة أو الرقم أو المورد..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9 h-9 text-sm" />
              </div>
              <Select value={filterPeriod} onValueChange={setFilterPeriod}>
                <SelectTrigger className="h-9 text-xs"><Calendar className="h-3 w-3 ml-1" /><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الفترات</SelectItem>
                  <SelectItem value="month">آخر شهر</SelectItem>
                  <SelectItem value="quarter">آخر ربع سنة</SelectItem>
                  <SelectItem value="year">آخر سنة</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="h-9 text-xs"><Filter className="h-3 w-3 ml-1" /><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الحالات</SelectItem>
                  <SelectItem value="جديد">جديد</SelectItem>
                  <SelectItem value="قيد التنفيذ">قيد التنفيذ</SelectItem>
                  <SelectItem value="مغلق">مغلق</SelectItem>
                  <SelectItem value="معتمد">معتمد</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Badge variant="secondary" className="text-[10px]">{filteredWO.length} أمر</Badge>
                <Badge variant="secondary" className="text-[10px]">{filteredReports.length} بلاغ</Badge>
                <Badge variant="secondary" className="text-[10px]">{filteredSpare.length} فاتورة</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Report Tabs */}
        <Tabs value={activeReport} onValueChange={setActiveReport} className="space-y-3" dir="rtl">
          <TabsList className="!grid w-full grid-cols-6" dir="rtl">
            {reportTabs.map(rt => {
              const Icon = rt.icon;
              return <TabsTrigger key={rt.key} value={rt.key} className="text-[11px] gap-1"><Icon className="h-3.5 w-3.5" /> {rt.label}</TabsTrigger>;
            })}
          </TabsList>

          {/* 1. صيانة المركبات */}
          <TabsContent value="maintenance">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">#</TableHead>
                      <TableHead className="text-right">المركبة</TableHead>
                      <TableHead className="text-right">أوامر العمل</TableHead>
                      <TableHead className="text-right">البلاغات</TableHead>
                      <TableHead className="text-right">إجمالي التكلفة</TableHead>
                      <TableHead className="text-right">متوسط مدة الإصلاح</TableHead>
                      <TableHead className="text-right">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {vehicleSummary.length === 0 ? (
                      <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">لا توجد بيانات</TableCell></TableRow>
                    ) : vehicleSummary.map((v, i) => (
                      <TableRow key={v.vehicle}>
                        <TableCell className="text-xs">{i + 1}</TableCell>
                        <TableCell className="font-medium text-xs">{v.vehicle}</TableCell>
                        <TableCell className="text-xs"><Badge variant="outline" className="text-[10px]">{v.woCount}</Badge></TableCell>
                        <TableCell className="text-xs"><Badge variant={v.reportCount > 3 ? "destructive" : "secondary"} className="text-[10px]">{v.reportCount}</Badge></TableCell>
                        <TableCell className="text-xs font-medium">{v.totalCost.toLocaleString()} ر.س</TableCell>
                        <TableCell className="text-xs">{v.avgDays} يوم</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openDetail(v, "vehicle")}><Eye className="h-3.5 w-3.5" /></Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 2. تكلفة الصيانة */}
          <TabsContent value="costs">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">رقم الأمر</TableHead>
                      <TableHead className="text-right">المركبة</TableHead>
                      <TableHead className="text-right">نوع الصيانة</TableHead>
                      <TableHead className="text-right">الورشة</TableHead>
                      <TableHead className="text-right">التكلفة التقديرية</TableHead>
                      <TableHead className="text-right">التكلفة الفعلية</TableHead>
                      <TableHead className="text-right">الفرق</TableHead>
                      <TableHead className="text-right">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {costReport.length === 0 ? (
                      <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">لا توجد بيانات</TableCell></TableRow>
                    ) : costReport.map(w => (
                      <TableRow key={w.id} className={w.diff > 1000 ? "bg-destructive/5" : ""}>
                        <TableCell className="font-mono text-xs">{w.work_order_number}</TableCell>
                        <TableCell className="text-xs">{w.vehicle_name}</TableCell>
                        <TableCell className="text-xs">{w.maintenance_type}</TableCell>
                        <TableCell className="text-xs">{w.workshop || "-"}</TableCell>
                        <TableCell className="text-xs">{(w.estimated_cost || 0).toLocaleString()} ر.س</TableCell>
                        <TableCell className="text-xs">{(w.actual_cost || 0).toLocaleString()} ر.س</TableCell>
                        <TableCell>
                          <Badge variant={w.diff > 0 ? "destructive" : w.diff < 0 ? "default" : "outline"} className="text-[10px]">
                            {w.diff > 0 ? "+" : ""}{w.diff.toLocaleString()} ر.س
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openDetail(w, "cost")}><Eye className="h-3.5 w-3.5" /></Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 3. الأعطال */}
          <TabsContent value="faults">
            <div className="space-y-4">
              {faultsByType.length > 0 && (
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-destructive" /> توزيع أنواع الأعطال</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={160}>
                      <BarChart data={faultsByType}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" fontSize={10} />
                        <YAxis fontSize={10} />
                        <Tooltip />
                        <Bar dataKey="value" fill="hsl(0,84%,60%)" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              )}
              <Card>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-right">رقم البلاغ</TableHead>
                        <TableHead className="text-right">المركبة</TableHead>
                        <TableHead className="text-right">نوع المشكلة</TableHead>
                        <TableHead className="text-right">الوصف</TableHead>
                        <TableHead className="text-right">الأولوية</TableHead>
                        <TableHead className="text-right">التاريخ</TableHead>
                        <TableHead className="text-right">الحالة</TableHead>
                        <TableHead className="text-right">إجراءات</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredReports.length === 0 ? (
                        <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">لا توجد بيانات</TableCell></TableRow>
                      ) : filteredReports.map(r => (
                        <TableRow key={r.id}>
                          <TableCell className="font-mono text-xs">{r.report_number}</TableCell>
                          <TableCell className="text-xs">{r.vehicle_name}</TableCell>
                          <TableCell className="text-xs">{r.issue_type}</TableCell>
                          <TableCell className="text-xs max-w-[180px] truncate">{r.issue_description}</TableCell>
                          <TableCell><Badge variant={r.priority === "عاجل" || r.priority === "حرج" ? "destructive" : "secondary"} className="text-[10px]">{r.priority}</Badge></TableCell>
                          <TableCell className="text-xs">{r.report_date}</TableCell>
                          <TableCell><Badge variant="outline" className="text-[10px]">{r.status}</Badge></TableCell>
                          <TableCell>
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openDetail(r, "fault")}><Eye className="h-3.5 w-3.5" /></Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* 4. قطع الغيار */}
          <TabsContent value="spare">
            <div className="space-y-4">
              {spareSummary.length > 0 && (
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Package className="h-4 w-4 text-primary" /> إنفاق قطع الغيار حسب المورد</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={160}>
                      <BarChart data={spareSummary}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="vendor" fontSize={10} />
                        <YAxis fontSize={10} />
                        <Tooltip formatter={(v: number) => `${v.toLocaleString()} ر.س`} />
                        <Bar dataKey="totalCost" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="التكلفة" />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              )}
              <Card>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-right">رقم الفاتورة</TableHead>
                        <TableHead className="text-right">المورد</TableHead>
                        <TableHead className="text-right">المركبة</TableHead>
                        <TableHead className="text-right">التاريخ</TableHead>
                        <TableHead className="text-right">المبلغ قبل الضريبة</TableHead>
                        <TableHead className="text-right">الضريبة</TableHead>
                        <TableHead className="text-right">الإجمالي</TableHead>
                        <TableHead className="text-right">حالة السداد</TableHead>
                        <TableHead className="text-right">إجراءات</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredSpare.length === 0 ? (
                        <TableRow><TableCell colSpan={9} className="text-center text-muted-foreground py-8">لا توجد بيانات</TableCell></TableRow>
                      ) : filteredSpare.map(s => (
                        <TableRow key={s.id}>
                          <TableCell className="font-mono text-xs">{s.invoice_number}</TableCell>
                          <TableCell className="text-xs">{s.vendor}</TableCell>
                          <TableCell className="text-xs">{s.vehicle_name || "-"}</TableCell>
                          <TableCell className="text-xs">{s.invoice_date}</TableCell>
                          <TableCell className="text-xs">{s.subtotal?.toLocaleString()} ر.س</TableCell>
                          <TableCell className="text-xs">{s.vat_amount?.toLocaleString()} ر.س</TableCell>
                          <TableCell className="text-xs font-medium">{s.grand_total?.toLocaleString()} ر.س</TableCell>
                          <TableCell>
                            <Badge variant={s.payment_status === "مسدد" ? "default" : "destructive"} className="text-[10px]">{s.payment_status}</Badge>
                          </TableCell>
                          <TableCell>
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openDetail(s, "spare")}><Eye className="h-3.5 w-3.5" /></Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* 5. الورش */}
          <TabsContent value="workshops">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">#</TableHead>
                      <TableHead className="text-right">الورشة</TableHead>
                      <TableHead className="text-right">النوع</TableHead>
                      <TableHead className="text-right">عدد الأوامر</TableHead>
                      <TableHead className="text-right">إجمالي التكلفة</TableHead>
                      <TableHead className="text-right">متوسط مدة الإنجاز</TableHead>
                      <TableHead className="text-right">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {workshopData.length === 0 ? (
                      <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">لا توجد بيانات</TableCell></TableRow>
                    ) : workshopData.map((w, i) => (
                      <TableRow key={w.workshop}>
                        <TableCell className="text-xs">{i + 1}</TableCell>
                        <TableCell className="font-medium text-xs">{w.workshop}</TableCell>
                        <TableCell className="text-xs"><Badge variant="outline" className="text-[10px]">{w.type}</Badge></TableCell>
                        <TableCell className="text-xs">{w.count}</TableCell>
                        <TableCell className="text-xs font-medium">{w.cost.toLocaleString()} ر.س</TableCell>
                        <TableCell className="text-xs">{w.avgDays} يوم</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openDetail(w, "workshop")}><Eye className="h-3.5 w-3.5" /></Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 6. أداء المركبات */}
          <TabsContent value="performance">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">المركبة</TableHead>
                      <TableHead className="text-right">عدد الأعطال</TableHead>
                      <TableHead className="text-right">تكلفة الصيانة</TableHead>
                      <TableHead className="text-right">تكلفة / عطل</TableHead>
                      <TableHead className="text-right">متوسط الإصلاح</TableHead>
                      <TableHead className="text-right">التقييم</TableHead>
                      <TableHead className="text-right">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {performanceData.length === 0 ? (
                      <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">لا توجد بيانات</TableCell></TableRow>
                    ) : performanceData.map(v => (
                      <TableRow key={v.vehicle} className={v.rating === "يحتاج متابعة" ? "bg-destructive/5" : ""}>
                        <TableCell className="font-medium text-xs">{v.vehicle}</TableCell>
                        <TableCell className="text-xs"><Badge variant={v.faultCount > 3 ? "destructive" : "secondary"} className="text-[10px]">{v.faultCount}</Badge></TableCell>
                        <TableCell className="text-xs">{v.totalCost.toLocaleString()} ر.س</TableCell>
                        <TableCell className="text-xs">{v.costPerFault.toLocaleString()} ر.س</TableCell>
                        <TableCell className="text-xs">{v.avgDays} يوم</TableCell>
                        <TableCell>
                          <Badge variant={v.rating === "ممتاز" ? "default" : v.rating === "جيد" ? "secondary" : "destructive"} className="text-[10px] gap-1">
                            <Star className="h-3 w-3" /> {v.rating}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openDetail(v, "performance")}><Eye className="h-3.5 w-3.5" /></Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Detail Sheet */}
        <Sheet open={!!detailItem} onOpenChange={() => setDetailItem(null)}>
          <SheetContent side="left" className="w-[420px] sm:w-[480px]">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5 text-primary" />
                {detailType === "vehicle" && "تفاصيل صيانة المركبة"}
                {detailType === "cost" && "تفاصيل التكلفة"}
                {detailType === "fault" && "تفاصيل البلاغ"}
                {detailType === "spare" && "تفاصيل فاتورة القطع"}
                {detailType === "workshop" && "تفاصيل الورشة"}
                {detailType === "performance" && "تقييم أداء المركبة"}
              </SheetTitle>
            </SheetHeader>
            <ScrollArea className="h-[calc(100vh-80px)] mt-4">
              {detailItem && (
                <div className="space-y-4 pr-4" dir="rtl">
                  {detailType === "vehicle" && (
                    <>
                      <DetailRow label="المركبة" value={detailItem.vehicle} />
                      <DetailRow label="أوامر العمل" value={detailItem.woCount} />
                      <DetailRow label="البلاغات" value={detailItem.reportCount} />
                      <DetailRow label="إجمالي التكلفة" value={`${detailItem.totalCost.toLocaleString()} ر.س`} />
                      <DetailRow label="متوسط مدة الإصلاح" value={`${detailItem.avgDays} يوم`} />
                    </>
                  )}
                  {detailType === "cost" && (
                    <>
                      <DetailRow label="رقم الأمر" value={detailItem.work_order_number} />
                      <DetailRow label="المركبة" value={detailItem.vehicle_name} />
                      <DetailRow label="نوع الصيانة" value={detailItem.maintenance_type} />
                      <DetailRow label="الورشة" value={detailItem.workshop || "-"} />
                      <DetailRow label="التكلفة التقديرية" value={`${(detailItem.estimated_cost || 0).toLocaleString()} ر.س`} />
                      <DetailRow label="التكلفة الفعلية" value={`${(detailItem.actual_cost || 0).toLocaleString()} ر.س`} />
                      <DetailRow label="الفرق" value={`${detailItem.diff > 0 ? "+" : ""}${detailItem.diff.toLocaleString()} ر.س`} highlight={detailItem.diff > 0 ? "destructive" : "success"} />
                      <DetailRow label="الحالة" value={detailItem.status} />
                      {detailItem.parts_used && Array.isArray(detailItem.parts_used) && detailItem.parts_used.length > 0 && (
                        <div>
                          <Label className="text-xs text-muted-foreground">القطع المستخدمة</Label>
                          <div className="mt-1 space-y-1">
                            {detailItem.parts_used.map((p: any, i: number) => (
                              <div key={i} className="text-xs bg-muted/50 rounded p-2 flex justify-between">
                                <span>{p.name || p.part_name}</span>
                                <span>{p.qty || p.quantity} × {(p.unit_price || p.price || 0).toLocaleString()} ر.س</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      <DetailRow label="ملاحظات" value={detailItem.notes || "-"} />
                    </>
                  )}
                  {detailType === "fault" && (
                    <>
                      <DetailRow label="رقم البلاغ" value={detailItem.report_number} />
                      <DetailRow label="المركبة" value={detailItem.vehicle_name} />
                      <DetailRow label="السائق" value={detailItem.driver || "-"} />
                      <DetailRow label="نوع المشكلة" value={detailItem.issue_type} />
                      <DetailRow label="الوصف" value={detailItem.issue_description} />
                      <DetailRow label="الأولوية" value={detailItem.priority} />
                      <DetailRow label="المصدر" value={detailItem.source || "-"} />
                      <DetailRow label="التاريخ" value={detailItem.report_date} />
                      <DetailRow label="الحالة" value={detailItem.status} />
                      <DetailRow label="ملاحظات" value={detailItem.notes || "-"} />
                    </>
                  )}
                  {detailType === "spare" && (
                    <>
                      <DetailRow label="رقم الفاتورة" value={detailItem.invoice_number} />
                      <DetailRow label="المورد" value={detailItem.vendor} />
                      <DetailRow label="المركبة" value={detailItem.vehicle_name || "-"} />
                      <DetailRow label="التاريخ" value={detailItem.invoice_date} />
                      <DetailRow label="المبلغ قبل الضريبة" value={`${detailItem.subtotal?.toLocaleString()} ر.س`} />
                      <DetailRow label="الضريبة (15%)" value={`${detailItem.vat_amount?.toLocaleString()} ر.س`} />
                      <DetailRow label="الإجمالي" value={`${detailItem.grand_total?.toLocaleString()} ر.س`} highlight="primary" />
                      <DetailRow label="حالة السداد" value={detailItem.payment_status} />
                      {detailItem.parts && Array.isArray(detailItem.parts) && detailItem.parts.length > 0 && (
                        <div>
                          <Label className="text-xs text-muted-foreground">القطع</Label>
                          <div className="mt-1 space-y-1">
                            {detailItem.parts.map((p: any, i: number) => (
                              <div key={i} className="text-xs bg-muted/50 rounded p-2 flex justify-between">
                                <span>{p.name}</span>
                                <span>{p.qty} × {(p.unit_price || 0).toLocaleString()} ر.س</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      <DetailRow label="ملاحظات" value={detailItem.notes || "-"} />
                    </>
                  )}
                  {detailType === "workshop" && (
                    <>
                      <DetailRow label="الورشة" value={detailItem.workshop} />
                      <DetailRow label="النوع" value={detailItem.type} />
                      <DetailRow label="عدد الأوامر" value={detailItem.count} />
                      <DetailRow label="إجمالي التكلفة" value={`${detailItem.cost.toLocaleString()} ر.س`} />
                      <DetailRow label="متوسط مدة الإنجاز" value={`${detailItem.avgDays} يوم`} />
                    </>
                  )}
                  {detailType === "performance" && (
                    <>
                      <DetailRow label="المركبة" value={detailItem.vehicle} />
                      <DetailRow label="عدد الأعطال" value={detailItem.faultCount} />
                      <DetailRow label="تكلفة الصيانة" value={`${detailItem.totalCost.toLocaleString()} ر.س`} />
                      <DetailRow label="تكلفة لكل عطل" value={`${detailItem.costPerFault.toLocaleString()} ر.س`} />
                      <DetailRow label="متوسط مدة الإصلاح" value={`${detailItem.avgDays} يوم`} />
                      <DetailRow label="التقييم" value={detailItem.rating} highlight={detailItem.rating === "ممتاز" ? "success" : detailItem.rating === "يحتاج متابعة" ? "destructive" : undefined} />
                    </>
                  )}
                </div>
              )}
            </ScrollArea>
          </SheetContent>
        </Sheet>

        <FleetAIPanel context={aiContext} activeTab="analysis" />
      </div>
    </Layout>
  );
}

function DetailRow({ label, value, highlight }: { label: string; value: any; highlight?: string }) {
  return (
    <div className="flex items-start justify-between gap-2 py-2 border-b border-border/50">
      <span className="text-xs text-muted-foreground shrink-0">{label}</span>
      <span className={`text-xs font-medium text-end ${
        highlight === "destructive" ? "text-destructive" : highlight === "success" ? "text-emerald-600" : highlight === "primary" ? "text-primary font-bold" : ""
      }`}>
        {value}
      </span>
    </div>
  );
}
