import { useState, useMemo } from "react";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatCard } from "@/components/StatCard";
import { FleetAIPanel } from "@/components/fleet/FleetAIPanel";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/sonner";
import {
  Plus, Search, Download, Printer, RefreshCw, Filter, Eye, Trash2,
  CheckCircle, DollarSign, Clock, AlertTriangle, Calendar, Wrench,
  Car, Gauge, TrendingUp, ClipboardList, X, Play, Settings
} from "lucide-react";
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from "recharts";

const COLORS = ["hsl(var(--primary))", "hsl(var(--secondary))", "hsl(142,71%,45%)", "hsl(220,90%,56%)", "hsl(0,84%,60%)", "hsl(280,67%,55%)"];

type Plan = {
  id: string; plan_number: string; vehicle_name: string; plate_number: string | null;
  maintenance_type: string; schedule_type: string; interval_km: number | null;
  interval_months: number | null; interval_hours: number | null;
  last_service_date: string | null; last_service_km: number | null;
  next_service_date: string | null; next_service_km: number | null;
  standard_items: any; estimated_cost: number; priority: string; status: string;
  notes: string | null; created_at: string; updated_at: string;
};

type Execution = {
  id: string; execution_number: string; plan_id: string | null; vehicle_name: string;
  plate_number: string | null; maintenance_type: string; service_date: string;
  odometer_reading: number | null; workshop: string | null; technician: string | null;
  items_performed: any; parts_used: any; subtotal: number; vat_amount: number;
  grand_total: number; invoice_number: string | null; next_service_date: string | null;
  next_service_km: number | null; quality_rating: number | null; status: string;
  notes: string | null; attachments: any; created_at: string;
};

const PLANS_QK = ["periodic_maintenance_plans"];
const EXEC_QK = ["periodic_maintenance_executions"];

export default function PeriodicMaintenance() {
  const qc = useQueryClient();

  const { data: plans = [], isLoading: loadPlans, refetch: refetchPlans } = useQuery({
    queryKey: PLANS_QK,
    queryFn: async () => {
      const { data, error } = await supabase.from("periodic_maintenance_plans").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as Plan[];
    },
  });

  const { data: executions = [], isLoading: loadExec, refetch: refetchExec } = useQuery({
    queryKey: EXEC_QK,
    queryFn: async () => {
      const { data, error } = await supabase.from("periodic_maintenance_executions").select("*").order("service_date", { ascending: false });
      if (error) throw error;
      return (data || []) as Execution[];
    },
  });

  // Mutations
  const createPlan = useMutation({
    mutationFn: async (p: Partial<Plan>) => {
      const { data, error } = await supabase.from("periodic_maintenance_plans").insert(p as any).select().single();
      if (error) throw error; return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: PLANS_QK }); toast.success("تم إنشاء خطة الصيانة بنجاح"); },
    onError: (e: any) => toast.error(e.message || "خطأ"),
  });

  const updatePlan = useMutation({
    mutationFn: async ({ id, ...u }: { id: string } & Partial<Plan>) => {
      const { data, error } = await supabase.from("periodic_maintenance_plans").update(u as any).eq("id", id).select().single();
      if (error) throw error; return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: PLANS_QK }); toast.success("تم التحديث"); },
    onError: (e: any) => toast.error(e.message || "خطأ"),
  });

  const deletePlan = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("periodic_maintenance_plans").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { qc.invalidateQueries({ queryKey: PLANS_QK }); toast.success("تم الحذف"); },
    onError: (e: any) => toast.error(e.message || "خطأ"),
  });

  const createExec = useMutation({
    mutationFn: async (e: Partial<Execution>) => {
      const { data, error } = await supabase.from("periodic_maintenance_executions").insert(e as any).select().single();
      if (error) throw error; return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: EXEC_QK }); qc.invalidateQueries({ queryKey: PLANS_QK }); toast.success("تم تسجيل التنفيذ بنجاح"); },
    onError: (e: any) => toast.error(e.message || "خطأ"),
  });

  const deleteExec = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("periodic_maintenance_executions").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { qc.invalidateQueries({ queryKey: EXEC_QK }); toast.success("تم الحذف"); },
    onError: (e: any) => toast.error(e.message || "خطأ"),
  });

  // State
  const [mainTab, setMainTab] = useState("plans");
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [showPlanForm, setShowPlanForm] = useState(false);
  const [showExecForm, setShowExecForm] = useState(false);
  const [detailPlan, setDetailPlan] = useState<Plan | null>(null);
  const [detailExec, setDetailExec] = useState<Execution | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ type: "plan" | "exec"; id: string; label: string } | null>(null);

  // Plan form
  const emptyPlanForm = { vehicle_name: "", plate_number: "", maintenance_type: "تغيير زيت", schedule_type: "كيلومترات", interval_km: 5000, interval_months: 3, last_service_date: "", last_service_km: 0, next_service_date: "", next_service_km: 0, estimated_cost: 0, priority: "عادي", notes: "" };
  const [planForm, setPlanForm] = useState(emptyPlanForm);
  const [planItems, setPlanItems] = useState<{ name: string; qty: number }[]>([{ name: "", qty: 1 }]);

  // Exec form
  const emptyExecForm = { vehicle_name: "", plate_number: "", maintenance_type: "تغيير زيت", service_date: new Date().toISOString().split("T")[0], odometer_reading: 0, workshop: "", technician: "", invoice_number: "", next_service_date: "", next_service_km: 0, quality_rating: 5, notes: "", plan_id: "" };
  const [execForm, setExecForm] = useState(emptyExecForm);
  const [execParts, setExecParts] = useState<{ name: string; qty: number; unit_price: number }[]>([{ name: "", qty: 1, unit_price: 0 }]);
  const [execItems, setExecItems] = useState<string[]>([""]);

  const refreshAll = () => { refetchPlans(); refetchExec(); toast.success("تم تحديث البيانات"); };

  // Next plan/exec numbers
  const nextPlanNum = useMemo(() => {
    const max = plans.reduce((m, p) => { const n = parseInt(p.plan_number?.replace(/\D/g, "") || "0"); return n > m ? n : m; }, 0);
    return `PM-PLAN-${String(max + 1).padStart(4, "0")}`;
  }, [plans]);

  const nextExecNum = useMemo(() => {
    const max = executions.reduce((m, e) => { const n = parseInt(e.execution_number?.replace(/\D/g, "") || "0"); return n > m ? n : m; }, 0);
    return `PM-EXE-${String(max + 1).padStart(4, "0")}`;
  }, [executions]);

  // KPIs
  const kpis = useMemo(() => {
    const activePlans = plans.filter(p => p.status === "نشط");
    const overdue = activePlans.filter(p => p.next_service_date && new Date(p.next_service_date) < new Date());
    const upcoming = activePlans.filter(p => {
      if (!p.next_service_date) return false;
      const diff = (new Date(p.next_service_date).getTime() - Date.now()) / 86400000;
      return diff >= 0 && diff <= 14;
    });
    const totalCost = executions.reduce((s, e) => s + (e.grand_total || 0), 0);
    const avgCost = executions.length > 0 ? totalCost / executions.length : 0;
    const compliance = activePlans.length > 0 ? Math.round(((activePlans.length - overdue.length) / activePlans.length) * 100) : 100;
    const avgRating = executions.filter(e => e.quality_rating).length > 0
      ? (executions.reduce((s, e) => s + (e.quality_rating || 0), 0) / executions.filter(e => e.quality_rating).length).toFixed(1)
      : "-";
    return { activePlans: activePlans.length, overdue: overdue.length, upcoming: upcoming.length, totalExec: executions.length, totalCost, avgCost, compliance, avgRating };
  }, [plans, executions]);

  // Alerts
  const alerts = useMemo(() => {
    const a: { type: string; message: string; severity: "destructive" | "warning" }[] = [];
    plans.filter(p => p.status === "نشط").forEach(p => {
      if (!p.next_service_date) return;
      const diff = (new Date(p.next_service_date).getTime() - Date.now()) / 86400000;
      if (diff < 0) a.push({ type: "تأخر الصيانة", message: `${p.vehicle_name} - ${p.maintenance_type} (${p.next_service_date})`, severity: "destructive" });
      else if (diff <= 7) a.push({ type: "صيانة دورية قريبة", message: `${p.vehicle_name} - ${p.maintenance_type} خلال ${Math.ceil(diff)} يوم`, severity: "warning" });
    });
    return a;
  }, [plans]);

  // Charts
  const typeChart = useMemo(() => {
    const c: Record<string, number> = {};
    executions.forEach(e => { c[e.maintenance_type] = (c[e.maintenance_type] || 0) + 1; });
    return Object.entries(c).map(([name, value]) => ({ name, value }));
  }, [executions]);

  const costByVehicle = useMemo(() => {
    const c: Record<string, number> = {};
    executions.forEach(e => { c[e.vehicle_name] = (c[e.vehicle_name] || 0) + (e.grand_total || 0); });
    return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, cost]) => ({ name, cost }));
  }, [executions]);

  // Filtered
  const filteredPlans = useMemo(() => plans.filter(p => {
    if (search && !p.plan_number?.includes(search) && !p.vehicle_name?.includes(search) && !p.plate_number?.includes(search)) return false;
    if (filterType !== "all" && p.maintenance_type !== filterType) return false;
    if (filterPriority !== "all" && p.priority !== filterPriority) return false;
    return true;
  }), [plans, search, filterType, filterPriority]);

  const filteredExec = useMemo(() => executions.filter(e => {
    if (search && !e.execution_number?.includes(search) && !e.vehicle_name?.includes(search) && !e.workshop?.includes(search)) return false;
    if (filterType !== "all" && e.maintenance_type !== filterType) return false;
    return true;
  }), [executions, search, filterType]);

  // Handlers
  const handleAddPlan = () => {
    if (!planForm.vehicle_name) return toast.error("المركبة مطلوبة");
    const items = planItems.filter(i => i.name);
    createPlan.mutate({
      plan_number: nextPlanNum, vehicle_name: planForm.vehicle_name, plate_number: planForm.plate_number || null,
      maintenance_type: planForm.maintenance_type, schedule_type: planForm.schedule_type,
      interval_km: planForm.interval_km, interval_months: planForm.interval_months,
      last_service_date: planForm.last_service_date || null, last_service_km: planForm.last_service_km || null,
      next_service_date: planForm.next_service_date || null, next_service_km: planForm.next_service_km || null,
      standard_items: items as any, estimated_cost: planForm.estimated_cost, priority: planForm.priority,
      notes: planForm.notes || null,
    } as any);
    setShowPlanForm(false); setPlanForm(emptyPlanForm); setPlanItems([{ name: "", qty: 1 }]);
  };

  const handleAddExec = () => {
    if (!execForm.vehicle_name) return toast.error("المركبة مطلوبة");
    const validParts = execParts.filter(p => p.name);
    const sub = validParts.reduce((s, p) => s + p.qty * p.unit_price, 0);
    const vat = sub * 0.15;
    const validItems = execItems.filter(i => i.trim());
    createExec.mutate({
      execution_number: nextExecNum, plan_id: execForm.plan_id || null,
      vehicle_name: execForm.vehicle_name, plate_number: execForm.plate_number || null,
      maintenance_type: execForm.maintenance_type, service_date: execForm.service_date,
      odometer_reading: execForm.odometer_reading || null, workshop: execForm.workshop || null,
      technician: execForm.technician || null, items_performed: validItems as any,
      parts_used: validParts as any, subtotal: sub, vat_amount: vat, grand_total: sub + vat,
      invoice_number: execForm.invoice_number || null, next_service_date: execForm.next_service_date || null,
      next_service_km: execForm.next_service_km || null, quality_rating: execForm.quality_rating,
      notes: execForm.notes || null,
    } as any);
    // Update plan's last/next if linked
    if (execForm.plan_id) {
      updatePlan.mutate({
        id: execForm.plan_id,
        last_service_date: execForm.service_date,
        last_service_km: execForm.odometer_reading || undefined,
        next_service_date: execForm.next_service_date || undefined,
        next_service_km: execForm.next_service_km || undefined,
      } as any);
    }
    setShowExecForm(false); setExecForm(emptyExecForm); setExecParts([{ name: "", qty: 1, unit_price: 0 }]); setExecItems([""]);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === "plan") deletePlan.mutate(deleteTarget.id);
    else deleteExec.mutate(deleteTarget.id);
    setDeleteTarget(null);
  };

  const exportCSV = (data: any[], filename: string) => {
    if (!data.length) return toast.error("لا توجد بيانات");
    const keys = Object.keys(data[0]).filter(k => !["id", "attachments", "parts_used", "items_performed", "standard_items"].includes(k));
    const csv = [keys.join(","), ...data.map(r => keys.map(k => `"${r[k] || ""}"`).join(","))].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${filename}.csv`; a.click();
    toast.success("تم التصدير");
  };

  const printExec = (e: Execution) => {
    const partsRows = (e.parts_used as any[] || []).map((p: any) => `<tr><td>${p.name}</td><td>${p.qty}</td><td>${p.unit_price?.toLocaleString()}</td><td>${(p.qty * p.unit_price).toLocaleString()}</td></tr>`).join("");
    const itemsList = (e.items_performed as string[] || []).map((i: string) => `<li>${i}</li>`).join("");
    const html = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>تنفيذ صيانة ${e.execution_number}</title>
    <style>body{font-family:Cairo,sans-serif;padding:30px;direction:rtl;max-width:800px;margin:auto}
    h1{color:#166534;border-bottom:3px solid #166534;padding-bottom:8px;font-size:18px}
    table{width:100%;border-collapse:collapse;margin:12px 0}th,td{border:1px solid #ddd;padding:6px 8px;text-align:right;font-size:11px}
    th{background:#f0fdf4}.grid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin:12px 0}
    .item{padding:6px 10px;background:#f9fafb;border-radius:4px;font-size:11px}.lbl{color:#666;font-size:10px}
    .totals .row{display:flex;justify-content:space-between;padding:3px 0;font-size:12px}.grand{font-weight:bold;color:#166534;border-top:2px solid #166534;padding-top:6px;font-size:14px}
    ul{margin:8px 0;padding-right:20px}li{font-size:11px;margin:2px 0}
    @media print{body{padding:15px}}</style></head><body>
    <h1>🔧 تقرير تنفيذ صيانة دورية - ${e.execution_number}</h1>
    <p style="font-size:10px;color:#666">F-VM-04 | ${new Date().toLocaleDateString("ar-SA")}</p>
    <div class="grid">
      <div class="item"><span class="lbl">المركبة</span><br><strong>${e.vehicle_name}</strong></div>
      <div class="item"><span class="lbl">اللوحة</span><br><strong>${e.plate_number || "-"}</strong></div>
      <div class="item"><span class="lbl">نوع الصيانة</span><br><strong>${e.maintenance_type}</strong></div>
      <div class="item"><span class="lbl">تاريخ التنفيذ</span><br><strong>${e.service_date}</strong></div>
      <div class="item"><span class="lbl">العداد (كم)</span><br><strong>${e.odometer_reading?.toLocaleString() || "-"}</strong></div>
      <div class="item"><span class="lbl">الورشة</span><br><strong>${e.workshop || "-"}</strong></div>
      <div class="item"><span class="lbl">الفني</span><br><strong>${e.technician || "-"}</strong></div>
      <div class="item"><span class="lbl">رقم الفاتورة</span><br><strong>${e.invoice_number || "-"}</strong></div>
      <div class="item"><span class="lbl">التقييم</span><br><strong>${e.quality_rating || "-"}/5</strong></div>
    </div>
    ${itemsList ? `<h3 style="font-size:13px;color:#166534">الأعمال المنفذة</h3><ul>${itemsList}</ul>` : ""}
    ${partsRows ? `<h3 style="font-size:13px;color:#166534">القطع والمواد</h3><table><tr><th>القطعة</th><th>الكمية</th><th>سعر الوحدة</th><th>الإجمالي</th></tr>${partsRows}</table>` : ""}
    <div class="totals">
      <div class="row"><span>المجموع:</span><strong>${e.subtotal?.toLocaleString()} ر.س</strong></div>
      <div class="row"><span>الضريبة (15%):</span><strong>${e.vat_amount?.toLocaleString()} ر.س</strong></div>
      <div class="row grand"><span>الإجمالي:</span><strong>${e.grand_total?.toLocaleString()} ر.س</strong></div>
    </div>
    ${e.notes ? `<p style="margin-top:12px;padding:8px;background:#f9fafb;border-radius:4px;font-size:11px"><strong>ملاحظات:</strong> ${e.notes}</p>` : ""}
    <div style="margin-top:40px;display:grid;grid-template-columns:1fr 1fr 1fr;text-align:center;font-size:10px;color:#666">
      <div><div style="border-top:1px solid #ccc;padding-top:4px;margin-top:30px">الفني المنفذ</div></div>
      <div><div style="border-top:1px solid #ccc;padding-top:4px;margin-top:30px">مدير الأسطول</div></div>
      <div><div style="border-top:1px solid #ccc;padding-top:4px;margin-top:30px">الاعتماد</div></div>
    </div></body></html>`;
    const win = window.open("", "_blank"); if (win) { win.document.write(html); win.document.close(); win.print(); }
  };

  const execPartsTotal = execParts.reduce((s, p) => s + p.qty * p.unit_price, 0);

  const aiContext = `الصيانة الدورية للمركبات:\nخطط نشطة: ${kpis.activePlans} | متأخرة: ${kpis.overdue} | قريبة: ${kpis.upcoming}\nعمليات تنفيذ: ${kpis.totalExec} | إجمالي التكاليف: ${kpis.totalCost.toLocaleString()} ر.س\nنسبة الالتزام: ${kpis.compliance}% | متوسط التقييم: ${kpis.avgRating}/5\nتنبيهات: ${alerts.length}`;

  const getDaysUntil = (date: string | null) => {
    if (!date) return null;
    return Math.ceil((new Date(date).getTime() - Date.now()) / 86400000);
  };

  return (
    <Layout title="الصيانة الدورية">
      <div className="space-y-4 p-4 md:p-6" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
              <Settings className="h-5 w-5 text-primary" /> الصيانة الدورية للمركبات
            </h1>
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              <Badge variant="outline" className="text-[10px]">F-VM</Badge>
              جدولة وتنفيذ ومتابعة الصيانة الدورية
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={refreshAll} className="gap-1"><RefreshCw className="h-3.5 w-3.5" /> تحديث</Button>
            <Button variant="outline" size="sm" onClick={() => exportCSV(mainTab === "plans" ? filteredPlans : filteredExec, mainTab === "plans" ? "pm-plans" : "pm-executions")} className="gap-1"><Download className="h-3.5 w-3.5" /> تصدير</Button>
            <Button size="sm" onClick={() => mainTab === "plans" ? setShowPlanForm(true) : setShowExecForm(true)} className="gap-1 bg-primary hover:bg-primary/90">
              <Plus className="h-3.5 w-3.5" /> {mainTab === "plans" ? "خطة جديدة" : "تسجيل تنفيذ"}
            </Button>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          <StatCard title="خطط نشطة" value={kpis.activePlans} icon={ClipboardList} variant="blue" />
          <StatCard title="صيانة متأخرة" value={kpis.overdue} icon={AlertTriangle} variant="rose" />
          <StatCard title="صيانة قريبة" value={kpis.upcoming} icon={Clock} variant="amber" />
          <StatCard title="عمليات التنفيذ" value={kpis.totalExec} icon={CheckCircle} variant="emerald" />
          <StatCard title="إجمالي التكاليف" value={kpis.totalCost.toLocaleString()} icon={DollarSign} variant="primary" unit="ر.س" />
          <StatCard title="متوسط التكلفة" value={kpis.avgCost.toFixed(0)} icon={TrendingUp} variant="violet" unit="ر.س" />
          <StatCard title="نسبة الالتزام" value={`${kpis.compliance}%`} icon={Gauge} variant={kpis.compliance >= 80 ? "emerald" : "rose"} />
          <StatCard title="متوسط التقييم" value={kpis.avgRating} icon={Car} variant="cyan" unit="/5" />
        </div>

        {/* Alerts */}
        {alerts.length > 0 && (
          <Card className="border-destructive/30 bg-destructive/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-destructive" /> التنبيهات ({alerts.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {alerts.slice(0, 6).map((a, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                  <span className={a.severity === "destructive" ? "text-destructive" : "text-amber-500"}>⚠</span>
                  <Badge variant={a.severity === "destructive" ? "destructive" : "secondary"} className="text-[10px]">{a.type}</Badge>
                  <span className="text-muted-foreground">{a.message}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Charts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Wrench className="h-4 w-4 text-primary" /> توزيع أنواع الصيانة</CardTitle></CardHeader>
            <CardContent>
              {typeChart.length > 0 ? (
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart><Pie data={typeChart} cx="50%" cy="50%" innerRadius={35} outerRadius={65} paddingAngle={3} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                    {typeChart.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie><Tooltip /></PieChart>
                </ResponsiveContainer>
              ) : <p className="text-center text-muted-foreground py-10 text-sm">لا توجد بيانات</p>}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><DollarSign className="h-4 w-4 text-secondary" /> التكاليف حسب المركبة</CardTitle></CardHeader>
            <CardContent>
              {costByVehicle.length > 0 ? (
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={costByVehicle}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" fontSize={10} /><YAxis fontSize={10} />
                    <Tooltip formatter={(v: number) => `${v.toLocaleString()} ر.س`} /><Bar dataKey="cost" fill="hsl(var(--secondary))" radius={[4, 4, 0, 0]} /></BarChart>
                </ResponsiveContainer>
              ) : <p className="text-center text-muted-foreground py-10 text-sm">لا توجد بيانات</p>}
            </CardContent>
          </Card>
        </div>

        {/* Main Tabs */}
        <Tabs value={mainTab} onValueChange={setMainTab} className="space-y-3" dir="rtl">
          <TabsList className="!grid w-full grid-cols-2 max-w-sm" dir="rtl">
            <TabsTrigger value="plans" className="text-xs gap-1"><Calendar className="h-3.5 w-3.5" /> خطط الصيانة ({plans.length})</TabsTrigger>
            <TabsTrigger value="executions" className="text-xs gap-1"><Wrench className="h-3.5 w-3.5" /> سجل التنفيذ ({executions.length})</TabsTrigger>
          </TabsList>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="بحث..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9 h-9 text-sm" />
            </div>
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-[140px] h-9 text-xs"><Filter className="h-3 w-3 ml-1" /><SelectValue placeholder="النوع" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل الأنواع</SelectItem>
                <SelectItem value="تغيير زيت">تغيير زيت</SelectItem>
                <SelectItem value="صيانة شاملة">صيانة شاملة</SelectItem>
                <SelectItem value="فحص فرامل">فحص فرامل</SelectItem>
                <SelectItem value="إطارات">إطارات</SelectItem>
                <SelectItem value="تكييف">تكييف</SelectItem>
              </SelectContent>
            </Select>
            {mainTab === "plans" && (
              <Select value={filterPriority} onValueChange={setFilterPriority}>
                <SelectTrigger className="w-[120px] h-9 text-xs"><SelectValue placeholder="الأولوية" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">الكل</SelectItem>
                  <SelectItem value="عاجل">عاجل</SelectItem>
                  <SelectItem value="عادي">عادي</SelectItem>
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Plans Tab */}
          <TabsContent value="plans">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">رقم الخطة</TableHead>
                      <TableHead className="text-right">المركبة</TableHead>
                      <TableHead className="text-right">نوع الصيانة</TableHead>
                      <TableHead className="text-right">الجدولة</TableHead>
                      <TableHead className="text-right">آخر صيانة</TableHead>
                      <TableHead className="text-right">الصيانة القادمة</TableHead>
                      <TableHead className="text-right">الأولوية</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                      <TableHead className="text-right">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loadPlans ? (
                      <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">جاري التحميل...</TableCell></TableRow>
                    ) : filteredPlans.length === 0 ? (
                      <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">لا توجد خطط</TableCell></TableRow>
                    ) : filteredPlans.map(p => {
                      const days = getDaysUntil(p.next_service_date);
                      return (
                        <TableRow key={p.id} className={days !== null && days < 0 ? "bg-destructive/5" : days !== null && days <= 7 ? "bg-amber-50" : ""}>
                          <TableCell className="font-mono text-xs font-medium">{p.plan_number}</TableCell>
                          <TableCell className="text-xs">{p.vehicle_name}</TableCell>
                          <TableCell className="text-xs">{p.maintenance_type}</TableCell>
                          <TableCell className="text-xs">
                            {p.schedule_type === "كيلومترات" ? `كل ${p.interval_km?.toLocaleString()} كم` : p.schedule_type === "زمني" ? `كل ${p.interval_months} شهر` : `كل ${p.interval_hours} ساعة`}
                          </TableCell>
                          <TableCell className="text-xs">{p.last_service_date || "-"}</TableCell>
                          <TableCell className="text-xs">
                            <span className={days !== null && days < 0 ? "text-destructive font-bold" : days !== null && days <= 7 ? "text-amber-600 font-bold" : ""}>
                              {p.next_service_date || "-"}
                              {days !== null && days < 0 ? " (متأخرة)" : days !== null && days <= 7 ? ` (${days} يوم)` : ""}
                            </span>
                          </TableCell>
                          <TableCell><Badge variant={p.priority === "عاجل" ? "destructive" : "outline"} className="text-[10px]">{p.priority}</Badge></TableCell>
                          <TableCell><Badge variant={p.status === "نشط" ? "default" : "secondary"} className="text-[10px]">{p.status}</Badge></TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setDetailPlan(p)}><Eye className="h-3.5 w-3.5" /></Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-primary" onClick={() => {
                                setExecForm({ ...emptyExecForm, vehicle_name: p.vehicle_name, plate_number: p.plate_number || "", maintenance_type: p.maintenance_type, plan_id: p.id });
                                setShowExecForm(true);
                              }}><Play className="h-3.5 w-3.5" /></Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => setDeleteTarget({ type: "plan", id: p.id, label: p.plan_number })}><Trash2 className="h-3.5 w-3.5" /></Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Executions Tab */}
          <TabsContent value="executions">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">رقم العملية</TableHead>
                      <TableHead className="text-right">المركبة</TableHead>
                      <TableHead className="text-right">نوع الصيانة</TableHead>
                      <TableHead className="text-right">التاريخ</TableHead>
                      <TableHead className="text-right">العداد</TableHead>
                      <TableHead className="text-right">الورشة</TableHead>
                      <TableHead className="text-right">الإجمالي</TableHead>
                      <TableHead className="text-right">التقييم</TableHead>
                      <TableHead className="text-right">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loadExec ? (
                      <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">جاري التحميل...</TableCell></TableRow>
                    ) : filteredExec.length === 0 ? (
                      <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">لا توجد عمليات</TableCell></TableRow>
                    ) : filteredExec.map(e => (
                      <TableRow key={e.id} className="hover:bg-muted/50">
                        <TableCell className="font-mono text-xs font-medium">{e.execution_number}</TableCell>
                        <TableCell className="text-xs">{e.vehicle_name}</TableCell>
                        <TableCell className="text-xs">{e.maintenance_type}</TableCell>
                        <TableCell className="text-xs">{e.service_date}</TableCell>
                        <TableCell className="text-xs">{e.odometer_reading?.toLocaleString() || "-"} كم</TableCell>
                        <TableCell className="text-xs">{e.workshop || "-"}</TableCell>
                        <TableCell className="font-bold text-xs">{e.grand_total?.toLocaleString()} ر.س</TableCell>
                        <TableCell className="text-xs">{"⭐".repeat(e.quality_rating || 0)}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setDetailExec(e)}><Eye className="h-3.5 w-3.5" /></Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => printExec(e)}><Printer className="h-3.5 w-3.5" /></Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => setDeleteTarget({ type: "exec", id: e.id, label: e.execution_number })}><Trash2 className="h-3.5 w-3.5" /></Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* === PLAN FORM DIALOG === */}
        <Dialog open={showPlanForm} onOpenChange={setShowPlanForm}>
          <DialogContent className="max-w-3xl max-h-[90vh]">
            <DialogHeader>
              <DialogTitle className="text-center bg-gradient-to-l from-primary to-primary-dark text-primary-foreground py-3 -mx-6 -mt-6 rounded-t-lg flex items-center justify-center gap-2">
                <Calendar className="h-5 w-5" /> إنشاء خطة صيانة دورية
                <Badge variant="secondary" className="text-[10px]">{nextPlanNum}</Badge>
              </DialogTitle>
            </DialogHeader>
            <ScrollArea className="max-h-[65vh]" dir="ltr">
              <div className="space-y-4 p-1" dir="rtl">
                <p className="text-sm font-semibold text-primary border-b border-primary/20 pb-1">1. بيانات المركبة</p>
                <div className="grid grid-cols-3 gap-3">
                  <div><Label>المركبة *</Label><Input value={planForm.vehicle_name} onChange={e => setPlanForm(p => ({ ...p, vehicle_name: e.target.value }))} /></div>
                  <div><Label>رقم اللوحة</Label><Input value={planForm.plate_number} onChange={e => setPlanForm(p => ({ ...p, plate_number: e.target.value }))} /></div>
                  <div><Label>نوع الصيانة</Label>
                    <Select value={planForm.maintenance_type} onValueChange={v => setPlanForm(p => ({ ...p, maintenance_type: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {["تغيير زيت", "صيانة شاملة", "فحص فرامل", "إطارات", "تكييف", "فحص بطارية", "نظام تبريد", "أخرى"].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <p className="text-sm font-semibold text-primary border-b border-primary/20 pb-1">2. الجدولة</p>
                <div className="grid grid-cols-3 gap-3">
                  <div><Label>طريقة الجدولة</Label>
                    <Select value={planForm.schedule_type} onValueChange={v => setPlanForm(p => ({ ...p, schedule_type: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="كيلومترات">حسب الكيلومترات</SelectItem>
                        <SelectItem value="زمني">حسب الزمن</SelectItem>
                        <SelectItem value="ساعات">حسب ساعات التشغيل</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {planForm.schedule_type === "كيلومترات" && <div><Label>كل (كم)</Label><Input type="number" value={planForm.interval_km} onChange={e => setPlanForm(p => ({ ...p, interval_km: +e.target.value }))} /></div>}
                  {planForm.schedule_type === "زمني" && <div><Label>كل (شهر)</Label><Input type="number" value={planForm.interval_months} onChange={e => setPlanForm(p => ({ ...p, interval_months: +e.target.value }))} /></div>}
                  <div><Label>الأولوية</Label>
                    <Select value={planForm.priority} onValueChange={v => setPlanForm(p => ({ ...p, priority: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="عادي">عادي</SelectItem><SelectItem value="عاجل">عاجل</SelectItem></SelectContent>
                    </Select>
                  </div>
                  <div><Label>آخر صيانة</Label><Input type="date" value={planForm.last_service_date} onChange={e => setPlanForm(p => ({ ...p, last_service_date: e.target.value }))} /></div>
                  <div><Label>عداد آخر صيانة</Label><Input type="number" value={planForm.last_service_km} onChange={e => setPlanForm(p => ({ ...p, last_service_km: +e.target.value }))} /></div>
                  <div><Label>الصيانة القادمة</Label><Input type="date" value={planForm.next_service_date} onChange={e => setPlanForm(p => ({ ...p, next_service_date: e.target.value }))} /></div>
                  <div><Label>عداد الصيانة القادمة</Label><Input type="number" value={planForm.next_service_km} onChange={e => setPlanForm(p => ({ ...p, next_service_km: +e.target.value }))} /></div>
                  <div><Label>التكلفة التقديرية</Label><Input type="number" value={planForm.estimated_cost} onChange={e => setPlanForm(p => ({ ...p, estimated_cost: +e.target.value }))} /></div>
                </div>

                <p className="text-sm font-semibold text-primary border-b border-primary/20 pb-1">3. المتطلبات القياسية</p>
                {planItems.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-[1fr_80px_32px] gap-2 items-end">
                    <div><Label className="text-[11px]">البند</Label><Input value={item.name} onChange={e => { const n = [...planItems]; n[idx].name = e.target.value; setPlanItems(n); }} className="h-9 text-sm" /></div>
                    <div><Label className="text-[11px]">الكمية</Label><Input type="number" min={1} value={item.qty} onChange={e => { const n = [...planItems]; n[idx].qty = +e.target.value; setPlanItems(n); }} className="h-9 text-sm" /></div>
                    {planItems.length > 1 && <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive" onClick={() => setPlanItems(p => p.filter((_, i) => i !== idx))}><X className="h-3.5 w-3.5" /></Button>}
                  </div>
                ))}
                <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={() => setPlanItems(p => [...p, { name: "", qty: 1 }])}><Plus className="h-3 w-3" /> إضافة بند</Button>

                <div><Label>ملاحظات</Label><Textarea value={planForm.notes} onChange={e => setPlanForm(p => ({ ...p, notes: e.target.value }))} rows={2} /></div>
              </div>
            </ScrollArea>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowPlanForm(false)}>إلغاء</Button>
              <Button onClick={handleAddPlan} disabled={createPlan.isPending || !planForm.vehicle_name}>{createPlan.isPending ? "جاري الحفظ..." : "حفظ الخطة"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* === EXECUTION FORM DIALOG === */}
        <Dialog open={showExecForm} onOpenChange={setShowExecForm}>
          <DialogContent className="max-w-3xl max-h-[90vh]">
            <DialogHeader>
              <DialogTitle className="text-center bg-gradient-to-l from-primary to-primary-dark text-primary-foreground py-3 -mx-6 -mt-6 rounded-t-lg flex items-center justify-center gap-2">
                <Wrench className="h-5 w-5" /> تسجيل تنفيذ صيانة دورية
                <Badge variant="secondary" className="text-[10px]">{nextExecNum}</Badge>
              </DialogTitle>
            </DialogHeader>
            <ScrollArea className="max-h-[65vh]" dir="ltr">
              <div className="space-y-4 p-1" dir="rtl">
                <p className="text-sm font-semibold text-primary border-b border-primary/20 pb-1">1. بيانات التنفيذ</p>
                <div className="grid grid-cols-3 gap-3">
                  <div><Label>المركبة *</Label><Input value={execForm.vehicle_name} onChange={e => setExecForm(p => ({ ...p, vehicle_name: e.target.value }))} /></div>
                  <div><Label>رقم اللوحة</Label><Input value={execForm.plate_number} onChange={e => setExecForm(p => ({ ...p, plate_number: e.target.value }))} /></div>
                  <div><Label>نوع الصيانة</Label>
                    <Select value={execForm.maintenance_type} onValueChange={v => setExecForm(p => ({ ...p, maintenance_type: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{["تغيير زيت", "صيانة شاملة", "فحص فرامل", "إطارات", "تكييف", "أخرى"].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div><Label>تاريخ التنفيذ</Label><Input type="date" value={execForm.service_date} onChange={e => setExecForm(p => ({ ...p, service_date: e.target.value }))} /></div>
                  <div><Label>قراءة العداد (كم)</Label><Input type="number" value={execForm.odometer_reading} onChange={e => setExecForm(p => ({ ...p, odometer_reading: +e.target.value }))} /></div>
                  <div><Label>الورشة</Label><Input value={execForm.workshop} onChange={e => setExecForm(p => ({ ...p, workshop: e.target.value }))} /></div>
                  <div><Label>الفني المنفذ</Label><Input value={execForm.technician} onChange={e => setExecForm(p => ({ ...p, technician: e.target.value }))} /></div>
                  <div><Label>رقم الفاتورة</Label><Input value={execForm.invoice_number} onChange={e => setExecForm(p => ({ ...p, invoice_number: e.target.value }))} /></div>
                  <div><Label>تقييم الجودة (1-5)</Label><Input type="number" min={1} max={5} value={execForm.quality_rating} onChange={e => setExecForm(p => ({ ...p, quality_rating: Math.min(5, Math.max(1, +e.target.value)) }))} /></div>
                </div>

                <p className="text-sm font-semibold text-primary border-b border-primary/20 pb-1">2. الأعمال المنفذة</p>
                {execItems.map((item, idx) => (
                  <div key={idx} className="flex gap-2 items-end">
                    <Input value={item} onChange={e => { const n = [...execItems]; n[idx] = e.target.value; setExecItems(n); }} className="h-9 text-sm" placeholder="وصف العمل المنفذ" />
                    {execItems.length > 1 && <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive shrink-0" onClick={() => setExecItems(p => p.filter((_, i) => i !== idx))}><X className="h-3.5 w-3.5" /></Button>}
                  </div>
                ))}
                <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={() => setExecItems(p => [...p, ""])}><Plus className="h-3 w-3" /> إضافة عمل</Button>

                <p className="text-sm font-semibold text-primary border-b border-primary/20 pb-1">3. القطع والمواد</p>
                {execParts.map((part, idx) => (
                  <div key={idx} className="grid grid-cols-[1fr_80px_100px_100px_32px] gap-2 items-end">
                    <div><Label className="text-[11px]">القطعة</Label><Input value={part.name} onChange={e => { const n = [...execParts]; n[idx].name = e.target.value; setExecParts(n); }} className="h-9 text-sm" /></div>
                    <div><Label className="text-[11px]">الكمية</Label><Input type="number" min={1} value={part.qty} onChange={e => { const n = [...execParts]; n[idx].qty = Math.max(1, +e.target.value); setExecParts(n); }} className="h-9 text-sm" /></div>
                    <div><Label className="text-[11px]">سعر الوحدة</Label><Input type="number" min={0} value={part.unit_price} onChange={e => { const n = [...execParts]; n[idx].unit_price = Math.max(0, +e.target.value); setExecParts(n); }} className="h-9 text-sm" /></div>
                    <div className="text-sm font-bold pt-5 text-primary">{(part.qty * part.unit_price).toLocaleString()} ر.س</div>
                    {execParts.length > 1 && <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive" onClick={() => setExecParts(p => p.filter((_, i) => i !== idx))}><X className="h-3.5 w-3.5" /></Button>}
                  </div>
                ))}
                <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={() => setExecParts(p => [...p, { name: "", qty: 1, unit_price: 0 }])}><Plus className="h-3 w-3" /> إضافة قطعة</Button>

                <div className="border-t pt-3 space-y-1.5">
                  <div className="flex justify-between text-sm"><span className="text-muted-foreground">المجموع:</span><strong>{execPartsTotal.toLocaleString()} ر.س</strong></div>
                  <div className="flex justify-between text-sm"><span className="text-muted-foreground">الضريبة (15%):</span><strong>{(execPartsTotal * 0.15).toLocaleString()} ر.س</strong></div>
                  <div className="flex justify-between text-lg font-bold text-primary border-t pt-2"><span>الإجمالي:</span><span>{(execPartsTotal * 1.15).toLocaleString()} ر.س</span></div>
                </div>

                <p className="text-sm font-semibold text-primary border-b border-primary/20 pb-1">4. الصيانة القادمة</p>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>تاريخ الصيانة القادمة</Label><Input type="date" value={execForm.next_service_date} onChange={e => setExecForm(p => ({ ...p, next_service_date: e.target.value }))} /></div>
                  <div><Label>عداد الصيانة القادمة</Label><Input type="number" value={execForm.next_service_km} onChange={e => setExecForm(p => ({ ...p, next_service_km: +e.target.value }))} /></div>
                </div>

                <div><Label>ملاحظات</Label><Textarea value={execForm.notes} onChange={e => setExecForm(p => ({ ...p, notes: e.target.value }))} rows={2} /></div>
              </div>
            </ScrollArea>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowExecForm(false)}>إلغاء</Button>
              <Button onClick={handleAddExec} disabled={createExec.isPending || !execForm.vehicle_name}>{createExec.isPending ? "جاري الحفظ..." : "حفظ التنفيذ"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Plan Detail Sheet */}
        <Sheet open={!!detailPlan} onOpenChange={() => setDetailPlan(null)}>
          <SheetContent side="left" className="w-[480px] sm:w-[540px] overflow-y-auto" dir="rtl">
            {detailPlan && (
              <>
                <SheetHeader className="pb-4"><SheetTitle className="flex items-center gap-2 text-primary"><Calendar className="h-5 w-5" /> {detailPlan.plan_number}</SheetTitle></SheetHeader>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    {[
                      ["المركبة", detailPlan.vehicle_name], ["اللوحة", detailPlan.plate_number || "-"],
                      ["نوع الصيانة", detailPlan.maintenance_type], ["الجدولة", detailPlan.schedule_type === "كيلومترات" ? `كل ${detailPlan.interval_km?.toLocaleString()} كم` : `كل ${detailPlan.interval_months} شهر`],
                      ["آخر صيانة", detailPlan.last_service_date || "-"], ["عداد آخر صيانة", detailPlan.last_service_km?.toLocaleString() || "-"],
                      ["الصيانة القادمة", detailPlan.next_service_date || "-"], ["عداد الصيانة القادمة", detailPlan.next_service_km?.toLocaleString() || "-"],
                      ["التكلفة التقديرية", `${detailPlan.estimated_cost?.toLocaleString()} ر.س`], ["الأولوية", detailPlan.priority],
                    ].map(([lbl, val], i) => (
                      <div key={i} className="bg-muted/50 rounded-lg p-3"><p className="text-[11px] text-muted-foreground">{lbl}</p><p className="font-bold">{val}</p></div>
                    ))}
                  </div>
                  {(detailPlan.standard_items as any[])?.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold text-primary mb-2">المتطلبات القياسية</h4>
                      <div className="space-y-1">
                        {(detailPlan.standard_items as any[]).map((item: any, i: number) => (
                          <div key={i} className="flex items-center gap-2 text-sm bg-muted/30 rounded px-3 py-1.5">
                            <CheckCircle className="h-3.5 w-3.5 text-primary" />
                            <span>{item.name}</span>
                            <Badge variant="outline" className="text-[10px] mr-auto">×{item.qty}</Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {detailPlan.notes && <div className="bg-muted/30 rounded-lg p-3 text-sm"><p className="text-[11px] text-muted-foreground mb-1">ملاحظات</p><p>{detailPlan.notes}</p></div>}
                  <Button className="w-full gap-1" onClick={() => {
                    setExecForm({ ...emptyExecForm, vehicle_name: detailPlan.vehicle_name, plate_number: detailPlan.plate_number || "", maintenance_type: detailPlan.maintenance_type, plan_id: detailPlan.id });
                    setDetailPlan(null); setShowExecForm(true);
                  }}><Play className="h-4 w-4" /> تنفيذ هذه الصيانة</Button>
                </div>
              </>
            )}
          </SheetContent>
        </Sheet>

        {/* Execution Detail Sheet */}
        <Sheet open={!!detailExec} onOpenChange={() => setDetailExec(null)}>
          <SheetContent side="left" className="w-[480px] sm:w-[540px] overflow-y-auto" dir="rtl">
            {detailExec && (
              <>
                <SheetHeader className="pb-4"><SheetTitle className="flex items-center gap-2 text-primary"><Wrench className="h-5 w-5" /> {detailExec.execution_number}</SheetTitle></SheetHeader>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    {[
                      ["المركبة", detailExec.vehicle_name], ["اللوحة", detailExec.plate_number || "-"],
                      ["نوع الصيانة", detailExec.maintenance_type], ["تاريخ التنفيذ", detailExec.service_date],
                      ["العداد", `${detailExec.odometer_reading?.toLocaleString() || "-"} كم`], ["الورشة", detailExec.workshop || "-"],
                      ["الفني", detailExec.technician || "-"], ["رقم الفاتورة", detailExec.invoice_number || "-"],
                      ["التقييم", `${"⭐".repeat(detailExec.quality_rating || 0)} (${detailExec.quality_rating}/5)`],
                    ].map(([lbl, val], i) => (
                      <div key={i} className="bg-muted/50 rounded-lg p-3"><p className="text-[11px] text-muted-foreground">{lbl}</p><p className="font-bold">{val}</p></div>
                    ))}
                  </div>
                  {(detailExec.items_performed as string[])?.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold text-primary mb-2">الأعمال المنفذة</h4>
                      {(detailExec.items_performed as string[]).map((item, i) => (
                        <div key={i} className="flex items-center gap-2 text-sm bg-muted/30 rounded px-3 py-1.5 mb-1"><CheckCircle className="h-3.5 w-3.5 text-primary" /><span>{item}</span></div>
                      ))}
                    </div>
                  )}
                  {(detailExec.parts_used as any[])?.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold text-primary mb-2">القطع والمواد</h4>
                      <Table><TableHeader><TableRow><TableHead className="text-right text-xs">القطعة</TableHead><TableHead className="text-right text-xs">الكمية</TableHead><TableHead className="text-right text-xs">السعر</TableHead><TableHead className="text-right text-xs">الإجمالي</TableHead></TableRow></TableHeader>
                      <TableBody>{(detailExec.parts_used as any[]).map((p: any, i: number) => (
                        <TableRow key={i}><TableCell className="text-xs">{p.name}</TableCell><TableCell className="text-xs">{p.qty}</TableCell><TableCell className="text-xs">{p.unit_price?.toLocaleString()}</TableCell><TableCell className="text-xs font-bold">{(p.qty * p.unit_price).toLocaleString()}</TableCell></TableRow>
                      ))}</TableBody></Table>
                    </div>
                  )}
                  <div className="border rounded-lg p-3 space-y-1.5 text-sm">
                    <div className="flex justify-between"><span className="text-muted-foreground">المجموع:</span><strong>{detailExec.subtotal?.toLocaleString()} ر.س</strong></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">الضريبة:</span><strong>{detailExec.vat_amount?.toLocaleString()} ر.س</strong></div>
                    <div className="flex justify-between text-lg font-bold text-primary border-t pt-2"><span>الإجمالي:</span><span>{detailExec.grand_total?.toLocaleString()} ر.س</span></div>
                  </div>
                  {detailExec.notes && <div className="bg-muted/30 rounded-lg p-3 text-sm"><p className="text-[11px] text-muted-foreground mb-1">ملاحظات</p><p>{detailExec.notes}</p></div>}
                  <Button variant="outline" className="w-full gap-1" onClick={() => printExec(detailExec)}><Printer className="h-4 w-4" /> طباعة التقرير</Button>
                </div>
              </>
            )}
          </SheetContent>
        </Sheet>

        {/* Delete Confirm */}
        <ConfirmDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)} title="تأكيد الحذف"
          description={`هل تريد حذف ${deleteTarget?.label}؟ لا يمكن التراجع.`} onConfirm={handleDelete} />

        <FleetAIPanel context={aiContext} activeTab="definitions" />
      </div>
    </Layout>
  );
}
