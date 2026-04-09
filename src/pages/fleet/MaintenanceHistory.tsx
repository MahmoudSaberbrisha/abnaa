import { useState, useMemo } from "react";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { StatCard } from "@/components/StatCard";
import { RowActionsMenu } from "@/components/RowActionsMenu";
import { FleetAIPanel } from "@/components/fleet/FleetAIPanel";
import { buildPrintHTML, buildInfoGridHTML } from "@/components/PrintFormView";
import { useWorkOrders, type WorkOrder } from "@/hooks/useWorkOrders";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Search, Wrench, Clock, CheckCircle, AlertTriangle, Filter,
  DollarSign, Eye, FileText, Download, BarChart3, Car,
  Timer, TrendingUp, Activity, Gauge
} from "lucide-react";
import { toast } from "@/components/ui/sonner";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line, Area, AreaChart
} from "recharts";

type HistoryRecord = {
  id: string; vehicle_name: string; plate_number: string | null;
  maintenance_date: string; maintenance_type: string; description: string | null;
  workshop: string | null; cost: number | null; parts_replaced: string | null;
  odometer_reading: number | null; work_order_id: string | null;
  next_maintenance_date: string | null; next_maintenance_km: number | null;
  notes: string | null; created_at: string;
};

const COLORS = ["hsl(var(--primary))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];

export default function MaintenanceHistory() {
  const { data: history = [], isLoading: histLoading } = useQuery({
    queryKey: ["vehicle_maintenance_history"],
    queryFn: async () => {
      const { data, error } = await supabase.from("vehicle_maintenance_history").select("*").order("maintenance_date", { ascending: false });
      if (error) throw error;
      return (data || []) as HistoryRecord[];
    },
  });
  const { data: workOrders = [], isLoading: woLoading } = useWorkOrders();

  const [search, setSearch] = useState("");
  const [vehicleFilter, setVehicleFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [activeTab, setActiveTab] = useState("history");
  const [selected, setSelected] = useState<HistoryRecord | null>(null);
  const [showDetail, setShowDetail] = useState(false);

  const vehicles = useMemo(() => {
    const set = new Set([...history.map(h => h.vehicle_name), ...workOrders.map(w => w.vehicle_name)]);
    return Array.from(set);
  }, [history, workOrders]);

  const types = useMemo(() => {
    const set = new Set(history.map(h => h.maintenance_type).filter(Boolean));
    return Array.from(set);
  }, [history]);

  const filtered = useMemo(() => {
    return history.filter(h => {
      if (search && !h.vehicle_name.includes(search) && !h.maintenance_type?.includes(search) && !h.workshop?.includes(search)) return false;
      if (vehicleFilter !== "all" && h.vehicle_name !== vehicleFilter) return false;
      if (typeFilter !== "all" && h.maintenance_type !== typeFilter) return false;
      return true;
    });
  }, [history, search, vehicleFilter, typeFilter]);

  // KPIs from both tables
  const kpis = useMemo(() => {
    const totalRecords = history.length;
    const totalCost = history.reduce((s, h) => s + (h.cost || 0), 0);
    const avgCost = totalRecords > 0 ? Math.round(totalCost / totalRecords) : 0;

    // MTTR from work orders (days between start and actual_end)
    const completedWOs = workOrders.filter(w => w.actual_end_date && w.start_date);
    const mttrDays = completedWOs.length > 0 
      ? completedWOs.reduce((s, w) => {
          const diff = (new Date(w.actual_end_date!).getTime() - new Date(w.start_date!).getTime()) / (1000 * 60 * 60 * 24);
          return s + Math.max(0, diff);
        }, 0) / completedWOs.length
      : 0;

    // Active WOs
    const activeWOs = workOrders.filter(w => w.status === "قيد التنفيذ").length;

    // Vehicle readiness
    const totalVehicles = vehicles.length;
    const inMaintenance = workOrders.filter(w => ["قيد التنفيذ", "بانتظار الاعتماد"].includes(w.status)).length;
    const readiness = totalVehicles > 0 ? Math.round(((totalVehicles - inMaintenance) / totalVehicles) * 100) : 100;

    return { totalRecords, totalCost, avgCost, mttrDays: Math.round(mttrDays * 10) / 10, activeWOs, readiness };
  }, [history, workOrders, vehicles]);

  // Charts data
  const costByTypeData = useMemo(() => {
    const map: Record<string, number> = {};
    history.forEach(h => { map[h.maintenance_type] = (map[h.maintenance_type] || 0) + (h.cost || 0); });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [history]);

  const costByWorkshopData = useMemo(() => {
    const map: Record<string, number> = {};
    history.forEach(h => { if (h.workshop) map[h.workshop] = (map[h.workshop] || 0) + (h.cost || 0); });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [history]);

  const costByVehicleData = useMemo(() => {
    const map: Record<string, { count: number; cost: number }> = {};
    history.forEach(h => {
      if (!map[h.vehicle_name]) map[h.vehicle_name] = { count: 0, cost: 0 };
      map[h.vehicle_name].count++;
      map[h.vehicle_name].cost += h.cost || 0;
    });
    return Object.entries(map).map(([name, v]) => ({ name, count: v.count, cost: v.cost }));
  }, [history]);

  const monthlyTrendData = useMemo(() => {
    const map: Record<string, number> = {};
    history.forEach(h => {
      const month = h.maintenance_date?.substring(0, 7);
      if (month) map[month] = (map[month] || 0) + (h.cost || 0);
    });
    return Object.entries(map).sort().map(([month, cost]) => ({ month, cost }));
  }, [history]);

  const printHistory = (item: HistoryRecord) => {
    const content = buildInfoGridHTML([
      { label: "المركبة", value: item.vehicle_name },
      { label: "اللوحة", value: item.plate_number || "-" },
      { label: "تاريخ الصيانة", value: item.maintenance_date },
      { label: "نوع الصيانة", value: item.maintenance_type },
      { label: "الوصف", value: item.description || "-" },
      { label: "الورشة", value: item.workshop || "-" },
      { label: "التكلفة", value: `${(item.cost || 0).toLocaleString()} ر.س` },
      { label: "قطع الغيار", value: item.parts_replaced || "-" },
      { label: "قراءة العداد", value: item.odometer_reading ? `${item.odometer_reading.toLocaleString()} كم` : "-" },
      { label: "الصيانة القادمة", value: item.next_maintenance_date || "-" },
    ]);
    const html = buildPrintHTML("سجل صيانة مركبة", "F-VEH-06", content);
    const w = window.open("", "_blank");
    if (w) { w.document.write(html); w.document.close(); w.print(); }
  };

  const exportCSV = () => {
    const headers = ["المركبة", "اللوحة", "التاريخ", "النوع", "الورشة", "التكلفة", "قطع الغيار"];
    const rows = filtered.map(h => [h.vehicle_name, h.plate_number || "", h.maintenance_date, h.maintenance_type, h.workshop || "", (h.cost || 0).toString(), h.parts_replaced || ""]);
    const csv = "\uFEFF" + [headers, ...rows].map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "maintenance_history.csv"; a.click();
    toast.success("تم تصدير البيانات");
  };

  const isLoading = histLoading || woLoading;

  return (
    <Layout title="سجل الصيانة ومؤشرات الأداء">
      <div className="space-y-4 p-4 md:p-6" dir="rtl">
        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
          <StatCard title="سجلات الصيانة" value={kpis.totalRecords} icon={FileText} variant="blue" />
          <StatCard title="إجمالي التكاليف" value={`${kpis.totalCost.toLocaleString()} ر.س`} icon={DollarSign} variant="rose" />
          <StatCard title="متوسط التكلفة" value={`${kpis.avgCost.toLocaleString()} ر.س`} icon={TrendingUp} variant="amber" />
          <StatCard title="MTTR (أيام)" value={kpis.mttrDays} icon={Timer} variant="info" />
          <StatCard title="أوامر نشطة" value={kpis.activeWOs} icon={Wrench} variant="amber" />
          <StatCard title="جاهزية الأسطول" value={`${kpis.readiness}%`} icon={Gauge} variant="emerald" />
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
          <TabsList className="grid grid-cols-3 gap-2 bg-transparent h-auto p-0">
            {[
              { v: "history", label: "سجل الصيانة", icon: FileText, count: history.length },
              { v: "kpis", label: "مؤشرات الأداء", icon: BarChart3, count: null },
              { v: "vehicles", label: "حسب المركبة", icon: Car, count: vehicles.length },
            ].map(t => (
              <TabsTrigger key={t.v} value={t.v} className="data-[state=active]:bg-primary/10 data-[state=active]:text-primary data-[state=active]:shadow-sm border rounded-lg px-3 py-2.5 flex items-center gap-2 transition-all hover:scale-[1.02]">
                <t.icon className="h-4 w-4" />
                <span className="text-sm font-medium">{t.label}</span>
                {t.count !== null && <Badge variant="secondary" className="text-xs px-1.5 min-w-[20px]">{t.count}</Badge>}
              </TabsTrigger>
            ))}
          </TabsList>

          {/* ===== Tab: History ===== */}
          <TabsContent value="history" className="space-y-4 mt-4">
            <Card>
              <CardContent className="p-3">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="relative">
                    <Search className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="بحث..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
                  </div>
                  <Select value={vehicleFilter} onValueChange={setVehicleFilter}>
                    <SelectTrigger><Car className="h-4 w-4 ml-2" /><SelectValue placeholder="المركبة" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">جميع المركبات</SelectItem>
                      {vehicles.map(v => <SelectItem key={v} value={v}>{v}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Select value={typeFilter} onValueChange={setTypeFilter}>
                    <SelectTrigger><Filter className="h-4 w-4 ml-2" /><SelectValue placeholder="نوع الصيانة" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">جميع الأنواع</SelectItem>
                      {types.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Button variant="outline" onClick={exportCSV} className="gap-1"><Download className="h-4 w-4" /> تصدير</Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-0">
                {isLoading ? (
                  <div className="text-center py-12 text-muted-foreground">جارٍ التحميل...</div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-right">المركبة</TableHead>
                        <TableHead className="text-right">التاريخ</TableHead>
                        <TableHead className="text-right">نوع الصيانة</TableHead>
                        <TableHead className="text-right">الوصف</TableHead>
                        <TableHead className="text-right">الورشة</TableHead>
                        <TableHead className="text-right">التكلفة</TableHead>
                        <TableHead className="text-right">العداد</TableHead>
                        <TableHead className="text-right">إجراءات</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filtered.length === 0 ? (
                        <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">لا توجد سجلات صيانة</TableCell></TableRow>
                      ) : filtered.map(item => (
                        <TableRow key={item.id} className="hover:bg-muted/50 cursor-pointer" onClick={() => { setSelected(item); setShowDetail(true); }}>
                          <TableCell className="font-medium">{item.vehicle_name}</TableCell>
                          <TableCell className="text-xs">{item.maintenance_date}</TableCell>
                          <TableCell><Badge variant="outline">{item.maintenance_type}</Badge></TableCell>
                          <TableCell className="text-xs max-w-[180px] truncate">{item.description || "-"}</TableCell>
                          <TableCell>{item.workshop || "-"}</TableCell>
                          <TableCell className="font-medium">{(item.cost || 0).toLocaleString()} ر.س</TableCell>
                          <TableCell className="text-xs">{item.odometer_reading ? `${item.odometer_reading.toLocaleString()} كم` : "-"}</TableCell>
                          <TableCell onClick={e => e.stopPropagation()}>
                            <RowActionsMenu
                              onView={() => { setSelected(item); setShowDetail(true); }}
                              onPrint={() => printHistory(item)}
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ===== Tab: KPIs ===== */}
          <TabsContent value="kpis" className="space-y-4 mt-4">
            {/* Advanced KPIs */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <Card className="border-s-4 border-s-primary">
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground">MTTR - متوسط زمن الإصلاح</p>
                  <p className="text-2xl font-bold">{kpis.mttrDays} <span className="text-sm font-normal">يوم</span></p>
                  <p className="text-xs text-muted-foreground mt-1">الهدف: سرعة الصيانة</p>
                </CardContent>
              </Card>
              <Card className="border-s-4 border-s-chart-2">
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground">عدد الأعطال</p>
                  <p className="text-2xl font-bold">{history.length}</p>
                  <p className="text-xs text-muted-foreground mt-1">الهدف: تقليل الأعطال</p>
                </CardContent>
              </Card>
              <Card className="border-s-4 border-s-chart-3">
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground">تكلفة الصيانة</p>
                  <p className="text-2xl font-bold">{kpis.totalCost.toLocaleString()} <span className="text-sm font-normal">ر.س</span></p>
                  <p className="text-xs text-muted-foreground mt-1">الهدف: مراقبة التكاليف</p>
                </CardContent>
              </Card>
              <Card className="border-s-4 border-s-chart-4">
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground">جاهزية المركبات</p>
                  <p className="text-2xl font-bold">{kpis.readiness}%</p>
                  <p className="text-xs text-muted-foreground mt-1">الهدف: نسبة المركبات العاملة</p>
                </CardContent>
              </Card>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">التكلفة حسب نوع الصيانة</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie data={costByTypeData} cx="50%" cy="50%" outerRadius={80} dataKey="value" nameKey="name" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                        {costByTypeData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(v: number) => `${v.toLocaleString()} ر.س`} />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">التكلفة حسب الورشة</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={costByWorkshopData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(v: number) => `${v.toLocaleString()} ر.س`} />
                      <Bar dataKey="value" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">اتجاه التكاليف الشهرية</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <AreaChart data={monthlyTrendData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(v: number) => `${v.toLocaleString()} ر.س`} />
                      <Area type="monotone" dataKey="cost" fill="hsl(var(--primary) / 0.2)" stroke="hsl(var(--primary))" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">الصيانة حسب المركبة</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={costByVehicleData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="count" name="عدد العمليات" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="cost" name="التكلفة (ر.س)" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* ===== Tab: By Vehicle ===== */}
          <TabsContent value="vehicles" className="space-y-4 mt-4">
            {vehicles.map(vName => {
              const vHistory = history.filter(h => h.vehicle_name === vName);
              const vCost = vHistory.reduce((s, h) => s + (h.cost || 0), 0);
              const vWOs = workOrders.filter(w => w.vehicle_name === vName);
              const activeWO = vWOs.filter(w => !["مغلق", "مكتمل"].includes(w.status));
              return (
                <Card key={vName}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base flex items-center gap-2"><Car className="h-5 w-5" /> {vName}</CardTitle>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{vHistory.length} عملية</Badge>
                        <Badge variant="secondary">{vCost.toLocaleString()} ر.س</Badge>
                        {activeWO.length > 0 && <Badge variant="destructive">{activeWO.length} أمر نشط</Badge>}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-0">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-right">التاريخ</TableHead>
                          <TableHead className="text-right">نوع الصيانة</TableHead>
                          <TableHead className="text-right">الوصف</TableHead>
                          <TableHead className="text-right">الورشة</TableHead>
                          <TableHead className="text-right">التكلفة</TableHead>
                          <TableHead className="text-right">العداد</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {vHistory.map(h => (
                          <TableRow key={h.id} className="hover:bg-muted/50 cursor-pointer" onClick={() => { setSelected(h); setShowDetail(true); }}>
                            <TableCell className="text-xs">{h.maintenance_date}</TableCell>
                            <TableCell><Badge variant="outline">{h.maintenance_type}</Badge></TableCell>
                            <TableCell className="text-xs max-w-[200px] truncate">{h.description || "-"}</TableCell>
                            <TableCell>{h.workshop || "-"}</TableCell>
                            <TableCell className="font-medium">{(h.cost || 0).toLocaleString()} ر.س</TableCell>
                            <TableCell className="text-xs">{h.odometer_reading ? `${h.odometer_reading.toLocaleString()} كم` : "-"}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              );
            })}
          </TabsContent>
        </Tabs>

        {/* Detail Sheet */}
        <Sheet open={showDetail} onOpenChange={setShowDetail}>
          <SheetContent side="left" className="w-[520px] sm:max-w-lg">
            <SheetHeader className="pb-4 border-b">
              <SheetTitle className="flex items-center gap-2 pt-2"><Eye className="h-5 w-5" /> تفاصيل سجل الصيانة</SheetTitle>
            </SheetHeader>
            {selected && (
              <ScrollArea className="h-[calc(100vh-120px)] mt-4">
                <div className="space-y-4 pe-4" dir="rtl">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-sm px-3 py-1">{selected.maintenance_type}</Badge>
                  </div>

                  <div className="space-y-1">
                    <h4 className="text-sm font-semibold text-primary border-b pb-1">بيانات المركبة</h4>
                    {[
                      { l: "المركبة", v: selected.vehicle_name },
                      { l: "اللوحة", v: selected.plate_number || "-" },
                      { l: "قراءة العداد", v: selected.odometer_reading ? `${selected.odometer_reading.toLocaleString()} كم` : "-" },
                    ].map((f, i) => (
                      <div key={i} className="grid grid-cols-[130px_1fr] gap-2 text-sm py-1">
                        <span className="text-muted-foreground">{f.l}:</span>
                        <span className="font-medium">{f.v}</span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1">
                    <h4 className="text-sm font-semibold text-primary border-b pb-1">بيانات الصيانة</h4>
                    {[
                      { l: "تاريخ الصيانة", v: selected.maintenance_date },
                      { l: "نوع الصيانة", v: selected.maintenance_type },
                      { l: "الوصف", v: selected.description || "-" },
                      { l: "الورشة", v: selected.workshop || "-" },
                      { l: "التكلفة", v: `${(selected.cost || 0).toLocaleString()} ر.س` },
                      { l: "قطع الغيار", v: selected.parts_replaced || "-" },
                    ].map((f, i) => (
                      <div key={i} className="grid grid-cols-[130px_1fr] gap-2 text-sm py-1">
                        <span className="text-muted-foreground">{f.l}:</span>
                        <span className="font-medium">{f.v}</span>
                      </div>
                    ))}
                  </div>

                  {(selected.next_maintenance_date || selected.next_maintenance_km) && (
                    <div className="space-y-1">
                      <h4 className="text-sm font-semibold text-primary border-b pb-1">الصيانة القادمة</h4>
                      {[
                        { l: "التاريخ", v: selected.next_maintenance_date || "-" },
                        { l: "الكيلومترات", v: selected.next_maintenance_km ? `${selected.next_maintenance_km.toLocaleString()} كم` : "-" },
                      ].map((f, i) => (
                        <div key={i} className="grid grid-cols-[130px_1fr] gap-2 text-sm py-1">
                          <span className="text-muted-foreground">{f.l}:</span>
                          <span className="font-medium">{f.v}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {selected.notes && (
                    <div className="bg-muted/30 rounded-lg p-3">
                      <p className="text-xs text-muted-foreground mb-1">ملاحظات</p>
                      <p className="text-sm">{selected.notes}</p>
                    </div>
                  )}

                  <div className="flex gap-2 pt-2">
                    <Button variant="outline" size="sm" onClick={() => printHistory(selected)} className="gap-1"><FileText className="h-3 w-3" /> طباعة</Button>
                  </div>
                </div>
              </ScrollArea>
            )}
          </SheetContent>
        </Sheet>

        <FleetAIPanel context={`سجل الصيانة ومؤشرات الأداء - سجلات: ${kpis.totalRecords}, تكاليف: ${kpis.totalCost.toLocaleString()} ر.س, MTTR: ${kpis.mttrDays} يوم, جاهزية: ${kpis.readiness}%, أوامر نشطة: ${kpis.activeWOs}`} activeTab="definitions" />
      </div>
    </Layout>
  );
}
