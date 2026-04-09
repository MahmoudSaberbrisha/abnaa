import { useState, useMemo, useCallback, useEffect, useRef } from "react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { StatCard } from "@/components/StatCard";
import { FleetAIPanel } from "@/components/fleet/FleetAIPanel";
import { AccidentWorkflowMap } from "@/components/fleet/AccidentWorkflowMap";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/sonner";
import {
  Plus, Search, Download, Printer, RefreshCw, Filter, Eye, Trash2, Edit,
  AlertTriangle, DollarSign, Clock, Car, Users, Shield, FileText,
  MapPin, Camera, ClipboardList, CheckCircle, XCircle, TrendingUp,
  Activity, Gauge, Calendar, Upload, Paperclip, Wrench, X
} from "lucide-react";
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from "recharts";

const COLORS = ["hsl(var(--primary))", "hsl(var(--secondary))", "hsl(142,71%,45%)", "hsl(0,84%,60%)", "hsl(280,67%,55%)", "hsl(30,90%,55%)"];

type Accident = {
  id: string; accident_number: string; vehicle_name: string; plate_number: string | null;
  driver_name: string | null; accident_date: string; accident_time: string | null;
  location: string | null; city: string | null; description: string;
  severity: string; damages: string | null; other_parties: string | null;
  traffic_report_number: string | null; has_traffic_report: boolean;
  attachments: any;
  insurance_company: string | null; claim_number: string | null; claim_date: string | null;
  claim_status: string; compensation_amount: number; insurance_notes: string | null;
  repair_workshop: string | null; repair_cost: number; repair_status: string;
  repair_start_date: string | null; repair_end_date: string | null;
  status: string; reported_by: string | null; responsible_party: string | null;
  cause_category: string | null; notes: string | null;
  linked_work_order_id: string | null; linked_maintenance_report_id: string | null;
  created_at: string; updated_at: string;
};

const QK = ["vehicle_accidents"];

const severityColors: Record<string, string> = {
  "بسيط": "secondary",
  "متوسط": "outline",
  "خطير": "destructive",
  "كارثي": "destructive",
};

const statusColors: Record<string, string> = {
  "جديد": "outline",
  "قيد المعالجة": "secondary",
  "بانتظار التأمين": "outline",
  "قيد الإصلاح": "secondary",
  "مغلق": "default",
};

const causeCategories = ["عدم ترك مسافة أمان", "خطأ في المناورة", "السرعة الزائدة", "عدم الانتباه", "خلل ميكانيكي", "ظروف جوية", "خطأ طرف آخر", "أخرى"];
const severities = ["بسيط", "متوسط", "خطير", "كارثي"];
const statuses = ["جديد", "قيد المعالجة", "بانتظار التأمين", "قيد الإصلاح", "مغلق"];
const claimStatuses = ["لم يتم", "مفتوحة", "قيد المراجعة", "معتمدة", "مرفوضة", "مغلقة"];
const repairStatuses = ["لم يبدأ", "قيد الإصلاح", "منتهي"];

export default function AccidentManagement() {
  const qc = useQueryClient();

  const { data: accidents = [], isLoading, refetch } = useQuery({
    queryKey: QK,
    queryFn: async () => {
      const { data, error } = await supabase.from("vehicle_accidents").select("*").order("accident_date", { ascending: false });
      if (error) throw error;
      return (data || []) as Accident[];
    },
  });

  const createMut = useMutation({
    mutationFn: async (a: Partial<Accident>) => {
      const { data, error } = await supabase.from("vehicle_accidents").insert(a as any).select().single();
      if (error) throw error; return data;
    },
    onSuccess: async (data: any) => {
      qc.invalidateQueries({ queryKey: QK });
      toast.success("تم تسجيل الحادث بنجاح");
      
      // ─── Auto-create maintenance report ───
      try {
        const reportNum = `RPT-ACC-${data.accident_number?.replace("ACC-", "") || "0000"}`;
        const { data: report } = await supabase.from("vehicle_maintenance_reports").insert({
          report_number: reportNum,
          vehicle_name: data.vehicle_name,
          plate_number: data.plate_number,
          driver: data.driver_name,
          issue_type: "حادث",
          issue_description: `بلاغ صيانة تلقائي من حادث ${data.accident_number}: ${data.description}`,
          priority: data.severity === "خطير" || data.severity === "كارثي" ? "عاجل" : "متوسط",
          status: "جديد",
          source: "حادث",
          notes: `مرتبط بالحادث رقم: ${data.accident_number}`,
        } as any).select().single();
        
        if (report) {
          await supabase.from("vehicle_accidents").update({
            linked_maintenance_report_id: report.id,
          } as any).eq("id", data.id);
          toast.success("تم إنشاء بلاغ صيانة تلقائياً", { description: reportNum });
        }
      } catch (e) { console.error("Auto-create maintenance report failed:", e); }
      
      // ─── Auto-populate insurance data from vehicle_insurance ───
      try {
        const { data: ins } = await supabase.from("vehicle_insurance")
          .select("*")
          .eq("vehicle_name", data.vehicle_name)
          .eq("status", "ساري")
          .order("end_date", { ascending: false })
          .limit(1)
          .single();
        
        if (ins) {
          await supabase.from("vehicle_accidents").update({
            insurance_company: ins.insurance_company,
            claim_date: new Date().toISOString().split("T")[0],
            claim_status: "مفتوحة",
            insurance_notes: `رقم الوثيقة: ${ins.policy_number} | تغطية: ${ins.coverage_details || "شاملة"}`,
          } as any).eq("id", data.id);
          toast.success("تم ربط بيانات التأمين تلقائياً", { description: ins.insurance_company });
        }
      } catch (e) { console.error("Auto-link insurance failed:", e); }
      
      qc.invalidateQueries({ queryKey: QK });
    },
    onError: (e: any) => toast.error(e.message || "خطأ في تسجيل الحادث"),
  });

  const updateMut = useMutation({
    mutationFn: async ({ id, ...u }: { id: string } & Partial<Accident>) => {
      const { data, error } = await supabase.from("vehicle_accidents").update({ ...u, updated_at: new Date().toISOString() } as any).eq("id", id).select().single();
      if (error) throw error; return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: QK }); toast.success("تم التحديث"); },
    onError: (e: any) => toast.error(e.message || "خطأ"),
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("vehicle_accidents").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { qc.invalidateQueries({ queryKey: QK }); toast.success("تم الحذف"); },
    onError: (e: any) => toast.error(e.message || "خطأ"),
  });

  // State
  const [mainTab, setMainTab] = useState("register");
  const [search, setSearch] = useState("");
  const [filterSeverity, setFilterSeverity] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<Accident | null>(null);
  const [detailItem, setDetailItem] = useState<Accident | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; label: string } | null>(null);
  const [showInsuranceForm, setShowInsuranceForm] = useState<Accident | null>(null);
  const [showRepairForm, setShowRepairForm] = useState<Accident | null>(null);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form state
  const emptyForm = {
    vehicle_name: "", plate_number: "", driver_name: "", accident_date: new Date().toISOString().split("T")[0],
    accident_time: "", location: "", city: "", description: "", severity: "متوسط",
    damages: "", other_parties: "", traffic_report_number: "", has_traffic_report: false,
    reported_by: "", cause_category: "", notes: "",
  };
  const [form, setForm] = useState(emptyForm);

  // Insurance form
  const [insForm, setInsForm] = useState({ insurance_company: "", claim_number: "", claim_date: "", claim_status: "مفتوحة", compensation_amount: 0, insurance_notes: "" });

  // Repair form
  const [repairForm, setRepairForm] = useState({ repair_workshop: "", repair_cost: 0, repair_start_date: "", repair_end_date: "", repair_status: "قيد الإصلاح" });

  // Next number
  const nextNum = useMemo(() => {
    const max = accidents.reduce((m, a) => { const n = parseInt(a.accident_number?.replace(/\D/g, "") || "0"); return n > m ? n : m; }, 0);
    return `ACC-${String(max + 1).padStart(4, "0")}`;
  }, [accidents]);

  // KPIs
  const kpis = useMemo(() => {
    const total = accidents.length;
    const open = accidents.filter(a => a.status !== "مغلق").length;
    const severe = accidents.filter(a => a.severity === "خطير" || a.severity === "كارثي").length;
    const totalRepairCost = accidents.reduce((s, a) => s + (a.repair_cost || 0), 0);
    const totalCompensation = accidents.reduce((s, a) => s + (a.compensation_amount || 0), 0);
    const pendingInsurance = accidents.filter(a => a.claim_status === "مفتوحة" || a.claim_status === "قيد المراجعة").length;
    const uniqueDrivers = new Set(accidents.filter(a => a.driver_name).map(a => a.driver_name)).size;
    const uniqueVehicles = new Set(accidents.map(a => a.vehicle_name)).size;
    const avgProcessDays = accidents.filter(a => a.status === "مغلق").length > 0
      ? (accidents.filter(a => a.status === "مغلق").reduce((s, a) => {
          const days = Math.ceil((new Date(a.updated_at).getTime() - new Date(a.accident_date).getTime()) / 86400000);
          return s + Math.max(1, days);
        }, 0) / accidents.filter(a => a.status === "مغلق").length).toFixed(1)
      : "-";
    return { total, open, severe, totalRepairCost, totalCompensation, pendingInsurance, uniqueDrivers, uniqueVehicles, avgProcessDays };
  }, [accidents]);

  // Alerts
  const alerts = useMemo(() => {
    const a: { type: string; message: string; severity: "destructive" | "warning" }[] = [];
    // Vehicles with multiple accidents
    const vehicleCount: Record<string, number> = {};
    accidents.forEach(acc => { vehicleCount[acc.vehicle_name] = (vehicleCount[acc.vehicle_name] || 0) + 1; });
    Object.entries(vehicleCount).filter(([, c]) => c >= 2).forEach(([v]) =>
      a.push({ type: "مركبة متعددة الحوادث", message: `${v} (${vehicleCount[v]} حوادث)`, severity: "destructive" })
    );
    // Drivers with multiple accidents
    const driverCount: Record<string, number> = {};
    accidents.filter(acc => acc.driver_name).forEach(acc => { driverCount[acc.driver_name!] = (driverCount[acc.driver_name!] || 0) + 1; });
    Object.entries(driverCount).filter(([, c]) => c >= 2).forEach(([d]) =>
      a.push({ type: "سائق عالي الحوادث", message: `${d} (${driverCount[d]} حوادث)`, severity: "destructive" })
    );
    // Delayed insurance claims
    accidents.filter(acc => (acc.claim_status === "مفتوحة" || acc.claim_status === "قيد المراجعة") && acc.claim_date).forEach(acc => {
      const days = Math.ceil((Date.now() - new Date(acc.claim_date!).getTime()) / 86400000);
      if (days > 30) a.push({ type: "تأخر مطالبة التأمين", message: `${acc.accident_number} - ${acc.vehicle_name} (${days} يوم)`, severity: "warning" });
    });
    // Accident without traffic report
    accidents.filter(acc => !acc.has_traffic_report && acc.severity !== "بسيط" && acc.status !== "مغلق").forEach(acc =>
      a.push({ type: "حادث بدون تقرير مرور", message: `${acc.accident_number} - ${acc.vehicle_name}`, severity: "warning" })
    );
    return a;
  }, [accidents]);

  // Charts
  const severityChart = useMemo(() => {
    const map: Record<string, number> = {};
    accidents.forEach(a => { map[a.severity] = (map[a.severity] || 0) + 1; });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [accidents]);

  const causeChart = useMemo(() => {
    const map: Record<string, number> = {};
    accidents.filter(a => a.cause_category).forEach(a => { map[a.cause_category!] = (map[a.cause_category!] || 0) + 1; });
    return Object.entries(map).sort((a, b) => b[1] - a[1]).map(([name, value]) => ({ name, value }));
  }, [accidents]);

  const monthlyChart = useMemo(() => {
    const map: Record<string, number> = {};
    accidents.forEach(a => { const m = a.accident_date?.substring(0, 7); if (m) map[m] = (map[m] || 0) + 1; });
    return Object.entries(map).sort().slice(-6).map(([month, count]) => ({ month: month.substring(5), count }));
  }, [accidents]);

  // Filtered
  const filtered = useMemo(() => accidents.filter(a => {
    if (search && !a.accident_number?.includes(search) && !a.vehicle_name?.includes(search) && !a.driver_name?.includes(search) && !a.plate_number?.includes(search)) return false;
    if (filterSeverity !== "all" && a.severity !== filterSeverity) return false;
    if (filterStatus !== "all" && a.status !== filterStatus) return false;
    return true;
  }), [accidents, search, filterSeverity, filterStatus]);

  // Handlers
  const openCreateForm = () => { setEditItem(null); setForm(emptyForm); setShowForm(true); };
  const openEditForm = (a: Accident) => {
    setEditItem(a);
    setForm({
      vehicle_name: a.vehicle_name, plate_number: a.plate_number || "", driver_name: a.driver_name || "",
      accident_date: a.accident_date, accident_time: a.accident_time || "",
      location: a.location || "", city: a.city || "", description: a.description,
      severity: a.severity, damages: a.damages || "", other_parties: a.other_parties || "",
      traffic_report_number: a.traffic_report_number || "", has_traffic_report: a.has_traffic_report || false,
      reported_by: a.reported_by || "", cause_category: a.cause_category || "", notes: a.notes || "",
    });
    setShowForm(true);
  };

  const handleSave = () => {
    if (!form.vehicle_name || !form.description) return toast.error("المركبة والوصف مطلوبان");
    if (editItem) {
      updateMut.mutate({ id: editItem.id, ...form } as any);
    } else {
      createMut.mutate({ accident_number: nextNum, ...form, status: "جديد" } as any);
    }
    setShowForm(false);
  };

  const handleInsuranceSave = () => {
    if (!showInsuranceForm) return;
    updateMut.mutate({
      id: showInsuranceForm.id,
      ...insForm,
      status: "بانتظار التأمين",
    } as any);
    setShowInsuranceForm(null);
  };

  const handleStatusChange = (acc: Accident, newStatus: string) => {
    updateMut.mutate({ id: acc.id, status: newStatus } as any);
  };

  const handleDelete = () => {
    if (deleteTarget) { deleteMut.mutate(deleteTarget.id); setDeleteTarget(null); }
  };

  const handleRepairSave = () => {
    if (!showRepairForm) return;
    updateMut.mutate({
      id: showRepairForm.id,
      ...repairForm,
      status: repairForm.repair_status === "منتهي" ? "مغلق" : "قيد الإصلاح",
    } as any);
    setShowRepairForm(null);
  };

  const handleFileUpload = async (accidentId: string, fileType: string) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".pdf,.jpg,.jpeg,.png,.doc,.docx";
    input.multiple = true;
    input.onchange = async (e) => {
      const files = (e.target as HTMLInputElement).files;
      if (!files || files.length === 0) return;
      setUploadingFiles(true);
      try {
        const acc = accidents.find(a => a.id === accidentId);
        const existingAttachments = Array.isArray(acc?.attachments) ? acc.attachments : [];
        const newAttachments = [...existingAttachments];

        for (const file of Array.from(files)) {
          if (file.size > 10 * 1024 * 1024) { toast.error(`${file.name} أكبر من 10 ميجابايت`); continue; }
          const path = `${accidentId}/${fileType}/${Date.now()}-${file.name}`;
          const { error: uploadErr } = await supabase.storage.from("accident-attachments").upload(path, file);
          if (uploadErr) { toast.error(`خطأ رفع ${file.name}`); continue; }
          const { data: urlData } = supabase.storage.from("accident-attachments").getPublicUrl(path);
          newAttachments.push({ name: file.name, url: urlData.publicUrl, type: fileType, uploaded_at: new Date().toISOString() });
        }

        await supabase.from("vehicle_accidents").update({ attachments: newAttachments } as any).eq("id", accidentId);
        qc.invalidateQueries({ queryKey: QK });
        toast.success("تم رفع المرفقات بنجاح");
        // Update detail if open
        if (detailItem?.id === accidentId) {
          setDetailItem({ ...detailItem, attachments: newAttachments });
        }
      } catch (err) { toast.error("خطأ أثناء رفع الملفات"); }
      setUploadingFiles(false);
    };
    input.click();
  };

  // Export
  const exportCsv = () => {
    if (!filtered.length) return toast.error("لا توجد بيانات");
    const headers = ["رقم الحادث", "المركبة", "اللوحة", "السائق", "التاريخ", "الموقع", "الخطورة", "الأضرار", "تكلفة الإصلاح", "التعويض", "الحالة"];
    const rows = filtered.map(a => [a.accident_number, a.vehicle_name, a.plate_number || "", a.driver_name || "", a.accident_date, a.location || "", a.severity, a.damages || "", String(a.repair_cost || 0), String(a.compensation_amount || 0), a.status]);
    const csv = "\uFEFF" + [headers.join(","), ...rows.map(r => r.map(v => `"${v}"`).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = "accidents-report.csv"; link.click();
    toast.success("تم التصدير");
  };

  // Print Reports
  const printReport = (type: string) => {
    const now = new Date().toLocaleDateString("ar-SA");
    let title = ""; let content = "";
    const style = `<style>body{font-family:Cairo,sans-serif;padding:30px;direction:rtl;max-width:900px;margin:auto}
      h1{color:#dc2626;border-bottom:3px solid #dc2626;padding-bottom:8px;font-size:18px}
      table{width:100%;border-collapse:collapse;margin:12px 0}th,td{border:1px solid #ddd;padding:8px;text-align:right;font-size:11px}
      th{background:#fef2f2;font-weight:bold}.meta{font-size:10px;color:#666;margin-bottom:12px}
      @media print{body{padding:15px}}</style>`;

    if (type === "monthly") {
      title = "تقرير الحوادث الشهرية";
      const months: Record<string, Accident[]> = {};
      accidents.forEach(a => { const m = a.accident_date?.substring(0, 7) || "غير محدد"; if (!months[m]) months[m] = []; months[m].push(a); });
      content = Object.entries(months).sort().reverse().map(([m, list]) =>
        `<h3 style="font-size:14px;color:#333;margin-top:16px">${m} (${list.length} حادث)</h3>
        <table><tr><th>الرقم</th><th>المركبة</th><th>السائق</th><th>الخطورة</th><th>التكلفة</th><th>الحالة</th></tr>
        ${list.map(a => `<tr><td>${a.accident_number}</td><td>${a.vehicle_name}</td><td>${a.driver_name || "-"}</td><td>${a.severity}</td><td>${(a.repair_cost || 0).toLocaleString()} ر.س</td><td>${a.status}</td></tr>`).join("")}</table>`
      ).join("");
    } else if (type === "driver") {
      title = "تقرير الحوادث حسب السائق";
      const drivers: Record<string, Accident[]> = {};
      accidents.filter(a => a.driver_name).forEach(a => { if (!drivers[a.driver_name!]) drivers[a.driver_name!] = []; drivers[a.driver_name!].push(a); });
      content = `<table><tr><th>السائق</th><th>عدد الحوادث</th><th>إجمالي التكلفة</th><th>أعلى خطورة</th></tr>
      ${Object.entries(drivers).sort((a, b) => b[1].length - a[1].length).map(([d, list]) =>
        `<tr><td>${d}</td><td>${list.length}</td><td>${list.reduce((s, a) => s + (a.repair_cost || 0), 0).toLocaleString()} ر.س</td><td>${list.some(a => a.severity === "كارثي") ? "كارثي" : list.some(a => a.severity === "خطير") ? "خطير" : "متوسط"}</td></tr>`
      ).join("")}</table>`;
    } else if (type === "vehicle") {
      title = "تقرير الحوادث حسب المركبة";
      const vehicles: Record<string, Accident[]> = {};
      accidents.forEach(a => { if (!vehicles[a.vehicle_name]) vehicles[a.vehicle_name] = []; vehicles[a.vehicle_name].push(a); });
      content = `<table><tr><th>المركبة</th><th>عدد الحوادث</th><th>إجمالي التكلفة</th><th>التعويضات</th></tr>
      ${Object.entries(vehicles).sort((a, b) => b[1].length - a[1].length).map(([v, list]) =>
        `<tr><td>${v}</td><td>${list.length}</td><td>${list.reduce((s, a) => s + (a.repair_cost || 0), 0).toLocaleString()} ر.س</td><td>${list.reduce((s, a) => s + (a.compensation_amount || 0), 0).toLocaleString()} ر.س</td></tr>`
      ).join("")}</table>`;
    } else if (type === "cost") {
      title = "تقرير تكلفة الحوادث";
      content = `<table><tr><th>رقم الحادث</th><th>المركبة</th><th>التاريخ</th><th>تكلفة الإصلاح</th><th>التعويض</th><th>صافي التكلفة</th></tr>
      ${accidents.map(a => `<tr><td>${a.accident_number}</td><td>${a.vehicle_name}</td><td>${a.accident_date}</td><td>${(a.repair_cost || 0).toLocaleString()} ر.س</td><td>${(a.compensation_amount || 0).toLocaleString()} ر.س</td><td>${((a.repair_cost || 0) - (a.compensation_amount || 0)).toLocaleString()} ر.س</td></tr>`).join("")}
      <tr style="font-weight:bold;background:#fef2f2"><td colspan="3">الإجمالي</td><td>${kpis.totalRepairCost.toLocaleString()} ر.س</td><td>${kpis.totalCompensation.toLocaleString()} ر.س</td><td>${(kpis.totalRepairCost - kpis.totalCompensation).toLocaleString()} ر.س</td></tr></table>`;
    } else if (type === "causes") {
      title = "تقرير أسباب الحوادث";
      content = `<table><tr><th>السبب</th><th>عدد الحوادث</th><th>النسبة</th></tr>
      ${causeChart.map(c => `<tr><td>${c.name}</td><td>${c.value}</td><td>${accidents.length > 0 ? ((c.value / accidents.length) * 100).toFixed(1) : 0}%</td></tr>`).join("")}</table>`;
    }

    const html = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>${title}</title>${style}</head><body>
      <h1>${title}</h1><p class="meta">F-ACC | تاريخ الطباعة: ${now} | عدد الحوادث: ${accidents.length}</p>
      ${content}
      <div style="margin-top:40px;display:grid;grid-template-columns:1fr 1fr 1fr;text-align:center;font-size:10px;color:#666">
        <div><div style="border-top:1px solid #ccc;padding-top:4px;margin-top:30px">إعداد</div></div>
        <div><div style="border-top:1px solid #ccc;padding-top:4px;margin-top:30px">مراجعة</div></div>
        <div><div style="border-top:1px solid #ccc;padding-top:4px;margin-top:30px">اعتماد</div></div>
      </div></body></html>`;
    const win = window.open("", "_blank");
    if (win) { win.document.write(html); win.document.close(); win.print(); }
  };

  // Print
  const printAccident = (a: Accident) => {
    const html = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>تقرير حادث ${a.accident_number}</title>
    <style>body{font-family:Cairo,sans-serif;padding:30px;direction:rtl;max-width:800px;margin:auto}
    h1{color:#dc2626;border-bottom:3px solid #dc2626;padding-bottom:8px;font-size:18px}
    .grid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin:12px 0}
    .item{padding:8px 10px;background:#f9fafb;border-radius:6px;font-size:11px}.lbl{color:#666;font-size:10px}
    .section{margin:16px 0;padding:10px;border:1px solid #e5e7eb;border-radius:6px}
    .section-title{font-size:13px;font-weight:bold;color:#dc2626;margin-bottom:8px}
    table{width:100%;border-collapse:collapse;margin:8px 0}th,td{border:1px solid #ddd;padding:6px 8px;text-align:right;font-size:11px}
    th{background:#fef2f2}
    @media print{body{padding:15px}}</style></head><body>
    <h1>🚨 تقرير حادث مركبة - ${a.accident_number}</h1>
    <p style="font-size:10px;color:#666">F-ACC-02 | ${new Date().toLocaleDateString("ar-SA")}</p>
    
    <div class="section">
      <div class="section-title">بيانات الحادث</div>
      <div class="grid">
        <div class="item"><span class="lbl">المركبة</span><br><strong>${a.vehicle_name}</strong></div>
        <div class="item"><span class="lbl">اللوحة</span><br><strong>${a.plate_number || "-"}</strong></div>
        <div class="item"><span class="lbl">السائق</span><br><strong>${a.driver_name || "-"}</strong></div>
        <div class="item"><span class="lbl">التاريخ</span><br><strong>${a.accident_date}</strong></div>
        <div class="item"><span class="lbl">الوقت</span><br><strong>${a.accident_time || "-"}</strong></div>
        <div class="item"><span class="lbl">الموقع</span><br><strong>${a.location || "-"}</strong></div>
        <div class="item"><span class="lbl">المدينة</span><br><strong>${a.city || "-"}</strong></div>
        <div class="item"><span class="lbl">الخطورة</span><br><strong>${a.severity}</strong></div>
        <div class="item"><span class="lbl">سبب الحادث</span><br><strong>${a.cause_category || "-"}</strong></div>
      </div>
      <div style="margin-top:8px;padding:8px;background:#fef2f2;border-radius:4px;font-size:11px"><strong>وصف الحادث:</strong> ${a.description}</div>
      ${a.damages ? `<div style="margin-top:4px;padding:8px;background:#fef2f2;border-radius:4px;font-size:11px"><strong>الأضرار:</strong> ${a.damages}</div>` : ""}
    </div>
    
    <div class="section">
      <div class="section-title">بيانات المرور</div>
      <div class="grid">
        <div class="item"><span class="lbl">تقرير مرور</span><br><strong>${a.has_traffic_report ? "نعم" : "لا"}</strong></div>
        <div class="item"><span class="lbl">رقم البلاغ المروري</span><br><strong>${a.traffic_report_number || "-"}</strong></div>
        <div class="item"><span class="lbl">الأطراف الأخرى</span><br><strong>${a.other_parties || "-"}</strong></div>
      </div>
    </div>
    
    <div class="section">
      <div class="section-title">بيانات التأمين</div>
      <div class="grid">
        <div class="item"><span class="lbl">شركة التأمين</span><br><strong>${a.insurance_company || "-"}</strong></div>
        <div class="item"><span class="lbl">رقم المطالبة</span><br><strong>${a.claim_number || "-"}</strong></div>
        <div class="item"><span class="lbl">تاريخ المطالبة</span><br><strong>${a.claim_date || "-"}</strong></div>
        <div class="item"><span class="lbl">حالة المطالبة</span><br><strong>${a.claim_status}</strong></div>
        <div class="item"><span class="lbl">قيمة التعويض</span><br><strong>${(a.compensation_amount || 0).toLocaleString()} ر.س</strong></div>
      </div>
    </div>
    
    <div class="section">
      <div class="section-title">بيانات الإصلاح</div>
      <div class="grid">
        <div class="item"><span class="lbl">الورشة</span><br><strong>${a.repair_workshop || "-"}</strong></div>
        <div class="item"><span class="lbl">تكلفة الإصلاح</span><br><strong>${(a.repair_cost || 0).toLocaleString()} ر.س</strong></div>
        <div class="item"><span class="lbl">حالة الإصلاح</span><br><strong>${a.repair_status}</strong></div>
      </div>
    </div>
    
    ${a.notes ? `<p style="margin-top:12px;padding:8px;background:#f9fafb;border-radius:4px;font-size:11px"><strong>ملاحظات:</strong> ${a.notes}</p>` : ""}
    <div style="margin-top:40px;display:grid;grid-template-columns:1fr 1fr 1fr;text-align:center;font-size:10px;color:#666">
      <div><div style="border-top:1px solid #ccc;padding-top:4px;margin-top:30px">مُبلّغ الحادث</div></div>
      <div><div style="border-top:1px solid #ccc;padding-top:4px;margin-top:30px">مدير الأسطول</div></div>
      <div><div style="border-top:1px solid #ccc;padding-top:4px;margin-top:30px">الاعتماد</div></div>
    </div></body></html>`;
    const win = window.open("", "_blank");
    if (win) { win.document.write(html); win.document.close(); win.print(); }
  };

  const aiContext = `إدارة حوادث المركبات:\nإجمالي الحوادث: ${kpis.total} | مفتوحة: ${kpis.open} | خطيرة: ${kpis.severe}\nتكلفة الإصلاح: ${kpis.totalRepairCost.toLocaleString()} ر.س | التعويضات: ${kpis.totalCompensation.toLocaleString()} ر.س\nمطالبات تأمين معلقة: ${kpis.pendingInsurance} | متوسط المعالجة: ${kpis.avgProcessDays} يوم\nتنبيهات: ${alerts.length}`;

  return (
    <Layout title="إدارة الحوادث">
      <div className="space-y-4 p-4 md:p-6" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" /> إدارة حوادث المركبات
            </h1>
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              <Badge variant="outline" className="text-[10px]">F-ACC</Badge>
              تسجيل ومتابعة الحوادث والتأمين والإصلاح
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => { refetch(); toast.success("تم التحديث"); }} className="gap-1"><RefreshCw className="h-3.5 w-3.5" /> تحديث</Button>
            <Button variant="outline" size="sm" onClick={exportCsv} className="gap-1"><Download className="h-3.5 w-3.5" /> تصدير</Button>
            <Button size="sm" onClick={openCreateForm} className="gap-1 bg-destructive hover:bg-destructive/90"><Plus className="h-3.5 w-3.5" /> تسجيل حادث</Button>
          </div>
        </div>

        {/* Summary Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatCard title="إجمالي الحوادث" value={kpis.total} icon={AlertTriangle} variant="rose" />
          <StatCard title="حوادث مفتوحة" value={kpis.open} icon={Activity} variant="amber" />
          <StatCard title="تكلفة الإصلاح" value={kpis.totalRepairCost.toLocaleString()} icon={DollarSign} variant="violet" unit="ر.س" />
          <StatCard title="مطالبات معلقة" value={kpis.pendingInsurance} icon={Clock} variant="amber" />
        </div>

        {/* Tabs */}
        <Tabs value={mainTab} onValueChange={setMainTab} dir="rtl">
          <TabsList className="w-full grid grid-cols-4 h-auto bg-muted/50 backdrop-blur-sm p-1.5 rounded-xl gap-1">
            <TabsTrigger value="register" className="flex items-center justify-center gap-1.5 rounded-lg py-2.5 px-3 text-xs font-semibold transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md">
              <ClipboardList className="h-3.5 w-3.5" /> سجل الحوادث
              <Badge variant="secondary" className="text-[9px] h-4 px-1">{accidents.length}</Badge>
            </TabsTrigger>
            <TabsTrigger value="kpis" className="flex items-center justify-center gap-1.5 rounded-lg py-2.5 px-3 text-xs font-semibold transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md">
              <Gauge className="h-3.5 w-3.5" /> مؤشرات الأداء
            </TabsTrigger>
            <TabsTrigger value="reports" className="flex items-center justify-center gap-1.5 rounded-lg py-2.5 px-3 text-xs font-semibold transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md">
              <FileText className="h-3.5 w-3.5" /> التقارير
            </TabsTrigger>
            <TabsTrigger value="alerts" className="flex items-center justify-center gap-1.5 rounded-lg py-2.5 px-3 text-xs font-semibold transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md">
              <AlertTriangle className="h-3.5 w-3.5" /> التنبيهات الذكية
              {alerts.length > 0 && <Badge variant="destructive" className="text-[9px] h-4 px-1">{alerts.length}</Badge>}
            </TabsTrigger>
          </TabsList>

          {/* ═══ TAB 1: سجل الحوادث ═══ */}
          <TabsContent value="register" className="space-y-4">
            {/* Filters */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث بالرقم أو المركبة أو السائق..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9 h-9 text-sm" />
              </div>
              <Select value={filterSeverity} onValueChange={setFilterSeverity}>
                <SelectTrigger className="w-[130px] h-9 text-xs"><Filter className="h-3 w-3 ml-1" /><SelectValue placeholder="الخطورة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الخطورات</SelectItem>
                  {severities.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-[130px] h-9 text-xs"><SelectValue placeholder="الحالة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الحالات</SelectItem>
                  {statuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
              <Badge variant="secondary" className="text-[10px]">{filtered.length} حادث</Badge>
            </div>

            {/* Table */}
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">رقم الحادث</TableHead>
                      <TableHead className="text-right">المركبة</TableHead>
                      <TableHead className="text-right">السائق</TableHead>
                      <TableHead className="text-right">التاريخ</TableHead>
                      <TableHead className="text-right">الموقع</TableHead>
                      <TableHead className="text-right">الخطورة</TableHead>
                      <TableHead className="text-right">تكلفة الإصلاح</TableHead>
                      <TableHead className="text-right">التأمين</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                      <TableHead className="text-right">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">جاري التحميل...</TableCell></TableRow>
                    ) : filtered.length === 0 ? (
                      <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">لا توجد حوادث مسجلة</TableCell></TableRow>
                    ) : filtered.map(a => (
                      <TableRow key={a.id} className={a.severity === "خطير" || a.severity === "كارثي" ? "bg-destructive/5" : ""}>
                        <TableCell className="font-mono text-xs font-medium">{a.accident_number}</TableCell>
                        <TableCell className="text-xs">{a.vehicle_name}</TableCell>
                        <TableCell className="text-xs">{a.driver_name || "-"}</TableCell>
                        <TableCell className="text-xs">{a.accident_date}</TableCell>
                        <TableCell className="text-xs max-w-[120px] truncate">{a.location || "-"}</TableCell>
                        <TableCell><Badge variant={severityColors[a.severity] as any || "outline"} className="text-[10px]">{a.severity}</Badge></TableCell>
                        <TableCell className="text-xs">{(a.repair_cost || 0).toLocaleString()} ر.س</TableCell>
                        <TableCell><Badge variant={a.claim_status === "معتمدة" || a.claim_status === "مغلقة" ? "default" : a.claim_status === "لم يتم" ? "outline" : "secondary"} className="text-[10px]">{a.claim_status}</Badge></TableCell>
                        <TableCell><Badge variant={statusColors[a.status] as any || "outline"} className="text-[10px]">{a.status}</Badge></TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setDetailItem(a)}><Eye className="h-3.5 w-3.5" /></Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEditForm(a)}><Edit className="h-3.5 w-3.5" /></Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-primary" onClick={() => {
                              setInsForm({
                                insurance_company: a.insurance_company || "", claim_number: a.claim_number || "",
                                claim_date: a.claim_date || new Date().toISOString().split("T")[0],
                                claim_status: a.claim_status === "لم يتم" ? "مفتوحة" : a.claim_status,
                                compensation_amount: a.compensation_amount || 0, insurance_notes: a.insurance_notes || "",
                              });
                              setShowInsuranceForm(a);
                            }}><Shield className="h-3.5 w-3.5" /></Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => printAccident(a)}><Printer className="h-3.5 w-3.5" /></Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => setDeleteTarget({ id: a.id, label: a.accident_number })}><Trash2 className="h-3.5 w-3.5" /></Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ═══ TAB 2: مؤشرات الأداء (KPIs) ═══ */}
          <TabsContent value="kpis" className="space-y-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2"><Gauge className="h-4 w-4 text-primary" /> مؤشرات الأداء (KPIs)</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right font-bold">المؤشر</TableHead>
                      <TableHead className="text-right font-bold">القيمة الحالية</TableHead>
                      <TableHead className="text-right font-bold">الهدف</TableHead>
                      <TableHead className="text-right font-bold">الحالة</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell className="text-sm font-medium">عدد الحوادث</TableCell>
                      <TableCell className="text-sm font-bold">{kpis.total}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">تقليل الحوادث</TableCell>
                      <TableCell><Badge variant={kpis.total <= 5 ? "default" : "destructive"} className="text-[10px]">{kpis.total <= 5 ? "ضمن الهدف" : "يحتاج تحسين"}</Badge></TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="text-sm font-medium">الحوادث لكل مركبة</TableCell>
                      <TableCell className="text-sm font-bold">{kpis.uniqueVehicles > 0 ? (kpis.total / kpis.uniqueVehicles).toFixed(1) : "0"}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">تحليل السلامة</TableCell>
                      <TableCell><Badge variant={kpis.uniqueVehicles > 0 && (kpis.total / kpis.uniqueVehicles) <= 1.5 ? "default" : "destructive"} className="text-[10px]">{kpis.uniqueVehicles > 0 && (kpis.total / kpis.uniqueVehicles) <= 1.5 ? "مقبول" : "مرتفع"}</Badge></TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="text-sm font-medium">تكلفة الحوادث</TableCell>
                      <TableCell className="text-sm font-bold">{kpis.totalRepairCost.toLocaleString()} ر.س</TableCell>
                      <TableCell className="text-sm text-muted-foreground">مراقبة التكاليف</TableCell>
                      <TableCell><Badge variant={kpis.totalRepairCost <= 50000 ? "default" : "destructive"} className="text-[10px]">{kpis.totalRepairCost <= 50000 ? "ضمن الميزانية" : "تجاوز"}</Badge></TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="text-sm font-medium">زمن معالجة الحادث</TableCell>
                      <TableCell className="text-sm font-bold">{kpis.avgProcessDays} يوم</TableCell>
                      <TableCell className="text-sm text-muted-foreground">سرعة الإجراء</TableCell>
                      <TableCell><Badge variant={kpis.avgProcessDays !== "-" && Number(kpis.avgProcessDays) <= 14 ? "default" : "secondary"} className="text-[10px]">{kpis.avgProcessDays !== "-" && Number(kpis.avgProcessDays) <= 14 ? "سريع" : "يحتاج متابعة"}</Badge></TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Extended KPI cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
              <StatCard title="إجمالي الحوادث" value={kpis.total} icon={AlertTriangle} variant="rose" />
              <StatCard title="حوادث مفتوحة" value={kpis.open} icon={Activity} variant="amber" />
              <StatCard title="حوادث خطيرة" value={kpis.severe} icon={Shield} variant="rose" />
              <StatCard title="تكلفة الإصلاح" value={kpis.totalRepairCost.toLocaleString()} icon={DollarSign} variant="violet" unit="ر.س" />
              <StatCard title="التعويضات" value={kpis.totalCompensation.toLocaleString()} icon={CheckCircle} variant="emerald" unit="ر.س" />
              <StatCard title="مطالبات معلقة" value={kpis.pendingInsurance} icon={Clock} variant="amber" />
              <StatCard title="متوسط المعالجة" value={kpis.avgProcessDays} icon={Gauge} variant="cyan" unit="يوم" />
              <StatCard title="مركبات متأثرة" value={kpis.uniqueVehicles} icon={Car} variant="blue" />
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Shield className="h-4 w-4 text-destructive" /> توزيع الخطورة</CardTitle></CardHeader>
                <CardContent>
                  {severityChart.length > 0 ? (
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart><Pie data={severityChart} cx="50%" cy="50%" innerRadius={35} outerRadius={70} paddingAngle={3} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                        {severityChart.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie><Tooltip /></PieChart>
                    </ResponsiveContainer>
                  ) : <p className="text-center text-muted-foreground py-10 text-sm">لا توجد بيانات</p>}
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><TrendingUp className="h-4 w-4 text-primary" /> أسباب الحوادث</CardTitle></CardHeader>
                <CardContent>
                  {causeChart.length > 0 ? (
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={causeChart}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" fontSize={9} /><YAxis fontSize={10} />
                        <Tooltip /><Bar dataKey="value" fill="hsl(0,84%,60%)" radius={[4, 4, 0, 0]} /></BarChart>
                    </ResponsiveContainer>
                  ) : <p className="text-center text-muted-foreground py-10 text-sm">لا توجد بيانات</p>}
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Calendar className="h-4 w-4 text-secondary" /> الحوادث الشهرية</CardTitle></CardHeader>
                <CardContent>
                  {monthlyChart.length > 0 ? (
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={monthlyChart}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" fontSize={10} /><YAxis fontSize={10} />
                        <Tooltip /><Bar dataKey="count" fill="hsl(var(--secondary))" radius={[4, 4, 0, 0]} /></BarChart>
                    </ResponsiveContainer>
                  ) : <p className="text-center text-muted-foreground py-10 text-sm">لا توجد بيانات</p>}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* ═══ TAB 3: التقارير ═══ */}
          <TabsContent value="reports" className="space-y-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2"><FileText className="h-4 w-4 text-primary" /> التقارير المتاحة</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {[
                  { num: 1, title: "تقرير الحوادث الشهرية", desc: "ملخص شهري لعدد الحوادث وتوزيعها حسب الخطورة", action: () => printReport("monthly") },
                  { num: 2, title: "تقرير الحوادث حسب السائق", desc: "تحليل الحوادث المرتبطة بكل سائق وتكرارها", action: () => printReport("driver") },
                  { num: 3, title: "تقرير الحوادث حسب المركبة", desc: "تحليل الحوادث المرتبطة بكل مركبة والتكاليف", action: () => printReport("vehicle") },
                  { num: 4, title: "تقرير تكلفة الحوادث", desc: "تفصيل تكاليف الإصلاح والتعويضات لكل حادث", action: () => printReport("cost") },
                  { num: 5, title: "تقرير أسباب الحوادث", desc: "تحليل أسباب الحوادث وتكرارها لتحسين السلامة", action: () => printReport("causes") },
                ].map(r => (
                  <div key={r.num} className="flex items-center justify-between gap-3 p-3 rounded-lg border border-border/50 hover:bg-muted/30 transition-colors">
                    <div className="flex items-center gap-3">
                      <span className="w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold">{r.num}</span>
                      <div>
                        <p className="text-sm font-semibold">{r.title}</p>
                        <p className="text-[11px] text-muted-foreground">{r.desc}</p>
                      </div>
                    </div>
                    <div className="flex gap-1.5">
                      <Button variant="outline" size="sm" className="h-8 text-xs gap-1" onClick={r.action}><Printer className="h-3.5 w-3.5" /> طباعة</Button>
                      <Button variant="outline" size="sm" className="h-8 text-xs gap-1" onClick={exportCsv}><Download className="h-3.5 w-3.5" /> تصدير</Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ═══ TAB 4: التنبيهات الذكية ═══ */}
          <TabsContent value="alerts" className="space-y-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-destructive" /> التنبيهات الذكية ({alerts.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {alerts.length === 0 ? (
                  <div className="text-center py-12">
                    <CheckCircle className="h-12 w-12 text-emerald-400 mx-auto mb-3" />
                    <p className="text-sm font-medium text-foreground">لا توجد تنبيهات حالياً</p>
                    <p className="text-xs text-muted-foreground mt-1">جميع العمليات تسير بشكل طبيعي</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {alerts.map((a, i) => (
                      <div key={i} className={`flex items-start gap-3 p-3 rounded-lg border ${a.severity === "destructive" ? "border-destructive/30 bg-destructive/5" : "border-amber-300/30 bg-amber-50/50"}`}>
                        <AlertTriangle className={`h-4 w-4 mt-0.5 shrink-0 ${a.severity === "destructive" ? "text-destructive" : "text-amber-500"}`} />
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant={a.severity === "destructive" ? "destructive" : "secondary"} className="text-[10px]">{a.type}</Badge>
                          </div>
                          <p className="text-sm text-foreground">{a.message}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Alert Types Summary */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {(() => {
                const typeMap: Record<string, number> = {};
                alerts.forEach(a => { typeMap[a.type] = (typeMap[a.type] || 0) + 1; });
                const types = [
                  { label: "مركبة متعددة الحوادث", icon: Car, count: typeMap["مركبة متعددة الحوادث"] || 0 },
                  { label: "سائق عالي الحوادث", icon: Users, count: typeMap["سائق عالي الحوادث"] || 0 },
                  { label: "تأخر مطالبة التأمين", icon: Shield, count: typeMap["تأخر مطالبة التأمين"] || 0 },
                  { label: "حادث بدون تقرير مرور", icon: FileText, count: typeMap["حادث بدون تقرير مرور"] || 0 },
                ];
                return types.map((t, i) => (
                  <Card key={i} className={t.count > 0 ? "border-amber-300/50 bg-amber-50/30" : ""}>
                    <CardContent className="p-3 flex items-center gap-3">
                      <t.icon className={`h-5 w-5 ${t.count > 0 ? "text-amber-500" : "text-muted-foreground"}`} />
                      <div>
                        <p className="text-[11px] text-muted-foreground">{t.label}</p>
                        <p className={`text-lg font-bold ${t.count > 0 ? "text-amber-600" : "text-muted-foreground"}`}>{t.count}</p>
                      </div>
                    </CardContent>
                  </Card>
                ));
              })()}
            </div>
          </TabsContent>
        </Tabs>
        {/* Create/Edit Dialog */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col" dir="rtl">
            <DialogHeader className="bg-gradient-to-l from-destructive/10 to-transparent rounded-t-lg px-4 py-3">
              <DialogTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-destructive" />
                {editItem ? `تعديل حادث - ${editItem.accident_number}` : `تسجيل حادث جديد - ${nextNum}`}
              </DialogTitle>
            </DialogHeader>
            <ScrollArea className="flex-1 px-1" dir="ltr">
              <div className="space-y-4 p-4" dir="rtl">
                {/* 1. بيانات الحادث */}
                <div>
                  <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                    <span className="bg-destructive text-destructive-foreground rounded-full w-5 h-5 flex items-center justify-center text-[10px]">1</span>
                    بيانات الحادث
                  </h3>
                  <div className="grid grid-cols-3 gap-3">
                    <div><Label className="text-xs">المركبة *</Label><Input value={form.vehicle_name} onChange={e => setForm(f => ({ ...f, vehicle_name: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                    <div><Label className="text-xs">رقم اللوحة</Label><Input value={form.plate_number} onChange={e => setForm(f => ({ ...f, plate_number: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                    <div><Label className="text-xs">السائق</Label><Input value={form.driver_name} onChange={e => setForm(f => ({ ...f, driver_name: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                    <div><Label className="text-xs">تاريخ الحادث *</Label><Input type="date" value={form.accident_date} onChange={e => setForm(f => ({ ...f, accident_date: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                    <div><Label className="text-xs">وقت الحادث</Label><Input type="time" value={form.accident_time} onChange={e => setForm(f => ({ ...f, accident_time: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                    <div>
                      <Label className="text-xs">درجة الخطورة</Label>
                      <Select value={form.severity} onValueChange={v => setForm(f => ({ ...f, severity: v }))}>
                        <SelectTrigger className="mt-1 h-9 text-sm"><SelectValue /></SelectTrigger>
                        <SelectContent>{severities.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div><Label className="text-xs">الموقع</Label><Input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} className="mt-1 h-9 text-sm" placeholder="طريق / تقاطع" /></div>
                    <div><Label className="text-xs">المدينة</Label><Input value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                    <div>
                      <Label className="text-xs">سبب الحادث</Label>
                      <Select value={form.cause_category} onValueChange={v => setForm(f => ({ ...f, cause_category: v }))}>
                        <SelectTrigger className="mt-1 h-9 text-sm"><SelectValue placeholder="اختر السبب" /></SelectTrigger>
                        <SelectContent>{causeCategories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                {/* 2. تفاصيل */}
                <div>
                  <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                    <span className="bg-destructive text-destructive-foreground rounded-full w-5 h-5 flex items-center justify-center text-[10px]">2</span>
                    تفاصيل الحادث
                  </h3>
                  <div className="grid grid-cols-1 gap-3">
                    <div><Label className="text-xs">وصف الحادث *</Label><Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} className="mt-1 text-sm min-h-[70px]" placeholder="اوصف تفاصيل الحادث بدقة..." /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 mt-3">
                    <div><Label className="text-xs">الأضرار</Label><Textarea value={form.damages} onChange={e => setForm(f => ({ ...f, damages: e.target.value }))} className="mt-1 text-sm min-h-[50px]" /></div>
                    <div><Label className="text-xs">الأطراف الأخرى</Label><Textarea value={form.other_parties} onChange={e => setForm(f => ({ ...f, other_parties: e.target.value }))} className="mt-1 text-sm min-h-[50px]" /></div>
                  </div>
                </div>

                {/* 3. تقرير المرور */}
                <div>
                  <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                    <span className="bg-destructive text-destructive-foreground rounded-full w-5 h-5 flex items-center justify-center text-[10px]">3</span>
                    بيانات المرور والإبلاغ
                  </h3>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="flex items-center gap-2 mt-5">
                      <input type="checkbox" checked={form.has_traffic_report} onChange={e => setForm(f => ({ ...f, has_traffic_report: e.target.checked }))} className="h-4 w-4 rounded border-border" />
                      <Label className="text-xs">يوجد تقرير مرور</Label>
                    </div>
                    <div><Label className="text-xs">رقم البلاغ المروري</Label><Input value={form.traffic_report_number} onChange={e => setForm(f => ({ ...f, traffic_report_number: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                    <div><Label className="text-xs">مُبلّغ الحادث</Label><Input value={form.reported_by} onChange={e => setForm(f => ({ ...f, reported_by: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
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
              <Button onClick={handleSave} className="bg-destructive hover:bg-destructive/90 gap-1" disabled={createMut.isPending || updateMut.isPending}>
                <CheckCircle className="h-4 w-4" /> {editItem ? "حفظ التعديلات" : "تسجيل الحادث"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Insurance Dialog */}
        <Dialog open={!!showInsuranceForm} onOpenChange={() => setShowInsuranceForm(null)}>
          <DialogContent className="max-w-lg" dir="rtl">
            <DialogHeader className="bg-gradient-to-l from-primary/10 to-transparent rounded-t-lg px-4 py-3">
              <DialogTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" /> متابعة التأمين - {showInsuranceForm?.accident_number}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-3 p-2">
              <div className="grid grid-cols-2 gap-3">
                <div><Label className="text-xs">شركة التأمين</Label><Input value={insForm.insurance_company} onChange={e => setInsForm(f => ({ ...f, insurance_company: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                <div><Label className="text-xs">رقم المطالبة</Label><Input value={insForm.claim_number} onChange={e => setInsForm(f => ({ ...f, claim_number: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                <div><Label className="text-xs">تاريخ المطالبة</Label><Input type="date" value={insForm.claim_date} onChange={e => setInsForm(f => ({ ...f, claim_date: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                <div>
                  <Label className="text-xs">حالة المطالبة</Label>
                  <Select value={insForm.claim_status} onValueChange={v => setInsForm(f => ({ ...f, claim_status: v }))}>
                    <SelectTrigger className="mt-1 h-9 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>{claimStatuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label className="text-xs">قيمة التعويض (ر.س)</Label><Input type="number" value={insForm.compensation_amount} onChange={e => setInsForm(f => ({ ...f, compensation_amount: Number(e.target.value) }))} className="mt-1 h-9 text-sm" /></div>
              </div>
              <div><Label className="text-xs">ملاحظات التأمين</Label><Textarea value={insForm.insurance_notes} onChange={e => setInsForm(f => ({ ...f, insurance_notes: e.target.value }))} className="mt-1 text-sm min-h-[50px]" /></div>
            </div>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setShowInsuranceForm(null)}>إلغاء</Button>
              <Button onClick={handleInsuranceSave} className="gap-1" disabled={updateMut.isPending}><Shield className="h-4 w-4" /> حفظ بيانات التأمين</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Detail Sheet */}
        <Sheet open={!!detailItem} onOpenChange={() => setDetailItem(null)}>
          <SheetContent side="left" className="w-[440px] sm:w-[500px]">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2"><AlertTriangle className="h-5 w-5 text-destructive" /> تفاصيل الحادث - {detailItem?.accident_number}</SheetTitle>
            </SheetHeader>
            {detailItem && (
              <ScrollArea className="h-[calc(100vh-80px)] mt-4">
                <div className="space-y-4 pr-4" dir="rtl">
                  {/* Workflow Map */}
                  <AccidentWorkflowMap accident={detailItem} />

                  {/* Next Action */}
                  {detailItem.status !== "مغلق" && (
                    <div className="flex flex-wrap gap-2">
                      {!detailItem.reported_by && (
                        <Button size="sm" variant="outline" className="text-xs gap-1" onClick={() => openEditForm(detailItem)}>
                          <ClipboardList className="h-3 w-3" /> تسجيل بيانات الإبلاغ
                        </Button>
                      )}
                      <Button size="sm" variant="outline" className="text-xs gap-1" onClick={() => handleFileUpload(detailItem.id, "accident-report")} disabled={uploadingFiles}>
                        <Upload className="h-3 w-3" /> رفع تقرير الحادث
                      </Button>
                      <Button size="sm" variant="outline" className="text-xs gap-1" onClick={() => handleFileUpload(detailItem.id, "traffic-report")} disabled={uploadingFiles}>
                        <FileText className="h-3 w-3" /> إرفاق تقرير المرور
                      </Button>
                      {detailItem.claim_status === "لم يتم" && (
                        <Button size="sm" variant="outline" className="text-xs gap-1 text-primary" onClick={() => {
                          setInsForm({
                            insurance_company: detailItem.insurance_company || "", claim_number: detailItem.claim_number || "",
                            claim_date: detailItem.claim_date || new Date().toISOString().split("T")[0],
                            claim_status: "مفتوحة",
                            compensation_amount: detailItem.compensation_amount || 0, insurance_notes: detailItem.insurance_notes || "",
                          });
                          setShowInsuranceForm(detailItem);
                        }}>
                          <Shield className="h-3 w-3" /> فتح مطالبة تأمين
                        </Button>
                      )}
                      <Button size="sm" variant="outline" className="text-xs gap-1" onClick={() => {
                        setRepairForm({
                          repair_workshop: detailItem.repair_workshop || "", repair_cost: detailItem.repair_cost || 0,
                          repair_start_date: detailItem.repair_start_date || new Date().toISOString().split("T")[0],
                          repair_end_date: detailItem.repair_end_date || "", repair_status: detailItem.repair_status === "لم يبدأ" ? "قيد الإصلاح" : detailItem.repair_status,
                        });
                        setShowRepairForm(detailItem);
                      }}>
                        <Wrench className="h-3 w-3" /> متابعة الإصلاح
                      </Button>
                      {detailItem.repair_status === "منتهي" && detailItem.status !== "مغلق" && (
                        <Button size="sm" className="text-xs gap-1 bg-emerald-600 hover:bg-emerald-700" onClick={() => { handleStatusChange(detailItem, "مغلق"); setDetailItem({ ...detailItem, status: "مغلق" }); }}>
                          <CheckCircle className="h-3 w-3" /> إغلاق الحادث
                        </Button>
                      )}
                    </div>
                  )}

                  <DetailSection title="بيانات الحادث">
                    <DetailRow label="رقم الحادث" value={detailItem.accident_number} />
                    <DetailRow label="المركبة" value={detailItem.vehicle_name} />
                    <DetailRow label="اللوحة" value={detailItem.plate_number || "-"} />
                    <DetailRow label="السائق" value={detailItem.driver_name || "-"} />
                    <DetailRow label="التاريخ" value={detailItem.accident_date} />
                    <DetailRow label="الوقت" value={detailItem.accident_time || "-"} />
                    <DetailRow label="الموقع" value={detailItem.location || "-"} />
                    <DetailRow label="المدينة" value={detailItem.city || "-"} />
                    <DetailRow label="الخطورة" value={detailItem.severity} highlight={detailItem.severity === "خطير" || detailItem.severity === "كارثي" ? "destructive" : undefined} />
                    <DetailRow label="سبب الحادث" value={detailItem.cause_category || "-"} />
                    <DetailRow label="الحالة" value={detailItem.status} />
                  </DetailSection>
                  <DetailSection title="الوصف والأضرار">
                    <DetailRow label="وصف الحادث" value={detailItem.description} />
                    <DetailRow label="الأضرار" value={detailItem.damages || "-"} />
                    <DetailRow label="الأطراف الأخرى" value={detailItem.other_parties || "-"} />
                  </DetailSection>
                  <DetailSection title="بيانات المرور">
                    <DetailRow label="تقرير مرور" value={detailItem.has_traffic_report ? "نعم" : "لا"} />
                    <DetailRow label="رقم البلاغ المروري" value={detailItem.traffic_report_number || "-"} />
                    <DetailRow label="مُبلّغ الحادث" value={detailItem.reported_by || "-"} />
                  </DetailSection>

                  {/* Attachments Display */}
                  <DetailSection title="المرفقات">
                    {(() => {
                      const atts = Array.isArray(detailItem.attachments) ? detailItem.attachments : [];
                      if (atts.length === 0) return <p className="text-xs text-muted-foreground py-2">لا توجد مرفقات</p>;
                      return (
                        <div className="space-y-1.5">
                          {atts.map((att: any, idx: number) => (
                            <div key={idx} className="flex items-center justify-between gap-2 py-1.5 border-b border-border/30 last:border-0">
                              <div className="flex items-center gap-2">
                                <Paperclip className="h-3 w-3 text-muted-foreground" />
                                <span className="text-[11px]">{att.name}</span>
                                <Badge variant="secondary" className="text-[9px]">
                                  {att.type === "accident-report" ? "تقرير حادث" : att.type === "traffic-report" ? "تقرير مرور" : "مرفق"}
                                </Badge>
                              </div>
                              <a href={att.url} target="_blank" rel="noreferrer" className="text-[10px] text-primary hover:underline">عرض</a>
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                    <div className="flex gap-2 mt-2">
                      <Button variant="outline" size="sm" className="text-[10px] h-7 gap-1" onClick={() => handleFileUpload(detailItem.id, "accident-report")} disabled={uploadingFiles}>
                        <Upload className="h-3 w-3" /> رفع تقرير حادث
                      </Button>
                      <Button variant="outline" size="sm" className="text-[10px] h-7 gap-1" onClick={() => handleFileUpload(detailItem.id, "traffic-report")} disabled={uploadingFiles}>
                        <Upload className="h-3 w-3" /> رفع تقرير مرور
                      </Button>
                      <Button variant="outline" size="sm" className="text-[10px] h-7 gap-1" onClick={() => handleFileUpload(detailItem.id, "other")} disabled={uploadingFiles}>
                        <Paperclip className="h-3 w-3" /> مرفق آخر
                      </Button>
                    </div>
                  </DetailSection>

                  <DetailSection title="بيانات التأمين">
                    <DetailRow label="شركة التأمين" value={detailItem.insurance_company || "-"} />
                    <DetailRow label="رقم المطالبة" value={detailItem.claim_number || "-"} />
                    <DetailRow label="تاريخ المطالبة" value={detailItem.claim_date || "-"} />
                    <DetailRow label="حالة المطالبة" value={detailItem.claim_status} />
                    <DetailRow label="قيمة التعويض" value={`${(detailItem.compensation_amount || 0).toLocaleString()} ر.س`} highlight={detailItem.compensation_amount > 0 ? "success" : undefined} />
                    <DetailRow label="ملاحظات التأمين" value={detailItem.insurance_notes || "-"} />
                  </DetailSection>
                  <DetailSection title="بيانات الإصلاح">
                    <DetailRow label="الورشة" value={detailItem.repair_workshop || "-"} />
                    <DetailRow label="تكلفة الإصلاح" value={`${(detailItem.repair_cost || 0).toLocaleString()} ر.س`} />
                    <DetailRow label="حالة الإصلاح" value={detailItem.repair_status} />
                    <DetailRow label="بداية الإصلاح" value={detailItem.repair_start_date || "-"} />
                    <DetailRow label="نهاية الإصلاح" value={detailItem.repair_end_date || "-"} />
                  </DetailSection>
                  <DetailSection title="🔗 التكامل مع المسارات الأخرى">
                    <DetailRow label="بلاغ صيانة مرتبط" value={detailItem.linked_maintenance_report_id ? "✅ تم إنشاؤه تلقائياً" : "—"} highlight={detailItem.linked_maintenance_report_id ? "success" : undefined} />
                    <DetailRow label="أمر عمل مرتبط" value={detailItem.linked_work_order_id ? "✅ مرتبط" : "—"} highlight={detailItem.linked_work_order_id ? "success" : undefined} />
                    <DetailRow label="ربط تأمين تلقائي" value={detailItem.insurance_company ? `✅ ${detailItem.insurance_company}` : "—"} highlight={detailItem.insurance_company ? "success" : undefined} />
                  </DetailSection>
                  {detailItem.notes && (
                    <div className="bg-muted/50 rounded-lg p-3">
                      <Label className="text-xs text-muted-foreground">ملاحظات</Label>
                      <p className="text-sm mt-1">{detailItem.notes}</p>
                    </div>
                  )}
                  <div className="flex gap-2 pt-2">
                    <Button variant="outline" size="sm" className="gap-1 flex-1" onClick={() => printAccident(detailItem)}><Printer className="h-3.5 w-3.5" /> طباعة التقرير</Button>
                  </div>
                </div>
              </ScrollArea>
            )}
          </SheetContent>
        </Sheet>

        {/* Repair Dialog */}
        <Dialog open={!!showRepairForm} onOpenChange={() => setShowRepairForm(null)}>
          <DialogContent className="max-w-lg" dir="rtl">
            <DialogHeader className="bg-gradient-to-l from-amber-500/10 to-transparent rounded-t-lg px-4 py-3">
              <DialogTitle className="flex items-center gap-2">
                <Wrench className="h-5 w-5 text-amber-600" /> متابعة الإصلاح - {showRepairForm?.accident_number}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-3 p-2">
              <div className="grid grid-cols-2 gap-3">
                <div><Label className="text-xs">الورشة / مزود الخدمة</Label><Input value={repairForm.repair_workshop} onChange={e => setRepairForm(f => ({ ...f, repair_workshop: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                <div><Label className="text-xs">تكلفة الإصلاح (ر.س)</Label><Input type="number" value={repairForm.repair_cost} onChange={e => setRepairForm(f => ({ ...f, repair_cost: Number(e.target.value) }))} className="mt-1 h-9 text-sm" /></div>
                <div><Label className="text-xs">تاريخ بداية الإصلاح</Label><Input type="date" value={repairForm.repair_start_date} onChange={e => setRepairForm(f => ({ ...f, repair_start_date: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                <div><Label className="text-xs">تاريخ نهاية الإصلاح</Label><Input type="date" value={repairForm.repair_end_date} onChange={e => setRepairForm(f => ({ ...f, repair_end_date: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                <div className="col-span-2">
                  <Label className="text-xs">حالة الإصلاح</Label>
                  <Select value={repairForm.repair_status} onValueChange={v => setRepairForm(f => ({ ...f, repair_status: v }))}>
                    <SelectTrigger className="mt-1 h-9 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>{repairStatuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setShowRepairForm(null)}>إلغاء</Button>
              <Button onClick={handleRepairSave} className="gap-1 bg-amber-600 hover:bg-amber-700" disabled={updateMut.isPending}><Wrench className="h-4 w-4" /> حفظ بيانات الإصلاح</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete confirm */}
        <ConfirmDialog
          open={!!deleteTarget}
          onOpenChange={() => setDeleteTarget(null)}
          title="حذف الحادث"
          description={`هل أنت متأكد من حذف الحادث ${deleteTarget?.label}؟`}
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
