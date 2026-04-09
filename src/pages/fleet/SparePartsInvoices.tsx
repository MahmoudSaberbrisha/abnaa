import { useState, useMemo } from "react";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatCard } from "@/components/StatCard";
import { FleetAIPanel } from "@/components/fleet/FleetAIPanel";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/sonner";
import {
  Plus, Search, Receipt, Package, Download, Printer, RefreshCw,
  Filter, Eye, Trash2, CheckCircle, DollarSign, Clock, FileText,
  AlertTriangle, TrendingUp, X, ShoppingCart
} from "lucide-react";
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from "recharts";

const COLORS = ["hsl(var(--primary))", "hsl(var(--secondary))", "hsl(142,71%,45%)", "hsl(220,90%,56%)", "hsl(0,84%,60%)"];

type SparePartInvoice = {
  id: string;
  invoice_number: string;
  vehicle_name: string;
  plate_number: string | null;
  vendor: string;
  invoice_date: string;
  work_order_id: string | null;
  parts: { name: string; qty: number; unit_price: number }[];
  subtotal: number;
  vat_amount: number;
  grand_total: number;
  payment_status: string;
  payment_date: string | null;
  payment_method: string | null;
  approved_by: string | null;
  notes: string | null;
  attachments: any;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

const QK = ["spare_parts_invoices"];

function useSparePartsInvoices() {
  return useQuery({
    queryKey: QK,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("spare_parts_invoices")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as SparePartInvoice[];
    },
  });
}

export default function SparePartsInvoices() {
  const qc = useQueryClient();
  const { data: invoices = [], isLoading, refetch } = useSparePartsInvoices();

  const createMut = useMutation({
    mutationFn: async (inv: Partial<SparePartInvoice>) => {
      const { data, error } = await supabase.from("spare_parts_invoices").insert(inv as any).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: QK }); toast.success("تم تسجيل الفاتورة بنجاح"); },
    onError: (e: any) => toast.error(e.message || "خطأ في تسجيل الفاتورة"),
  });

  const updateMut = useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<SparePartInvoice>) => {
      const { data, error } = await supabase.from("spare_parts_invoices").update(updates as any).eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: QK }); toast.success("تم التحديث بنجاح"); },
    onError: (e: any) => toast.error(e.message || "خطأ في التحديث"),
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("spare_parts_invoices").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: QK }); toast.success("تم حذف الفاتورة"); },
    onError: (e: any) => toast.error(e.message || "خطأ في الحذف"),
  });

  // State
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterVendor, setFilterVendor] = useState("all");
  const [showAdd, setShowAdd] = useState(false);
  const [detailItem, setDetailItem] = useState<SparePartInvoice | null>(null);
  const [deleteItem, setDeleteItem] = useState<SparePartInvoice | null>(null);
  const [activeTab, setActiveTab] = useState("all");

  // Form state
  const emptyForm = { vehicle_name: "", plate_number: "", vendor: "", invoice_date: new Date().toISOString().split("T")[0], payment_method: "", notes: "" };
  const [form, setForm] = useState(emptyForm);
  const [parts, setParts] = useState<{ name: string; qty: number; unit_price: number }[]>([{ name: "", qty: 1, unit_price: 0 }]);

  // KPIs
  const kpis = useMemo(() => {
    const total = invoices.length;
    const pending = invoices.filter(i => i.payment_status === "بانتظار السداد");
    const paid = invoices.filter(i => i.payment_status === "مسددة");
    const totalAmount = invoices.reduce((s, i) => s + (i.grand_total || 0), 0);
    const pendingAmount = pending.reduce((s, i) => s + (i.grand_total || 0), 0);
    const paidAmount = paid.reduce((s, i) => s + (i.grand_total || 0), 0);
    const avgInvoice = total > 0 ? totalAmount / total : 0;
    return { total, pending: pending.length, paid: paid.length, totalAmount, pendingAmount, paidAmount, avgInvoice };
  }, [invoices]);

  // Vendors list for filter
  const vendors = useMemo(() => [...new Set(invoices.map(i => i.vendor))], [invoices]);

  // Charts
  const statusChart = useMemo(() => {
    const counts: Record<string, number> = {};
    invoices.forEach(i => { counts[i.payment_status] = (counts[i.payment_status] || 0) + 1; });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [invoices]);

  const vendorChart = useMemo(() => {
    const sums: Record<string, number> = {};
    invoices.forEach(i => { sums[i.vendor] = (sums[i.vendor] || 0) + (i.grand_total || 0); });
    return Object.entries(sums).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, total]) => ({ name, total }));
  }, [invoices]);

  // Filtered data
  const filtered = useMemo(() => {
    return invoices.filter(i => {
      if (search && !i.invoice_number?.includes(search) && !i.vehicle_name?.includes(search) && !i.vendor?.includes(search) && !i.plate_number?.includes(search)) return false;
      if (filterStatus !== "all" && i.payment_status !== filterStatus) return false;
      if (filterVendor !== "all" && i.vendor !== filterVendor) return false;
      if (activeTab === "pending" && i.payment_status !== "بانتظار السداد") return false;
      if (activeTab === "paid" && i.payment_status !== "مسددة") return false;
      return true;
    });
  }, [invoices, search, filterStatus, filterVendor, activeTab]);

  // Parts total calc
  const partsTotal = parts.reduce((s, p) => s + p.qty * p.unit_price, 0);

  // Generate next invoice number
  const nextNumber = useMemo(() => {
    const max = invoices.reduce((m, i) => {
      const n = parseInt(i.invoice_number?.replace(/\D/g, "") || "0");
      return n > m ? n : m;
    }, 0);
    return `SP-INV-${String(max + 1).padStart(4, "0")}`;
  }, [invoices]);

  // Handlers
  const handleAdd = () => {
    if (!form.vehicle_name || !form.vendor) return toast.error("يرجى تعبئة الحقول المطلوبة");
    if (parts.every(p => !p.name)) return toast.error("يرجى إضافة قطعة واحدة على الأقل");
    const validParts = parts.filter(p => p.name);
    const sub = validParts.reduce((s, p) => s + p.qty * p.unit_price, 0);
    const vat = sub * 0.15;
    createMut.mutate({
      invoice_number: nextNumber,
      vehicle_name: form.vehicle_name,
      plate_number: form.plate_number || null,
      vendor: form.vendor,
      invoice_date: form.invoice_date,
      parts: validParts as any,
      subtotal: sub,
      vat_amount: vat,
      grand_total: sub + vat,
      payment_method: form.payment_method || null,
      notes: form.notes || null,
    });
    setShowAdd(false);
    setForm(emptyForm);
    setParts([{ name: "", qty: 1, unit_price: 0 }]);
  };

  const handleMarkPaid = (inv: SparePartInvoice) => {
    updateMut.mutate({
      id: inv.id,
      payment_status: "مسددة",
      payment_date: new Date().toISOString().split("T")[0],
    } as any);
  };

  const handleDelete = () => {
    if (deleteItem) { deleteMut.mutate(deleteItem.id); setDeleteItem(null); }
  };

  const exportCSV = () => {
    if (!filtered.length) return toast.error("لا توجد بيانات للتصدير");
    const headers = ["رقم الفاتورة", "المركبة", "اللوحة", "المورد", "التاريخ", "المجموع", "الضريبة", "الإجمالي", "الحالة", "طريقة الدفع"];
    const rows = filtered.map(i => [i.invoice_number, i.vehicle_name, i.plate_number || "", i.vendor, i.invoice_date, i.subtotal, i.vat_amount, i.grand_total, i.payment_status, i.payment_method || ""].join(","));
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "spare-parts-invoices.csv"; a.click();
    toast.success("تم تصدير البيانات");
  };

  const printInvoice = (inv: SparePartInvoice) => {
    const partsRows = (inv.parts as any[]).map((p: any) => `<tr><td>${p.name}</td><td>${p.qty}</td><td>${p.unit_price?.toLocaleString()}</td><td>${(p.qty * p.unit_price).toLocaleString()}</td></tr>`).join("");
    const html = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>فاتورة ${inv.invoice_number}</title>
    <style>body{font-family:Cairo,sans-serif;padding:30px;direction:rtl;max-width:800px;margin:auto}
    h1{color:#166534;border-bottom:3px solid #166534;padding-bottom:8px;font-size:20px}
    table{width:100%;border-collapse:collapse;margin:12px 0}th,td{border:1px solid #ddd;padding:8px;text-align:right;font-size:12px}
    th{background:#f0fdf4;font-weight:bold}.info-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0}
    .info-item{padding:6px 10px;background:#f9fafb;border-radius:4px;font-size:12px}.label{color:#666;font-size:11px}
    .totals{margin-top:12px;text-align:left;font-size:13px}.totals .row{display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid #eee}
    .totals .grand{font-size:16px;font-weight:bold;color:#166534;border-top:2px solid #166534;padding-top:8px}
    .badge{display:inline-block;padding:2px 10px;border-radius:12px;font-size:11px}
    .paid{background:#dcfce7;color:#166534}.pending{background:#fef9c3;color:#854d0e}
    @media print{body{padding:15px}}</style></head><body>
    <h1>📄 فاتورة قطع غيار - ${inv.invoice_number}</h1>
    <p style="font-size:11px;color:#666">F-VEH-SP | تاريخ الطباعة: ${new Date().toLocaleDateString("ar-SA")}</p>
    <div class="info-grid">
      <div class="info-item"><span class="label">المركبة:</span> <strong>${inv.vehicle_name}</strong></div>
      <div class="info-item"><span class="label">رقم اللوحة:</span> <strong>${inv.plate_number || "-"}</strong></div>
      <div class="info-item"><span class="label">المورد:</span> <strong>${inv.vendor}</strong></div>
      <div class="info-item"><span class="label">تاريخ الفاتورة:</span> <strong>${inv.invoice_date}</strong></div>
      <div class="info-item"><span class="label">طريقة الدفع:</span> <strong>${inv.payment_method || "-"}</strong></div>
      <div class="info-item"><span class="label">الحالة:</span> <span class="badge ${inv.payment_status === "مسددة" ? "paid" : "pending"}">${inv.payment_status}</span></div>
    </div>
    <table><thead><tr><th>القطعة / المادة</th><th>الكمية</th><th>سعر الوحدة</th><th>الإجمالي</th></tr></thead><tbody>${partsRows}</tbody></table>
    <div class="totals">
      <div class="row"><span>المجموع:</span><strong>${inv.subtotal?.toLocaleString()} ر.س</strong></div>
      <div class="row"><span>ضريبة القيمة المضافة (15%):</span><strong>${inv.vat_amount?.toLocaleString()} ر.س</strong></div>
      <div class="row grand"><span>الإجمالي الشامل:</span><strong>${inv.grand_total?.toLocaleString()} ر.س</strong></div>
    </div>
    ${inv.notes ? `<p style="margin-top:16px;padding:8px;background:#f9fafb;border-radius:4px;font-size:12px"><strong>ملاحظات:</strong> ${inv.notes}</p>` : ""}
    <div style="margin-top:40px;display:grid;grid-template-columns:1fr 1fr 1fr;text-align:center;font-size:11px;color:#666">
      <div><div style="border-top:1px solid #ccc;padding-top:4px;margin-top:30px">المستلم</div></div>
      <div><div style="border-top:1px solid #ccc;padding-top:4px;margin-top:30px">مدير الأسطول</div></div>
      <div><div style="border-top:1px solid #ccc;padding-top:4px;margin-top:30px">المدير المالي</div></div>
    </div></body></html>`;
    const win = window.open("", "_blank"); if (win) { win.document.write(html); win.document.close(); win.print(); }
  };

  const aiContext = `فواتير قطع الغيار:\nإجمالي الفواتير: ${kpis.total} | بانتظار السداد: ${kpis.pending} | مسددة: ${kpis.paid}\nإجمالي المبالغ: ${kpis.totalAmount.toLocaleString()} ر.س | معلّق: ${kpis.pendingAmount.toLocaleString()} ر.س\nمتوسط الفاتورة: ${kpis.avgInvoice.toFixed(0)} ر.س | الموردون: ${vendors.length}`;

  return (
    <Layout title="تأمين قطع الغيار">
      <div className="space-y-4 p-4 md:p-6" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
              <ShoppingCart className="h-5 w-5 text-primary" /> تأمين قطع الغيار (تسجيل الفواتير)
            </h1>
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              <Badge variant="outline" className="text-[10px]">F-VEH-SP</Badge>
              تسجيل ومتابعة فواتير قطع الغيار والمواد
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-1"><RefreshCw className="h-3.5 w-3.5" /> تحديث</Button>
            <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1"><Download className="h-3.5 w-3.5" /> تصدير</Button>
            <Button size="sm" onClick={() => setShowAdd(true)} className="gap-1 bg-primary hover:bg-primary/90"><Plus className="h-3.5 w-3.5" /> تسجيل فاتورة</Button>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard title="إجمالي الفواتير" value={kpis.total} icon={Receipt} variant="blue" />
          <StatCard title="بانتظار السداد" value={kpis.pending} icon={Clock} variant="amber" />
          <StatCard title="مسددة" value={kpis.paid} icon={CheckCircle} variant="emerald" />
          <StatCard title="إجمالي المبالغ" value={kpis.totalAmount.toLocaleString()} icon={DollarSign} variant="primary" unit="ر.س" />
          <StatCard title="مبالغ معلّقة" value={kpis.pendingAmount.toLocaleString()} icon={AlertTriangle} variant="rose" unit="ر.س" />
          <StatCard title="متوسط الفاتورة" value={kpis.avgInvoice.toFixed(0)} icon={TrendingUp} variant="violet" unit="ر.س" />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2"><Receipt className="h-4 w-4 text-primary" /> توزيع حالات الفواتير</CardTitle>
            </CardHeader>
            <CardContent>
              {statusChart.length > 0 ? (
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie data={statusChart} cx="50%" cy="50%" innerRadius={35} outerRadius={65} paddingAngle={3} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                      {statusChart.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : <p className="text-center text-muted-foreground py-10 text-sm">لا توجد بيانات</p>}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2"><Package className="h-4 w-4 text-secondary" /> المبالغ حسب المورد</CardTitle>
            </CardHeader>
            <CardContent>
              {vendorChart.length > 0 ? (
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={vendorChart}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" fontSize={10} />
                    <YAxis fontSize={10} />
                    <Tooltip formatter={(v: number) => `${v.toLocaleString()} ر.س`} />
                    <Bar dataKey="total" fill="hsl(var(--secondary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : <p className="text-center text-muted-foreground py-10 text-sm">لا توجد بيانات</p>}
            </CardContent>
          </Card>
        </div>

        {/* Tabs + Filters + Table */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-3" dir="rtl">
          <TabsList className="!grid w-full grid-cols-3 max-w-md" dir="rtl">
            <TabsTrigger value="all" className="text-xs gap-1"><Receipt className="h-3.5 w-3.5" /> الكل ({invoices.length})</TabsTrigger>
            <TabsTrigger value="pending" className="text-xs gap-1"><Clock className="h-3.5 w-3.5" /> معلّقة ({invoices.filter(i => i.payment_status === "بانتظار السداد").length})</TabsTrigger>
            <TabsTrigger value="paid" className="text-xs gap-1"><CheckCircle className="h-3.5 w-3.5" /> مسددة ({invoices.filter(i => i.payment_status === "مسددة").length})</TabsTrigger>
          </TabsList>

          {/* Shared content for all tabs */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="بحث بالرقم، المركبة، المورد..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9 h-9 text-sm" />
                </div>
                <Select value={filterVendor} onValueChange={setFilterVendor}>
                  <SelectTrigger className="w-[160px] h-9 text-xs"><Filter className="h-3 w-3 ml-1" /><SelectValue placeholder="المورد" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل الموردين</SelectItem>
                    {vendors.map(v => <SelectItem key={v} value={v}>{v}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right">رقم الفاتورة</TableHead>
                    <TableHead className="text-right">المركبة</TableHead>
                    <TableHead className="text-right">المورد</TableHead>
                    <TableHead className="text-right">التاريخ</TableHead>
                    <TableHead className="text-right">القطع</TableHead>
                    <TableHead className="text-right">المجموع</TableHead>
                    <TableHead className="text-right">الضريبة</TableHead>
                    <TableHead className="text-right">الإجمالي</TableHead>
                    <TableHead className="text-right">الحالة</TableHead>
                    <TableHead className="text-right">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">جاري التحميل...</TableCell></TableRow>
                  ) : filtered.length === 0 ? (
                    <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">لا توجد فواتير</TableCell></TableRow>
                  ) : filtered.map(inv => (
                    <TableRow key={inv.id} className="hover:bg-muted/50">
                      <TableCell className="font-mono text-xs font-medium">{inv.invoice_number}</TableCell>
                      <TableCell className="text-xs">{inv.vehicle_name}</TableCell>
                      <TableCell className="text-xs">{inv.vendor}</TableCell>
                      <TableCell className="text-xs">{inv.invoice_date}</TableCell>
                      <TableCell className="text-xs max-w-[150px] truncate">{(inv.parts as any[])?.map((p: any) => p.name).join("، ")}</TableCell>
                      <TableCell className="text-xs">{inv.subtotal?.toLocaleString()} ر.س</TableCell>
                      <TableCell className="text-xs">{inv.vat_amount?.toLocaleString()} ر.س</TableCell>
                      <TableCell className="font-bold text-xs">{inv.grand_total?.toLocaleString()} ر.س</TableCell>
                      <TableCell>
                        <Badge variant={inv.payment_status === "مسددة" ? "default" : "secondary"} className="text-[10px]">{inv.payment_status}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setDetailItem(inv)}><Eye className="h-3.5 w-3.5" /></Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => printInvoice(inv)}><Printer className="h-3.5 w-3.5" /></Button>
                          {inv.payment_status !== "مسددة" && (
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-emerald-600" onClick={() => handleMarkPaid(inv)}><CheckCircle className="h-3.5 w-3.5" /></Button>
                          )}
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => setDeleteItem(inv)}><Trash2 className="h-3.5 w-3.5" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </Tabs>

        {/* Add Invoice Dialog */}
        <Dialog open={showAdd} onOpenChange={setShowAdd}>
          <DialogContent className="max-w-3xl max-h-[90vh]">
            <DialogHeader>
              <DialogTitle className="text-center bg-gradient-to-l from-primary to-primary-dark text-primary-foreground py-3 -mx-6 -mt-6 rounded-t-lg flex items-center justify-center gap-2">
                <Receipt className="h-5 w-5" /> تسجيل فاتورة قطع غيار
                <Badge variant="secondary" className="text-[10px]">{nextNumber}</Badge>
              </DialogTitle>
            </DialogHeader>
            <ScrollArea className="max-h-[65vh]" dir="ltr">
              <div className="space-y-4 p-1" dir="rtl">
                <p className="text-sm font-semibold text-primary border-b border-primary/20 pb-1">1. بيانات الفاتورة</p>
                <div className="grid grid-cols-3 gap-3">
                  <div><Label>المركبة *</Label><Input value={form.vehicle_name} onChange={e => setForm(p => ({ ...p, vehicle_name: e.target.value }))} placeholder="اسم المركبة" /></div>
                  <div><Label>رقم اللوحة</Label><Input value={form.plate_number} onChange={e => setForm(p => ({ ...p, plate_number: e.target.value }))} placeholder="أ ب ج 1234" /></div>
                  <div><Label>المورد *</Label><Input value={form.vendor} onChange={e => setForm(p => ({ ...p, vendor: e.target.value }))} placeholder="اسم المورد" /></div>
                  <div><Label>تاريخ الفاتورة</Label><Input type="date" value={form.invoice_date} onChange={e => setForm(p => ({ ...p, invoice_date: e.target.value }))} /></div>
                  <div>
                    <Label>طريقة الدفع</Label>
                    <Select value={form.payment_method} onValueChange={v => setForm(p => ({ ...p, payment_method: v }))}>
                      <SelectTrigger><SelectValue placeholder="اختر..." /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="تحويل بنكي">تحويل بنكي</SelectItem>
                        <SelectItem value="نقداً">نقداً</SelectItem>
                        <SelectItem value="شيك">شيك</SelectItem>
                        <SelectItem value="آجل">آجل</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <p className="text-sm font-semibold text-primary border-b border-primary/20 pb-1">2. القطع والمواد</p>
                <div className="space-y-2">
                  {parts.map((part, idx) => (
                    <div key={idx} className="grid grid-cols-[1fr_80px_100px_100px_32px] gap-2 items-end">
                      <div><Label className="text-[11px]">القطعة</Label><Input value={part.name} onChange={e => { const n = [...parts]; n[idx].name = e.target.value; setParts(n); }} placeholder="اسم القطعة" className="h-9 text-sm" /></div>
                      <div><Label className="text-[11px]">الكمية</Label><Input type="number" min={1} value={part.qty} onChange={e => { const n = [...parts]; n[idx].qty = Math.max(1, +e.target.value); setParts(n); }} className="h-9 text-sm" /></div>
                      <div><Label className="text-[11px]">سعر الوحدة</Label><Input type="number" min={0} value={part.unit_price} onChange={e => { const n = [...parts]; n[idx].unit_price = Math.max(0, +e.target.value); setParts(n); }} className="h-9 text-sm" /></div>
                      <div className="text-sm font-bold pt-5 text-primary">{(part.qty * part.unit_price).toLocaleString()} ر.س</div>
                      {parts.length > 1 && <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive" onClick={() => setParts(p => p.filter((_, i) => i !== idx))}><X className="h-3.5 w-3.5" /></Button>}
                    </div>
                  ))}
                  <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={() => setParts(p => [...p, { name: "", qty: 1, unit_price: 0 }])}><Plus className="h-3 w-3" /> إضافة قطعة</Button>
                </div>

                <div className="border-t pt-3 space-y-1.5">
                  <div className="flex justify-between text-sm"><span className="text-muted-foreground">المجموع:</span><strong>{partsTotal.toLocaleString()} ر.س</strong></div>
                  <div className="flex justify-between text-sm"><span className="text-muted-foreground">ضريبة القيمة المضافة (15%):</span><strong>{(partsTotal * 0.15).toLocaleString()} ر.س</strong></div>
                  <div className="flex justify-between text-lg font-bold text-primary border-t pt-2"><span>الإجمالي الشامل:</span><span>{(partsTotal * 1.15).toLocaleString()} ر.س</span></div>
                </div>

                <p className="text-sm font-semibold text-primary border-b border-primary/20 pb-1">3. ملاحظات</p>
                <Textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} rows={2} placeholder="ملاحظات إضافية..." />
              </div>
            </ScrollArea>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowAdd(false)}>إلغاء</Button>
              <Button onClick={handleAdd} disabled={createMut.isPending || !form.vehicle_name || !form.vendor} className="gap-1">
                {createMut.isPending ? "جاري الحفظ..." : "حفظ الفاتورة"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Detail Sheet */}
        <Sheet open={!!detailItem} onOpenChange={() => setDetailItem(null)}>
          <SheetContent side="left" className="w-[480px] sm:w-[540px] overflow-y-auto" dir="rtl">
            {detailItem && (
              <>
                <SheetHeader className="pb-4">
                  <SheetTitle className="flex items-center gap-2 text-primary">
                    <FileText className="h-5 w-5" /> {detailItem.invoice_number}
                  </SheetTitle>
                </SheetHeader>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="bg-muted/50 rounded-lg p-3"><p className="text-[11px] text-muted-foreground">المركبة</p><p className="font-bold">{detailItem.vehicle_name}</p></div>
                    <div className="bg-muted/50 rounded-lg p-3"><p className="text-[11px] text-muted-foreground">رقم اللوحة</p><p className="font-bold">{detailItem.plate_number || "-"}</p></div>
                    <div className="bg-muted/50 rounded-lg p-3"><p className="text-[11px] text-muted-foreground">المورد</p><p className="font-bold">{detailItem.vendor}</p></div>
                    <div className="bg-muted/50 rounded-lg p-3"><p className="text-[11px] text-muted-foreground">التاريخ</p><p className="font-bold">{detailItem.invoice_date}</p></div>
                    <div className="bg-muted/50 rounded-lg p-3"><p className="text-[11px] text-muted-foreground">طريقة الدفع</p><p className="font-bold">{detailItem.payment_method || "-"}</p></div>
                    <div className="bg-muted/50 rounded-lg p-3">
                      <p className="text-[11px] text-muted-foreground">الحالة</p>
                      <Badge variant={detailItem.payment_status === "مسددة" ? "default" : "secondary"}>{detailItem.payment_status}</Badge>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-semibold mb-2 text-primary">القطع والمواد</h4>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-right text-xs">القطعة</TableHead>
                          <TableHead className="text-right text-xs">الكمية</TableHead>
                          <TableHead className="text-right text-xs">سعر الوحدة</TableHead>
                          <TableHead className="text-right text-xs">الإجمالي</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(detailItem.parts as any[])?.map((p: any, i: number) => (
                          <TableRow key={i}>
                            <TableCell className="text-xs">{p.name}</TableCell>
                            <TableCell className="text-xs">{p.qty}</TableCell>
                            <TableCell className="text-xs">{p.unit_price?.toLocaleString()} ر.س</TableCell>
                            <TableCell className="text-xs font-bold">{(p.qty * p.unit_price).toLocaleString()} ر.س</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  <div className="border rounded-lg p-3 space-y-1.5 text-sm">
                    <div className="flex justify-between"><span className="text-muted-foreground">المجموع:</span><strong>{detailItem.subtotal?.toLocaleString()} ر.س</strong></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">الضريبة (15%):</span><strong>{detailItem.vat_amount?.toLocaleString()} ر.س</strong></div>
                    <div className="flex justify-between text-lg font-bold text-primary border-t pt-2"><span>الإجمالي:</span><span>{detailItem.grand_total?.toLocaleString()} ر.س</span></div>
                  </div>

                  {/* Cost delta if work order linked */}
                  {detailItem.notes && (
                    <div className="bg-muted/30 rounded-lg p-3 text-sm">
                      <p className="text-[11px] text-muted-foreground mb-1">ملاحظات</p>
                      <p>{detailItem.notes}</p>
                    </div>
                  )}

                  <div className="flex gap-2 pt-2">
                    <Button variant="outline" size="sm" className="flex-1 gap-1" onClick={() => printInvoice(detailItem)}>
                      <Printer className="h-3.5 w-3.5" /> طباعة
                    </Button>
                    {detailItem.payment_status !== "مسددة" && (
                      <Button size="sm" className="flex-1 gap-1" onClick={() => { handleMarkPaid(detailItem); setDetailItem(null); }}>
                        <CheckCircle className="h-3.5 w-3.5" /> تسجيل سداد
                      </Button>
                    )}
                  </div>
                </div>
              </>
            )}
          </SheetContent>
        </Sheet>

        {/* Delete Confirm */}
        <ConfirmDialog
          open={!!deleteItem}
          onOpenChange={() => setDeleteItem(null)}
          title="حذف الفاتورة"
          description={`هل تريد حذف الفاتورة ${deleteItem?.invoice_number}؟ لا يمكن التراجع عن هذا الإجراء.`}
          onConfirm={handleDelete}
        />

        <FleetAIPanel context={aiContext} activeTab="analysis" />
      </div>
    </Layout>
  );
}
