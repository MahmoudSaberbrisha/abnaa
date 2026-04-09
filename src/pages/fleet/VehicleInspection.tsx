import { useState, useMemo } from "react";
import { Layout } from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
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
  useVehicleInspections, useCreateInspection, useUpdateInspection, useDeleteInspection,
  type VehicleInspection,
} from "@/hooks/useVehicleInspections";
import {
  Plus, Search, Activity, AlertTriangle, CheckCircle, Clock,
  Filter, X, FileText, Car, User, CalendarDays, Wrench, Download,
  ClipboardCheck, Settings2
} from "lucide-react";

const emptyForm = {
  vehicle_name: "", plate_number: "", inspector: "",
  inspection_date: new Date().toISOString().split("T")[0],
  fault_type: "ميكانيكي", fault_description: "", required_parts: "",
  recommendation: "صيانة", estimated_cost: 0, notes: "",
};

const faultTypes = ["ميكانيكي", "كهربائي", "هيكلي", "إطارات", "تكييف", "أخرى"];
const recommendations = ["صيانة", "استبدال", "مراقبة"];

export default function VehicleInspection() {
  const { data: items = [], isLoading } = useVehicleInspections();
  const createIns = useCreateInspection();
  const updateIns = useUpdateInspection();
  const deleteIns = useDeleteInspection();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [faultFilter, setFaultFilter] = useState("all");
  const [recFilter, setRecFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selected, setSelected] = useState<VehicleInspection | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [attachmentTarget, setAttachmentTarget] = useState<VehicleInspection | null>(null);

  const stats = useMemo(() => ({
    total: items.length,
    pending: items.filter(i => i.status === "قيد الفحص").length,
    completed: items.filter(i => i.status === "مكتمل").length,
    critical: items.filter(i => i.recommendation === "استبدال").length,
  }), [items]);

  const filtered = useMemo(() => items.filter(i => {
    if (search && !i.inspection_number.includes(search) && !i.vehicle_name.includes(search) && !i.inspector.includes(search) && !(i.fault_description || "").includes(search)) return false;
    if (statusFilter !== "all" && i.status !== statusFilter) return false;
    if (faultFilter !== "all" && i.fault_type !== faultFilter) return false;
    if (recFilter !== "all" && i.recommendation !== recFilter) return false;
    return true;
  }), [items, search, statusFilter, faultFilter, recFilter]);

  const activeFiltersCount = [statusFilter, faultFilter, recFilter].filter(f => f !== "all").length;

  const generateNumber = () => {
    const max = items.reduce((m, i) => {
      const match = i.inspection_number.match(/(\d+)$/);
      return match ? Math.max(m, parseInt(match[1])) : m;
    }, 0);
    return `فحص-${String(max + 1).padStart(4, "0")}`;
  };

  const handleAdd = () => {
    createIns.mutate({
      inspection_number: generateNumber(),
      vehicle_name: form.vehicle_name,
      plate_number: form.plate_number || undefined,
      inspector: form.inspector,
      inspection_date: form.inspection_date,
      fault_type: form.fault_type,
      fault_description: form.fault_description || undefined,
      required_parts: form.required_parts || undefined,
      recommendation: form.recommendation,
      estimated_cost: form.estimated_cost || undefined,
      notes: form.notes || undefined,
    });
    setShowAdd(false);
    setForm(emptyForm);
  };

  const handleEdit = (r: VehicleInspection) => {
    setForm({
      vehicle_name: r.vehicle_name,
      plate_number: r.plate_number || "",
      inspector: r.inspector,
      inspection_date: r.inspection_date,
      fault_type: r.fault_type || "ميكانيكي",
      fault_description: r.fault_description || "",
      required_parts: r.required_parts || "",
      recommendation: r.recommendation || "صيانة",
      estimated_cost: r.estimated_cost || 0,
      notes: r.notes || "",
    });
    setEditingId(r.id);
    setShowAdd(true);
  };

  const handleUpdate = () => {
    if (!editingId) return;
    updateIns.mutate({
      id: editingId,
      vehicle_name: form.vehicle_name,
      plate_number: form.plate_number || null,
      inspector: form.inspector,
      inspection_date: form.inspection_date,
      fault_type: form.fault_type,
      fault_description: form.fault_description || null,
      required_parts: form.required_parts || null,
      recommendation: form.recommendation,
      estimated_cost: form.estimated_cost || null,
      notes: form.notes || null,
    });
    setShowAdd(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleDelete = () => {
    if (!deleteConfirm) return;
    deleteIns.mutate(deleteConfirm);
    setDeleteConfirm(null);
    if (selected?.id === deleteConfirm) setSelected(null);
  };

  const updateStatus = (id: string, status: string) => {
    updateIns.mutate({ id, status });
    if (selected?.id === id) setSelected(prev => prev ? { ...prev, status } : null);
  };

  const clearFilters = () => { setStatusFilter("all"); setFaultFilter("all"); setRecFilter("all"); setSearch(""); };

  const handleExportCSV = () => {
    if (!filtered.length) return toast.error("لا توجد بيانات للتصدير");
    const headers = ["رقم الفحص", "المركبة", "اللوحة", "الفاحص", "التاريخ", "نوع العطل", "وصف العطل", "القطع المطلوبة", "التوصية", "التكلفة", "الحالة"];
    const rows = filtered.map(r => [r.inspection_number, r.vehicle_name, r.plate_number || "", r.inspector, r.inspection_date, r.fault_type || "", r.fault_description || "", r.required_parts || "", r.recommendation || "", r.estimated_cost || 0, r.status]);
    const bom = "\uFEFF";
    const csv = bom + [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `فحوصات_المركبات_${new Date().toISOString().split("T")[0]}.csv`;
    a.click(); URL.revokeObjectURL(url);
    toast.success("تم التصدير بنجاح");
  };

  const getStatusBadge = (s: string) => {
    if (s === "مكتمل") return <Badge className="bg-success/15 text-success border-success/30">{s}</Badge>;
    if (s === "قيد الفحص") return <Badge className="bg-warning/15 text-warning border-warning/30">{s}</Badge>;
    return <Badge variant="outline">{s}</Badge>;
  };

  const getRecBadge = (r: string | null) => {
    if (r === "استبدال") return <Badge variant="destructive" className="gap-1"><AlertTriangle className="h-3 w-3" />{r}</Badge>;
    if (r === "مراقبة") return <Badge className="bg-info/15 text-info border-info/30">{r}</Badge>;
    return <Badge variant="secondary">{r || "-"}</Badge>;
  };

  const buildPrintContent = (r: VehicleInspection) => `
    <div class="section"><div class="section-title">بيانات الفحص</div>
    <table class="info-table"><tbody>
      <tr><td class="label">رقم الفحص</td><td>${r.inspection_number}</td><td class="label">التاريخ</td><td>${r.inspection_date}</td></tr>
      <tr><td class="label">المركبة</td><td>${r.vehicle_name}</td><td class="label">رقم اللوحة</td><td>${r.plate_number || "-"}</td></tr>
      <tr><td class="label">الفاحص</td><td>${r.inspector}</td><td class="label">نوع العطل</td><td>${r.fault_type || "-"}</td></tr>
      <tr><td class="label">التوصية</td><td>${r.recommendation || "-"}</td><td class="label">التكلفة التقديرية</td><td>${(r.estimated_cost || 0).toLocaleString()} ر.س</td></tr>
      <tr><td class="label">الحالة</td><td colspan="3">${r.status}</td></tr>
    </tbody></table></div>
    <div class="section"><div class="section-title">وصف العطل</div><p style="padding:6px 0">${r.fault_description || "-"}</p></div>
    ${r.required_parts ? `<div class="section"><div class="section-title">قطع الغيار المطلوبة</div><p style="padding:6px 0">${r.required_parts}</p></div>` : ""}
    ${r.notes ? `<div class="section"><div class="section-title">ملاحظات</div><p style="padding:6px 0">${r.notes}</p></div>` : ""}
  `;

  return (
    <Layout title="فحص المركبات">
      <div className="space-y-6 p-6" dir="rtl">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <ClipboardCheck className="h-6 w-6 text-primary" />
              فحص المركبات
              <Badge variant="outline" className="text-xs font-mono">F-VEH-02</Badge>
            </h1>
            <p className="text-muted-foreground text-sm mt-1">فحص المركبات وتحديد الأعطال والتوصيات الفنية</p>
          </div>
          <Button onClick={() => { setForm(emptyForm); setEditingId(null); setShowAdd(true); }} className="gap-2 bg-primary hover:bg-primary/90">
            <Plus className="h-4 w-4" /> فحص جديد
          </Button>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard title="إجمالي الفحوصات" value={stats.total} icon={Activity} variant="primary" />
          <StatCard title="قيد الفحص" value={stats.pending} icon={Clock} variant="warning" />
          <StatCard title="مكتمل" value={stats.completed} icon={CheckCircle} variant="success" />
          <StatCard title="حالات حرجة (استبدال)" value={stats.critical} icon={AlertTriangle} variant="rose" />
        </div>

        {/* Status Tabs */}
        <Tabs value={statusFilter} onValueChange={setStatusFilter} dir="rtl">
          <TabsList className="w-full grid grid-cols-4 h-11 p-1 bg-muted/60 backdrop-blur-sm border shadow-sm rounded-xl">
            {[
              { value: "all", label: "الكل", icon: FileText, count: items.length },
              { value: "قيد الفحص", label: "قيد الفحص", icon: Clock, count: stats.pending },
              { value: "مكتمل", label: "مكتمل", icon: CheckCircle, count: stats.completed },
              { value: "ملغي", label: "ملغي", icon: X, count: items.filter(i => i.status === "ملغي").length },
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

        {/* Search & Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="بحث بالرقم، المركبة، الفاحص..." value={search} onChange={e => setSearch(e.target.value)} className="ps-9" />
          </div>
          <Button variant={showFilters ? "default" : "outline"} onClick={() => setShowFilters(!showFilters)} className="gap-2">
            <Filter className="h-4 w-4" /> فلاتر
            {activeFiltersCount > 0 && <Badge className="h-5 w-5 p-0 justify-center bg-destructive text-destructive-foreground text-[10px]">{activeFiltersCount}</Badge>}
          </Button>
          {activeFiltersCount > 0 && (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="text-destructive gap-1"><X className="h-3.5 w-3.5" /> مسح</Button>
          )}
          <div className="flex-1" />
          <Button variant="outline" size="icon" onClick={handleExportCSV} title="تصدير CSV"><Download className="h-4 w-4" /></Button>
          <Button onClick={() => { setForm(emptyForm); setEditingId(null); setShowAdd(true); }} className="gap-2"><Plus className="h-4 w-4" /> فحص جديد</Button>
        </div>

        {showFilters && (
          <Card className="border-dashed"><CardContent className="p-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div><Label className="text-xs">نوع العطل</Label>
                <Select value={faultFilter} onValueChange={setFaultFilter}>
                  <SelectTrigger><SelectValue placeholder="جميع الأنواع" /></SelectTrigger>
                  <SelectContent><SelectItem value="all">جميع الأنواع</SelectItem>{faultTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label className="text-xs">التوصية</Label>
                <Select value={recFilter} onValueChange={setRecFilter}>
                  <SelectTrigger><SelectValue placeholder="جميع التوصيات" /></SelectTrigger>
                  <SelectContent><SelectItem value="all">جميع التوصيات</SelectItem>{recommendations.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
          </CardContent></Card>
        )}

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="space-y-3 p-4">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-lg" />)}</div>
            ) : (
              <ScrollArea className="h-[520px]" dir="ltr">
                <Table dir="rtl">
                  <TableHeader>
                    <TableRow className="bg-muted/40">
                      <TableHead className="text-right">رقم الفحص</TableHead>
                      <TableHead className="text-right">المركبة</TableHead>
                      <TableHead className="text-right">رقم اللوحة</TableHead>
                      <TableHead className="text-right">الفاحص</TableHead>
                      <TableHead className="text-right">تاريخ الفحص</TableHead>
                      <TableHead className="text-right">نوع العطل</TableHead>
                      <TableHead className="text-right">وصف العطل</TableHead>
                      <TableHead className="text-right">القطع المطلوبة</TableHead>
                      <TableHead className="text-right">التوصية</TableHead>
                      <TableHead className="text-right">التكلفة</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                      <TableHead className="text-center">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.length === 0 ? (
                      <TableRow><TableCell colSpan={12} className="text-center py-12 text-muted-foreground">
                        <ClipboardCheck className="h-10 w-10 mx-auto mb-2 opacity-40" />
                        لا توجد فحوصات مطابقة
                      </TableCell></TableRow>
                    ) : filtered.map(r => (
                      <TableRow key={r.id} className="hover:bg-muted/30 cursor-pointer" onClick={() => setSelected(r)}>
                        <TableCell className="font-mono text-xs font-semibold text-primary">{r.inspection_number}</TableCell>
                        <TableCell className="text-sm">{r.vehicle_name}</TableCell>
                        <TableCell className="font-mono text-xs">{r.plate_number || "-"}</TableCell>
                        <TableCell className="text-sm">{r.inspector}</TableCell>
                        <TableCell className="text-xs">{r.inspection_date}</TableCell>
                        <TableCell><Badge variant="outline" className="text-xs">{r.fault_type || "-"}</Badge></TableCell>
                        <TableCell className="text-xs max-w-[160px] truncate">{r.fault_description || "-"}</TableCell>
                        <TableCell className="text-xs max-w-[120px] truncate">{r.required_parts || "-"}</TableCell>
                        <TableCell>{getRecBadge(r.recommendation)}</TableCell>
                        <TableCell className="text-sm font-semibold">{(r.estimated_cost || 0).toLocaleString()} ر.س</TableCell>
                        <TableCell>{getStatusBadge(r.status)}</TableCell>
                        <TableCell onClick={e => e.stopPropagation()}>
                          <RowActionsMenu
                            onView={() => setSelected(r)}
                            onEdit={() => handleEdit(r)}
                            onDelete={() => setDeleteConfirm(r.id)}
                            onAttachments={() => setAttachmentTarget(r)}
                            printConfig={{
                              title: "تقرير فحص مركبة",
                              formCode: "F-VEH-02",
                              getContentHTML: () => buildPrintContent(r),
                            }}
                            extraActions={[
                              ...(r.status === "قيد الفحص" ? [
                                { label: "إكمال الفحص", icon: <CheckCircle className="h-4 w-4" />, onClick: () => updateStatus(r.id, "مكتمل") },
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
        <Sheet open={!!selected} onOpenChange={() => setSelected(null)}>
          <SheetContent side="left" className="w-[480px] sm:w-[540px] p-0" dir="rtl">
            {selected && (
              <>
                <SheetHeader className="bg-gradient-to-l from-primary to-primary-dark text-primary-foreground p-5 ps-10">
                  <SheetTitle className="text-primary-foreground flex items-center gap-2">
                    <ClipboardCheck className="h-5 w-5" />
                    فحص {selected.inspection_number}
                  </SheetTitle>
                </SheetHeader>
                <ScrollArea className="h-[calc(100vh-80px)]">
                  <div className="p-5 space-y-5">
                    <div className="flex items-center gap-3 flex-wrap">
                      {getStatusBadge(selected.status)}
                      {getRecBadge(selected.recommendation)}
                    </div>

                    <Separator />

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div className="flex items-center gap-2"><Car className="h-4 w-4 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">المركبة</p><p className="font-semibold">{selected.vehicle_name}</p></div></div>
                      <div className="flex items-center gap-2"><FileText className="h-4 w-4 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">رقم اللوحة</p><p className="font-semibold">{selected.plate_number || "-"}</p></div></div>
                      <div className="flex items-center gap-2"><User className="h-4 w-4 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">الفاحص</p><p className="font-semibold">{selected.inspector}</p></div></div>
                      <div className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">تاريخ الفحص</p><p className="font-semibold">{selected.inspection_date}</p></div></div>
                      <div className="flex items-center gap-2"><Wrench className="h-4 w-4 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">نوع العطل</p><p className="font-semibold">{selected.fault_type || "-"}</p></div></div>
                      <div><p className="text-xs text-muted-foreground">التكلفة التقديرية</p><p className="font-semibold text-primary">{(selected.estimated_cost || 0).toLocaleString()} ر.س</p></div>
                    </div>

                    <Separator />

                    <div><p className="text-xs text-muted-foreground mb-1">وصف العطل</p><p className="text-sm bg-muted/50 rounded-lg p-3">{selected.fault_description || "-"}</p></div>

                    {selected.required_parts && (
                      <div><p className="text-xs text-muted-foreground mb-1">قطع الغيار المطلوبة</p><p className="text-sm bg-muted/50 rounded-lg p-3">{selected.required_parts}</p></div>
                    )}

                    {selected.notes && (
                      <div><p className="text-xs text-muted-foreground mb-1">ملاحظات</p><p className="text-sm bg-muted/50 rounded-lg p-3">{selected.notes}</p></div>
                    )}

                    <Separator />

                    <div className="flex gap-2 flex-wrap">
                      {selected.status === "قيد الفحص" && (
                        <Button size="sm" onClick={() => { updateStatus(selected.id, "مكتمل"); setSelected(null); }} className="gap-1">
                          <CheckCircle className="h-3.5 w-3.5" /> إكمال الفحص
                        </Button>
                      )}
                      <Button size="sm" variant="outline" onClick={() => handleEdit(selected)} className="gap-1">تعديل</Button>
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
                {editingId ? "تعديل فحص المركبة" : "فحص مركبة جديد"}
                <span className="block text-xs font-normal opacity-80 mt-0.5">F-VEH-02</span>
              </DialogTitle>
            </DialogHeader>
            <ScrollArea className="max-h-[65vh]" dir="ltr">
              <div className="space-y-5 p-1" dir="rtl">
                <div>
                  <h3 className="text-sm font-semibold text-primary mb-3 border-b border-primary/20 pb-1">1. بيانات المركبة والفاحص</h3>
                  <div className="grid grid-cols-3 gap-3">
                    <div><Label>المركبة *</Label><Input value={form.vehicle_name} onChange={e => setForm(p => ({ ...p, vehicle_name: e.target.value }))} placeholder="مثال: تويوتا هايلكس" /></div>
                    <div><Label>رقم اللوحة</Label><Input value={form.plate_number} onChange={e => setForm(p => ({ ...p, plate_number: e.target.value }))} placeholder="أ ب ج 1234" /></div>
                    <div><Label>الفاحص (الفني) *</Label><Input value={form.inspector} onChange={e => setForm(p => ({ ...p, inspector: e.target.value }))} placeholder="اسم الفني" /></div>
                    <div><Label>تاريخ الفحص</Label><Input type="date" value={form.inspection_date} onChange={e => setForm(p => ({ ...p, inspection_date: e.target.value }))} /></div>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-primary mb-3 border-b border-primary/20 pb-1">2. نتائج الفحص</h3>
                  <div className="grid grid-cols-3 gap-3">
                    <div><Label>نوع العطل</Label>
                      <Select value={form.fault_type} onValueChange={v => setForm(p => ({ ...p, fault_type: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>{faultTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div><Label>التوصية</Label>
                      <Select value={form.recommendation} onValueChange={v => setForm(p => ({ ...p, recommendation: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>{recommendations.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div><Label>التكلفة التقديرية (ر.س)</Label><Input type="number" value={form.estimated_cost} onChange={e => setForm(p => ({ ...p, estimated_cost: Number(e.target.value) }))} /></div>
                    <div className="col-span-3"><Label>وصف العطل *</Label><Textarea value={form.fault_description} onChange={e => setForm(p => ({ ...p, fault_description: e.target.value }))} rows={3} placeholder="وصف تفصيلي لنتائج فحص المركبة" /></div>
                    <div className="col-span-3"><Label>قطع الغيار المطلوبة</Label><Input value={form.required_parts} onChange={e => setForm(p => ({ ...p, required_parts: e.target.value }))} placeholder="إن وجدت" /></div>
                    <div className="col-span-3"><Label>ملاحظات</Label><Textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} rows={2} /></div>
                  </div>
                </div>
              </div>
            </ScrollArea>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setShowAdd(false); setEditingId(null); setForm(emptyForm); }}>إلغاء</Button>
              <Button onClick={editingId ? handleUpdate : handleAdd} disabled={!form.vehicle_name || !form.inspector || !form.fault_description || createIns.isPending || updateIns.isPending}>
                {(createIns.isPending || updateIns.isPending) ? "جاري الحفظ..." : editingId ? "حفظ التعديلات" : "حفظ الفحص"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirm */}
        <ConfirmDialog
          open={!!deleteConfirm}
          onOpenChange={() => setDeleteConfirm(null)}
          title="حذف الفحص"
          description="هل أنت متأكد من حذف هذا الفحص؟ لا يمكن التراجع."
          confirmText="حذف"
          onConfirm={handleDelete}
          variant="danger"
        />

        {/* Attachments */}
        {attachmentTarget && (
          <AttachmentDialog
            open={!!attachmentTarget}
            onOpenChange={() => setAttachmentTarget(null)}
            recordId={attachmentTarget.id}
            recordLabel={`فحص ${attachmentTarget.inspection_number}`}
            attachments={Array.isArray(attachmentTarget.attachments) ? attachmentTarget.attachments : []}
            onAttachmentsChange={(atts) => {
              updateIns.mutate({ id: attachmentTarget.id, attachments: atts as any });
              setAttachmentTarget(null);
            }}
          />
        )}

        {/* AI */}
        <FleetAIPanel context={`فحص المركبات - إجمالي: ${stats.total}, قيد الفحص: ${stats.pending}, حالات حرجة: ${stats.critical}`} activeTab="definitions" />
      </div>
    </Layout>
  );
}
