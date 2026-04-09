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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { StatCard } from "@/components/StatCard";
import { FleetAIPanel } from "@/components/fleet/FleetAIPanel";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/sonner";
import {
  Plus, Search, Download, Printer, RefreshCw, Filter, Eye, Trash2, Edit,
  AlertTriangle, DollarSign, Clock, Car, CheckCircle, Shield, FileText,
  Calendar, Activity, RotateCcw, ClipboardCheck
} from "lucide-react";
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from "recharts";

const COLORS = ["hsl(var(--primary))", "hsl(var(--secondary))", "hsl(142,71%,45%)", "hsl(0,84%,60%)", "hsl(280,67%,55%)", "hsl(30,90%,55%)"];

type Insurance = {
  id: string; policy_number: string; vehicle_name: string; plate_number: string | null;
  insurance_company: string; insurance_type: string; start_date: string; end_date: string;
  cost: number; status: string; coverage_details: string | null; contact_info: string | null;
  notes: string | null; created_at: string; updated_at: string;
};

type License = {
  id: string; vehicle_name: string; plate_number: string | null; license_number: string;
  issue_date: string; end_date: string; status: string; license_type: string | null;
  fees: number | null; notes: string | null;
  inspection_date: string | null; inspection_end_date: string | null;
  inspection_status: string | null; inspection_center: string | null;
  created_at: string; updated_at: string;
};

type RenewalLog = {
  id: string; vehicle_name: string; plate_number: string | null; renewal_type: string;
  old_end_date: string | null; new_end_date: string; renewal_date: string;
  cost: number | null; renewed_by: string | null; reference_id: string | null;
  notes: string | null; created_at: string;
};

const insuranceTypes = ["شامل", "ضد الغير"];
const renewalTypes = ["استمارة", "فحص دوري", "تأمين", "رخصة سير"];
const getDaysRemaining = (endDate: string) => Math.ceil((new Date(endDate).getTime() - Date.now()) / 86400000);

const statusBadgeVariant = (daysLeft: number): string => {
  if (daysLeft <= 0) return "destructive";
  if (daysLeft <= 30) return "destructive";
  if (daysLeft <= 60) return "secondary";
  return "default";
};

const daysLabel = (d: number) => d <= 0 ? "منتهية" : `${d} يوم`;
const daysColor = (d: number) => d <= 0 ? "text-destructive" : d <= 30 ? "text-amber-600" : "text-emerald-600";
const statusLabel = (d: number) => d <= 0 ? "منتهية" : d <= 30 ? "قريبة الانتهاء" : "سارية";

export default function VehicleInsuranceLicensing() {
  const qc = useQueryClient();
  const [mainTab, setMainTab] = useState("insurance");

  // Queries
  const { data: insurances = [], isLoading: insLoading, refetch: insRefetch } = useQuery({
    queryKey: ["vehicle_insurance"],
    queryFn: async () => {
      const { data, error } = await supabase.from("vehicle_insurance").select("*").order("end_date", { ascending: true });
      if (error) throw error; return (data || []) as Insurance[];
    },
  });

  const { data: licenses = [], isLoading: licLoading, refetch: licRefetch } = useQuery({
    queryKey: ["vehicle_licenses"],
    queryFn: async () => {
      const { data, error } = await supabase.from("vehicle_licenses").select("*").order("end_date", { ascending: true });
      if (error) throw error; return (data || []) as License[];
    },
  });

  const { data: renewalLogs = [], isLoading: renLoading, refetch: renRefetch } = useQuery({
    queryKey: ["vehicle_renewal_log"],
    queryFn: async () => {
      const { data, error } = await supabase.from("vehicle_renewal_log").select("*").order("renewal_date", { ascending: false });
      if (error) throw error; return (data || []) as RenewalLog[];
    },
  });

  // Insurance mutations
  const insCreateMut = useMutation({
    mutationFn: async (v: Partial<Insurance>) => {
      const { data, error } = await supabase.from("vehicle_insurance").insert(v as any).select().single();
      if (error) throw error; return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["vehicle_insurance"] }); toast.success("تم تسجيل وثيقة التأمين"); },
    onError: (e: any) => toast.error(e.message),
  });
  const insUpdateMut = useMutation({
    mutationFn: async ({ id, ...u }: { id: string } & Partial<Insurance>) => {
      const { data, error } = await supabase.from("vehicle_insurance").update({ ...u, updated_at: new Date().toISOString() } as any).eq("id", id).select().single();
      if (error) throw error; return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["vehicle_insurance"] }); toast.success("تم التحديث"); },
    onError: (e: any) => toast.error(e.message),
  });
  const insDeleteMut = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("vehicle_insurance").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["vehicle_insurance"] }); toast.success("تم الحذف"); },
    onError: (e: any) => toast.error(e.message),
  });

  // License mutations
  const licCreateMut = useMutation({
    mutationFn: async (v: Partial<License>) => {
      const { data, error } = await supabase.from("vehicle_licenses").insert(v as any).select().single();
      if (error) throw error; return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["vehicle_licenses"] }); toast.success("تم تسجيل الترخيص"); },
    onError: (e: any) => toast.error(e.message),
  });
  const licUpdateMut = useMutation({
    mutationFn: async ({ id, ...u }: { id: string } & Partial<License>) => {
      const { data, error } = await supabase.from("vehicle_licenses").update({ ...u, updated_at: new Date().toISOString() } as any).eq("id", id).select().single();
      if (error) throw error; return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["vehicle_licenses"] }); toast.success("تم التحديث"); },
    onError: (e: any) => toast.error(e.message),
  });
  const licDeleteMut = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("vehicle_licenses").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["vehicle_licenses"] }); toast.success("تم الحذف"); },
    onError: (e: any) => toast.error(e.message),
  });

  // Renewal log mutations
  const renCreateMut = useMutation({
    mutationFn: async (v: Partial<RenewalLog>) => {
      const { data, error } = await supabase.from("vehicle_renewal_log").insert(v as any).select().single();
      if (error) throw error; return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["vehicle_renewal_log"] }); toast.success("تم تسجيل التجديد"); },
    onError: (e: any) => toast.error(e.message),
  });

  // State
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [showInsForm, setShowInsForm] = useState(false);
  const [editIns, setEditIns] = useState<Insurance | null>(null);
  const [detailIns, setDetailIns] = useState<Insurance | null>(null);
  const [showLicForm, setShowLicForm] = useState(false);
  const [editLic, setEditLic] = useState<License | null>(null);
  const [detailLic, setDetailLic] = useState<License | null>(null);
  const [showRenForm, setShowRenForm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; label: string; type: "ins" | "lic" } | null>(null);

  // Insurance form
  const emptyInsForm = {
    policy_number: "", vehicle_name: "", plate_number: "", insurance_company: "",
    insurance_type: "شامل", start_date: new Date().toISOString().split("T")[0],
    end_date: "", cost: 0, coverage_details: "", contact_info: "", notes: "",
  };
  const [insForm, setInsForm] = useState(emptyInsForm);

  // License form (with inspection)
  const emptyLicForm = {
    vehicle_name: "", plate_number: "", license_number: "",
    issue_date: new Date().toISOString().split("T")[0], end_date: "",
    license_type: "استمارة", fees: 0, notes: "",
    inspection_date: "", inspection_end_date: "", inspection_status: "لم يتم", inspection_center: "",
  };
  const [licForm, setLicForm] = useState(emptyLicForm);

  // Renewal form
  const emptyRenForm = {
    vehicle_name: "", plate_number: "", renewal_type: "استمارة",
    old_end_date: "", new_end_date: "", renewal_date: new Date().toISOString().split("T")[0],
    cost: 0, renewed_by: "", notes: "",
  };
  const [renForm, setRenForm] = useState(emptyRenForm);

  // KPIs
  const kpis = useMemo(() => {
    const totalInsured = insurances.length;
    const insExpiring30 = insurances.filter(i => { const d = getDaysRemaining(i.end_date); return d > 0 && d <= 30; }).length;
    const insExpiring60 = insurances.filter(i => { const d = getDaysRemaining(i.end_date); return d > 0 && d <= 60; }).length;
    const insExpired = insurances.filter(i => getDaysRemaining(i.end_date) <= 0).length;
    const totalInsCost = insurances.reduce((s, i) => s + (i.cost || 0), 0);
    const totalLicenses = licenses.length;
    const licExpiring30 = licenses.filter(l => { const d = getDaysRemaining(l.end_date); return d > 0 && d <= 30; }).length;
    const licExpired = licenses.filter(l => getDaysRemaining(l.end_date) <= 0).length;
    const inspExpired = licenses.filter(l => l.inspection_end_date && getDaysRemaining(l.inspection_end_date) <= 0).length;
    const inspExpiring30 = licenses.filter(l => { if (!l.inspection_end_date) return false; const d = getDaysRemaining(l.inspection_end_date); return d > 0 && d <= 30; }).length;
    const totalRenewals = renewalLogs.length;
    const totalRenCost = renewalLogs.reduce((s, r) => s + (r.cost || 0), 0);
    return { totalInsured, insExpiring30, insExpiring60, insExpired, totalInsCost, totalLicenses, licExpiring30, licExpired, inspExpired, inspExpiring30, totalRenewals, totalRenCost };
  }, [insurances, licenses, renewalLogs]);

  // Alerts
  const alerts = useMemo(() => {
    const a: { type: string; message: string; severity: "destructive" | "warning" }[] = [];
    insurances.forEach(ins => {
      const d = getDaysRemaining(ins.end_date);
      if (d <= 0) a.push({ type: "تأمين منتهي", message: `${ins.vehicle_name} - ${ins.policy_number}`, severity: "destructive" });
      else if (d <= 30) a.push({ type: "تأمين ينتهي خلال 30 يوم", message: `${ins.vehicle_name} - بعد ${d} يوم`, severity: "destructive" });
      else if (d <= 60) a.push({ type: "تأمين ينتهي خلال 60 يوم", message: `${ins.vehicle_name} - بعد ${d} يوم`, severity: "warning" });
    });
    licenses.forEach(lic => {
      const d = getDaysRemaining(lic.end_date);
      if (d <= 0) a.push({ type: "استمارة منتهية", message: `${lic.vehicle_name} - ${lic.license_number}`, severity: "destructive" });
      else if (d <= 30) a.push({ type: "استمارة تنتهي خلال 30 يوم", message: `${lic.vehicle_name} - بعد ${d} يوم`, severity: "warning" });
      // Inspection alerts
      if (lic.inspection_end_date) {
        const id = getDaysRemaining(lic.inspection_end_date);
        if (id <= 0) a.push({ type: "فحص دوري منتهي", message: `${lic.vehicle_name}`, severity: "destructive" });
        else if (id <= 30) a.push({ type: "فحص دوري ينتهي خلال 30 يوم", message: `${lic.vehicle_name} - بعد ${id} يوم`, severity: "warning" });
      }
    });
    return a.sort((x, y) => (x.severity === "destructive" ? -1 : 1) - (y.severity === "destructive" ? -1 : 1));
  }, [insurances, licenses]);

  // Charts
  const insTypeChart = useMemo(() => {
    const map: Record<string, number> = {};
    insurances.forEach(i => { map[i.insurance_type] = (map[i.insurance_type] || 0) + 1; });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [insurances]);

  const insCompanyChart = useMemo(() => {
    const map: Record<string, number> = {};
    insurances.forEach(i => { map[i.insurance_company] = (map[i.insurance_company] || 0) + 1; });
    return Object.entries(map).sort((a, b) => b[1] - a[1]).map(([name, value]) => ({ name, value }));
  }, [insurances]);

  const expiryChart = useMemo(() => {
    return [
      { name: "تأمين سارٍ", value: insurances.filter(i => getDaysRemaining(i.end_date) > 60).length },
      { name: "تأمين قريب", value: insurances.filter(i => { const d = getDaysRemaining(i.end_date); return d > 0 && d <= 60; }).length },
      { name: "تأمين منتهي", value: kpis.insExpired },
      { name: "استمارة سارية", value: licenses.filter(l => getDaysRemaining(l.end_date) > 30).length },
      { name: "استمارة قريبة", value: kpis.licExpiring30 },
      { name: "استمارة منتهية", value: kpis.licExpired },
      { name: "فحص منتهي", value: kpis.inspExpired },
    ].filter(x => x.value > 0);
  }, [insurances, licenses, kpis]);

  // Filtered
  const filteredIns = useMemo(() => insurances.filter(i => {
    if (search && !i.policy_number?.includes(search) && !i.vehicle_name?.includes(search) && !i.insurance_company?.includes(search)) return false;
    if (filterStatus === "سارية" && getDaysRemaining(i.end_date) <= 0) return false;
    if (filterStatus === "منتهية" && getDaysRemaining(i.end_date) > 0) return false;
    if (filterStatus === "قريبة الانتهاء") { const d = getDaysRemaining(i.end_date); if (d <= 0 || d > 60) return false; }
    return true;
  }), [insurances, search, filterStatus]);

  const filteredLic = useMemo(() => licenses.filter(l => {
    if (search && !l.license_number?.includes(search) && !l.vehicle_name?.includes(search) && !l.plate_number?.includes(search)) return false;
    if (filterStatus === "سارية" && getDaysRemaining(l.end_date) <= 0) return false;
    if (filterStatus === "منتهية" && getDaysRemaining(l.end_date) > 0) return false;
    if (filterStatus === "قريبة الانتهاء") { const d = getDaysRemaining(l.end_date); if (d <= 0 || d > 30) return false; }
    return true;
  }), [licenses, search, filterStatus]);

  const filteredRen = useMemo(() => renewalLogs.filter(r => {
    if (search && !r.vehicle_name?.includes(search) && !r.plate_number?.includes(search) && !r.renewal_type?.includes(search)) return false;
    return true;
  }), [renewalLogs, search]);

  // Handlers - Insurance
  const openInsCreate = () => { setEditIns(null); setInsForm(emptyInsForm); setShowInsForm(true); };
  const openInsEdit = (i: Insurance) => {
    setEditIns(i);
    setInsForm({
      policy_number: i.policy_number, vehicle_name: i.vehicle_name, plate_number: i.plate_number || "",
      insurance_company: i.insurance_company, insurance_type: i.insurance_type,
      start_date: i.start_date, end_date: i.end_date, cost: i.cost,
      coverage_details: i.coverage_details || "", contact_info: i.contact_info || "", notes: i.notes || "",
    });
    setShowInsForm(true);
  };
  const handleInsSave = () => {
    if (!insForm.vehicle_name || !insForm.insurance_company || !insForm.end_date) return toast.error("المركبة وشركة التأمين وتاريخ الانتهاء مطلوبة");
    const status = getDaysRemaining(insForm.end_date) <= 0 ? "منتهية" : "سارية";
    if (editIns) insUpdateMut.mutate({ id: editIns.id, ...insForm, status } as any);
    else insCreateMut.mutate({ ...insForm, status } as any);
    setShowInsForm(false);
  };

  // Handlers - License
  const openLicCreate = () => { setEditLic(null); setLicForm(emptyLicForm); setShowLicForm(true); };
  const openLicEdit = (l: License) => {
    setEditLic(l);
    setLicForm({
      vehicle_name: l.vehicle_name, plate_number: l.plate_number || "", license_number: l.license_number,
      issue_date: l.issue_date, end_date: l.end_date, license_type: l.license_type || "استمارة",
      fees: l.fees || 0, notes: l.notes || "",
      inspection_date: l.inspection_date || "", inspection_end_date: l.inspection_end_date || "",
      inspection_status: l.inspection_status || "لم يتم", inspection_center: l.inspection_center || "",
    });
    setShowLicForm(true);
  };
  const handleLicSave = () => {
    if (!licForm.vehicle_name || !licForm.license_number || !licForm.end_date) return toast.error("المركبة ورقم الترخيص وتاريخ الانتهاء مطلوبة");
    const status = getDaysRemaining(licForm.end_date) <= 0 ? "منتهية" : "سارية";
    const inspStatus = licForm.inspection_end_date ? (getDaysRemaining(licForm.inspection_end_date) <= 0 ? "منتهي" : "سارٍ") : licForm.inspection_status;
    if (editLic) licUpdateMut.mutate({ id: editLic.id, ...licForm, status, inspection_status: inspStatus } as any);
    else licCreateMut.mutate({ ...licForm, status, inspection_status: inspStatus } as any);
    setShowLicForm(false);
  };

  // Handler - Renewal
  const handleRenSave = () => {
    if (!renForm.vehicle_name || !renForm.new_end_date) return toast.error("المركبة وتاريخ الانتهاء الجديد مطلوبان");
    renCreateMut.mutate(renForm as any);
    setShowRenForm(false);
    setRenForm(emptyRenForm);
  };

  // Renew action from license row
  const openRenewFromLic = (l: License) => {
    setRenForm({
      vehicle_name: l.vehicle_name, plate_number: l.plate_number || "",
      renewal_type: "استمارة", old_end_date: l.end_date, new_end_date: "",
      renewal_date: new Date().toISOString().split("T")[0], cost: 0, renewed_by: "", notes: "",
    });
    setShowRenForm(true);
  };
  const openRenewFromIns = (i: Insurance) => {
    setRenForm({
      vehicle_name: i.vehicle_name, plate_number: i.plate_number || "",
      renewal_type: "تأمين", old_end_date: i.end_date, new_end_date: "",
      renewal_date: new Date().toISOString().split("T")[0], cost: 0, renewed_by: "", notes: "",
    });
    setShowRenForm(true);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === "ins") insDeleteMut.mutate(deleteTarget.id);
    else licDeleteMut.mutate(deleteTarget.id);
    setDeleteTarget(null);
  };

  // Export
  const exportCsv = () => {
    if (mainTab === "insurance") {
      if (!filteredIns.length) return toast.error("لا توجد بيانات");
      const headers = ["رقم الوثيقة", "المركبة", "اللوحة", "شركة التأمين", "النوع", "البداية", "الانتهاء", "المتبقي", "التكلفة", "الحالة"];
      const rows = filteredIns.map(i => { const d = getDaysRemaining(i.end_date); return [i.policy_number, i.vehicle_name, i.plate_number || "", i.insurance_company, i.insurance_type, i.start_date, i.end_date, daysLabel(d), String(i.cost), statusLabel(d)]; });
      const csv = "\uFEFF" + [headers.join(","), ...rows.map(r => r.map(c => `"${c}"`).join(","))].join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = "insurance-report.csv"; link.click();
    } else if (mainTab === "licenses") {
      if (!filteredLic.length) return toast.error("لا توجد بيانات");
      const headers = ["المركبة", "اللوحة", "رقم الترخيص", "الإصدار", "الانتهاء", "المتبقي", "الرسوم", "فحص دوري", "حالة الفحص", "الحالة"];
      const rows = filteredLic.map(l => { const d = getDaysRemaining(l.end_date); const id = l.inspection_end_date ? getDaysRemaining(l.inspection_end_date) : null; return [l.vehicle_name, l.plate_number || "", l.license_number, l.issue_date, l.end_date, daysLabel(d), String(l.fees || 0), l.inspection_end_date || "-", id !== null ? daysLabel(id) : "-", statusLabel(d)]; });
      const csv = "\uFEFF" + [headers.join(","), ...rows.map(r => r.map(c => `"${c}"`).join(","))].join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = "licenses-report.csv"; link.click();
    } else {
      if (!filteredRen.length) return toast.error("لا توجد بيانات");
      const headers = ["المركبة", "اللوحة", "نوع التجديد", "الانتهاء السابق", "الانتهاء الجديد", "تاريخ التجديد", "التكلفة", "جهة التجديد"];
      const rows = filteredRen.map(r => [r.vehicle_name, r.plate_number || "", r.renewal_type, r.old_end_date || "-", r.new_end_date, r.renewal_date, String(r.cost || 0), r.renewed_by || "-"]);
      const csv = "\uFEFF" + [headers.join(","), ...rows.map(r => r.map(c => `"${c}"`).join(","))].join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = "renewal-log.csv"; link.click();
    }
    toast.success("تم التصدير");
  };

  // Print
  const printInsurance = (i: Insurance) => {
    const days = getDaysRemaining(i.end_date);
    const html = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>وثيقة تأمين ${i.policy_number}</title>
    <style>body{font-family:Cairo,sans-serif;padding:30px;direction:rtl;max-width:800px;margin:auto}
    h1{color:#0d6f3c;border-bottom:3px solid #0d6f3c;padding-bottom:8px;font-size:18px}
    .grid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin:12px 0}
    .item{padding:8px 10px;background:#f9fafb;border-radius:6px;font-size:11px}.lbl{color:#666;font-size:10px}
    .section{margin:16px 0;padding:10px;border:1px solid #e5e7eb;border-radius:6px}
    .section-title{font-size:13px;font-weight:bold;color:#0d6f3c;margin-bottom:8px}
    .badge{display:inline-block;padding:2px 8px;border-radius:4px;font-size:10px;font-weight:bold}
    .active{background:#dcfce7;color:#166534}.expired{background:#fef2f2;color:#dc2626}.soon{background:#fef3c7;color:#92400e}
    @media print{body{padding:15px}}</style></head><body>
    <h1>🛡️ وثيقة تأمين مركبة - ${i.policy_number}</h1>
    <p style="font-size:10px;color:#666">F-INS-01 | ${new Date().toLocaleDateString("ar-SA")} <span class="badge ${days <= 0 ? 'expired' : days <= 60 ? 'soon' : 'active'}">${days <= 0 ? 'منتهية' : days <= 60 ? `تنتهي خلال ${days} يوم` : 'سارية'}</span></p>
    <div class="section"><div class="section-title">بيانات التأمين</div><div class="grid">
      <div class="item"><span class="lbl">رقم الوثيقة</span><br><strong>${i.policy_number}</strong></div>
      <div class="item"><span class="lbl">المركبة</span><br><strong>${i.vehicle_name}</strong></div>
      <div class="item"><span class="lbl">اللوحة</span><br><strong>${i.plate_number || "-"}</strong></div>
      <div class="item"><span class="lbl">شركة التأمين</span><br><strong>${i.insurance_company}</strong></div>
      <div class="item"><span class="lbl">نوع التأمين</span><br><strong>${i.insurance_type}</strong></div>
      <div class="item"><span class="lbl">التكلفة</span><br><strong>${i.cost.toLocaleString()} ر.س</strong></div>
      <div class="item"><span class="lbl">تاريخ البداية</span><br><strong>${i.start_date}</strong></div>
      <div class="item"><span class="lbl">تاريخ الانتهاء</span><br><strong>${i.end_date}</strong></div>
      <div class="item"><span class="lbl">الأيام المتبقية</span><br><strong>${days > 0 ? days + ' يوم' : 'منتهية'}</strong></div>
    </div></div>
    ${i.coverage_details ? `<div class="section"><div class="section-title">تفاصيل التغطية</div><p style="font-size:11px">${i.coverage_details}</p></div>` : ""}
    ${i.notes ? `<p style="margin-top:12px;padding:8px;background:#f9fafb;border-radius:4px;font-size:11px"><strong>ملاحظات:</strong> ${i.notes}</p>` : ""}
    <div style="margin-top:40px;display:grid;grid-template-columns:1fr 1fr 1fr;text-align:center;font-size:10px;color:#666">
      <div><div style="border-top:1px solid #ccc;padding-top:4px;margin-top:30px">مسؤول النقل</div></div>
      <div><div style="border-top:1px solid #ccc;padding-top:4px;margin-top:30px">المدير المالي</div></div>
      <div><div style="border-top:1px solid #ccc;padding-top:4px;margin-top:30px">الاعتماد</div></div>
    </div></body></html>`;
    const win = window.open("", "_blank");
    if (win) { win.document.write(html); win.document.close(); win.print(); }
  };

  const refetchAll = () => { insRefetch(); licRefetch(); renRefetch(); toast.success("تم التحديث"); };

  const addBtn = mainTab === "insurance"
    ? <Button size="sm" onClick={openInsCreate} className="gap-1"><Plus className="h-3.5 w-3.5" /> وثيقة تأمين</Button>
    : mainTab === "licenses"
    ? <Button size="sm" onClick={openLicCreate} className="gap-1"><Plus className="h-3.5 w-3.5" /> ترخيص جديد</Button>
    : <Button size="sm" onClick={() => { setRenForm(emptyRenForm); setShowRenForm(true); }} className="gap-1"><Plus className="h-3.5 w-3.5" /> تسجيل تجديد</Button>;

  const aiContext = `إدارة التأمين والتراخيص:\nوثائق تأمين: ${kpis.totalInsured} | منتهية: ${kpis.insExpired} | قريبة (60 يوم): ${kpis.insExpiring60}\nتكلفة التأمين: ${kpis.totalInsCost.toLocaleString()} ر.س\nتراخيص: ${kpis.totalLicenses} | منتهية: ${kpis.licExpired} | قريبة (30 يوم): ${kpis.licExpiring30}\nفحص دوري منتهي: ${kpis.inspExpired} | قريب: ${kpis.inspExpiring30}\nسجل التجديدات: ${kpis.totalRenewals} | إجمالي التكلفة: ${kpis.totalRenCost.toLocaleString()} ر.س\nتنبيهات: ${alerts.length}`;

  return (
    <Layout title="التأمين والتراخيص">
      <div className="space-y-4 p-4 md:p-6" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
              <Shield className="h-5 w-5 text-primary" /> إدارة التأمين والتراخيص
            </h1>
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              <Badge variant="outline" className="text-[10px]">F-INS</Badge>
              متابعة التأمين والاستمارات والفحص الدوري وسجل التجديد
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={refetchAll} className="gap-1"><RefreshCw className="h-3.5 w-3.5" /> تحديث</Button>
            <Button variant="outline" size="sm" onClick={exportCsv} className="gap-1"><Download className="h-3.5 w-3.5" /> تصدير</Button>
            {addBtn}
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          <StatCard title="وثائق التأمين" value={kpis.totalInsured} icon={Shield} variant="blue" />
          <StatCard title="تأمين منتهي/قريب" value={`${kpis.insExpired}/${kpis.insExpiring60}`} icon={AlertTriangle} variant="rose" />
          <StatCard title="تكلفة التأمين" value={kpis.totalInsCost.toLocaleString()} icon={DollarSign} variant="violet" unit="ر.س" />
          <StatCard title="التراخيص" value={kpis.totalLicenses} icon={FileText} variant="cyan" />
          <StatCard title="فحص دوري منتهي" value={kpis.inspExpired} icon={ClipboardCheck} variant="rose" />
          <StatCard title="سجل التجديدات" value={kpis.totalRenewals} icon={RotateCcw} variant="emerald" />
        </div>

        {/* Alerts */}
        {alerts.length > 0 && (
          <Card className="border-amber-500/30 bg-amber-500/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-amber-500" /> التنبيهات ({alerts.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {alerts.slice(0, 8).map((a, i) => (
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
            <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Shield className="h-4 w-4 text-primary" /> أنواع التأمين</CardTitle></CardHeader>
            <CardContent>
              {insTypeChart.length > 0 ? (
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart><Pie data={insTypeChart} cx="50%" cy="50%" innerRadius={35} outerRadius={65} paddingAngle={3} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                    {insTypeChart.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie><Tooltip /></PieChart>
                </ResponsiveContainer>
              ) : <p className="text-center text-muted-foreground py-10 text-sm">لا توجد بيانات</p>}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Activity className="h-4 w-4 text-secondary" /> شركات التأمين</CardTitle></CardHeader>
            <CardContent>
              {insCompanyChart.length > 0 ? (
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={insCompanyChart}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" fontSize={9} /><YAxis fontSize={10} />
                    <Tooltip /><Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} /></BarChart>
                </ResponsiveContainer>
              ) : <p className="text-center text-muted-foreground py-10 text-sm">لا توجد بيانات</p>}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Calendar className="h-4 w-4 text-amber-500" /> ملخص حالة الوثائق</CardTitle></CardHeader>
            <CardContent>
              {expiryChart.length > 0 ? (
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={expiryChart}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" fontSize={8} /><YAxis fontSize={10} />
                    <Tooltip /><Bar dataKey="value" fill="hsl(var(--secondary))" radius={[4, 4, 0, 0]} /></BarChart>
                </ResponsiveContainer>
              ) : <p className="text-center text-muted-foreground py-10 text-sm">لا توجد بيانات</p>}
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="بحث بالرقم أو المركبة أو الشركة..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9 h-9 text-sm" />
          </div>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[160px] h-9 text-xs"><Filter className="h-3 w-3 ml-1" /><SelectValue placeholder="الحالة" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل الحالات</SelectItem>
              <SelectItem value="سارية">سارية</SelectItem>
              <SelectItem value="قريبة الانتهاء">قريبة الانتهاء</SelectItem>
              <SelectItem value="منتهية">منتهية</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Tabs */}
        <Tabs value={mainTab} onValueChange={setMainTab}>
          <TabsList>
            <TabsTrigger value="insurance" className="gap-1"><Shield className="h-3.5 w-3.5" /> التأمين ({filteredIns.length})</TabsTrigger>
            <TabsTrigger value="licenses" className="gap-1"><FileText className="h-3.5 w-3.5" /> الرخص والفحص ({filteredLic.length})</TabsTrigger>
            <TabsTrigger value="renewals" className="gap-1"><RotateCcw className="h-3.5 w-3.5" /> سجل التجديد ({filteredRen.length})</TabsTrigger>
          </TabsList>

          {/* Insurance Tab */}
          <TabsContent value="insurance">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">رقم الوثيقة</TableHead>
                      <TableHead className="text-right">المركبة</TableHead>
                      <TableHead className="text-right">شركة التأمين</TableHead>
                      <TableHead className="text-right">النوع</TableHead>
                      <TableHead className="text-right">البداية</TableHead>
                      <TableHead className="text-right">الانتهاء</TableHead>
                      <TableHead className="text-right">المتبقي</TableHead>
                      <TableHead className="text-right">التكلفة</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                      <TableHead className="text-right">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {insLoading ? (
                      <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">جاري التحميل...</TableCell></TableRow>
                    ) : filteredIns.length === 0 ? (
                      <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">لا توجد وثائق تأمين</TableCell></TableRow>
                    ) : filteredIns.map(i => {
                      const d = getDaysRemaining(i.end_date);
                      return (
                        <TableRow key={i.id} className={d <= 0 ? "bg-destructive/5" : d <= 30 ? "bg-amber-500/5" : ""}>
                          <TableCell className="font-mono text-xs font-medium">{i.policy_number}</TableCell>
                          <TableCell className="text-xs">{i.vehicle_name}</TableCell>
                          <TableCell className="text-xs">{i.insurance_company}</TableCell>
                          <TableCell className="text-xs">{i.insurance_type}</TableCell>
                          <TableCell className="text-xs">{i.start_date}</TableCell>
                          <TableCell className="text-xs">{i.end_date}</TableCell>
                          <TableCell className="text-xs font-medium"><span className={daysColor(d)}>{daysLabel(d)}</span></TableCell>
                          <TableCell className="text-xs">{i.cost.toLocaleString()} ر.س</TableCell>
                          <TableCell><Badge variant={statusBadgeVariant(d) as any} className="text-[10px]">{statusLabel(d)}</Badge></TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setDetailIns(i)}><Eye className="h-3.5 w-3.5" /></Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openInsEdit(i)}><Edit className="h-3.5 w-3.5" /></Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-emerald-600" title="تجديد" onClick={() => openRenewFromIns(i)}><RotateCcw className="h-3.5 w-3.5" /></Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => printInsurance(i)}><Printer className="h-3.5 w-3.5" /></Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => setDeleteTarget({ id: i.id, label: i.policy_number, type: "ins" })}><Trash2 className="h-3.5 w-3.5" /></Button>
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

          {/* Licenses + Inspection Tab */}
          <TabsContent value="licenses">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">المركبة</TableHead>
                      <TableHead className="text-right">اللوحة</TableHead>
                      <TableHead className="text-right">رقم الترخيص</TableHead>
                      <TableHead className="text-right">الانتهاء</TableHead>
                      <TableHead className="text-right">متبقي الرخصة</TableHead>
                      <TableHead className="text-right">انتهاء الفحص</TableHead>
                      <TableHead className="text-right">متبقي الفحص</TableHead>
                      <TableHead className="text-right">الرسوم</TableHead>
                      <TableHead className="text-right">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {licLoading ? (
                      <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">جاري التحميل...</TableCell></TableRow>
                    ) : filteredLic.length === 0 ? (
                      <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">لا توجد تراخيص</TableCell></TableRow>
                    ) : filteredLic.map(l => {
                      const d = getDaysRemaining(l.end_date);
                      const id = l.inspection_end_date ? getDaysRemaining(l.inspection_end_date) : null;
                      return (
                        <TableRow key={l.id} className={d <= 0 || (id !== null && id <= 0) ? "bg-destructive/5" : d <= 30 || (id !== null && id <= 30) ? "bg-amber-500/5" : ""}>
                          <TableCell className="text-xs">{l.vehicle_name}</TableCell>
                          <TableCell className="text-xs">{l.plate_number || "-"}</TableCell>
                          <TableCell className="font-mono text-xs font-medium">{l.license_number}</TableCell>
                          <TableCell className="text-xs">{l.end_date}</TableCell>
                          <TableCell className="text-xs font-medium"><span className={daysColor(d)}>{daysLabel(d)}</span></TableCell>
                          <TableCell className="text-xs">{l.inspection_end_date || "-"}</TableCell>
                          <TableCell className="text-xs font-medium">
                            {id !== null ? <span className={daysColor(id)}>{daysLabel(id)}</span> : <span className="text-muted-foreground">-</span>}
                          </TableCell>
                          <TableCell className="text-xs">{(l.fees || 0).toLocaleString()} ر.س</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setDetailLic(l)}><Eye className="h-3.5 w-3.5" /></Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openLicEdit(l)}><Edit className="h-3.5 w-3.5" /></Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-emerald-600" title="تجديد" onClick={() => openRenewFromLic(l)}><RotateCcw className="h-3.5 w-3.5" /></Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => setDeleteTarget({ id: l.id, label: l.license_number, type: "lic" })}><Trash2 className="h-3.5 w-3.5" /></Button>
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

          {/* Renewal Log Tab */}
          <TabsContent value="renewals">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">المركبة</TableHead>
                      <TableHead className="text-right">اللوحة</TableHead>
                      <TableHead className="text-right">نوع التجديد</TableHead>
                      <TableHead className="text-right">الانتهاء السابق</TableHead>
                      <TableHead className="text-right">الانتهاء الجديد</TableHead>
                      <TableHead className="text-right">تاريخ التجديد</TableHead>
                      <TableHead className="text-right">التكلفة</TableHead>
                      <TableHead className="text-right">جهة التجديد</TableHead>
                      <TableHead className="text-right">ملاحظات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {renLoading ? (
                      <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">جاري التحميل...</TableCell></TableRow>
                    ) : filteredRen.length === 0 ? (
                      <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">لا توجد سجلات تجديد</TableCell></TableRow>
                    ) : filteredRen.map(r => (
                      <TableRow key={r.id}>
                        <TableCell className="text-xs">{r.vehicle_name}</TableCell>
                        <TableCell className="text-xs">{r.plate_number || "-"}</TableCell>
                        <TableCell><Badge variant="secondary" className="text-[10px]">{r.renewal_type}</Badge></TableCell>
                        <TableCell className="text-xs">{r.old_end_date || "-"}</TableCell>
                        <TableCell className="text-xs font-medium">{r.new_end_date}</TableCell>
                        <TableCell className="text-xs">{r.renewal_date}</TableCell>
                        <TableCell className="text-xs">{(r.cost || 0).toLocaleString()} ر.س</TableCell>
                        <TableCell className="text-xs">{r.renewed_by || "-"}</TableCell>
                        <TableCell className="text-xs max-w-[120px] truncate">{r.notes || "-"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Insurance Form Dialog */}
        <Dialog open={showInsForm} onOpenChange={setShowInsForm}>
          <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col" dir="rtl">
            <DialogHeader className="bg-gradient-to-l from-primary/10 to-transparent rounded-t-lg px-4 py-3">
              <DialogTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                {editIns ? `تعديل وثيقة - ${editIns.policy_number}` : "تسجيل وثيقة تأمين جديدة (F-INS-01)"}
              </DialogTitle>
            </DialogHeader>
            <ScrollArea className="flex-1 px-1" dir="ltr">
              <div className="space-y-4 p-4" dir="rtl">
                <div>
                  <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                    <span className="bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center text-[10px]">1</span>
                    بيانات الوثيقة
                  </h3>
                  <div className="grid grid-cols-3 gap-3">
                    <div><Label className="text-xs">رقم الوثيقة</Label><Input value={insForm.policy_number} onChange={e => setInsForm(f => ({ ...f, policy_number: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                    <div><Label className="text-xs">المركبة *</Label><Input value={insForm.vehicle_name} onChange={e => setInsForm(f => ({ ...f, vehicle_name: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                    <div><Label className="text-xs">رقم اللوحة</Label><Input value={insForm.plate_number} onChange={e => setInsForm(f => ({ ...f, plate_number: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                    <div><Label className="text-xs">شركة التأمين *</Label><Input value={insForm.insurance_company} onChange={e => setInsForm(f => ({ ...f, insurance_company: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                    <div>
                      <Label className="text-xs">نوع التأمين</Label>
                      <Select value={insForm.insurance_type} onValueChange={v => setInsForm(f => ({ ...f, insurance_type: v }))}>
                        <SelectTrigger className="mt-1 h-9 text-sm"><SelectValue /></SelectTrigger>
                        <SelectContent>{insuranceTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div><Label className="text-xs">تكلفة التأمين (ر.س)</Label><Input type="number" value={insForm.cost} onChange={e => setInsForm(f => ({ ...f, cost: Number(e.target.value) }))} className="mt-1 h-9 text-sm" /></div>
                    <div><Label className="text-xs">تاريخ البداية</Label><Input type="date" value={insForm.start_date} onChange={e => setInsForm(f => ({ ...f, start_date: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                    <div><Label className="text-xs">تاريخ الانتهاء *</Label><Input type="date" value={insForm.end_date} onChange={e => setInsForm(f => ({ ...f, end_date: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                    <div><Label className="text-xs">بيانات الاتصال</Label><Input value={insForm.contact_info} onChange={e => setInsForm(f => ({ ...f, contact_info: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                    <span className="bg-primary text-primary-foreground rounded-full w-5 h-5 flex items-center justify-center text-[10px]">2</span>
                    تفاصيل التغطية
                  </h3>
                  <div><Label className="text-xs">تفاصيل التغطية</Label><Textarea value={insForm.coverage_details} onChange={e => setInsForm(f => ({ ...f, coverage_details: e.target.value }))} className="mt-1 text-sm min-h-[50px]" /></div>
                  <div className="mt-3"><Label className="text-xs">ملاحظات</Label><Textarea value={insForm.notes} onChange={e => setInsForm(f => ({ ...f, notes: e.target.value }))} className="mt-1 text-sm min-h-[50px]" /></div>
                </div>
              </div>
            </ScrollArea>
            <DialogFooter className="border-t pt-3 gap-2">
              <Button variant="outline" onClick={() => setShowInsForm(false)}>إلغاء</Button>
              <Button onClick={handleInsSave} className="gap-1" disabled={insCreateMut.isPending || insUpdateMut.isPending}>
                <CheckCircle className="h-4 w-4" /> {editIns ? "حفظ التعديلات" : "تسجيل الوثيقة"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* License Form Dialog (with Inspection) */}
        <Dialog open={showLicForm} onOpenChange={setShowLicForm}>
          <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col" dir="rtl">
            <DialogHeader className="bg-gradient-to-l from-secondary/10 to-transparent rounded-t-lg px-4 py-3">
              <DialogTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-secondary" />
                {editLic ? `تعديل ترخيص - ${editLic.license_number}` : "تسجيل ترخيص جديد (F-INS-03)"}
              </DialogTitle>
            </DialogHeader>
            <ScrollArea className="flex-1 px-1" dir="ltr">
              <div className="space-y-4 p-4" dir="rtl">
                <div>
                  <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                    <span className="bg-secondary text-secondary-foreground rounded-full w-5 h-5 flex items-center justify-center text-[10px]">1</span>
                    بيانات الاستمارة
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label className="text-xs">المركبة *</Label><Input value={licForm.vehicle_name} onChange={e => setLicForm(f => ({ ...f, vehicle_name: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                    <div><Label className="text-xs">رقم اللوحة</Label><Input value={licForm.plate_number} onChange={e => setLicForm(f => ({ ...f, plate_number: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                    <div><Label className="text-xs">رقم الترخيص *</Label><Input value={licForm.license_number} onChange={e => setLicForm(f => ({ ...f, license_number: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                    <div><Label className="text-xs">نوع الترخيص</Label><Input value={licForm.license_type} onChange={e => setLicForm(f => ({ ...f, license_type: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                    <div><Label className="text-xs">تاريخ الإصدار</Label><Input type="date" value={licForm.issue_date} onChange={e => setLicForm(f => ({ ...f, issue_date: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                    <div><Label className="text-xs">تاريخ الانتهاء *</Label><Input type="date" value={licForm.end_date} onChange={e => setLicForm(f => ({ ...f, end_date: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                    <div><Label className="text-xs">الرسوم (ر.س)</Label><Input type="number" value={licForm.fees} onChange={e => setLicForm(f => ({ ...f, fees: Number(e.target.value) }))} className="mt-1 h-9 text-sm" /></div>
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                    <span className="bg-secondary text-secondary-foreground rounded-full w-5 h-5 flex items-center justify-center text-[10px]">2</span>
                    الفحص الدوري
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div><Label className="text-xs">تاريخ الفحص</Label><Input type="date" value={licForm.inspection_date} onChange={e => setLicForm(f => ({ ...f, inspection_date: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                    <div><Label className="text-xs">تاريخ انتهاء الفحص</Label><Input type="date" value={licForm.inspection_end_date} onChange={e => setLicForm(f => ({ ...f, inspection_end_date: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                    <div><Label className="text-xs">مركز الفحص</Label><Input value={licForm.inspection_center} onChange={e => setLicForm(f => ({ ...f, inspection_center: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                  </div>
                </div>
                <div><Label className="text-xs">ملاحظات</Label><Textarea value={licForm.notes} onChange={e => setLicForm(f => ({ ...f, notes: e.target.value }))} className="mt-1 text-sm min-h-[50px]" /></div>
              </div>
            </ScrollArea>
            <DialogFooter className="border-t pt-3 gap-2">
              <Button variant="outline" onClick={() => setShowLicForm(false)}>إلغاء</Button>
              <Button onClick={handleLicSave} className="gap-1" disabled={licCreateMut.isPending || licUpdateMut.isPending}>
                <CheckCircle className="h-4 w-4" /> {editLic ? "حفظ التعديلات" : "تسجيل الترخيص"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Renewal Form Dialog */}
        <Dialog open={showRenForm} onOpenChange={setShowRenForm}>
          <DialogContent className="max-w-lg" dir="rtl">
            <DialogHeader className="bg-gradient-to-l from-emerald-500/10 to-transparent rounded-t-lg px-4 py-3">
              <DialogTitle className="flex items-center gap-2">
                <RotateCcw className="h-5 w-5 text-emerald-600" /> تسجيل تجديد وثيقة
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-3 p-2">
              <div className="grid grid-cols-2 gap-3">
                <div><Label className="text-xs">المركبة *</Label><Input value={renForm.vehicle_name} onChange={e => setRenForm(f => ({ ...f, vehicle_name: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                <div><Label className="text-xs">رقم اللوحة</Label><Input value={renForm.plate_number} onChange={e => setRenForm(f => ({ ...f, plate_number: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                <div>
                  <Label className="text-xs">نوع التجديد</Label>
                  <Select value={renForm.renewal_type} onValueChange={v => setRenForm(f => ({ ...f, renewal_type: v }))}>
                    <SelectTrigger className="mt-1 h-9 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>{renewalTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label className="text-xs">تاريخ الانتهاء السابق</Label><Input type="date" value={renForm.old_end_date} onChange={e => setRenForm(f => ({ ...f, old_end_date: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                <div><Label className="text-xs">تاريخ الانتهاء الجديد *</Label><Input type="date" value={renForm.new_end_date} onChange={e => setRenForm(f => ({ ...f, new_end_date: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                <div><Label className="text-xs">تاريخ التجديد</Label><Input type="date" value={renForm.renewal_date} onChange={e => setRenForm(f => ({ ...f, renewal_date: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
                <div><Label className="text-xs">التكلفة (ر.س)</Label><Input type="number" value={renForm.cost} onChange={e => setRenForm(f => ({ ...f, cost: Number(e.target.value) }))} className="mt-1 h-9 text-sm" /></div>
                <div><Label className="text-xs">جهة التجديد</Label><Input value={renForm.renewed_by} onChange={e => setRenForm(f => ({ ...f, renewed_by: e.target.value }))} className="mt-1 h-9 text-sm" /></div>
              </div>
              <div><Label className="text-xs">ملاحظات</Label><Textarea value={renForm.notes} onChange={e => setRenForm(f => ({ ...f, notes: e.target.value }))} className="mt-1 text-sm min-h-[50px]" /></div>
            </div>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setShowRenForm(false)}>إلغاء</Button>
              <Button onClick={handleRenSave} className="gap-1 bg-emerald-600 hover:bg-emerald-700" disabled={renCreateMut.isPending}>
                <CheckCircle className="h-4 w-4" /> تسجيل التجديد
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Insurance Detail Sheet */}
        <Sheet open={!!detailIns} onOpenChange={() => setDetailIns(null)}>
          <SheetContent side="left" className="w-[440px] sm:w-[500px]">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2"><Shield className="h-5 w-5 text-primary" /> وثيقة تأمين - {detailIns?.policy_number}</SheetTitle>
            </SheetHeader>
            {detailIns && (
              <ScrollArea className="h-[calc(100vh-80px)] mt-4">
                <div className="space-y-4 pr-4" dir="rtl">
                  <DetailSection title="بيانات الوثيقة">
                    <DetailRow label="رقم الوثيقة" value={detailIns.policy_number} />
                    <DetailRow label="المركبة" value={detailIns.vehicle_name} />
                    <DetailRow label="اللوحة" value={detailIns.plate_number || "-"} />
                    <DetailRow label="شركة التأمين" value={detailIns.insurance_company} />
                    <DetailRow label="نوع التأمين" value={detailIns.insurance_type} />
                    <DetailRow label="التكلفة" value={`${detailIns.cost.toLocaleString()} ر.س`} />
                    <DetailRow label="تاريخ البداية" value={detailIns.start_date} />
                    <DetailRow label="تاريخ الانتهاء" value={detailIns.end_date} />
                    {(() => { const d = getDaysRemaining(detailIns.end_date); return <DetailRow label="المتبقي" value={daysLabel(d)} highlight={d <= 0 ? "destructive" : d <= 30 ? "warning" : "success"} />; })()}
                  </DetailSection>
                  {detailIns.coverage_details && <DetailSection title="تفاصيل التغطية"><p className="text-xs">{detailIns.coverage_details}</p></DetailSection>}
                  {detailIns.notes && <div className="bg-muted/50 rounded-lg p-3"><Label className="text-xs text-muted-foreground">ملاحظات</Label><p className="text-sm mt-1">{detailIns.notes}</p></div>}
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="gap-1 flex-1" onClick={() => printInsurance(detailIns)}><Printer className="h-3.5 w-3.5" /> طباعة</Button>
                    <Button size="sm" className="gap-1 flex-1 bg-emerald-600 hover:bg-emerald-700" onClick={() => openRenewFromIns(detailIns)}><RotateCcw className="h-3.5 w-3.5" /> تجديد</Button>
                  </div>
                </div>
              </ScrollArea>
            )}
          </SheetContent>
        </Sheet>

        {/* License Detail Sheet */}
        <Sheet open={!!detailLic} onOpenChange={() => setDetailLic(null)}>
          <SheetContent side="left" className="w-[440px] sm:w-[500px]">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2"><FileText className="h-5 w-5 text-secondary" /> ترخيص - {detailLic?.license_number}</SheetTitle>
            </SheetHeader>
            {detailLic && (
              <ScrollArea className="h-[calc(100vh-80px)] mt-4">
                <div className="space-y-4 pr-4" dir="rtl">
                  <DetailSection title="بيانات الاستمارة">
                    <DetailRow label="المركبة" value={detailLic.vehicle_name} />
                    <DetailRow label="اللوحة" value={detailLic.plate_number || "-"} />
                    <DetailRow label="رقم الترخيص" value={detailLic.license_number} />
                    <DetailRow label="النوع" value={detailLic.license_type || "استمارة"} />
                    <DetailRow label="تاريخ الإصدار" value={detailLic.issue_date} />
                    <DetailRow label="تاريخ الانتهاء" value={detailLic.end_date} />
                    {(() => { const d = getDaysRemaining(detailLic.end_date); return <DetailRow label="متبقي الرخصة" value={daysLabel(d)} highlight={d <= 0 ? "destructive" : d <= 30 ? "warning" : "success"} />; })()}
                    <DetailRow label="الرسوم" value={`${(detailLic.fees || 0).toLocaleString()} ر.س`} />
                  </DetailSection>
                  <DetailSection title="الفحص الدوري">
                    <DetailRow label="تاريخ الفحص" value={detailLic.inspection_date || "-"} />
                    <DetailRow label="تاريخ انتهاء الفحص" value={detailLic.inspection_end_date || "-"} />
                    {detailLic.inspection_end_date && (() => { const d = getDaysRemaining(detailLic.inspection_end_date); return <DetailRow label="متبقي الفحص" value={daysLabel(d)} highlight={d <= 0 ? "destructive" : d <= 30 ? "warning" : "success"} />; })()}
                    <DetailRow label="مركز الفحص" value={detailLic.inspection_center || "-"} />
                  </DetailSection>
                  {detailLic.notes && <div className="bg-muted/50 rounded-lg p-3"><Label className="text-xs text-muted-foreground">ملاحظات</Label><p className="text-sm mt-1">{detailLic.notes}</p></div>}
                  <Button size="sm" className="gap-1 w-full bg-emerald-600 hover:bg-emerald-700" onClick={() => openRenewFromLic(detailLic)}><RotateCcw className="h-3.5 w-3.5" /> تسجيل تجديد</Button>
                </div>
              </ScrollArea>
            )}
          </SheetContent>
        </Sheet>

        <ConfirmDialog
          open={!!deleteTarget}
          onOpenChange={() => setDeleteTarget(null)}
          title={deleteTarget?.type === "ins" ? "حذف وثيقة التأمين" : "حذف الترخيص"}
          description={`هل أنت متأكد من حذف ${deleteTarget?.label}؟`}
          onConfirm={handleDelete}
        />

        <FleetAIPanel context={aiContext} activeTab="definitions" />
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
        highlight === "destructive" ? "text-destructive font-bold" : highlight === "success" ? "text-emerald-600 font-bold" : highlight === "warning" ? "text-amber-600 font-bold" : ""
      }`}>{value}</span>
    </div>
  );
}
