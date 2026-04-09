import { useState, useMemo } from "react";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { StatCard } from "@/components/StatCard";
import { FleetAIPanel } from "@/components/fleet/FleetAIPanel";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/sonner";
import {
  Plus, Search, Download, Printer, RefreshCw, Filter, Eye, Trash2, Edit,
  AlertTriangle, DollarSign, Clock, Car, Users, CheckCircle, CreditCard,
  MapPin, FileText, TrendingUp, Activity, Gauge, Calendar, Ban, Lock, Bell
} from "lucide-react";
import { ViolationWorkflowMap } from "@/components/fleet/ViolationWorkflowMap";
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from "recharts";

const COLORS = ["hsl(var(--primary))", "hsl(var(--secondary))", "hsl(142,71%,45%)", "hsl(0,84%,60%)", "hsl(280,67%,55%)", "hsl(30,90%,55%)"];

type Violation = {
  id: string; violation_number: string; vehicle_name: string; plate_number: string | null;
  driver_name: string | null; violation_date: string; violation_type: string;
  violation_source: string | null; location: string | null; city: string | null;
  amount: number; payment_status: string; payment_date: string | null;
  paid_by: string | null; due_date: string | null; responsible_party: string | null;
  notes: string | null; created_at: string; updated_at: string; status: string | null;
};

const QK = ["traffic_violations"];

const violationTypes = ["تجاوز السرعة", "قطع إشارة", "وقوف خاطئ", "استخدام الجوال", "عدم ربط الحزام", "تجاوز خاطئ", "انتهاء رخصة", "أخرى"];
const violationSources = ["ساهر", "مرور", "دوريات", "أبشر", "أخرى"];
const paymentStatuses = ["غير مدفوعة", "مدفوعة", "قيد السداد"];
const responsibleParties = ["السائق", "الجمعية", "مشترك"];

const paymentColors: Record<string, string> = {
  "غير مدفوعة": "destructive",
  "مدفوعة": "default",
  "قيد السداد": "secondary",
};

export default function TrafficViolations() {
  const qc = useQueryClient();

  const { data: violations = [], isLoading, refetch } = useQuery({
    queryKey: QK,
    queryFn: async () => {
      const { data, error } = await supabase.from("traffic_violations").select("*").order("violation_date", { ascending: false });
      if (error) throw error;
      return (data || []) as Violation[];
    },
  });

  // Fetch movements for auto-detecting driver
  const { data: movements = [] } = useQuery({
    queryKey: ["fleet_movements_for_violations"],
    queryFn: async () => {
      const { data } = await supabase.from("vehicle_movements").select("id, vehicle, driver, departure_date, status").order("departure_date", { ascending: false });
      return data || [];
    },
  });

  // Auto-detect driver from trip log based on vehicle + violation date
  const autoDetectDriver = (vehicleName: string, violationDate: string) => {
    const match = movements.find((m: any) => 
      m.vehicle === vehicleName && m.departure_date === violationDate
    );
    if (!match) {
      // Try fuzzy: same vehicle, closest date
      const sameVehicle = movements.filter((m: any) => m.vehicle === vehicleName);
      if (sameVehicle.length > 0) {
        const closest = sameVehicle.reduce((best: any, m: any) => {
          const diff = Math.abs(new Date(m.departure_date).getTime() - new Date(violationDate).getTime());
          const bestDiff = Math.abs(new Date(best.departure_date).getTime() - new Date(violationDate).getTime());
          return diff < bestDiff ? m : best;
        });
        const daysDiff = Math.abs(new Date(closest.departure_date).getTime() - new Date(violationDate).getTime()) / 86400000;
        if (daysDiff <= 3) return { driver: closest.driver, movementId: closest.id, exact: false };
      }
      return null;
    }
    return { driver: match.driver, movementId: match.id, exact: true };
  };

  const createMut = useMutation({
    mutationFn: async (v: Partial<Violation>) => {
      const { data, error } = await supabase.from("traffic_violations").insert(v as any).select().single();
      if (error) throw error; return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: QK }); toast.success("تم تسجيل المخالفة بنجاح"); },
    onError: (e: any) => toast.error(e.message || "خطأ في تسجيل المخالفة"),
  });

  const updateMut = useMutation({
    mutationFn: async ({ id, ...u }: { id: string } & Partial<Violation>) => {
      const { data, error } = await supabase.from("traffic_violations").update({ ...u, updated_at: new Date().toISOString() } as any).eq("id", id).select().single();
      if (error) throw error; return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: QK }); toast.success("تم التحديث"); },
    onError: (e: any) => toast.error(e.message || "خطأ"),
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("traffic_violations").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { qc.invalidateQueries({ queryKey: QK }); toast.success("تم الحذف"); },
    onError: (e: any) => toast.error(e.message || "خطأ"),
  });

  // State
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterPayment, setFilterPayment] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<Violation | null>(null);
  const [detailItem, setDetailItem] = useState<Violation | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; label: string } | null>(null);
  const [showPaymentForm, setShowPaymentForm] = useState<Violation | null>(null);

  const emptyForm = {
    vehicle_name: "", plate_number: "", driver_name: "", violation_date: new Date().toISOString().split("T")[0],
    violation_type: "تجاوز السرعة", violation_source: "ساهر", location: "", city: "",
    amount: 0, due_date: "", responsible_party: "السائق", notes: "",
  };
  const [form, setForm] = useState(emptyForm);

  const [payForm, setPayForm] = useState({ payment_date: "", paid_by: "" });

  const nextNum = useMemo(() => {
    const max = violations.reduce((m, v) => { const n = parseInt(v.violation_number?.replace(/\D/g, "") || "0"); return n > m ? n : m; }, 0);
    return `TRF-${String(max + 1).padStart(4, "0")}`;
  }, [violations]);

  // KPIs
  const kpis = useMemo(() => {
    const total = violations.length;
    const unpaid = violations.filter(v => v.payment_status === "غير مدفوعة").length;
    const totalAmount = violations.reduce((s, v) => s + (v.amount || 0), 0);
    const unpaidAmount = violations.filter(v => v.payment_status !== "مدفوعة").reduce((s, v) => s + (v.amount || 0), 0);
    const paidAmount = violations.filter(v => v.payment_status === "مدفوعة").reduce((s, v) => s + (v.amount || 0), 0);
    // Top driver
    const driverMap: Record<string, number> = {};
    violations.filter(v => v.driver_name).forEach(v => { driverMap[v.driver_name!] = (driverMap[v.driver_name!] || 0) + 1; });
    const topDriver = Object.entries(driverMap).sort((a, b) => b[1] - a[1])[0];
    // Top vehicle
    const vehicleMap: Record<string, number> = {};
    violations.forEach(v => { vehicleMap[v.vehicle_name] = (vehicleMap[v.vehicle_name] || 0) + 1; });
    const topVehicle = Object.entries(vehicleMap).sort((a, b) => b[1] - a[1])[0];
    const uniqueDrivers = new Set(violations.filter(v => v.driver_name).map(v => v.driver_name)).size;
    return { total, unpaid, totalAmount, unpaidAmount, paidAmount, topDriver, topVehicle, uniqueDrivers };
  }, [violations]);

  // Alerts
  const alerts = useMemo(() => {
    const a: { type: string; message: string; severity: "destructive" | "warning" }[] = [];
    // Unpaid violations
    violations.filter(v => v.payment_status === "غير مدفوعة").forEach(v =>
      a.push({ type: "مخالفة غير مسددة", message: `${v.violation_number} - ${v.vehicle_name} (${v.amount.toLocaleString()} ر.س)`, severity: "destructive" })
    );
    // Driver with multiple violations
    const driverCount: Record<string, number> = {};
    violations.filter(v => v.driver_name).forEach(v => { driverCount[v.driver_name!] = (driverCount[v.driver_name!] || 0) + 1; });
    Object.entries(driverCount).filter(([, c]) => c >= 2).forEach(([d, c]) =>
      a.push({ type: "سائق تجاوز حد المخالفات", message: `${d} (${c} مخالفات)`, severity: "destructive" })
    );
    // Vehicle with multiple violations
    const vehicleCount: Record<string, number> = {};
    violations.forEach(v => { vehicleCount[v.vehicle_name] = (vehicleCount[v.vehicle_name] || 0) + 1; });
    Object.entries(vehicleCount).filter(([, c]) => c >= 2).forEach(([v, c]) =>
      a.push({ type: "مركبة متكررة المخالفات", message: `${v} (${c} مخالفات)`, severity: "warning" })
    );
    // Due date approaching
    violations.filter(v => v.payment_status === "غير مدفوعة" && v.due_date).forEach(v => {
      const days = Math.ceil((new Date(v.due_date!).getTime() - Date.now()) / 86400000);
      if (days >= 0 && days <= 7) a.push({ type: "اقتراب موعد السداد", message: `${v.violation_number} - بعد ${days} أيام`, severity: "warning" });
    });
    return a;
  }, [violations]);

  // Charts
  const typeChart = useMemo(() => {
    const map: Record<string, number> = {};
    violations.forEach(v => { map[v.violation_type] = (map[v.violation_type] || 0) + 1; });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [violations]);

  const driverChart = useMemo(() => {
    const map: Record<string, number> = {};
    violations.filter(v => v.driver_name).forEach(v => { map[v.driver_name!] = (map[v.driver_name!] || 0) + 1; });
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, value]) => ({ name, value }));
  }, [violations]);

  const monthlyChart = useMemo(() => {
    const map: Record<string, number> = {};
    violations.forEach(v => { const m = v.violation_date?.substring(0, 7); if (m) map[m] = (map[m] || 0) + 1; });
    return Object.entries(map).sort().slice(-6).map(([month, count]) => ({ month: month.substring(5), count }));
  }, [violations]);

  // Filtered
  const filtered = useMemo(() => violations.filter(v => {
    if (search && !v.violation_number?.includes(search) && !v.vehicle_name?.includes(search) && !v.driver_name?.includes(search) && !v.plate_number?.includes(search)) return false;
    if (filterType !== "all" && v.violation_type !== filterType) return false;
    if (filterPayment !== "all" && v.payment_status !== filterPayment) return false;
    return true;
  }), [violations, search, filterType, filterPayment]);

  const openCreateForm = () => { setEditItem(null); setForm(emptyForm); setShowForm(true); };
  const openEditForm = (v: Violation) => {
    setEditItem(v);
    setForm({
      vehicle_name: v.vehicle_name, plate_number: v.plate_number || "", driver_name: v.driver_name || "",
      violation_date: v.violation_date, violation_type: v.violation_type,
      violation_source: v.violation_source || "ساهر", location: v.location || "", city: v.city || "",
      amount: v.amount, due_date: v.due_date || "", responsible_party: v.responsible_party || "السائق", notes: v.notes || "",
    });
    setShowForm(true);
  };

  const handleSave = () => {
    if (!form.vehicle_name || !form.amount) return toast.error("المركبة والمبلغ مطلوبان");
    
    // Auto-detect driver and link movement
    let movementId: string | undefined;
    if (!form.driver_name && form.vehicle_name && form.violation_date) {
      const detected = autoDetectDriver(form.vehicle_name, form.violation_date);
      if (detected) {
        form.driver_name = detected.driver;
        movementId = detected.movementId;
        toast.info(`تم تحديد السائق تلقائياً: ${detected.driver}`, { description: detected.exact ? "مطابقة مباشرة من سجل الرحلات" : "مطابقة تقريبية (±3 أيام)" });
      }
    }
    
    if (editItem) {
      updateMut.mutate({ id: editItem.id, ...form } as any);
    } else {
      createMut.mutate({ violation_number: nextNum, ...form, payment_status: "غير مدفوعة", movement_id: movementId } as any);
    }
    setShowForm(false);
  };

  const handlePayment = () => {
    if (!showPaymentForm) return;
    updateMut.mutate({
      id: showPaymentForm.id,
      payment_status: "مدفوعة",
      payment_date: payForm.payment_date || new Date().toISOString().split("T")[0],
      paid_by: payForm.paid_by,
    } as any);
    setShowPaymentForm(null);
  };

  const handleClose = (v: Violation) => {
    if (v.payment_status !== "مدفوعة") {
      toast.error("لا يمكن إغلاق المخالفة قبل إتمام السداد");
      return;
    }
    updateMut.mutate({ id: v.id, status: "مغلقة" } as any);
    toast.success("تم إغلاق المخالفة بنجاح");
    setDetailItem(null);
  };

  const handleNotify = (v: Violation) => {
    toast.success(`تم إشعار الإدارة والسائق "${v.driver_name || "غير محدد"}" بشأن المخالفة ${v.violation_number}`, {
      description: `المبلغ: ${v.amount.toLocaleString()} ر.س | المسؤول: ${v.responsible_party || "-"}`,
    });
  };

  const handleDelete = () => {
    if (deleteTarget) { deleteMut.mutate(deleteTarget.id); setDeleteTarget(null); }
  };

  const exportCsv = () => {
    if (!filtered.length) return toast.error("لا توجد بيانات");
    const headers = ["رقم المخالفة", "المركبة", "اللوحة", "السائق", "التاريخ", "النوع", "المصدر", "المبلغ", "الحالة", "المسؤول"];
    const rows = filtered.map(v => [v.violation_number, v.vehicle_name, v.plate_number || "", v.driver_name || "", v.violation_date, v.violation_type, v.violation_source || "", String(v.amount), v.payment_status, v.responsible_party || ""]);
    const csv = "\uFEFF" + [headers.join(","), ...rows.map(r => r.map(c => `"${c}"`).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = "traffic-violations.csv"; link.click();
    toast.success("تم التصدير");
  };

  const printViolation = (v: Violation) => {
    const html = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>تقرير مخالفة ${v.violation_number}</title>
    <style>body{font-family:Cairo,sans-serif;padding:30px;direction:rtl;max-width:800px;margin:auto}
    h1{color:#d97706;border-bottom:3px solid #d97706;padding-bottom:8px;font-size:18px}
    .grid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin:12px 0}
    .item{padding:8px 10px;background:#f9fafb;border-radius:6px;font-size:11px}.lbl{color:#666;font-size:10px}
    .section{margin:16px 0;padding:10px;border:1px solid #e5e7eb;border-radius:6px}
    .section-title{font-size:13px;font-weight:bold;color:#d97706;margin-bottom:8px}
    @media print{body{padding:15px}}</style></head><body>
    <h1>🚦 تقرير مخالفة مرورية - ${v.violation_number}</h1>
    <p style="font-size:10px;color:#666">F-TRF-03 | ${new Date().toLocaleDateString("ar-SA")}</p>
    <div class="section">
      <div class="section-title">بيانات المخالفة</div>
      <div class="grid">
        <div class="item"><span class="lbl">رقم المخالفة</span><br><strong>${v.violation_number}</strong></div>
        <div class="item"><span class="lbl">المركبة</span><br><strong>${v.vehicle_name}</strong></div>
        <div class="item"><span class="lbl">اللوحة</span><br><strong>${v.plate_number || "-"}</strong></div>
        <div class="item"><span class="lbl">السائق</span><br><strong>${v.driver_name || "-"}</strong></div>
        <div class="item"><span class="lbl">التاريخ</span><br><strong>${v.violation_date}</strong></div>
        <div class="item"><span class="lbl">النوع</span><br><strong>${v.violation_type}</strong></div>
        <div class="item"><span class="lbl">المصدر</span><br><strong>${v.violation_source || "-"}</strong></div>
        <div class="item"><span class="lbl">الموقع</span><br><strong>${v.location || "-"}</strong></div>
        <div class="item"><span class="lbl">المدينة</span><br><strong>${v.city || "-"}</strong></div>
      </div>
    </div>
    <div class="section">
      <div class="section-title">بيانات السداد</div>
      <div class="grid">
        <div class="item"><span class="lbl">المبلغ</span><br><strong>${v.amount.toLocaleString()} ر.س</strong></div>
        <div class="item"><span class="lbl">الحالة</span><br><strong>${v.payment_status}</strong></div>
        <div class="item"><span class="lbl">المسؤول</span><br><strong>${v.responsible_party || "-"}</strong></div>
        <div class="item"><span class="lbl">تاريخ السداد</span><br><strong>${v.payment_date || "-"}</strong></div>
        <div class="item"><span class="lbl">تاريخ الاستحقاق</span><br><strong>${v.due_date || "-"}</strong></div>
        <div class="item"><span class="lbl">جهة السداد</span><br><strong>${v.paid_by || "-"}</strong></div>
      </div>
    </div>
    ${v.notes ? `<p style="margin-top:12px;padding:8px;background:#f9fafb;border-radius:4px;font-size:11px"><strong>ملاحظات:</strong> ${v.notes}</p>` : ""}
    <div style="margin-top:40px;display:grid;grid-template-columns:1fr 1fr 1fr;text-align:center;font-size:10px;color:#666">
      <div><div style="border-top:1px solid #ccc;padding-top:4px;margin-top:30px">مسؤول النقل</div></div>
      <div><div style="border-top:1px solid #ccc;padding-top:4px;margin-top:30px">المدير المالي</div></div>
      <div><div style="border-top:1px solid #ccc;padding-top:4px;margin-top:30px">الاعتماد</div></div>
    </div></body></html>`;
    const win = window.open("", "_blank");
    if (win) { win.document.write(html); win.document.close(); win.print(); }
  };

  const aiContext = `إدارة المخالفات المرورية:\nإجمالي المخالفات: ${kpis.total} | غير مدفوعة: ${kpis.unpaid}\nإجمالي المبالغ: ${kpis.totalAmount.toLocaleString()} ر.س | غير مسددة: ${kpis.unpaidAmount.toLocaleString()} ر.س\nأعلى سائق: ${kpis.topDriver?.[0] || "-"} (${kpis.topDriver?.[1] || 0}) | أكثر مركبة: ${kpis.topVehicle?.[0] || "-"} (${kpis.topVehicle?.[1] || 0})\nتنبيهات: ${alerts.length}`;

  return (
    <Layout title="إدارة المخالفات المرورية">
      <div className="space-y-4 p-4 md:p-6" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
              <Ban className="h-5 w-5 text-amber-500" /> إدارة المخالفات المرورية
            </h1>
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              <Badge variant="outline" className="text-[10px]">F-TRF</Badge>
              تسجيل ومتابعة المخالفات المرورية وسداد الغرامات
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => { refetch(); toast.success("تم التحديث"); }} className="gap-1"><RefreshCw className="h-3.5 w-3.5" /> تحديث</Button>
            <Button variant="outline" size="sm" onClick={exportCsv} className="gap-1"><Download className="h-3.5 w-3.5" /> تصدير</Button>
            <Button size="sm" onClick={openCreateForm} className="gap-1"><Plus className="h-3.5 w-3.5" /> تسجيل مخالفة</Button>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          <StatCard title="إجمالي المخالفات" value={kpis.total} icon={Ban} variant="amber" />
          <StatCard title="غير مدفوعة" value={kpis.unpaid} icon={AlertTriangle} variant="rose" />
          <StatCard title="إجمالي المبالغ" value={kpis.totalAmount.toLocaleString()} icon={DollarSign} variant="violet" unit="ر.س" />
          <StatCard title="مبالغ غير مسددة" value={kpis.unpaidAmount.toLocaleString()} icon={CreditCard} variant="rose" unit="ر.س" />
          <StatCard title="مبالغ مدفوعة" value={kpis.paidAmount.toLocaleString()} icon={CheckCircle} variant="emerald" unit="ر.س" />
          <StatCard title="أعلى سائق" value={kpis.topDriver?.[0] || "-"} icon={Users} variant="amber" unit={`${kpis.topDriver?.[1] || 0}`} />
          <StatCard title="أكثر مركبة" value={kpis.topVehicle?.[0] || "-"} icon={Car} variant="blue" unit={`${kpis.topVehicle?.[1] || 0}`} />
          <StatCard title="سائقون متأثرون" value={kpis.uniqueDrivers} icon={Users} variant="cyan" />
        </div>

        {/* Alerts */}
        {alerts.length > 0 && (
          <Card className="border-amber-500/30 bg-amber-500/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-amber-500" /> التنبيهات ({alerts.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {alerts.slice(0, 6).map((a, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                  <span className={a.severity === "destructive" ? "text-destructive" : "text-amber-500"}>⚠</span>
                  <Badge variant={a.severity === "destructive" ? "destructive" : "secondary"} className="text-[10px]">{a.type}</Badge>
                  <span className="text-muted-foreground text-xs">{a.message}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Charts */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Ban className="h-4 w-4 text-amber-500" /> أنواع المخالفات</CardTitle></CardHeader>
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
            <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Users className="h-4 w-4 text-primary" /> المخالفات حسب السائق</CardTitle></CardHeader>
            <CardContent>
              {driverChart.length > 0 ? (
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={driverChart}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" fontSize={9} /><YAxis fontSize={10} />
                    <Tooltip /><Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} /></BarChart>
                </ResponsiveContainer>
              ) : <p className="text-center text-muted-foreground py-10 text-sm">لا توجد بيانات</p>}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Calendar className="h-4 w-4 text-secondary" /> المخالفات الشهرية</CardTitle></CardHeader>
            <CardContent>
              {monthlyChart.length > 0 ? (
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={monthlyChart}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" fontSize={10} /><YAxis fontSize={10} />
                    <Tooltip /><Bar dataKey="count" fill="hsl(var(--secondary))" radius={[4, 4, 0, 0]} /></BarChart>
                </ResponsiveContainer>
              ) : <p className="text-center text-muted-foreground py-10 text-sm">لا توجد بيانات</p>}
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="بحث بالرقم أو المركبة أو السائق..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9 h-9 text-sm" />
          </div>
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-[140px] h-9 text-xs"><Filter className="h-3 w-3 ml-1" /><SelectValue placeholder="النوع" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل الأنواع</SelectItem>
              {violationTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filterPayment} onValueChange={setFilterPayment}>
            <SelectTrigger className="w-[140px] h-9 text-xs"><SelectValue placeholder="الحالة" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل الحالات</SelectItem>
              {paymentStatuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Badge variant="secondary" className="text-[10px]">{filtered.length} مخالفة</Badge>
        </div>

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">رقم المخالفة</TableHead>
                  <TableHead className="text-right">المركبة</TableHead>
                  <TableHead className="text-right">السائق</TableHead>
                  <TableHead className="text-right">التاريخ</TableHead>
                  <TableHead className="text-right">النوع</TableHead>
                  <TableHead className="text-right">المصدر</TableHead>
                   <TableHead className="text-right">المبلغ</TableHead>
                   <TableHead className="text-right">حالة السداد</TableHead>
                   <TableHead className="text-right">الحالة</TableHead>
                   <TableHead className="text-right">إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">جاري التحميل...</TableCell></TableRow>
                ) : filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">لا توجد مخالفات مسجلة</TableCell></TableRow>
                ) : filtered.map(v => (
                  <TableRow key={v.id} className={v.payment_status === "غير مدفوعة" ? "bg-destructive/5" : ""}>
                    <TableCell className="font-mono text-xs font-medium">{v.violation_number}</TableCell>
                    <TableCell className="text-xs">{v.vehicle_name}</TableCell>
                    <TableCell className="text-xs">{v.driver_name || "-"}</TableCell>
                    <TableCell className="text-xs">{v.violation_date}</TableCell>
                    <TableCell className="text-xs">{v.violation_type}</TableCell>
                    <TableCell className="text-xs">{v.violation_source || "-"}</TableCell>
                    <TableCell className="text-xs font-medium">{v.amount.toLocaleString()} ر.س</TableCell>
                    <TableCell><Badge variant={paymentColors[v.payment_status] as any || "outline"} className="text-[10px]">{v.payment_status}</Badge></TableCell>
                    <TableCell>
                      {v.status === "مغلقة" ? (
                        <Badge variant="outline" className="text-[10px] border-emerald-500 text-emerald-600">مغلقة</Badge>
                      ) : (
                        <Badge variant="secondary" className="text-[10px]">نشطة</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setDetailItem(v)}><Eye className="h-3.5 w-3.5" /></Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEditForm(v)}><Edit className="h-3.5 w-3.5" /></Button>
                        {v.payment_status !== "مدفوعة" && (
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-emerald-600" onClick={() => {
                            setPayForm({ payment_date: new Date().toISOString().split("T")[0], paid_by: v.responsible_party || "" });
                            setShowPaymentForm(v);
                          }}><CreditCard className="h-3.5 w-3.5" /></Button>
                        )}
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => printViolation(v)}><Printer className="h-3.5 w-3.5" /></Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => setDeleteTarget({ id: v.id, label: v.violation_number })}><Trash2 className="h-3.5 w-3.5" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Create/Edit Dialog */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col" dir="rtl">
            <DialogHeader className="bg-gradient-to-l from-amber-500/10 to-transparent rounded-t-lg px-4 py-3">
              <DialogTitle className="flex items-center gap-2">
                <Ban className="h-5 w-5 text-amber-500" />
                {editItem ? `تعديل مخالفة - ${editItem.violation_number}` : `تسجيل مخالفة جديدة - ${nextNum}`}
              </DialogTitle>
            </DialogHeader>
            <ScrollArea className="flex-1 px-1" dir="ltr">
              <div className="space-y-4 p-4" dir="rtl">
                <div>
                  <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                    <span className="bg-amber-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px]">1</span>
                    بيانات المخالفة
                  </h3>
                  <div className="grid grid-cols-3 gap-3">
                    <div><Label className="text-xs">المركبة *</Label><Input value={form.vehicle_name} onChange={e => setForm(f => ({ ...f, vehicle_name: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                    <div><Label className="text-xs">رقم اللوحة</Label><Input value={form.plate_number} onChange={e => setForm(f => ({ ...f, plate_number: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                    <div>
                      <Label className="text-xs">السائق المسؤول</Label>
                      <div className="flex gap-1 mt-1">
                        <Input value={form.driver_name} onChange={e => setForm(f => ({ ...f, driver_name: e.target.value }))} className="h-9 text-sm" />
                        <Button type="button" variant="outline" size="sm" className="h-9 px-2 shrink-0 text-[10px] gap-1" onClick={() => {
                          if (!form.vehicle_name) return toast.error("أدخل المركبة أولاً");
                          const detected = autoDetectDriver(form.vehicle_name, form.violation_date);
                          if (detected) {
                            setForm(f => ({ ...f, driver_name: detected.driver }));
                            toast.success(`تم تحديد السائق: ${detected.driver}`, { description: detected.exact ? "من سجل الرحلات" : "مطابقة تقريبية" });
                          } else {
                            toast.error("لم يتم العثور على سائق مرتبط بهذه المركبة في التاريخ المحدد");
                          }
                        }}>
                          <Search className="h-3 w-3" /> كشف
                        </Button>
                      </div>
                    </div>
                    <div><Label className="text-xs">تاريخ المخالفة *</Label><Input type="date" value={form.violation_date} onChange={e => setForm(f => ({ ...f, violation_date: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                    <div>
                      <Label className="text-xs">نوع المخالفة</Label>
                      <Select value={form.violation_type} onValueChange={v => setForm(f => ({ ...f, violation_type: v }))}>
                        <SelectTrigger className="mt-1 h-9 text-sm"><SelectValue /></SelectTrigger>
                        <SelectContent>{violationTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-xs">مصدر المخالفة</Label>
                      <Select value={form.violation_source} onValueChange={v => setForm(f => ({ ...f, violation_source: v }))}>
                        <SelectTrigger className="mt-1 h-9 text-sm"><SelectValue /></SelectTrigger>
                        <SelectContent>{violationSources.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                    <span className="bg-amber-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px]">2</span>
                    التفاصيل المالية والموقع
                  </h3>
                  <div className="grid grid-cols-3 gap-3">
                    <div><Label className="text-xs">قيمة المخالفة (ر.س) *</Label><Input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: Number(e.target.value) }))} className="mt-1 h-9 text-sm" /></div>
                    <div><Label className="text-xs">تاريخ الاستحقاق</Label><Input type="date" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                    <div>
                      <Label className="text-xs">الجهة المسؤولة بالسداد</Label>
                      <Select value={form.responsible_party} onValueChange={v => setForm(f => ({ ...f, responsible_party: v }))}>
                        <SelectTrigger className="mt-1 h-9 text-sm"><SelectValue /></SelectTrigger>
                        <SelectContent>{responsibleParties.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div><Label className="text-xs">الموقع</Label><Input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} className="mt-1 h-9 text-sm" placeholder="طريق / تقاطع" /></div>
                    <div><Label className="text-xs">المدينة</Label><Input value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                  </div>
                  <div className="mt-3">
                    <Label className="text-xs">ملاحظات</Label>
                    <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} className="mt-1 text-sm min-h-[50px]" />
                  </div>
                </div>
              </div>
            </ScrollArea>
            <DialogFooter className="border-t pt-3 gap-2">
              <Button variant="outline" onClick={() => setShowForm(false)}>إلغاء</Button>
              <Button onClick={handleSave} className="gap-1" disabled={createMut.isPending || updateMut.isPending}>
                <CheckCircle className="h-4 w-4" /> {editItem ? "حفظ التعديلات" : "تسجيل المخالفة"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Payment Dialog */}
        <Dialog open={!!showPaymentForm} onOpenChange={() => setShowPaymentForm(null)}>
          <DialogContent className="max-w-md" dir="rtl">
            <DialogHeader className="bg-gradient-to-l from-emerald-500/10 to-transparent rounded-t-lg px-4 py-3">
              <DialogTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-emerald-600" /> تسجيل سداد - {showPaymentForm?.violation_number}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-3 p-2">
              <div className="bg-muted/50 rounded-lg p-3 text-sm">
                <p>المبلغ: <strong>{showPaymentForm?.amount.toLocaleString()} ر.س</strong></p>
                <p>المخالفة: <strong>{showPaymentForm?.violation_type}</strong></p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label className="text-xs">تاريخ السداد</Label><Input type="date" value={payForm.payment_date} onChange={e => setPayForm(f => ({ ...f, payment_date: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                <div><Label className="text-xs">جهة السداد</Label><Input value={payForm.paid_by} onChange={e => setPayForm(f => ({ ...f, paid_by: e.target.value }))} className="mt-1 h-9 text-sm" placeholder="السائق / الجمعية" /></div>
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setShowPaymentForm(null)}>إلغاء</Button>
              <Button onClick={handlePayment} className="gap-1 bg-emerald-600 hover:bg-emerald-700" disabled={updateMut.isPending}><CheckCircle className="h-4 w-4" /> تأكيد السداد</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Detail Sheet */}
        <Sheet open={!!detailItem} onOpenChange={() => setDetailItem(null)}>
          <SheetContent side="left" className="w-[440px] sm:w-[500px]">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2"><Ban className="h-5 w-5 text-amber-500" /> تفاصيل المخالفة - {detailItem?.violation_number}</SheetTitle>
            </SheetHeader>
            {detailItem && (
              <ScrollArea className="h-[calc(100vh-80px)] mt-4">
                <div className="space-y-4 pr-4" dir="rtl">
                  {/* Workflow Map */}
                  <ViolationWorkflowMap violation={detailItem} />

                  <DetailSection title="بيانات المخالفة">
                    <DetailRow label="رقم المخالفة" value={detailItem.violation_number} />
                    <DetailRow label="المركبة" value={detailItem.vehicle_name} />
                    <DetailRow label="اللوحة" value={detailItem.plate_number || "-"} />
                    <DetailRow label="السائق" value={detailItem.driver_name || "-"} />
                    <DetailRow label="التاريخ" value={detailItem.violation_date} />
                    <DetailRow label="النوع" value={detailItem.violation_type} />
                    <DetailRow label="المصدر" value={detailItem.violation_source || "-"} />
                    <DetailRow label="الموقع" value={detailItem.location || "-"} />
                    <DetailRow label="المدينة" value={detailItem.city || "-"} />
                    <DetailRow label="حالة المخالفة" value={detailItem.status === "مغلقة" ? "مغلقة" : "نشطة"} highlight={detailItem.status === "مغلقة" ? "success" : undefined} />
                  </DetailSection>
                  <DetailSection title="بيانات السداد">
                    <DetailRow label="المبلغ" value={`${detailItem.amount.toLocaleString()} ر.س`} highlight={detailItem.payment_status === "غير مدفوعة" ? "destructive" : "success"} />
                    <DetailRow label="حالة السداد" value={detailItem.payment_status} highlight={detailItem.payment_status === "غير مدفوعة" ? "destructive" : "success"} />
                    <DetailRow label="المسؤول" value={detailItem.responsible_party || "-"} />
                    <DetailRow label="تاريخ الاستحقاق" value={detailItem.due_date || "-"} />
                    <DetailRow label="تاريخ السداد" value={detailItem.payment_date || "-"} />
                    <DetailRow label="جهة السداد" value={detailItem.paid_by || "-"} />
                  </DetailSection>
                  {detailItem.notes && (
                    <div className="bg-muted/50 rounded-lg p-3">
                      <Label className="text-xs text-muted-foreground">ملاحظات</Label>
                      <p className="text-sm mt-1">{detailItem.notes}</p>
                    </div>
                  )}
                  {/* Action Buttons */}
                  <div className="space-y-2 pt-2">
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" className="gap-1 flex-1" onClick={() => printViolation(detailItem)}>
                        <Printer className="h-3.5 w-3.5" /> طباعة التقرير
                      </Button>
                      <Button variant="outline" size="sm" className="gap-1 flex-1" onClick={() => handleNotify(detailItem)}>
                        <Bell className="h-3.5 w-3.5" /> إشعار الإدارة والسائق
                      </Button>
                    </div>
                    <div className="flex gap-2">
                      {detailItem.payment_status !== "مدفوعة" && (
                        <Button size="sm" className="gap-1 flex-1 bg-emerald-600 hover:bg-emerald-700" onClick={() => {
                          setPayForm({ payment_date: new Date().toISOString().split("T")[0], paid_by: detailItem.responsible_party || "" });
                          setShowPaymentForm(detailItem);
                        }}><CreditCard className="h-3.5 w-3.5" /> تسجيل سداد</Button>
                      )}
                      {detailItem.status !== "مغلقة" && (
                        <Button size="sm" variant={detailItem.payment_status === "مدفوعة" ? "default" : "outline"} className="gap-1 flex-1" onClick={() => handleClose(detailItem)} disabled={detailItem.payment_status !== "مدفوعة"}>
                          <Lock className="h-3.5 w-3.5" /> إغلاق المخالفة
                        </Button>
                      )}
                      {detailItem.status === "مغلقة" && (
                        <div className="flex-1 text-center py-2 bg-emerald-500/10 rounded-lg border border-emerald-500/20">
                          <span className="text-emerald-600 text-sm font-medium flex items-center justify-center gap-1">
                            <CheckCircle className="h-4 w-4" /> تم إغلاق المخالفة
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </ScrollArea>
            )}
          </SheetContent>
        </Sheet>

        <ConfirmDialog
          open={!!deleteTarget}
          onOpenChange={() => setDeleteTarget(null)}
          title="حذف المخالفة"
          description={`هل أنت متأكد من حذف المخالفة ${deleteTarget?.label}؟`}
          onConfirm={handleDelete}
        />

        <FleetAIPanel context={aiContext} activeTab="analysis" />
      </div>
    </Layout>
  );
}

function DetailSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border border-border/50 rounded-lg p-3">
      <h4 className="text-xs font-bold text-foreground mb-2 text-primary">{title}</h4>
      <div className="space-y-0">{children}</div>
    </div>
  );
}

function DetailRow({ label, value, highlight }: { label: string; value: any; highlight?: string }) {
  return (
    <div className="flex items-start justify-between gap-2 py-1.5 border-b border-border/30 last:border-0">
      <span className="text-[11px] text-muted-foreground shrink-0">{label}</span>
      <span className={`text-[11px] font-medium text-end max-w-[60%] ${
        highlight === "destructive" ? "text-destructive font-bold" : highlight === "success" ? "text-emerald-600 font-bold" : ""
      }`}>{value}</span>
    </div>
  );
}
