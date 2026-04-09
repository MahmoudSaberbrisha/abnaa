import { useState } from "react";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/StatCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import {
  Zap, Droplets, Phone, Wifi, Bot, FileText, DollarSign,
  AlertTriangle, CheckCircle, TrendingUp, Calendar, Receipt
} from "lucide-react";
import {
  useServiceBills, usePaymentRequests, useServiceBillsStats, useServiceBillsAI
} from "@/hooks/useServiceBills";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import { useNavigate } from "react-router-dom";

const SERVICE_TYPES = [
  { value: "كهرباء", label: "كهرباء", icon: Zap, color: "hsl(43, 80%, 51%)" },
  { value: "مياه", label: "مياه", icon: Droplets, color: "hsl(210, 80%, 52%)" },
  { value: "اتصالات", label: "اتصالات", icon: Phone, color: "hsl(82, 53%, 49%)" },
  { value: "إنترنت", label: "إنترنت", icon: Wifi, color: "hsl(0, 72%, 55%)" },
];

export default function ServiceBillsDashboard() {
  const { data: bills } = useServiceBills();
  const { data: paymentRequests } = usePaymentRequests();
  const stats = useServiceBillsStats();
  const aiMutation = useServiceBillsAI();
  const navigate = useNavigate();

  const [showAI, setShowAI] = useState(false);
  const [aiResult, setAiResult] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  const handleAIAnalysis = async (type: "analyze_consumption" | "predict_bills" | "optimization_suggestions" | "anomaly_detection") => {
    setAiLoading(true);
    setShowAI(true);
    try {
      const result = await aiMutation.mutateAsync({ type, context: { bills: (bills || []).slice(0, 20), stats } });
      setAiResult(result?.result || result?.suggestion || JSON.stringify(result));
    } catch {
      setAiResult("تعذر الحصول على التحليل حالياً");
    }
    setAiLoading(false);
  };

  const typeDistribution = SERVICE_TYPES.map(t => ({
    name: t.label,
    value: (bills || []).filter(b => b.service_type === t.value).reduce((s, b) => s + b.total_amount, 0),
    color: t.color,
  })).filter(d => d.value > 0);

  const monthlyData = (() => {
    const months: Record<string, Record<string, number>> = {};
    (bills || []).forEach(b => {
      const m = b.bill_date.slice(0, 7);
      if (!months[m]) months[m] = { كهرباء: 0, مياه: 0, اتصالات: 0, إنترنت: 0 };
      months[m][b.service_type] = (months[m][b.service_type] || 0) + b.total_amount;
    });
    return Object.entries(months).sort().slice(-6).map(([month, d]) => ({ month, ...d }));
  })();

  return (
    <Layout title="فواتير الخدمات" subtitle="لوحة التحكم">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">لوحة تحكم فواتير الخدمات</h1>
            <p className="text-muted-foreground text-sm">نظرة شاملة على فواتير الكهرباء والمياه والاتصالات</p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-2"><Bot className="h-4 w-4" /> تحليل ذكي</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleAIAnalysis("analyze_consumption")}>
                <TrendingUp className="h-4 w-4 me-2" /> تحليل الاستهلاك
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleAIAnalysis("predict_bills")}>
                <Calendar className="h-4 w-4 me-2" /> توقع الفواتير القادمة
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleAIAnalysis("optimization_suggestions")}>
                <Zap className="h-4 w-4 me-2" /> اقتراحات الترشيد
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleAIAnalysis("anomaly_detection")}>
                <AlertTriangle className="h-4 w-4 me-2" /> كشف الحالات الشاذة
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard title="إجمالي الفواتير" value={stats.totalBills} icon={Receipt} variant="blue" className="cursor-pointer" />
          <StatCard title="فواتير غير مسددة" value={stats.unpaidBills} icon={AlertTriangle} variant="rose" className="cursor-pointer" />
          <StatCard title="فواتير مسددة" value={stats.paidBills} icon={CheckCircle} variant="green" className="cursor-pointer" />
          <StatCard title="إجمالي المبالغ" value={`${stats.totalAmount.toLocaleString()} ر.س`} icon={DollarSign} variant="warning" />
        </div>

        {/* Service Type Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {SERVICE_TYPES.map(st => {
            const Icon = st.icon;
            const total = (bills || []).filter(b => b.service_type === st.value).reduce((s, b) => s + b.total_amount, 0);
            const count = (bills || []).filter(b => b.service_type === st.value).length;
            return (
              <Card key={st.value} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate("/services/bills/list")}>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="p-2 rounded-lg" style={{ backgroundColor: st.color + "20" }}>
                    <Icon className="h-5 w-5" style={{ color: st.color }} />
                  </div>
                  <div>
                    <p className="text-sm font-medium">{st.label}</p>
                    <p className="text-lg font-bold">{total.toLocaleString()} <span className="text-xs text-muted-foreground">ر.س</span></p>
                    <p className="text-xs text-muted-foreground">{count} فاتورة</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Charts */}
        <div className="grid md:grid-cols-2 gap-4">
          <Card>
            <CardHeader><CardTitle className="text-sm">توزيع التكلفة حسب الخدمة</CardTitle></CardHeader>
            <CardContent>
              {typeDistribution.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie data={typeDistribution} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                      {typeDistribution.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                    </Pie>
                    <Tooltip formatter={(v: number) => `${v.toLocaleString()} ر.س`} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-center text-muted-foreground py-8">لا توجد بيانات بعد</p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-sm">الاتجاه الشهري</CardTitle></CardHeader>
            <CardContent>
              {monthlyData.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" fontSize={11} />
                    <YAxis fontSize={11} />
                    <Tooltip formatter={(v: number) => `${v.toLocaleString()} ر.س`} />
                    <Legend />
                    <Bar dataKey="كهرباء" fill="hsl(43, 80%, 51%)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="مياه" fill="hsl(210, 80%, 52%)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="اتصالات" fill="hsl(82, 53%, 49%)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="إنترنت" fill="hsl(0, 72%, 55%)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-center text-muted-foreground py-8">لا توجد بيانات بعد</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* AI Dialog */}
        <Dialog open={showAI} onOpenChange={setShowAI}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2"><Bot className="h-5 w-5 text-primary" /> تحليل الذكاء الاصطناعي</DialogTitle>
            </DialogHeader>
            <div className="min-h-[100px]">
              {aiLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
                </div>
              ) : (
                <p className="whitespace-pre-wrap text-sm leading-relaxed">{aiResult}</p>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
}
