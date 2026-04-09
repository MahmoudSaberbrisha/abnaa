import { useMemo, useState } from "react";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatCard } from "@/components/StatCard";
import { FleetAIPanel } from "@/components/fleet/FleetAIPanel";
import { useWorkOrders } from "@/hooks/useWorkOrders";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import {
  Car, Wrench, CheckCircle, AlertTriangle, Calendar, Clock, MapPin,
  Fuel, DollarSign, Bus, FileText, ArrowLeft, Activity, Timer,
  TrendingUp, Gauge, Shield, Search, Filter, Route, Users,
  TriangleAlert, CircleAlert, FileWarning, CarFront, Truck,
  BarChart3, PieChart as PieChartIcon, Zap, Target, Eye
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area, LineChart, Line, Legend
} from "recharts";

const STATUS_COLORS: Record<string, string> = {
  "عاملة": "bg-emerald-100 text-emerald-700 border-emerald-200",
  "صيانة": "bg-amber-100 text-amber-700 border-amber-200",
  "خارج الخدمة": "bg-rose-100 text-rose-700 border-rose-200",
  "نشط": "bg-emerald-100 text-emerald-700 border-emerald-200",
};

const FleetDashboard = () => {
  const navigate = useNavigate();
  const { data: workOrders = [] } = useWorkOrders();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [activeTab, setActiveTab] = useState("overview");

  // ─── Vehicles & Drivers from DB ───────────────────────────
  const { data: dbVehicles = [] } = useQuery({
    queryKey: ["fleet_dash_vehicles"],
    queryFn: async () => {
      const { data } = await supabase.from("vehicles").select("*");
      return data || [];
    },
  });

  const { data: dbDrivers = [] } = useQuery({
    queryKey: ["fleet_dash_drivers"],
    queryFn: async () => {
      const { data } = await supabase.from("drivers").select("*");
      return data || [];
    },
  });

  // ─── Data Queries ─────────────────────────────────────────
  const { data: reports = [] } = useQuery({
    queryKey: ["fleet_dash_reports"],
    queryFn: async () => {
      const { data } = await supabase.from("vehicle_maintenance_reports").select("*").order("created_at", { ascending: false });
      return data || [];
    },
  });

  const { data: transportReqs = [] } = useQuery({
    queryKey: ["fleet_dash_transport"],
    queryFn: async () => {
      const { data } = await supabase.from("transport_requests").select("*").order("created_at", { ascending: false });
      return data || [];
    },
  });

  const { data: movements = [] } = useQuery({
    queryKey: ["fleet_dash_movements"],
    queryFn: async () => {
      const { data } = await supabase.from("vehicle_movements").select("*").order("created_at", { ascending: false });
      return data || [];
    },
  });

  const { data: fuelFillings = [] } = useQuery({
    queryKey: ["fleet_dash_fuel"],
    queryFn: async () => {
      const { data } = await supabase.from("fuel_fillings").select("*").order("created_at", { ascending: false });
      return data || [];
    },
  });

  const { data: history = [] } = useQuery({
    queryKey: ["fleet_dash_history"],
    queryFn: async () => {
      const { data } = await supabase.from("vehicle_maintenance_history").select("*").order("maintenance_date", { ascending: false });
      return data || [];
    },
  });

  const { data: inspections = [] } = useQuery({
    queryKey: ["fleet_dash_inspections"],
    queryFn: async () => {
      const { data } = await supabase.from("vehicle_inspections").select("*").order("created_at", { ascending: false });
      return data || [];
    },
  });

  const { data: violations = [] } = useQuery({
    queryKey: ["fleet_dash_violations"],
    queryFn: async () => {
      const { data } = await supabase.from("traffic_violations").select("*").order("violation_date", { ascending: false });
      return data || [];
    },
  });

  const { data: accidents = [] } = useQuery({
    queryKey: ["fleet_dash_accidents"],
    queryFn: async () => {
      const { data } = await supabase.from("vehicle_accidents").select("*").order("accident_date", { ascending: false });
      return data || [];
    },
  });

  const { data: insurance = [] } = useQuery({
    queryKey: ["fleet_dash_insurance"],
    queryFn: async () => {
      const { data } = await supabase.from("vehicle_insurance").select("*");
      return data || [];
    },
  });

  const { data: licenses = [] } = useQuery({
    queryKey: ["fleet_dash_licenses"],
    queryFn: async () => {
      const { data } = await supabase.from("vehicle_licenses").select("*");
      return data || [];
    },
  });

  // ─── KPIs ─────────────────────────────────────────────────
  const kpis = useMemo(() => {
    const now = new Date();
    const thisMonth = now.toISOString().substring(0, 7);

    // Use vehicles table as source of truth if available, fallback to aggregation
    const totalVehicles = dbVehicles.length > 0 ? dbVehicles.length : Math.max(new Set([
      ...workOrders.map(w => w.vehicle_name),
      ...reports.map((r: any) => r.vehicle_name),
      ...movements.map((m: any) => m.vehicle),
      ...fuelFillings.map((f: any) => f.vehicle_name),
    ]).size, 1);

    const vehiclesInMaintFromDB = dbVehicles.filter((v: any) => v.status === "في الصيانة").length;
    const outOfServiceFromDB = dbVehicles.filter((v: any) => v.status === "معطّلة").length;
    const vehiclesInMaintCount = dbVehicles.length > 0 ? vehiclesInMaintFromDB : new Set(
      workOrders.filter(w => ["قيد التنفيذ", "بانتظار الاعتماد", "معتمد"].includes(w.status)).map(w => w.vehicle_name)
    ).size;
    const outOfServiceCount = dbVehicles.length > 0 ? outOfServiceFromDB : new Set(
      inspections.filter((i: any) => i.recommendation === "إيقاف المركبة" && i.status !== "مغلق").map((i: any) => i.vehicle_name)
    ).size;
    const activeVehicles = totalVehicles - vehiclesInMaintCount - outOfServiceCount;

    const monthTrips = movements.filter((m: any) => m.departure_date?.startsWith(thisMonth));
    const totalDistance = movements.reduce((s: number, m: any) => s + (m.distance_km || 0), 0);
    const todayStr = now.toISOString().substring(0, 10);
    const todayTrips = movements.filter((m: any) => m.departure_date === todayStr);
    const activeTrips = movements.filter((m: any) => ["في الطريق", "جارية"].includes(m.status));

    const monthFuel = fuelFillings.filter((f: any) => f.filling_date?.startsWith(thisMonth));
    const totalFuelCost = monthFuel.reduce((s: number, f: any) => s + (f.total_cost || 0), 0);
    const totalLiters = fuelFillings.reduce((s: number, f: any) => s + (f.liters || 0), 0);

    const monthMaint = history.filter((h: any) => h.maintenance_date?.startsWith(thisMonth));
    const maintenanceCost = monthMaint.reduce((s: number, h: any) => s + (h.cost || 0), 0);

    const avgConsumption = totalDistance > 0 && totalLiters > 0 ? (totalDistance / totalLiters).toFixed(1) : "—";

    const fuelByVehicle: Record<string, number> = {};
    fuelFillings.forEach((f: any) => { fuelByVehicle[f.vehicle_name] = (fuelByVehicle[f.vehicle_name] || 0) + (f.total_cost || 0); });
    const topFuelVehicle = Object.entries(fuelByVehicle).sort((a, b) => b[1] - a[1])[0];

    const maintByVehicle: Record<string, number> = {};
    history.forEach((h: any) => { maintByVehicle[h.vehicle_name] = (maintByVehicle[h.vehicle_name] || 0) + (h.cost || 0); });
    const topMaintVehicle = Object.entries(maintByVehicle).sort((a, b) => b[1] - a[1])[0];

    const violationCount = violations.length;
    const accidentCount = accidents.length;
    const unpaidViolations = violations.filter((v: any) => v.payment_status !== "مدفوعة").length;

    const pendingTransport = transportReqs.filter((t: any) => !["مغلق", "مكتمل", "مرفوض"].includes(t.status)).length;
    const pendingReports = reports.filter((r: any) => r.status === "جديد" || r.status === "قيد المراجعة").length;

    const totalDrivers = dbDrivers.length;
    const activeDriversFromDB = dbDrivers.filter((d: any) => d.status === "نشط").length;
    const activeDrivers = totalDrivers > 0 ? activeDriversFromDB : new Set(activeTrips.map((m: any) => m.driver)).size;
    const bookedVehicles = new Set(activeTrips.map((m: any) => m.vehicle)).size;
    const readiness = totalVehicles > 0 ? Math.round((activeVehicles / totalVehicles) * 100) : 0;

    return {
      totalVehicles, activeVehicles, vehiclesInMaintCount, outOfServiceCount,
      monthTrips: monthTrips.length, totalDistance, totalFuelCost, maintenanceCost,
      readiness, avgConsumption, topFuelVehicle, topMaintVehicle,
      violationCount, accidentCount, unpaidViolations, pendingTransport, pendingReports,
      todayTrips: todayTrips.length, activeTrips: activeTrips.length, activeDrivers, bookedVehicles,
      totalDrivers,
    };
  }, [workOrders, reports, movements, transportReqs, fuelFillings, history, inspections, violations, accidents, insurance, licenses, dbVehicles, dbDrivers]);

  // ─── Smart Alerts ─────────────────────────────────────────
  const alerts = useMemo(() => {
    const list: { type: string; category: "document" | "maintenance" | "operation"; message: string; severity: "warning" | "danger"; icon: any }[] = [];
    const now = new Date();

    insurance.forEach((ins: any) => {
      const daysLeft = Math.ceil((new Date(ins.end_date).getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      if (daysLeft < 0) list.push({ type: "تأمين منتهي", category: "document", message: `${ins.vehicle_name} - انتهى منذ ${Math.abs(daysLeft)} يوم`, severity: "danger", icon: Shield });
      else if (daysLeft <= 30) list.push({ type: "تأمين قريب الانتهاء", category: "document", message: `${ins.vehicle_name} - ينتهي خلال ${daysLeft} يوم`, severity: "warning", icon: Shield });
    });

    licenses.forEach((lic: any) => {
      const daysLeft = Math.ceil((new Date(lic.end_date).getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      if (daysLeft < 0) list.push({ type: "استمارة منتهية", category: "document", message: `${lic.vehicle_name} - انتهت منذ ${Math.abs(daysLeft)} يوم`, severity: "danger", icon: FileWarning });
      else if (daysLeft <= 30) list.push({ type: "استمارة قريبة الانتهاء", category: "document", message: `${lic.vehicle_name} - تنتهي خلال ${daysLeft} يوم`, severity: "warning", icon: FileWarning });
      if (lic.inspection_end_date) {
        const inspDays = Math.ceil((new Date(lic.inspection_end_date).getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        if (inspDays < 0) list.push({ type: "فحص دوري منتهي", category: "document", message: `${lic.vehicle_name} - انتهى منذ ${Math.abs(inspDays)} يوم`, severity: "danger", icon: Activity });
        else if (inspDays <= 30) list.push({ type: "فحص دوري قريب", category: "document", message: `${lic.vehicle_name} - ينتهي خلال ${inspDays} يوم`, severity: "warning", icon: Activity });
      }
    });

    workOrders.forEach(w => {
      if (w.status === "قيد التنفيذ" && w.expected_end_date && new Date(w.expected_end_date) < now)
        list.push({ type: "تأخر صيانة", category: "maintenance", message: `${w.vehicle_name} - ${w.work_order_number} تجاوز الموعد`, severity: "danger", icon: Wrench });
    });

    history.forEach((h: any) => {
      if (h.next_maintenance_date) {
        const daysUntil = Math.ceil((new Date(h.next_maintenance_date).getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        if (daysUntil <= 7 && daysUntil > 0) list.push({ type: "صيانة دورية قريبة", category: "maintenance", message: `${h.vehicle_name} - بعد ${daysUntil} أيام`, severity: "warning", icon: Calendar });
      }
    });

    workOrders.forEach(w => {
      if (["قيد التنفيذ"].includes(w.status) && w.start_date) {
        const daysInMaint = Math.ceil((now.getTime() - new Date(w.start_date).getTime()) / (1000 * 60 * 60 * 24));
        if (daysInMaint > 14) list.push({ type: "صيانة طويلة", category: "maintenance", message: `${w.vehicle_name} - في الصيانة منذ ${daysInMaint} يوم`, severity: "warning", icon: Timer });
      }
    });

    inspections.filter((i: any) => i.recommendation === "إيقاف المركبة" && i.status !== "مغلق").forEach((i: any) => {
      list.push({ type: "مركبة خارج الخدمة", category: "operation", message: `${i.vehicle_name} - يوصى بالإيقاف`, severity: "danger", icon: CircleAlert });
    });

    reports.filter((r: any) => r.priority === "عاجل" && r.status !== "مغلق").forEach((r: any) => {
      list.push({ type: "بلاغ عاجل", category: "operation", message: `${r.vehicle_name} - ${r.report_number}`, severity: "danger", icon: TriangleAlert });
    });

    movements.filter((m: any) => m.status === "في الطريق").forEach((m: any) => {
      const hoursAgo = Math.ceil((now.getTime() - new Date(m.departure_date).getTime()) / (1000 * 60 * 60));
      if (hoursAgo > 24) list.push({ type: "رحلة لم تُغلق", category: "operation", message: `${m.vehicle} - منذ ${hoursAgo} ساعة`, severity: "warning", icon: Route });
    });

    return list.sort((a, b) => (a.severity === "danger" ? -1 : 1) - (b.severity === "danger" ? -1 : 1)).slice(0, 20);
  }, [workOrders, reports, inspections, history, insurance, licenses, movements]);

  // ─── Charts Data ──────────────────────────────────────────
  const vehicleStatusData = useMemo(() => [
    { name: "عاملة", value: kpis.activeVehicles, color: "hsl(142, 44%, 45%)" },
    { name: "صيانة", value: kpis.vehiclesInMaintCount, color: "hsl(45, 85%, 55%)" },
    { name: "خارج الخدمة", value: kpis.outOfServiceCount, color: "hsl(0, 72%, 51%)" },
  ].filter(d => d.value > 0), [kpis]);

  const monthlyFuelData = useMemo(() => {
    const map: Record<string, number> = {};
    fuelFillings.forEach((f: any) => {
      const month = f.filling_date?.substring(0, 7);
      if (month) map[month] = (map[month] || 0) + (f.total_cost || 0);
    });
    return Object.entries(map).sort().slice(-6).map(([month, cost]) => ({ month: month.substring(5), cost: Math.round(cost) }));
  }, [fuelFillings]);

  const maintCostByVehicle = useMemo(() => {
    const map: Record<string, number> = {};
    history.forEach((h: any) => { map[h.vehicle_name] = (map[h.vehicle_name] || 0) + (h.cost || 0); });
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, cost]) => ({ name, cost: Math.round(cost) }));
  }, [history]);

  const tripsOverTime = useMemo(() => {
    const map: Record<string, number> = {};
    movements.forEach((m: any) => {
      const month = m.departure_date?.substring(0, 7);
      if (month) map[month] = (map[month] || 0) + 1;
    });
    return Object.entries(map).sort().slice(-6).map(([month, count]) => ({ month: month.substring(5), count }));
  }, [movements]);

  const costTrendData = useMemo(() => {
    const map: Record<string, { fuel: number; maint: number }> = {};
    fuelFillings.forEach((f: any) => {
      const month = f.filling_date?.substring(0, 7);
      if (month) { if (!map[month]) map[month] = { fuel: 0, maint: 0 }; map[month].fuel += (f.total_cost || 0); }
    });
    history.forEach((h: any) => {
      const month = h.maintenance_date?.substring(0, 7);
      if (month) { if (!map[month]) map[month] = { fuel: 0, maint: 0 }; map[month].maint += (h.cost || 0); }
    });
    return Object.entries(map).sort().slice(-6).map(([month, v]) => ({ month: month.substring(5), fuel: Math.round(v.fuel), maint: Math.round(v.maint) }));
  }, [fuelFillings, history]);

  // ─── Vehicle Tracking Table ───────────────────────────────
  const vehicleTrackingData = useMemo(() => {
    const allNames = new Set([
      ...workOrders.map(w => w.vehicle_name), ...reports.map((r: any) => r.vehicle_name),
      ...movements.map((m: any) => m.vehicle), ...fuelFillings.map((f: any) => f.vehicle_name),
      ...insurance.map((i: any) => i.vehicle_name), ...licenses.map((l: any) => l.vehicle_name),
    ]);
    const now = new Date();
    return Array.from(allNames).map(name => {
      const inMaint = workOrders.some(w => w.vehicle_name === name && ["قيد التنفيذ", "بانتظار الاعتماد", "معتمد"].includes(w.status));
      const stopped = inspections.some((i: any) => i.vehicle_name === name && i.recommendation === "إيقاف المركبة" && i.status !== "مغلق");
      const status = stopped ? "خارج الخدمة" : inMaint ? "صيانة" : "عاملة";
      const vehicleFuel = fuelFillings.filter((f: any) => f.vehicle_name === name);
      const totalFuel = vehicleFuel.reduce((s: number, f: any) => s + (f.total_cost || 0), 0);
      const fuelStatus = totalFuel > 5000 ? "مرتفع" : totalFuel > 0 ? "طبيعي" : "—";
      const lastMaint = history.find((h: any) => h.vehicle_name === name);
      const maintOk = lastMaint && lastMaint.next_maintenance_date && new Date(lastMaint.next_maintenance_date) > now;
      const ins = insurance.find((i: any) => i.vehicle_name === name);
      const insDays = ins ? Math.ceil((new Date(ins.end_date).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)) : null;
      const insStatus = !ins ? "—" : insDays! < 0 ? "منتهي" : insDays! <= 30 ? "قريب الانتهاء" : "ساري";
      const lic = licenses.find((l: any) => l.vehicle_name === name);
      const licDays = lic ? Math.ceil((new Date(lic.end_date).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)) : null;
      const licStatus = !lic ? "—" : licDays! < 0 ? "منتهي" : licDays! <= 30 ? "قريب الانتهاء" : "ساري";
      return { name, status, fuelStatus, maintOk, insStatus, licStatus };
    });
  }, [workOrders, reports, movements, fuelFillings, history, inspections, insurance, licenses]);

  const filteredVehicles = useMemo(() => {
    return vehicleTrackingData.filter(v => {
      if (searchTerm && !v.name.includes(searchTerm)) return false;
      if (statusFilter !== "all" && v.status !== statusFilter) return false;
      return true;
    });
  }, [vehicleTrackingData, searchTerm, statusFilter]);

  const quickLinks = [
    { label: "بلاغ صيانة", url: "/fleet/maintenance-request", icon: FileText, count: kpis.pendingReports },
    { label: "أوامر العمل", url: "/fleet/maintenance/work-orders", icon: Wrench, count: kpis.vehiclesInMaintCount },
    { label: "طلبات النقل", url: "/fleet/transport-requests", icon: Bus, count: kpis.pendingTransport },
    { label: "سجل الحركة", url: "/fleet/movement-log", icon: MapPin, count: kpis.activeTrips },
    { label: "المخالفات", url: "/fleet/violations", icon: TriangleAlert, count: kpis.unpaidViolations },
    { label: "التأمين والتراخيص", url: "/fleet/insurance-licensing", icon: Shield },
  ];

  const getDocBadge = (status: string) => {
    if (status === "ساري") return <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 text-[10px]">ساري</Badge>;
    if (status === "قريب الانتهاء") return <Badge className="bg-amber-100 text-amber-700 border-amber-200 text-[10px]">⚠ قريب</Badge>;
    if (status === "منتهي") return <Badge className="bg-rose-100 text-rose-700 border-rose-200 text-[10px]">منتهي</Badge>;
    return <span className="text-xs text-muted-foreground">—</span>;
  };

  const docAlerts = alerts.filter(a => a.category === "document");
  const maintAlerts = alerts.filter(a => a.category === "maintenance");
  const opAlerts = alerts.filter(a => a.category === "operation");

  return (
    <Layout title="إدارة النقل والمركبات">
      <div className="space-y-4 p-4 md:p-6" dir="rtl">
        {/* Summary header always visible */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-gradient-to-l from-primary/10 to-primary/5 border border-primary/15">
            <Car className="h-5 w-5 text-primary" />
            <div>
              <p className="text-[10px] text-muted-foreground leading-none">إجمالي المركبات</p>
              <p className="text-xl font-black leading-tight text-primary">{kpis.totalVehicles}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-muted/40 border border-border/50">
            <Target className="h-5 w-5 text-emerald-600" />
            <div>
              <p className="text-[10px] text-muted-foreground leading-none">جاهزية الأسطول</p>
              <p className="text-xl font-black leading-tight text-emerald-600">{kpis.readiness}%</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-muted/40 border border-border/50">
            <Route className="h-5 w-5 text-info" />
            <div>
              <p className="text-[10px] text-muted-foreground leading-none">رحلات الشهر</p>
              <p className="text-xl font-black leading-tight">{kpis.monthTrips}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-muted/40 border border-border/50">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            <div>
              <p className="text-[10px] text-muted-foreground leading-none">تنبيهات نشطة</p>
              <p className="text-xl font-black leading-tight text-amber-600">{alerts.length}</p>
            </div>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full" dir="rtl">
          <TabsList className="w-full grid grid-cols-5 h-auto bg-muted/50 backdrop-blur-sm p-1.5 rounded-xl gap-1">
            <TabsTrigger value="overview" className="flex items-center justify-center gap-1.5 rounded-lg py-2.5 px-3 text-xs font-semibold transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md">
              <Eye className="h-3.5 w-3.5" />
              نظرة عامة
            </TabsTrigger>
            <TabsTrigger value="vehicles" className="flex items-center justify-center gap-1.5 rounded-lg py-2.5 px-3 text-xs font-semibold transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md">
              <Car className="h-3.5 w-3.5" />
              المركبات والرحلات
            </TabsTrigger>
            <TabsTrigger value="fuel-maint" className="flex items-center justify-center gap-1.5 rounded-lg py-2.5 px-3 text-xs font-semibold transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md">
              <Fuel className="h-3.5 w-3.5" />
              الوقود والصيانة
            </TabsTrigger>
            <TabsTrigger value="safety" className="flex items-center justify-center gap-1.5 rounded-lg py-2.5 px-3 text-xs font-semibold transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md">
              <CarFront className="h-3.5 w-3.5" />
              الحوادث والسلامة
              {(kpis.accidentCount + kpis.violationCount) > 0 && (
                <Badge variant="destructive" className="text-[9px] h-4 px-1">{kpis.accidentCount + kpis.violationCount}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="alerts" className="flex items-center justify-center gap-1.5 rounded-lg py-2.5 px-3 text-xs font-semibold transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md">
              <Shield className="h-3.5 w-3.5" />
              التنبيهات والوثائق
              {alerts.length > 0 && (
                <Badge variant="destructive" className="text-[9px] h-4 px-1">{alerts.length}</Badge>
              )}
            </TabsTrigger>
          </TabsList>

          {/* ═══════════════ TAB 1: نظرة عامة ═══════════════ */}
          <TabsContent value="overview" className="space-y-4 mt-4">
            {/* Primary KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
              <StatCard title="إجمالي المركبات" value={kpis.totalVehicles} icon={Car} variant="blue" />
              <StatCard title="المركبات العاملة" value={kpis.activeVehicles} icon={CheckCircle} variant="emerald" />
              <StatCard title="في الصيانة" value={kpis.vehiclesInMaintCount} icon={Wrench} variant="amber" />
              <StatCard title="خارج الخدمة" value={kpis.outOfServiceCount} icon={CircleAlert} variant="rose" />
              <StatCard title="عدد الرحلات" value={kpis.monthTrips} icon={Route} variant="info" subtitle="هذا الشهر" />
              <StatCard title="إجمالي المسافة" value={`${kpis.totalDistance.toLocaleString()}`} icon={MapPin} variant="violet" subtitle="كم" />
              <StatCard title="تكلفة الوقود" value={`${kpis.totalFuelCost.toLocaleString()}`} icon={Fuel} variant="peach" subtitle="ر.س / الشهر" />
              <StatCard title="تكلفة الصيانة" value={`${kpis.maintenanceCost.toLocaleString()}`} icon={DollarSign} variant="rose" subtitle="ر.س / الشهر" />
            </div>

            {/* Operational KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatCard title="الرحلات اليوم" value={kpis.todayTrips} icon={Calendar} variant="info" />
              <StatCard title="المركبات المحجوزة" value={kpis.bookedVehicles} icon={Car} variant="amber" subtitle="مستخدمة الآن" />
              <StatCard title="السائقين العاملين" value={kpis.activeDrivers} icon={Users} variant="emerald" subtitle="في الخدمة" />
              <StatCard title="جاهزية الأسطول" value={`${kpis.readiness}%`} icon={Target} variant="emerald" />
            </div>

            {/* Quick Links */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {quickLinks.map(link => (
                <Card key={link.url} className="cursor-pointer hover:shadow-md transition-all hover:scale-[1.02]" onClick={() => navigate(link.url)}>
                  <CardContent className="p-3 flex items-center gap-3">
                    <div className="bg-primary/10 rounded-lg p-2"><link.icon className="h-5 w-5 text-primary" /></div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{link.label}</p>
                      {link.count !== undefined && link.count > 0 && <Badge variant="secondary" className="text-xs mt-0.5">{link.count}</Badge>}
                    </div>
                    <ArrowLeft className="h-4 w-4 text-muted-foreground" />
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Recent Activities */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm flex items-center gap-2"><FileText className="h-4 w-4" /> آخر بلاغات الصيانة</CardTitle>
                    <Button variant="ghost" size="sm" onClick={() => navigate("/fleet/maintenance-request")}>عرض الكل</Button>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableBody>
                      {reports.slice(0, 4).map((r: any) => (
                        <TableRow key={r.id}>
                          <TableCell className="text-xs font-medium">{r.report_number}</TableCell>
                          <TableCell className="text-xs">{r.vehicle_name}</TableCell>
                          <TableCell className="text-xs truncate max-w-[120px]">{r.issue_description}</TableCell>
                          <TableCell><Badge variant={r.priority === "عاجل" ? "destructive" : "outline"} className="text-xs">{r.priority}</Badge></TableCell>
                          <TableCell><Badge variant={r.status === "مغلق" ? "default" : "secondary"} className="text-xs">{r.status}</Badge></TableCell>
                        </TableRow>
                      ))}
                      {reports.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground text-xs py-4">لا توجد بلاغات</TableCell></TableRow>}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm flex items-center gap-2"><Bus className="h-4 w-4" /> آخر طلبات النقل</CardTitle>
                    <Button variant="ghost" size="sm" onClick={() => navigate("/fleet/transport-requests")}>عرض الكل</Button>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableBody>
                      {transportReqs.slice(0, 4).map((t: any) => (
                        <TableRow key={t.id}>
                          <TableCell className="text-xs font-medium">{t.request_number}</TableCell>
                          <TableCell className="text-xs">{t.requester_name}</TableCell>
                          <TableCell className="text-xs truncate max-w-[120px]">{t.destination}</TableCell>
                          <TableCell className="text-xs">{t.trip_date}</TableCell>
                          <TableCell><Badge variant={t.status === "مغلق" ? "default" : "secondary"} className="text-xs">{t.status}</Badge></TableCell>
                        </TableRow>
                      ))}
                      {transportReqs.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground text-xs py-4">لا توجد طلبات</TableCell></TableRow>}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* ═══════════════ TAB 2: المركبات والرحلات ═══════════════ */}
          <TabsContent value="vehicles" className="space-y-4 mt-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Vehicle Status Distribution */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2"><PieChartIcon className="h-4 w-4" /> توزيع حالة المركبات</CardTitle>
                </CardHeader>
                <CardContent>
                  {vehicleStatusData.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-8">لا توجد بيانات</p>
                  ) : (
                    <div className="flex items-center gap-4">
                      <ResponsiveContainer width="60%" height={200}>
                        <PieChart>
                          <Pie data={vehicleStatusData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value" nameKey="name">
                            {vehicleStatusData.map((d, i) => <Cell key={i} fill={d.color} />)}
                          </Pie>
                          <Tooltip formatter={(v: number, name: string) => [`${v} مركبة`, name]} contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '12px' }} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="space-y-3">
                        {vehicleStatusData.map(d => (
                          <div key={d.name} className="flex items-center gap-2 text-sm">
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: d.color }} />
                            <span className="text-muted-foreground">{d.name}</span>
                            <span className="font-bold mr-auto">{d.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Trips Over Time */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2"><Route className="h-4 w-4" /> عدد الرحلات الشهرية</CardTitle>
                </CardHeader>
                <CardContent>
                  {tripsOverTime.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-8">لا توجد بيانات</p>
                  ) : (
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={tripsOverTime}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
                        <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip formatter={(v: number) => [`${v} رحلة`, 'الرحلات']} contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '12px' }} />
                        <Bar dataKey="count" fill="hsl(var(--chart-3))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Vehicle Tracking Table */}
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <CardTitle className="text-sm flex items-center gap-2"><Car className="h-4 w-4" /> جدول متابعة المركبات</CardTitle>
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search className="absolute right-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                      <Input placeholder="بحث..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="h-9 w-40 pr-8 text-xs" />
                    </div>
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                      <SelectTrigger className="h-9 w-32 text-xs"><SelectValue placeholder="الحالة" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">الكل</SelectItem>
                        <SelectItem value="عاملة">عاملة</SelectItem>
                        <SelectItem value="صيانة">صيانة</SelectItem>
                        <SelectItem value="خارج الخدمة">خارج الخدمة</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-right text-xs">المركبة</TableHead>
                        <TableHead className="text-center text-xs">الحالة</TableHead>
                        <TableHead className="text-center text-xs">الوقود</TableHead>
                        <TableHead className="text-center text-xs">الصيانة</TableHead>
                        <TableHead className="text-center text-xs">التأمين</TableHead>
                        <TableHead className="text-center text-xs">الترخيص</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredVehicles.length === 0 ? (
                        <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground text-xs py-6">لا توجد مركبات</TableCell></TableRow>
                      ) : filteredVehicles.map(v => (
                        <TableRow key={v.name} className="hover:bg-muted/30">
                          <TableCell className="text-xs font-medium">{v.name}</TableCell>
                          <TableCell className="text-center"><Badge className={`${STATUS_COLORS[v.status] || "bg-muted"} text-[10px] border`}>{v.status}</Badge></TableCell>
                          <TableCell className="text-center">
                            <span className={`text-xs font-medium ${v.fuelStatus === "مرتفع" ? "text-rose-600" : v.fuelStatus === "طبيعي" ? "text-emerald-600" : "text-muted-foreground"}`}>{v.fuelStatus}</span>
                          </TableCell>
                          <TableCell className="text-center">{v.maintOk ? <CheckCircle className="h-4 w-4 text-emerald-500 mx-auto" /> : <AlertTriangle className="h-4 w-4 text-amber-500 mx-auto" />}</TableCell>
                          <TableCell className="text-center">{getDocBadge(v.insStatus)}</TableCell>
                          <TableCell className="text-center">{getDocBadge(v.licStatus)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ═══════════════ TAB 3: الوقود والصيانة ═══════════════ */}
          <TabsContent value="fuel-maint" className="space-y-4 mt-4">
            {/* Analytical KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              <StatCard title="متوسط الاستهلاك" value={kpis.avgConsumption} icon={Gauge} variant="sky" subtitle="كم/لتر" />
              <StatCard title="أعلى استهلاك وقود" value={kpis.topFuelVehicle ? kpis.topFuelVehicle[0] : "—"} icon={Fuel} variant="amber" subtitle={kpis.topFuelVehicle ? `${kpis.topFuelVehicle[1].toLocaleString()} ر.س` : ""} />
              <StatCard title="أعلى تكلفة صيانة" value={kpis.topMaintVehicle ? kpis.topMaintVehicle[0] : "—"} icon={Wrench} variant="peach" subtitle={kpis.topMaintVehicle ? `${kpis.topMaintVehicle[1].toLocaleString()} ر.س` : ""} />
              <StatCard title="تكلفة الوقود" value={`${kpis.totalFuelCost.toLocaleString()}`} icon={Fuel} variant="peach" subtitle="ر.س / الشهر" />
              <StatCard title="تكلفة الصيانة" value={`${kpis.maintenanceCost.toLocaleString()}`} icon={DollarSign} variant="rose" subtitle="ر.س / الشهر" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Monthly Fuel */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2"><Fuel className="h-4 w-4" /> استهلاك الوقود الشهري</CardTitle>
                </CardHeader>
                <CardContent>
                  {monthlyFuelData.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-8">لا توجد بيانات</p>
                  ) : (
                    <ResponsiveContainer width="100%" height={220}>
                      <AreaChart data={monthlyFuelData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
                        <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip formatter={(v: number) => [`${v.toLocaleString()} ر.س`, 'التكلفة']} contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '12px' }} />
                        <Area type="monotone" dataKey="cost" fill="hsl(var(--chart-2) / 0.2)" stroke="hsl(var(--chart-2))" strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              {/* Maintenance Cost by Vehicle */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2"><Wrench className="h-4 w-4" /> تكلفة الصيانة حسب المركبة</CardTitle>
                </CardHeader>
                <CardContent>
                  {maintCostByVehicle.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-8">لا توجد بيانات</p>
                  ) : (
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={maintCostByVehicle} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
                        <XAxis type="number" tick={{ fontSize: 10 }} />
                        <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 10 }} />
                        <Tooltip formatter={(v: number) => [`${v.toLocaleString()} ر.س`, 'التكلفة']} contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '12px' }} />
                        <Bar dataKey="cost" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Cost Trend */}
            {costTrendData.length > 0 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2"><TrendingUp className="h-4 w-4" /> اتجاه التكاليف الشهرية (الوقود vs الصيانة)</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={220}>
                    <AreaChart data={costTrendData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(v: number, name: string) => [`${v.toLocaleString()} ر.س`, name === "fuel" ? "الوقود" : "الصيانة"]} contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '12px' }} />
                      <Legend formatter={(value) => value === "fuel" ? "الوقود" : "الصيانة"} />
                      <Area type="monotone" dataKey="fuel" fill="hsl(var(--chart-2) / 0.15)" stroke="hsl(var(--chart-2))" strokeWidth={2} />
                      <Area type="monotone" dataKey="maint" fill="hsl(var(--primary) / 0.15)" stroke="hsl(var(--primary))" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* ═══════════════ TAB 4: الحوادث والسلامة ═══════════════ */}
          <TabsContent value="safety" className="space-y-4 mt-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatCard title="عدد الحوادث" value={kpis.accidentCount} icon={CarFront} variant="rose" />
              <StatCard title="عدد المخالفات" value={kpis.violationCount} icon={TriangleAlert} variant="amber" subtitle={kpis.unpaidViolations > 0 ? `${kpis.unpaidViolations} غير مدفوعة` : ""} />
              <StatCard title="مركبات خارج الخدمة" value={kpis.outOfServiceCount} icon={CircleAlert} variant="rose" />
              <StatCard title="بلاغات عاجلة" value={kpis.pendingReports} icon={FileText} variant="amber" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Recent Accidents */}
              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm flex items-center gap-2"><CarFront className="h-4 w-4" /> آخر الحوادث</CardTitle>
                    <Button variant="ghost" size="sm" onClick={() => navigate("/fleet/accidents")}>عرض الكل</Button>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableBody>
                      {accidents.slice(0, 5).map((a: any) => (
                        <TableRow key={a.id}>
                          <TableCell className="text-xs font-medium">{a.accident_number || "—"}</TableCell>
                          <TableCell className="text-xs">{a.vehicle_name}</TableCell>
                          <TableCell className="text-xs">{a.accident_date}</TableCell>
                          <TableCell><Badge variant={a.severity === "خطيرة" ? "destructive" : "outline"} className="text-xs">{a.severity || a.accident_type}</Badge></TableCell>
                        </TableRow>
                      ))}
                      {accidents.length === 0 && <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground text-xs py-4">لا توجد حوادث مسجلة</TableCell></TableRow>}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              {/* Recent Violations */}
              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm flex items-center gap-2"><TriangleAlert className="h-4 w-4" /> آخر المخالفات</CardTitle>
                    <Button variant="ghost" size="sm" onClick={() => navigate("/fleet/violations")}>عرض الكل</Button>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableBody>
                      {violations.slice(0, 5).map((v: any) => (
                        <TableRow key={v.id}>
                          <TableCell className="text-xs font-medium">{v.violation_number || "—"}</TableCell>
                          <TableCell className="text-xs">{v.vehicle_name}</TableCell>
                          <TableCell className="text-xs">{v.violation_date}</TableCell>
                          <TableCell className="text-xs">{v.fine_amount?.toLocaleString()} ر.س</TableCell>
                          <TableCell>
                            <Badge variant={v.payment_status === "مدفوعة" ? "default" : "destructive"} className="text-xs">{v.payment_status}</Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                      {violations.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground text-xs py-4">لا توجد مخالفات</TableCell></TableRow>}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* ═══════════════ TAB 5: التنبيهات والوثائق ═══════════════ */}
          <TabsContent value="alerts" className="space-y-4 mt-4">
            {alerts.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <CheckCircle className="h-10 w-10 text-emerald-500 mx-auto mb-3" />
                  <p className="text-sm font-medium">✅ لا توجد تنبيهات — جميع المركبات في حالة جيدة</p>
                </CardContent>
              </Card>
            ) : (
              <>
                {/* Document Alerts */}
                {docAlerts.length > 0 && (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <Shield className="h-4 w-4 text-blue-500" />
                        تنبيهات الوثائق
                        <Badge variant="outline" className="text-[10px] border-blue-300 text-blue-600">{docAlerts.length}</Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                        {docAlerts.map((alert, i) => {
                          const Icon = alert.icon;
                          return (
                            <div key={i} className={`flex items-start gap-2.5 p-2.5 rounded-lg text-sm border ${alert.severity === "danger" ? "bg-destructive/5 border-destructive/20" : "bg-amber-500/5 border-amber-500/20"}`}>
                              <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${alert.severity === "danger" ? "text-destructive" : "text-amber-500"}`} />
                              <div className="min-w-0">
                                <p className="font-medium text-xs">{alert.type}</p>
                                <p className="text-xs text-muted-foreground truncate">{alert.message}</p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Maintenance Alerts */}
                {maintAlerts.length > 0 && (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <Wrench className="h-4 w-4 text-amber-500" />
                        تنبيهات الصيانة
                        <Badge variant="outline" className="text-[10px] border-amber-300 text-amber-600">{maintAlerts.length}</Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                        {maintAlerts.map((alert, i) => {
                          const Icon = alert.icon;
                          return (
                            <div key={i} className={`flex items-start gap-2.5 p-2.5 rounded-lg text-sm border ${alert.severity === "danger" ? "bg-destructive/5 border-destructive/20" : "bg-amber-500/5 border-amber-500/20"}`}>
                              <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${alert.severity === "danger" ? "text-destructive" : "text-amber-500"}`} />
                              <div className="min-w-0">
                                <p className="font-medium text-xs">{alert.type}</p>
                                <p className="text-xs text-muted-foreground truncate">{alert.message}</p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Operation Alerts */}
                {opAlerts.length > 0 && (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <CircleAlert className="h-4 w-4 text-rose-500" />
                        تنبيهات التشغيل
                        <Badge variant="outline" className="text-[10px] border-rose-300 text-rose-600">{opAlerts.length}</Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                        {opAlerts.map((alert, i) => {
                          const Icon = alert.icon;
                          return (
                            <div key={i} className={`flex items-start gap-2.5 p-2.5 rounded-lg text-sm border ${alert.severity === "danger" ? "bg-destructive/5 border-destructive/20" : "bg-amber-500/5 border-amber-500/20"}`}>
                              <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${alert.severity === "danger" ? "text-destructive" : "text-amber-500"}`} />
                              <div className="min-w-0">
                                <p className="font-medium text-xs">{alert.type}</p>
                                <p className="text-xs text-muted-foreground truncate">{alert.message}</p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </>
            )}
          </TabsContent>
        </Tabs>

        <FleetAIPanel
          context={`لوحة تحكم الأسطول - تبويب: ${activeTab} - مركبات: ${kpis.totalVehicles} (عاملة: ${kpis.activeVehicles}, صيانة: ${kpis.vehiclesInMaintCount}), جاهزية: ${kpis.readiness}%, رحلات: ${kpis.monthTrips}, وقود: ${kpis.totalFuelCost.toLocaleString()} ر.س, صيانة: ${kpis.maintenanceCost.toLocaleString()} ر.س, حوادث: ${kpis.accidentCount}, مخالفات: ${kpis.violationCount}, تنبيهات: ${alerts.length}`}
          activeTab="definitions"
        />
      </div>
    </Layout>
  );
};

export default FleetDashboard;
