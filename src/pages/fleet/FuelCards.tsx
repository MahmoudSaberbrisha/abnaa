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
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { FormTabs, type FormTabItem } from "@/components/ui/form-tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { StatCard } from "@/components/StatCard";
import { RowActionsMenu } from "@/components/RowActionsMenu";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { FleetAIPanel } from "@/components/fleet/FleetAIPanel";
import { buildPrintHTML, buildInfoGridHTML } from "@/components/PrintFormView";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";
import {
  CreditCard, Plus, Search, CheckCircle2, AlertTriangle, Eye,
  Pencil, XCircle, Fuel, DollarSign, Car, Gauge, Ban, Printer,
  Calendar, Hash, Building2, User, Phone, MapPin, FileText,
  TrendingUp, Shield, RefreshCw, Download
} from "lucide-react";

interface FuelCardRecord {
  id: string; card_number: string; fuel_company: string; vehicle: string; plate_number: string;
  driver: string; monthly_limit: number; current_balance: number; status: string;
  activation_date: string; expiry_date: string; notes: string; created_at: string;
}

const statusColors: Record<string, string> = {
  "نشطة": "bg-emerald-100 text-emerald-700 border-emerald-200",
  "موقوفة": "bg-red-100 text-red-700 border-red-200",
  "منتهية": "bg-muted text-muted-foreground border-border",
};

const statusIcons: Record<string, typeof CheckCircle2> = {
  "نشطة": CheckCircle2,
  "موقوفة": Ban,
  "منتهية": XCircle,
};

const companyColors: Record<string, string> = {
  "أرامكو": "bg-emerald-50 text-emerald-700 border-emerald-200",
  "ساسكو": "bg-blue-50 text-blue-700 border-blue-200",
  "الدريس": "bg-amber-50 text-amber-700 border-amber-200",
  "نفط": "bg-purple-50 text-purple-700 border-purple-200",
};

const emptyForm = {
  card_number: "", fuel_company: "أرامكو", vehicle: "", plate_number: "",
  driver: "", monthly_limit: 0, current_balance: 0, status: "نشطة",
  activation_date: new Date().toISOString().split("T")[0], expiry_date: "", notes: "",
};

export default function FuelCards() {
  const [cards, setCards] = useState<FuelCardRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterCompany, setFilterCompany] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showPrint, setShowPrint] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedCard, setSelectedCard] = useState<FuelCardRecord | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [formTab, setFormTab] = useState("basic");

  const fetchCards = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from("fuel_cards").select("*").order("created_at", { ascending: false });
    if (error) toast.error("خطأ في جلب البيانات");
    else setCards((data as any[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchCards(); }, [fetchCards]);

  useEffect(() => {
    const ch = supabase.channel("fuel_cards_rt").on("postgres_changes", { event: "*", schema: "public", table: "fuel_cards" }, () => fetchCards()).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [fetchCards]);

  const filtered = useMemo(() => cards.filter(c => {
    if (search) {
      const s = search.toLowerCase();
      if (!c.card_number.toLowerCase().includes(s) && !c.vehicle.toLowerCase().includes(s) && !c.driver.toLowerCase().includes(s) && !(c.plate_number || "").toLowerCase().includes(s)) return false;
    }
    if (filterStatus !== "all" && c.status !== filterStatus) return false;
    if (filterCompany !== "all" && c.fuel_company !== filterCompany) return false;
    return true;
  }), [cards, search, filterStatus, filterCompany]);

  const kpis = useMemo(() => {
    const active = cards.filter(c => c.status === "نشطة");
    const totalLimit = active.reduce((s, c) => s + (c.monthly_limit || 0), 0);
    const totalBalance = cards.reduce((s, c) => s + (c.current_balance || 0), 0);
    const lowBalance = active.filter(c => c.current_balance < c.monthly_limit * 0.2);
    const avgUsage = totalLimit > 0 ? Math.round(((totalLimit - totalBalance) / totalLimit) * 100) : 0;
    return {
      total: cards.length,
      active: active.length,
      suspended: cards.filter(c => c.status === "موقوفة").length,
      lowBalance: lowBalance.length,
      totalBalance,
      totalLimit,
      avgUsage,
    };
  }, [cards]);

  const handleSave = async () => {
    if (!form.card_number || !form.vehicle || !form.driver) {
      toast.error("يرجى تعبئة الحقول المطلوبة (رقم الشريحة، المركبة، السائق)");
      return;
    }
    if (form.monthly_limit <= 0) {
      toast.error("يرجى تحديد الحد الشهري");
      return;
    }
    const payload: any = { ...form, updated_at: new Date().toISOString() };
    if (editingId) {
      const { error } = await supabase.from("fuel_cards").update(payload).eq("id", editingId);
      if (error) { toast.error("خطأ في التحديث"); return; }
      toast.success("تم تحديث بيانات الشريحة بنجاح");
    } else {
      const { error } = await supabase.from("fuel_cards").insert(payload);
      if (error) {
        toast.error(error.message.includes("unique") ? "رقم الشريحة موجود مسبقاً" : "خطأ في الحفظ");
        return;
      }
      toast.success("تم تسجيل شريحة الوقود بنجاح");
    }
    resetForm();
    fetchCards();
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    const { error } = await supabase.from("fuel_cards").delete().eq("id", deleteId);
    if (error) { toast.error("خطأ في حذف الشريحة"); return; }
    toast.success("تم حذف الشريحة بنجاح");
    setShowDelete(false);
    setDeleteId(null);
  };

  const handleToggleStatus = async (card: FuelCardRecord) => {
    const newStatus = card.status === "نشطة" ? "موقوفة" : "نشطة";
    const { error } = await supabase.from("fuel_cards").update({ status: newStatus, updated_at: new Date().toISOString() }).eq("id", card.id);
    if (error) { toast.error("خطأ في تحديث الحالة"); return; }
    toast.success(`تم ${newStatus === "نشطة" ? "تفعيل" : "إيقاف"} الشريحة بنجاح`);
  };

  const resetForm = () => { setForm({ ...emptyForm }); setEditingId(null); setShowForm(false); setFormTab("basic"); };

  const openEdit = (c: FuelCardRecord) => {
    setEditingId(c.id);
    setForm({
      card_number: c.card_number, fuel_company: c.fuel_company, vehicle: c.vehicle,
      plate_number: c.plate_number || "", driver: c.driver, monthly_limit: c.monthly_limit,
      current_balance: c.current_balance, status: c.status,
      activation_date: c.activation_date || "", expiry_date: c.expiry_date || "", notes: c.notes || "",
    });
    setShowForm(true);
  };

  const openPrint = (c: FuelCardRecord) => {
    setSelectedCard(c);
    setShowPrint(true);
  };

  const clearFilters = () => {
    setSearch("");
    setFilterStatus("all");
    setFilterCompany("all");
  };

  const hasActiveFilters = search || filterStatus !== "all" || filterCompany !== "all";

  const getBalanceColor = (pct: number) => {
    if (pct < 20) return "text-destructive";
    if (pct < 50) return "text-amber-600";
    return "text-emerald-600";
  };

  const getProgressColor = (pct: number) => {
    if (pct < 20) return "bg-destructive";
    if (pct < 50) return "bg-amber-500";
    return "bg-emerald-500";
  };

  // Print content
  const printContent = selectedCard ? [
    { label: "رقم الشريحة", value: selectedCard.card_number },
    { label: "شركة الوقود", value: selectedCard.fuel_company },
    { label: "المركبة", value: selectedCard.vehicle },
    { label: "رقم اللوحة", value: selectedCard.plate_number || "-" },
    { label: "السائق المسؤول", value: selectedCard.driver },
    { label: "الحد الشهري", value: `${selectedCard.monthly_limit.toLocaleString()} ريال` },
    { label: "الرصيد الحالي", value: `${selectedCard.current_balance.toLocaleString()} ريال` },
    { label: "الحالة", value: selectedCard.status },
    { label: "تاريخ التفعيل", value: selectedCard.activation_date || "-" },
    { label: "تاريخ الانتهاء", value: selectedCard.expiry_date || "-" },
    { label: "ملاحظات", value: selectedCard.notes || "-" },
  ] : [];

  return (
    <Layout title="شرائح الوقود" subtitle="إدارة بطاقات الوقود المرتبطة بالمركبات">
      <div className="space-y-5" dir="rtl">
        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
          <StatCard title="إجمالي الشرائح" value={kpis.total} icon={CreditCard} variant="blue" />
          <StatCard title="نشطة" value={kpis.active} icon={CheckCircle2} variant="emerald" />
          <StatCard title="موقوفة" value={kpis.suspended} icon={Ban} variant="rose" />
          <StatCard title="رصيد منخفض" value={kpis.lowBalance} icon={AlertTriangle} variant="yellow" />
          <StatCard title="إجمالي الأرصدة" value={`${kpis.totalBalance.toLocaleString()}`} icon={DollarSign} variant="teal" subtitle="ريال" />
          <StatCard title="إجمالي الحدود" value={`${kpis.totalLimit.toLocaleString()}`} icon={TrendingUp} variant="sky" subtitle="ريال" />
          <StatCard title="نسبة الاستخدام" value={`${kpis.avgUsage}%`} icon={Gauge} variant="violet" />
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 items-end">
              <div className="col-span-2 relative">
                <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث برقم الشريحة، المركبة، السائق، اللوحة..." value={search} onChange={e => setSearch(e.target.value)} className="ps-9" />
              </div>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger><SelectValue placeholder="الحالة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الحالات</SelectItem>
                  <SelectItem value="نشطة">نشطة</SelectItem>
                  <SelectItem value="موقوفة">موقوفة</SelectItem>
                  <SelectItem value="منتهية">منتهية</SelectItem>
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
                    <XCircle className="h-3.5 w-3.5 me-1" /> مسح الفلاتر
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Actions Bar */}
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            عرض <span className="font-bold text-foreground">{filtered.length}</span> من <span className="font-bold text-foreground">{cards.length}</span> شريحة
          </div>
          <Button onClick={() => { resetForm(); setShowForm(true); }} className="gap-2 bg-primary">
            <Plus className="h-4 w-4" />تسجيل شريحة جديدة
          </Button>
        </div>

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead className="text-right font-bold">رقم الشريحة</TableHead>
                  <TableHead className="text-right font-bold">شركة الوقود</TableHead>
                  <TableHead className="text-right font-bold">المركبة / اللوحة</TableHead>
                  <TableHead className="text-right font-bold">السائق المسؤول</TableHead>
                  <TableHead className="text-right font-bold">الحد الشهري</TableHead>
                  <TableHead className="text-right font-bold">الرصيد الحالي</TableHead>
                  <TableHead className="text-right font-bold">نسبة الرصيد</TableHead>
                  <TableHead className="text-right font-bold">الحالة</TableHead>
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
                    <CreditCard className="h-8 w-8 mx-auto mb-2 opacity-30" />
                    {hasActiveFilters ? "لا توجد نتائج تطابق معايير البحث" : "لا توجد شرائح مسجلة"}
                  </TableCell></TableRow>
                ) : filtered.map(c => {
                  const pct = c.monthly_limit > 0 ? Math.round((c.current_balance / c.monthly_limit) * 100) : 0;
                  const StatusIcon = statusIcons[c.status] || CreditCard;
                  return (
                    <TableRow key={c.id} className="hover:bg-muted/30 cursor-pointer transition-colors" onClick={() => { setSelectedCard(c); setShowDetail(true); }}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                            <CreditCard className="h-4 w-4 text-primary" />
                          </div>
                          <span className="font-mono text-xs font-bold text-primary">{c.card_number}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`text-[10px] ${companyColors[c.fuel_company] || ""}`}>
                          {c.fuel_company}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="text-xs font-medium">{c.vehicle}</div>
                        <div className="text-[10px] text-muted-foreground font-mono">{c.plate_number || "-"}</div>
                      </TableCell>
                      <TableCell className="text-xs font-medium">{c.driver}</TableCell>
                      <TableCell className="text-xs font-mono">{c.monthly_limit.toLocaleString()} ريال</TableCell>
                      <TableCell className={`text-xs font-bold font-mono ${getBalanceColor(pct)}`}>
                        {c.current_balance.toLocaleString()} ريال
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 min-w-[100px]">
                          <div className="w-16 bg-muted/40 rounded-full h-2 overflow-hidden">
                            <div className={`h-full rounded-full transition-all ${getProgressColor(pct)}`} style={{ width: `${Math.min(pct, 100)}%` }} />
                          </div>
                          <span className={`text-[10px] font-bold ${getBalanceColor(pct)}`}>{pct}%</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`text-[10px] gap-1 ${statusColors[c.status] || "bg-muted"}`}>
                          <StatusIcon className="h-3 w-3" />
                          {c.status}
                        </Badge>
                      </TableCell>
                      <TableCell onClick={e => e.stopPropagation()}>
                        <RowActionsMenu
                          onView={() => { setSelectedCard(c); setShowDetail(true); }}
                          onEdit={() => openEdit(c)}
                          onDelete={() => { setDeleteId(c.id); setShowDelete(true); }}
                          extraActions={[
                            {
                              label: c.status === "نشطة" ? "إيقاف الشريحة" : "تفعيل الشريحة",
                              icon: c.status === "نشطة" ? <Ban className="h-4 w-4 text-destructive" /> : <CheckCircle2 className="h-4 w-4 text-emerald-500" />,
                              onClick: () => handleToggleStatus(c),
                            },
                            {
                              label: "طباعة البيانات",
                              icon: <Printer className="h-4 w-4" />,
                              onClick: () => openPrint(c),
                            },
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
                <div className="section-number"><CreditCard className="h-4 w-4" /></div>
                {editingId ? "تعديل شريحة الوقود" : "تسجيل شريحة وقود جديدة"}
              </DialogTitle>
              <DialogDescription>F-FUEL-01 — نموذج تسجيل وإدارة شريحة وقود</DialogDescription>
            </DialogHeader>

            <Tabs value={formTab} onValueChange={setFormTab} dir="rtl" className="flex-1 overflow-hidden flex flex-col px-6">
              <FormTabs
                tabs={[
                  { id: "basic", label: "بيانات الشريحة", icon: Hash },
                  { id: "details", label: "التفاصيل والملاحظات", icon: FileText },
                ] as FormTabItem[]}
                activeTab={formTab}
                onTabChange={setFormTab}
                className="mb-3"
              />

              <ScrollArea className="flex-1 min-h-0" dir="ltr">
                <div dir="rtl" className="pe-3">
                  <TabsContent value="basic" className="mt-0 space-y-4">
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <Label className="text-xs font-bold">رقم الشريحة <span className="text-destructive">*</span></Label>
                        <Input value={form.card_number} onChange={e => setForm(p => ({ ...p, card_number: e.target.value }))} placeholder="مثال: FC-2024-003" />
                      </div>
                      <div>
                        <Label className="text-xs font-bold">شركة الوقود</Label>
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
                        <Label className="text-xs font-bold">الحالة</Label>
                        <Select value={form.status} onValueChange={v => setForm(p => ({ ...p, status: v }))}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="نشطة">نشطة</SelectItem>
                            <SelectItem value="موقوفة">موقوفة</SelectItem>
                            <SelectItem value="منتهية">منتهية</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-xs font-bold">المركبة المرتبطة <span className="text-destructive">*</span></Label>
                        <Input value={form.vehicle} onChange={e => setForm(p => ({ ...p, vehicle: e.target.value }))} placeholder="مثال: تويوتا هايلكس 2023" />
                      </div>
                      <div>
                        <Label className="text-xs font-bold">رقم اللوحة</Label>
                        <Input value={form.plate_number} onChange={e => setForm(p => ({ ...p, plate_number: e.target.value }))} placeholder="مثال: أ ب ج 1234" />
                      </div>
                      <div>
                        <Label className="text-xs font-bold">السائق المسؤول <span className="text-destructive">*</span></Label>
                        <Input value={form.driver} onChange={e => setForm(p => ({ ...p, driver: e.target.value }))} placeholder="اسم السائق" />
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="details" className="mt-0 space-y-4">
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <Label className="text-xs font-bold">الحد الشهري (ريال) <span className="text-destructive">*</span></Label>
                        <Input type="number" value={form.monthly_limit || ""} onChange={e => setForm(p => ({ ...p, monthly_limit: +e.target.value }))} placeholder="3000" />
                      </div>
                      <div>
                        <Label className="text-xs font-bold">الرصيد الحالي (ريال)</Label>
                        <Input type="number" value={form.current_balance || ""} onChange={e => setForm(p => ({ ...p, current_balance: +e.target.value }))} placeholder="0" />
                      </div>
                      <div>
                        <Label className="text-xs font-bold">نسبة الرصيد</Label>
                        <div className="flex items-center h-9 px-3 rounded-md border border-border bg-muted/30 text-sm gap-2">
                          <span className={`font-mono font-bold ${getBalanceColor(form.monthly_limit > 0 ? Math.round((form.current_balance / form.monthly_limit) * 100) : 0)}`}>
                            {form.monthly_limit > 0 ? `${Math.round((form.current_balance / form.monthly_limit) * 100)}%` : "—"}
                          </span>
                          <Gauge className="h-3.5 w-3.5 text-muted-foreground ms-auto" />
                        </div>
                      </div>
                      <div>
                        <Label className="text-xs font-bold">تاريخ التفعيل</Label>
                        <Input type="date" value={form.activation_date} onChange={e => setForm(p => ({ ...p, activation_date: e.target.value }))} />
                      </div>
                      <div>
                        <Label className="text-xs font-bold">تاريخ الانتهاء</Label>
                        <Input type="date" value={form.expiry_date} onChange={e => setForm(p => ({ ...p, expiry_date: e.target.value }))} />
                      </div>
                      <div />
                      <div className="col-span-3">
                        <Label className="text-xs font-bold">ملاحظات</Label>
                        <Textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} rows={3} placeholder="أي ملاحظات إضافية حول الشريحة..." />
                      </div>
                    </div>
                  </TabsContent>
                </div>
              </ScrollArea>
            </Tabs>

            <DialogFooter className="gap-2 px-6 py-4 border-t shrink-0">
              <Button variant="outline" onClick={resetForm}>إلغاء</Button>
              <Button onClick={handleSave} className="bg-primary gap-1.5">
                {editingId ? <><Pencil className="h-3.5 w-3.5" />تحديث</> : <><Plus className="h-3.5 w-3.5" />تسجيل الشريحة</>}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ========== Detail Sheet ========== */}
        <Sheet open={showDetail} onOpenChange={setShowDetail}>
          <SheetContent side="left" className="w-full sm:max-w-xl overflow-y-auto p-0" dir="rtl">
            <SheetHeader className="bg-gradient-to-l from-primary/10 to-secondary/5 px-6 py-5 border-b">
              <SheetTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-primary" />تفاصيل شريحة الوقود
              </SheetTitle>
            </SheetHeader>
            {selectedCard && (
              <div className="space-y-5 p-6">
                {/* Card Header */}
                <div className="text-center p-5 bg-gradient-to-br from-primary/5 to-secondary/5 rounded-xl border border-primary/10">
                  <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
                    <CreditCard className="h-7 w-7 text-primary" />
                  </div>
                  <p className="text-2xl font-bold font-mono text-primary">{selectedCard.card_number}</p>
                  <div className="flex items-center justify-center gap-2 mt-2">
                    <Badge variant="outline" className={`${statusColors[selectedCard.status]}`}>
                      {selectedCard.status}
                    </Badge>
                    <Badge variant="outline" className={`${companyColors[selectedCard.fuel_company] || ""}`}>
                      {selectedCard.fuel_company}
                    </Badge>
                  </div>
                </div>

                {/* Balance Card */}
                <Card className="border-primary/20">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-bold">رصيد الشريحة</span>
                      <span className={`text-lg font-bold font-mono ${getBalanceColor(selectedCard.monthly_limit > 0 ? Math.round((selectedCard.current_balance / selectedCard.monthly_limit) * 100) : 0)}`}>
                        {selectedCard.current_balance.toLocaleString()} ريال
                      </span>
                    </div>
                    <div className="w-full bg-muted/40 rounded-full h-3 overflow-hidden mb-1.5">
                      {(() => {
                        const pct = selectedCard.monthly_limit > 0 ? Math.round((selectedCard.current_balance / selectedCard.monthly_limit) * 100) : 0;
                        return <div className={`h-full rounded-full transition-all ${getProgressColor(pct)}`} style={{ width: `${Math.min(pct, 100)}%` }} />;
                      })()}
                    </div>
                    <div className="flex justify-between text-[10px] text-muted-foreground">
                      <span>0 ريال</span>
                      <span>الحد الشهري: {selectedCard.monthly_limit.toLocaleString()} ريال</span>
                    </div>
                  </CardContent>
                </Card>

                <Separator />

                {/* Details Grid */}
                <div className="space-y-3">
                  <h4 className="text-sm font-bold flex items-center gap-1.5"><Car className="h-4 w-4 text-primary" />بيانات المركبة والسائق</h4>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { icon: Car, label: "المركبة", value: selectedCard.vehicle },
                      { icon: Hash, label: "رقم اللوحة", value: selectedCard.plate_number || "-" },
                      { icon: User, label: "السائق المسؤول", value: selectedCard.driver },
                      { icon: Building2, label: "شركة الوقود", value: selectedCard.fuel_company },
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

                <Separator />

                <div className="space-y-3">
                  <h4 className="text-sm font-bold flex items-center gap-1.5"><Calendar className="h-4 w-4 text-primary" />التواريخ والصلاحية</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex items-start gap-2 p-2.5 rounded-lg bg-muted/20">
                      <Calendar className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                      <div>
                        <p className="text-[10px] text-muted-foreground">تاريخ التفعيل</p>
                        <p className="text-xs font-medium">{selectedCard.activation_date || "-"}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2 p-2.5 rounded-lg bg-muted/20">
                      <Calendar className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                      <div>
                        <p className="text-[10px] text-muted-foreground">تاريخ الانتهاء</p>
                        <p className="text-xs font-medium">{selectedCard.expiry_date || "-"}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {selectedCard.notes && (
                  <>
                    <Separator />
                    <div className="space-y-2">
                      <h4 className="text-sm font-bold flex items-center gap-1.5"><FileText className="h-4 w-4 text-primary" />ملاحظات</h4>
                      <p className="text-sm bg-muted/20 rounded-lg p-3">{selectedCard.notes}</p>
                    </div>
                  </>
                )}

                {/* Actions */}
                <Separator />
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="gap-1.5 flex-1" onClick={() => { setShowDetail(false); openEdit(selectedCard); }}>
                    <Pencil className="h-3.5 w-3.5" />تعديل
                  </Button>
                  <Button variant="outline" size="sm" className="gap-1.5 flex-1" onClick={() => { setShowDetail(false); openPrint(selectedCard); }}>
                    <Printer className="h-3.5 w-3.5" />طباعة
                  </Button>
                  <Button
                    variant={selectedCard.status === "نشطة" ? "destructive" : "default"}
                    size="sm"
                    className="gap-1.5 flex-1"
                    onClick={() => { handleToggleStatus(selectedCard); setShowDetail(false); }}
                  >
                    {selectedCard.status === "نشطة" ? <><Ban className="h-3.5 w-3.5" />إيقاف</> : <><CheckCircle2 className="h-3.5 w-3.5" />تفعيل</>}
                  </Button>
                </div>
              </div>
            )}
          </SheetContent>
        </Sheet>

        {/* Print Handler */}
        {showPrint && selectedCard && (() => {
          const html = buildPrintHTML(
            "بيانات شريحة الوقود",
            "F-FUEL-01",
            buildInfoGridHTML(printContent),
          );
          const w = window.open("", "_blank");
          if (w) { w.document.write(html); w.document.close(); w.print(); }
          setShowPrint(false);
          return null;
        })()}

        <ConfirmDialog
          open={showDelete}
          onOpenChange={setShowDelete}
          title="حذف شريحة الوقود"
          description="هل أنت متأكد من حذف هذه الشريحة؟ لا يمكن التراجع عن هذا الإجراء."
          confirmText="حذف"
          onConfirm={handleDelete}
          variant="danger"
        />

        <FleetAIPanel
          context={`شرائح الوقود: ${kpis.total} شريحة إجمالي، ${kpis.active} نشطة، ${kpis.suspended} موقوفة، ${kpis.lowBalance} رصيد منخفض، إجمالي الأرصدة ${kpis.totalBalance.toLocaleString()} ريال من حد شهري ${kpis.totalLimit.toLocaleString()} ريال، نسبة الاستخدام ${kpis.avgUsage}%`}
          activeTab="definitions"
        />
      </div>
    </Layout>
  );
}
