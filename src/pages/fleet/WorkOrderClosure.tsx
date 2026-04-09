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
import { StatCard } from "@/components/StatCard";
import { RowActionsMenu } from "@/components/RowActionsMenu";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { FleetAIPanel } from "@/components/fleet/FleetAIPanel";
import { buildPrintHTML, buildInfoGridHTML } from "@/components/PrintFormView";
import { useWorkOrders, useUpdateWorkOrder, type WorkOrder } from "@/hooks/useWorkOrders";
import {
  Search, CheckCircle, AlertTriangle, Filter, DollarSign, Eye,
  FileText, Download, Lock, ClipboardCheck, ShieldCheck, XCircle, Wrench
} from "lucide-react";
import { toast } from "@/components/ui/sonner";

export default function WorkOrderClosure() {
  const { data: allOrders = [], isLoading } = useWorkOrders();
  const updateMut = useUpdateWorkOrder();

  const [search, setSearch] = useState("");
  const [resultFilter, setResultFilter] = useState("all");
  const [activeTab, setActiveTab] = useState("all");

  const [selected, setSelected] = useState<WorkOrder | null>(null);
  const [showDetail, setShowDetail] = useState(false);

  // Closure dialog
  const [closeItem, setCloseItem] = useState<WorkOrder | null>(null);
  const [closeForm, setCloseForm] = useState({
    closure_result: "ناجحة",
    actual_cost: 0,
    closure_notes: "",
    approved_by: "",
  });

  // Only show orders eligible for closure (مكتمل) or already closed (مغلق)
  const closureOrders = useMemo(() =>
    allOrders.filter(o => ["مكتمل", "مغلق"].includes(o.status)),
    [allOrders]
  );

  const filtered = useMemo(() => {
    return closureOrders.filter(i => {
      if (search && !i.work_order_number.includes(search) && !i.vehicle_name.includes(search)) return false;
      if (resultFilter !== "all" && i.closure_result !== resultFilter) return false;
      if (activeTab === "pending" && i.status !== "مكتمل") return false;
      if (activeTab === "closed" && i.status !== "مغلق") return false;
      return true;
    });
  }, [closureOrders, search, resultFilter, activeTab]);

  const kpis = useMemo(() => {
    const pending = closureOrders.filter(i => i.status === "مكتمل").length;
    const closed = closureOrders.filter(i => i.status === "مغلق").length;
    const successful = closureOrders.filter(i => i.closure_result === "ناجحة").length;
    const totalCost = closureOrders.reduce((s, i) => s + (i.actual_cost || i.estimated_cost || 0), 0);
    return { total: closureOrders.length, pending, closed, successful, totalCost };
  }, [closureOrders]);

  const tabCounts = {
    all: closureOrders.length,
    pending: closureOrders.filter(i => i.status === "مكتمل").length,
    closed: closureOrders.filter(i => i.status === "مغلق").length,
  };

  const openCloseDialog = (item: WorkOrder) => {
    setCloseForm({
      closure_result: item.closure_result || "ناجحة",
      actual_cost: item.actual_cost || item.estimated_cost || 0,
      closure_notes: item.closure_notes || "",
      approved_by: item.approved_by || "",
    });
    setCloseItem(item);
  };

  const handleClose = () => {
    if (!closeItem) return;
    updateMut.mutate({
      id: closeItem.id,
      status: "مغلق",
      closure_result: closeForm.closure_result,
      actual_cost: closeForm.actual_cost,
      closure_notes: closeForm.closure_notes,
      approved_by: closeForm.approved_by || closeItem.approved_by,
      actual_end_date: closeItem.actual_end_date || new Date().toISOString().split("T")[0],
      progress: 100,
    });
    setCloseItem(null);
  };

  // Reopen (back to مكتمل)
  const handleReopen = (item: WorkOrder) => {
    updateMut.mutate({
      id: item.id,
      status: "مكتمل",
      closure_result: null,
      closure_notes: null,
    });
  };

  const getActions = (item: WorkOrder) => {
    const actions: { label: string; onClick: () => void }[] = [];
    if (item.status === "مكتمل") {
      actions.push({ label: "🔒 إغلاق أمر العمل", onClick: () => openCloseDialog(item) });
    }
    if (item.status === "مغلق") {
      actions.push({ label: "🔓 إعادة فتح", onClick: () => handleReopen(item) });
    }
    return actions;
  };

  const printClosure = (item: WorkOrder) => {
    const content = buildInfoGridHTML([
      { label: "رقم أمر العمل", value: item.work_order_number },
      { label: "المركبة", value: item.vehicle_name },
      { label: "اللوحة", value: item.plate_number || "-" },
      { label: "نوع الصيانة", value: item.maintenance_type },
      { label: "الورشة", value: item.workshop || "-" },
      { label: "تاريخ البدء", value: item.start_date || "-" },
      { label: "تاريخ الانتهاء", value: item.actual_end_date || "-" },
      { label: "الأعمال المنفذة", value: item.work_performed || "-" },
      { label: "نتيجة الصيانة", value: item.closure_result || "-" },
      { label: "التكلفة النهائية", value: `${(item.actual_cost || 0).toLocaleString()} ر.س` },
      { label: "معتمد الإغلاق", value: item.approved_by || "-" },
      { label: "ملاحظات الإغلاق", value: item.closure_notes || "-" },
      { label: "الحالة", value: item.status },
    ]);
    const html = buildPrintHTML("نموذج إغلاق أمر عمل صيانة", "F-VEH-05", content);
    const w = window.open("", "_blank");
    if (w) { w.document.write(html); w.document.close(); w.print(); }
  };

  const exportCSV = () => {
    const headers = ["رقم الأمر", "المركبة", "نتيجة الصيانة", "التكلفة النهائية", "تاريخ الانتهاء", "الحالة"];
    const rows = filtered.map(i => [i.work_order_number, i.vehicle_name, i.closure_result || "-", (i.actual_cost || 0).toString(), i.actual_end_date || "-", i.status]);
    const csv = "\uFEFF" + [headers, ...rows].map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "work_order_closures.csv"; a.click();
    toast.success("تم تصدير البيانات");
  };

  const resultBadge = (result: string | null) => {
    if (!result) return "outline";
    if (result === "ناجحة") return "default";
    if (result === "جزئية") return "secondary";
    return "outline";
  };

  return (
    <Layout title="إغلاق أوامر العمل">
      <div className="space-y-4 p-4 md:p-6" dir="rtl">
        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <StatCard title="إجمالي الأوامر" value={kpis.total} icon={Wrench} variant="blue" />
          <StatCard title="بانتظار الإغلاق" value={kpis.pending} icon={ClipboardCheck} variant="amber" />
          <StatCard title="مغلقة" value={kpis.closed} icon={Lock} variant="emerald" />
          <StatCard title="ناجحة" value={kpis.successful} icon={ShieldCheck} variant="info" />
          <StatCard title="إجمالي التكاليف" value={`${kpis.totalCost.toLocaleString()} ر.س`} icon={DollarSign} variant="rose" />
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
          <TabsList className="grid grid-cols-3 gap-2 bg-transparent h-auto p-0">
            {[
              { v: "all", label: "الكل", icon: FileText, count: tabCounts.all },
              { v: "pending", label: "بانتظار الإغلاق", icon: ClipboardCheck, count: tabCounts.pending },
              { v: "closed", label: "مغلقة", icon: Lock, count: tabCounts.closed },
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
                <Input placeholder="بحث بالرقم أو المركبة..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
              </div>
              <Select value={resultFilter} onValueChange={setResultFilter}>
                <SelectTrigger><Filter className="h-4 w-4 ml-2" /><SelectValue placeholder="نتيجة الصيانة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع النتائج</SelectItem>
                  <SelectItem value="ناجحة">ناجحة</SelectItem>
                  <SelectItem value="جزئية">جزئية</SelectItem>
                  <SelectItem value="تحتاج متابعة">تحتاج متابعة</SelectItem>
                </SelectContent>
              </Select>
              <div />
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
                    <TableHead className="text-right">نوع الصيانة</TableHead>
                    <TableHead className="text-right">تاريخ الانتهاء</TableHead>
                    <TableHead className="text-right">نتيجة الصيانة</TableHead>
                    <TableHead className="text-right">التكلفة النهائية</TableHead>
                    <TableHead className="text-right">الحالة</TableHead>
                    <TableHead className="text-right">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.length === 0 ? (
                    <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">لا توجد أوامر عمل جاهزة للإغلاق</TableCell></TableRow>
                  ) : filtered.map(item => (
                    <TableRow key={item.id} className="hover:bg-muted/50 cursor-pointer" onClick={() => { setSelected(item); setShowDetail(true); }}>
                      <TableCell className="font-medium">{item.work_order_number}</TableCell>
                      <TableCell>{item.vehicle_name}</TableCell>
                      <TableCell><Badge variant="outline">{item.maintenance_type}</Badge></TableCell>
                      <TableCell className="text-xs">{item.actual_end_date || "-"}</TableCell>
                      <TableCell>
                        {item.closure_result ? (
                          <Badge variant={resultBadge(item.closure_result)}>{item.closure_result}</Badge>
                        ) : <span className="text-muted-foreground text-xs">-</span>}
                      </TableCell>
                      <TableCell>{(item.actual_cost || item.estimated_cost || 0).toLocaleString()} ر.س</TableCell>
                      <TableCell>
                        <Badge variant={item.status === "مغلق" ? "default" : "secondary"}>
                          {item.status === "مغلق" ? "مغلق" : "بانتظار الإغلاق"}
                        </Badge>
                      </TableCell>
                      <TableCell onClick={e => e.stopPropagation()}>
                        <RowActionsMenu
                          onView={() => { setSelected(item); setShowDetail(true); }}
                          onPrint={() => printClosure(item)}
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

        {/* Closure Dialog */}
        <Dialog open={!!closeItem} onOpenChange={() => setCloseItem(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader className="bg-gradient-to-l from-primary/10 to-transparent p-4 -m-6 mb-0 rounded-t-lg">
              <DialogTitle className="flex items-center gap-2"><Lock className="h-5 w-5" /> نموذج إغلاق أمر العمل (F-VEH-05)</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 p-2" dir="rtl">
              {/* Read-only info */}
              <div className="bg-muted/50 rounded-lg p-3 grid grid-cols-2 gap-2 text-sm">
                <div><span className="text-muted-foreground">رقم أمر العمل:</span> <span className="font-medium">{closeItem?.work_order_number}</span></div>
                <div><span className="text-muted-foreground">المركبة:</span> <span className="font-medium">{closeItem?.vehicle_name}</span></div>
                <div><span className="text-muted-foreground">تاريخ الانتهاء:</span> <span className="font-medium">{closeItem?.actual_end_date || "-"}</span></div>
                <div><span className="text-muted-foreground">الأعمال المنفذة:</span> <span className="font-medium">{closeItem?.work_performed || "-"}</span></div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>نتيجة الصيانة *</Label>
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
                  <Label>التكلفة النهائية (ر.س) *</Label>
                  <Input type="number" value={closeForm.actual_cost} onChange={e => setCloseForm(p => ({ ...p, actual_cost: Number(e.target.value) }))} />
                </div>
                <div className="space-y-2">
                  <Label>معتمد الإغلاق</Label>
                  <Input value={closeForm.approved_by} onChange={e => setCloseForm(p => ({ ...p, approved_by: e.target.value }))} placeholder="اسم المعتمد" />
                </div>
              </div>
              <div className="space-y-2">
                <Label>ملاحظات الإغلاق</Label>
                <Textarea value={closeForm.closure_notes} onChange={e => setCloseForm(p => ({ ...p, closure_notes: e.target.value }))} rows={3} />
              </div>
            </div>
            <DialogFooter className="border-t pt-3">
              <Button variant="outline" onClick={() => setCloseItem(null)}>إلغاء</Button>
              <Button onClick={handleClose} disabled={updateMut.isPending} className="gap-1"><Lock className="h-4 w-4" /> إغلاق أمر العمل</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Detail Sheet */}
        <Sheet open={showDetail} onOpenChange={setShowDetail}>
          <SheetContent side="left" className="w-[520px] sm:max-w-lg">
            <SheetHeader className="pb-4 border-b">
              <SheetTitle className="flex items-center gap-2 pt-2"><Eye className="h-5 w-5" /> تفاصيل إغلاق أمر العمل</SheetTitle>
            </SheetHeader>
            {selected && (
              <ScrollArea className="h-[calc(100vh-120px)] mt-4">
                <div className="space-y-4 pe-4" dir="rtl">
                  <div className="flex items-center gap-2">
                    <Badge variant={selected.status === "مغلق" ? "default" : "secondary"} className="text-sm px-3 py-1">
                      {selected.status === "مغلق" ? "مغلق" : "بانتظار الإغلاق"}
                    </Badge>
                    {selected.closure_result && <Badge variant={resultBadge(selected.closure_result)}>{selected.closure_result}</Badge>}
                  </div>

                  <div className="space-y-1">
                    <h4 className="text-sm font-semibold text-primary border-b pb-1">بيانات أمر العمل</h4>
                    {[
                      { l: "رقم الأمر", v: selected.work_order_number },
                      { l: "المركبة", v: selected.vehicle_name },
                      { l: "اللوحة", v: selected.plate_number || "-" },
                      { l: "نوع الصيانة", v: selected.maintenance_type },
                      { l: "الورشة", v: selected.workshop || "-" },
                      { l: "الفني", v: selected.assigned_technician || "-" },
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
                      { l: "تاريخ البدء", v: selected.start_date || "-" },
                      { l: "تاريخ الانتهاء", v: selected.actual_end_date || "-" },
                      { l: "الأعمال المنفذة", v: selected.work_performed || "-" },
                    ].map((f, i) => (
                      <div key={i} className="grid grid-cols-[130px_1fr] gap-2 text-sm py-1">
                        <span className="text-muted-foreground">{f.l}:</span>
                        <span className="font-medium">{f.v}</span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1">
                    <h4 className="text-sm font-semibold text-primary border-b pb-1">بيانات الإغلاق</h4>
                    {[
                      { l: "نتيجة الصيانة", v: selected.closure_result || "-" },
                      { l: "التكلفة النهائية", v: `${(selected.actual_cost || 0).toLocaleString()} ر.س` },
                      { l: "التكلفة التقديرية", v: `${(selected.estimated_cost || 0).toLocaleString()} ر.س` },
                      { l: "الفرق", v: `${((selected.actual_cost || 0) - (selected.estimated_cost || 0)).toLocaleString()} ر.س` },
                      { l: "معتمد الإغلاق", v: selected.approved_by || "-" },
                      { l: "ملاحظات الإغلاق", v: selected.closure_notes || "-" },
                    ].map((f, i) => (
                      <div key={i} className="grid grid-cols-[130px_1fr] gap-2 text-sm py-1">
                        <span className="text-muted-foreground">{f.l}:</span>
                        <span className="font-medium">{f.v}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-2 pt-2">
                    <Button variant="outline" size="sm" onClick={() => printClosure(selected)} className="gap-1"><FileText className="h-3 w-3" /> طباعة</Button>
                    {selected.status === "مكتمل" && (
                      <Button size="sm" onClick={() => { openCloseDialog(selected); setShowDetail(false); }} className="gap-1"><Lock className="h-3 w-3" /> إغلاق</Button>
                    )}
                  </div>
                </div>
              </ScrollArea>
            )}
          </SheetContent>
        </Sheet>

        <FleetAIPanel context={`إغلاق أوامر العمل - إجمالي: ${kpis.total}, بانتظار الإغلاق: ${kpis.pending}, مغلقة: ${kpis.closed}, ناجحة: ${kpis.successful}, التكاليف: ${kpis.totalCost.toLocaleString()} ر.س`} activeTab="definitions" />
      </div>
    </Layout>
  );
}
