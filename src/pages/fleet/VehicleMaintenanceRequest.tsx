import { useState, useMemo } from "react";
import { Layout } from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/StatCard";
import { RowActionsMenu } from "@/components/RowActionsMenu";
import { AttachmentDialog } from "@/components/AttachmentDialog";
import { FleetAIPanel } from "@/components/fleet/FleetAIPanel";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { toast } from "@/components/ui/sonner";
import {
  useMaintenanceReports,
  useCreateMaintenanceReport,
  useUpdateMaintenanceReport,
  useDeleteMaintenanceReport,
  type MaintenanceReport,
} from "@/hooks/useMaintenanceReports";
import {
  Wrench, Plus, Search, CheckCircle, Clock, AlertTriangle,
  Car, Filter, X, FileText, CalendarDays, User, MapPin, Download
} from "lucide-react";

const emptyForm = {
  vehicle_name: "", plate_number: "", driver: "", issue_type: "ميكانيكا",
  issue_description: "", priority: "عادي", notes: "", source: "السائق"
};

const issueTypes = ["ميكانيكا", "كهرباء", "إطارات", "هيكل ودهان", "تكييف", "أخرى"];
const priorities = ["عادي", "متوسط", "عاجل"];
const sources = ["السائق", "المشرف", "الفحص الدوري", "نظام التنبيهات"];

export default function VehicleMaintenanceRequest() {
  const { data: reports = [], isLoading } = useMaintenanceReports();
  const createReport = useCreateMaintenanceReport();
  const updateReport = useUpdateMaintenanceReport();
  const deleteReport = useDeleteMaintenanceReport();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [issueFilter, setIssueFilter] = useState("all");
  const [showAdd, setShowAdd] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedReport, setSelectedReport] = useState<MaintenanceReport | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [attachmentTarget, setAttachmentTarget] = useState<MaintenanceReport | null>(null);

  const stats = useMemo(() => ({
    total: reports.length,
    pending: reports.filter(r => r.status === "بانتظار الموافقة").length,
    inProgress: reports.filter(r => r.status === "قيد التنفيذ").length,
    completed: reports.filter(r => r.status === "مكتمل").length,
  }), [reports]);

  const filtered = useMemo(() => reports.filter(r => {
    if (search && !r.report_number.includes(search) && !r.vehicle_name.includes(search) && !r.issue_description.includes(search) && !(r.driver || "").includes(search)) return false;
    if (statusFilter !== "all" && r.status !== statusFilter) return false;
    if (priorityFilter !== "all" && r.priority !== priorityFilter) return false;
    if (issueFilter !== "all" && r.issue_type !== issueFilter) return false;
    return true;
  }), [reports, search, statusFilter, priorityFilter, issueFilter]);

  const activeFiltersCount = [statusFilter, priorityFilter, issueFilter].filter(f => f !== "all").length;

  const generateReportNumber = () => {
    const maxNum = reports.reduce((max, r) => {
      const match = r.report_number.match(/(\d+)$/);
      return match ? Math.max(max, parseInt(match[1])) : max;
    }, 0);
    return `ط.ص-${String(maxNum + 1).padStart(4, "0")}`;
  };

  const handleAdd = () => {
    createReport.mutate({
      report_number: generateReportNumber(),
      vehicle_name: form.vehicle_name,
      plate_number: form.plate_number || undefined,
      driver: form.driver || undefined,
      issue_type: form.issue_type,
      issue_description: form.issue_description,
      priority: form.priority,
      source: form.source || undefined,
      notes: form.notes || undefined,
    });
    setShowAdd(false);
    setForm(emptyForm);
  };

  const handleEdit = (r: MaintenanceReport) => {
    setForm({
      vehicle_name: r.vehicle_name,
      plate_number: r.plate_number || "",
      driver: r.driver || "",
      issue_type: r.issue_type,
      issue_description: r.issue_description,
      priority: r.priority,
      notes: r.notes || "",
      source: r.source || "السائق",
    });
    setEditingId(r.id);
    setShowAdd(true);
  };

  const handleUpdate = () => {
    if (!editingId) return;
    updateReport.mutate({
      id: editingId,
      vehicle_name: form.vehicle_name,
      plate_number: form.plate_number || null,
      driver: form.driver || null,
      issue_type: form.issue_type,
      issue_description: form.issue_description,
      priority: form.priority,
      notes: form.notes || null,
      source: form.source || null,
    });
    setShowAdd(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleDelete = () => {
    if (!deleteConfirm) return;
    deleteReport.mutate(deleteConfirm);
    setDeleteConfirm(null);
    if (selectedReport?.id === deleteConfirm) setSelectedReport(null);
  };

  const updateStatus = (id: string, status: string) => {
    updateReport.mutate({ id, status });
    if (selectedReport?.id === id) setSelectedReport(prev => prev ? { ...prev, status } : null);
  };

  const clearFilters = () => {
    setStatusFilter("all");
    setPriorityFilter("all");
    setIssueFilter("all");
    setSearch("");
  };

  const handleExportCSV = () => {
    if (!filtered.length) return toast.error("لا توجد بيانات للتصدير");
    const headers = ["رقم البلاغ", "المركبة", "اللوحة", "السائق", "نوع العطل", "الوصف", "الأولوية", "المصدر", "الحالة", "التاريخ"];
    const rows = filtered.map(r => [r.report_number, r.vehicle_name, r.plate_number || "", r.driver || "", r.issue_type, r.issue_description, r.priority, r.source || "", r.status, r.report_date]);
    const bom = "\uFEFF";
    const csv = bom + [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `بلاغات_الصيانة_${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("تم التصدير بنجاح");
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "مكتمل": return <Badge className="bg-success/15 text-success border-success/30">{status}</Badge>;
      case "قيد التنفيذ": return <Badge className="bg-info/15 text-info border-info/30">{status}</Badge>;
      case "بانتظار الموافقة": return <Badge className="bg-warning/15 text-warning border-warning/30">{status}</Badge>;
      case "مرفوض": return <Badge variant="destructive">{status}</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getPriorityBadge = (p: string) => {
    if (p === "عاجل") return <Badge variant="destructive" className="gap-1"><AlertTriangle className="h-3 w-3" />{p}</Badge>;
    if (p === "متوسط") return <Badge className="bg-warning/15 text-warning border-warning/30">{p}</Badge>;
    return <Badge variant="outline">{p}</Badge>;
  };

  const buildPrintContent = (r: MaintenanceReport) => `
    <div class="section"><div class="section-title">بيانات البلاغ</div>
    <table class="info-table"><tbody>
      <tr><td class="label">رقم البلاغ</td><td>${r.report_number}</td><td class="label">التاريخ</td><td>${r.report_date}</td></tr>
      <tr><td class="label">المركبة</td><td>${r.vehicle_name}</td><td class="label">رقم اللوحة</td><td>${r.plate_number || "-"}</td></tr>
      <tr><td class="label">السائق</td><td>${r.driver || "-"}</td><td class="label">نوع العطل</td><td>${r.issue_type}</td></tr>
      <tr><td class="label">مصدر البلاغ</td><td>${r.source || "-"}</td><td class="label">الأولوية</td><td>${r.priority}</td></tr>
      <tr><td class="label">الحالة</td><td colspan="3">${r.status}</td></tr>
    </tbody></table></div>
    <div class="section"><div class="section-title">وصف المشكلة</div><p style="padding:6px 0">${r.issue_description}</p></div>
    ${r.notes ? `<div class="section"><div class="section-title">ملاحظات</div><p style="padding:6px 0">${r.notes}</p></div>` : ""}
  `;

  return (
    <Layout title="بلاغ صيانة مركبة">
      <div className="space-y-6 p-6" dir="rtl">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Wrench className="h-6 w-6 text-primary" />
              بلاغ صيانة مركبة
              <Badge variant="outline" className="text-xs font-mono">F-VEH-01</Badge>
            </h1>
            <p className="text-muted-foreground text-sm mt-1">تقديم ومتابعة بلاغات صيانة المركبات وفق أفضل الممارسات</p>
          </div>
          <Button onClick={() => { setForm(emptyForm); setEditingId(null); setShowAdd(true); }} className="gap-2 bg-primary hover:bg-primary/90">
            <Plus className="h-4 w-4" /> بلاغ صيانة جديد
          </Button>
        </div>

        {/* KPI Cards - StatCard unified */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard title="إجمالي البلاغات" value={stats.total} icon={FileText} variant="primary" />
          <StatCard title="بانتظار الموافقة" value={stats.pending} icon={Clock} variant="warning" />
          <StatCard title="قيد التنفيذ" value={stats.inProgress} icon={Wrench} variant="info" />
          <StatCard title="مكتمل" value={stats.completed} icon={CheckCircle} variant="success" />
        </div>

        {/* Status Filter Tabs - Unified design */}
        <Tabs value={statusFilter} onValueChange={setStatusFilter} dir="rtl">
          <TabsList className="w-full grid grid-cols-5 h-11 p-1 bg-muted/60 backdrop-blur-sm border shadow-sm rounded-xl">
            {[
              { value: "all", label: "الكل", icon: FileText, count: reports.length },
              { value: "بانتظار الموافقة", label: "بانتظار", icon: Clock, count: stats.pending },
              { value: "قيد التنفيذ", label: "قيد التنفيذ", icon: Wrench, count: stats.inProgress },
              { value: "مكتمل", label: "مكتمل", icon: CheckCircle, count: stats.completed },
              { value: "مرفوض", label: "مرفوض", icon: X, count: reports.filter(r => r.status === "مرفوض").length },
            ].map(tab => (
              <TabsTrigger key={tab.value} value={tab.value} className="flex items-center gap-1.5 text-xs font-semibold">
                <tab.icon className="h-3.5 w-3.5" />
                {tab.label}
                <Badge variant={statusFilter === tab.value ? "secondary" : "outline"} className="h-5 min-w-[20px] px-1 text-[10px]">
                  {tab.count}
                </Badge>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {/* Search & Filters Row */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="بحث بالرقم، المركبة، السائق، أو الوصف..." value={search} onChange={e => setSearch(e.target.value)} className="ps-9" />
          </div>
          <Button variant={showFilters ? "default" : "outline"} onClick={() => setShowFilters(!showFilters)} className="gap-2">
            <Filter className="h-4 w-4" /> فلاتر
            {activeFiltersCount > 0 && <Badge className="h-5 w-5 p-0 justify-center bg-destructive text-destructive-foreground text-[10px]">{activeFiltersCount}</Badge>}
          </Button>
          {activeFiltersCount > 0 && (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="text-destructive gap-1">
              <X className="h-3.5 w-3.5" /> مسح الفلاتر
            </Button>
          )}
          <div className="flex-1" />
          <Button variant="outline" size="icon" onClick={handleExportCSV} title="تصدير CSV">
            <Download className="h-4 w-4" />
          </Button>
          <Button onClick={() => { setForm(emptyForm); setEditingId(null); setShowAdd(true); }} className="gap-2">
            <Plus className="h-4 w-4" /> بلاغ جديد
          </Button>
        </div>

        {/* Advanced Filters */}
        {showFilters && (
          <Card className="border-dashed"><CardContent className="p-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Label className="text-xs">الأولوية</Label>
                <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                  <SelectTrigger><SelectValue placeholder="جميع الأولويات" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">جميع الأولويات</SelectItem>
                    {priorities.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">نوع العطل</Label>
                <Select value={issueFilter} onValueChange={setIssueFilter}>
                  <SelectTrigger><SelectValue placeholder="جميع الأنواع" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">جميع الأنواع</SelectItem>
                    {issueTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent></Card>
        )}

        {/* Data Table */}
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="space-y-3 p-4">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-lg" />)}</div>
            ) : (
              <ScrollArea className="h-[520px]" dir="ltr">
                <Table dir="rtl">
                  <TableHeader>
                    <TableRow className="bg-muted/40">
                      <TableHead className="text-right">رقم البلاغ</TableHead>
                      <TableHead className="text-right">المركبة</TableHead>
                      <TableHead className="text-right">رقم اللوحة</TableHead>
                      <TableHead className="text-right">السائق</TableHead>
                      <TableHead className="text-right">تاريخ البلاغ</TableHead>
                      <TableHead className="text-right">نوع العطل</TableHead>
                      <TableHead className="text-right">الوصف</TableHead>
                      <TableHead className="text-right">المصدر</TableHead>
                      <TableHead className="text-right">الأولوية</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                      <TableHead className="text-center">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.length === 0 ? (
                      <TableRow><TableCell colSpan={11} className="text-center py-12 text-muted-foreground">
                        <FileText className="h-10 w-10 mx-auto mb-2 opacity-40" />
                        لا توجد بلاغات مطابقة
                      </TableCell></TableRow>
                    ) : filtered.map(r => (
                      <TableRow key={r.id} className="hover:bg-muted/30 cursor-pointer" onClick={() => setSelectedReport(r)}>
                        <TableCell className="font-mono text-xs font-semibold text-primary">{r.report_number}</TableCell>
                        <TableCell className="text-sm">{r.vehicle_name}</TableCell>
                        <TableCell className="font-mono text-xs">{r.plate_number || "-"}</TableCell>
                        <TableCell className="text-sm">{r.driver || "-"}</TableCell>
                        <TableCell className="text-xs">{r.report_date}</TableCell>
                        <TableCell><Badge variant="outline" className="text-xs">{r.issue_type}</Badge></TableCell>
                        <TableCell className="text-xs max-w-[180px] truncate">{r.issue_description}</TableCell>
                        <TableCell className="text-xs">{r.source || "-"}</TableCell>
                        <TableCell>{getPriorityBadge(r.priority)}</TableCell>
                        <TableCell>{getStatusBadge(r.status)}</TableCell>
                        <TableCell onClick={e => e.stopPropagation()}>
                          <RowActionsMenu
                            onView={() => setSelectedReport(r)}
                            onEdit={() => handleEdit(r)}
                            onDelete={() => setDeleteConfirm(r.id)}
                            onAttachments={() => setAttachmentTarget(r)}
                            printConfig={{
                              title: "بلاغ صيانة مركبة",
                              formCode: "F-VEH-01",
                              getContentHTML: () => buildPrintContent(r),
                            }}
                            extraActions={[
                              ...(r.status === "بانتظار الموافقة" ? [
                                { label: "اعتماد وبدء التنفيذ", icon: <CheckCircle className="h-4 w-4" />, onClick: () => updateStatus(r.id, "قيد التنفيذ") },
                                { label: "رفض البلاغ", icon: <X className="h-4 w-4" />, onClick: () => updateStatus(r.id, "مرفوض"), destructive: true },
                              ] : []),
                              ...(r.status === "قيد التنفيذ" ? [
                                { label: "تأكيد الإتمام", icon: <CheckCircle className="h-4 w-4" />, onClick: () => updateStatus(r.id, "مكتمل") },
                              ] : []),
                            ]}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            )}
          </CardContent>
        </Card>

        {/* Detail Sheet */}
        <Sheet open={!!selectedReport} onOpenChange={() => setSelectedReport(null)}>
          <SheetContent side="left" className="w-[480px] sm:w-[540px] p-0" dir="rtl">
            {selectedReport && (
              <>
                <SheetHeader className="bg-gradient-to-l from-primary to-primary-dark text-primary-foreground p-5 ps-10">
                  <SheetTitle className="text-primary-foreground flex items-center gap-2">
                    <Wrench className="h-5 w-5" />
                    بلاغ صيانة {selectedReport.report_number}
                  </SheetTitle>
                </SheetHeader>
                <ScrollArea className="h-[calc(100vh-80px)]">
                  <div className="p-5 space-y-5">
                    <div className="flex items-center gap-3 flex-wrap">
                      {getStatusBadge(selectedReport.status)}
                      {getPriorityBadge(selectedReport.priority)}
                      {selectedReport.source && <Badge variant="outline">{selectedReport.source}</Badge>}
                    </div>

                    <Separator />

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div className="flex items-center gap-2"><Car className="h-4 w-4 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">المركبة</p><p className="font-semibold">{selectedReport.vehicle_name}</p></div></div>
                      <div className="flex items-center gap-2"><FileText className="h-4 w-4 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">رقم اللوحة</p><p className="font-semibold">{selectedReport.plate_number || "-"}</p></div></div>
                      <div className="flex items-center gap-2"><User className="h-4 w-4 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">السائق</p><p className="font-semibold">{selectedReport.driver || "-"}</p></div></div>
                      <div className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">تاريخ البلاغ</p><p className="font-semibold">{selectedReport.report_date}</p></div></div>
                      <div className="flex items-center gap-2"><Wrench className="h-4 w-4 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">نوع العطل</p><p className="font-semibold">{selectedReport.issue_type}</p></div></div>
                      <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">مصدر البلاغ</p><p className="font-semibold">{selectedReport.source || "-"}</p></div></div>
                    </div>

                    <Separator />

                    <div>
                      <p className="text-xs text-muted-foreground mb-1">وصف المشكلة</p>
                      <p className="text-sm bg-muted/50 rounded-lg p-3">{selectedReport.issue_description}</p>
                    </div>

                    {selectedReport.notes && (
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">ملاحظات</p>
                        <p className="text-sm bg-muted/50 rounded-lg p-3">{selectedReport.notes}</p>
                      </div>
                    )}

                    <Separator />

                    <div className="flex gap-2 flex-wrap">
                      {selectedReport.status === "بانتظار الموافقة" && (
                        <>
                          <Button size="sm" onClick={() => { updateStatus(selectedReport.id, "قيد التنفيذ"); setSelectedReport(null); }} className="gap-1">
                            <CheckCircle className="h-3.5 w-3.5" /> اعتماد
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => { updateStatus(selectedReport.id, "مرفوض"); setSelectedReport(null); }} className="gap-1">
                            <X className="h-3.5 w-3.5" /> رفض
                          </Button>
                        </>
                      )}
                      {selectedReport.status === "قيد التنفيذ" && (
                        <Button size="sm" onClick={() => { updateStatus(selectedReport.id, "مكتمل"); setSelectedReport(null); }} className="gap-1">
                          <CheckCircle className="h-3.5 w-3.5" /> تأكيد الإتمام
                        </Button>
                      )}
                      <Button size="sm" variant="outline" onClick={() => handleEdit(selectedReport)} className="gap-1">تعديل</Button>
                    </div>
                  </div>
                </ScrollArea>
              </>
            )}
          </SheetContent>
        </Sheet>

        {/* Add/Edit Dialog */}
        <Dialog open={showAdd} onOpenChange={v => { if (!v) { setShowAdd(false); setEditingId(null); setForm(emptyForm); } }}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle className="text-center bg-gradient-to-l from-primary to-primary-dark text-primary-foreground py-3 -mx-6 -mt-6 rounded-t-lg">
                {editingId ? "تعديل بلاغ الصيانة" : "بلاغ صيانة مركبة جديد"}
                <span className="block text-xs font-normal opacity-80 mt-0.5">F-VEH-01</span>
              </DialogTitle>
            </DialogHeader>
            <ScrollArea className="max-h-[65vh]" dir="ltr">
              <div className="space-y-5 p-1" dir="rtl">
                {/* Section 1 */}
                <div>
                  <h3 className="text-sm font-semibold text-primary mb-3 border-b border-primary/20 pb-1">1. بيانات المركبة والسائق</h3>
                  <div className="grid grid-cols-3 gap-3">
                    <div><Label>اسم المركبة *</Label><Input value={form.vehicle_name} onChange={e => setForm(p => ({ ...p, vehicle_name: e.target.value }))} placeholder="مثال: تويوتا هايلكس" /></div>
                    <div><Label>رقم اللوحة</Label><Input value={form.plate_number} onChange={e => setForm(p => ({ ...p, plate_number: e.target.value }))} placeholder="أ ب ج 1234" /></div>
                    <div><Label>السائق</Label><Input value={form.driver} onChange={e => setForm(p => ({ ...p, driver: e.target.value }))} placeholder="اسم السائق" /></div>
                  </div>
                </div>

                {/* Section 2 */}
                <div>
                  <h3 className="text-sm font-semibold text-primary mb-3 border-b border-primary/20 pb-1">2. تفاصيل العطل</h3>
                  <div className="grid grid-cols-3 gap-3">
                    <div><Label>نوع العطل *</Label>
                      <Select value={form.issue_type} onValueChange={v => setForm(p => ({ ...p, issue_type: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>{issueTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div><Label>الأولوية *</Label>
                      <Select value={form.priority} onValueChange={v => setForm(p => ({ ...p, priority: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>{priorities.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div><Label>مصدر البلاغ</Label>
                      <Select value={form.source} onValueChange={v => setForm(p => ({ ...p, source: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>{sources.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="col-span-3"><Label>وصف المشكلة *</Label><Textarea value={form.issue_description} onChange={e => setForm(p => ({ ...p, issue_description: e.target.value }))} rows={3} placeholder="وصف تفصيلي للعطل أو المشكلة" /></div>
                    <div className="col-span-3"><Label>ملاحظات</Label><Textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} rows={2} placeholder="ملاحظات إضافية" /></div>
                  </div>
                </div>
              </div>
            </ScrollArea>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setShowAdd(false); setEditingId(null); setForm(emptyForm); }}>إلغاء</Button>
              <Button onClick={editingId ? handleUpdate : handleAdd} disabled={!form.vehicle_name || !form.issue_description || createReport.isPending || updateReport.isPending}>
                {(createReport.isPending || updateReport.isPending) ? "جاري الحفظ..." : editingId ? "حفظ التعديلات" : "إرسال البلاغ"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirm */}
        <ConfirmDialog
          open={!!deleteConfirm}
          onOpenChange={() => setDeleteConfirm(null)}
          title="حذف البلاغ"
          description="هل أنت متأكد من حذف هذا البلاغ؟ لا يمكن التراجع عن هذا الإجراء."
          confirmText="حذف"
          onConfirm={handleDelete}
          variant="danger"
        />

        {/* Attachment Dialog */}
        {attachmentTarget && (
          <AttachmentDialog
            open={!!attachmentTarget}
            onOpenChange={() => setAttachmentTarget(null)}
            recordId={attachmentTarget.id}
            recordLabel={`بلاغ ${attachmentTarget.report_number}`}
            attachments={Array.isArray(attachmentTarget.attachments) ? attachmentTarget.attachments : []}
            onAttachmentsChange={(atts) => {
              updateReport.mutate({ id: attachmentTarget.id, attachments: atts as any });
              setAttachmentTarget(null);
            }}
          />
        )}

        {/* AI Panel */}
        <FleetAIPanel context="maintenance-requests" activeTab="definitions" />
      </div>
    </Layout>
  );
}
