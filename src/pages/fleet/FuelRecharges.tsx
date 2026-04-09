import { FormTabs, FormTabItem } from "@/components/ui/form-tabs"
import { useState, useMemo, useEffect, useCallback } from "react";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { StatCard } from "@/components/StatCard";
import { RowActionsMenu } from "@/components/RowActionsMenu";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { FleetAIPanel } from "@/components/fleet/FleetAIPanel";
import { buildPrintHTML, buildInfoGridHTML } from "@/components/PrintFormView";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";
import {
  RefreshCw, Plus, Search, DollarSign, CheckCircle2, Clock,
  CreditCard, XCircle, PlayCircle, Hash, FileText, User,
  Building2, Calendar, Printer, Pencil, AlertTriangle,
  ArrowLeftRight, Shield, Ban, ChevronDown, ChevronUp
} from "lucide-react";

interface Recharge {
  id: string; recharge_number: string; fuel_company: string; recharge_date: string;
  amount: number; cards_count: number; card_ids: string[]; status: string;
  requested_by: string; approved_by: string; approved_at: string;
  executed_by: string; executed_at: string; invoice_number: string;
  notes: string; created_at: string;
}

interface FuelCardOption {
  id: string; card_number: string; vehicle: string; driver: string; current_balance: number; monthly_limit: number;
}

const statusConfig: Record<string, { color: string; icon: typeof Clock; label: string }> = {
  "جديد": { color: "bg-sky-100 text-sky-700 border-sky-200", icon: Clock, label: "جديد" },
  "قيد المراجعة": { color: "bg-amber-100 text-amber-700 border-amber-200", icon: Search, label: "قيد المراجعة" },
  "معتمد": { color: "bg-emerald-100 text-emerald-700 border-emerald-200", icon: CheckCircle2, label: "معتمد" },
  "منفذ": { color: "bg-primary/15 text-primary border-primary/20", icon: PlayCircle, label: "منفذ" },
  "مرفوض": { color: "bg-red-100 text-red-700 border-red-200", icon: XCircle, label: "مرفوض" },
};

const workflowSteps = [
  { key: "جديد", label: "طلب شحن الوقود", icon: Plus },
  { key: "قيد المراجعة", label: "مراجعة الطلب", icon: Search },
  { key: "معتمد", label: "اعتماد الإدارة المالية", icon: Shield },
  { key: "منفذ", label: "تنفيذ الشحن وتحديث الرصيد", icon: PlayCircle },
];

const emptyForm = {
  fuel_company: "أرامكو", recharge_date: new Date().toISOString().split("T")[0],
  amount: 0, cards_count: 1, requested_by: "", invoice_number: "", notes: "",
  selected_cards: [] as string[],
};

export default function FuelRecharges() {
  const [recharges, setRecharges] = useState<Recharge[]>([]);
  const [fuelCards, setFuelCards] = useState<FuelCardOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterCompany, setFilterCompany] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Recharge | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [formTab, setFormTab] = useState("basic");

  const fetchData = useCallback(async () => {
    setLoading(true);
    const [rRes, cRes] = await Promise.all([
      supabase.from("fuel_recharges").select("*").order("created_at", { ascending: false }),
      supabase.from("fuel_cards").select("id, card_number, vehicle, driver, current_balance, monthly_limit").eq("status", "نشطة"),
    ]);
    setRecharges((rRes.data as any[])?.map(r => ({ ...r, card_ids: r.card_ids || [] })) || []);
    setFuelCards((cRes.data as FuelCardOption[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => {
    const ch = supabase.channel("fuel_recharges_rt").on("postgres_changes", { event: "*", schema: "public", table: "fuel_recharges" }, () => fetchData()).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [fetchData]);

  const filtered = useMemo(() => recharges.filter(r => {
    if (search) {
      const s = search.toLowerCase();
      if (!r.recharge_number.toLowerCase().includes(s) && !r.fuel_company.toLowerCase().includes(s) && !(r.requested_by || "").toLowerCase().includes(s) && !(r.invoice_number || "").toLowerCase().includes(s)) return false;
    }
    if (filterStatus !== "all" && r.status !== filterStatus) return false;
    if (filterCompany !== "all" && r.fuel_company !== filterCompany) return false;
    return true;
  }), [recharges, search, filterStatus, filterCompany]);

  const kpis = useMemo(() => {
    const thisMonth = new Date().toISOString().slice(0, 7);
    const monthRecharges = recharges.filter(r => r.recharge_date?.startsWith(thisMonth));
    return {
      total: recharges.length,
      pending: recharges.filter(r => r.status === "جديد" || r.status === "قيد المراجعة").length,
      approved: recharges.filter(r => r.status === "معتمد").length,
      executed: recharges.filter(r => r.status === "منفذ").length,
      rejected: recharges.filter(r => r.status === "مرفوض").length,
      totalAmount: recharges.filter(r => r.status === "منفذ").reduce((s, r) => s + (r.amount || 0), 0),
      monthAmount: monthRecharges.filter(r => r.status === "منفذ").reduce((s, r) => s + (r.amount || 0), 0),
      pendingAmount: recharges.filter(r => r.status === "معتمد" || r.status === "قيد المراجعة" || r.status === "جديد").reduce((s, r) => s + (r.amount || 0), 0),
    };
  }, [recharges]);

  const handleSave = async () => {
    if (!form.fuel_company || form.amount <= 0) {
      toast.error("يرجى تحديد شركة الوقود وقيمة الشحن");
      return;
    }
    if (!form.requested_by) {
      toast.error("يرجى إدخال اسم مقدم الطلب");
      return;
    }
    const payload: any = {
      fuel_company: form.fuel_company,
      recharge_date: form.recharge_date,
      amount: form.amount,
      cards_count: form.cards_count,
      requested_by: form.requested_by,
      invoice_number: form.invoice_number,
      notes: form.notes,
      updated_at: new Date().toISOString(),
    };

    if (editingId) {
      const { error } = await supabase.from("fuel_recharges").update(payload).eq("id", editingId);
      if (error) { toast.error("خطأ في التحديث"); return; }
      toast.success("تم تحديث طلب الشحن بنجاح");
    } else {
      payload.recharge_number = `FR-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`;
      payload.status = "جديد";
      const { error } = await supabase.from("fuel_recharges").insert(payload);
      if (error) { toast.error("خطأ في إنشاء الطلب"); return; }
      toast.success("تم إنشاء طلب الشحن بنجاح — في انتظار المراجعة");
    }
    resetForm();
    fetchData();
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    const updates: any = { status: newStatus, updated_at: new Date().toISOString() };
    if (newStatus === "معتمد") { updates.approved_by = "المدير المالي"; updates.approved_at = new Date().toISOString(); }
    if (newStatus === "منفذ") { updates.executed_by = "أمين الصندوق"; updates.executed_at = new Date().toISOString(); }

    const { error } = await supabase.from("fuel_recharges").update(updates).eq("id", id);
    if (error) { toast.error("خطأ في تحديث الحالة"); return; }

    // If executed, update card balances
    if (newStatus === "منفذ") {
      const recharge = recharges.find(r => r.id === id);
      if (recharge && recharge.cards_count > 0) {
        const perCard = Math.round(recharge.amount / recharge.cards_count);
        // Update active cards for this company
        const companyCards = fuelCards.filter(c => true); // All active cards
        for (const card of companyCards.slice(0, recharge.cards_count)) {
          await supabase.from("fuel_cards").update({
            current_balance: card.current_balance + perCard,
            updated_at: new Date().toISOString(),
          }).eq("id", card.id);
        }
      }
    }

    const statusLabels: Record<string, string> = {
      "قيد المراجعة": "تم إحالة الطلب للمراجعة",
      "معتمد": "تم اعتماد الطلب من الإدارة المالية",
      "منفذ": "تم تنفيذ الشحن وتحديث أرصدة الشرائح",
      "مرفوض": "تم رفض الطلب",
    };
    toast.success(statusLabels[newStatus] || `تم تحديث الحالة إلى: ${newStatus}`);

    if (showDetail) {
      const updated = recharges.find(r => r.id === id);
      if (updated) setSelected({ ...updated, status: newStatus, ...updates });
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    const { error } = await supabase.from("fuel_recharges").delete().eq("id", deleteId);
    if (error) { toast.error("خطأ في الحذف"); return; }
    toast.success("تم حذف طلب الشحن");
    setShowDelete(false);
    setDeleteId(null);
  };

  const resetForm = () => { setForm({ ...emptyForm }); setEditingId(null); setShowForm(false); setFormTab("basic"); };

  const openEdit = (r: Recharge) => {
    setEditingId(r.id);
    setForm({
      fuel_company: r.fuel_company, recharge_date: r.recharge_date,
      amount: r.amount, cards_count: r.cards_count,
      requested_by: r.requested_by || "", invoice_number: r.invoice_number || "",
      notes: r.notes || "", selected_cards: r.card_ids || [],
    });
    setShowForm(true);
  };

  const handlePrint = (r: Recharge) => {
    const html = buildPrintHTML("طلب شحن شريحة وقود", "F-FUEL-02", buildInfoGridHTML([
      { label: "رقم الطلب", value: r.recharge_number },
      { label: "شركة الوقود", value: r.fuel_company },
      { label: "تاريخ الشحن", value: r.recharge_date },
      { label: "قيمة الشحن", value: `${r.amount.toLocaleString()} ريال` },
      { label: "عدد الشرائح", value: `${r.cards_count}` },
      { label: "مقدم الطلب", value: r.requested_by || "-" },
      { label: "المعتمد", value: r.approved_by || "-" },
      { label: "تاريخ الاعتماد", value: r.approved_at || "-" },
      { label: "المنفذ", value: r.executed_by || "-" },
      { label: "رقم الفاتورة", value: r.invoice_number || "-" },
      { label: "الحالة", value: r.status },
      { label: "ملاحظات", value: r.notes || "-" },
    ]));
    const w = window.open("", "_blank");
    if (w) { w.document.write(html); w.document.close(); w.print(); }
  };

  const clearFilters = () => { setSearch(""); setFilterStatus("all"); setFilterCompany("all"); };
  const hasActiveFilters = search || filterStatus !== "all" || filterCompany !== "all";

  const getNextAction = (status: string) => {
    switch (status) {
      case "جديد": return { label: "إحالة للمراجعة", next: "قيد المراجعة", icon: Search, color: "bg-amber-500 hover:bg-amber-600 text-white" };
      case "قيد المراجعة": return { label: "اعتماد", next: "معتمد", icon: CheckCircle2, color: "bg-emerald-600 hover:bg-emerald-700 text-white" };
      case "معتمد": return { label: "تنفيذ الشحن", next: "منفذ", icon: PlayCircle, color: "bg-primary hover:bg-primary/90 text-primary-foreground" };
      default: return null;
    }
  };

  // Workflow step index
  const getStepIndex = (status: string) => workflowSteps.findIndex(s => s.key === status);

  return (
    <Layout title="شحن شرائح الوقود" subtitle="طلبات شحن الشرائح ومتابعة الاعتمادات">
      <div className="space-y-5" dir="rtl">
        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
          <StatCard title="إجمالي الطلبات" value={kpis.total} icon={RefreshCw} variant="blue" />
          <StatCard title="بانتظار المراجعة" value={kpis.pending} icon={Clock} variant="yellow" />
          <StatCard title="معتمدة" value={kpis.approved} icon={CheckCircle2} variant="emerald" />
          <StatCard title="منفذة" value={kpis.executed} icon={PlayCircle} variant="teal" />
          <StatCard title="مرفوضة" value={kpis.rejected} icon={XCircle} variant="rose" />
          <StatCard title="إجمالي المنفذ" value={`${kpis.totalAmount.toLocaleString()}`} icon={DollarSign} variant="sky" subtitle="ريال" />
          <StatCard title="شحن الشهر" value={`${kpis.monthAmount.toLocaleString()}`} icon={Calendar} variant="violet" subtitle="ريال" />
          <StatCard title="مبالغ معلقة" value={`${kpis.pendingAmount.toLocaleString()}`} icon={AlertTriangle} variant="peach" subtitle="ريال" />
        </div>

        {/* Workflow Visual */}
        <Card className="border-primary/10">
          <CardContent className="p-4" dir="rtl">
            <div className="grid grid-cols-4 items-center gap-1" style={{ direction: "rtl" }}>
              {[...workflowSteps].reverse().map((step, i) => {
                const pendingCount = recharges.filter(r => r.status === step.key).length;
                return (
                  <div key={step.key} className="grid grid-flow-col auto-cols-max items-center gap-1 justify-center">
                    {i > 0 && <ChevronDown className="h-4 w-4 text-muted-foreground rotate-[-90deg]" />}
                    <div className={`grid grid-flow-col auto-cols-max items-center gap-2 px-3 py-2 rounded-lg border text-xs font-bold transition-all ${pendingCount > 0 ? "bg-primary/10 border-primary/30 text-primary" : "bg-muted/30 border-border text-muted-foreground"}`}>
                      <step.icon className="h-3.5 w-3.5 shrink-0" />
                      <span className="hidden md:inline">{step.label}</span>
                      {pendingCount > 0 && (
                        <Badge variant="default" className="text-[9px] px-1.5 py-0 h-4 min-w-[18px]">{pendingCount}</Badge>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 items-end">
              <div className="col-span-2 relative">
                <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث برقم الطلب، الشركة، مقدم الطلب، الفاتورة..." value={search} onChange={e => setSearch(e.target.value)} className="ps-9" />
              </div>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger><SelectValue placeholder="الحالة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الحالات</SelectItem>
                  <SelectItem value="جديد">جديد</SelectItem>
                  <SelectItem value="قيد المراجعة">قيد المراجعة</SelectItem>
                  <SelectItem value="معتمد">معتمد</SelectItem>
                  <SelectItem value="منفذ">منفذ</SelectItem>
                  <SelectItem value="مرفوض">مرفوض</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterCompany} onValueChange={setFilterCompany}>
                <SelectTrigger><SelectValue placeholder="شركة الوقود" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الشركات</SelectItem>
                  <SelectItem value="أرامكو">أرامكو</SelectItem>
                  <SelectItem value="ساسكو">ساسكو</SelectItem>
                  <SelectItem value="الدريس">الدريس</SelectItem>
                  <SelectItem value="نفط">نفط</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex gap-2">
                {hasActiveFilters && (
                  <Button variant="ghost" size="sm" onClick={clearFilters} className="text-xs text-muted-foreground">
                    <XCircle className="h-3.5 w-3.5 me-1" /> مسح
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            عرض <span className="font-bold text-foreground">{filtered.length}</span> من <span className="font-bold text-foreground">{recharges.length}</span> طلب
          </div>
          <Button onClick={() => { resetForm(); setShowForm(true); }} className="gap-2 bg-primary">
            <Plus className="h-4 w-4" />طلب شحن جديد
          </Button>
        </div>

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead className="text-right font-bold">رقم الطلب</TableHead>
                  <TableHead className="text-right font-bold">شركة الوقود</TableHead>
                  <TableHead className="text-right font-bold">تاريخ الشحن</TableHead>
                  <TableHead className="text-right font-bold">قيمة الشحن</TableHead>
                  <TableHead className="text-right font-bold">عدد الشرائح</TableHead>
                  <TableHead className="text-right font-bold">مقدم الطلب</TableHead>
                  <TableHead className="text-right font-bold">الحالة</TableHead>
                  <TableHead className="text-right font-bold">الإجراء التالي</TableHead>
                  <TableHead className="text-center w-[50px]">⋮</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={9} className="text-center py-12 text-muted-foreground">
                    <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-primary" />جاري التحميل...
                  </TableCell></TableRow>
                ) : filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={9} className="text-center py-12 text-muted-foreground">
                    <RefreshCw className="h-8 w-8 mx-auto mb-2 opacity-30" />
                    {hasActiveFilters ? "لا توجد نتائج تطابق معايير البحث" : "لا توجد طلبات شحن"}
                  </TableCell></TableRow>
                ) : filtered.map(r => {
                  const cfg = statusConfig[r.status] || statusConfig["جديد"];
                  const StatusIcon = cfg.icon;
                  const nextAction = getNextAction(r.status);
                  return (
                    <TableRow key={r.id} className="hover:bg-muted/30 cursor-pointer transition-colors" onClick={() => { setSelected(r); setShowDetail(true); }}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                            <RefreshCw className="h-4 w-4 text-primary" />
                          </div>
                          <span className="font-mono text-xs font-bold text-primary">{r.recharge_number}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[10px]">{r.fuel_company}</Badge>
                      </TableCell>
                      <TableCell className="text-xs font-mono">{r.recharge_date}</TableCell>
                      <TableCell className="text-xs font-bold font-mono text-primary">{r.amount.toLocaleString()} ريال</TableCell>
                      <TableCell className="text-xs text-center">{r.cards_count}</TableCell>
                      <TableCell className="text-xs">{r.requested_by || "-"}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`text-[10px] gap-1 ${cfg.color}`}>
                          <StatusIcon className="h-3 w-3" />{r.status}
                        </Badge>
                      </TableCell>
                      <TableCell onClick={e => e.stopPropagation()}>
                        {nextAction ? (
                          <Button
                            size="sm"
                            className={`text-[10px] h-7 gap-1 ${nextAction.color}`}
                            onClick={() => handleStatusChange(r.id, nextAction.next)}
                          >
                            <nextAction.icon className="h-3 w-3" />{nextAction.label}
                          </Button>
                        ) : (
                          <span className="text-[10px] text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell onClick={e => e.stopPropagation()}>
                        <RowActionsMenu
                          onView={() => { setSelected(r); setShowDetail(true); }}
                          onEdit={r.status === "جديد" ? () => openEdit(r) : undefined}
                          onDelete={r.status === "جديد" ? () => { setDeleteId(r.id); setShowDelete(true); } : undefined}
                          extraActions={[
                            ...(r.status === "قيد المراجعة" ? [{ label: "رفض الطلب", icon: <XCircle className="h-4 w-4 text-destructive" />, onClick: () => handleStatusChange(r.id, "مرفوض") }] : []),
                            { label: "طباعة", icon: <Printer className="h-4 w-4" />, onClick: () => handlePrint(r) },
                          ]}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* ========== Form Dialog ========== */}
        <Dialog open={showForm} onOpenChange={v => { if (!v) resetForm(); }}>
          <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0" dir="rtl">
            <DialogHeader className="dialog-header-brand px-6 pt-5 pb-4 shrink-0">
              <DialogTitle className="flex items-center gap-2">
                <div className="section-number"><RefreshCw className="h-4 w-4" /></div>
                {editingId ? "تعديل طلب الشحن" : "طلب شحن شرائح وقود"}
              </DialogTitle>
              <DialogDescription>F-FUEL-02 — نموذج طلب شحن شريحة وقود</DialogDescription>
            </DialogHeader>

            <Tabs value={formTab} onValueChange={setFormTab} dir="rtl" className="flex-1 overflow-hidden flex flex-col px-6">
              <FormTabs
                tabs={[
                  { id: "basic", label: "بيانات الطلب", icon: Hash },
                  { id: "details", label: "التفاصيل والملاحظات", icon: FileText },
                ] as FormTabItem[]}
                activeTab={formTab}
                onTabChange={setFormTab}
                className="mb-3 shrink-0"
              />

              <ScrollArea className="flex-1 min-h-0" dir="ltr">
                <div dir="rtl" className="pe-3">
                  <TabsContent value="basic" className="mt-0 space-y-4">
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <Label className="text-xs font-bold">شركة الوقود <span className="text-destructive">*</span></Label>
                        <Select value={form.fuel_company} onValueChange={v => setForm(p => ({ ...p, fuel_company: v }))}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="أرامكو">أرامكو</SelectItem>
                            <SelectItem value="ساسكو">ساسكو</SelectItem>
                            <SelectItem value="الدريس">الدريس</SelectItem>
                            <SelectItem value="نفط">نفط</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-xs font-bold">تاريخ الشحن</Label>
                        <Input type="date" value={form.recharge_date} onChange={e => setForm(p => ({ ...p, recharge_date: e.target.value }))} />
                      </div>
                      <div>
                        <Label className="text-xs font-bold">مقدم الطلب <span className="text-destructive">*</span></Label>
                        <Input value={form.requested_by} onChange={e => setForm(p => ({ ...p, requested_by: e.target.value }))} placeholder="اسم مقدم الطلب" />
                      </div>
                      <div>
                        <Label className="text-xs font-bold">قيمة الشحن (ريال) <span className="text-destructive">*</span></Label>
                        <Input type="number" value={form.amount || ""} onChange={e => setForm(p => ({ ...p, amount: +e.target.value }))} placeholder="10000" />
                      </div>
                      <div>
                        <Label className="text-xs font-bold">عدد الشرائح</Label>
                        <Input type="number" value={form.cards_count || ""} onChange={e => setForm(p => ({ ...p, cards_count: +e.target.value }))} placeholder="1" />
                      </div>
                      <div>
                        <Label className="text-xs font-bold">قيمة الشحن للشريحة</Label>
                        <div className="flex items-center h-9 px-3 rounded-md border border-border bg-muted/30 text-sm">
                          <span className="font-mono font-bold text-primary">
                            {form.cards_count > 0 && form.amount > 0
                              ? `${Math.round(form.amount / form.cards_count).toLocaleString()} ريال`
                              : "—"}
                          </span>
                          <CreditCard className="h-3.5 w-3.5 text-muted-foreground ms-auto" />
                        </div>
                      </div>
                    </div>

                    {/* Available Cards Preview */}
                    {fuelCards.length > 0 && (
                      <div className="space-y-2">
                        <Label className="text-xs font-bold text-muted-foreground">الشرائح النشطة المتاحة ({fuelCards.length})</Label>
                        <div className="grid grid-cols-2 gap-2">
                          {fuelCards.slice(0, 4).map(c => {
                            const pct = c.monthly_limit > 0 ? Math.round((c.current_balance / c.monthly_limit) * 100) : 0;
                            return (
                              <div key={c.id} className="flex items-center gap-2 p-2 rounded-lg border border-border bg-muted/10 text-xs">
                                <CreditCard className="h-3.5 w-3.5 text-primary shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <div className="font-medium truncate">{c.vehicle}</div>
                                  <div className="text-muted-foreground">{c.card_number} — {c.current_balance.toLocaleString()} ريال ({pct}%)</div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="details" className="mt-0 space-y-4">
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <Label className="text-xs font-bold">رقم الفاتورة</Label>
                        <Input value={form.invoice_number} onChange={e => setForm(p => ({ ...p, invoice_number: e.target.value }))} placeholder="رقم الفاتورة من الشركة" />
                      </div>
                      <div className="col-span-2" />
                      <div className="col-span-3">
                        <Label className="text-xs font-bold">ملاحظات</Label>
                        <Textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} rows={3} placeholder="تفاصيل إضافية أو مبررات الطلب..." />
                      </div>
                    </div>
                  </TabsContent>
                </div>
              </ScrollArea>
            </Tabs>

            <DialogFooter className="gap-2 px-6 py-4 border-t shrink-0">
              <Button variant="outline" onClick={resetForm}>إلغاء</Button>
              <Button onClick={handleSave} className="bg-primary gap-1.5">
                {editingId ? <><Pencil className="h-3.5 w-3.5" />تحديث</> : <><Plus className="h-3.5 w-3.5" />إنشاء الطلب</>}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ========== Detail Sheet ========== */}
        <Sheet open={showDetail} onOpenChange={setShowDetail}>
          <SheetContent side="left" className="w-full sm:max-w-xl overflow-y-auto p-0" dir="rtl">
            <SheetHeader className="bg-gradient-to-l from-primary/10 to-secondary/5 px-6 py-5 border-b">
              <SheetTitle className="flex items-center gap-2">
                <RefreshCw className="h-5 w-5 text-primary" />تفاصيل طلب الشحن
              </SheetTitle>
            </SheetHeader>
            {selected && (() => {
              const cfg = statusConfig[selected.status] || statusConfig["جديد"];
              const StatusIcon = cfg.icon;
              const nextAction = getNextAction(selected.status);
              const stepIdx = getStepIndex(selected.status);
              return (
                <div className="space-y-5 p-6">
                  {/* Header */}
                  <div className="text-center p-5 bg-gradient-to-br from-primary/5 to-secondary/5 rounded-xl border border-primary/10">
                    <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
                      <RefreshCw className="h-7 w-7 text-primary" />
                    </div>
                    <p className="text-2xl font-bold font-mono text-primary">{selected.recharge_number}</p>
                    <Badge variant="outline" className={`mt-2 gap-1 ${cfg.color}`}>
                      <StatusIcon className="h-3 w-3" />{selected.status}
                    </Badge>
                  </div>

                  {/* Workflow Steps */}
                  <Card className="border-primary/10">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-xs flex items-center gap-1.5"><ArrowLeftRight className="h-3.5 w-3.5 text-primary" />مسار العمل</CardTitle>
                    </CardHeader>
                    <CardContent className="pb-4">
                      <div className="space-y-2">
                        {workflowSteps.map((step, i) => {
                          const isDone = i <= stepIdx && selected.status !== "مرفوض";
                          const isCurrent = step.key === selected.status;
                          return (
                            <div key={step.key} className="flex items-center gap-3">
                              <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${isDone ? "bg-primary text-primary-foreground" : isCurrent ? "bg-primary/20 text-primary border-2 border-primary" : "bg-muted text-muted-foreground"}`}>
                                {isDone && !isCurrent ? <CheckCircle2 className="h-3.5 w-3.5" /> : <step.icon className="h-3.5 w-3.5" />}
                              </div>
                              <div className="flex-1">
                                <p className={`text-xs font-bold ${isDone || isCurrent ? "text-foreground" : "text-muted-foreground"}`}>{step.label}</p>
                              </div>
                              {isDone && !isCurrent && <CheckCircle2 className="h-4 w-4 text-primary" />}
                            </div>
                          );
                        })}
                        {selected.status === "مرفوض" && (
                          <div className="flex items-center gap-3">
                            <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 bg-destructive text-destructive-foreground">
                              <XCircle className="h-3.5 w-3.5" />
                            </div>
                            <p className="text-xs font-bold text-destructive">تم رفض الطلب</p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  <Separator />

                  {/* Details */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-bold flex items-center gap-1.5"><FileText className="h-4 w-4 text-primary" />بيانات الطلب</h4>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { icon: Building2, label: "شركة الوقود", value: selected.fuel_company },
                        { icon: Calendar, label: "تاريخ الشحن", value: selected.recharge_date },
                        { icon: DollarSign, label: "قيمة الشحن", value: `${selected.amount.toLocaleString()} ريال` },
                        { icon: CreditCard, label: "عدد الشرائح", value: `${selected.cards_count}` },
                        { icon: User, label: "مقدم الطلب", value: selected.requested_by || "-" },
                        { icon: Hash, label: "رقم الفاتورة", value: selected.invoice_number || "-" },
                      ].map((item, i) => (
                        <div key={i} className="flex items-start gap-2 p-2.5 rounded-lg bg-muted/20">
                          <item.icon className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                          <div>
                            <p className="text-[10px] text-muted-foreground">{item.label}</p>
                            <p className="text-xs font-medium">{item.value}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Approval Info */}
                  {(selected.approved_by || selected.executed_by) && (
                    <>
                      <Separator />
                      <div className="space-y-3">
                        <h4 className="text-sm font-bold flex items-center gap-1.5"><Shield className="h-4 w-4 text-primary" />بيانات الاعتماد والتنفيذ</h4>
                        <div className="grid grid-cols-2 gap-3">
                          {selected.approved_by && (
                            <div className="flex items-start gap-2 p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/10">
                              <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                              <div>
                                <p className="text-[10px] text-muted-foreground">المعتمد</p>
                                <p className="text-xs font-medium">{selected.approved_by}</p>
                                <p className="text-[10px] text-muted-foreground">{selected.approved_at || ""}</p>
                              </div>
                            </div>
                          )}
                          {selected.executed_by && (
                            <div className="flex items-start gap-2 p-2.5 rounded-lg bg-primary/5">
                              <PlayCircle className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                              <div>
                                <p className="text-[10px] text-muted-foreground">المنفذ</p>
                                <p className="text-xs font-medium">{selected.executed_by}</p>
                                <p className="text-[10px] text-muted-foreground">{selected.executed_at || ""}</p>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </>
                  )}

                  {selected.notes && (
                    <>
                      <Separator />
                      <div className="space-y-2">
                        <h4 className="text-sm font-bold flex items-center gap-1.5"><FileText className="h-4 w-4 text-primary" />ملاحظات</h4>
                        <p className="text-sm bg-muted/20 rounded-lg p-3">{selected.notes}</p>
                      </div>
                    </>
                  )}

                  {/* Actions */}
                  <Separator />
                  <div className="flex gap-2 flex-wrap">
                    {nextAction && (
                      <Button
                        className={`gap-1.5 flex-1 ${nextAction.color}`}
                        onClick={() => { handleStatusChange(selected.id, nextAction.next); }}
                      >
                        <nextAction.icon className="h-3.5 w-3.5" />{nextAction.label}
                      </Button>
                    )}
                    {selected.status === "قيد المراجعة" && (
                      <Button variant="destructive" size="sm" className="gap-1.5" onClick={() => { handleStatusChange(selected.id, "مرفوض"); }}>
                        <XCircle className="h-3.5 w-3.5" />رفض
                      </Button>
                    )}
                    {selected.status === "جديد" && (
                      <Button variant="outline" size="sm" className="gap-1.5" onClick={() => { setShowDetail(false); openEdit(selected); }}>
                        <Pencil className="h-3.5 w-3.5" />تعديل
                      </Button>
                    )}
                    <Button variant="outline" size="sm" className="gap-1.5" onClick={() => handlePrint(selected)}>
                      <Printer className="h-3.5 w-3.5" />طباعة
                    </Button>
                  </div>
                </div>
              );
            })()}
          </SheetContent>
        </Sheet>

        <ConfirmDialog
          open={showDelete}
          onOpenChange={setShowDelete}
          title="حذف طلب الشحن"
          description="هل أنت متأكد من حذف هذا الطلب؟ لا يمكن التراجع عن هذا الإجراء."
          confirmText="حذف"
          onConfirm={handleDelete}
          variant="danger"
        />

        <FleetAIPanel
          context={`شحن شرائح الوقود: ${kpis.total} طلب، ${kpis.pending} بانتظار المراجعة، ${kpis.approved} معتمد، ${kpis.executed} منفذ، إجمالي المنفذ ${kpis.totalAmount.toLocaleString()} ريال، مبالغ معلقة ${kpis.pendingAmount.toLocaleString()} ريال`}
          activeTab="definitions"
        />
      </div>
    </Layout>
  );
}
