import { useState, useMemo } from "react";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatCard } from "@/components/StatCard";
import { FleetAIPanel } from "@/components/fleet/FleetAIPanel";
import { useMaintenanceReports } from "@/hooks/useMaintenanceReports";
import { useWorkOrders } from "@/hooks/useWorkOrders";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { toast } from "@/components/ui/sonner";
import {
  Wrench, AlertTriangle, CheckCircle, Clock, DollarSign,
  Activity, BarChart3, Calendar, ClipboardList, FileText,
  Search, Filter, Download, Printer, RefreshCw, Lock,
  TrendingUp, Gauge, ShieldAlert, Car
} from "lucide-react";
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, AreaChart, Area, Legend
} from "recharts";

const COLORS = ["hsl(var(--primary))", "hsl(var(--secondary))", "hsl(142,71%,45%)", "hsl(220,90%,56%)", "hsl(0,84%,60%)", "hsl(280,67%,55%)"];

export default function FleetMaintenanceDashboard() {
  const navigate = useNavigate();
  const { data: reports = [], isLoading: loadReports, refetch: refetchReports } = useMaintenanceReports();
  const { data: workOrders = [], isLoading: loadWO, refetch: refetchWO } = useWorkOrders();
  const { data: history = [], refetch: refetchHistory } = useQuery({
    queryKey: ["vehicle_maintenance_history"],
    queryFn: async () => {
      const { data } = await supabase.from("vehicle_maintenance_history").select("*").order("maintenance_date", { ascending: false }).limit(100);
      return data || [];
    },
  });

  const [searchReports, setSearchReports] = useState("");
  const [searchOrders, setSearchOrders] = useState("");
  const [filterPriority, setFilterPriority] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterWOStatus, setFilterWOStatus] = useState("all");

  const refreshAll = () => {
    refetchReports(); refetchWO(); refetchHistory();
    toast.success("تم تحديث البيانات");
  };

  // === KPIs ===
  const kpis = useMemo(() => {
    const activeReports = reports.filter(r => !["مكتمل", "مغلق", "ملغي"].includes(r.status));
    const inProgress = workOrders.filter(w => w.status === "قيد التنفيذ");
    const completed = workOrders.filter(w => w.status === "مكتمل" || w.status === "مغلق");
    const totalCost = workOrders.reduce((s, w) => s + (w.actual_cost || 0), 0);
    const monthlyCost = workOrders.filter(w => {
      const d = new Date(w.created_at);
      const now = new Date();
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).reduce((s, w) => s + (w.actual_cost || 0), 0);
    const urgent = reports.filter(r => r.priority === "عاجل" && !["مكتمل", "مغلق"].includes(r.status));
    const completedWithTime = completed.filter(w => w.start_date && w.actual_end_date);
    const avgRepairTime = completedWithTime.length > 0
      ? completedWithTime.reduce((s, w) => {
          const days = (new Date(w.actual_end_date!).getTime() - new Date(w.start_date!).getTime()) / 86400000;
          return s + Math.max(0, days);
        }, 0) / completedWithTime.length
      : 0;

    // Scheduled maintenance (upcoming periodic)
    const scheduledNext = workOrders.filter(w => w.maintenance_type === "صيانة دورية" && w.status !== "مكتمل" && w.status !== "مغلق");

    // Top cost vehicle
    const vehicleCosts: Record<string, number> = {};
    workOrders.forEach(w => {
      if (w.vehicle_name && w.actual_cost) {
        vehicleCosts[w.vehicle_name] = (vehicleCosts[w.vehicle_name] || 0) + w.actual_cost;
      }
    });
    const topVehicle = Object.entries(vehicleCosts).sort((a, b) => b[1] - a[1])[0];

    return {
      activeReports: activeReports.length,
      inProgress: inProgress.length,
      completed: completed.length,
      totalCost,
      monthlyCost,
      urgent: urgent.length,
      avgRepairTime: avgRepairTime.toFixed(1),
      totalWorkOrders: workOrders.length,
      historyCount: history.length,
      scheduledNext: scheduledNext.length,
      topVehicle: topVehicle ? topVehicle[0] : "-",
      topVehicleCost: topVehicle ? topVehicle[1] : 0,
    };
  }, [reports, workOrders, history]);

  // === Alerts (enhanced per reference image) ===
  const alerts = useMemo(() => {
    const a: { type: string; message: string; severity: "destructive" | "warning" | "info" }[] = [];

    // Scheduled maintenance approaching
    workOrders.filter(w => {
      if (w.maintenance_type !== "صيانة دورية" || w.status === "مكتمل" || w.status === "مغلق") return false;
      if (!w.expected_end_date) return false;
      const diff = (new Date(w.expected_end_date).getTime() - Date.now()) / 86400000;
      return diff >= 0 && diff <= 7;
    }).forEach(w => {
      a.push({ type: "صيانة دورية قريبة", message: `${w.vehicle_name} - ${w.expected_end_date}`, severity: "warning" });
    });

    // High km vehicles (simulate from history frequency)
    const vehicleFreq: Record<string, number> = {};
    history.forEach((h: any) => { vehicleFreq[h.vehicle_name] = (vehicleFreq[h.vehicle_name] || 0) + 1; });
    Object.entries(vehicleFreq).filter(([, c]) => c >= 3).forEach(([v]) => {
      a.push({ type: "مركبة كثيرة الأعطال", message: `${v} - ${vehicleFreq[v]} عمليات صيانة`, severity: "warning" });
    });

    // Overdue maintenance
    workOrders.filter(w => w.expected_end_date && new Date(w.expected_end_date) < new Date() && w.status !== "مكتمل" && w.status !== "مغلق").forEach(w => {
      a.push({ type: "تأخر الصيانة", message: `أمر عمل ${w.work_order_number} - ${w.vehicle_name}`, severity: "destructive" });
    });

    // Urgent reports
    reports.filter(r => r.priority === "عاجل" && !["مكتمل", "مغلق"].includes(r.status)).forEach(r => {
      a.push({ type: "بلاغ عاجل", message: `${r.vehicle_name} - ${r.issue_description?.substring(0, 40)}`, severity: "destructive" });
    });

    return a;
  }, [reports, workOrders, history]);

  // === Charts Data ===
  const woStatusChart = useMemo(() => {
    const counts: Record<string, number> = {};
    workOrders.forEach(w => { counts[w.status] = (counts[w.status] || 0) + 1; });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [workOrders]);

  const monthlyCostTrend = useMemo(() => {
    const months: Record<string, number> = {};
    [...workOrders, ...history].forEach((item: any) => {
      const d = new Date(item.created_at || item.maintenance_date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      months[key] = (months[key] || 0) + (item.actual_cost || item.cost || 0);
    });
    return Object.entries(months).sort().slice(-6).map(([month, cost]) => ({ month, cost }));
  }, [workOrders, history]);

  const maintenanceTypeChart = useMemo(() => {
    const counts: Record<string, number> = {};
    workOrders.forEach(w => { counts[w.maintenance_type || "أخرى"] = (counts[w.maintenance_type || "أخرى"] || 0) + 1; });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [workOrders]);

  // === Filtered Tables ===
  const filteredReports = useMemo(() => {
    return reports.filter(r => {
      if (searchReports && !r.vehicle_name?.includes(searchReports) && !r.report_number?.includes(searchReports) && !r.issue_type?.includes(searchReports)) return false;
      if (filterPriority !== "all" && r.priority !== filterPriority) return false;
      if (filterStatus !== "all" && r.status !== filterStatus) return false;
      return true;
    });
  }, [reports, searchReports, filterPriority, filterStatus]);

  const filteredWO = useMemo(() => {
    return workOrders.filter(w => {
      if (searchOrders && !w.vehicle_name?.includes(searchOrders) && !w.work_order_number?.includes(searchOrders)) return false;
      if (filterWOStatus !== "all" && w.status !== filterWOStatus) return false;
      return true;
    });
  }, [workOrders, searchOrders, filterWOStatus]);

  // === Quick Links ===
  const quickLinks = [
    { label: "بلاغ صيانة جديد", icon: ClipboardList, path: "/fleet/maintenance-request", color: "text-primary" },
    { label: "فحص مركبة", icon: Activity, path: "/fleet/maintenance/inspection", color: "text-info" },
    { label: "أمر عمل", icon: Wrench, path: "/fleet/maintenance/work-orders", color: "text-secondary" },
    { label: "متابعة التنفيذ", icon: Clock, path: "/fleet/maintenance-followup", color: "text-amber-600" },
    { label: "إغلاق أوامر", icon: Lock, path: "/fleet/maintenance/closure", color: "text-rose-600" },
    { label: "سجل وتحليل", icon: BarChart3, path: "/fleet/maintenance/history", color: "text-violet-600" },
    { label: "قطع الغيار", icon: FileText, path: "/fleet/spare-parts", color: "text-emerald-600" },
    { label: "الصيانة الدورية", icon: Calendar, path: "/fleet/periodic-maintenance", color: "text-cyan-600" },
  ];

  const exportCSV = (data: any[], filename: string) => {
    if (!data.length) return toast.error("لا توجد بيانات للتصدير");
    const headers = Object.keys(data[0]).filter(k => k !== "id" && k !== "attachments" && k !== "parts_used");
    const csv = [headers.join(","), ...data.map(r => headers.map(h => `"${r[h] || ""}"`).join(","))].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${filename}.csv`; a.click();
    toast.success("تم تصدير البيانات");
  };

  const printDashboard = () => {
    const html = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>لوحة تحكم صيانة المركبات</title>
    <style>body{font-family:Cairo,sans-serif;padding:30px;direction:rtl}h1{color:#166534;border-bottom:3px solid #166534;padding-bottom:8px}
    table{width:100%;border-collapse:collapse;margin:16px 0}th,td{border:1px solid #ddd;padding:8px;text-align:right;font-size:12px}
    th{background:#f0fdf4}.section{margin:20px 0}.kpi{display:inline-block;border:1px solid #ddd;border-radius:8px;padding:12px 20px;margin:4px;text-align:center}
    .kpi .val{font-size:24px;font-weight:bold;color:#166534}.kpi .lbl{font-size:11px;color:#666}
    .alert{padding:6px 12px;margin:4px 0;border-radius:4px;font-size:12px}
    .alert-danger{background:#fef2f2;border-right:4px solid #ef4444}.alert-warning{background:#fffbeb;border-right:4px solid #f59e0b}
    @media print{body{padding:15px}}</style></head><body>
    <h1>📊 لوحة تحكم صيانة المركبات - F-VEH-07</h1>
    <p>تاريخ التقرير: ${new Date().toLocaleDateString("ar-SA")}</p>
    <div class="section"><h3>المؤشرات الرئيسية</h3>
    <div class="kpi"><div class="val">${kpis.activeReports}</div><div class="lbl">بلاغات نشطة</div></div>
    <div class="kpi"><div class="val">${kpis.inProgress}</div><div class="lbl">قيد التنفيذ</div></div>
    <div class="kpi"><div class="val">${kpis.completed}</div><div class="lbl">مكتملة</div></div>
    <div class="kpi"><div class="val">${kpis.totalCost.toLocaleString()}</div><div class="lbl">إجمالي التكاليف (ر.س)</div></div>
    <div class="kpi"><div class="val">${kpis.avgRepairTime}</div><div class="lbl">متوسط الإصلاح (يوم)</div></div>
    <div class="kpi"><div class="val">${kpis.scheduledNext}</div><div class="lbl">صيانة مجدولة</div></div>
    <div class="kpi"><div class="val">${kpis.monthlyCost.toLocaleString()}</div><div class="lbl">تكلفة الشهر (ر.س)</div></div>
    <div class="kpi"><div class="val">${kpis.topVehicle}</div><div class="lbl">أعلى تكلفة</div></div></div>
    ${alerts.length > 0 ? `<div class="section"><h3>التنبيهات (${alerts.length})</h3>${alerts.map(a =>
      `<div class="alert ${a.severity === "destructive" ? "alert-danger" : "alert-warning"}">⚠ ${a.type}: ${a.message}</div>`).join("")}</div>` : ""}
    <div class="section"><h3>آخر البلاغات</h3><table><tr><th>رقم</th><th>المركبة</th><th>النوع</th><th>الأولوية</th><th>الحالة</th></tr>
    ${reports.slice(0, 15).map(r => `<tr><td>${r.report_number}</td><td>${r.vehicle_name}</td><td>${r.issue_type}</td><td>${r.priority}</td><td>${r.status}</td></tr>`).join("")}</table></div>
    <div class="section"><h3>أوامر العمل</h3><table><tr><th>رقم</th><th>المركبة</th><th>النوع</th><th>الورشة</th><th>التكلفة</th><th>الحالة</th></tr>
    ${workOrders.slice(0, 15).map(w => `<tr><td>${w.work_order_number}</td><td>${w.vehicle_name}</td><td>${w.maintenance_type}</td><td>${w.workshop || "-"}</td><td>${(w.actual_cost || 0).toLocaleString()}</td><td>${w.status}</td></tr>`).join("")}</table></div>
    </body></html>`;
    const win = window.open("", "_blank"); if (win) { win.document.write(html); win.document.close(); win.print(); }
  };

  const aiContext = `لوحة تحكم صيانة المركبات:\nبلاغات نشطة: ${kpis.activeReports} | قيد التنفيذ: ${kpis.inProgress} | مكتملة: ${kpis.completed}\nإجمالي التكاليف: ${kpis.totalCost.toLocaleString()} ر.س | تكلفة الشهر: ${kpis.monthlyCost.toLocaleString()} ر.س\nمتوسط الإصلاح: ${kpis.avgRepairTime} يوم | عاجل: ${kpis.urgent}\nصيانة مجدولة: ${kpis.scheduledNext} | أعلى تكلفة: ${kpis.topVehicle}\nتنبيهات: ${alerts.length}`;

  return (
    <Layout title="لوحة تحكم صيانة المركبات">
      <div className="space-y-4 p-4 md:p-6" dir="rtl">
        {/* Header Actions */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">F-VEH-07</Badge>
            <span className="text-sm text-muted-foreground">Dashboard 📊</span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={refreshAll} className="gap-1">
              <RefreshCw className="h-3.5 w-3.5" /> تحديث
            </Button>
            <Button variant="outline" size="sm" onClick={printDashboard} className="gap-1">
              <Printer className="h-3.5 w-3.5" /> طباعة
            </Button>
            <Button variant="outline" size="sm" onClick={() => exportCSV(workOrders, "work-orders")} className="gap-1">
              <Download className="h-3.5 w-3.5" /> تصدير
            </Button>
          </div>
        </div>

        {/* KPIs - matching reference: المركبات بالصيانة, المجدولة القادمة, تكلفة الشهر, أعلى تكلفة */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          <StatCard title="بلاغات نشطة" value={kpis.activeReports} icon={AlertTriangle} variant="rose" />
          <StatCard title="المركبات بالصيانة" value={kpis.inProgress} icon={Wrench} variant="amber" subtitle="العدد" />
          <StatCard title="مكتملة" value={kpis.completed} icon={CheckCircle} variant="emerald" />
          <StatCard title="الصيانة المجدولة" value={kpis.scheduledNext} icon={Calendar} variant="info" subtitle="القادمة" />
          <StatCard title="تكلفة الصيانة" value={kpis.monthlyCost.toLocaleString()} icon={DollarSign} variant="blue" subtitle="الشهر" unit="ر.س" />
          <StatCard title="أعلى مركبة تكلفة" value={kpis.topVehicle} icon={Car} variant="peach" subtitle="تحليل" />
          <StatCard title="متوسط الإصلاح" value={kpis.avgRepairTime} icon={Clock} variant="violet" unit="يوم" />
          <StatCard title="حالات عاجلة" value={kpis.urgent} icon={ShieldAlert} variant="rose" />
        </div>

        {/* Alerts Panel - matching reference */}
        {alerts.length > 0 && (
          <Card className="border-destructive/30 bg-destructive/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-destructive" /> التنبيهات ({alerts.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {alerts.slice(0, 8).map((a, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                  <span className="text-amber-500">⚠</span>
                  <span className="font-medium text-foreground">{a.type}</span>
                  <span className="text-muted-foreground">- {a.message}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Charts Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2"><Gauge className="h-4 w-4 text-primary" /> توزيع حالات أوامر العمل</CardTitle>
            </CardHeader>
            <CardContent>
              {woStatusChart.length > 0 ? (
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={woStatusChart} cx="50%" cy="50%" innerRadius={40} outerRadius={75} paddingAngle={3} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                      {woStatusChart.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : <p className="text-center text-muted-foreground py-12 text-sm">لا توجد بيانات</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2"><TrendingUp className="h-4 w-4 text-info" /> اتجاه التكاليف الشهرية</CardTitle>
            </CardHeader>
            <CardContent>
              {monthlyCostTrend.length > 0 ? (
                <ResponsiveContainer width="100%" height={200}>
                  <AreaChart data={monthlyCostTrend}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" fontSize={10} />
                    <YAxis fontSize={10} />
                    <Tooltip formatter={(v: number) => `${v.toLocaleString()} ر.س`} />
                    <Area type="monotone" dataKey="cost" stroke="hsl(var(--primary))" fill="hsl(var(--primary)/.2)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              ) : <p className="text-center text-muted-foreground py-12 text-sm">لا توجد بيانات</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2"><BarChart3 className="h-4 w-4 text-secondary" /> أنواع الصيانة</CardTitle>
            </CardHeader>
            <CardContent>
              {maintenanceTypeChart.length > 0 ? (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={maintenanceTypeChart}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" fontSize={10} />
                    <YAxis fontSize={10} />
                    <Tooltip />
                    <Bar dataKey="value" fill="hsl(var(--secondary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : <p className="text-center text-muted-foreground py-12 text-sm">لا توجد بيانات</p>}
            </CardContent>
          </Card>
        </div>

        {/* Quick Links */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {quickLinks.map(link => (
            <Card key={link.path} className="cursor-pointer hover:shadow-md transition-shadow group" onClick={() => navigate(link.path)}>
              <CardContent className="p-3 text-center">
                <link.icon className={`h-5 w-5 mx-auto mb-1.5 ${link.color} group-hover:scale-110 transition-transform`} />
                <p className="text-[11px] font-medium">{link.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Tabs with filters */}
        <Tabs defaultValue="reports" className="space-y-3" dir="rtl">
          <TabsList className="!grid w-full grid-cols-3 max-w-lg" dir="rtl">
            <TabsTrigger value="reports" className="text-xs gap-1"><ClipboardList className="h-3.5 w-3.5" /> البلاغات ({reports.length})</TabsTrigger>
            <TabsTrigger value="orders" className="text-xs gap-1"><Wrench className="h-3.5 w-3.5" /> أوامر العمل ({workOrders.length})</TabsTrigger>
            <TabsTrigger value="history" className="text-xs gap-1"><BarChart3 className="h-3.5 w-3.5" /> سجل الصيانة ({history.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="reports">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="بحث بالرقم أو المركبة..." value={searchReports} onChange={e => setSearchReports(e.target.value)} className="pr-9 h-9 text-sm" />
                  </div>
                  <Select value={filterPriority} onValueChange={setFilterPriority}>
                    <SelectTrigger className="w-[130px] h-9 text-xs"><Filter className="h-3 w-3 ml-1" /><SelectValue placeholder="الأولوية" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">كل الأولويات</SelectItem>
                      <SelectItem value="عاجل">عاجل</SelectItem>
                      <SelectItem value="متوسط">متوسط</SelectItem>
                      <SelectItem value="منخفض">منخفض</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={filterStatus} onValueChange={setFilterStatus}>
                    <SelectTrigger className="w-[130px] h-9 text-xs"><SelectValue placeholder="الحالة" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">كل الحالات</SelectItem>
                      <SelectItem value="جديد">جديد</SelectItem>
                      <SelectItem value="قيد المعالجة">قيد المعالجة</SelectItem>
                      <SelectItem value="مكتمل">مكتمل</SelectItem>
                      <SelectItem value="مغلق">مغلق</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="outline" size="sm" onClick={() => exportCSV(filteredReports, "reports")} className="gap-1 text-xs h-9">
                    <Download className="h-3 w-3" /> تصدير
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">رقم البلاغ</TableHead>
                      <TableHead className="text-right">المركبة</TableHead>
                      <TableHead className="text-right">نوع المشكلة</TableHead>
                      <TableHead className="text-right">الأولوية</TableHead>
                      <TableHead className="text-right">التاريخ</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredReports.length === 0 ? (
                      <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">لا توجد بلاغات</TableCell></TableRow>
                    ) : filteredReports.slice(0, 15).map(r => (
                      <TableRow key={r.id} className="cursor-pointer hover:bg-muted/50">
                        <TableCell className="font-medium">{r.report_number}</TableCell>
                        <TableCell>{r.vehicle_name}</TableCell>
                        <TableCell>{r.issue_type}</TableCell>
                        <TableCell>
                          <Badge variant={r.priority === "عاجل" ? "destructive" : r.priority === "متوسط" ? "secondary" : "outline"}>{r.priority}</Badge>
                        </TableCell>
                        <TableCell>{r.report_date}</TableCell>
                        <TableCell><Badge variant="outline">{r.status}</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="orders">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="بحث برقم الأمر أو المركبة..." value={searchOrders} onChange={e => setSearchOrders(e.target.value)} className="pr-9 h-9 text-sm" />
                  </div>
                  <Select value={filterWOStatus} onValueChange={setFilterWOStatus}>
                    <SelectTrigger className="w-[140px] h-9 text-xs"><SelectValue placeholder="الحالة" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">كل الحالات</SelectItem>
                      <SelectItem value="جديد">جديد</SelectItem>
                      <SelectItem value="معتمد">معتمد</SelectItem>
                      <SelectItem value="قيد التنفيذ">قيد التنفيذ</SelectItem>
                      <SelectItem value="مكتمل">مكتمل</SelectItem>
                      <SelectItem value="مغلق">مغلق</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="outline" size="sm" onClick={() => exportCSV(filteredWO, "work-orders")} className="gap-1 text-xs h-9">
                    <Download className="h-3 w-3" /> تصدير
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">رقم الأمر</TableHead>
                      <TableHead className="text-right">المركبة</TableHead>
                      <TableHead className="text-right">نوع الصيانة</TableHead>
                      <TableHead className="text-right">الورشة</TableHead>
                      <TableHead className="text-right">التكلفة</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredWO.length === 0 ? (
                      <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">لا توجد أوامر عمل</TableCell></TableRow>
                    ) : filteredWO.slice(0, 15).map(w => (
                      <TableRow key={w.id} className="cursor-pointer hover:bg-muted/50">
                        <TableCell className="font-medium">{w.work_order_number}</TableCell>
                        <TableCell>{w.vehicle_name}</TableCell>
                        <TableCell>{w.maintenance_type}</TableCell>
                        <TableCell>{w.workshop || "-"}</TableCell>
                        <TableCell>{(w.actual_cost || w.estimated_cost || 0).toLocaleString()} ر.س</TableCell>
                        <TableCell>
                          <Badge variant={w.status === "مكتمل" ? "default" : w.status === "قيد التنفيذ" ? "secondary" : "outline"}>{w.status}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="history">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">التاريخ</TableHead>
                      <TableHead className="text-right">المركبة</TableHead>
                      <TableHead className="text-right">نوع الصيانة</TableHead>
                      <TableHead className="text-right">الورشة</TableHead>
                      <TableHead className="text-right">التكلفة</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {history.length === 0 ? (
                      <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-8">لا يوجد سجل</TableCell></TableRow>
                    ) : history.slice(0, 15).map((h: any) => (
                      <TableRow key={h.id}>
                        <TableCell>{h.maintenance_date}</TableCell>
                        <TableCell className="font-medium">{h.vehicle_name}</TableCell>
                        <TableCell>{h.maintenance_type}</TableCell>
                        <TableCell>{h.workshop || "-"}</TableCell>
                        <TableCell>{(h.cost || 0).toLocaleString()} ر.س</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <FleetAIPanel context={aiContext} activeTab="analysis" />
      </div>
    </Layout>
  );
}
