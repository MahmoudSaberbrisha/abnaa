import { useState, useMemo } from "react";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { StatCard } from "@/components/StatCard";
import { RowActionsMenu } from "@/components/RowActionsMenu";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";
import {
  Zap, Droplets, Phone, Wifi, Search, FileText, DollarSign,
  CheckCircle, AlertTriangle, Clock, BarChart3, Send, Ban,
  Sparkles, Loader2, PieChart, TrendingUp, ListChecks, CreditCard, Eye
} from "lucide-react";
import {
  useServiceBills, usePaymentRequests, useCreatePaymentRequest,
  useUpdatePaymentRequest, useUpdateServiceBill,
  type ServiceBill, type ServicePaymentRequest
} from "@/hooks/useServiceBills";
import {
  PieChart as RechartsPie, Pie, Cell, ResponsiveContainer, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from "recharts";

const SERVICE_TYPES = [
  { value: "كهرباء", label: "كهرباء", icon: Zap, color: "hsl(43, 80%, 51%)" },
  { value: "مياه", label: "مياه", icon: Droplets, color: "hsl(210, 80%, 52%)" },
  { value: "اتصالات", label: "اتصالات", icon: Phone, color: "hsl(82, 53%, 49%)" },
  { value: "إنترنت", label: "إنترنت", icon: Wifi, color: "hsl(0, 72%, 55%)" },
];
const COLORS = ["hsl(43, 80%, 51%)", "hsl(210, 80%, 52%)", "hsl(82, 53%, 49%)", "hsl(0, 72%, 55%)", "hsl(270, 50%, 55%)"];

const STATUS_MAP: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  "معلق": { label: "معلق", variant: "secondary" },
  "معتمد": { label: "معتمد", variant: "default" },
  "مرفوض": { label: "مرفوض", variant: "destructive" },
  "مسدد": { label: "مسدد", variant: "default" },
};

export default function ServicePaymentRequests() {
  const { data: bills } = useServiceBills();
  const { data: paymentRequests, isLoading } = usePaymentRequests();
  const createPayment = useCreatePaymentRequest();
  const updatePayment = useUpdatePaymentRequest();
  const updateBill = useUpdateServiceBill();

  const [activeTab, setActiveTab] = useState("requests");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [providerFilter, setProviderFilter] = useState("all");

  // Batch creation
  const [showBatchCreate, setShowBatchCreate] = useState(false);
  const [batchProvider, setBatchProvider] = useState("all");
  const [selectedBillIds, setSelectedBillIds] = useState<string[]>([]);
  const [batchForm, setBatchForm] = useState({ requested_by: "", department: "", notes: "", priority: "عادي" });

  // Detail
  const [showDetail, setShowDetail] = useState(false);
  const [selectedReq, setSelectedReq] = useState<ServicePaymentRequest | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ServicePaymentRequest | null>(null);

  // AI
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState("");
  const [showAI, setShowAI] = useState(false);

  // Unpaid bills (not yet paid)
  const unpaidBills = useMemo(() =>
    (bills || []).filter(b => b.status !== "مسددة" && b.status !== "مدفوع"), [bills]);

  // Unique providers from unpaid bills
  const uniqueProviders = useMemo(() => {
    const s = new Set<string>();
    unpaidBills.forEach(b => s.add(b.provider));
    return Array.from(s);
  }, [unpaidBills]);

  // Bills filtered by batch provider
  const batchFilteredBills = useMemo(() => {
    if (batchProvider === "all") return unpaidBills;
    return unpaidBills.filter(b => b.provider === batchProvider);
  }, [unpaidBills, batchProvider]);

  // Already has payment request
  const billsWithPayment = useMemo(() => {
    const ids = new Set<string>();
    (paymentRequests || []).forEach(pr => ids.add(pr.bill_id));
    return ids;
  }, [paymentRequests]);

  // Available bills for batch (no existing payment request)
  const availableBills = useMemo(() =>
    batchFilteredBills.filter(b => !billsWithPayment.has(b.id)), [batchFilteredBills, billsWithPayment]);

  // Filtered payment requests
  const filtered = useMemo(() =>
    (paymentRequests || []).filter(pr => {
      if (search && !pr.request_number.includes(search) && !pr.requested_by.includes(search) &&
        !((pr.bill as any)?.bill_number || "").includes(search) &&
        !((pr.bill as any)?.provider || "").includes(search)) return false;
      if (statusFilter !== "all" && pr.status !== statusFilter) return false;
      if (providerFilter !== "all" && (pr.bill as any)?.provider !== providerFilter) return false;
      return true;
    }), [paymentRequests, search, statusFilter, providerFilter]);

  // Stats
  const stats = useMemo(() => {
    const all = paymentRequests || [];
    const pending = all.filter(p => p.status === "معلق");
    const approved = all.filter(p => p.status === "معتمد");
    const rejected = all.filter(p => p.status === "مرفوض");
    return {
      total: all.length,
      pending: pending.length,
      pendingAmount: pending.reduce((s, p) => s + p.amount, 0),
      approved: approved.length,
      approvedAmount: approved.reduce((s, p) => s + p.amount, 0),
      rejected: rejected.length,
    };
  }, [paymentRequests]);

  // Charts
  const byProviderChart = useMemo(() => {
    const map: Record<string, number> = {};
    (paymentRequests || []).forEach(pr => {
      const prov = (pr.bill as any)?.provider || "غير محدد";
      map[prov] = (map[prov] || 0) + pr.amount;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [paymentRequests]);

  const byStatusChart = useMemo(() => {
    const map: Record<string, number> = {};
    (paymentRequests || []).forEach(pr => {
      map[pr.status] = (map[pr.status] || 0) + pr.amount;
    });
    return Object.entries(map).map(([name, value], i) => ({
      name, value, color: name === "معتمد" ? "hsl(142, 71%, 45%)" : name === "مرفوض" ? "hsl(0, 72%, 55%)" : "hsl(43, 80%, 51%)",
    }));
  }, [paymentRequests]);

  // Unique providers from payment requests
  const reqProviders = useMemo(() => {
    const s = new Set<string>();
    (paymentRequests || []).forEach(pr => {
      const prov = (pr.bill as any)?.provider;
      if (prov) s.add(prov);
    });
    return Array.from(s);
  }, [paymentRequests]);

  // Toggle bill selection
  const toggleBill = (id: string) => {
    setSelectedBillIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };
  const toggleAll = () => {
    if (selectedBillIds.length === availableBills.length) setSelectedBillIds([]);
    else setSelectedBillIds(availableBills.map(b => b.id));
  };

  const selectedTotal = useMemo(() =>
    availableBills.filter(b => selectedBillIds.includes(b.id)).reduce((s, b) => s + b.total_amount, 0), [availableBills, selectedBillIds]);

  // Batch create payment requests
  const handleBatchCreate = async () => {
    if (selectedBillIds.length === 0 || !batchForm.requested_by) return;
    const selectedBillsList = availableBills.filter(b => selectedBillIds.includes(b.id));
    for (const bill of selectedBillsList) {
      await createPayment.mutateAsync({
        bill_id: bill.id,
        requested_by: batchForm.requested_by,
        department: batchForm.department,
        amount: bill.total_amount,
        priority: batchForm.priority,
        notes: batchForm.notes || `طلب سداد فاتورة ${bill.bill_number}`,
      });
      await updateBill.mutateAsync({ id: bill.id, status: "قيد السداد" } as any);
    }
    toast.success(`تم إنشاء ${selectedBillsList.length} طلب سداد بنجاح`);
    setShowBatchCreate(false);
    setSelectedBillIds([]);
    setBatchForm({ requested_by: "", department: "", notes: "", priority: "عادي" });
    setBatchProvider("all");
  };

  // Approve payment → mark bill as paid
  const handleApprove = (pr: ServicePaymentRequest) => {
    updatePayment.mutate({
      id: pr.id, status: "معتمد",
      approved_by: "المدير", approval_date: new Date().toISOString().split("T")[0],
    });
    if (pr.bill_id) {
      updateBill.mutate({ id: pr.bill_id, status: "مسددة", payment_date: new Date().toISOString().split("T")[0] } as any);
    }
  };

  const handleReject = (pr: ServicePaymentRequest) => {
    updatePayment.mutate({ id: pr.id, status: "مرفوض" });
    if (pr.bill_id) {
      updateBill.mutate({ id: pr.bill_id, status: "جديدة" } as any);
    }
  };

  const handleDeleteReq = () => {
    if (!deleteTarget) return;
    // Can't truly delete from hook, so mark rejected
    updatePayment.mutate({ id: deleteTarget.id, status: "مرفوض" }, {
      onSuccess: () => setDeleteTarget(null),
    });
  };

  // AI
  const handleAI = async () => {
    setAiLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("services-ai", {
        body: {
          type: "analyze_consumption", module: "payment_requests",
          context: { requests: (paymentRequests || []).slice(0, 30).map(p => ({
            request_number: p.request_number, amount: p.amount, status: p.status,
            provider: (p.bill as any)?.provider, service_type: (p.bill as any)?.service_type,
          })), stats },
        },
      });
      if (error) throw error;
      setAiResult(data?.result || data?.analysis || "لا توجد نتائج");
      setShowAI(true);
    } catch {
      toast.error("فشل التحليل الذكي");
    } finally { setAiLoading(false); }
  };

  const getPrintHTML = (pr: ServicePaymentRequest) => {
    const bill = pr.bill as any;
    return `<table style="width:100%;border-collapse:collapse;">
      <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">رقم الطلب</td><td style="padding:8px;border:1px solid #ddd;">${pr.request_number}</td></tr>
      <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">رقم الفاتورة</td><td style="padding:8px;border:1px solid #ddd;">${bill?.bill_number || "-"}</td></tr>
      <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">نوع الخدمة</td><td style="padding:8px;border:1px solid #ddd;">${bill?.service_type || "-"}</td></tr>
      <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">المزود</td><td style="padding:8px;border:1px solid #ddd;">${bill?.provider || "-"}</td></tr>
      <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">المبلغ</td><td style="padding:8px;border:1px solid #ddd;">${pr.amount.toLocaleString("ar-SA")} ر.س</td></tr>
      <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">مقدم الطلب</td><td style="padding:8px;border:1px solid #ddd;">${pr.requested_by}</td></tr>
      <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">الحالة</td><td style="padding:8px;border:1px solid #ddd;">${pr.status}</td></tr>
    </table>`;
  };

  return (
    <Layout title="طلبات السداد">
      <div dir="rtl" className="space-y-4">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">طلبات السداد</h1>
            <p className="text-muted-foreground text-sm">إدارة طلبات سداد فواتير الخدمات - تحديد ومراجعة واعتماد</p>
          </div>
          <Button onClick={() => setShowBatchCreate(true)} className="gap-2 bg-gradient-to-l from-primary to-secondary hover:opacity-90 text-primary-foreground">
            <Send className="h-4 w-4" /> إنشاء طلب سداد مجمّع
          </Button>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="إجمالي الطلبات" subtitle="جميع الطلبات" value={stats.total} icon={FileText} variant="violet" unit="طلب" />
          <StatCard title="طلبات معلقة" subtitle="بانتظار الاعتماد" value={stats.pending} icon={Clock} variant="amber" unit="طلب" />
          <StatCard title="مبالغ معلقة" subtitle="قيد الاعتماد" value={stats.pendingAmount.toLocaleString("ar-SA")} icon={DollarSign} variant="rose" unit="ر.س" />
          <StatCard title="طلبات معتمدة" subtitle="تم السداد" value={stats.approved} icon={CheckCircle} variant="sky" unit="طلب" />
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
          <TabsList className="w-full grid grid-cols-2 h-12 p-1 bg-background/60 backdrop-blur-sm border shadow-sm rounded-xl">
            <TabsTrigger value="requests" className="flex items-center gap-2 rounded-lg text-sm font-semibold transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md hover:scale-[1.02]">
              <ListChecks className="h-4 w-4" /> طلبات السداد
            </TabsTrigger>
            <TabsTrigger value="stats" className="flex items-center gap-2 rounded-lg text-sm font-semibold transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md hover:scale-[1.02]">
              <BarChart3 className="h-4 w-4" /> الإحصائيات والتحليل الذكي
            </TabsTrigger>
          </TabsList>

          {/* Requests Tab */}
          <TabsContent value="requests" className="mt-4 space-y-4">
            <div className="flex gap-2 flex-wrap">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث بالرقم أو المزود أو مقدم الطلب..." value={search} onChange={e => setSearch(e.target.value)} className="ps-9" />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[130px]"><SelectValue placeholder="الحالة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">الكل</SelectItem>
                  <SelectItem value="معلق">معلق</SelectItem>
                  <SelectItem value="معتمد">معتمد</SelectItem>
                  <SelectItem value="مرفوض">مرفوض</SelectItem>
                </SelectContent>
              </Select>
              <Select value={providerFilter} onValueChange={setProviderFilter}>
                <SelectTrigger className="w-[160px]"><SelectValue placeholder="المزود" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع المزودين</SelectItem>
                  {reqProviders.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>رقم الطلب</TableHead>
                      <TableHead>رقم الفاتورة</TableHead>
                      <TableHead>نوع الخدمة</TableHead>
                      <TableHead>المزود</TableHead>
                      <TableHead>مقدم الطلب</TableHead>
                      <TableHead>المبلغ</TableHead>
                      <TableHead>الأولوية</TableHead>
                      <TableHead>الحالة</TableHead>
                      <TableHead>التاريخ</TableHead>
                      <TableHead>إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      <TableRow><TableCell colSpan={10} className="text-center py-8">جاري التحميل...</TableCell></TableRow>
                    ) : filtered.length === 0 ? (
                      <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">لا توجد طلبات سداد</TableCell></TableRow>
                    ) : (
                      filtered.map(pr => {
                        const bill = pr.bill as any;
                        const st = SERVICE_TYPES.find(t => t.value === bill?.service_type);
                        const Icon = st?.icon || FileText;
                        return (
                          <TableRow key={pr.id} className="cursor-pointer hover:bg-muted/50" onClick={() => { setSelectedReq(pr); setShowDetail(true); }}>
                            <TableCell className="font-mono text-xs">{pr.request_number}</TableCell>
                            <TableCell className="font-mono text-xs">{bill?.bill_number || "-"}</TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1.5">
                                <Icon className="h-4 w-4" style={{ color: st?.color }} />
                                {bill?.service_type || "-"}
                              </div>
                            </TableCell>
                            <TableCell>{bill?.provider || "-"}</TableCell>
                            <TableCell>{pr.requested_by}</TableCell>
                            <TableCell className="font-bold">{pr.amount.toLocaleString("ar-SA")} ر.س</TableCell>
                            <TableCell>
                              <Badge variant={pr.priority === "عاجل" ? "destructive" : "outline"}>{pr.priority || "عادي"}</Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant={STATUS_MAP[pr.status]?.variant || "outline"}>{pr.status}</Badge>
                            </TableCell>
                            <TableCell className="text-xs">{pr.created_at?.split("T")[0]}</TableCell>
                            <TableCell onClick={e => e.stopPropagation()}>
                              <RowActionsMenu
                                onView={() => { setSelectedReq(pr); setShowDetail(true); }}
                                onDelete={pr.status === "معلق" ? () => setDeleteTarget(pr) : undefined}
                                hide={["edit", "attachments"]}
                                extraActions={pr.status === "معلق" ? [
                                  { label: "اعتماد السداد", icon: <CheckCircle className="h-4 w-4" />, onClick: () => handleApprove(pr) },
                                  { label: "رفض الطلب", icon: <Ban className="h-4 w-4" />, onClick: () => handleReject(pr) },
                                ] : []}
                                printConfig={{
                                  title: "طلب سداد",
                                  formCode: pr.request_number,
                                  getContentHTML: () => getPrintHTML(pr),
                                }}
                              />
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Stats Tab */}
          <TabsContent value="stats" className="mt-4 space-y-6">
            <div className="flex justify-end">
              <Button onClick={handleAI} disabled={aiLoading} className="gap-2 bg-gradient-to-l from-primary to-secondary hover:opacity-90 text-primary-foreground">
                {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                تحليل ذكي لطلبات السداد
              </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2"><PieChart className="h-4 w-4 text-primary" /> توزيع المبالغ حسب الحالة</CardTitle>
                </CardHeader>
                <CardContent>
                  {byStatusChart.length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <RechartsPie>
                        <Pie data={byStatusChart} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                          {byStatusChart.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                        </Pie>
                        <Tooltip formatter={(v: number) => `${v.toLocaleString("ar-SA")} ر.س`} />
                        <Legend />
                      </RechartsPie>
                    </ResponsiveContainer>
                  ) : <p className="text-center text-muted-foreground py-12">لا توجد بيانات</p>}
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2"><TrendingUp className="h-4 w-4 text-primary" /> المبالغ حسب المزود</CardTitle>
                </CardHeader>
                <CardContent>
                  {byProviderChart.length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={byProviderChart} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" tickFormatter={v => v.toLocaleString("ar-SA")} />
                        <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 11 }} />
                        <Tooltip formatter={(v: number) => `${v.toLocaleString("ar-SA")} ر.س`} />
                        <Bar dataKey="value" fill="hsl(43, 80%, 51%)" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : <p className="text-center text-muted-foreground py-12">لا توجد بيانات</p>}
                </CardContent>
              </Card>
            </div>

            {/* Summary cards per service type */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {SERVICE_TYPES.map(st => {
                const typeReqs = (paymentRequests || []).filter(p => (p.bill as any)?.service_type === st.value);
                const total = typeReqs.reduce((s, p) => s + p.amount, 0);
                const Icon = st.icon;
                return (
                  <Card key={st.value} className="border-s-4" style={{ borderColor: st.color }}>
                    <CardContent className="p-4 flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: st.color + "20" }}>
                        <Icon className="h-5 w-5" style={{ color: st.color }} />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">{st.label}</p>
                        <p className="font-bold text-lg">{total.toLocaleString("ar-SA")} <span className="text-xs font-normal">ر.س</span></p>
                        <p className="text-[10px] text-muted-foreground">{typeReqs.length} طلب</p>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>
        </Tabs>

        {/* ========== Batch Create Dialog ========== */}
        <Dialog open={showBatchCreate} onOpenChange={v => { if (!v) { setSelectedBillIds([]); setBatchProvider("all"); } setShowBatchCreate(v); }}>
          <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-0 gap-0">
            <DialogHeader className="shrink-0">
              <DialogTitle className="text-center bg-gradient-to-l from-primary via-primary-dark to-secondary text-primary-foreground py-3 rounded-t-lg text-base font-bold">
                إنشاء طلبات سداد مجمّعة
              </DialogTitle>
            </DialogHeader>
            <div className="flex-1 overflow-hidden px-6 pt-4 pb-2" dir="rtl">
              <div className="space-y-4">
                {/* Provider filter */}
                <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
                  <p className="text-sm font-semibold text-primary mb-3 flex items-center gap-2">
                    <Send className="h-4 w-4" /> 1. اختيار مزود الخدمة وتحديد الفواتير
                  </p>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <Label className="text-xs">مزود الخدمة</Label>
                      <Select value={batchProvider} onValueChange={v => { setBatchProvider(v); setSelectedBillIds([]); }}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">جميع المزودين</SelectItem>
                          {uniqueProviders.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-xs">مقدم الطلب *</Label>
                      <Input value={batchForm.requested_by} onChange={e => setBatchForm(p => ({ ...p, requested_by: e.target.value }))} placeholder="اسم مقدم الطلب" />
                    </div>
                    <div>
                      <Label className="text-xs">القسم</Label>
                      <Input value={batchForm.department} onChange={e => setBatchForm(p => ({ ...p, department: e.target.value }))} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 mt-3">
                    <div>
                      <Label className="text-xs">الأولوية</Label>
                      <Select value={batchForm.priority} onValueChange={v => setBatchForm(p => ({ ...p, priority: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="عادي">عادي</SelectItem>
                          <SelectItem value="عاجل">عاجل</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-xs">ملاحظات</Label>
                      <Input value={batchForm.notes} onChange={e => setBatchForm(p => ({ ...p, notes: e.target.value }))} placeholder="ملاحظات اختيارية..." />
                    </div>
                  </div>
                </div>

                {/* Bills selection table */}
                <div className="border rounded-lg">
                  <div className="flex items-center justify-between bg-muted/50 p-3 rounded-t-lg">
                    <p className="text-sm font-semibold flex items-center gap-2">
                      <ListChecks className="h-4 w-4 text-primary" />
                      الفواتير المتاحة ({availableBills.length})
                    </p>
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="font-bold">{selectedBillIds.length} محدد</Badge>
                      <Badge className="bg-primary/10 text-primary font-bold">{selectedTotal.toLocaleString("ar-SA")} ر.س</Badge>
                    </div>
                  </div>
                  <ScrollArea className="max-h-[300px]" dir="ltr">
                    <Table dir="rtl">
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-[40px]">
                            <Checkbox checked={selectedBillIds.length === availableBills.length && availableBills.length > 0} onCheckedChange={toggleAll} />
                          </TableHead>
                          <TableHead>رقم الفاتورة</TableHead>
                          <TableHead>نوع الخدمة</TableHead>
                          <TableHead>المزود</TableHead>
                          <TableHead>المرفق</TableHead>
                          <TableHead>تاريخ الاستحقاق</TableHead>
                          <TableHead>المبلغ</TableHead>
                          <TableHead>الحالة</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {availableBills.length === 0 ? (
                          <TableRow><TableCell colSpan={8} className="text-center py-6 text-muted-foreground">لا توجد فواتير متاحة للسداد</TableCell></TableRow>
                        ) : (
                          availableBills.map(bill => {
                            const st = SERVICE_TYPES.find(t => t.value === bill.service_type);
                            const Icon = st?.icon || FileText;
                            const isOverdue = bill.due_date && new Date(bill.due_date) < new Date();
                            return (
                              <TableRow key={bill.id} className={`cursor-pointer hover:bg-muted/50 ${selectedBillIds.includes(bill.id) ? "bg-primary/5" : ""}`} onClick={() => toggleBill(bill.id)}>
                                <TableCell><Checkbox checked={selectedBillIds.includes(bill.id)} onCheckedChange={() => toggleBill(bill.id)} /></TableCell>
                                <TableCell className="font-mono text-xs">{bill.bill_number}</TableCell>
                                <TableCell>
                                  <div className="flex items-center gap-1.5">
                                    <Icon className="h-4 w-4" style={{ color: st?.color }} />
                                    {bill.service_type}
                                  </div>
                                </TableCell>
                                <TableCell>{bill.provider}</TableCell>
                                <TableCell>{bill.facility}</TableCell>
                                <TableCell className={`text-xs ${isOverdue ? "text-destructive font-bold" : ""}`}>{bill.due_date || "-"}</TableCell>
                                <TableCell className="font-bold">{bill.total_amount.toLocaleString("ar-SA")} ر.س</TableCell>
                                <TableCell><Badge variant={isOverdue ? "destructive" : "outline"}>{isOverdue ? "متأخرة" : bill.status}</Badge></TableCell>
                              </TableRow>
                            );
                          })
                        )}
                      </TableBody>
                    </Table>
                  </ScrollArea>
                </div>
              </div>
            </div>
            <DialogFooter className="shrink-0 border-t px-6 py-3">
              <Button variant="outline" onClick={() => { setShowBatchCreate(false); setSelectedBillIds([]); }}>إلغاء</Button>
              <Button
                onClick={handleBatchCreate}
                disabled={selectedBillIds.length === 0 || !batchForm.requested_by || createPayment.isPending}
                className="gap-2 bg-gradient-to-l from-primary to-secondary hover:opacity-90 text-primary-foreground"
              >
                {createPayment.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                إرسال {selectedBillIds.length} فاتورة للسداد ({selectedTotal.toLocaleString("ar-SA")} ر.س)
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ========== Detail Sheet ========== */}
        <Sheet open={showDetail} onOpenChange={setShowDetail}>
          <SheetContent side="left" className="w-full sm:max-w-lg overflow-y-auto">
            <SheetHeader>
              <SheetTitle className="text-right">تفاصيل طلب السداد</SheetTitle>
            </SheetHeader>
            {selectedReq && (() => {
              const bill = selectedReq.bill as any;
              const st = SERVICE_TYPES.find(t => t.value === bill?.service_type);
              const Icon = st?.icon || FileText;
              return (
                <div className="space-y-6 mt-4" dir="rtl">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: (st?.color || "hsl(0,0%,50%)") + "20" }}>
                      <Icon className="h-6 w-6" style={{ color: st?.color }} />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg">{selectedReq.request_number}</h3>
                      <p className="text-sm text-muted-foreground">{bill?.service_type} - {bill?.provider}</p>
                    </div>
                    <Badge className="ms-auto" variant={STATUS_MAP[selectedReq.status]?.variant || "outline"}>{selectedReq.status}</Badge>
                  </div>

                  {/* Workflow Map */}
                  <div className="flex items-center gap-2 text-xs overflow-x-auto pb-2">
                    {["إنشاء الطلب", "مراجعة", "اعتماد", "تنفيذ السداد"].map((step, i) => {
                      const activeIdx = selectedReq.status === "معلق" ? 1 : selectedReq.status === "معتمد" ? 3 : selectedReq.status === "مرفوض" ? -1 : 0;
                      const isActive = i <= activeIdx;
                      const isRejected = selectedReq.status === "مرفوض" && i === 1;
                      return (
                        <div key={step} className="flex items-center gap-2">
                          <div className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap ${isRejected ? "bg-destructive/10 text-destructive" : isActive ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                            {step}
                          </div>
                          {i < 3 && <div className={`w-6 h-0.5 ${isActive && !isRejected ? "bg-primary" : "bg-muted"}`} />}
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="bg-muted/50 rounded-lg p-3"><p className="text-muted-foreground text-xs">رقم الفاتورة</p><p className="font-mono font-bold">{bill?.bill_number || "-"}</p></div>
                    <div className="bg-muted/50 rounded-lg p-3"><p className="text-muted-foreground text-xs">المبلغ</p><p className="font-bold text-lg">{selectedReq.amount.toLocaleString("ar-SA")} ر.س</p></div>
                    <div className="bg-muted/50 rounded-lg p-3"><p className="text-muted-foreground text-xs">مقدم الطلب</p><p className="font-bold">{selectedReq.requested_by}</p></div>
                    <div className="bg-muted/50 rounded-lg p-3"><p className="text-muted-foreground text-xs">القسم</p><p className="font-bold">{selectedReq.department || "-"}</p></div>
                    <div className="bg-muted/50 rounded-lg p-3"><p className="text-muted-foreground text-xs">الأولوية</p><Badge variant={selectedReq.priority === "عاجل" ? "destructive" : "outline"}>{selectedReq.priority || "عادي"}</Badge></div>
                    <div className="bg-muted/50 rounded-lg p-3"><p className="text-muted-foreground text-xs">تاريخ الإنشاء</p><p className="font-bold">{selectedReq.created_at?.split("T")[0]}</p></div>
                    {selectedReq.approved_by && (
                      <div className="bg-muted/50 rounded-lg p-3"><p className="text-muted-foreground text-xs">المعتمد</p><p className="font-bold">{selectedReq.approved_by}</p></div>
                    )}
                    {selectedReq.approval_date && (
                      <div className="bg-muted/50 rounded-lg p-3"><p className="text-muted-foreground text-xs">تاريخ الاعتماد</p><p className="font-bold">{selectedReq.approval_date}</p></div>
                    )}
                  </div>

                  {bill && (
                    <Card className="border-primary/20">
                      <CardHeader className="pb-2"><CardTitle className="text-sm">بيانات الفاتورة</CardTitle></CardHeader>
                      <CardContent className="text-sm space-y-1">
                        <p><span className="text-muted-foreground">رقم الحساب:</span> {bill.account_number || "-"}</p>
                        <p><span className="text-muted-foreground">المرفق:</span> {bill.facility}</p>
                        <p><span className="text-muted-foreground">تاريخ الفاتورة:</span> {bill.bill_date}</p>
                        <p><span className="text-muted-foreground">تاريخ الاستحقاق:</span> {bill.due_date || "-"}</p>
                        {bill.consumption && <p><span className="text-muted-foreground">الاستهلاك:</span> {bill.consumption} {bill.consumption_unit || ""}</p>}
                      </CardContent>
                    </Card>
                  )}

                  {selectedReq.notes && (
                    <div className="bg-muted/50 rounded-lg p-3"><p className="text-muted-foreground text-xs mb-1">ملاحظات</p><p className="text-sm">{selectedReq.notes}</p></div>
                  )}

                  {selectedReq.status === "معلق" && (
                    <div className="flex gap-2">
                      <Button onClick={() => { handleApprove(selectedReq); setShowDetail(false); }} className="flex-1 gap-2 bg-gradient-to-l from-primary to-secondary hover:opacity-90 text-primary-foreground">
                        <CheckCircle className="h-4 w-4" /> اعتماد السداد
                      </Button>
                      <Button variant="destructive" onClick={() => { handleReject(selectedReq); setShowDetail(false); }} className="flex-1 gap-2">
                        <Ban className="h-4 w-4" /> رفض
                      </Button>
                    </div>
                  )}
                </div>
              );
            })()}
          </SheetContent>
        </Sheet>

        {/* Delete Confirm */}
        <ConfirmDialog
          open={!!deleteTarget}
          onOpenChange={() => setDeleteTarget(null)}
          title="حذف طلب السداد"
          description={`هل أنت متأكد من حذف طلب السداد ${deleteTarget?.request_number}؟`}
          onConfirm={handleDeleteReq}
        />

        {/* AI Sheet */}
        <Dialog open={showAI} onOpenChange={setShowAI}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-primary" /> تحليل الذكاء الاصطناعي</DialogTitle>
            </DialogHeader>
            <div className="min-h-[100px]">
              <p className="whitespace-pre-wrap text-sm leading-relaxed">{aiResult}</p>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
}
