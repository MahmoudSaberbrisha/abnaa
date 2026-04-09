import { useState, useMemo } from "react";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { StatCard } from "@/components/StatCard";
import { AIResultSheet } from "@/components/events/AIResultSheet";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";
import {
  Zap, Droplets, Phone, Wifi, Plus, Search, FileText, Eye, Trash2,
  CreditCard, Hash, Edit, BarChart3, Sparkles, Loader2,
  CheckCircle2, AlertTriangle, XCircle, Building2, PieChart
} from "lucide-react";
import { RowActionsMenu } from "@/components/RowActionsMenu";
import { useServiceBills, useCreateServiceBill, useUpdateServiceBill, useDeleteServiceBill, type ServiceBill } from "@/hooks/useServiceBills";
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

const COLORS = ["hsl(43, 80%, 51%)", "hsl(210, 80%, 52%)", "hsl(82, 53%, 49%)", "hsl(0, 72%, 55%)", "hsl(270, 50%, 55%)", "hsl(180, 50%, 45%)"];

const SUB_STATUS: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  "نشط": { label: "نشط", variant: "default" },
  "معلق": { label: "معلق", variant: "secondary" },
  "ملغي": { label: "ملغي", variant: "destructive" },
};

interface Subscription {
  id: string;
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
  totalBills: number;
  totalAmount: number;
  lastBillDate: string;
  billIds: string[];
}

const emptyForm = {
  service_type: "كهرباء", provider: "", account_number: "", facility: "",
  subscriber_name: "", meter_number: "", cost_center: "",
  accounting_account_number: "", accounting_account_name: "", subscription_status: "نشط",
};

export default function ServiceSubscriptions() {
  const { data: bills, isLoading } = useServiceBills();
  const createBill = useCreateServiceBill();
  const updateBill = useUpdateServiceBill();
  const deleteBill = useDeleteServiceBill();

  const [activeTab, setActiveTab] = useState("subscriptions");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [costCenterFilter, setCostCenterFilter] = useState("all");

  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [selectedSub, setSelectedSub] = useState<Subscription | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Subscription | null>(null);

  const [formData, setFormData] = useState({ ...emptyForm });
  const [smartFilling, setSmartFilling] = useState(false);

  // AI
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState("");
  const [showAiSheet, setShowAiSheet] = useState(false);

  // Group bills by account_number+provider to create subscriptions
  const subscriptions = useMemo(() => {
    if (!bills) return [];
    const map = new Map<string, Subscription>();
    bills.forEach(b => {
      const key = `${b.provider}||${b.account_number || ""}||${b.service_type}`;
      const existing = map.get(key);
      if (existing) {
        existing.totalBills += 1;
        existing.totalAmount += b.total_amount || 0;
        existing.billIds.push(b.id);
        if (b.bill_date > existing.lastBillDate) existing.lastBillDate = b.bill_date;
        if (b.subscriber_name) existing.subscriber_name = b.subscriber_name;
        if (b.meter_number) existing.meter_number = b.meter_number;
        if (b.cost_center) existing.cost_center = b.cost_center;
        if (b.subscription_status) existing.subscription_status = b.subscription_status;
        if (b.accounting_account_number) existing.accounting_account_number = b.accounting_account_number;
        if (b.accounting_account_name) existing.accounting_account_name = b.accounting_account_name;
      } else {
        map.set(key, {
          id: b.id,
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
          totalBills: 1,
          totalAmount: b.total_amount || 0,
          lastBillDate: b.bill_date,
          billIds: [b.id],
        });
      }
    });
    return Array.from(map.values());
  }, [bills]);

  const costCenters = useMemo(() => {
    const set = new Set<string>();
    subscriptions.forEach(s => { if (s.cost_center) set.add(s.cost_center); });
    return Array.from(set);
  }, [subscriptions]);

  const filtered = subscriptions.filter(s => {
    if (search && !s.provider.includes(search) && !s.account_number.includes(search) && !s.subscriber_name.includes(search) && !s.facility.includes(search)) return false;
    if (typeFilter !== "all" && s.service_type !== typeFilter) return false;
    if (statusFilter !== "all" && s.subscription_status !== statusFilter) return false;
    if (costCenterFilter !== "all" && s.cost_center !== costCenterFilter) return false;
    return true;
  });

  const stats = useMemo(() => ({
    total: subscriptions.length,
    active: subscriptions.filter(s => s.subscription_status === "نشط").length,
    suspended: subscriptions.filter(s => s.subscription_status === "معلق").length,
    cancelled: subscriptions.filter(s => s.subscription_status === "ملغي").length,
    totalAmount: subscriptions.reduce((s, sub) => s + sub.totalAmount, 0),
  }), [subscriptions]);

  const getTypeIcon = (type: string) => {
    const t = SERVICE_TYPES.find(st => st.value === type);
    if (!t) return <FileText className="h-4 w-4" />;
    const Icon = t.icon;
    return <Icon className="h-4 w-4" style={{ color: t.color }} />;
  };

  // Chart data
  const typeChartData = useMemo(() => {
    const map = new Map<string, number>();
    subscriptions.forEach(s => map.set(s.service_type, (map.get(s.service_type) || 0) + 1));
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [subscriptions]);

  const costCenterChartData = useMemo(() => {
    const map = new Map<string, number>();
    subscriptions.forEach(s => {
      const cc = s.cost_center || "غير محدد";
      map.set(cc, (map.get(cc) || 0) + s.totalAmount);
    });
    return Array.from(map.entries()).map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount).slice(0, 8);
  }, [subscriptions]);

  const providerChartData = useMemo(() => {
    const map = new Map<string, number>();
    subscriptions.forEach(s => map.set(s.provider, (map.get(s.provider) || 0) + s.totalAmount));
    return Array.from(map.entries()).map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount).slice(0, 6);
  }, [subscriptions]);

  // ======== Handlers ========
  const handleAdd = () => {
    createBill.mutate({
      service_type: formData.service_type,
      provider: formData.provider,
      account_number: formData.account_number,
      facility: formData.facility,
      bill_date: new Date().toISOString().split("T")[0],
      amount: 0,
      subscriber_name: formData.subscriber_name,
      meter_number: formData.meter_number,
      cost_center: formData.cost_center,
      accounting_account_number: formData.accounting_account_number,
      accounting_account_name: formData.accounting_account_name,
      subscription_status: formData.subscription_status,
    }, {
      onSuccess: () => {
        setShowAddDialog(false);
        setFormData({ ...emptyForm });
      }
    });
  };

  const openEdit = (sub: Subscription) => {
    setFormData({
      service_type: sub.service_type,
      provider: sub.provider,
      account_number: sub.account_number,
      facility: sub.facility,
      subscriber_name: sub.subscriber_name,
      meter_number: sub.meter_number,
      cost_center: sub.cost_center,
      accounting_account_number: sub.accounting_account_number,
      accounting_account_name: sub.accounting_account_name,
      subscription_status: sub.subscription_status,
    });
    setSelectedSub(sub);
    setShowEditDialog(true);
  };

  const handleEdit = () => {
    if (!selectedSub) return;
    // Update the primary bill record that represents this subscription
    updateBill.mutate({
      id: selectedSub.id,
      provider: formData.provider,
      account_number: formData.account_number,
      facility: formData.facility,
      subscriber_name: formData.subscriber_name,
      meter_number: formData.meter_number,
      cost_center: formData.cost_center,
      accounting_account_number: formData.accounting_account_number,
      accounting_account_name: formData.accounting_account_name,
      subscription_status: formData.subscription_status,
    } as any, {
      onSuccess: () => {
        setShowEditDialog(false);
        setSelectedSub(null);
        toast.success("تم تحديث بيانات الاشتراك");
      }
    });
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    // Delete primary bill only
    deleteBill.mutate(deleteTarget.id, {
      onSuccess: () => {
        setDeleteTarget(null);
        toast.success("تم حذف الاشتراك");
      }
    });
  };

  // AI Smart Fill
  const handleSmartFill = async () => {
    setSmartFilling(true);
    try {
      const { data, error } = await supabase.functions.invoke("services-ai", {
        body: {
          type: "smart_fill_subscription",
          context: { service_type: formData.service_type, facility: formData.facility || "المبنى الرئيسي" },
        },
      });
      if (error) throw error;
      if (data?.data) {
        setFormData(prev => ({ ...prev, ...data.data }));
        toast.success("تم الملء الذكي بنجاح");
      }
    } catch (e: any) {
      toast.error("فشل الملء الذكي", { description: e.message });
    } finally {
      setSmartFilling(false);
    }
  };

  // AI Analysis
  const handleAIAnalysis = async () => {
    setAiLoading(true);
    try {
      const byType: Record<string, number> = {};
      const byCostCenter: Record<string, number> = {};
      const byProvider: Record<string, number> = {};
      subscriptions.forEach(s => {
        byType[s.service_type] = (byType[s.service_type] || 0) + 1;
        if (s.cost_center) byCostCenter[s.cost_center] = (byCostCenter[s.cost_center] || 0) + s.totalAmount;
        byProvider[s.provider] = (byProvider[s.provider] || 0) + s.totalAmount;
      });
      const { data, error } = await supabase.functions.invoke("services-ai", {
        body: {
          type: "analyze_subscriptions",
          context: {
            total: stats.total,
            active: stats.active,
            suspended: stats.suspended,
            cancelled: stats.cancelled,
            totalAmount: stats.totalAmount,
            byType, byCostCenter, byProvider,
          },
        },
      });
      if (error) throw error;
      setAiResult(data?.suggestion || "لا توجد نتائج");
      setShowAiSheet(true);
    } catch (e: any) {
      toast.error("فشل التحليل الذكي", { description: e.message });
    } finally {
      setAiLoading(false);
    }
  };

  // ======== Form Dialog (shared for add/edit) ========
  const renderFormContent = () => (
    <Tabs defaultValue="basic" className="w-full" dir="rtl">
      <TabsList className="grid grid-cols-2 mb-4 bg-muted/50 p-1 rounded-lg">
        <TabsTrigger value="basic" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground gap-2 text-xs">
          <FileText className="h-3.5 w-3.5" /> بيانات المشترك
        </TabsTrigger>
        <TabsTrigger value="accounting" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground gap-2 text-xs">
          <Hash className="h-3.5 w-3.5" /> البيانات المحاسبية
        </TabsTrigger>
      </TabsList>

      <TabsContent value="basic" className="space-y-4">
        <div className="grid grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label className="text-xs font-medium">نوع الخدمة *</Label>
            <Select value={formData.service_type} onValueChange={v => setFormData(p => ({ ...p, service_type: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {SERVICE_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-medium">المزود *</Label>
            <Input value={formData.provider} onChange={e => setFormData(p => ({ ...p, provider: e.target.value }))} placeholder="شركة الكهرباء" />
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-medium">رقم الحساب</Label>
            <Input value={formData.account_number} onChange={e => setFormData(p => ({ ...p, account_number: e.target.value }))} />
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-medium">اسم المشترك</Label>
            <Input value={formData.subscriber_name} onChange={e => setFormData(p => ({ ...p, subscriber_name: e.target.value }))} />
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-medium">رقم العداد</Label>
            <Input value={formData.meter_number} onChange={e => setFormData(p => ({ ...p, meter_number: e.target.value }))} />
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-medium">المرفق *</Label>
            <Input value={formData.facility} onChange={e => setFormData(p => ({ ...p, facility: e.target.value }))} placeholder="المبنى الرئيسي" />
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-medium">مركز التكلفة</Label>
            <Input value={formData.cost_center} onChange={e => setFormData(p => ({ ...p, cost_center: e.target.value }))} />
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-medium">حالة الاشتراك</Label>
            <Select value={formData.subscription_status} onValueChange={v => setFormData(p => ({ ...p, subscription_status: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="نشط">نشط</SelectItem>
                <SelectItem value="معلق">معلق</SelectItem>
                <SelectItem value="ملغي">ملغي</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </TabsContent>

      <TabsContent value="accounting" className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label className="text-xs font-medium">رقم الحساب المحاسبي</Label>
            <Input value={formData.accounting_account_number} onChange={e => setFormData(p => ({ ...p, accounting_account_number: e.target.value }))} />
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-medium">اسم الحساب المحاسبي</Label>
            <Input value={formData.accounting_account_name} onChange={e => setFormData(p => ({ ...p, accounting_account_name: e.target.value }))} />
          </div>
        </div>
      </TabsContent>
    </Tabs>
  );

  return (
    <Layout title="قائمة الاشتراكات">
      <div dir="rtl" className="space-y-4">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="إجمالي الاشتراكات" subtitle="جميع الاشتراكات المسجلة" value={stats.total} icon={CreditCard} variant="violet" unit="اشتراك" />
          <StatCard title="اشتراكات نشطة" subtitle="مفعلة وسارية" value={stats.active} icon={CheckCircle2} variant="emerald" unit="اشتراك" />
          <StatCard title="اشتراكات معلقة" subtitle="بانتظار التفعيل" value={stats.suspended} icon={AlertTriangle} variant="amber" unit="اشتراك" />
          <StatCard title="اشتراكات ملغية" subtitle="تم إلغاؤها" value={stats.cancelled} icon={XCircle} variant="rose" unit="اشتراك" />
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
          <TabsList className="w-full grid grid-cols-2 h-12 p-1 bg-background/60 backdrop-blur-sm border shadow-sm rounded-xl">
            <TabsTrigger
              value="subscriptions"
              className="flex items-center gap-2 rounded-lg text-sm font-semibold transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md hover:scale-[1.02]"
            >
              <CreditCard className="h-4 w-4" />
              الاشتراكات
            </TabsTrigger>
            <TabsTrigger
              value="stats"
              className="flex items-center gap-2 rounded-lg text-sm font-semibold transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md hover:scale-[1.02]"
            >
              <BarChart3 className="h-4 w-4" />
              الإحصائيات والتحليل الذكي
            </TabsTrigger>
          </TabsList>

          {/* ========= Subscriptions Tab ========= */}
          <TabsContent value="subscriptions" className="mt-4 space-y-4">
            {/* Header Actions */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-col md:flex-row gap-3 flex-1">
                <div className="relative flex-1">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="بحث بالمزود، رقم الحساب، المشترك..." value={search} onChange={e => setSearch(e.target.value)} className="pr-10" />
                </div>
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger className="w-[150px]"><SelectValue placeholder="نوع الخدمة" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">جميع الأنواع</SelectItem>
                    {SERVICE_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[130px]"><SelectValue placeholder="الحالة" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">جميع الحالات</SelectItem>
                    {Object.entries(SUB_STATUS).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={costCenterFilter} onValueChange={setCostCenterFilter}>
                  <SelectTrigger className="w-[150px]"><SelectValue placeholder="مركز التكلفة" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">جميع المراكز</SelectItem>
                    {costCenters.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={() => { setFormData({ ...emptyForm }); setShowAddDialog(true); }} className="bg-gradient-to-l from-primary to-secondary text-primary-foreground gap-2">
                <Plus className="h-4 w-4" /> تسجيل اشتراك
              </Button>
            </div>

            {/* Table */}
            <Card className="border shadow-sm">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead>نوع الخدمة</TableHead>
                      <TableHead>المزود</TableHead>
                      <TableHead>رقم الحساب</TableHead>
                      <TableHead>اسم المشترك</TableHead>
                      <TableHead>رقم العداد</TableHead>
                      <TableHead>المرفق</TableHead>
                      <TableHead>مركز التكلفة</TableHead>
                      <TableHead>الحالة</TableHead>
                      <TableHead>عدد الفواتير</TableHead>
                      <TableHead>إجمالي المبالغ</TableHead>
                      <TableHead className="w-[50px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      <TableRow><TableCell colSpan={11} className="text-center py-12 text-muted-foreground">جاري التحميل...</TableCell></TableRow>
                    ) : filtered.length === 0 ? (
                      <TableRow><TableCell colSpan={11} className="text-center py-12 text-muted-foreground">لا توجد اشتراكات مسجلة</TableCell></TableRow>
                    ) : filtered.map((sub, idx) => (
                      <TableRow key={idx} className="cursor-pointer" onClick={() => { setSelectedSub(sub); setShowDetail(true); }}>
                        <TableCell>
                          <div className="flex items-center gap-2">{getTypeIcon(sub.service_type)} <span className="text-sm">{sub.service_type}</span></div>
                        </TableCell>
                        <TableCell className="font-medium">{sub.provider}</TableCell>
                        <TableCell className="font-mono text-xs">{sub.account_number || "—"}</TableCell>
                        <TableCell>{sub.subscriber_name || "—"}</TableCell>
                        <TableCell className="font-mono text-xs">{sub.meter_number || "—"}</TableCell>
                        <TableCell>{sub.facility}</TableCell>
                        <TableCell>{sub.cost_center || "—"}</TableCell>
                        <TableCell>
                          <Badge variant={SUB_STATUS[sub.subscription_status]?.variant || "outline"}>{sub.subscription_status}</Badge>
                        </TableCell>
                        <TableCell className="text-center font-bold">{sub.totalBills}</TableCell>
                        <TableCell className="font-bold">{sub.totalAmount.toLocaleString("ar-SA")} ر.س</TableCell>
                        <TableCell onClick={e => e.stopPropagation()}>
                          <RowActionsMenu
                            onView={() => { setSelectedSub(sub); setShowDetail(true); }}
                            onEdit={() => openEdit(sub)}
                            onDelete={() => setDeleteTarget(sub)}
                            hide={["attachments"]}
                            printConfig={{
                              title: "بيانات الاشتراك",
                              formCode: sub.account_number,
                              getContentHTML: () => `
                                <table style="width:100%;border-collapse:collapse;">
                                  <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">نوع الخدمة</td><td style="padding:8px;border:1px solid #ddd;">${sub.service_type}</td></tr>
                                  <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">المزود</td><td style="padding:8px;border:1px solid #ddd;">${sub.provider}</td></tr>
                                  <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">رقم الحساب</td><td style="padding:8px;border:1px solid #ddd;">${sub.account_number}</td></tr>
                                  <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">المرفق</td><td style="padding:8px;border:1px solid #ddd;">${sub.facility || '-'}</td></tr>
                                  <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">مركز التكلفة</td><td style="padding:8px;border:1px solid #ddd;">${sub.cost_center || '-'}</td></tr>
                                  <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">الحالة</td><td style="padding:8px;border:1px solid #ddd;">${sub.subscription_status}</td></tr>
                                  <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">عدد الفواتير</td><td style="padding:8px;border:1px solid #ddd;">${sub.totalBills}</td></tr>
                                  <tr><td style="padding:8px;border:1px solid #ddd;font-weight:bold;">إجمالي المبالغ</td><td style="padding:8px;border:1px solid #ddd;">${sub.totalAmount.toLocaleString("ar-SA")} ر.س</td></tr>
                                </table>
                              `
                            }}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ========= Stats & AI Tab ========= */}
          <TabsContent value="stats" className="mt-4 space-y-6">
            {/* AI Analysis Button */}
            <div className="flex justify-end">
              <Button onClick={handleAIAnalysis} disabled={aiLoading} className="bg-gradient-to-l from-primary to-secondary text-primary-foreground gap-2">
                {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                تحليل ذكي للاشتراكات
              </Button>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard title="إجمالي التكاليف" subtitle="جميع الفواتير" value={stats.totalAmount.toLocaleString("ar-SA")} icon={Building2} variant="primary" unit="ر.س" />
              <StatCard title="متوسط التكلفة" subtitle="لكل اشتراك" value={stats.total ? Math.round(stats.totalAmount / stats.total).toLocaleString("ar-SA") : "0"} icon={PieChart} variant="sky" unit="ر.س" />
              <StatCard title="أنواع الخدمات" subtitle="مصنفة" value={typeChartData.length} icon={Zap} variant="amber" unit="نوع" />
              <StatCard title="مراكز التكلفة" subtitle="موزعة" value={costCenters.length} icon={Building2} variant="teal" unit="مركز" />
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Distribution by Type */}
              <Card className="border shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <PieChart className="h-4 w-4 text-primary" /> توزيع الاشتراكات حسب النوع
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={280}>
                    <RechartsPie>
                      <Pie data={typeChartData} cx="50%" cy="50%" outerRadius={100} dataKey="value" nameKey="name" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                        {typeChartData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </RechartsPie>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Cost by Provider */}
              <Card className="border shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-primary" /> التكاليف حسب المزود
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={providerChartData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
                      <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(v: number) => `${v.toLocaleString("ar-SA")} ر.س`} />
                      <Bar dataKey="amount" fill="hsl(var(--primary))" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Cost by Cost Center */}
              <Card className="border shadow-sm lg:col-span-2">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-primary" /> التكاليف حسب مراكز التكلفة
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={costCenterChartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
                      <Tooltip formatter={(v: number) => `${v.toLocaleString("ar-SA")} ر.س`} />
                      <Bar dataKey="amount" fill="hsl(var(--secondary))" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        {/* ========= Detail Sheet ========= */}
        <Sheet open={showDetail} onOpenChange={setShowDetail}>
          <SheetContent side="left" className="w-full sm:max-w-lg p-0">
            <SheetHeader className="p-6 pb-4 bg-gradient-to-l from-primary via-primary-dark to-secondary text-primary-foreground">
              <SheetTitle className="text-primary-foreground flex items-center gap-2">
                {selectedSub && getTypeIcon(selectedSub.service_type)}
                تفاصيل الاشتراك
              </SheetTitle>
            </SheetHeader>
            {selectedSub && (
              <ScrollArea className="h-[calc(100vh-100px)]">
                <div className="p-6 space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { label: "نوع الخدمة", value: selectedSub.service_type },
                      { label: "المزود", value: selectedSub.provider },
                      { label: "رقم الحساب", value: selectedSub.account_number || "—" },
                      { label: "اسم المشترك", value: selectedSub.subscriber_name || "—" },
                      { label: "رقم العداد", value: selectedSub.meter_number || "—" },
                      { label: "المرفق", value: selectedSub.facility },
                      { label: "مركز التكلفة", value: selectedSub.cost_center || "—" },
                      { label: "الحالة", value: selectedSub.subscription_status },
                    ].map((item, i) => (
                      <div key={i}>
                        <p className="text-xs text-muted-foreground mb-1">{item.label}</p>
                        <p className="text-sm font-medium">{item.value}</p>
                      </div>
                    ))}
                  </div>

                  <div className="border-t pt-4">
                    <h4 className="text-sm font-bold mb-3 text-secondary-dark border-b border-secondary/30 pb-2">البيانات المحاسبية</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">رقم الحساب المحاسبي</p>
                        <p className="text-sm font-medium font-mono">{selectedSub.accounting_account_number || "—"}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">اسم الحساب المحاسبي</p>
                        <p className="text-sm font-medium">{selectedSub.accounting_account_name || "—"}</p>
                      </div>
                    </div>
                  </div>

                  <div className="border-t pt-4">
                    <h4 className="text-sm font-bold mb-3 text-secondary-dark border-b border-secondary/30 pb-2">ملخص الفواتير</h4>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">عدد الفواتير</p>
                        <p className="text-lg font-bold text-primary">{selectedSub.totalBills}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">إجمالي المبالغ</p>
                        <p className="text-lg font-bold text-primary">{selectedSub.totalAmount.toLocaleString("ar-SA")} ر.س</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">آخر فاتورة</p>
                        <p className="text-sm font-medium">{selectedSub.lastBillDate}</p>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="border-t pt-4 flex gap-2">
                    <Button variant="outline" className="flex-1 gap-2" onClick={() => { setShowDetail(false); openEdit(selectedSub); }}>
                      <Edit className="h-4 w-4" /> تعديل
                    </Button>
                    <Button variant="destructive" className="gap-2" onClick={() => { setShowDetail(false); setDeleteTarget(selectedSub); }}>
                      <Trash2 className="h-4 w-4" /> حذف
                    </Button>
                  </div>
                </div>
              </ScrollArea>
            )}
          </SheetContent>
        </Sheet>

        {/* ========= Add Dialog ========= */}
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0 gap-0" dir="rtl">
            <DialogHeader className="p-6 pb-4 bg-gradient-to-l from-primary via-primary-dark to-secondary text-primary-foreground rounded-t-lg shrink-0">
              <DialogTitle className="text-primary-foreground flex items-center gap-2">
                <CreditCard className="h-5 w-5" /> تسجيل اشتراك جديد
              </DialogTitle>
              <Button size="sm" variant="secondary" onClick={handleSmartFill} disabled={smartFilling} className="absolute left-16 top-5 gap-1.5 text-xs h-8">
                {smartFilling ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                ملء ذكي
              </Button>
            </DialogHeader>
            <ScrollArea className="flex-1 px-6 py-4">{renderFormContent()}</ScrollArea>
            <DialogFooter className="p-4 border-t shrink-0">
              <Button variant="outline" onClick={() => setShowAddDialog(false)}>إلغاء</Button>
              <Button onClick={handleAdd} disabled={!formData.provider || !formData.facility || createBill.isPending} className="bg-gradient-to-l from-primary to-secondary text-primary-foreground gap-2">
                <Plus className="h-4 w-4" /> تسجيل الاشتراك
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ========= Edit Dialog ========= */}
        <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
          <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0 gap-0" dir="rtl">
            <DialogHeader className="p-6 pb-4 bg-gradient-to-l from-primary via-primary-dark to-secondary text-primary-foreground rounded-t-lg shrink-0">
              <DialogTitle className="text-primary-foreground flex items-center gap-2">
                <Edit className="h-5 w-5" /> تعديل بيانات الاشتراك
              </DialogTitle>
            </DialogHeader>
            <ScrollArea className="flex-1 px-6 py-4">{renderFormContent()}</ScrollArea>
            <DialogFooter className="p-4 border-t shrink-0">
              <Button variant="outline" onClick={() => setShowEditDialog(false)}>إلغاء</Button>
              <Button onClick={handleEdit} disabled={!formData.provider || !formData.facility || updateBill.isPending} className="bg-gradient-to-l from-primary to-secondary text-primary-foreground gap-2">
                <CheckCircle2 className="h-4 w-4" /> حفظ التعديلات
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ========= Delete Confirm ========= */}
        <ConfirmDialog
          open={!!deleteTarget}
          onOpenChange={open => !open && setDeleteTarget(null)}
          title="حذف الاشتراك"
          description={`هل أنت متأكد من حذف اشتراك "${deleteTarget?.provider}" (${deleteTarget?.account_number || "—"})؟ سيتم حذف سجل الفاتورة المرتبط.`}
          onConfirm={handleDelete}
          variant="danger"
        />

        {/* ========= AI Result Sheet ========= */}
        <AIResultSheet open={showAiSheet} onOpenChange={setShowAiSheet} result={aiResult} title="تحليل ذكي - الاشتراكات" loading={aiLoading} />
      </div>
    </Layout>
  );
}
