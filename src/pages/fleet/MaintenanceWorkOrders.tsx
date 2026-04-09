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
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { StatCard } from "@/components/StatCard";
import { RowActionsMenu } from "@/components/RowActionsMenu";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { FleetAIPanel } from "@/components/fleet/FleetAIPanel";
import { buildPrintHTML, buildInfoGridHTML } from "@/components/PrintFormView";
import { useWorkOrders, useCreateWorkOrder, useUpdateWorkOrder, useDeleteWorkOrder, type WorkOrder } from "@/hooks/useWorkOrders";
import { supabase } from "@/integrations/supabase/client";
import {
  Plus, Search, Wrench, Clock, CheckCircle, AlertTriangle,
  Filter, DollarSign, Eye, FileText, Settings, XCircle, Play, Download
} from "lucide-react";
import { toast } from "@/components/ui/sonner";

const statusOptions = ["صادر", "بانتظار الاعتماد", "معتمد", "قيد التنفيذ", "مكتمل", "مغلق"];

const statusBadge = (s: string) => {
  switch (s) {
    case "مكتمل": case "مغلق": return "default";
    case "قيد التنفيذ": return "secondary";
    case "معتمد": return "outline";
    case "بانتظار الاعتماد": return "outline";
    default: return "outline";
  }
};

const emptyForm = {
  vehicle_name: "", plate_number: "", maintenance_type: "تصحيحية",
  workshop: "", workshop_type: "خارجية", assigned_technician: "",
  start_date: new Date().toISOString().split("T")[0], expected_end_date: "",
  estimated_cost: 0, notes: "",
};

export default function MaintenanceWorkOrders() {
  const { data: items = [], isLoading } = useWorkOrders();
  const createMut = useCreateWorkOrder();
  const updateMut = useUpdateWorkOrder();
  const deleteMut = useDeleteWorkOrder();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [activeTab, setActiveTab] = useState("all");

  const [showAdd, setShowAdd] = useState(false);
  const [editItem, setEditItem] = useState<WorkOrder | null>(null);
  const [selected, setSelected] = useState<WorkOrder | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // Execution dialog
  const [execItem, setExecItem] = useState<WorkOrder | null>(null);
  const [execForm, setExecForm] = useState({ work_performed: "", parts_used: "", actual_cost: 0, assigned_technician: "", workshop: "" });

  // Closure dialog
  const [closeItem, setCloseItem] = useState<WorkOrder | null>(null);
  const [closeForm, setCloseForm] = useState({ closure_result: "ناجحة", actual_cost: 0, closure_notes: "" });

  const [form, setForm] = useState(emptyForm);

  const filtered = useMemo(() => {
    return items.filter(i => {
      if (search && !i.work_order_number.includes(search) && !i.vehicle_name.includes(search) && !i.workshop?.includes(search)) return false;
      if (statusFilter !== "all" && i.status !== statusFilter) return false;
      if (typeFilter !== "all" && i.maintenance_type !== typeFilter) return false;
      if (activeTab === "pending" && !["صادر", "بانتظار الاعتماد"].includes(i.status)) return false;
      if (activeTab === "inprogress" && i.status !== "قيد التنفيذ") return false;
      if (activeTab === "completed" && !["مكتمل", "مغلق"].includes(i.status)) return false;
      return true;
    });
  }, [items, search, statusFilter, typeFilter, activeTab]);

  const kpis = useMemo(() => ({
    total: items.length,
    inProgress: items.filter(i => i.status === "قيد التنفيذ").length,
    completed: items.filter(i => i.status === "مكتمل" || i.status === "مغلق").length,
    pending: items.filter(i => i.status === "بانتظار الاعتماد" || i.status === "صادر").length,
    totalCost: items.reduce((s, i) => s + (i.actual_cost || i.estimated_cost || 0), 0),
  }), [items]);

  const handleAdd = () => {
    const num = `أ.ع-${String(items.length + 1).padStart(4, "0")}`;
    createMut.mutate({ ...form, work_order_number: num, estimated_cost: form.estimated_cost || 0 });
    setShowAdd(false);
    setForm(emptyForm);
  };

  const handleEdit = () => {
    if (!editItem) return;
    updateMut.mutate({ id: editItem.id, ...form });
    setEditItem(null);
    setForm(emptyForm);
  };

  const openEdit = (item: WorkOrder) => {
    setForm({
      vehicle_name: item.vehicle_name, plate_number: item.plate_number || "",
      maintenance_type: item.maintenance_type, workshop: item.workshop || "",
      workshop_type: item.workshop_type || "خارجية", assigned_technician: item.assigned_technician || "",
      start_date: item.start_date || "", expected_end_date: item.expected_end_date || "",
      estimated_cost: item.estimated_cost || 0, notes: item.notes || "",
    });
    setEditItem(item);
  };

  const updateStatus = (id: string, status: string, extra: Record<string, any> = {}) => {
    updateMut.mutate({ id, status, ...extra });
  };

  const handleExec = () => {
    if (!execItem) return;
    updateMut.mutate({
      id: execItem.id,
      status: "قيد التنفيذ",
      work_performed: execForm.work_performed,
      parts_used: execForm.parts_used ? JSON.parse(`[${execForm.parts_used}]`.replace(/\[+/g, "[").replace(/\]+/g, "]")) : null,
      actual_cost: execForm.actual_cost,
      assigned_technician: execForm.assigned_technician || execItem.assigned_technician,
      workshop: execForm.workshop || execItem.workshop,
      progress: 50,
    });
    setExecItem(null);
  };

  const handleClose = async () => {
    if (!closeItem) return;
    updateMut.mutate({
      id: closeItem.id,
      status: "مغلق",
      closure_result: closeForm.closure_result,
      actual_cost: closeForm.actual_cost || closeItem.actual_cost,
      closure_notes: closeForm.closure_notes,
      actual_end_date: new Date().toISOString().split("T")[0],
      progress: 100,
    });

    // Auto-deduct parts from inventory
    if (closeItem.parts_used && Array.isArray(closeItem.parts_used) && closeItem.parts_used.length > 0) {
      for (const part of closeItem.parts_used as any[]) {
        if (!part?.name || !part?.qty) continue;
        const { data: items } = await supabase
          .from("consumables")
          .select("id, name, current_stock")
          .ilike("name", `%${part.name}%`)
          .limit(1);
        if (items && items.length > 0) {
          const item = items[0];
          await supabase.from("consumables")
            .update({ current_stock: Math.max(0, (item.current_stock || 0) - part.qty), updated_at: new Date().toISOString() })
            .eq("id", item.id);
        }
      }
    }
    setCloseItem(null);
  };

  const openExecDialog = (item: WorkOrder) => {
    setExecForm({
      work_performed: item.work_performed || "",
      parts_used: item.parts_used ? JSON.stringify(item.parts_used) : "",
      actual_cost: item.actual_cost || item.estimated_cost || 0,
      assigned_technician: item.assigned_technician || "",
      workshop: item.workshop || "",
    });
    setExecItem(item);
  };

  const openCloseDialog = (item: WorkOrder) => {
    setCloseForm({
      closure_result: "ناجحة",
      actual_cost: item.actual_cost || item.estimated_cost || 0,
      closure_notes: "",
    });
    setCloseItem(item);
  };

  const getStatusActions = (item: WorkOrder) => {
    const actions: { label: string; onClick: () => void }[] = [];
    if (item.status === "صادر") actions.push({ label: "إرسال للاعتماد", onClick: () => updateStatus(item.id, "بانتظار الاعتماد") });
    if (item.status === "بانتظار الاعتماد") {
      actions.push({ label: "✅ اعتماد", onClick: () => updateStatus(item.id, "معتمد", { approval_date: new Date().toISOString().split("T")[0], approved_by: "المشرف" }) });
      actions.push({ label: "❌ رفض", onClick: () => updateStatus(item.id, "مرفوض") });
    }
    if (item.status === "معتمد") actions.push({ label: "▶ بدء التنفيذ", onClick: () => openExecDialog(item) });
    if (item.status === "قيد التنفيذ") actions.push({ label: "✅ إكمال", onClick: () => updateStatus(item.id, "مكتمل", { actual_end_date: new Date().toISOString().split("T")[0], progress: 100 }) });
    if (item.status === "مكتمل") actions.push({ label: "🔒 إغلاق أمر العمل", onClick: () => openCloseDialog(item) });
    return actions;
  };

  const printOrder = (item: WorkOrder) => {
    const content = buildInfoGridHTML([
      { label: "رقم أمر العمل", value: item.work_order_number },
      { label: "المركبة", value: item.vehicle_name },
      { label: "اللوحة", value: item.plate_number || "-" },
      { label: "نوع الصيانة", value: item.maintenance_type },
      { label: "الورشة", value: item.workshop || "-" },
      { label: "نوع الورشة", value: item.workshop_type || "-" },
      { label: "الفني المسؤول", value: item.assigned_technician || "-" },
      { label: "تاريخ البدء", value: item.start_date || "-" },
      { label: "تاريخ الانتهاء المتوقع", value: item.expected_end_date || "-" },
      { label: "تاريخ الانتهاء الفعلي", value: item.actual_end_date || "-" },
      { label: "التكلفة التقديرية", value: `${(item.estimated_cost || 0).toLocaleString()} ر.س` },
      { label: "التكلفة الفعلية", value: `${(item.actual_cost || 0).toLocaleString()} ر.س` },
      { label: "نسبة الإنجاز", value: `${item.progress || 0}%` },
      { label: "الحالة", value: item.status },
      { label: "الأعمال المنفذة", value: item.work_performed || "-" },
      { label: "نتيجة الإغلاق", value: item.closure_result || "-" },
      { label: "ملاحظات", value: item.notes || "-" },
    ]);
    const html = buildPrintHTML("أمر عمل صيانة مركبة", "F-VEH-03", content);
    const w = window.open("", "_blank");
    if (w) { w.document.write(html); w.document.close(); w.print(); }
  };

  const exportCSV = () => {
    const headers = ["رقم الأمر", "المركبة", "نوع الصيانة", "الورشة", "تاريخ البدء", "التكلفة", "الحالة"];
    const rows = filtered.map(i => [i.work_order_number, i.vehicle_name, i.maintenance_type, i.workshop || "", i.start_date || "", (i.actual_cost || i.estimated_cost || 0).toString(), i.status]);
    const csv = "\uFEFF" + [headers, ...rows].map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "work_orders.csv"; a.click();
    toast.success("تم تصدير البيانات");
  };

  const tabCounts = {
    all: items.length,
    pending: items.filter(i => ["صادر", "بانتظار الاعتماد"].includes(i.status)).length,
    inprogress: items.filter(i => i.status === "قيد التنفيذ").length,
    completed: items.filter(i => ["مكتمل", "مغلق"].includes(i.status)).length,
  };

  const renderFormFields = () => (
    <div className="grid grid-cols-3 gap-4 p-4" dir="rtl">
      <div className="space-y-2">
        <Label>المركبة *</Label>
        <Input value={form.vehicle_name} onChange={e => setForm(p => ({ ...p, vehicle_name: e.target.value }))} />
      </div>
      <div className="space-y-2">
        <Label>رقم اللوحة</Label>
        <Input value={form.plate_number} onChange={e => setForm(p => ({ ...p, plate_number: e.target.value }))} />
      </div>
      <div className="space-y-2">
        <Label>نوع الصيانة</Label>
        <Select value={form.maintenance_type} onValueChange={v => setForm(p => ({ ...p, maintenance_type: v }))}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="دورية">دورية</SelectItem>
            <SelectItem value="تصحيحية">تصحيحية</SelectItem>
            <SelectItem value="طارئة">طارئة</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>الورشة</Label>
        <Input value={form.workshop} onChange={e => setForm(p => ({ ...p, workshop: e.target.value }))} />
      </div>
      <div className="space-y-2">
        <Label>نوع الورشة</Label>
        <Select value={form.workshop_type} onValueChange={v => setForm(p => ({ ...p, workshop_type: v }))}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="داخلية">داخلية</SelectItem>
            <SelectItem value="خارجية">خارجية</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>الفني المسؤول</Label>
        <Input value={form.assigned_technician} onChange={e => setForm(p => ({ ...p, assigned_technician: e.target.value }))} />
      </div>
      <div className="space-y-2">
        <Label>تاريخ البدء</Label>
        <Input type="date" value={form.start_date} onChange={e => setForm(p => ({ ...p, start_date: e.target.value }))} />
      </div>
      <div className="space-y-2">
        <Label>تاريخ الانتهاء المتوقع</Label>
        <Input type="date" value={form.expected_end_date} onChange={e => setForm(p => ({ ...p, expected_end_date: e.target.value }))} />
      </div>
      <div className="space-y-2">
        <Label>التكلفة التقديرية (ر.س)</Label>
        <Input type="number" value={form.estimated_cost} onChange={e => setForm(p => ({ ...p, estimated_cost: Number(e.target.value) }))} />
      </div>
      <div className="space-y-2 col-span-3">
        <Label>ملاحظات</Label>
        <Textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} />
      </div>
    </div>
  );

  return (
    <Layout title="أوامر عمل الصيانة">
      <div className="space-y-4 p-4 md:p-6" dir="rtl">
        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <StatCard title="إجمالي الأوامر" value={kpis.total} icon={Wrench} variant="blue" />
          <StatCard title="بانتظار الاعتماد" value={kpis.pending} icon={Clock} variant="amber" />
          <StatCard title="قيد التنفيذ" value={kpis.inProgress} icon={Settings} variant="info" />
          <StatCard title="مكتملة / مغلقة" value={kpis.completed} icon={CheckCircle} variant="emerald" />
          <StatCard title="إجمالي التكاليف" value={`${kpis.totalCost.toLocaleString()} ر.س`} icon={DollarSign} variant="rose" />
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
          <TabsList className="grid grid-cols-4 gap-2 bg-transparent h-auto p-0">
            {[
              { v: "all", label: "الكل", icon: FileText, count: tabCounts.all },
              { v: "pending", label: "معلقة", icon: Clock, count: tabCounts.pending },
              { v: "inprogress", label: "قيد التنفيذ", icon: Play, count: tabCounts.inprogress },
              { v: "completed", label: "مكتملة", icon: CheckCircle, count: tabCounts.completed },
            ].map(t => (
              <TabsTrigger key={t.v} value={t.v} className="data-[state=active]:bg-primary/10 data-[state=active]:text-primary data-[state=active]:shadow-sm border rounded-lg px-3 py-2.5 flex items-center gap-2 transition-all hover:scale-[1.02]">
                <t.icon className="h-4 w-4" />
                <span className="text-sm font-medium">{t.label}</span>
                <Badge variant="secondary" className="text-xs px-1.5 min-w-[20px]">{t.count}</Badge>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {/* Filters & Actions */}
        <Card>
          <CardContent className="p-3">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="relative">
                <Search className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث بالرقم أو المركبة أو الورشة..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger><Filter className="h-4 w-4 ml-2" /><SelectValue placeholder="الحالة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الحالات</SelectItem>
                  {statusOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger><Wrench className="h-4 w-4 ml-2" /><SelectValue placeholder="نوع الصيانة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الأنواع</SelectItem>
                  <SelectItem value="دورية">دورية</SelectItem>
                  <SelectItem value="تصحيحية">تصحيحية</SelectItem>
                  <SelectItem value="طارئة">طارئة</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex gap-2">
                <Button onClick={() => { setForm(emptyForm); setShowAdd(true); }} className="gap-1 flex-1"><Plus className="h-4 w-4" /> أمر عمل جديد</Button>
                <Button variant="outline" size="icon" onClick={exportCSV} title="تصدير CSV"><Download className="h-4 w-4" /></Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="text-center py-12 text-muted-foreground">جارٍ التحميل...</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right">رقم الأمر</TableHead>
                    <TableHead className="text-right">المركبة</TableHead>
                    <TableHead className="text-right">نوع الصيانة</TableHead>
                    <TableHead className="text-right">الورشة</TableHead>
                    <TableHead className="text-right">تاريخ البدء</TableHead>
                    <TableHead className="text-right">التكلفة</TableHead>
                    <TableHead className="text-right">التقدم</TableHead>
                    <TableHead className="text-right">الحالة</TableHead>
                    <TableHead className="text-right">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.length === 0 ? (
                    <TableRow><TableCell colSpan={9} className="text-center text-muted-foreground py-8">لا توجد أوامر عمل</TableCell></TableRow>
                  ) : filtered.map(item => (
                    <TableRow key={item.id} className="hover:bg-muted/50 cursor-pointer" onClick={() => { setSelected(item); setShowDetail(true); }}>
                      <TableCell className="font-medium">{item.work_order_number}</TableCell>
                      <TableCell>{item.vehicle_name}</TableCell>
                      <TableCell><Badge variant="outline">{item.maintenance_type}</Badge></TableCell>
                      <TableCell>{item.workshop || "-"}</TableCell>
                      <TableCell>{item.start_date || "-"}</TableCell>
                      <TableCell>{(item.actual_cost || item.estimated_cost || 0).toLocaleString()} ر.س</TableCell>
                      <TableCell><Progress value={item.progress || 0} className="h-2 w-16" /></TableCell>
                      <TableCell><Badge variant={statusBadge(item.status)}>{item.status}</Badge></TableCell>
                      <TableCell onClick={e => e.stopPropagation()}>
                        <RowActionsMenu
                          onView={() => { setSelected(item); setShowDetail(true); }}
                          onEdit={() => openEdit(item)}
                          onDelete={() => setDeleteId(item.id)}
                          onPrint={() => printOrder(item)}
                          extraActions={getStatusActions(item)}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Add Dialog */}
        <Dialog open={showAdd} onOpenChange={setShowAdd}>
          <DialogContent className="max-w-3xl">
            <DialogHeader className="bg-gradient-to-l from-primary/10 to-transparent p-4 -m-6 mb-0 rounded-t-lg">
              <DialogTitle>إصدار أمر عمل صيانة (F-VEH-03)</DialogTitle>
            </DialogHeader>
            <ScrollArea className="max-h-[65vh]" dir="ltr">{renderFormFields()}</ScrollArea>
            <DialogFooter className="border-t pt-3">
              <Button variant="outline" onClick={() => setShowAdd(false)}>إلغاء</Button>
              <Button onClick={handleAdd} disabled={!form.vehicle_name || createMut.isPending}>إصدار أمر العمل</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Dialog */}
        <Dialog open={!!editItem} onOpenChange={() => setEditItem(null)}>
          <DialogContent className="max-w-3xl">
            <DialogHeader className="bg-gradient-to-l from-primary/10 to-transparent p-4 -m-6 mb-0 rounded-t-lg">
              <DialogTitle>تعديل أمر العمل - {editItem?.work_order_number}</DialogTitle>
            </DialogHeader>
            <ScrollArea className="max-h-[65vh]" dir="ltr">{renderFormFields()}</ScrollArea>
            <DialogFooter className="border-t pt-3">
              <Button variant="outline" onClick={() => setEditItem(null)}>إلغاء</Button>
              <Button onClick={handleEdit} disabled={updateMut.isPending}>حفظ التعديلات</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Execution Dialog */}
        <Dialog open={!!execItem} onOpenChange={() => setExecItem(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader className="bg-gradient-to-l from-blue-500/10 to-transparent p-4 -m-6 mb-0 rounded-t-lg">
              <DialogTitle className="flex items-center gap-2"><Play className="h-5 w-5 text-blue-600" /> تنفيذ الصيانة - {execItem?.work_order_number}</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-4 p-2" dir="rtl">
              <div className="space-y-2">
                <Label>الورشة</Label>
                <Input value={execForm.workshop} onChange={e => setExecForm(p => ({ ...p, workshop: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>الفني المسؤول</Label>
                <Input value={execForm.assigned_technician} onChange={e => setExecForm(p => ({ ...p, assigned_technician: e.target.value }))} />
              </div>
              <div className="space-y-2 col-span-2">
                <Label>الأعمال المنفذة</Label>
                <Textarea value={execForm.work_performed} onChange={e => setExecForm(p => ({ ...p, work_performed: e.target.value }))} rows={3} />
              </div>
              <div className="space-y-2 col-span-2">
                <Label>قطع الغيار (وصف)</Label>
                <Textarea value={execForm.parts_used} onChange={e => setExecForm(p => ({ ...p, parts_used: e.target.value }))} rows={2} placeholder='مثال: فلتر زيت، فلتر هواء' />
              </div>
              <div className="space-y-2">
                <Label>التكلفة الفعلية (ر.س)</Label>
                <Input type="number" value={execForm.actual_cost} onChange={e => setExecForm(p => ({ ...p, actual_cost: Number(e.target.value) }))} />
              </div>
            </div>
            <DialogFooter className="border-t pt-3">
              <Button variant="outline" onClick={() => setExecItem(null)}>إلغاء</Button>
              <Button onClick={handleExec} disabled={updateMut.isPending} className="gap-1"><Play className="h-4 w-4" /> بدء التنفيذ</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Closure Dialog */}
        <Dialog open={!!closeItem} onOpenChange={() => setCloseItem(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader className="bg-gradient-to-l from-emerald-500/10 to-transparent p-4 -m-6 mb-0 rounded-t-lg">
              <DialogTitle className="flex items-center gap-2"><CheckCircle className="h-5 w-5 text-emerald-600" /> إغلاق أمر العمل - {closeItem?.work_order_number}</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-4 p-2" dir="rtl">
              <div className="space-y-2">
                <Label>نتيجة الصيانة</Label>
                <Select value={closeForm.closure_result} onValueChange={v => setCloseForm(p => ({ ...p, closure_result: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ناجحة">ناجحة</SelectItem>
                    <SelectItem value="جزئية">جزئية</SelectItem>
                    <SelectItem value="تحتاج متابعة">تحتاج متابعة</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>التكلفة النهائية (ر.س)</Label>
                <Input type="number" value={closeForm.actual_cost} onChange={e => setCloseForm(p => ({ ...p, actual_cost: Number(e.target.value) }))} />
              </div>
              <div className="space-y-2 col-span-2">
                <Label>ملاحظات الإغلاق</Label>
                <Textarea value={closeForm.closure_notes} onChange={e => setCloseForm(p => ({ ...p, closure_notes: e.target.value }))} rows={3} />
              </div>
            </div>
            <DialogFooter className="border-t pt-3">
              <Button variant="outline" onClick={() => setCloseItem(null)}>إلغاء</Button>
              <Button onClick={handleClose} disabled={updateMut.isPending} className="gap-1 bg-emerald-600 hover:bg-emerald-700"><CheckCircle className="h-4 w-4" /> إغلاق أمر العمل</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirm */}
        <ConfirmDialog
          open={!!deleteId}
          onOpenChange={() => setDeleteId(null)}
          title="حذف أمر العمل"
          description="هل أنت متأكد من حذف أمر العمل هذا؟ لا يمكن التراجع عن هذا الإجراء."
          confirmText="حذف"
          onConfirm={() => { if (deleteId) { deleteMut.mutate(deleteId); setDeleteId(null); } }}
        />

        {/* Detail Sheet */}
        <Sheet open={showDetail} onOpenChange={setShowDetail}>
          <SheetContent side="left" className="w-[520px] sm:max-w-lg">
            <SheetHeader className="pb-4 border-b">
              <SheetTitle className="flex items-center gap-2 pt-2"><Eye className="h-5 w-5" /> تفاصيل أمر العمل</SheetTitle>
            </SheetHeader>
            {selected && (
              <ScrollArea className="h-[calc(100vh-120px)] mt-4">
                <div className="space-y-4 pe-4" dir="rtl">
                  {/* Progress */}
                  <div className="bg-muted/50 rounded-lg p-3">
                    <p className="text-xs text-muted-foreground mb-1">نسبة الإنجاز</p>
                    <Progress value={selected.progress || 0} className="h-3" />
                    <p className="text-xs text-center mt-1 font-medium">{selected.progress || 0}%</p>
                  </div>

                  {/* Status badge */}
                  <div className="flex items-center gap-2">
                    <Badge variant={statusBadge(selected.status)} className="text-sm px-3 py-1">{selected.status}</Badge>
                    <Badge variant="outline">{selected.maintenance_type}</Badge>
                  </div>

                  {/* Info sections */}
                  <div className="space-y-1">
                    <h4 className="text-sm font-semibold text-primary border-b pb-1">بيانات أمر العمل</h4>
                    {[
                      { l: "رقم الأمر", v: selected.work_order_number },
                      { l: "المركبة", v: selected.vehicle_name },
                      { l: "اللوحة", v: selected.plate_number || "-" },
                      { l: "الورشة", v: selected.workshop || "-" },
                      { l: "نوع الورشة", v: selected.workshop_type || "-" },
                      { l: "الفني", v: selected.assigned_technician || "-" },
                    ].map((f, i) => (
                      <div key={i} className="grid grid-cols-[130px_1fr] gap-2 text-sm py-1">
                        <span className="text-muted-foreground">{f.l}:</span>
                        <span className="font-medium">{f.v}</span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1">
                    <h4 className="text-sm font-semibold text-primary border-b pb-1">التواريخ والتكاليف</h4>
                    {[
                      { l: "تاريخ البدء", v: selected.start_date || "-" },
                      { l: "الانتهاء المتوقع", v: selected.expected_end_date || "-" },
                      { l: "الانتهاء الفعلي", v: selected.actual_end_date || "-" },
                      { l: "التكلفة التقديرية", v: `${(selected.estimated_cost || 0).toLocaleString()} ر.س` },
                      { l: "التكلفة الفعلية", v: `${(selected.actual_cost || 0).toLocaleString()} ر.س` },
                    ].map((f, i) => (
                      <div key={i} className="grid grid-cols-[130px_1fr] gap-2 text-sm py-1">
                        <span className="text-muted-foreground">{f.l}:</span>
                        <span className="font-medium">{f.v}</span>
                      </div>
                    ))}
                  </div>

                  {(selected.work_performed || selected.closure_result) && (
                    <div className="space-y-1">
                      <h4 className="text-sm font-semibold text-primary border-b pb-1">بيانات التنفيذ والإغلاق</h4>
                      {[
                        { l: "الأعمال المنفذة", v: selected.work_performed || "-" },
                        { l: "نتيجة الإغلاق", v: selected.closure_result || "-" },
                        { l: "ملاحظات الإغلاق", v: selected.closure_notes || "-" },
                      ].map((f, i) => (
                        <div key={i} className="grid grid-cols-[130px_1fr] gap-2 text-sm py-1">
                          <span className="text-muted-foreground">{f.l}:</span>
                          <span className="font-medium">{f.v}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {selected.notes && (
                    <div className="bg-muted/30 rounded-lg p-3">
                      <p className="text-xs text-muted-foreground mb-1">ملاحظات</p>
                      <p className="text-sm">{selected.notes}</p>
                    </div>
                  )}

                  {/* Quick Actions */}
                  <div className="flex gap-2 pt-2">
                    <Button variant="outline" size="sm" onClick={() => printOrder(selected)} className="gap-1"><FileText className="h-3 w-3" /> طباعة</Button>
                    <Button variant="outline" size="sm" onClick={() => { openEdit(selected); setShowDetail(false); }} className="gap-1">تعديل</Button>
                  </div>
                </div>
              </ScrollArea>
            )}
          </SheetContent>
        </Sheet>

        <FleetAIPanel context={`أوامر عمل الصيانة - إجمالي: ${kpis.total}, قيد التنفيذ: ${kpis.inProgress}, مكتملة: ${kpis.completed}, التكاليف: ${kpis.totalCost.toLocaleString()} ر.س`} activeTab="definitions" />
      </div>
    </Layout>
  );
}
