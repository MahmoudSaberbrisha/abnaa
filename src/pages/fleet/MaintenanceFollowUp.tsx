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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Slider } from "@/components/ui/slider";
import { StatCard } from "@/components/StatCard";
import { RowActionsMenu } from "@/components/RowActionsMenu";
import { FleetAIPanel } from "@/components/fleet/FleetAIPanel";
import { buildPrintHTML, buildInfoGridHTML } from "@/components/PrintFormView";
import { useWorkOrders, useUpdateWorkOrder, type WorkOrder } from "@/hooks/useWorkOrders";
import {
  Search, Wrench, Clock, CheckCircle, AlertTriangle,
  Filter, DollarSign, Eye, FileText, Play, Download,
  Settings, Timer, TrendingUp
} from "lucide-react";
import { toast } from "@/components/ui/sonner";

export default function MaintenanceFollowUp() {
  const { data: allOrders = [], isLoading } = useWorkOrders();
  const updateMut = useUpdateWorkOrder();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [workshopFilter, setWorkshopFilter] = useState("all");
  const [activeTab, setActiveTab] = useState("all");

  const [selected, setSelected] = useState<WorkOrder | null>(null);
  const [showDetail, setShowDetail] = useState(false);

  // Update progress dialog
  const [progressItem, setProgressItem] = useState<WorkOrder | null>(null);
  const [progressForm, setProgressForm] = useState({ progress: 0, work_performed: "", parts_used: "", actual_cost: 0 });

  // Complete dialog
  const [completeItem, setCompleteItem] = useState<WorkOrder | null>(null);
  const [completeForm, setCompleteForm] = useState({ work_performed: "", actual_cost: 0, closure_result: "ناجحة", closure_notes: "" });

  // Only show orders that are in execution-relevant statuses
  const executionOrders = useMemo(() =>
    allOrders.filter(o => ["معتمد", "قيد التنفيذ", "مكتمل", "مغلق"].includes(o.status)),
    [allOrders]
  );

  const workshops = useMemo(() => {
    const set = new Set(executionOrders.map(o => o.workshop).filter(Boolean));
    return Array.from(set) as string[];
  }, [executionOrders]);

  const filtered = useMemo(() => {
    return executionOrders.filter(i => {
      if (search && !i.work_order_number.includes(search) && !i.vehicle_name.includes(search) && !i.workshop?.includes(search)) return false;
      if (statusFilter !== "all" && i.status !== statusFilter) return false;
      if (workshopFilter !== "all" && i.workshop !== workshopFilter) return false;
      if (activeTab === "inprogress" && i.status !== "قيد التنفيذ") return false;
      if (activeTab === "completed" && !["مكتمل", "مغلق"].includes(i.status)) return false;
      if (activeTab === "delayed") {
        const isLate = i.status === "قيد التنفيذ" && i.expected_end_date && new Date(i.expected_end_date) < new Date();
        if (!isLate) return false;
      }
      return true;
    });
  }, [executionOrders, search, statusFilter, workshopFilter, activeTab]);

  const kpis = useMemo(() => {
    const inProgress = executionOrders.filter(i => i.status === "قيد التنفيذ");
    const completed = executionOrders.filter(i => ["مكتمل", "مغلق"].includes(i.status));
    const delayed = inProgress.filter(i => i.expected_end_date && new Date(i.expected_end_date) < new Date());
    const totalCost = executionOrders.reduce((s, i) => s + (i.actual_cost || i.estimated_cost || 0), 0);
    const avgProgress = inProgress.length > 0 ? Math.round(inProgress.reduce((s, i) => s + (i.progress || 0), 0) / inProgress.length) : 0;
    return { total: executionOrders.length, inProgress: inProgress.length, completed: completed.length, delayed: delayed.length, totalCost, avgProgress };
  }, [executionOrders]);

  const tabCounts = {
    all: executionOrders.length,
    inprogress: executionOrders.filter(i => i.status === "قيد التنفيذ").length,
    completed: executionOrders.filter(i => ["مكتمل", "مغلق"].includes(i.status)).length,
    delayed: executionOrders.filter(i => i.status === "قيد التنفيذ" && i.expected_end_date && new Date(i.expected_end_date) < new Date()).length,
  };

  const openProgressDialog = (item: WorkOrder) => {
    setProgressForm({
      progress: item.progress || 0,
      work_performed: item.work_performed || "",
      parts_used: item.parts_used ? (typeof item.parts_used === "string" ? item.parts_used : JSON.stringify(item.parts_used)) : "",
      actual_cost: item.actual_cost || item.estimated_cost || 0,
    });
    setProgressItem(item);
  };

  const handleProgressUpdate = () => {
    if (!progressItem) return;
    const status = progressForm.progress >= 100 ? "مكتمل" : "قيد التنفيذ";
    updateMut.mutate({
      id: progressItem.id,
      progress: progressForm.progress,
      work_performed: progressForm.work_performed,
      actual_cost: progressForm.actual_cost,
      status,
      ...(progressForm.progress >= 100 ? { actual_end_date: new Date().toISOString().split("T")[0] } : {}),
    });
    setProgressItem(null);
  };

  const openCompleteDialog = (item: WorkOrder) => {
    setCompleteForm({
      work_performed: item.work_performed || "",
      actual_cost: item.actual_cost || item.estimated_cost || 0,
      closure_result: "ناجحة",
      closure_notes: "",
    });
    setCompleteItem(item);
  };

  const handleComplete = () => {
    if (!completeItem) return;
    updateMut.mutate({
      id: completeItem.id,
      status: "مكتمل",
      progress: 100,
      work_performed: completeForm.work_performed,
      actual_cost: completeForm.actual_cost,
      closure_result: completeForm.closure_result,
      closure_notes: completeForm.closure_notes,
      actual_end_date: new Date().toISOString().split("T")[0],
    });
    setCompleteItem(null);
  };

  const startExecution = (item: WorkOrder) => {
    updateMut.mutate({ id: item.id, status: "قيد التنفيذ", progress: 10 });
  };

  const getActions = (item: WorkOrder) => {
    const actions: { label: string; onClick: () => void }[] = [];
    if (item.status === "معتمد") actions.push({ label: "▶ بدء التنفيذ", onClick: () => startExecution(item) });
    if (item.status === "قيد التنفيذ") {
      actions.push({ label: "📊 تحديث التقدم", onClick: () => openProgressDialog(item) });
      actions.push({ label: "✅ إكمال", onClick: () => openCompleteDialog(item) });
    }
    return actions;
  };

  const printFollowUp = (item: WorkOrder) => {
    const content = buildInfoGridHTML([
      { label: "رقم أمر العمل", value: item.work_order_number },
      { label: "المركبة", value: item.vehicle_name },
      { label: "اللوحة", value: item.plate_number || "-" },
      { label: "نوع الصيانة", value: item.maintenance_type },
      { label: "الورشة", value: item.workshop || "-" },
      { label: "نوع الورشة", value: item.workshop_type || "-" },
      { label: "الفني المسؤول", value: item.assigned_technician || "-" },
      { label: "تاريخ البدء", value: item.start_date || "-" },
      { label: "الانتهاء المتوقع", value: item.expected_end_date || "-" },
      { label: "الانتهاء الفعلي", value: item.actual_end_date || "-" },
      { label: "نسبة الإنجاز", value: `${item.progress || 0}%` },
      { label: "التكلفة التقديرية", value: `${(item.estimated_cost || 0).toLocaleString()} ر.س` },
      { label: "التكلفة الفعلية", value: `${(item.actual_cost || 0).toLocaleString()} ر.س` },
      { label: "الأعمال المنفذة", value: item.work_performed || "-" },
      { label: "نتيجة الصيانة", value: item.closure_result || "-" },
      { label: "الحالة", value: item.status },
    ]);
    const html = buildPrintHTML("متابعة تنفيذ الصيانة", "F-VEH-04", content);
    const w = window.open("", "_blank");
    if (w) { w.document.write(html); w.document.close(); w.print(); }
  };

  const exportCSV = () => {
    const headers = ["رقم الأمر", "المركبة", "الورشة", "نوع الصيانة", "التقدم", "التكلفة", "الحالة"];
    const rows = filtered.map(i => [i.work_order_number, i.vehicle_name, i.workshop || "", i.maintenance_type, `${i.progress || 0}%`, (i.actual_cost || i.estimated_cost || 0).toString(), i.status]);
    const csv = "\uFEFF" + [headers, ...rows].map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "maintenance_followup.csv"; a.click();
    toast.success("تم تصدير البيانات");
  };

  const isDelayed = (item: WorkOrder) =>
    item.status === "قيد التنفيذ" && item.expected_end_date && new Date(item.expected_end_date) < new Date();

  return (
    <Layout title="متابعة تنفيذ الصيانة">
      <div className="space-y-4 p-4 md:p-6" dir="rtl">
        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
          <StatCard title="إجمالي الأوامر" value={kpis.total} icon={Wrench} variant="blue" />
          <StatCard title="قيد التنفيذ" value={kpis.inProgress} icon={Settings} variant="info" />
          <StatCard title="مكتملة" value={kpis.completed} icon={CheckCircle} variant="emerald" />
          <StatCard title="متأخرة" value={kpis.delayed} icon={AlertTriangle} variant="rose" />
          <StatCard title="متوسط الإنجاز" value={`${kpis.avgProgress}%`} icon={TrendingUp} variant="amber" />
          <StatCard title="إجمالي التكاليف" value={`${kpis.totalCost.toLocaleString()} ر.س`} icon={DollarSign} variant="rose" />
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
          <TabsList className="grid grid-cols-4 gap-2 bg-transparent h-auto p-0">
            {[
              { v: "all", label: "الكل", icon: FileText, count: tabCounts.all },
              { v: "inprogress", label: "قيد التنفيذ", icon: Play, count: tabCounts.inprogress },
              { v: "completed", label: "مكتملة", icon: CheckCircle, count: tabCounts.completed },
              { v: "delayed", label: "متأخرة", icon: AlertTriangle, count: tabCounts.delayed },
            ].map(t => (
              <TabsTrigger key={t.v} value={t.v} className="data-[state=active]:bg-primary/10 data-[state=active]:text-primary data-[state=active]:shadow-sm border rounded-lg px-3 py-2.5 flex items-center gap-2 transition-all hover:scale-[1.02]">
                <t.icon className="h-4 w-4" />
                <span className="text-sm font-medium">{t.label}</span>
                <Badge variant="secondary" className="text-xs px-1.5 min-w-[20px]">{t.count}</Badge>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {/* Filters */}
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
                  <SelectItem value="معتمد">معتمد</SelectItem>
                  <SelectItem value="قيد التنفيذ">قيد التنفيذ</SelectItem>
                  <SelectItem value="مكتمل">مكتمل</SelectItem>
                  <SelectItem value="مغلق">مغلق</SelectItem>
                </SelectContent>
              </Select>
              <Select value={workshopFilter} onValueChange={setWorkshopFilter}>
                <SelectTrigger><Wrench className="h-4 w-4 ml-2" /><SelectValue placeholder="الورشة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الورش</SelectItem>
                  {workshops.map(w => <SelectItem key={w} value={w}>{w}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button variant="outline" onClick={exportCSV} className="gap-1"><Download className="h-4 w-4" /> تصدير CSV</Button>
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
                    <TableHead className="text-right">الورشة</TableHead>
                    <TableHead className="text-right">الفني</TableHead>
                    <TableHead className="text-right">تاريخ البدء</TableHead>
                    <TableHead className="text-right">الموعد المتوقع</TableHead>
                    <TableHead className="text-right">نسبة الإنجاز</TableHead>
                    <TableHead className="text-right">التكلفة</TableHead>
                    <TableHead className="text-right">الحالة</TableHead>
                    <TableHead className="text-right">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.length === 0 ? (
                    <TableRow><TableCell colSpan={10} className="text-center text-muted-foreground py-8">لا توجد أوامر عمل في مرحلة التنفيذ</TableCell></TableRow>
                  ) : filtered.map(item => (
                    <TableRow key={item.id} className={`hover:bg-muted/50 cursor-pointer ${isDelayed(item) ? "bg-destructive/5" : ""}`} onClick={() => { setSelected(item); setShowDetail(true); }}>
                      <TableCell className="font-medium">{item.work_order_number}</TableCell>
                      <TableCell>{item.vehicle_name}</TableCell>
                      <TableCell>{item.workshop || "-"}</TableCell>
                      <TableCell>{item.assigned_technician || "-"}</TableCell>
                      <TableCell className="text-xs">{item.start_date || "-"}</TableCell>
                      <TableCell className={`text-xs ${isDelayed(item) ? "text-destructive font-bold" : ""}`}>
                        {item.expected_end_date || "-"}
                        {isDelayed(item) && <AlertTriangle className="inline h-3 w-3 ms-1 text-destructive" />}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 min-w-[100px]">
                          <Progress value={item.progress || 0} className="h-2 flex-1" />
                          <span className="text-xs font-bold">{item.progress || 0}%</span>
                        </div>
                      </TableCell>
                      <TableCell>{(item.actual_cost || item.estimated_cost || 0).toLocaleString()} ر.س</TableCell>
                      <TableCell>
                        <Badge variant={
                          item.status === "مكتمل" || item.status === "مغلق" ? "default" :
                          item.status === "قيد التنفيذ" ? "secondary" : "outline"
                        }>{item.status}</Badge>
                      </TableCell>
                      <TableCell onClick={e => e.stopPropagation()}>
                        <RowActionsMenu
                          onView={() => { setSelected(item); setShowDetail(true); }}
                          onPrint={() => printFollowUp(item)}
                          extraActions={getActions(item)}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Progress Update Dialog */}
        <Dialog open={!!progressItem} onOpenChange={() => setProgressItem(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader className="bg-gradient-to-l from-blue-500/10 to-transparent p-4 -m-6 mb-0 rounded-t-lg">
              <DialogTitle className="flex items-center gap-2"><TrendingUp className="h-5 w-5 text-blue-600" /> تحديث تقدم التنفيذ - {progressItem?.work_order_number}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 p-2" dir="rtl">
              <div className="space-y-2">
                <Label>نسبة الإنجاز: {progressForm.progress}%</Label>
                <Slider value={[progressForm.progress]} onValueChange={v => setProgressForm(p => ({ ...p, progress: v[0] }))} max={100} step={5} className="w-full" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2 col-span-2">
                  <Label>الأعمال المنفذة</Label>
                  <Textarea value={progressForm.work_performed} onChange={e => setProgressForm(p => ({ ...p, work_performed: e.target.value }))} rows={3} />
                </div>
                <div className="space-y-2 col-span-2">
                  <Label>قطع الغيار المستخدمة</Label>
                  <Textarea value={progressForm.parts_used} onChange={e => setProgressForm(p => ({ ...p, parts_used: e.target.value }))} rows={2} placeholder="فلتر زيت، فلتر هواء..." />
                </div>
                <div className="space-y-2">
                  <Label>التكلفة الفعلية (ر.س)</Label>
                  <Input type="number" value={progressForm.actual_cost} onChange={e => setProgressForm(p => ({ ...p, actual_cost: Number(e.target.value) }))} />
                </div>
              </div>
            </div>
            <DialogFooter className="border-t pt-3">
              <Button variant="outline" onClick={() => setProgressItem(null)}>إلغاء</Button>
              <Button onClick={handleProgressUpdate} disabled={updateMut.isPending}>تحديث التقدم</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Complete Dialog */}
        <Dialog open={!!completeItem} onOpenChange={() => setCompleteItem(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader className="bg-gradient-to-l from-emerald-500/10 to-transparent p-4 -m-6 mb-0 rounded-t-lg">
              <DialogTitle className="flex items-center gap-2"><CheckCircle className="h-5 w-5 text-emerald-600" /> إكمال الصيانة - {completeItem?.work_order_number}</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-4 p-2" dir="rtl">
              <div className="space-y-2 col-span-2">
                <Label>الأعمال المنفذة</Label>
                <Textarea value={completeForm.work_performed} onChange={e => setCompleteForm(p => ({ ...p, work_performed: e.target.value }))} rows={3} />
              </div>
              <div className="space-y-2">
                <Label>نتيجة الصيانة</Label>
                <Select value={completeForm.closure_result} onValueChange={v => setCompleteForm(p => ({ ...p, closure_result: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ناجحة">ناجحة</SelectItem>
                    <SelectItem value="جزئية">جزئية</SelectItem>
                    <SelectItem value="تحتاج متابعة">تحتاج متابعة</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>التكلفة الفعلية (ر.س)</Label>
                <Input type="number" value={completeForm.actual_cost} onChange={e => setCompleteForm(p => ({ ...p, actual_cost: Number(e.target.value) }))} />
              </div>
              <div className="space-y-2 col-span-2">
                <Label>ملاحظات الإغلاق</Label>
                <Textarea value={completeForm.closure_notes} onChange={e => setCompleteForm(p => ({ ...p, closure_notes: e.target.value }))} rows={2} />
              </div>
            </div>
            <DialogFooter className="border-t pt-3">
              <Button variant="outline" onClick={() => setCompleteItem(null)}>إلغاء</Button>
              <Button onClick={handleComplete} disabled={updateMut.isPending} className="gap-1"><CheckCircle className="h-4 w-4" /> إكمال الصيانة</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Detail Sheet */}
        <Sheet open={showDetail} onOpenChange={setShowDetail}>
          <SheetContent side="left" className="w-[520px] sm:max-w-lg">
            <SheetHeader className="pb-4 border-b">
              <SheetTitle className="flex items-center gap-2 pt-2"><Eye className="h-5 w-5" /> تفاصيل تنفيذ الصيانة</SheetTitle>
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

                  <div className="flex items-center gap-2">
                    <Badge variant={selected.status === "مكتمل" || selected.status === "مغلق" ? "default" : "secondary"} className="text-sm px-3 py-1">{selected.status}</Badge>
                    <Badge variant="outline">{selected.maintenance_type}</Badge>
                    {isDelayed(selected) && <Badge variant="destructive" className="text-xs">متأخر</Badge>}
                  </div>

                  <div className="space-y-1">
                    <h4 className="text-sm font-semibold text-primary border-b pb-1">بيانات أمر العمل</h4>
                    {[
                      { l: "رقم الأمر", v: selected.work_order_number },
                      { l: "المركبة", v: selected.vehicle_name },
                      { l: "اللوحة", v: selected.plate_number || "-" },
                      { l: "نوع الصيانة", v: selected.maintenance_type },
                    ].map((f, i) => (
                      <div key={i} className="grid grid-cols-[130px_1fr] gap-2 text-sm py-1">
                        <span className="text-muted-foreground">{f.l}:</span>
                        <span className="font-medium">{f.v}</span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1">
                    <h4 className="text-sm font-semibold text-primary border-b pb-1">بيانات التنفيذ</h4>
                    {[
                      { l: "الورشة", v: selected.workshop || "-" },
                      { l: "نوع الورشة", v: selected.workshop_type || "-" },
                      { l: "الفني المسؤول", v: selected.assigned_technician || "-" },
                      { l: "الأعمال المنفذة", v: selected.work_performed || "-" },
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

                  {(selected.closure_result || selected.closure_notes) && (
                    <div className="space-y-1">
                      <h4 className="text-sm font-semibold text-primary border-b pb-1">نتيجة الإغلاق</h4>
                      {[
                        { l: "النتيجة", v: selected.closure_result || "-" },
                        { l: "ملاحظات", v: selected.closure_notes || "-" },
                      ].map((f, i) => (
                        <div key={i} className="grid grid-cols-[130px_1fr] gap-2 text-sm py-1">
                          <span className="text-muted-foreground">{f.l}:</span>
                          <span className="font-medium">{f.v}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex gap-2 pt-2">
                    <Button variant="outline" size="sm" onClick={() => printFollowUp(selected)} className="gap-1"><FileText className="h-3 w-3" /> طباعة</Button>
                    {selected.status === "قيد التنفيذ" && (
                      <>
                        <Button variant="outline" size="sm" onClick={() => { openProgressDialog(selected); setShowDetail(false); }} className="gap-1"><TrendingUp className="h-3 w-3" /> تحديث التقدم</Button>
                        <Button size="sm" onClick={() => { openCompleteDialog(selected); setShowDetail(false); }} className="gap-1"><CheckCircle className="h-3 w-3" /> إكمال</Button>
                      </>
                    )}
                  </div>
                </div>
              </ScrollArea>
            )}
          </SheetContent>
        </Sheet>

        <FleetAIPanel context={`متابعة تنفيذ الصيانة - إجمالي: ${kpis.total}, قيد التنفيذ: ${kpis.inProgress}, مكتملة: ${kpis.completed}, متأخرة: ${kpis.delayed}, التكاليف: ${kpis.totalCost.toLocaleString()} ر.س`} activeTab="definitions" />
      </div>
    </Layout>
  );
}
