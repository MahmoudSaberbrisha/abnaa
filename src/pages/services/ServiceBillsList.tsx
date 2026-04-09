import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FormTabs } from "@/components/ui/form-tabs";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { StatCard } from "@/components/StatCard";
import { RowActionsMenu } from "@/components/RowActionsMenu";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { AIResultSheet } from "@/components/events/AIResultSheet";
import AttachmentManager, { type AttachmentInfo } from "@/components/facilities/AttachmentManager";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";
import {
  Zap, Droplets, Phone, Wifi, Plus, Search, FileText, DollarSign,
  CheckCircle, AlertTriangle, Clock, BarChart3, Paperclip, Send,
  Sparkles, Loader2, Edit, PieChart, TrendingUp, LinkIcon
} from "lucide-react";
import {
  useServiceBills, useCreateServiceBill, useUpdateServiceBill, useDeleteServiceBill,
  useCreatePaymentRequest, useServiceBillsStats, type ServiceBill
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

const COLORS = ["hsl(43, 80%, 51%)", "hsl(210, 80%, 52%)", "hsl(82, 53%, 49%)", "hsl(0, 72%, 55%)"];

const STATUS_MAP: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  "جديد": { label: "جديد", variant: "outline" },
  "جديدة": { label: "جديدة", variant: "outline" },
  "قيد السداد": { label: "قيد السداد", variant: "secondary" },
  "مستحقة": { label: "مستحقة", variant: "secondary" },
  "متأخرة": { label: "متأخرة", variant: "destructive" },
  "مدفوع": { label: "مدفوع", variant: "default" },
  "مسددة": { label: "مسددة", variant: "default" },
};

interface Subscription {
  key: string;
  service_type: string;
  provider: string;
  account_number: string;
  subscriber_name: string;
  meter_number: string;
  facility: string;
  cost_center: string;
  accounting_account_number: string;
  accounting_account_name: string;
  subscription_status: string;
}

const emptyBill = {
  service_type: "كهرباء", provider: "", account_number: "", facility: "",
  bill_date: new Date().toISOString().split("T")[0], due_date: "",
  billing_period_start: "", billing_period_end: "",
  amount: 0, previous_reading: 0, current_reading: 0, consumption: 0,
  consumption_unit: "كيلوواط/ساعة", notes: "",
  subscriber_name: "", meter_number: "", cost_center: "", alert_date: "",
  accounting_account_number: "", accounting_account_name: "", subscription_status: "نشط",
};

export default function ServiceBillsList() {
  const { data: bills, isLoading } = useServiceBills();
  const createBill = useCreateServiceBill();
  const updateBill = useUpdateServiceBill();
  const deleteBill = useDeleteServiceBill();
  const createPaymentReq = useCreatePaymentRequest();
  const stats = useServiceBillsStats();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("bills");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showAddBill, setShowAddBill] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [selectedBill, setSelectedBill] = useState<ServiceBill | null>(null);
  const [editBill, setEditBill] = useState<ServiceBill | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ServiceBill | null>(null);
  const [attachmentBill, setAttachmentBill] = useState<ServiceBill | null>(null);

  // AI
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState("");
  const [showAI, setShowAI] = useState(false);

  const [newBill, setNewBill] = useState({ ...emptyBill });
  const [newBillAttachments, setNewBillAttachments] = useState<AttachmentInfo[]>([]);
  const [selectedProvider, setSelectedProvider] = useState("");
  const [selectedSubscription, setSelectedSubscription] = useState("");

  const resetForm = () => {
    setNewBill({ ...emptyBill });
    setNewBillAttachments([]);
    setSelectedProvider("");
    setSelectedSubscription("");
  };

  // Build subscriptions from all bills (unique provider+account+service_type)
  const subscriptions = useMemo(() => {
    const map = new Map<string, Subscription>();
    (bills || []).forEach(b => {
      const key = `${b.service_type}||${b.provider}||${b.account_number || ""}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          service_type: b.service_type,
          provider: b.provider,
          account_number: b.account_number || "",
          subscriber_name: b.subscriber_name || "",
          meter_number: b.meter_number || "",
          facility: b.facility,
          cost_center: b.cost_center || "",
          accounting_account_number: b.accounting_account_number || "",
          accounting_account_name: b.accounting_account_name || "",
          subscription_status: b.subscription_status || "نشط",
        });
      }
    });
    return Array.from(map.values());
  }, [bills]);

  // Unique providers list
  const uniqueProviders = useMemo(() => {
    const providers = new Set<string>();
    subscriptions.forEach(s => { if (s.provider) providers.add(s.provider); });
    return Array.from(providers);
  }, [subscriptions]);

  // Subscriptions filtered by selected provider
  const filteredSubscriptions = useMemo(() => {
    if (!selectedProvider) return [];
    return subscriptions.filter(s => s.provider === selectedProvider);
  }, [subscriptions, selectedProvider]);

  // When provider is selected
  const handleProviderSelect = (provider: string) => {
    setSelectedProvider(provider);
    setSelectedSubscription("");
    // Reset subscription-specific fields but keep provider
    setNewBill(prev => ({ ...emptyBill, provider }));
  };

  // When subscription is selected, auto-fill
  const handleSubscriptionSelect = (subKey: string) => {
    setSelectedSubscription(subKey);
    if (subKey === "new") {
      setNewBill(prev => ({ ...emptyBill, provider: selectedProvider }));
      return;
    }
    const sub = subscriptions.find(s => s.key === subKey);
    if (!sub) return;
    const units: Record<string, string> = { "كهرباء": "كيلوواط/ساعة", "مياه": "متر مكعب", "اتصالات": "دقيقة", "إنترنت": "جيجابايت" };
    setNewBill(prev => ({
      ...prev,
      service_type: sub.service_type,
      provider: sub.provider,
      account_number: sub.account_number,
      subscriber_name: sub.subscriber_name,
      meter_number: sub.meter_number,
      facility: sub.facility,
      cost_center: sub.cost_center,
      accounting_account_number: sub.accounting_account_number,
      accounting_account_name: sub.accounting_account_name,
      subscription_status: sub.subscription_status,
      consumption_unit: units[sub.service_type] || "",
    }));
  };

  // Filter: unpaid bills only
  const unpaidBills = useMemo(() =>
    (bills || []).filter(b => b.status !== "مدفوع" && b.status !== "مسددة")
  , [bills]);

  const filteredBills = useMemo(() =>
    unpaidBills.filter(b => {
      if (search && !b.bill_number.includes(search) && !b.provider.includes(search) && !b.facility.includes(search) && !(b.account_number || "").includes(search)) return false;
      if (typeFilter !== "all" && b.service_type !== typeFilter) return false;
      if (statusFilter !== "all" && b.status !== statusFilter) return false;
      return true;
    })
  , [unpaidBills, search, typeFilter, statusFilter]);

  // Stats
  const unpaidStats = useMemo(() => {
    const overdue = unpaidBills.filter(b => b.due_date && new Date(b.due_date) < new Date());
    return {
      total: unpaidBills.length,
      totalAmount: unpaidBills.reduce((s, b) => s + (b.total_amount || 0), 0),
      overdue: overdue.length,
      overdueAmount: overdue.reduce((s, b) => s + (b.total_amount || 0), 0),
    };
  }, [unpaidBills]);

  // Charts
  const byTypeChart = useMemo(() => {
    const map: Record<string, number> = {};
    unpaidBills.forEach(b => { map[b.service_type] = (map[b.service_type] || 0) + (b.total_amount || 0); });
    return Object.entries(map).map(([name, value]) => ({
      name, value,
      color: SERVICE_TYPES.find(t => t.value === name)?.color || COLORS[0],
    }));
  }, [unpaidBills]);

  const byProviderChart = useMemo(() => {
    const map: Record<string, number> = {};
    unpaidBills.forEach(b => { map[b.provider] = (map[b.provider] || 0) + (b.total_amount || 0); });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [unpaidBills]);

  const handleAddBill = () => {
    const consumption = newBill.current_reading - newBill.previous_reading;
    createBill.mutate(
      { ...newBill, consumption: consumption > 0 ? consumption : newBill.consumption },
      {
        onSuccess: (data) => {
          // If we have attachments, update the bill with them
          if (newBillAttachments.length > 0 && data?.id) {
            updateBill.mutate({ id: data.id, attachments: newBillAttachments as any });
          }
          setShowAddBill(false);
          resetForm();
        }
      }
    );
  };

  const handleEditSave = () => {
    if (!editBill) return;
    updateBill.mutate({
      id: editBill.id, provider: editBill.provider, facility: editBill.facility,
      amount: editBill.amount, notes: editBill.notes, due_date: editBill.due_date,
    }, { onSuccess: () => setEditBill(null) });
  };

  const handleMarkPaid = (bill: ServiceBill) => {
    updateBill.mutate({ id: bill.id, status: "مدفوع", payment_date: new Date().toISOString().split("T")[0] });
  };

  const handleSendToPayment = (bill: ServiceBill) => {
    createPaymentReq.mutate({
      bill_id: bill.id,
      requested_by: "النظام",
      amount: bill.total_amount,
      priority: "عادي",
      notes: `طلب سداد فاتورة ${bill.bill_number} - ${bill.service_type} - ${bill.provider}`,
    }, {
      onSuccess: () => {
        updateBill.mutate({ id: bill.id, status: "قيد السداد" });
        toast.success("تم إرسال الفاتورة لطلب السداد");
      },
    });
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    deleteBill.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) });
  };

  const handleAttachmentsChange = (atts: AttachmentInfo[]) => {
    if (!attachmentBill) return;
    updateBill.mutate({ id: attachmentBill.id, attachments: atts as any }, {
      onSuccess: () => setAttachmentBill(prev => prev ? { ...prev, attachments: atts } as any : null),
    });
  };

  // AI
  const handleAIAnalysis = async () => {
    setAiLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("services-ai", {
        body: {
          type: "analyze_consumption", module: "service_bills",
          context: {
            bills: unpaidBills.map(b => ({
              bill_number: b.bill_number, service_type: b.service_type, provider: b.provider,
              amount: b.amount, total_amount: b.total_amount, consumption: b.consumption,
              bill_date: b.bill_date, due_date: b.due_date, status: b.status,
            })),
            stats: unpaidStats,
          }
        }
      });
      if (error) throw error;
      setAiResult(data?.result || data?.analysis || "لا توجد نتائج");
      setShowAI(true);
    } catch (e: any) {
      toast.error("فشل التحليل الذكي", { description: e.message });
    } finally {
      setAiLoading(false);
    }
  };

  const getBillPrintHTML = (bill: ServiceBill) => `
    <table style="width:100%;border-collapse:collapse;">
      <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">رقم الفاتورة</td><td style="padding:8px;border:1px solid #ddd;">${bill.bill_number}</td></tr>
      <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">نوع الخدمة</td><td style="padding:8px;border:1px solid #ddd;">${bill.service_type}</td></tr>
      <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">المزود</td><td style="padding:8px;border:1px solid #ddd;">${bill.provider}</td></tr>
      <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">رقم الحساب</td><td style="padding:8px;border:1px solid #ddd;">${bill.account_number || '-'}</td></tr>
      <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">المرفق</td><td style="padding:8px;border:1px solid #ddd;">${bill.facility}</td></tr>
      <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">تاريخ الفاتورة</td><td style="padding:8px;border:1px solid #ddd;">${bill.bill_date}</td></tr>
      <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">تاريخ الاستحقاق</td><td style="padding:8px;border:1px solid #ddd;">${bill.due_date || '-'}</td></tr>
      <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">المبلغ</td><td style="padding:8px;border:1px solid #ddd;">${bill.amount.toLocaleString("ar-SA")} ر.س</td></tr>
      <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">الضريبة</td><td style="padding:8px;border:1px solid #ddd;">${bill.vat_amount.toLocaleString("ar-SA")} ر.س</td></tr>
      <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">الإجمالي</td><td style="padding:8px;border:1px solid #ddd;">${bill.total_amount.toLocaleString("ar-SA")} ر.س</td></tr>
      ${bill.consumption ? `<tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">الاستهلاك</td><td style="padding:8px;border:1px solid #ddd;">${bill.consumption} ${bill.consumption_unit || ''}</td></tr>` : ''}
      <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">الحالة</td><td style="padding:8px;border:1px solid #ddd;">${bill.status}</td></tr>
    </table>`;

  return (
    <Layout title="الفواتير الصادرة">
      <div dir="rtl" className="space-y-4">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">الفواتير الصادرة</h1>
            <p className="text-muted-foreground text-sm">سجل جميع فواتير الخدمات غير المسددة</p>
          </div>
          <Button onClick={() => setShowAddBill(true)} className="gap-2 bg-gradient-to-l from-primary to-secondary hover:opacity-90 text-primary-foreground">
            <Plus className="h-4 w-4" /> إضافة فاتورة
          </Button>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="الفواتير غير المسددة" subtitle="فواتير معلقة" value={unpaidStats.total} icon={FileText} variant="violet" unit="فاتورة" />
          <StatCard title="إجمالي المستحق" subtitle="المبالغ المطلوبة" value={unpaidStats.totalAmount.toLocaleString("ar-SA")} icon={DollarSign} variant="amber" unit="ر.س" />
          <StatCard title="فواتير متأخرة" subtitle="تجاوزت الاستحقاق" value={unpaidStats.overdue} icon={AlertTriangle} variant="rose" unit="فاتورة" />
          <StatCard title="مبالغ متأخرة" subtitle="تحتاج سداد عاجل" value={unpaidStats.overdueAmount.toLocaleString("ar-SA")} icon={Clock} variant="sky" unit="ر.س" />
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
          <TabsList className="w-full grid grid-cols-2 h-12 p-1 bg-background/60 backdrop-blur-sm border shadow-sm rounded-xl">
            <TabsTrigger value="bills" className="flex items-center gap-2 rounded-lg text-sm font-semibold transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md hover:scale-[1.02]">
              <FileText className="h-4 w-4" /> الفواتير
            </TabsTrigger>
            <TabsTrigger value="stats" className="flex items-center gap-2 rounded-lg text-sm font-semibold transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md hover:scale-[1.02]">
              <BarChart3 className="h-4 w-4" /> الإحصائيات والتحليل الذكي
            </TabsTrigger>
          </TabsList>

          {/* Bills Tab */}
          <TabsContent value="bills" className="mt-4 space-y-4">
            <div className="flex gap-2 flex-wrap">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث بالرقم أو المزود أو المرفق..." value={search} onChange={e => setSearch(e.target.value)} className="ps-9" />
              </div>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-[140px]"><SelectValue placeholder="نوع الخدمة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">الكل</SelectItem>
                  {SERVICE_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[130px]"><SelectValue placeholder="الحالة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">الكل</SelectItem>
                  <SelectItem value="جديد">جديد</SelectItem>
                  <SelectItem value="قيد السداد">قيد السداد</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>رقم الفاتورة</TableHead>
                      <TableHead>نوع الخدمة</TableHead>
                      <TableHead>المزود</TableHead>
                      <TableHead>رقم الحساب</TableHead>
                      <TableHead>المرفق</TableHead>
                      <TableHead>تاريخ الفاتورة</TableHead>
                      <TableHead>تاريخ الاستحقاق</TableHead>
                      <TableHead>المبلغ</TableHead>
                      <TableHead>الحالة</TableHead>
                      <TableHead>إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      <TableRow><TableCell colSpan={10} className="text-center py-8">جاري التحميل...</TableCell></TableRow>
                    ) : filteredBills.length === 0 ? (
                      <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">لا توجد فواتير غير مسددة</TableCell></TableRow>
                    ) : (
                      filteredBills.map(bill => {
                        const st = SERVICE_TYPES.find(t => t.value === bill.service_type);
                        const Icon = st?.icon || FileText;
                        const isOverdue = bill.due_date && new Date(bill.due_date) < new Date();
                        const attCount = Array.isArray(bill.attachments) ? bill.attachments.length : 0;
                        return (
                          <TableRow key={bill.id} className={`cursor-pointer hover:bg-muted/50 ${isOverdue ? "bg-destructive/5" : ""}`} onClick={() => { setSelectedBill(bill); setShowDetail(true); }}>
                            <TableCell className="font-mono text-xs">{bill.bill_number}</TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1.5">
                                <Icon className="h-4 w-4" style={{ color: st?.color }} />
                                {bill.service_type}
                              </div>
                            </TableCell>
                            <TableCell>{bill.provider}</TableCell>
                            <TableCell className="font-mono text-xs">{bill.account_number || "-"}</TableCell>
                            <TableCell>{bill.facility}</TableCell>
                            <TableCell className="text-xs">{bill.bill_date}</TableCell>
                            <TableCell className={`text-xs ${isOverdue ? "text-destructive font-bold" : ""}`}>{bill.due_date || "-"}</TableCell>
                            <TableCell className="font-bold">
                              <div className="flex items-center gap-1">
                                {bill.total_amount.toLocaleString("ar-SA")} ر.س
                                {attCount > 0 && <Paperclip className="h-3 w-3 text-muted-foreground" />}
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant={isOverdue ? "destructive" : (STATUS_MAP[bill.status]?.variant || "outline")}>
                                {isOverdue ? "متأخرة" : bill.status}
                              </Badge>
                            </TableCell>
                            <TableCell onClick={e => e.stopPropagation()}>
                              <RowActionsMenu
                                onView={() => { setSelectedBill(bill); setShowDetail(true); }}
                                onEdit={() => setEditBill({ ...bill })}
                                onDelete={() => setDeleteTarget(bill)}
                                onAttachments={() => setAttachmentBill(bill)}
                                extraActions={[
                                  { label: "إرسال لطلب السداد", icon: <Send className="h-4 w-4" />, onClick: () => handleSendToPayment(bill) },
                                  { label: "تسجيل السداد", icon: <CheckCircle className="h-4 w-4" />, onClick: () => handleMarkPaid(bill) },
                                ]}
                                printConfig={{
                                  title: "فاتورة خدمة",
                                  formCode: bill.bill_number,
                                  getContentHTML: () => getBillPrintHTML(bill),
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

          {/* Stats & AI Tab */}
          <TabsContent value="stats" className="mt-4 space-y-6">
            <div className="flex justify-end">
              <Button onClick={handleAIAnalysis} disabled={aiLoading} className="gap-2 bg-gradient-to-l from-primary to-secondary hover:opacity-90 text-primary-foreground">
                {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                تحليل ذكي للفواتير
              </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2"><PieChart className="h-4 w-4 text-primary" /> توزيع المبالغ حسب نوع الخدمة</CardTitle>
                </CardHeader>
                <CardContent>
                  {byTypeChart.length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <RechartsPie>
                        <Pie data={byTypeChart} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                          {byTypeChart.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                        </Pie>
                        <Tooltip formatter={(v: number) => `${v.toLocaleString("ar-SA")} ر.س`} />
                        <Legend />
                      </RechartsPie>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-center text-muted-foreground py-12">لا توجد بيانات</p>
                  )}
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
                  ) : (
                    <p className="text-center text-muted-foreground py-12">لا توجد بيانات</p>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {SERVICE_TYPES.map(st => {
                const typeBills = unpaidBills.filter(b => b.service_type === st.value);
                const total = typeBills.reduce((s, b) => s + (b.total_amount || 0), 0);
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
                        <p className="text-[10px] text-muted-foreground">{typeBills.length} فاتورة</p>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>
        </Tabs>

        {/* ========== Add Bill Dialog ========== */}
        <Dialog open={showAddBill} onOpenChange={v => { if (!v) resetForm(); setShowAddBill(v); }}>
          <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0 gap-0">
            <DialogHeader className="shrink-0">
              <DialogTitle className="text-center bg-gradient-to-l from-primary via-primary-dark to-secondary text-primary-foreground py-3 rounded-t-lg text-base font-bold">
                إضافة بيانات فاتورة
              </DialogTitle>
            </DialogHeader>
            <div className="flex-1 overflow-hidden px-6 pt-4 pb-2" dir="rtl">
              <Tabs defaultValue="subscription" dir="rtl">
                <FormTabs
                  tabs={[
                    { id: "subscription", label: "1. ربط الاشتراك", icon: LinkIcon },
                    { id: "details", label: "2. القراءات والمبالغ", icon: DollarSign },
                    { id: "attachments", label: "3. المرفقات", icon: Paperclip },
                  ]}
                  activeTab={"subscription"}
                  onTabChange={() => {}}
                />

                {/* Tab 1: Subscription selection + service data */}
                <TabsContent value="subscription">
                  <ScrollArea className="max-h-[50vh]" dir="ltr">
                    <div className="space-y-4 p-1" dir="rtl">
                       {/* Provider Picker */}
                       <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 space-y-4">
                         <p className="text-sm font-semibold text-primary flex items-center gap-2">
                           <LinkIcon className="h-4 w-4" /> ربط الاشتراك
                         </p>
                         <div className="grid grid-cols-2 gap-3">
                           <div>
                             <Label className="text-xs font-bold">مزود الخدمة *</Label>
                             <Select value={selectedProvider} onValueChange={handleProviderSelect}>
                               <SelectTrigger className="bg-background">
                                 <SelectValue placeholder="اختر مزود الخدمة أولاً..." />
                               </SelectTrigger>
                               <SelectContent>
                                 {uniqueProviders.map(p => (
                                   <SelectItem key={p} value={p}>{p}</SelectItem>
                                 ))}
                               </SelectContent>
                             </Select>
                           </div>
                           <div>
                             <Label className="text-xs font-bold">اختيار الاشتراك</Label>
                             <Select value={selectedSubscription} onValueChange={handleSubscriptionSelect} disabled={!selectedProvider}>
                               <SelectTrigger className="bg-background">
                                 <SelectValue placeholder={selectedProvider ? "اختر الاشتراك..." : "اختر المزود أولاً"} />
                               </SelectTrigger>
                               <SelectContent>
                                 <SelectItem value="new">➕ إدخال يدوي (اشتراك جديد)</SelectItem>
                                 {filteredSubscriptions.map(sub => {
                                   const st = SERVICE_TYPES.find(t => t.value === sub.service_type);
                                   return (
                                     <SelectItem key={sub.key} value={sub.key}>
                                       {st?.label || sub.service_type} - ({sub.account_number || "بدون حساب"}) - {sub.facility}
                                     </SelectItem>
                                   );
                                 })}
                               </SelectContent>
                             </Select>
                           </div>
                         </div>
                         {selectedSubscription && selectedSubscription !== "new" && (
                           <p className="text-xs text-muted-foreground flex items-center gap-1">
                             <CheckCircle className="h-3.5 w-3.5 text-green-600" />
                             تم تعبئة البيانات من الاشتراك المحدد
                           </p>
                         )}
                       </div>

                      <p className="text-sm font-semibold text-secondary-dark border-b border-secondary/30 pb-1">1. بيانات المشترك والخدمة</p>
                      <div className="grid grid-cols-3 gap-3">
                        <div><Label>اسم المشترك</Label><Input value={newBill.subscriber_name} onChange={e => setNewBill(p => ({ ...p, subscriber_name: e.target.value }))} placeholder="اسم صاحب الاشتراك" /></div>
                        <div><Label>رقم المشترك / رقم الحساب</Label><Input value={newBill.account_number} onChange={e => setNewBill(p => ({ ...p, account_number: e.target.value }))} /></div>
                        <div><Label>رقم الخدمة / العداد</Label><Input value={newBill.meter_number} onChange={e => setNewBill(p => ({ ...p, meter_number: e.target.value }))} /></div>
                        <div>
                          <Label>نوع الخدمة *</Label>
                          <Select value={newBill.service_type} onValueChange={v => {
                            const units: Record<string, string> = { "كهرباء": "كيلوواط/ساعة", "مياه": "متر مكعب", "اتصالات": "دقيقة", "إنترنت": "جيجابايت" };
                            setNewBill(p => ({ ...p, service_type: v, consumption_unit: units[v] || "" }));
                          }}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>{SERVICE_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
                          </Select>
                        </div>
                        <div><Label>مزود الخدمة *</Label><Input value={newBill.provider} onChange={e => setNewBill(p => ({ ...p, provider: e.target.value }))} placeholder="مثال: شركة الكهرباء" /></div>
                        <div><Label>المرفق / الموقع *</Label><Input value={newBill.facility} onChange={e => setNewBill(p => ({ ...p, facility: e.target.value }))} placeholder="مثال: المبنى الرئيسي" /></div>
                        <div><Label>مركز التكلفة</Label><Input value={newBill.cost_center} onChange={e => setNewBill(p => ({ ...p, cost_center: e.target.value }))} /></div>
                        <div>
                          <Label>حالة الاشتراك</Label>
                          <Select value={newBill.subscription_status} onValueChange={v => setNewBill(p => ({ ...p, subscription_status: v }))}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="نشط">نشط</SelectItem>
                              <SelectItem value="موقوف">موقوف</SelectItem>
                              <SelectItem value="ملغي">ملغي</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div><Label>موعد التنبيه</Label><Input type="date" value={newBill.alert_date} onChange={e => setNewBill(p => ({ ...p, alert_date: e.target.value }))} /></div>
                      </div>
                      <p className="text-sm font-semibold text-secondary-dark border-b border-secondary/30 pb-1">2. تواريخ وفترة الفوترة</p>
                      <div className="grid grid-cols-2 gap-3">
                        <div><Label>تاريخ الفاتورة *</Label><Input type="date" value={newBill.bill_date} onChange={e => setNewBill(p => ({ ...p, bill_date: e.target.value }))} /></div>
                        <div><Label>تاريخ الاستحقاق</Label><Input type="date" value={newBill.due_date} onChange={e => setNewBill(p => ({ ...p, due_date: e.target.value }))} /></div>
                        <div><Label>بداية فترة الفوترة</Label><Input type="date" value={newBill.billing_period_start} onChange={e => setNewBill(p => ({ ...p, billing_period_start: e.target.value }))} /></div>
                        <div><Label>نهاية فترة الفوترة</Label><Input type="date" value={newBill.billing_period_end} onChange={e => setNewBill(p => ({ ...p, billing_period_end: e.target.value }))} /></div>
                      </div>
                    </div>
                  </ScrollArea>
                </TabsContent>

                {/* Tab 2: Readings & Amounts */}
                <TabsContent value="details">
                  <ScrollArea className="max-h-[50vh]" dir="ltr">
                    <div className="space-y-4 p-1" dir="rtl">
                      <p className="text-sm font-semibold text-secondary-dark border-b border-secondary/30 pb-1">3. القراءات والاستهلاك</p>
                      <div className="grid grid-cols-3 gap-3">
                        <div><Label>القراءة السابقة</Label><Input type="number" value={newBill.previous_reading} onChange={e => setNewBill(p => ({ ...p, previous_reading: +e.target.value }))} /></div>
                        <div><Label>القراءة الحالية</Label><Input type="number" value={newBill.current_reading} onChange={e => setNewBill(p => ({ ...p, current_reading: +e.target.value }))} /></div>
                        <div><Label>الاستهلاك ({newBill.consumption_unit})</Label><Input type="number" value={newBill.current_reading - newBill.previous_reading || newBill.consumption} readOnly className="bg-muted" /></div>
                      </div>
                      <p className="text-sm font-semibold text-secondary-dark border-b border-secondary/30 pb-1">4. المبالغ</p>
                      <div className="grid grid-cols-3 gap-3">
                        <div><Label>المبلغ قبل الضريبة *</Label><Input type="number" value={newBill.amount} onChange={e => setNewBill(p => ({ ...p, amount: +e.target.value }))} /></div>
                        <div><Label>ضريبة القيمة المضافة (15%)</Label><Input type="number" value={(newBill.amount * 0.15).toFixed(2)} readOnly className="bg-muted" /></div>
                        <div><Label>الإجمالي</Label><Input type="number" value={(newBill.amount * 1.15).toFixed(2)} readOnly className="bg-muted font-bold" /></div>
                      </div>
                      <p className="text-sm font-semibold text-secondary-dark border-b border-secondary/30 pb-1">5. البيانات المحاسبية</p>
                      <div className="grid grid-cols-2 gap-3">
                        <div><Label>رقم الحساب المحاسبي</Label><Input value={newBill.accounting_account_number} onChange={e => setNewBill(p => ({ ...p, accounting_account_number: e.target.value }))} /></div>
                        <div><Label>اسم الحساب المحاسبي</Label><Input value={newBill.accounting_account_name} onChange={e => setNewBill(p => ({ ...p, accounting_account_name: e.target.value }))} /></div>
                      </div>
                      <div><Label>ملاحظات</Label><Textarea value={newBill.notes} onChange={e => setNewBill(p => ({ ...p, notes: e.target.value }))} rows={2} /></div>
                    </div>
                  </ScrollArea>
                </TabsContent>

                {/* Tab 3: Attachments */}
                <TabsContent value="attachments">
                  <div className="min-h-[200px] p-2">
                    <p className="text-sm font-semibold text-secondary-dark border-b border-secondary/30 pb-1 mb-4">6. المرفقات</p>
                    <AttachmentManager
                      recordId={`new-bill-${Date.now()}`}
                      attachments={newBillAttachments}
                      onAttachmentsChange={setNewBillAttachments}
                    />
                  </div>
                </TabsContent>
              </Tabs>
            </div>
            <DialogFooter className="shrink-0 border-t px-6 py-3">
              <Button variant="outline" onClick={() => { setShowAddBill(false); resetForm(); }}>إلغاء</Button>
              <Button onClick={handleAddBill} disabled={!newBill.provider || !newBill.facility || !newBill.amount || createBill.isPending} className="bg-gradient-to-l from-primary to-secondary hover:opacity-90 text-primary-foreground">
                {createBill.isPending ? "جاري الحفظ..." : "حفظ الفاتورة"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ========== Edit Dialog ========== */}
        <Dialog open={!!editBill} onOpenChange={() => setEditBill(null)}>
          <DialogContent className="max-w-lg p-0 gap-0">
            <DialogHeader className="shrink-0">
              <DialogTitle className="text-center bg-gradient-to-l from-primary via-primary-dark to-secondary text-primary-foreground py-3 rounded-t-lg text-base font-bold">
                تعديل الفاتورة
              </DialogTitle>
            </DialogHeader>
            {editBill && (
              <div className="p-6 space-y-4" dir="rtl">
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>المزود</Label><Input value={editBill.provider} onChange={e => setEditBill({ ...editBill, provider: e.target.value })} /></div>
                  <div><Label>المرفق</Label><Input value={editBill.facility} onChange={e => setEditBill({ ...editBill, facility: e.target.value })} /></div>
                  <div><Label>المبلغ</Label><Input type="number" value={editBill.amount} onChange={e => setEditBill({ ...editBill, amount: +e.target.value })} /></div>
                  <div><Label>تاريخ الاستحقاق</Label><Input type="date" value={editBill.due_date || ""} onChange={e => setEditBill({ ...editBill, due_date: e.target.value })} /></div>
                </div>
                <div><Label>ملاحظات</Label><Textarea value={editBill.notes || ""} onChange={e => setEditBill({ ...editBill, notes: e.target.value })} rows={2} /></div>
              </div>
            )}
            <DialogFooter className="border-t px-6 py-3">
              <Button variant="outline" onClick={() => setEditBill(null)}>إلغاء</Button>
              <Button onClick={handleEditSave} disabled={updateBill.isPending} className="bg-gradient-to-l from-primary to-secondary hover:opacity-90 text-primary-foreground">
                {updateBill.isPending ? "جاري الحفظ..." : "حفظ التعديلات"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ========== Detail Sheet ========== */}
        <Sheet open={showDetail} onOpenChange={setShowDetail}>
          <SheetContent side="left" className="w-full sm:max-w-lg overflow-y-auto">
            <SheetHeader>
              <SheetTitle className="text-right">تفاصيل الفاتورة</SheetTitle>
            </SheetHeader>
            {selectedBill && (
              <div className="space-y-6 mt-4" dir="rtl">
                <div className="flex items-center gap-3">
                  {(() => { const st = SERVICE_TYPES.find(t => t.value === selectedBill.service_type); const Icon = st?.icon || FileText; return <div className="h-12 w-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: (st?.color || "hsl(0,0%,50%)") + "20" }}><Icon className="h-6 w-6" style={{ color: st?.color }} /></div>; })()}
                  <div>
                    <h3 className="font-bold text-lg">{selectedBill.bill_number}</h3>
                    <p className="text-sm text-muted-foreground">{selectedBill.service_type} - {selectedBill.provider}</p>
                  </div>
                  <Badge className="ms-auto" variant={STATUS_MAP[selectedBill.status]?.variant || "outline"}>{selectedBill.status}</Badge>
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="bg-muted/50 rounded-lg p-3"><p className="text-muted-foreground text-xs">رقم الحساب</p><p className="font-mono font-bold">{selectedBill.account_number || "-"}</p></div>
                  <div className="bg-muted/50 rounded-lg p-3"><p className="text-muted-foreground text-xs">المرفق</p><p className="font-bold">{selectedBill.facility}</p></div>
                  <div className="bg-muted/50 rounded-lg p-3"><p className="text-muted-foreground text-xs">تاريخ الفاتورة</p><p className="font-bold">{selectedBill.bill_date}</p></div>
                  <div className="bg-muted/50 rounded-lg p-3"><p className="text-muted-foreground text-xs">تاريخ الاستحقاق</p><p className="font-bold">{selectedBill.due_date || "-"}</p></div>
                  {selectedBill.billing_period_start && (
                    <div className="bg-muted/50 rounded-lg p-3 col-span-2"><p className="text-muted-foreground text-xs">فترة الفوترة</p><p className="font-bold">{selectedBill.billing_period_start} → {selectedBill.billing_period_end}</p></div>
                  )}
                </div>

                {selectedBill.consumption && (
                  <Card className="border-primary/20">
                    <CardContent className="p-4">
                      <p className="text-xs text-muted-foreground mb-2">بيانات الاستهلاك</p>
                      <div className="grid grid-cols-3 gap-3 text-center">
                        <div><p className="text-xs text-muted-foreground">السابقة</p><p className="font-bold">{selectedBill.previous_reading?.toLocaleString("ar-SA")}</p></div>
                        <div><p className="text-xs text-muted-foreground">الحالية</p><p className="font-bold">{selectedBill.current_reading?.toLocaleString("ar-SA")}</p></div>
                        <div><p className="text-xs text-muted-foreground">الاستهلاك</p><p className="font-bold text-primary">{selectedBill.consumption} {selectedBill.consumption_unit}</p></div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                <Card className="border-primary/20">
                  <CardContent className="p-4">
                    <p className="text-xs text-muted-foreground mb-2">المبالغ المالية</p>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between"><span className="text-muted-foreground">المبلغ:</span><span className="font-bold">{selectedBill.amount.toLocaleString("ar-SA")} ر.س</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">الضريبة (15%):</span><span>{selectedBill.vat_amount.toLocaleString("ar-SA")} ر.س</span></div>
                      <div className="flex justify-between border-t pt-2"><span className="font-bold">الإجمالي:</span><span className="font-bold text-lg text-primary">{selectedBill.total_amount.toLocaleString("ar-SA")} ر.س</span></div>
                    </div>
                  </CardContent>
                </Card>

                {/* Attachments in detail */}
                {Array.isArray(selectedBill.attachments) && selectedBill.attachments.length > 0 && (
                  <Card className="border-primary/20">
                    <CardContent className="p-4">
                      <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1"><Paperclip className="h-3 w-3" /> المرفقات ({selectedBill.attachments.length})</p>
                      <div className="space-y-1">
                        {(selectedBill.attachments as AttachmentInfo[]).map((att, i) => (
                          <a key={i} href={att.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-primary hover:underline">
                            <FileText className="h-3.5 w-3.5" /> {att.name}
                          </a>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {selectedBill.notes && (
                  <div className="bg-muted/50 rounded-lg p-3">
                    <p className="text-xs text-muted-foreground mb-1">ملاحظات</p>
                    <p className="text-sm">{selectedBill.notes}</p>
                  </div>
                )}

                <div className="flex gap-2">
                  <Button onClick={() => { handleMarkPaid(selectedBill); setShowDetail(false); }} className="flex-1 gap-2 bg-gradient-to-l from-primary to-secondary hover:opacity-90 text-primary-foreground">
                    <CheckCircle className="h-4 w-4" /> تسجيل السداد
                  </Button>
                  <Button variant="outline" onClick={() => { setEditBill({ ...selectedBill }); setShowDetail(false); }} className="gap-2">
                    <Edit className="h-4 w-4" /> تعديل
                  </Button>
                </div>
              </div>
            )}
          </SheetContent>
        </Sheet>

        {/* ========== Attachments Dialog ========== */}
        <Dialog open={!!attachmentBill} onOpenChange={() => setAttachmentBill(null)}>
          <DialogContent className="max-w-lg p-0 gap-0">
            <DialogHeader className="shrink-0">
              <DialogTitle className="text-center bg-gradient-to-l from-primary via-primary-dark to-secondary text-primary-foreground py-3 rounded-t-lg text-base font-bold flex items-center justify-center gap-2">
                <Paperclip className="h-4 w-4" /> مرفقات الفاتورة {attachmentBill?.bill_number}
              </DialogTitle>
            </DialogHeader>
            {attachmentBill && (
              <div className="p-6">
                <AttachmentManager
                  recordId={`bill-${attachmentBill.id}`}
                  attachments={Array.isArray(attachmentBill.attachments) ? attachmentBill.attachments as AttachmentInfo[] : []}
                  onAttachmentsChange={handleAttachmentsChange}
                />
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Delete Confirm */}
        <ConfirmDialog
          open={!!deleteTarget}
          onOpenChange={() => setDeleteTarget(null)}
          title="حذف الفاتورة"
          description={`هل أنت متأكد من حذف الفاتورة ${deleteTarget?.bill_number}؟ لا يمكن التراجع عن هذا الإجراء.`}
          onConfirm={handleDelete}
        />

        {/* AI Result */}
        <AIResultSheet
          open={showAI}
          onOpenChange={setShowAI}
          title="تحليل ذكي للفواتير الصادرة"
          result={aiResult}
          loading={aiLoading}
        />
      </div>
    </Layout>
  );
}
