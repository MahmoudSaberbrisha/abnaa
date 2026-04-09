import { FormTabs, FormTabItem } from "@/components/ui/form-tabs"
import { useState, useMemo, useEffect } from "react";
import { Layout } from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { toast } from "@/components/ui/sonner";
import { StatCard } from "@/components/StatCard";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { RowActionsMenu } from "@/components/RowActionsMenu";
import { FleetAIPanel } from "@/components/fleet/FleetAIPanel";
import AttachmentManager, { type AttachmentInfo } from "@/components/facilities/AttachmentManager";
import { supabase } from "@/integrations/supabase/client";
import {
  Car, Plus, Search, CheckCircle2, AlertTriangle, XCircle, Eye, Pencil,
  FileDown, Printer, Clock, MapPin, Users, Shield, Calendar,
  Phone, Hash, Building2, Briefcase, Trash2, Paperclip, FileText,
  Route, ArrowDown, CircleDot, Play, Square, Star, Send, UserCheck,
  ChevronLeft, ChevronRight, RefreshCw
} from "lucide-react";

// ===== Types & Constants =====
interface TransportRequest {
  id: string;
  request_number: string;
  title: string;
  requester_name: string;
  requester_department: string;
  requester_phone: string;
  request_date: string;
  trip_date: string;
  trip_time: string;
  return_date: string;
  return_time: string;
  destination: string;
  pickup_location: string;
  purpose: string;
  passengers_count: number;
  passengers_names: string[];
  vehicle_type: string;
  assigned_vehicle: string;
  assigned_driver: string;
  priority: string;
  status: string;
  workflow_stage: string;
  reviewer_name: string;
  reviewer_notes: string;
  reviewed_at: string;
  approved_by: string;
  approval_notes: string;
  approved_at: string;
  scheduled_by: string;
  scheduled_at: string;
  trip_started_at: string;
  trip_ended_at: string;
  mileage_start: number;
  mileage_end: number;
  closure_notes: string;
  closed_by: string;
  closed_at: string;
  rating: number;
  feedback: string;
  attachments: AttachmentInfo[];
  notes: string;
  created_at: string;
}

const WORKFLOW_STAGES = [
  { key: "طلب مركبة", label: "طلب مركبة", icon: Car, color: "bg-sky-500" },
  { key: "مراجعة الطلب", label: "مراجعة الطلب", icon: Eye, color: "bg-amber-500" },
  { key: "اعتماد المشرف", label: "اعتماد المشرف", icon: Shield, color: "bg-violet-500" },
  { key: "جدولة المركبة", label: "جدولة المركبة", icon: Calendar, color: "bg-indigo-500" },
  { key: "تنفيذ الرحلة", label: "تنفيذ الرحلة", icon: Play, color: "bg-emerald-500" },
  { key: "إغلاق الطلب", label: "إغلاق الطلب", icon: CheckCircle2, color: "bg-teal-500" },
];

const statusColor: Record<string, string> = {
  "طلب جديد": "bg-sky-100 text-sky-700 border-sky-200",
  "قيد المراجعة": "bg-amber-100 text-amber-700 border-amber-200",
  "معتمد": "bg-emerald-100 text-emerald-700 border-emerald-200",
  "مرفوض": "bg-red-100 text-red-700 border-red-200",
  "مجدول": "bg-indigo-100 text-indigo-700 border-indigo-200",
  "قيد التنفيذ": "bg-violet-100 text-violet-700 border-violet-200",
  "مكتمل": "bg-teal-100 text-teal-700 border-teal-200",
  "ملغي": "bg-gray-100 text-gray-700 border-gray-200",
};

const priorityColor: Record<string, string> = {
  "عاجلة": "bg-red-100 text-red-700",
  "عالية": "bg-orange-100 text-orange-700",
  "عادية": "bg-blue-100 text-blue-700",
  "منخفضة": "bg-gray-100 text-gray-600",
};

const emptyForm = {
  title: "", requester_name: "", requester_department: "", requester_phone: "",
  trip_date: new Date().toISOString().split("T")[0], trip_time: "08:00",
  return_date: "", return_time: "", destination: "", pickup_location: "المقر الرئيسي",
  purpose: "", passengers_count: 1, passengers_names: [] as string[],
  vehicle_type: "سيارة", priority: "عادية", notes: "",
};

export default function TransportRequests() {
  const [requests, setRequests] = useState<TransportRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStage, setFilterStage] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [filterDepartment, setFilterDepartment] = useState("all");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedRequest, setSelectedRequest] = useState<TransportRequest | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [formTab, setFormTab] = useState("request");
  const [formAttachments, setFormAttachments] = useState<AttachmentInfo[]>([]);
  const [showAI, setShowAI] = useState(false);

  // Workflow action dialogs
  const [showReviewDialog, setShowReviewDialog] = useState(false);
  const [showApprovalDialog, setShowApprovalDialog] = useState(false);
  const [showScheduleDialog, setShowScheduleDialog] = useState(false);
  const [showStartTripDialog, setShowStartTripDialog] = useState(false);
  const [showCloseTripDialog, setShowCloseTripDialog] = useState(false);
  const [workflowForm, setWorkflowForm] = useState<any>({});

  // ===== Data Fetching =====
  const fetchRequests = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("transport_requests")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      toast.error("خطأ في جلب البيانات");
    } else {
      setRequests((data || []).map((r: any) => ({
        ...r,
        trip_time: r.trip_time || "",
        return_time: r.return_time || "",
        passengers_names: r.passengers_names || [],
        attachments: r.attachments || [],
      })));
    }
    setLoading(false);
  };

  useEffect(() => { fetchRequests(); }, []);

  // ===== Realtime =====
  useEffect(() => {
    const channel = supabase
      .channel("transport_requests_changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "transport_requests" }, () => {
        fetchRequests();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  // ===== Filtered Data =====
  const departments = useMemo(() => [...new Set(requests.map(r => r.requester_department).filter(Boolean))], [requests]);

  const filtered = useMemo(() => {
    return requests.filter(r => {
      if (search && !r.title.includes(search) && !r.requester_name.includes(search) && !r.request_number.includes(search) && !r.destination?.includes(search)) return false;
      if (filterStage !== "all" && r.workflow_stage !== filterStage) return false;
      if (filterStatus !== "all" && r.status !== filterStatus) return false;
      if (filterPriority !== "all" && r.priority !== filterPriority) return false;
      if (filterDepartment !== "all" && r.requester_department !== filterDepartment) return false;
      if (filterDateFrom && r.trip_date < filterDateFrom) return false;
      if (filterDateTo && r.trip_date > filterDateTo) return false;
      return true;
    });
  }, [requests, search, filterStage, filterStatus, filterPriority, filterDepartment, filterDateFrom, filterDateTo]);

  const hasActiveFilters = filterStatus !== "all" || filterPriority !== "all" || filterDepartment !== "all" || filterDateFrom || filterDateTo;
  const clearFilters = () => { setFilterStatus("all"); setFilterPriority("all"); setFilterDepartment("all"); setFilterDateFrom(""); setFilterDateTo(""); setFilterStage("all"); setSearch(""); };

  // ===== KPIs =====
  const kpis = useMemo(() => ({
    total: requests.length,
    pending: requests.filter(r => r.workflow_stage === "طلب مركبة" || r.workflow_stage === "مراجعة الطلب").length,
    approved: requests.filter(r => r.status === "معتمد" || r.workflow_stage === "جدولة المركبة").length,
    inProgress: requests.filter(r => r.workflow_stage === "تنفيذ الرحلة").length,
    completed: requests.filter(r => r.workflow_stage === "إغلاق الطلب").length,
    rejected: requests.filter(r => r.status === "مرفوض").length,
  }), [requests]);

  // ===== CRUD =====
  const generateNumber = () => `TR-${Date.now().toString().slice(-6)}`;

  const handleSave = async () => {
    if (!form.title || !form.requester_name || !form.trip_date || !form.destination) {
      toast.error("يرجى تعبئة الحقول المطلوبة");
      return;
    }
    const payload: any = {
      title: form.title,
      requester_name: form.requester_name,
      requester_department: form.requester_department,
      requester_phone: form.requester_phone,
      trip_date: form.trip_date,
      trip_time: form.trip_time || null,
      return_date: form.return_date || null,
      return_time: form.return_time || null,
      destination: form.destination,
      pickup_location: form.pickup_location,
      purpose: form.purpose,
      passengers_count: form.passengers_count,
      passengers_names: form.passengers_names,
      vehicle_type: form.vehicle_type,
      priority: form.priority,
      notes: form.notes,
      attachments: formAttachments,
      updated_at: new Date().toISOString(),
    };

    if (editingId) {
      const { error } = await supabase.from("transport_requests").update(payload).eq("id", editingId);
      if (error) { toast.error("خطأ في التحديث"); return; }
      toast.success("تم تحديث الطلب بنجاح");
    } else {
      payload.request_number = generateNumber();
      payload.request_date = new Date().toISOString().split("T")[0];
      payload.status = "طلب جديد";
      payload.workflow_stage = "طلب مركبة";
      const { error } = await supabase.from("transport_requests").insert(payload);
      if (error) { toast.error("خطأ في الحفظ"); return; }
      toast.success("تم إنشاء طلب النقل بنجاح");
    }
    resetForm();
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    const { error } = await supabase.from("transport_requests").delete().eq("id", deleteId);
    if (error) { toast.error("خطأ في الحذف"); return; }
    toast.success("تم حذف الطلب");
    setShowDelete(false);
    setDeleteId(null);
  };

  const resetForm = () => {
    setForm({ ...emptyForm });
    setFormAttachments([]);
    setFormTab("request");
    setEditingId(null);
    setShowForm(false);
  };

  const openEdit = (r: TransportRequest) => {
    setEditingId(r.id);
    setForm({
      title: r.title, requester_name: r.requester_name, requester_department: r.requester_department || "",
      requester_phone: r.requester_phone || "", trip_date: r.trip_date, trip_time: r.trip_time || "",
      return_date: r.return_date || "", return_time: r.return_time || "", destination: r.destination || "",
      pickup_location: r.pickup_location || "", purpose: r.purpose || "", passengers_count: r.passengers_count || 1,
      passengers_names: r.passengers_names || [], vehicle_type: r.vehicle_type || "سيارة",
      priority: r.priority || "عادية", notes: r.notes || "",
    });
    setFormAttachments(r.attachments || []);
    setFormTab("request");
    setShowForm(true);
  };

  // ===== Workflow Actions =====
  const advanceWorkflow = async (id: string, updates: any) => {
    const { error } = await supabase.from("transport_requests").update({
      ...updates,
      updated_at: new Date().toISOString(),
    }).eq("id", id);
    if (error) { toast.error("خطأ في تحديث حالة الطلب"); return; }
    toast.success("تم تحديث حالة الطلب بنجاح");
    fetchRequests();
  };

  const handleReview = async () => {
    if (!selectedRequest) return;
    await advanceWorkflow(selectedRequest.id, {
      workflow_stage: "اعتماد المشرف",
      status: "قيد المراجعة",
      reviewer_name: workflowForm.reviewer_name || "مراجع النظام",
      reviewer_notes: workflowForm.reviewer_notes || "",
      reviewed_at: new Date().toISOString(),
    });
    setShowReviewDialog(false);
    setWorkflowForm({});
  };

  const handleApproval = async (approved: boolean) => {
    if (!selectedRequest) return;
    await advanceWorkflow(selectedRequest.id, {
      workflow_stage: approved ? "جدولة المركبة" : "إغلاق الطلب",
      status: approved ? "معتمد" : "مرفوض",
      approved_by: workflowForm.approved_by || "المشرف",
      approval_notes: workflowForm.approval_notes || "",
      approved_at: new Date().toISOString(),
    });
    setShowApprovalDialog(false);
    setWorkflowForm({});
  };

  const handleSchedule = async () => {
    if (!selectedRequest) return;
    if (!workflowForm.assigned_vehicle || !workflowForm.assigned_driver) {
      toast.error("يرجى تحديد المركبة والسائق");
      return;
    }
    await advanceWorkflow(selectedRequest.id, {
      workflow_stage: "تنفيذ الرحلة",
      status: "مجدول",
      assigned_vehicle: workflowForm.assigned_vehicle,
      assigned_driver: workflowForm.assigned_driver,
      scheduled_by: workflowForm.scheduled_by || "منسق النقل",
      scheduled_at: new Date().toISOString(),
    });
    setShowScheduleDialog(false);
    setWorkflowForm({});
  };

  const handleStartTrip = async () => {
    if (!selectedRequest) return;
    await advanceWorkflow(selectedRequest.id, {
      status: "قيد التنفيذ",
      trip_started_at: new Date().toISOString(),
      mileage_start: workflowForm.mileage_start || 0,
    });
    setShowStartTripDialog(false);
    setWorkflowForm({});
  };

  const handleCloseTrip = async () => {
    if (!selectedRequest) return;
    await advanceWorkflow(selectedRequest.id, {
      workflow_stage: "إغلاق الطلب",
      status: "مكتمل",
      trip_ended_at: new Date().toISOString(),
      mileage_end: workflowForm.mileage_end || 0,
      closure_notes: workflowForm.closure_notes || "",
      closed_by: workflowForm.closed_by || "منسق النقل",
      closed_at: new Date().toISOString(),
      rating: workflowForm.rating || null,
      feedback: workflowForm.feedback || "",
    });
    setShowCloseTripDialog(false);
    setWorkflowForm({});
  };

  const handleCancel = async (r: TransportRequest) => {
    await advanceWorkflow(r.id, {
      workflow_stage: "إغلاق الطلب",
      status: "ملغي",
      closure_notes: "تم إلغاء الطلب",
      closed_at: new Date().toISOString(),
    });
  };

  // ===== Export / Print =====
  const exportCsv = () => {
    const headers = ["رقم الطلب", "العنوان", "مقدم الطلب", "الإدارة", "تاريخ الرحلة", "الوجهة", "الحالة", "المرحلة"];
    const rows = filtered.map(r => [r.request_number, r.title, r.requester_name, r.requester_department, r.trip_date, r.destination, r.status, r.workflow_stage]);
    const csv = "\uFEFF" + [headers, ...rows].map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `transport_requests_${new Date().toISOString().split("T")[0]}.csv`;
    a.click(); URL.revokeObjectURL(url);
    toast.success("تم تصدير البيانات");
  };

  const printTable = () => {
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(`<html dir="rtl"><head><title>طلبات النقل</title><style>
      body{font-family:Arial;padding:20px}table{width:100%;border-collapse:collapse;margin-top:20px}
      th,td{border:1px solid #ddd;padding:8px;text-align:right;font-size:12px}th{background:#f0f0f0}
      h1{font-size:18px;color:#333}.header{display:flex;justify-content:space-between;align-items:center}
    </style></head><body>
    <div class="header"><h1>تقرير طلبات النقل</h1><span>${new Date().toLocaleDateString("ar-SA")}</span></div>
    <table><thead><tr><th>رقم الطلب</th><th>العنوان</th><th>مقدم الطلب</th><th>تاريخ الرحلة</th><th>الوجهة</th><th>المركبة</th><th>السائق</th><th>الحالة</th><th>المرحلة</th></tr></thead><tbody>
    ${filtered.map(r => `<tr><td>${r.request_number}</td><td>${r.title}</td><td>${r.requester_name}</td><td>${r.trip_date}</td><td>${r.destination || "-"}</td><td>${r.assigned_vehicle || "-"}</td><td>${r.assigned_driver || "-"}</td><td>${r.status}</td><td>${r.workflow_stage}</td></tr>`).join("")}
    </tbody></table></body></html>`);
    w.document.close(); w.print();
  };

  // ===== Workflow Map Component =====
  const WorkflowMap = ({ currentStage }: { currentStage: string }) => {
    const currentIdx = WORKFLOW_STAGES.findIndex(s => s.key === currentStage);
    return (
      <div className="flex items-center gap-1 overflow-x-auto py-3 px-2">
        {WORKFLOW_STAGES.map((stage, idx) => {
          const Icon = stage.icon;
          const isActive = idx === currentIdx;
          const isDone = idx < currentIdx;
          const isFuture = idx > currentIdx;
          return (
            <div key={stage.key} className="flex items-center gap-1">
              <div className={`flex flex-col items-center gap-1 min-w-[70px] ${isFuture ? "opacity-40" : ""}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold
                  ${isDone ? "bg-emerald-500" : isActive ? stage.color : "bg-muted"}`}>
                  {isDone ? <CheckCircle2 className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                </div>
                <span className={`text-[10px] text-center leading-tight ${isActive ? "font-bold text-foreground" : "text-muted-foreground"}`}>
                  {stage.label}
                </span>
              </div>
              {idx < WORKFLOW_STAGES.length - 1 && (
                <div className={`w-6 h-0.5 mt-[-14px] ${isDone ? "bg-emerald-400" : "bg-muted"}`} />
              )}
            </div>
          );
        })}
      </div>
    );
  };

  // ===== Get workflow action for a request =====
  const getWorkflowAction = (r: TransportRequest) => {
    if (r.status === "مرفوض" || r.status === "ملغي" || r.status === "مكتمل") return null;
    switch (r.workflow_stage) {
      case "طلب مركبة": return { label: "مراجعة", icon: Eye, action: () => { setSelectedRequest(r); setWorkflowForm({}); setShowReviewDialog(true); } };
      case "مراجعة الطلب": return { label: "اعتماد", icon: Shield, action: () => { setSelectedRequest(r); setWorkflowForm({}); setShowApprovalDialog(true); } };
      case "اعتماد المشرف": return { label: "اعتماد", icon: Shield, action: () => { setSelectedRequest(r); setWorkflowForm({}); setShowApprovalDialog(true); } };
      case "جدولة المركبة": return { label: "جدولة", icon: Calendar, action: () => { setSelectedRequest(r); setWorkflowForm({}); setShowScheduleDialog(true); } };
      case "تنفيذ الرحلة":
        if (!r.trip_started_at) return { label: "بدء الرحلة", icon: Play, action: () => { setSelectedRequest(r); setWorkflowForm({}); setShowStartTripDialog(true); } };
        return { label: "إغلاق", icon: Square, action: () => { setSelectedRequest(r); setWorkflowForm({}); setShowCloseTripDialog(true); } };
      default: return null;
    }
  };

  // ===== AI Context =====
  const aiContext = `طلبات النقل: إجمالي ${kpis.total}، معلقة ${kpis.pending}، معتمدة ${kpis.approved}، قيد التنفيذ ${kpis.inProgress}، مكتملة ${kpis.completed}، مرفوضة ${kpis.rejected}`;

  return (
    <Layout title="طلبات النقل" subtitle="إدارة طلبات المركبات والرحلات">
      <div className="space-y-6 p-4" dir="rtl">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Route className="h-6 w-6 text-primary" /> طلبات النقل
            </h1>
            <p className="text-muted-foreground text-sm">طلب مركبة – اعتماد – جدولة – تنفيذ – إغلاق</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button variant="outline" size="sm" onClick={exportCsv}><FileDown className="h-4 w-4 ml-1" />تصدير</Button>
            <Button variant="outline" size="sm" onClick={printTable}><Printer className="h-4 w-4 ml-1" />طباعة</Button>
            <Button onClick={() => { resetForm(); setShowForm(true); }} className="gap-2 bg-primary hover:bg-primary/90">
              <Plus className="h-4 w-4" /> طلب نقل جديد
            </Button>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard title="إجمالي الطلبات" value={kpis.total} icon={FileText} variant="blue" />
          <StatCard title="معلقة" value={kpis.pending} icon={Clock} variant="amber" />
          <StatCard title="معتمدة" value={kpis.approved} icon={CheckCircle2} variant="emerald" />
          <StatCard title="قيد التنفيذ" value={kpis.inProgress} icon={Play} variant="violet" />
          <StatCard title="مكتملة" value={kpis.completed} icon={Square} variant="teal" />
          <StatCard title="مرفوضة" value={kpis.rejected} icon={XCircle} variant="rose" />
        </div>

        {/* Workflow Stage Filter */}
        <div className="flex gap-2 flex-wrap">
          <Button variant={filterStage === "all" ? "default" : "outline"} size="sm" onClick={() => setFilterStage("all")}>الكل</Button>
          {WORKFLOW_STAGES.map(s => (
            <Button key={s.key} variant={filterStage === s.key ? "default" : "outline"} size="sm" onClick={() => setFilterStage(s.key)}>
              {s.label} ({requests.filter(r => r.workflow_stage === s.key).length})
            </Button>
          ))}
        </div>

        {/* Search & Filters */}
        <Card><CardContent className="p-4 space-y-3">
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
            <div className="col-span-2">
              <div className="relative">
                <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث بالرقم، العنوان، مقدم الطلب، الوجهة..." value={search} onChange={e => setSearch(e.target.value)} className="ps-9" />
              </div>
            </div>
            <div>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger><SelectValue placeholder="الحالة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الحالات</SelectItem>
                  <SelectItem value="طلب جديد">طلب جديد</SelectItem>
                  <SelectItem value="قيد المراجعة">قيد المراجعة</SelectItem>
                  <SelectItem value="معتمد">معتمد</SelectItem>
                  <SelectItem value="مرفوض">مرفوض</SelectItem>
                  <SelectItem value="مجدول">مجدول</SelectItem>
                  <SelectItem value="قيد التنفيذ">قيد التنفيذ</SelectItem>
                  <SelectItem value="مكتمل">مكتمل</SelectItem>
                  <SelectItem value="ملغي">ملغي</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Select value={filterPriority} onValueChange={setFilterPriority}>
                <SelectTrigger><SelectValue placeholder="الأولوية" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الأولويات</SelectItem>
                  <SelectItem value="عاجلة">عاجلة</SelectItem>
                  <SelectItem value="عالية">عالية</SelectItem>
                  <SelectItem value="عادية">عادية</SelectItem>
                  <SelectItem value="منخفضة">منخفضة</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Select value={filterDepartment} onValueChange={setFilterDepartment}>
                <SelectTrigger><SelectValue placeholder="الإدارة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الإدارات</SelectItem>
                  {departments.map(d => <SelectItem key={d} value={d!}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2">
              <Input type="date" value={filterDateFrom} onChange={e => setFilterDateFrom(e.target.value)} placeholder="من تاريخ" title="من تاريخ" />
              <Input type="date" value={filterDateTo} onChange={e => setFilterDateTo(e.target.value)} placeholder="إلى تاريخ" title="إلى تاريخ" />
            </div>
          </div>
          {hasActiveFilters && (
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="text-xs">{filtered.length} نتيجة</Badge>
              <Button variant="ghost" size="sm" onClick={clearFilters} className="text-xs text-muted-foreground h-7">
                <RefreshCw className="h-3 w-3 ml-1" /> مسح الفلاتر
              </Button>
            </div>
          )}
        </CardContent></Card>

        {/* Table */}
        <Card><CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="text-right">رقم الطلب</TableHead>
                <TableHead className="text-right">العنوان</TableHead>
                <TableHead className="text-right">مقدم الطلب</TableHead>
                <TableHead className="text-right">تاريخ الرحلة</TableHead>
                <TableHead className="text-right">الوجهة</TableHead>
                <TableHead className="text-right">الأولوية</TableHead>
                <TableHead className="text-right">المرحلة</TableHead>
                <TableHead className="text-right">الحالة</TableHead>
                <TableHead className="text-right">إجراء التدفق</TableHead>
                <TableHead className="text-center w-[50px]">⋮</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">جاري التحميل...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">لا توجد طلبات</TableCell></TableRow>
              ) : filtered.map(r => {
                const wfAction = getWorkflowAction(r);
                return (
                  <TableRow key={r.id} className="hover:bg-muted/30">
                    <TableCell className="font-mono text-xs">{r.request_number}</TableCell>
                    <TableCell className="font-medium">{r.title}</TableCell>
                    <TableCell>{r.requester_name}</TableCell>
                    <TableCell>{r.trip_date}</TableCell>
                    <TableCell>{r.destination || "-"}</TableCell>
                    <TableCell><Badge className={priorityColor[r.priority] || ""}>{r.priority}</Badge></TableCell>
                    <TableCell><Badge variant="outline" className="text-xs">{r.workflow_stage}</Badge></TableCell>
                    <TableCell><Badge className={statusColor[r.status] || ""}>{r.status}</Badge></TableCell>
                    <TableCell>
                      {wfAction ? (
                        <Button size="sm" variant="outline" className="gap-1 text-xs h-7" onClick={wfAction.action}>
                          <wfAction.icon className="h-3 w-3" /> {wfAction.label}
                        </Button>
                      ) : <span className="text-xs text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell>
                      <RowActionsMenu
                        onView={() => { setSelectedRequest(r); setShowDetail(true); }}
                        onEdit={r.status !== "مكتمل" && r.status !== "ملغي" ? () => openEdit(r) : undefined}
                        onDelete={() => { setDeleteId(r.id); setShowDelete(true); }}
                        onPrint={() => {
                          const w = window.open("", "_blank");
                          if (!w) return;
                          w.document.write(`<html dir="rtl"><head><title>${r.request_number}</title><style>body{font-family:Arial;padding:30px}h1{font-size:20px}table{width:100%;border-collapse:collapse;margin:15px 0}td,th{border:1px solid #ccc;padding:8px;text-align:right;font-size:13px}th{background:#f5f5f5;width:30%}</style></head><body>
                          <h1>طلب نقل: ${r.request_number}</h1>
                          <table><tr><th>العنوان</th><td>${r.title}</td></tr><tr><th>مقدم الطلب</th><td>${r.requester_name}</td></tr><tr><th>الإدارة</th><td>${r.requester_department || "-"}</td></tr><tr><th>تاريخ الرحلة</th><td>${r.trip_date}</td></tr><tr><th>الوجهة</th><td>${r.destination || "-"}</td></tr><tr><th>الغرض</th><td>${r.purpose || "-"}</td></tr><tr><th>نوع المركبة</th><td>${r.vehicle_type}</td></tr><tr><th>المركبة</th><td>${r.assigned_vehicle || "-"}</td></tr><tr><th>السائق</th><td>${r.assigned_driver || "-"}</td></tr><tr><th>الحالة</th><td>${r.status}</td></tr><tr><th>المرحلة</th><td>${r.workflow_stage}</td></tr></table></body></html>`);
                          w.document.close(); w.print();
                        }}
                        extraActions={r.status !== "مكتمل" && r.status !== "ملغي" && r.status !== "مرفوض" ? [
                          { label: "إلغاء الطلب", icon: <XCircle className="h-4 w-4" />, onClick: () => handleCancel(r), destructive: true }
                        ] : undefined}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent></Card>

        {/* ===== Add/Edit Dialog ===== */}
        <Dialog open={showForm} onOpenChange={v => { if (!v) resetForm(); }}>
          <DialogContent className="max-w-3xl max-h-[95vh]" dir="rtl">
            <DialogHeader className="dialog-header-brand">
              <DialogTitle className="flex items-center gap-2">
                <div className="section-number">{editingId ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}</div>
                {editingId ? "تعديل طلب النقل" : "طلب نقل جديد"}
              </DialogTitle>
              <DialogDescription>يرجى تعبئة بيانات الطلب بالكامل</DialogDescription>
            </DialogHeader>
            <Tabs value={formTab} onValueChange={setFormTab} dir="rtl">
              <FormTabs
                tabs={[
                  { id: "request", label: "بيانات الطلب", icon: FileText },
                  { id: "trip", label: "تفاصيل الرحلة", icon: Route },
                  { id: "attachments", label: "المستندات والوثائق", icon: Paperclip },
                ] as FormTabItem[]}
                activeTab={formTab}
                onTabChange={setFormTab}
                className="mb-3"
              />
              <div className="overflow-y-auto max-h-[calc(90vh-220px)]">
                <TabsContent value="request">
                  <div className="form-container space-y-4">
                    <div className="grid grid-cols-3 gap-3">
                      <div><Label>عنوان الطلب *</Label><Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="مثال: نقل موظفين للفرع الشمالي" /></div>
                      <div><Label>مقدم الطلب *</Label><Input value={form.requester_name} onChange={e => setForm(p => ({ ...p, requester_name: e.target.value }))} /></div>
                      <div><Label>الإدارة</Label><Input value={form.requester_department} onChange={e => setForm(p => ({ ...p, requester_department: e.target.value }))} /></div>
                      <div><Label>هاتف مقدم الطلب</Label><Input value={form.requester_phone} onChange={e => setForm(p => ({ ...p, requester_phone: e.target.value }))} /></div>
                      <div><Label>الأولوية</Label>
                        <Select value={form.priority} onValueChange={v => setForm(p => ({ ...p, priority: v }))}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="عاجلة">عاجلة</SelectItem>
                            <SelectItem value="عالية">عالية</SelectItem>
                            <SelectItem value="عادية">عادية</SelectItem>
                            <SelectItem value="منخفضة">منخفضة</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div><Label>نوع المركبة</Label>
                        <Select value={form.vehicle_type} onValueChange={v => setForm(p => ({ ...p, vehicle_type: v }))}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="سيارة">سيارة</SelectItem>
                            <SelectItem value="حافلة صغيرة">حافلة صغيرة</SelectItem>
                            <SelectItem value="حافلة كبيرة">حافلة كبيرة</SelectItem>
                            <SelectItem value="شاحنة">شاحنة</SelectItem>
                            <SelectItem value="نقل خفيف">نقل خفيف</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div><Label>الغرض من الرحلة</Label><Textarea value={form.purpose} onChange={e => setForm(p => ({ ...p, purpose: e.target.value }))} rows={2} /></div>
                    <div><Label>ملاحظات</Label><Textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} rows={2} /></div>
                  </div>
                </TabsContent>
                <TabsContent value="trip">
                  <div className="form-container space-y-4">
                    <div className="grid grid-cols-3 gap-3">
                      <div><Label>تاريخ الرحلة *</Label><Input type="date" value={form.trip_date} onChange={e => setForm(p => ({ ...p, trip_date: e.target.value }))} /></div>
                      <div><Label>وقت الانطلاق</Label><Input type="time" value={form.trip_time} onChange={e => setForm(p => ({ ...p, trip_time: e.target.value }))} /></div>
                      <div><Label>تاريخ العودة</Label><Input type="date" value={form.return_date} onChange={e => setForm(p => ({ ...p, return_date: e.target.value }))} /></div>
                      <div><Label>وقت العودة</Label><Input type="time" value={form.return_time} onChange={e => setForm(p => ({ ...p, return_time: e.target.value }))} /></div>
                      <div><Label>الوجهة *</Label><Input value={form.destination} onChange={e => setForm(p => ({ ...p, destination: e.target.value }))} /></div>
                      <div><Label>نقطة الانطلاق</Label><Input value={form.pickup_location} onChange={e => setForm(p => ({ ...p, pickup_location: e.target.value }))} /></div>
                      <div><Label>عدد الركاب</Label><Input type="number" min={1} value={form.passengers_count} onChange={e => setForm(p => ({ ...p, passengers_count: parseInt(e.target.value) || 1 }))} /></div>
                    </div>
                  </div>
                </TabsContent>
                <TabsContent value="attachments">
                  <div className="form-container">
                    <AttachmentManager recordId={editingId || "new"} attachments={formAttachments} onAttachmentsChange={setFormAttachments} />
                  </div>
                </TabsContent>
              </div>
            </Tabs>
            <DialogFooter className="gap-2 pt-3 border-t">
              <Button variant="outline" onClick={resetForm}>إلغاء</Button>
              <Button onClick={handleSave} className="bg-primary">{editingId ? "تحديث" : "إرسال الطلب"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ===== Detail Sheet ===== */}
        <Sheet open={showDetail} onOpenChange={setShowDetail}>
          <SheetContent side="left" className="w-full sm:max-w-2xl overflow-y-auto" dir="rtl">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                <Route className="h-5 w-5 text-primary" />
                تفاصيل طلب النقل - {selectedRequest?.request_number}
              </SheetTitle>
            </SheetHeader>
            {selectedRequest && (
              <div className="space-y-4 mt-4">
                <WorkflowMap currentStage={selectedRequest.workflow_stage} />
                <Separator />
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><span className="text-muted-foreground">العنوان:</span> <span className="font-medium">{selectedRequest.title}</span></div>
                  <div><span className="text-muted-foreground">مقدم الطلب:</span> <span className="font-medium">{selectedRequest.requester_name}</span></div>
                  <div><span className="text-muted-foreground">الإدارة:</span> {selectedRequest.requester_department || "-"}</div>
                  <div><span className="text-muted-foreground">الهاتف:</span> {selectedRequest.requester_phone || "-"}</div>
                  <div><span className="text-muted-foreground">تاريخ الرحلة:</span> {selectedRequest.trip_date}</div>
                  <div><span className="text-muted-foreground">وقت الانطلاق:</span> {selectedRequest.trip_time || "-"}</div>
                  <div><span className="text-muted-foreground">الوجهة:</span> {selectedRequest.destination || "-"}</div>
                  <div><span className="text-muted-foreground">نقطة الانطلاق:</span> {selectedRequest.pickup_location || "-"}</div>
                  <div><span className="text-muted-foreground">نوع المركبة:</span> {selectedRequest.vehicle_type}</div>
                  <div><span className="text-muted-foreground">عدد الركاب:</span> {selectedRequest.passengers_count}</div>
                  <div><span className="text-muted-foreground">المركبة المعينة:</span> {selectedRequest.assigned_vehicle || "-"}</div>
                  <div><span className="text-muted-foreground">السائق المعين:</span> {selectedRequest.assigned_driver || "-"}</div>
                  <div><span className="text-muted-foreground">الأولوية:</span> <Badge className={priorityColor[selectedRequest.priority]}>{selectedRequest.priority}</Badge></div>
                  <div><span className="text-muted-foreground">الحالة:</span> <Badge className={statusColor[selectedRequest.status]}>{selectedRequest.status}</Badge></div>
                </div>
                {selectedRequest.purpose && <div className="text-sm"><span className="text-muted-foreground">الغرض:</span> <p className="mt-1">{selectedRequest.purpose}</p></div>}
                {selectedRequest.reviewer_name && (
                  <div className="bg-muted/30 rounded-lg p-3 text-sm space-y-1">
                    <p className="font-medium">المراجعة</p>
                    <p>المراجع: {selectedRequest.reviewer_name}</p>
                    {selectedRequest.reviewer_notes && <p>ملاحظات: {selectedRequest.reviewer_notes}</p>}
                  </div>
                )}
                {selectedRequest.approved_by && (
                  <div className="bg-muted/30 rounded-lg p-3 text-sm space-y-1">
                    <p className="font-medium">الاعتماد</p>
                    <p>المعتمد: {selectedRequest.approved_by}</p>
                    {selectedRequest.approval_notes && <p>ملاحظات: {selectedRequest.approval_notes}</p>}
                  </div>
                )}
                {selectedRequest.mileage_start > 0 && (
                  <div className="bg-muted/30 rounded-lg p-3 text-sm space-y-1">
                    <p className="font-medium">بيانات الرحلة</p>
                    <p>عداد البداية: {selectedRequest.mileage_start} كم</p>
                    {selectedRequest.mileage_end > 0 && <p>عداد النهاية: {selectedRequest.mileage_end} كم</p>}
                    {selectedRequest.mileage_end > 0 && <p>المسافة المقطوعة: {selectedRequest.mileage_end - selectedRequest.mileage_start} كم</p>}
                  </div>
                )}
                {selectedRequest.notes && <div className="text-sm"><span className="text-muted-foreground">ملاحظات:</span> <p>{selectedRequest.notes}</p></div>}
              </div>
            )}
          </SheetContent>
        </Sheet>

        {/* ===== Workflow Dialogs ===== */}
        {/* Review Dialog */}
        <Dialog open={showReviewDialog} onOpenChange={setShowReviewDialog}>
          <DialogContent dir="rtl" className="max-w-md">
            <DialogHeader className="dialog-header-brand"><DialogTitle className="flex items-center gap-2"><Eye className="h-5 w-5" /> مراجعة الطلب</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>اسم المراجع</Label><Input value={workflowForm.reviewer_name || ""} onChange={e => setWorkflowForm((p: any) => ({ ...p, reviewer_name: e.target.value }))} /></div>
              <div><Label>ملاحظات المراجعة</Label><Textarea value={workflowForm.reviewer_notes || ""} onChange={e => setWorkflowForm((p: any) => ({ ...p, reviewer_notes: e.target.value }))} rows={3} /></div>
            </div>
            <DialogFooter className="gap-2"><Button variant="outline" onClick={() => setShowReviewDialog(false)}>إلغاء</Button><Button onClick={handleReview} className="bg-primary">تأكيد المراجعة</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Approval Dialog */}
        <Dialog open={showApprovalDialog} onOpenChange={setShowApprovalDialog}>
          <DialogContent dir="rtl" className="max-w-md">
            <DialogHeader className="dialog-header-brand"><DialogTitle className="flex items-center gap-2"><Shield className="h-5 w-5" /> اعتماد الطلب</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>اسم المعتمد</Label><Input value={workflowForm.approved_by || ""} onChange={e => setWorkflowForm((p: any) => ({ ...p, approved_by: e.target.value }))} /></div>
              <div><Label>ملاحظات</Label><Textarea value={workflowForm.approval_notes || ""} onChange={e => setWorkflowForm((p: any) => ({ ...p, approval_notes: e.target.value }))} rows={3} /></div>
            </div>
            <DialogFooter className="gap-2">
              <Button variant="destructive" onClick={() => handleApproval(false)}>رفض</Button>
              <Button onClick={() => handleApproval(true)} className="bg-emerald-600 hover:bg-emerald-700 text-white">اعتماد</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Schedule Dialog */}
        <Dialog open={showScheduleDialog} onOpenChange={setShowScheduleDialog}>
          <DialogContent dir="rtl" className="max-w-md">
            <DialogHeader className="dialog-header-brand"><DialogTitle className="flex items-center gap-2"><Calendar className="h-5 w-5" /> جدولة المركبة</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>المركبة المعينة *</Label><Input value={workflowForm.assigned_vehicle || ""} onChange={e => setWorkflowForm((p: any) => ({ ...p, assigned_vehicle: e.target.value }))} placeholder="رقم اللوحة أو اسم المركبة" /></div>
              <div><Label>السائق المعين *</Label><Input value={workflowForm.assigned_driver || ""} onChange={e => setWorkflowForm((p: any) => ({ ...p, assigned_driver: e.target.value }))} /></div>
              <div><Label>منسق الجدولة</Label><Input value={workflowForm.scheduled_by || ""} onChange={e => setWorkflowForm((p: any) => ({ ...p, scheduled_by: e.target.value }))} /></div>
            </div>
            <DialogFooter className="gap-2"><Button variant="outline" onClick={() => setShowScheduleDialog(false)}>إلغاء</Button><Button onClick={handleSchedule} className="bg-primary">تأكيد الجدولة</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Start Trip Dialog */}
        <Dialog open={showStartTripDialog} onOpenChange={setShowStartTripDialog}>
          <DialogContent dir="rtl" className="max-w-md">
            <DialogHeader className="dialog-header-brand"><DialogTitle className="flex items-center gap-2"><Play className="h-5 w-5" /> بدء الرحلة</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>قراءة العداد (كم)</Label><Input type="number" value={workflowForm.mileage_start || ""} onChange={e => setWorkflowForm((p: any) => ({ ...p, mileage_start: parseFloat(e.target.value) || 0 }))} /></div>
            </div>
            <DialogFooter className="gap-2"><Button variant="outline" onClick={() => setShowStartTripDialog(false)}>إلغاء</Button><Button onClick={handleStartTrip} className="bg-emerald-600 text-white">بدء الرحلة</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Close Trip Dialog */}
        <Dialog open={showCloseTripDialog} onOpenChange={setShowCloseTripDialog}>
          <DialogContent dir="rtl" className="max-w-md">
            <DialogHeader className="dialog-header-brand"><DialogTitle className="flex items-center gap-2"><Square className="h-5 w-5" /> إغلاق الرحلة</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>قراءة العداد النهائية (كم)</Label><Input type="number" value={workflowForm.mileage_end || ""} onChange={e => setWorkflowForm((p: any) => ({ ...p, mileage_end: parseFloat(e.target.value) || 0 }))} /></div>
              <div><Label>ملاحظات الإغلاق</Label><Textarea value={workflowForm.closure_notes || ""} onChange={e => setWorkflowForm((p: any) => ({ ...p, closure_notes: e.target.value }))} rows={2} /></div>
              <div><Label>اسم المغلق</Label><Input value={workflowForm.closed_by || ""} onChange={e => setWorkflowForm((p: any) => ({ ...p, closed_by: e.target.value }))} /></div>
              <div><Label>التقييم (1-5)</Label>
                <div className="flex gap-1 mt-1">
                  {[1, 2, 3, 4, 5].map(v => (
                    <Button key={v} variant={workflowForm.rating === v ? "default" : "outline"} size="sm" onClick={() => setWorkflowForm((p: any) => ({ ...p, rating: v }))}>
                      <Star className={`h-4 w-4 ${workflowForm.rating >= v ? "fill-amber-400 text-amber-400" : ""}`} />
                    </Button>
                  ))}
                </div>
              </div>
              <div><Label>ملاحظات إضافية</Label><Textarea value={workflowForm.feedback || ""} onChange={e => setWorkflowForm((p: any) => ({ ...p, feedback: e.target.value }))} rows={2} /></div>
            </div>
            <DialogFooter className="gap-2"><Button variant="outline" onClick={() => setShowCloseTripDialog(false)}>إلغاء</Button><Button onClick={handleCloseTrip} className="bg-teal-600 text-white">إغلاق الرحلة</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirm */}
        <ConfirmDialog open={showDelete} onOpenChange={setShowDelete} title="حذف الطلب" description="هل أنت متأكد من حذف هذا الطلب؟ لا يمكن التراجع عن هذا الإجراء." confirmText="حذف" onConfirm={handleDelete} variant="danger" />

        {/* AI Panel */}
        <FleetAIPanel context={aiContext} activeTab="definitions" />
      </div>
    </Layout>
  );
}
