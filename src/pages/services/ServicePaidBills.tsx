import { useState, useMemo } from "react";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { StatCard } from "@/components/StatCard";
import { RowActionsMenu } from "@/components/RowActionsMenu";
import { toast } from "@/components/ui/sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  Search, FileText, DollarSign, CheckCircle, BarChart3, Download,
  Zap, Droplets, Phone, Wifi, TrendingUp, PieChart, Calendar,
  Sparkles, Loader2, Printer, Eye, ArrowUpDown, Building2, CreditCard, Filter,
  Target, Gauge, ArrowDownRight, ArrowUpRight, AlertTriangle
} from "lucide-react";
import { useServiceBills, usePaymentRequests, useCreateServiceBill, useUpdateServiceBill, type ServiceBill } from "@/hooks/useServiceBills";
import {
  PieChart as RechartsPie, Pie, Cell, ResponsiveContainer, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line, AreaChart, Area
} from "recharts";

const SERVICE_TYPES = [
  { value: "كهرباء", label: "كهرباء", icon: Zap, color: "hsl(43, 80%, 51%)" },
  { value: "مياه", label: "مياه", icon: Droplets, color: "hsl(210, 80%, 52%)" },
  { value: "اتصالات", label: "اتصالات", icon: Phone, color: "hsl(82, 53%, 49%)" },
  { value: "إنترنت", label: "إنترنت", icon: Wifi, color: "hsl(0, 72%, 55%)" },
];
const COLORS = ["hsl(43, 80%, 51%)", "hsl(210, 80%, 52%)", "hsl(82, 53%, 49%)", "hsl(0, 72%, 55%)", "hsl(270, 50%, 55%)"];

const STATUS_OPTIONS = [
  { value: "all", label: "جميع الحالات" },
  { value: "جديدة", label: "جديدة" },
  { value: "مستحقة", label: "مستحقة" },
  { value: "قيد السداد", label: "قيد السداد" },
  { value: "مسددة", label: "مسددة" },
  { value: "متأخرة", label: "متأخرة" },
];

const getStatusVariant = (status: string): "default" | "secondary" | "destructive" | "outline" => {
  switch (status) {
    case "مسددة": return "default";
    case "متأخرة": return "destructive";
    case "قيد السداد": return "outline";
    default: return "secondary";
  }
};

export default function ServicePaidBills() {
  const { data: bills, isLoading } = useServiceBills();
  const { data: paymentRequests } = usePaymentRequests();
  const createBill = useCreateServiceBill();
  const updateBill = useUpdateServiceBill();

  const [activeTab, setActiveTab] = useState("overview");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [providerFilter, setProviderFilter] = useState("all");
  const [periodFilter, setPeriodFilter] = useState("all");
  const [facilityFilter, setFacilityFilter] = useState("all");

  // Detail sheet
  const [showDetail, setShowDetail] = useState(false);
  const [selectedBill, setSelectedBill] = useState<ServiceBill | null>(null);

  // AI
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState("");
  const [showAI, setShowAI] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const allBills = bills || [];

  // ===== Seed Demo Data =====
  const handleSeedDemoData = async () => {
    if (seeding) return;
    setSeeding(true);
    const demoData = [
      { service_type: "كهرباء", provider: "شركة الكهرباء السعودية", facility: "المبنى الرئيسي", bill_date: "2026-01-15", due_date: "2026-02-15", amount: 12500, subscriber_name: "حساب المبنى الرئيسي", meter_number: "EL-001234", account_number: "4001-001", cost_center: "CC-001", billing_period_start: "2025-12-01", billing_period_end: "2025-12-31", previous_reading: 45200, current_reading: 47800, consumption: 2600, consumption_unit: "kWh" },
      { service_type: "كهرباء", provider: "شركة الكهرباء السعودية", facility: "المبنى الإداري", bill_date: "2026-01-18", due_date: "2026-02-18", amount: 8900, subscriber_name: "حساب المبنى الإداري", meter_number: "EL-001235", account_number: "4001-002", cost_center: "CC-002", billing_period_start: "2025-12-01", billing_period_end: "2025-12-31", previous_reading: 32100, current_reading: 33950, consumption: 1850, consumption_unit: "kWh" },
      { service_type: "مياه", provider: "شركة المياه الوطنية", facility: "المبنى الرئيسي", bill_date: "2026-01-10", due_date: "2026-02-10", amount: 3200, subscriber_name: "حساب المياه الرئيسي", meter_number: "WT-005678", account_number: "4002-001", cost_center: "CC-001", billing_period_start: "2025-12-01", billing_period_end: "2025-12-31", previous_reading: 1200, current_reading: 1450, consumption: 250, consumption_unit: "م³" },
      { service_type: "مياه", provider: "شركة المياه الوطنية", facility: "مبنى الخدمات", bill_date: "2026-02-05", due_date: "2026-03-05", amount: 1800, subscriber_name: "حساب مياه الخدمات", meter_number: "WT-005679", account_number: "4002-002", cost_center: "CC-003", billing_period_start: "2026-01-01", billing_period_end: "2026-01-31", previous_reading: 800, current_reading: 920, consumption: 120, consumption_unit: "م³" },
      { service_type: "اتصالات", provider: "شركة الاتصالات السعودية STC", facility: "المبنى الرئيسي", bill_date: "2026-01-20", due_date: "2026-02-20", amount: 4500, subscriber_name: "خط الاتصالات الرئيسي", account_number: "4003-001", cost_center: "CC-001" },
      { service_type: "اتصالات", provider: "موبايلي", facility: "المبنى الإداري", bill_date: "2026-02-01", due_date: "2026-03-01", amount: 2800, subscriber_name: "خطوط موبايلي", account_number: "4003-002", cost_center: "CC-002" },
      { service_type: "إنترنت", provider: "شركة الاتصالات السعودية STC", facility: "المبنى الرئيسي", bill_date: "2026-01-25", due_date: "2026-02-25", amount: 6500, subscriber_name: "اشتراك الألياف البصرية", account_number: "4004-001", cost_center: "CC-001" },
      { service_type: "إنترنت", provider: "زين", facility: "المبنى الإداري", bill_date: "2026-02-10", due_date: "2026-03-10", amount: 3500, subscriber_name: "اشتراك إنترنت زين", account_number: "4004-002", cost_center: "CC-002" },
      { service_type: "كهرباء", provider: "شركة الكهرباء السعودية", facility: "مبنى الخدمات", bill_date: "2026-02-15", due_date: "2026-03-15", amount: 15800, subscriber_name: "حساب مبنى الخدمات", meter_number: "EL-001236", account_number: "4001-003", cost_center: "CC-003", billing_period_start: "2026-01-01", billing_period_end: "2026-01-31", previous_reading: 61000, current_reading: 64200, consumption: 3200, consumption_unit: "kWh" },
      { service_type: "كهرباء", provider: "شركة الكهرباء السعودية", facility: "المستودعات", bill_date: "2026-02-20", due_date: "2026-03-20", amount: 7200, subscriber_name: "حساب المستودعات", meter_number: "EL-001237", account_number: "4001-004", cost_center: "CC-004", billing_period_start: "2026-01-01", billing_period_end: "2026-01-31", previous_reading: 22000, current_reading: 23500, consumption: 1500, consumption_unit: "kWh" },
      { service_type: "مياه", provider: "شركة المياه الوطنية", facility: "المبنى الإداري", bill_date: "2026-02-12", due_date: "2026-03-12", amount: 2100, subscriber_name: "حساب مياه الإداري", meter_number: "WT-005680", account_number: "4002-003", cost_center: "CC-002", billing_period_start: "2026-01-01", billing_period_end: "2026-01-31", previous_reading: 550, current_reading: 680, consumption: 130, consumption_unit: "م³" },
      { service_type: "اتصالات", provider: "شركة الاتصالات السعودية STC", facility: "مبنى الخدمات", bill_date: "2026-02-18", due_date: "2026-03-18", amount: 3100, subscriber_name: "خط اتصالات الخدمات", account_number: "4003-003", cost_center: "CC-003" },
    ];

    try {
      for (const bill of demoData) {
        await createBill.mutateAsync(bill);
      }
      // Mark some as paid
      await new Promise(r => setTimeout(r, 1000));
      const freshBills = (await supabase.from("service_bills").select("*").order("created_at", { ascending: false }).limit(12)).data || [];
      const paidStatuses = [true, true, true, true, false, false, true, false, true, false, true, false];
      for (let i = 0; i < Math.min(freshBills.length, paidStatuses.length); i++) {
        if (paidStatuses[i]) {
          await supabase.from("service_bills").update({
            status: "مسددة",
            payment_date: "2026-03-01",
            payment_method: "تحويل بنكي",
            payment_reference: `PAY-${String(i + 1).padStart(4, "0")}`,
          } as any).eq("id", freshBills[i].id);
        } else if (i % 3 === 0) {
          await supabase.from("service_bills").update({ status: "متأخرة" } as any).eq("id", freshBills[i].id);
        }
      }
      toast.success("تم إضافة البيانات التجريبية بنجاح", { description: `${demoData.length} فاتورة` });
    } catch (e: any) {
      toast.error("فشل إضافة البيانات", { description: e.message });
    } finally {
      setSeeding(false);
    }
  };

  // Unique providers & facilities
  const providers = useMemo(() => [...new Set(allBills.map(b => b.provider))], [allBills]);
  const facilities = useMemo(() => [...new Set(allBills.map(b => b.facility))], [allBills]);

  // Period filtering
  const now = new Date();
  const currentMonth = now.toISOString().slice(0, 7);
  const currentYear = now.getFullYear().toString();
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().slice(0, 7);
  const currentQuarter = Math.ceil((now.getMonth() + 1) / 3);

  const filterByPeriod = (b: ServiceBill) => {
    if (periodFilter === "all") return true;
    const date = b.payment_date || b.bill_date;
    if (periodFilter === "month") return date.startsWith(currentMonth);
    if (periodFilter === "lastMonth") return date.startsWith(lastMonth);
    if (periodFilter === "quarter") {
      const m = new Date(date).getMonth() + 1;
      return Math.ceil(m / 3) === currentQuarter && date.startsWith(currentYear);
    }
    if (periodFilter === "year") return date.startsWith(currentYear);
    return true;
  };

  const filtered = allBills.filter(b => {
    if (search && !b.bill_number.includes(search) && !b.provider.includes(search) && !b.facility.includes(search) && !(b.subscriber_name || "").includes(search)) return false;
    if (typeFilter !== "all" && b.service_type !== typeFilter) return false;
    if (statusFilter !== "all" && b.status !== statusFilter) return false;
    if (providerFilter !== "all" && b.provider !== providerFilter) return false;
    if (facilityFilter !== "all" && b.facility !== facilityFilter) return false;
    if (!filterByPeriod(b)) return false;
    return true;
  });

  // ===== Statistics =====
  const paidBills = allBills.filter(b => b.status === "مسددة");
  const unpaidBills = allBills.filter(b => b.status !== "مسددة");
  const overdueBills = allBills.filter(b => b.status === "متأخرة" || (b.due_date && new Date(b.due_date) < now && b.status !== "مسددة"));
  const totalPaid = paidBills.reduce((s, b) => s + b.total_amount, 0);
  const totalUnpaid = unpaidBills.reduce((s, b) => s + b.total_amount, 0);
  const totalOverdue = overdueBills.reduce((s, b) => s + b.total_amount, 0);
  const thisMonthPaid = paidBills.filter(b => (b.payment_date || "").startsWith(currentMonth));
  const thisMonthTotal = thisMonthPaid.reduce((s, b) => s + b.total_amount, 0);
  const avgBillAmount = allBills.length > 0 ? allBills.reduce((s, b) => s + b.total_amount, 0) / allBills.length : 0;

  // ===== Charts Data =====
  const byServiceType = useMemo(() =>
    SERVICE_TYPES.map(st => ({
      name: st.label,
      value: allBills.filter(b => b.service_type === st.value).reduce((s, b) => s + b.total_amount, 0),
      paid: paidBills.filter(b => b.service_type === st.value).reduce((s, b) => s + b.total_amount, 0),
      unpaid: unpaidBills.filter(b => b.service_type === st.value).reduce((s, b) => s + b.total_amount, 0),
      count: allBills.filter(b => b.service_type === st.value).length,
      color: st.color,
    })).filter(d => d.value > 0),
    [allBills, paidBills, unpaidBills]
  );

  const byProvider = useMemo(() =>
    providers.map(p => ({
      name: p,
      total: allBills.filter(b => b.provider === p).reduce((s, b) => s + b.total_amount, 0),
      paid: paidBills.filter(b => b.provider === p).reduce((s, b) => s + b.total_amount, 0),
      count: allBills.filter(b => b.provider === p).length,
    })).sort((a, b) => b.total - a.total).slice(0, 8),
    [allBills, paidBills, providers]
  );

  const byStatus = useMemo(() => {
    const statuses = [...new Set(allBills.map(b => b.status))];
    return statuses.map(s => ({
      name: s,
      value: allBills.filter(b => b.status === s).reduce((t, b) => t + b.total_amount, 0),
      count: allBills.filter(b => b.status === s).length,
    }));
  }, [allBills]);

  const monthlyTrend = useMemo(() => {
    const months: Record<string, { month: string; total: number; paid: number; count: number }> = {};
    allBills.forEach(b => {
      const m = b.bill_date.slice(0, 7);
      if (!months[m]) months[m] = { month: m, total: 0, paid: 0, count: 0 };
      months[m].total += b.total_amount;
      months[m].count++;
      if (b.status === "مسددة") months[m].paid += b.total_amount;
    });
    return Object.values(months).sort((a, b) => a.month.localeCompare(b.month)).slice(-12);
  }, [allBills]);

  const byFacility = useMemo(() =>
    facilities.map(f => ({
      name: f,
      total: allBills.filter(b => b.facility === f).reduce((s, b) => s + b.total_amount, 0),
      count: allBills.filter(b => b.facility === f).length,
    })).sort((a, b) => b.total - a.total).slice(0, 8),
    [allBills, facilities]
  );

  // ===== AI Analysis =====
  const handleAIAnalysis = async (type: string) => {
    setAiLoading(true);
    setShowAI(true);
    try {
      const { data, error } = await supabase.functions.invoke("services-ai", {
        body: {
          type,
          module: "service_bills",
          context: {
            totalBills: allBills.length,
            paidCount: paidBills.length,
            unpaidCount: unpaidBills.length,
            overdueCount: overdueBills.length,
            totalPaid,
            totalUnpaid,
            totalOverdue,
            avgBillAmount: Math.round(avgBillAmount),
            byServiceType: byServiceType.map(s => ({ type: s.name, total: s.value, count: s.count })),
            byProvider: byProvider.map(p => ({ provider: p.name, total: p.total, count: p.count })),
            monthlyTrend: monthlyTrend.map(m => ({ month: m.month, total: m.total, paid: m.paid })),
          },
        },
      });
      if (error) throw error;
      setAiResult(data?.result || data?.text || "لم يتم الحصول على نتائج");
    } catch (e: any) {
      toast.error("فشل التحليل الذكي", { description: e.message });
      setAiResult("حدث خطأ أثناء التحليل");
    } finally {
      setAiLoading(false);
    }
  };

  // ===== Export =====
  const handleExportCSV = () => {
    const headers = ["رقم الفاتورة", "نوع الخدمة", "المزود", "المرفق", "تاريخ الفاتورة", "المبلغ", "الضريبة", "الإجمالي", "الحالة", "تاريخ السداد", "اسم المشترك", "رقم الحساب"];
    const rows = filtered.map(b => [
      b.bill_number, b.service_type, b.provider, b.facility, b.bill_date,
      b.amount, b.vat_amount, b.total_amount, b.status, b.payment_date || "",
      b.subscriber_name || "", b.account_number || "",
    ]);
    const csv = "\uFEFF" + [headers, ...rows].map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `تقرير_الفواتير_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click(); URL.revokeObjectURL(url);
    toast.success("تم تصدير التقرير بنجاح");
  };

  const handlePrint = () => {
    const printContent = `
      <html dir="rtl"><head><meta charset="utf-8"><title>تقرير الفواتير</title>
      <style>body{font-family:Arial;padding:20px}table{width:100%;border-collapse:collapse;margin-top:20px}
      th,td{border:1px solid #ddd;padding:8px;text-align:right;font-size:12px}th{background:#f5f5f5}
      .header{text-align:center;margin-bottom:20px}h1{font-size:18px}
      .stats{display:flex;gap:20px;margin:15px 0;justify-content:center}
      .stat{border:1px solid #ddd;padding:10px 20px;border-radius:8px;text-align:center}
      .stat-value{font-size:20px;font-weight:bold;color:#333}
      .stat-label{font-size:11px;color:#777}</style></head><body>
      <div class="header"><h1>تقرير فواتير الخدمات</h1>
      <p>تاريخ التقرير: ${new Date().toLocaleDateString("ar-SA")}</p>
      <p>عدد الفواتير: ${filtered.length} | الفلاتر: ${statusFilter !== "all" ? statusFilter : "الكل"} - ${typeFilter !== "all" ? typeFilter : "الكل"}</p></div>
      <div class="stats">
        <div class="stat"><div class="stat-value">${totalPaid.toLocaleString()}</div><div class="stat-label">إجمالي المسدد (ر.س)</div></div>
        <div class="stat"><div class="stat-value">${totalUnpaid.toLocaleString()}</div><div class="stat-label">إجمالي غير المسدد (ر.س)</div></div>
        <div class="stat"><div class="stat-value">${allBills.length}</div><div class="stat-label">إجمالي الفواتير</div></div>
      </div>
      <table><thead><tr><th>رقم الفاتورة</th><th>نوع الخدمة</th><th>المزود</th><th>المرفق</th><th>التاريخ</th><th>المبلغ</th><th>الضريبة</th><th>الإجمالي</th><th>الحالة</th><th>تاريخ السداد</th></tr></thead>
      <tbody>${filtered.map(b => `<tr><td>${b.bill_number}</td><td>${b.service_type}</td><td>${b.provider}</td><td>${b.facility}</td><td>${b.bill_date}</td><td>${b.amount.toLocaleString()}</td><td>${b.vat_amount.toLocaleString()}</td><td>${b.total_amount.toLocaleString()}</td><td>${b.status}</td><td>${b.payment_date || "-"}</td></tr>`).join("")}</tbody>
      <tfoot><tr><th colspan="7">الإجمالي</th><th>${filtered.reduce((s, b) => s + b.total_amount, 0).toLocaleString()} ر.س</th><th colspan="2"></th></tr></tfoot></table>
      </body></html>`;
    const w = window.open("", "_blank");
    w?.document.write(printContent);
    w?.document.close();
    w?.print();
  };

  return (
    <Layout title="تقارير الفواتير">
      <div className="space-y-6" dir="rtl">
        <div className="grid grid-cols-[1fr_auto] items-center gap-3">
          <div>
            <h1 className="text-2xl font-bold text-foreground">تقارير الفواتير</h1>
            <p className="text-muted-foreground text-sm">تقارير وإحصائيات شاملة لجميع فواتير الخدمات والمدفوعات</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            {allBills.length === 0 && (
              <Button variant="outline" size="sm" onClick={handleSeedDemoData} disabled={seeding}>
                {seeding ? <Loader2 className="h-4 w-4 me-1 animate-spin" /> : <FileText className="h-4 w-4 me-1" />}
                {seeding ? "جاري الإضافة..." : "بيانات تجريبية"}
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => handleAIAnalysis("analyze_consumption")}>
              <Sparkles className="h-4 w-4 me-1" /> تحليل ذكي
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportCSV}>
              <Download className="h-4 w-4 me-1" /> تصدير Excel
            </Button>
            <Button variant="outline" size="sm" onClick={handlePrint}>
              <Printer className="h-4 w-4 me-1" /> طباعة
            </Button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3" dir="rtl">
          <StatCard title="إجمالي الفواتير" value={allBills.length} icon={FileText} variant="violet" unit="فاتورة" />
          <StatCard title="المسددة" value={paidBills.length} icon={CheckCircle} variant="emerald" trend={paidBills.length > 0 && allBills.length > 0 ? { value: `${Math.round(paidBills.length / allBills.length * 100)}%`, isPositive: true } : undefined} unit="فاتورة" />
          <StatCard title="غير المسددة" value={unpaidBills.length} icon={DollarSign} variant="amber" unit="فاتورة" />
          <StatCard title="المتأخرة" value={overdueBills.length} icon={Calendar} variant="rose" trend={overdueBills.length > 0 ? { value: "تنبيه", isPositive: false } : undefined} unit="فاتورة" />
          <StatCard title="إجمالي المسدد" value={`${(totalPaid / 1000).toFixed(1)}K`} icon={CreditCard} variant="sky" unit="ر.س" />
          <StatCard title="هذا الشهر" value={`${(thisMonthTotal / 1000).toFixed(1)}K`} icon={TrendingUp} variant="teal" unit="ر.س" />
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
          <TabsList className="inline-flex h-12 items-center gap-1 rounded-xl bg-muted/60 backdrop-blur-sm p-1.5 text-muted-foreground border border-border/40 shadow-sm w-auto">
            <TabsTrigger value="overview" className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md"><BarChart3 className="h-4 w-4" /> نظرة عامة</TabsTrigger>
            <TabsTrigger value="bills" className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md"><FileText className="h-4 w-4" /> جدول الفواتير</TabsTrigger>
            <TabsTrigger value="byService" className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md"><PieChart className="h-4 w-4" /> حسب الخدمة</TabsTrigger>
            <TabsTrigger value="byProvider" className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md"><Building2 className="h-4 w-4" /> حسب المزود</TabsTrigger>
            <TabsTrigger value="trends" className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md"><TrendingUp className="h-4 w-4" /> الاتجاهات</TabsTrigger>
            <TabsTrigger value="kpis" className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md"><Target className="h-4 w-4" /> المؤشرات</TabsTrigger>
          </TabsList>

          {/* ===== OVERVIEW ===== */}
          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4" dir="rtl">
              {/* Pie - By Service */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><PieChart className="h-4 w-4 text-primary" /> توزيع التكاليف حسب الخدمة</CardTitle></CardHeader>
                <CardContent>
                  {byServiceType.length > 0 ? (
                    <ResponsiveContainer width="100%" height={250}>
                      <RechartsPie>
                        <Pie data={byServiceType} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                          {byServiceType.map((d, i) => <Cell key={i} fill={d.color} />)}
                        </Pie>
                        <Tooltip formatter={(v: number) => `${v.toLocaleString()} ر.س`} />
                      </RechartsPie>
                    </ResponsiveContainer>
                  ) : <p className="text-center text-muted-foreground py-8">لا توجد بيانات</p>}
                </CardContent>
              </Card>

              {/* Bar - By Status */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><BarChart3 className="h-4 w-4 text-primary" /> توزيع الفواتير حسب الحالة</CardTitle></CardHeader>
                <CardContent>
                  {byStatus.length > 0 ? (
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={byStatus}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" fontSize={12} />
                        <YAxis fontSize={12} />
                        <Tooltip formatter={(v: number) => `${v.toLocaleString()} ر.س`} />
                        <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : <p className="text-center text-muted-foreground py-8">لا توجد بيانات</p>}
                </CardContent>
              </Card>

              {/* Monthly Trend */}
              <Card className="lg:col-span-2">
                <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><TrendingUp className="h-4 w-4 text-primary" /> اتجاه التكاليف الشهرية</CardTitle></CardHeader>
                <CardContent>
                  {monthlyTrend.length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <AreaChart data={monthlyTrend}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="month" fontSize={11} />
                        <YAxis fontSize={11} />
                        <Tooltip formatter={(v: number) => `${v.toLocaleString()} ر.س`} />
                        <Legend />
                        <Area type="monotone" dataKey="total" name="الإجمالي" stroke="hsl(var(--primary))" fill="hsl(var(--primary) / 0.15)" />
                        <Area type="monotone" dataKey="paid" name="المسدد" stroke="hsl(120, 60%, 45%)" fill="hsl(120, 60%, 45%, 0.15)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : <p className="text-center text-muted-foreground py-8">لا توجد بيانات</p>}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* ===== BILLS TABLE ===== */}
          <TabsContent value="bills" className="space-y-4">
            {/* Filters */}
            <Card>
              <CardContent className="p-3">
                <div className="grid grid-cols-[auto_1fr_repeat(5,auto)] gap-2 items-center" dir="rtl">
                  <div className="relative flex-1 min-w-[180px]">
                    <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="بحث بالرقم، المزود، المرفق..." value={search} onChange={e => setSearch(e.target.value)} className="ps-9 h-9" />
                  </div>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-[130px] h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>{STATUS_OPTIONS.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
                  </Select>
                  <Select value={typeFilter} onValueChange={setTypeFilter}>
                    <SelectTrigger className="w-[120px] h-9"><SelectValue placeholder="نوع الخدمة" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">الكل</SelectItem>
                      {SERVICE_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Select value={providerFilter} onValueChange={setProviderFilter}>
                    <SelectTrigger className="w-[130px] h-9"><SelectValue placeholder="المزود" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">جميع المزودين</SelectItem>
                      {providers.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Select value={facilityFilter} onValueChange={setFacilityFilter}>
                    <SelectTrigger className="w-[130px] h-9"><SelectValue placeholder="المرفق" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">جميع المرافق</SelectItem>
                      {facilities.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Select value={periodFilter} onValueChange={setPeriodFilter}>
                    <SelectTrigger className="w-[130px] h-9"><SelectValue placeholder="الفترة" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">جميع الفترات</SelectItem>
                      <SelectItem value="month">هذا الشهر</SelectItem>
                      <SelectItem value="lastMonth">الشهر السابق</SelectItem>
                      <SelectItem value="quarter">هذا الربع</SelectItem>
                      <SelectItem value="year">هذه السنة</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Summary */}
            <div className="grid grid-cols-3 gap-4 text-sm text-muted-foreground" dir="rtl">
              <div className="rounded-lg border border-border/60 bg-card p-3 text-center">
                <p className="text-xs text-muted-foreground">عدد النتائج</p>
                <p className="text-lg font-extrabold text-foreground">{filtered.length}</p>
              </div>
              <div className="rounded-lg border border-border/60 bg-card p-3 text-center">
                <p className="text-xs text-muted-foreground">الإجمالي</p>
                <p className="text-lg font-extrabold text-foreground">{filtered.reduce((s, b) => s + b.total_amount, 0).toLocaleString()} ر.س</p>
              </div>
              <div className="rounded-lg border border-border/60 bg-card p-3 text-center">
                <p className="text-xs text-muted-foreground">المسدد</p>
                <p className="text-lg font-extrabold text-emerald-600">{filtered.filter(b => b.status === "مسددة").reduce((s, b) => s + b.total_amount, 0).toLocaleString()} ر.س</p>
              </div>
            </div>

            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>رقم الفاتورة</TableHead>
                      <TableHead>نوع الخدمة</TableHead>
                      <TableHead>المزود</TableHead>
                      <TableHead>المرفق</TableHead>
                      <TableHead>تاريخ الفاتورة</TableHead>
                      <TableHead>المبلغ</TableHead>
                      <TableHead>الضريبة</TableHead>
                      <TableHead>الإجمالي</TableHead>
                      <TableHead>الحالة</TableHead>
                      <TableHead>تاريخ السداد</TableHead>
                      <TableHead>إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      <TableRow><TableCell colSpan={11} className="text-center py-8"><Loader2 className="h-5 w-5 animate-spin mx-auto" /></TableCell></TableRow>
                    ) : filtered.length === 0 ? (
                      <TableRow><TableCell colSpan={11} className="text-center py-8 text-muted-foreground">لا توجد فواتير مطابقة للفلاتر</TableCell></TableRow>
                    ) : (
                      filtered.map(bill => {
                        const st = SERVICE_TYPES.find(t => t.value === bill.service_type);
                        const Icon = st?.icon || FileText;
                        return (
                          <TableRow key={bill.id}>
                            <TableCell className="font-mono text-xs">{bill.bill_number}</TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1.5">
                                <Icon className="h-4 w-4" style={{ color: st?.color }} />
                                {bill.service_type}
                              </div>
                            </TableCell>
                            <TableCell>{bill.provider}</TableCell>
                            <TableCell className="text-xs">{bill.facility}</TableCell>
                            <TableCell className="text-xs">{bill.bill_date}</TableCell>
                            <TableCell>{bill.amount.toLocaleString()}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{bill.vat_amount.toLocaleString()}</TableCell>
                            <TableCell className="font-bold">{bill.total_amount.toLocaleString()} ر.س</TableCell>
                            <TableCell><Badge variant={getStatusVariant(bill.status)}>{bill.status}</Badge></TableCell>
                            <TableCell className="text-xs">{bill.payment_date || "-"}</TableCell>
                            <TableCell>
                              <RowActionsMenu
                                onView={() => { setSelectedBill(bill); setShowDetail(true); }}
                                onPrint={() => {
                                  const w = window.open("", "_blank");
                                  w?.document.write(`<html dir="rtl"><head><meta charset="utf-8"><title>فاتورة ${bill.bill_number}</title><style>body{font-family:Arial;padding:30px}.field{margin:8px 0}.label{font-weight:bold;color:#555}.value{margin-inline-start:8px}table{width:100%;margin-top:20px;border-collapse:collapse}th,td{border:1px solid #ddd;padding:8px;text-align:right}</style></head><body><h2>تفاصيل الفاتورة: ${bill.bill_number}</h2><div class="field"><span class="label">نوع الخدمة:</span><span class="value">${bill.service_type}</span></div><div class="field"><span class="label">المزود:</span><span class="value">${bill.provider}</span></div><div class="field"><span class="label">المرفق:</span><span class="value">${bill.facility}</span></div><div class="field"><span class="label">المبلغ:</span><span class="value">${bill.amount.toLocaleString()} ر.س</span></div><div class="field"><span class="label">الضريبة:</span><span class="value">${bill.vat_amount.toLocaleString()} ر.س</span></div><div class="field"><span class="label">الإجمالي:</span><span class="value">${bill.total_amount.toLocaleString()} ر.س</span></div><div class="field"><span class="label">الحالة:</span><span class="value">${bill.status}</span></div><div class="field"><span class="label">تاريخ السداد:</span><span class="value">${bill.payment_date || "-"}</span></div></body></html>`);
                                  w?.document.close(); w?.print();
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

          {/* ===== BY SERVICE ===== */}
          <TabsContent value="byService" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4" dir="rtl">
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">توزيع التكاليف حسب نوع الخدمة</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <RechartsPie>
                      <Pie data={byServiceType} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                        {byServiceType.map((d, i) => <Cell key={i} fill={d.color} />)}
                      </Pie>
                      <Tooltip formatter={(v: number) => `${v.toLocaleString()} ر.س`} />
                      <Legend />
                    </RechartsPie>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">المسدد vs غير المسدد حسب الخدمة</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={byServiceType}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" fontSize={12} />
                      <YAxis fontSize={12} />
                      <Tooltip formatter={(v: number) => `${v.toLocaleString()} ر.س`} />
                      <Legend />
                      <Bar dataKey="paid" name="مسدد" fill="hsl(120, 60%, 45%)" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="unpaid" name="غير مسدد" fill="hsl(0, 72%, 55%)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* Service Type Summary Table */}
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">ملخص حسب نوع الخدمة</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>نوع الخدمة</TableHead>
                      <TableHead>عدد الفواتير</TableHead>
                      <TableHead>إجمالي المبلغ</TableHead>
                      <TableHead>المسدد</TableHead>
                      <TableHead>غير المسدد</TableHead>
                      <TableHead>نسبة السداد</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {byServiceType.map(s => (
                      <TableRow key={s.name}>
                        <TableCell className="font-medium">{s.name}</TableCell>
                        <TableCell>{s.count}</TableCell>
                        <TableCell>{s.value.toLocaleString()} ر.س</TableCell>
                        <TableCell className="text-green-600">{s.paid.toLocaleString()} ر.س</TableCell>
                        <TableCell className="text-red-600">{s.unpaid.toLocaleString()} ر.س</TableCell>
                        <TableCell><Badge variant={s.value > 0 && s.paid / s.value > 0.8 ? "default" : "secondary"}>{s.value > 0 ? Math.round(s.paid / s.value * 100) : 0}%</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ===== BY PROVIDER ===== */}
          <TabsContent value="byProvider" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4" dir="rtl">
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">توزيع التكاليف حسب المزود</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={byProvider} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" fontSize={11} />
                      <YAxis type="category" dataKey="name" fontSize={11} width={100} />
                      <Tooltip formatter={(v: number) => `${v.toLocaleString()} ر.س`} />
                      <Legend />
                      <Bar dataKey="total" name="الإجمالي" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                      <Bar dataKey="paid" name="المسدد" fill="hsl(120, 60%, 45%)" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">توزيع التكاليف حسب المرفق</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={byFacility} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" fontSize={11} />
                      <YAxis type="category" dataKey="name" fontSize={11} width={100} />
                      <Tooltip formatter={(v: number) => `${v.toLocaleString()} ر.س`} />
                      <Bar dataKey="total" name="الإجمالي" fill="hsl(270, 50%, 55%)" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">ملخص حسب المزود</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>المزود</TableHead>
                      <TableHead>عدد الفواتير</TableHead>
                      <TableHead>إجمالي المبلغ</TableHead>
                      <TableHead>المسدد</TableHead>
                      <TableHead>نسبة السداد</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {byProvider.map(p => (
                      <TableRow key={p.name}>
                        <TableCell className="font-medium">{p.name}</TableCell>
                        <TableCell>{p.count}</TableCell>
                        <TableCell>{p.total.toLocaleString()} ر.س</TableCell>
                        <TableCell className="text-green-600">{p.paid.toLocaleString()} ر.س</TableCell>
                        <TableCell><Badge variant={p.total > 0 && p.paid / p.total > 0.8 ? "default" : "secondary"}>{p.total > 0 ? Math.round(p.paid / p.total * 100) : 0}%</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="trends" className="space-y-4">
            {/* Trend KPI Summary */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3" dir="rtl">
              <StatCard title="متوسط الفاتورة" value={allBills.length > 0 ? `${Math.round(avgBillAmount).toLocaleString()}` : "0"} icon={BarChart3} variant="sky" unit="ر.س" />
              <StatCard title="أعلى فاتورة" value={allBills.length > 0 ? `${Math.max(...allBills.map(b => b.total_amount)).toLocaleString()}` : "0"} icon={TrendingUp} variant="rose" unit="ر.س" />
              <StatCard title="نسبة السداد" value={allBills.length > 0 ? `${Math.round(paidBills.length / allBills.length * 100)}%` : "0%"} icon={CheckCircle} variant="emerald" />
              <StatCard title="إجمالي المتأخر" value={`${(totalOverdue / 1000).toFixed(1)}K`} icon={Calendar} variant="amber" unit="ر.س" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4" dir="rtl">
              <Card className="lg:col-span-2">
                <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><TrendingUp className="h-4 w-4 text-primary" /> اتجاه الفواتير الشهري (آخر 12 شهر)</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={350}>
                    <LineChart data={monthlyTrend}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" fontSize={11} />
                      <YAxis fontSize={11} />
                      <Tooltip formatter={(v: number) => `${v.toLocaleString()} ر.س`} />
                      <Legend />
                      <Line type="monotone" dataKey="total" name="إجمالي التكلفة" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 4 }} />
                      <Line type="monotone" dataKey="paid" name="المسدد" stroke="hsl(120, 60%, 45%)" strokeWidth={2} dot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">عدد الفواتير الشهري</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={monthlyTrend}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" fontSize={11} />
                      <YAxis fontSize={11} />
                      <Tooltip />
                      <Bar dataKey="count" name="عدد الفواتير" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">المسدد مقابل الإجمالي شهرياً</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={280}>
                    <AreaChart data={monthlyTrend}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" fontSize={11} />
                      <YAxis fontSize={11} />
                      <Tooltip formatter={(v: number) => `${v.toLocaleString()} ر.س`} />
                      <Legend />
                      <Area type="monotone" dataKey="total" name="الإجمالي" stroke="hsl(var(--primary))" fill="hsl(var(--primary) / 0.15)" />
                      <Area type="monotone" dataKey="paid" name="المسدد" stroke="hsl(120, 60%, 45%)" fill="hsl(120, 60%, 45%, 0.15)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* ===== KPIs ===== */}
          <TabsContent value="kpis" className="space-y-6">
            {(() => {
              // Calculate KPIs per service type
              const kpiData = SERVICE_TYPES.map(st => {
                const typeBills = allBills.filter(b => b.service_type === st.value);
                const typePaid = typeBills.filter(b => b.status === "مسددة");
                const typeOverdue = typeBills.filter(b => b.status === "متأخرة" || (b.due_date && new Date(b.due_date) < now && b.status !== "مسددة"));
                const totalCost = typeBills.reduce((s, b) => s + b.total_amount, 0);
                const paidCost = typePaid.reduce((s, b) => s + b.total_amount, 0);
                const avgCost = typeBills.length > 0 ? totalCost / typeBills.length : 0;
                const totalConsumption = typeBills.reduce((s, b) => s + (b.consumption || 0), 0);
                const paymentRatio = typeBills.length > 0 ? Math.round(typePaid.length / typeBills.length * 100) : 0;
                const overdueRatio = typeBills.length > 0 ? Math.round(typeOverdue.length / typeBills.length * 100) : 0;

                // Month-over-month comparison
                const thisMonthBills = typeBills.filter(b => b.bill_date.startsWith(currentMonth));
                const lastMonthBills = typeBills.filter(b => b.bill_date.startsWith(lastMonth));
                const thisMonthCost = thisMonthBills.reduce((s, b) => s + b.total_amount, 0);
                const lastMonthCost = lastMonthBills.reduce((s, b) => s + b.total_amount, 0);
                const costChange = lastMonthCost > 0 ? Math.round(((thisMonthCost - lastMonthCost) / lastMonthCost) * 100) : 0;
                const thisMonthConsumption = thisMonthBills.reduce((s, b) => s + (b.consumption || 0), 0);
                const lastMonthConsumption = lastMonthBills.reduce((s, b) => s + (b.consumption || 0), 0);
                const consumptionChange = lastMonthConsumption > 0 ? Math.round(((thisMonthConsumption - lastMonthConsumption) / lastMonthConsumption) * 100) : 0;

                return {
                  ...st,
                  billCount: typeBills.length,
                  totalCost,
                  paidCost,
                  avgCost,
                  totalConsumption,
                  consumptionUnit: typeBills.find(b => b.consumption_unit)?.consumption_unit || (st.value === "كهرباء" ? "kWh" : st.value === "مياه" ? "م³" : ""),
                  paymentRatio,
                  overdueRatio,
                  overdueCount: typeOverdue.length,
                  costChange,
                  consumptionChange,
                  thisMonthCost,
                  lastMonthCost,
                };
              });

              // Targets
              const targets = {
                "كهرباء": { consumptionTarget: "خفض ≥ 10%", baselineLabel: "kWh/شهر", method: "مقارنة بالخط الأساس" },
                "مياه": { consumptionTarget: "خفض ≥ 8%", baselineLabel: "م³/شهر", method: "مقارنة بالخط الأساس" },
                "اتصالات": { consumptionTarget: "تحسين ≥ 5%", baselineLabel: "ر.س/شهر", method: "مقارنة بالفترة السابقة" },
                "إنترنت": { consumptionTarget: "تحسين ≥ 5%", baselineLabel: "ر.س/شهر", method: "مقارنة بالفترة السابقة" },
              };

              return (
                <>
                  {/* Global KPI Summary */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3" dir="rtl">
                    <StatCard title="معدل السداد العام" value={allBills.length > 0 ? `${Math.round(paidBills.length / allBills.length * 100)}%` : "0%"} icon={Gauge} variant="emerald" subtitle="نسبة الفواتير المسددة" />
                    <StatCard title="معدل الانحرافات المغلقة" value={overdueBills.length > 0 ? `${Math.round((1 - overdueBills.length / allBills.length) * 100)}%` : "100%"} icon={Target} variant="sky" subtitle="المستهدف: ≥ 90% خلال 30 يوم" />
                    <StatCard title="متوسط التكلفة الشهرية" value={monthlyTrend.length > 0 ? `${Math.round(monthlyTrend.reduce((s, m) => s + m.total, 0) / monthlyTrend.length).toLocaleString()}` : "0"} icon={BarChart3} variant="amber" unit="ر.س" />
                    <StatCard title="فواتير متأخرة" value={overdueBills.length} icon={AlertTriangle} variant="rose" unit="فاتورة" trend={overdueBills.length > 0 ? { value: "يتطلب متابعة", isPositive: false } : undefined} />
                  </div>

                  {/* Per-Service KPI Cards */}
                  {kpiData.map(service => {
                    const Icon = service.icon;
                    const target = targets[service.value as keyof typeof targets];
                    return (
                      <Card key={service.value} className="overflow-hidden">
                        <CardHeader className="pb-3 border-b border-border/40">
                          <CardTitle className="text-base flex items-center gap-2">
                            <div className="p-2 rounded-xl shadow-sm" style={{ backgroundColor: `${service.color}20` }}>
                              <Icon className="h-5 w-5" style={{ color: service.color }} />
                            </div>
                            مؤشرات {service.label}
                            <Badge variant="outline" className="ms-auto">{service.billCount} فاتورة</Badge>
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-4">
                          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 mb-4" dir="rtl">
                            <div className="rounded-xl border border-border/50 bg-muted/30 p-3 text-center">
                              <p className="text-[10px] text-muted-foreground mb-1">إجمالي التكلفة</p>
                              <p className="text-lg font-extrabold text-foreground">{service.totalCost.toLocaleString()}</p>
                              <p className="text-[10px] text-muted-foreground">ر.س</p>
                            </div>
                            <div className="rounded-xl border border-border/50 bg-muted/30 p-3 text-center">
                              <p className="text-[10px] text-muted-foreground mb-1">متوسط الفاتورة</p>
                              <p className="text-lg font-extrabold text-foreground">{Math.round(service.avgCost).toLocaleString()}</p>
                              <p className="text-[10px] text-muted-foreground">ر.س</p>
                            </div>
                            {service.totalConsumption > 0 && (
                              <div className="rounded-xl border border-border/50 bg-muted/30 p-3 text-center">
                                <p className="text-[10px] text-muted-foreground mb-1">إجمالي الاستهلاك</p>
                                <p className="text-lg font-extrabold text-foreground">{service.totalConsumption.toLocaleString()}</p>
                                <p className="text-[10px] text-muted-foreground">{service.consumptionUnit}</p>
                              </div>
                            )}
                            <div className="rounded-xl border border-border/50 bg-muted/30 p-3 text-center">
                              <p className="text-[10px] text-muted-foreground mb-1">نسبة السداد</p>
                              <p className={`text-lg font-extrabold ${service.paymentRatio >= 80 ? "text-emerald-600" : service.paymentRatio >= 50 ? "text-amber-600" : "text-rose-600"}`}>{service.paymentRatio}%</p>
                            </div>
                            <div className="rounded-xl border border-border/50 bg-muted/30 p-3 text-center">
                              <p className="text-[10px] text-muted-foreground mb-1">تغير التكلفة</p>
                              <div className="flex items-center justify-center gap-1">
                                {service.costChange <= 0 ? <ArrowDownRight className="h-4 w-4 text-emerald-600" /> : <ArrowUpRight className="h-4 w-4 text-rose-600" />}
                                <p className={`text-lg font-extrabold ${service.costChange <= 0 ? "text-emerald-600" : "text-rose-600"}`}>{Math.abs(service.costChange)}%</p>
                              </div>
                              <p className="text-[10px] text-muted-foreground">مقارنة بالشهر السابق</p>
                            </div>
                            <div className="rounded-xl border border-border/50 bg-muted/30 p-3 text-center">
                              <p className="text-[10px] text-muted-foreground mb-1">المتأخرة</p>
                              <p className={`text-lg font-extrabold ${service.overdueCount === 0 ? "text-emerald-600" : "text-rose-600"}`}>{service.overdueCount}</p>
                              <p className="text-[10px] text-muted-foreground">فاتورة</p>
                            </div>
                          </div>

                          {/* KPI Table */}
                          <Table>
                            <TableHeader>
                              <TableRow className="bg-muted/30">
                                <TableHead className="text-xs font-bold">المؤشر (KPI)</TableHead>
                                <TableHead className="text-xs font-bold">طريقة القياس</TableHead>
                                <TableHead className="text-xs font-bold">خط الأساس (Baseline)</TableHead>
                                <TableHead className="text-xs font-bold">المستهدف خلال 12 شهر</TableHead>
                                <TableHead className="text-xs font-bold">الأداء الحالي</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              <TableRow>
                                <TableCell className="font-medium text-sm">خفض استهلاك {service.label}</TableCell>
                                <TableCell className="text-sm">{target?.baselineLabel} {target?.method}</TableCell>
                                <TableCell className="text-sm">يُثبت</TableCell>
                                <TableCell className="text-sm font-semibold">{target?.consumptionTarget}</TableCell>
                                <TableCell>
                                  <Badge variant={service.costChange <= 0 ? "default" : "destructive"} className="text-xs">
                                    {service.costChange <= 0 ? "↓" : "↑"} {Math.abs(service.costChange)}%
                                  </Badge>
                                </TableCell>
                              </TableRow>
                              <TableRow>
                                <TableCell className="font-medium text-sm">نسبة السداد في الموعد</TableCell>
                                <TableCell className="text-sm">% فواتير مسددة قبل الاستحقاق</TableCell>
                                <TableCell className="text-sm">يُثبت</TableCell>
                                <TableCell className="text-sm font-semibold">≥ 95%</TableCell>
                                <TableCell>
                                  <Badge variant={service.paymentRatio >= 95 ? "default" : service.paymentRatio >= 80 ? "secondary" : "destructive"} className="text-xs">
                                    {service.paymentRatio}%
                                  </Badge>
                                </TableCell>
                              </TableRow>
                              <TableRow>
                                <TableCell className="font-medium text-sm">معدل الانحرافات المغلقة</TableCell>
                                <TableCell className="text-sm">% انحرافات الاستهلاك التي عولجت</TableCell>
                                <TableCell className="text-sm">يُثبت</TableCell>
                                <TableCell className="text-sm font-semibold">≥ 90% خلال 30 يوم</TableCell>
                                <TableCell>
                                  <Badge variant={service.overdueRatio <= 10 ? "default" : "destructive"} className="text-xs">
                                    {100 - service.overdueRatio}%
                                  </Badge>
                                </TableCell>
                              </TableRow>
                            </TableBody>
                          </Table>
                        </CardContent>
                      </Card>
                    );
                  })}
                </>
              );
            })()}
          </TabsContent>
        </Tabs>

        {/* ===== Detail Sheet ===== */}
        <Sheet open={showDetail} onOpenChange={setShowDetail}>
          <SheetContent side="left" className="w-full sm:max-w-lg overflow-y-auto">
            <SheetHeader>
              <SheetTitle>تفاصيل الفاتورة: {selectedBill?.bill_number}</SheetTitle>
            </SheetHeader>
            {selectedBill && (
              <div className="space-y-4 mt-4">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  {[
                    ["نوع الخدمة", selectedBill.service_type],
                    ["المزود", selectedBill.provider],
                    ["رقم الحساب", selectedBill.account_number || "-"],
                    ["اسم المشترك", selectedBill.subscriber_name || "-"],
                    ["رقم العداد", selectedBill.meter_number || "-"],
                    ["المرفق", selectedBill.facility],
                    ["مركز التكلفة", selectedBill.cost_center || "-"],
                    ["تاريخ الفاتورة", selectedBill.bill_date],
                    ["تاريخ الاستحقاق", selectedBill.due_date || "-"],
                    ["فترة الفوترة", `${selectedBill.billing_period_start || "-"} → ${selectedBill.billing_period_end || "-"}`],
                    ["القراءة السابقة", selectedBill.previous_reading?.toString() || "-"],
                    ["القراءة الحالية", selectedBill.current_reading?.toString() || "-"],
                    ["الاستهلاك", selectedBill.consumption ? `${selectedBill.consumption} ${selectedBill.consumption_unit || ""}` : "-"],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <p className="text-muted-foreground text-xs">{label}</p>
                      <p className="font-medium">{value}</p>
                    </div>
                  ))}
                </div>
                <Separator />
                <div className="grid grid-cols-3 gap-3 text-sm">
                  <div>
                    <p className="text-muted-foreground text-xs">المبلغ</p>
                    <p className="font-bold">{selectedBill.amount.toLocaleString()} ر.س</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs">الضريبة</p>
                    <p className="font-bold">{selectedBill.vat_amount.toLocaleString()} ر.س</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs">الإجمالي</p>
                    <p className="font-bold text-primary">{selectedBill.total_amount.toLocaleString()} ر.س</p>
                  </div>
                </div>
                <Separator />
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-muted-foreground text-xs">الحالة</p>
                    <Badge variant={getStatusVariant(selectedBill.status)}>{selectedBill.status}</Badge>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs">تاريخ السداد</p>
                    <p className="font-medium">{selectedBill.payment_date || "-"}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs">طريقة السداد</p>
                    <p className="font-medium">{selectedBill.payment_method || "-"}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs">مرجع السداد</p>
                    <p className="font-medium">{selectedBill.payment_reference || "-"}</p>
                  </div>
                </div>
                {selectedBill.notes && (
                  <>
                    <Separator />
                    <div>
                      <p className="text-muted-foreground text-xs mb-1">ملاحظات</p>
                      <p className="text-sm">{selectedBill.notes}</p>
                    </div>
                  </>
                )}
              </div>
            )}
          </SheetContent>
        </Sheet>

        {/* ===== AI Sheet ===== */}
        <Sheet open={showAI} onOpenChange={setShowAI}>
          <SheetContent side="left" className="w-full sm:max-w-lg overflow-y-auto">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-primary" /> التحليل الذكي للفواتير</SheetTitle>
            </SheetHeader>
            <div className="mt-4 space-y-3">
              <div className="flex gap-2 flex-wrap">
                <Button size="sm" variant="outline" onClick={() => handleAIAnalysis("analyze_consumption")} disabled={aiLoading}>تحليل الاستهلاك</Button>
                <Button size="sm" variant="outline" onClick={() => handleAIAnalysis("predict_bills")} disabled={aiLoading}>توقع الفواتير</Button>
                <Button size="sm" variant="outline" onClick={() => handleAIAnalysis("optimization_suggestions")} disabled={aiLoading}>اقتراحات التوفير</Button>
                <Button size="sm" variant="outline" onClick={() => handleAIAnalysis("anomaly_detection")} disabled={aiLoading}>كشف الشذوذ</Button>
              </div>
              <Separator />
              {aiLoading ? (
                <div className="flex items-center justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /><span className="ms-2 text-muted-foreground">جاري التحليل...</span></div>
              ) : aiResult ? (
                <ScrollArea className="h-[500px]">
                  <div className="prose prose-sm max-w-none text-sm whitespace-pre-wrap">{aiResult}</div>
                </ScrollArea>
              ) : (
                <p className="text-center text-muted-foreground py-8">اختر نوع التحليل للبدء</p>
              )}
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </Layout>
  );
}
