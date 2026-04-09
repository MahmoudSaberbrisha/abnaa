import { useState, useMemo, useEffect, useCallback } from "react";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { FormTabs, type FormTabItem } from "@/components/ui/form-tabs";
import { Separator } from "@/components/ui/separator";
import { toast } from "@/components/ui/sonner";
import { StatCard } from "@/components/StatCard";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { RowActionsMenu } from "@/components/RowActionsMenu";
import { FleetAIPanel } from "@/components/fleet/FleetAIPanel";
import AttachmentManager, { type AttachmentInfo } from "@/components/facilities/AttachmentManager";
import { supabase } from "@/integrations/supabase/client";
import {
  Car, Plus, Search, CheckCircle2, AlertTriangle, Eye, Pencil,
  FileDown, Printer, Clock, MapPin, Users, Calendar, Phone, Hash,
  Trash2, Navigation, Gauge, Fuel, Play, Square, ArrowLeft, RefreshCw,
  Radio, Locate, Route, Timer, CircleDot, Wifi, WifiOff, Zap, Target,
  ChevronDown, Filter, X, Map, FileText, Link2, Unlink, Paperclip
} from "lucide-react";
import { VehicleTrackingMap } from "@/components/fleet/VehicleTrackingMap";

interface TransportRequest {
  id: string;
  request_number: string;
  title: string;
  requester_name: string;
  requester_department: string | null;
  destination: string | null;
  pickup_location: string | null;
  trip_date: string;
  trip_time: string | null;
  assigned_vehicle: string | null;
  assigned_driver: string | null;
  passengers_count: number | null;
  passengers_names: string[] | null;
  purpose: string | null;
  vehicle_type: string | null;
  status: string;
  notes: string | null;
}

// ===== Types =====
interface Checkpoint {
  name: string;
  time: string;
  lat: number;
  lng: number;
}

interface Movement {
  id: string;
  movement_number: string;
  vehicle: string;
  plate_number: string;
  driver: string;
  driver_phone: string;
  departure_date: string;
  departure_time: string;
  return_date: string;
  return_time: string;
  destination: string;
  pickup_location: string;
  purpose: string;
  route_description: string;
  mileage_start: number;
  mileage_end: number;
  fuel_level_start: string;
  fuel_level_end: string;
  passengers_count: number;
  passengers_names: string[];
  status: string;
  gps_tracking: any[];
  last_known_lat: number;
  last_known_lng: number;
  last_gps_update: string;
  speed: number;
  estimated_arrival: string;
  actual_arrival: string;
  duration_minutes: number;
  distance_km: number;
  checkpoints: Checkpoint[];
  alerts: any[];
  attachments: AttachmentInfo[];
  notes: string;
  created_at: string;
}

const statusConfig: Record<string, { color: string; icon: typeof CheckCircle2; label: string }> = {
  "في الطريق": { color: "bg-sky-100 text-sky-700 border-sky-200", icon: Navigation, label: "في الطريق" },
  "مكتملة": { color: "bg-emerald-100 text-emerald-700 border-emerald-200", icon: CheckCircle2, label: "مكتملة" },
  "متأخر": { color: "bg-red-100 text-red-700 border-red-200", icon: AlertTriangle, label: "متأخر" },
  "في الانتظار": { color: "bg-amber-100 text-amber-700 border-amber-200", icon: Clock, label: "في الانتظار" },
  "ملغية": { color: "bg-gray-100 text-gray-600 border-gray-200", icon: X, label: "ملغية" },
};

const emptyForm = {
  vehicle: "", plate_number: "", driver: "", driver_phone: "",
  departure_date: new Date().toISOString().split("T")[0], departure_time: "08:00",
  return_date: "", return_time: "", destination: "", pickup_location: "المقر الرئيسي",
  purpose: "", route_description: "", mileage_start: 0, mileage_end: 0, fuel_level_start: "ممتلئ",
  passengers_count: 0, notes: "",
};

export default function VehicleMovementLog() {
  const [movements, setMovements] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");
  const [filterVehicle, setFilterVehicle] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showReturnDialog, setShowReturnDialog] = useState(false);
  const [showTrackingSheet, setShowTrackingSheet] = useState(false);
  const [showMapView, setShowMapView] = useState(false);
  const [mapSelectedVehicle, setMapSelectedVehicle] = useState<string | null>(null);
  const [showHistorySheet, setShowHistorySheet] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedMovement, setSelectedMovement] = useState<Movement | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [formTab, setFormTab] = useState("basic");
  const [formAttachments, setFormAttachments] = useState<AttachmentInfo[]>([]);
  const [returnForm, setReturnForm] = useState({ return_time: "", mileage_end: 0, fuel_level_end: "", notes: "" });
  const [historyVehicle, setHistoryVehicle] = useState("");
  const [historyFrom, setHistoryFrom] = useState("");
  const [historyTo, setHistoryTo] = useState("");
  const [now, setNow] = useState(new Date());
  const [transportRequests, setTransportRequests] = useState<TransportRequest[]>([]);
  const [formMode, setFormMode] = useState<"direct" | "from_request">("direct");
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [requestSearch, setRequestSearch] = useState("");

  // Live clock for duration tracking
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(interval);
  }, []);

  // ===== Data Fetching =====
  const fetchMovements = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("vehicle_movements")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) { toast.error("خطأ في جلب البيانات"); }
    else {
      setMovements((data || []).map((r: any) => ({
        ...r,
        departure_time: r.departure_time || "",
        return_time: r.return_time || "",
        passengers_names: r.passengers_names || [],
        gps_tracking: r.gps_tracking || [],
        checkpoints: r.checkpoints || [],
        alerts: r.alerts || [],
        attachments: r.attachments || [],
      })));
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchMovements(); }, [fetchMovements]);

  // Fetch approved transport requests
  const fetchTransportRequests = useCallback(async () => {
    const { data } = await supabase
      .from("transport_requests")
      .select("id, request_number, title, requester_name, requester_department, destination, pickup_location, trip_date, trip_time, assigned_vehicle, assigned_driver, passengers_count, passengers_names, purpose, vehicle_type, status, notes")
      .in("status", ["مجدولة", "معتمدة", "قيد المراجعة"])
      .order("trip_date", { ascending: false });
    setTransportRequests((data as TransportRequest[] | null) || []);
  }, []);

  useEffect(() => { fetchTransportRequests(); }, [fetchTransportRequests]);

  // Realtime
  useEffect(() => {
    const channel = supabase
      .channel("vehicle_movements_rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "vehicle_movements" }, () => fetchMovements())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [fetchMovements]);

  // ===== Filters =====
  const vehicles = useMemo(() => [...new Set(movements.map(m => m.vehicle).filter(Boolean))], [movements]);

  const filtered = useMemo(() => {
    return movements.filter(m => {
      if (search && !m.vehicle.includes(search) && !m.driver.includes(search) && !m.destination.includes(search) && !m.movement_number.includes(search) && !m.plate_number?.includes(search)) return false;
      if (filterStatus !== "all" && m.status !== filterStatus) return false;
      if (filterVehicle !== "all" && m.vehicle !== filterVehicle) return false;
      if (filterDateFrom && m.departure_date < filterDateFrom) return false;
      if (filterDateTo && m.departure_date > filterDateTo) return false;
      return true;
    });
  }, [movements, search, filterStatus, filterVehicle, filterDateFrom, filterDateTo]);

  const hasActiveFilters = filterStatus !== "all" || filterVehicle !== "all" || filterDateFrom || filterDateTo;
  const clearFilters = () => { setFilterStatus("all"); setFilterVehicle("all"); setFilterDateFrom(""); setFilterDateTo(""); setSearch(""); };

  // Vehicle history
  const vehicleHistory = useMemo(() => {
    if (!historyVehicle) return [];
    return movements.filter(m => {
      if (m.vehicle !== historyVehicle) return false;
      if (historyFrom && m.departure_date < historyFrom) return false;
      if (historyTo && m.departure_date > historyTo) return false;
      return true;
    });
  }, [movements, historyVehicle, historyFrom, historyTo]);

  // ===== KPIs =====
  const kpis = useMemo(() => {
    const activeNow = movements.filter(m => m.status === "في الطريق" || m.status === "متأخر");
    const todayStr = new Date().toISOString().split("T")[0];
    const todayCompleted = movements.filter(m => m.status === "مكتملة" && m.departure_date === todayStr);
    const totalDistance = movements.reduce((s, m) => s + (m.distance_km || (m.mileage_end > 0 ? m.mileage_end - m.mileage_start : 0)), 0);
    const delayed = movements.filter(m => m.status === "متأخر");
    return {
      total: movements.length,
      active: activeNow.length,
      todayCompleted: todayCompleted.length,
      totalDistance: Math.round(totalDistance),
      delayed: delayed.length,
      avgSpeed: activeNow.length > 0 ? Math.round(activeNow.reduce((s, m) => s + (m.speed || 0), 0) / activeNow.length) : 0,
    };
  }, [movements]);

  // ===== CRUD =====
  const generateNumber = () => `MV-${Date.now().toString().slice(-6)}`;

  const handleSave = async () => {
    if (!form.vehicle || !form.driver || !form.destination) {
      toast.error("يرجى تعبئة الحقول المطلوبة");
      return;
    }
    const payload: any = {
      vehicle: form.vehicle, plate_number: form.plate_number, driver: form.driver,
      driver_phone: form.driver_phone, departure_date: form.departure_date,
      departure_time: form.departure_time || null, return_date: form.return_date || null,
      return_time: form.return_time || null, destination: form.destination,
      pickup_location: form.pickup_location, purpose: form.purpose,
      route_description: form.route_description, mileage_start: form.mileage_start,
      fuel_level_start: form.fuel_level_start, passengers_count: form.passengers_count,
      notes: form.notes, attachments: formAttachments,
      updated_at: new Date().toISOString(),
    };
    if (editingId) {
      const { error } = await supabase.from("vehicle_movements").update(payload).eq("id", editingId);
      if (error) { toast.error("خطأ في التحديث"); return; }
      toast.success("تم تحديث سجل الحركة");
    } else {
      payload.movement_number = generateNumber();
      payload.status = "في الطريق";
      if (selectedRequestId) payload.transport_request_id = selectedRequestId;
      // Simulate initial GPS
      payload.last_known_lat = 24.7136 + (Math.random() - 0.5) * 0.1;
      payload.last_known_lng = 46.6753 + (Math.random() - 0.5) * 0.1;
      payload.last_gps_update = new Date().toISOString();
      payload.speed = Math.floor(Math.random() * 80) + 40;
      const { error } = await supabase.from("vehicle_movements").insert(payload);
      if (error) { toast.error("خطأ في الحفظ"); return; }
      // Update transport request status if linked
      if (selectedRequestId) {
        await supabase.from("transport_requests").update({
          status: "قيد التنفيذ", workflow_stage: "تنفيذ الرحلة",
          trip_started_at: new Date().toISOString(),
          assigned_vehicle: form.vehicle, assigned_driver: form.driver,
        }).eq("id", selectedRequestId);
      }
      toast.success("تم تسجيل حركة السيارة بنجاح");
    }
    resetForm();
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    await supabase.from("vehicle_movements").delete().eq("id", deleteId);
    toast.success("تم الحذف");
    setShowDelete(false); setDeleteId(null);
  };

  const handleReturn = async () => {
    if (!selectedMovement) return;
    const now2 = new Date();
    const depTime = new Date(`${selectedMovement.departure_date}T${selectedMovement.departure_time || "00:00"}`);
    const durationMin = Math.round((now2.getTime() - depTime.getTime()) / 60000);
    const distKm = returnForm.mileage_end > 0 ? returnForm.mileage_end - selectedMovement.mileage_start : 0;

    await supabase.from("vehicle_movements").update({
      status: "مكتملة",
      return_date: now2.toISOString().split("T")[0],
      return_time: returnForm.return_time || now2.toLocaleTimeString("en-US", { hour12: false, hour: "2-digit", minute: "2-digit" }),
      mileage_end: returnForm.mileage_end,
      fuel_level_end: returnForm.fuel_level_end,
      actual_arrival: now2.toISOString(),
      duration_minutes: durationMin,
      distance_km: distKm,
      speed: 0,
      notes: selectedMovement.notes ? `${selectedMovement.notes}\n${returnForm.notes}` : returnForm.notes,
      updated_at: now2.toISOString(),
    }).eq("id", selectedMovement.id);
    toast.success("تم تسجيل العودة بنجاح");
    setShowReturnDialog(false);
    setReturnForm({ return_time: "", mileage_end: 0, fuel_level_end: "", notes: "" });
  };

  // Simulate GPS update
  const simulateGPSUpdate = async (m: Movement) => {
    const newLat = (m.last_known_lat || 24.7) + (Math.random() - 0.5) * 0.02;
    const newLng = (m.last_known_lng || 46.7) + (Math.random() - 0.5) * 0.02;
    const newSpeed = Math.floor(Math.random() * 100) + 20;
    const checkpoint: Checkpoint = {
      name: `نقطة تتبع ${new Date().toLocaleTimeString("ar-SA")}`,
      time: new Date().toLocaleTimeString("en-US", { hour12: false, hour: "2-digit", minute: "2-digit" }),
      lat: newLat, lng: newLng,
    };
    await supabase.from("vehicle_movements").update({
      last_known_lat: newLat,
      last_known_lng: newLng,
      last_gps_update: new Date().toISOString(),
      speed: newSpeed,
      checkpoints: [...(m.checkpoints || []), checkpoint] as any,
      updated_at: new Date().toISOString(),
    }).eq("id", m.id);
    toast.success(`تم تحديث موقع ${m.vehicle}`);
  };

  const resetForm = () => {
    setForm({ ...emptyForm });
    setFormAttachments([]);
    setFormTab("basic");
    setEditingId(null);
    setShowForm(false);
    setFormMode("direct");
    setSelectedRequestId(null);
    setRequestSearch("");
  };

  const fillFromRequest = (req: TransportRequest) => {
    setSelectedRequestId(req.id);
    setForm(prev => ({
      ...prev,
      vehicle: req.assigned_vehicle || prev.vehicle,
      driver: req.assigned_driver || prev.driver,
      destination: req.destination || prev.destination,
      pickup_location: req.pickup_location || prev.pickup_location,
      departure_date: req.trip_date || prev.departure_date,
      departure_time: req.trip_time || prev.departure_time,
      passengers_count: req.passengers_count || prev.passengers_count,
      purpose: req.purpose || `${req.title} - مقدم الطلب: ${req.requester_name}${req.requester_department ? ` (${req.requester_department})` : ""}`,
      notes: req.notes || prev.notes,
    }));
    setFormTab("basic");
    toast.success(`تم استيراد بيانات الطلب ${req.request_number}`);
  };

  const filteredRequests = useMemo(() => {
    if (!requestSearch) return transportRequests;
    return transportRequests.filter(r =>
      r.title.includes(requestSearch) || r.request_number.includes(requestSearch) ||
      r.requester_name.includes(requestSearch) || r.destination?.includes(requestSearch)
    );
  }, [transportRequests, requestSearch]);

  const openEdit = (m: Movement) => {
    setEditingId(m.id);
    setForm({
      vehicle: m.vehicle, plate_number: m.plate_number || "", driver: m.driver,
      driver_phone: m.driver_phone || "", departure_date: m.departure_date,
      departure_time: m.departure_time || "", return_date: m.return_date || "",
      return_time: m.return_time || "", destination: m.destination,
      pickup_location: m.pickup_location || "", purpose: m.purpose || "",
      route_description: m.route_description || "", mileage_start: m.mileage_start || 0,
      mileage_end: m.mileage_end || 0,
      fuel_level_start: m.fuel_level_start || "", passengers_count: m.passengers_count || 0,
      notes: m.notes || "",
    });
    setFormAttachments(m.attachments || []);
    setFormTab("basic");
    setShowForm(true);
  };

  // Duration helper
  const getLiveDuration = (m: Movement) => {
    if (m.status === "مكتملة" && m.duration_minutes) return `${Math.floor(m.duration_minutes / 60)}س ${m.duration_minutes % 60}د`;
    if (m.status !== "في الطريق" && m.status !== "متأخر") return "-";
    const dep = new Date(`${m.departure_date}T${m.departure_time || "00:00"}`);
    const diff = Math.round((now.getTime() - dep.getTime()) / 60000);
    if (diff < 0) return "-";
    return `${Math.floor(diff / 60)}س ${diff % 60}د`;
  };

  // Export / Print
  const exportCsv = () => {
    const headers = ["رقم الحركة", "السيارة", "اللوحة", "السائق", "التاريخ", "الخروج", "العودة", "الوجهة", "المسافة", "الحالة"];
    const rows = filtered.map(m => [m.movement_number, m.vehicle, m.plate_number, m.driver, m.departure_date, m.departure_time, m.return_time || "-", m.destination, m.distance_km || (m.mileage_end > 0 ? m.mileage_end - m.mileage_start : 0), m.status]);
    const csv = "\uFEFF" + [headers, ...rows].map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = `vehicle_movements_${new Date().toISOString().split("T")[0]}.csv`;
    a.click(); toast.success("تم تصدير البيانات");
  };

  const printTable = () => {
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(`<html dir="rtl"><head><title>سجل حركة السيارات</title><style>body{font-family:Arial;padding:20px}table{width:100%;border-collapse:collapse;margin-top:15px}th,td{border:1px solid #ddd;padding:8px;text-align:right;font-size:11px}th{background:#f0f0f0}h1{font-size:18px}.header{display:flex;justify-content:space-between;align-items:center}</style></head><body><div class="header"><h1>سجل حركة السيارات</h1><span>${new Date().toLocaleDateString("ar-SA")}</span></div><table><thead><tr><th>رقم</th><th>السيارة</th><th>اللوحة</th><th>السائق</th><th>التاريخ</th><th>الخروج</th><th>العودة</th><th>الوجهة</th><th>المسافة</th><th>المدة</th><th>الحالة</th></tr></thead><tbody>${filtered.map(m => `<tr><td>${m.movement_number}</td><td>${m.vehicle}</td><td>${m.plate_number || "-"}</td><td>${m.driver}</td><td>${m.departure_date}</td><td>${m.departure_time || "-"}</td><td>${m.return_time || "-"}</td><td>${m.destination}</td><td>${m.distance_km || (m.mileage_end > 0 ? m.mileage_end - m.mileage_start : "-")} كم</td><td>${getLiveDuration(m)}</td><td>${m.status}</td></tr>`).join("")}</tbody></table></body></html>`);
    w.document.close(); w.print();
  };

  const aiContext = `سجل حركة السيارات: إجمالي ${kpis.total}، نشطة حالياً ${kpis.active}، مكتملة اليوم ${kpis.todayCompleted}، متأخرة ${kpis.delayed}، إجمالي المسافة ${kpis.totalDistance} كم، متوسط السرعة ${kpis.avgSpeed} كم/س`;

  // Live tracking vehicles
  const activeVehicles = useMemo(() => movements.filter(m => m.status === "في الطريق" || m.status === "متأخر"), [movements]);

  return (
    <Layout title="سجل حركة السيارات" subtitle="التتبع المباشر GPS">
      <div className="space-y-5 p-4" dir="rtl">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Navigation className="h-6 w-6 text-primary" /> سجل حركة السيارات
            </h1>
            <p className="text-muted-foreground text-sm">تتبع مسار السيارات في الوقت الفعلي مع تفاصيل كل رحلة</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button variant="outline" size="sm" onClick={() => setShowHistorySheet(true)}><Clock className="h-4 w-4 ml-1" />سجل مركبة</Button>
            <Button variant="outline" size="sm" onClick={() => setShowMapView(true)}><Map className="h-4 w-4 ml-1" />خريطة تفاعلية</Button>
            <Button variant="outline" size="sm" onClick={() => { setShowTrackingSheet(true); }}><Radio className="h-4 w-4 ml-1" />التتبع المباشر</Button>
            <Button variant="outline" size="sm" onClick={exportCsv}><FileDown className="h-4 w-4 ml-1" />تصدير</Button>
            <Button variant="outline" size="sm" onClick={printTable}><Printer className="h-4 w-4 ml-1" />طباعة</Button>
            <Button onClick={() => { resetForm(); setShowForm(true); }} className="gap-2 bg-primary hover:bg-primary/90">
              <Plus className="h-4 w-4" /> تسجيل حركة
            </Button>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard title="إجمالي الحركات" value={kpis.total} icon={Route} variant="blue" />
          <StatCard title="نشطة حالياً" value={kpis.active} icon={Navigation} variant="emerald" subtitle="في الطريق" />
          <StatCard title="مكتملة اليوم" value={kpis.todayCompleted} icon={CheckCircle2} variant="teal" />
          <StatCard title="إجمالي المسافة" value={`${kpis.totalDistance}`} icon={Gauge} variant="sky" subtitle="كم" />
          <StatCard title="متأخرة" value={kpis.delayed} icon={AlertTriangle} variant="rose" />
          <StatCard title="متوسط السرعة" value={`${kpis.avgSpeed}`} icon={Zap} variant="violet" subtitle="كم/س" />
        </div>

        {/* Live Tracking Bar */}
        {activeVehicles.length > 0 && (
          <Card className="border-primary/30 bg-primary/5">
            <CardContent className="p-3">
              <div className="flex items-center gap-2 mb-2">
                <div className="relative"><Radio className="h-4 w-4 text-primary" /><span className="absolute -top-0.5 -right-0.5 h-2 w-2 bg-emerald-500 rounded-full animate-ping" /></div>
                <span className="text-sm font-bold text-foreground">مركبات نشطة الآن ({activeVehicles.length})</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2">
                {activeVehicles.map(m => (
                  <div key={m.id} className="flex items-center gap-3 bg-background rounded-lg p-2.5 border border-border/50">
                    <div className={`w-2 h-2 rounded-full ${m.status === "متأخر" ? "bg-red-500 animate-pulse" : "bg-emerald-500 animate-pulse"}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold truncate">{m.vehicle}</p>
                      <p className="text-[10px] text-muted-foreground truncate">{m.driver} → {m.destination}</p>
                    </div>
                    <div className="text-left">
                      <p className="text-xs font-bold text-primary">{m.speed || 0} <span className="text-[9px] text-muted-foreground">كم/س</span></p>
                      <p className="text-[10px] text-muted-foreground">{getLiveDuration(m)}</p>
                    </div>
                    <Button size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={() => { setSelectedMovement(m); setShowDetail(true); }}>
                      <Eye className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Filters */}
        <Card><CardContent className="p-4">
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
            <div className="col-span-2">
              <div className="relative">
                <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث بالرقم، السيارة، السائق، الوجهة..." value={search} onChange={e => setSearch(e.target.value)} className="ps-9" />
              </div>
            </div>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger><SelectValue placeholder="الحالة" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل الحالات</SelectItem>
                <SelectItem value="في الطريق">في الطريق</SelectItem>
                <SelectItem value="مكتملة">مكتملة</SelectItem>
                <SelectItem value="متأخر">متأخر</SelectItem>
                <SelectItem value="في الانتظار">في الانتظار</SelectItem>
                <SelectItem value="ملغية">ملغية</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterVehicle} onValueChange={setFilterVehicle}>
              <SelectTrigger><SelectValue placeholder="المركبة" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل المركبات</SelectItem>
                {vehicles.map(v => <SelectItem key={v} value={v}>{v}</SelectItem>)}
              </SelectContent>
            </Select>
            <Input type="date" value={filterDateFrom} onChange={e => setFilterDateFrom(e.target.value)} title="من تاريخ" />
            <Input type="date" value={filterDateTo} onChange={e => setFilterDateTo(e.target.value)} title="إلى تاريخ" />
          </div>
          {hasActiveFilters && (
            <div className="flex items-center gap-2 mt-2">
              <Badge variant="secondary" className="text-xs">{filtered.length} نتيجة</Badge>
              <Button variant="ghost" size="sm" onClick={clearFilters} className="text-xs h-7"><RefreshCw className="h-3 w-3 ml-1" />مسح الفلاتر</Button>
            </div>
          )}
        </CardContent></Card>

        {/* Table */}
        <Card><CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="text-right">رقم الحركة</TableHead>
                <TableHead className="text-right">السيارة / اللوحة</TableHead>
                <TableHead className="text-right">السائق</TableHead>
                <TableHead className="text-right">التاريخ</TableHead>
                <TableHead className="text-right">الخروج</TableHead>
                <TableHead className="text-right">العودة</TableHead>
                <TableHead className="text-right">الوجهة</TableHead>
                <TableHead className="text-right">المسافة</TableHead>
                <TableHead className="text-right">المدة</TableHead>
                <TableHead className="text-right">السرعة</TableHead>
                <TableHead className="text-right">الحالة</TableHead>
                <TableHead className="text-center w-[50px]">⋮</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={12} className="text-center py-8 text-muted-foreground">جاري التحميل...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={12} className="text-center py-8 text-muted-foreground">لا توجد حركات مسجلة</TableCell></TableRow>
              ) : filtered.map(m => {
                const sc = statusConfig[m.status] || statusConfig["في الانتظار"];
                const dist = m.distance_km || (m.mileage_end > 0 ? m.mileage_end - m.mileage_start : 0);
                return (
                  <TableRow key={m.id} className="hover:bg-muted/30">
                    <TableCell className="font-mono text-xs">{m.movement_number}</TableCell>
                    <TableCell>
                      <div className="text-xs font-medium">{m.vehicle}</div>
                      <div className="text-[10px] text-muted-foreground">{m.plate_number || "-"}</div>
                    </TableCell>
                    <TableCell className="text-xs">{m.driver}</TableCell>
                    <TableCell className="text-xs">{m.departure_date}</TableCell>
                    <TableCell className="text-xs">{m.departure_time || "-"}</TableCell>
                    <TableCell className="text-xs">{m.return_time || "-"}</TableCell>
                    <TableCell className="text-xs max-w-[120px] truncate">{m.destination}</TableCell>
                    <TableCell className="text-xs">{dist > 0 ? `${dist} كم` : "-"}</TableCell>
                    <TableCell className="text-xs">{getLiveDuration(m)}</TableCell>
                    <TableCell className="text-xs">
                      {(m.status === "في الطريق" || m.status === "متأخر") && m.speed > 0 ? (
                        <span className="font-bold text-primary">{m.speed} <span className="text-[9px]">كم/س</span></span>
                      ) : "-"}
                    </TableCell>
                    <TableCell>
                      <Badge className={sc.color}>{m.status}</Badge>
                    </TableCell>
                    <TableCell>
                      <RowActionsMenu
                        onView={() => { setSelectedMovement(m); setShowDetail(true); }}
                        onEdit={m.status !== "مكتملة" ? () => openEdit(m) : undefined}
                        onDelete={() => { setDeleteId(m.id); setShowDelete(true); }}
                        onPrint={() => {
                          const w2 = window.open("", "_blank");
                          if (!w2) return;
                          w2.document.write(`<html dir="rtl"><head><title>${m.movement_number}</title><style>body{font-family:Arial;padding:30px}h1{font-size:20px}table{width:100%;border-collapse:collapse;margin:15px 0}td,th{border:1px solid #ccc;padding:8px;text-align:right;font-size:13px}th{background:#f5f5f5;width:30%}</style></head><body><h1>سجل حركة: ${m.movement_number}</h1><table><tr><th>السيارة</th><td>${m.vehicle} (${m.plate_number || "-"})</td></tr><tr><th>السائق</th><td>${m.driver}</td></tr><tr><th>التاريخ</th><td>${m.departure_date}</td></tr><tr><th>الخروج/العودة</th><td>${m.departure_time || "-"} / ${m.return_time || "-"}</td></tr><tr><th>الوجهة</th><td>${m.destination}</td></tr><tr><th>الغرض</th><td>${m.purpose || "-"}</td></tr><tr><th>المسافة</th><td>${dist > 0 ? dist + " كم" : "-"}</td></tr><tr><th>الحالة</th><td>${m.status}</td></tr></table></body></html>`);
                          w2.document.close(); w2.print();
                        }}
                        extraActions={
                          m.status === "في الطريق" || m.status === "متأخر" ? [
                            { label: "تسجيل عودة", icon: <ArrowLeft className="h-4 w-4" />, onClick: () => { setSelectedMovement(m); setReturnForm({ return_time: "", mileage_end: 0, fuel_level_end: "", notes: "" }); setShowReturnDialog(true); } },
                            { label: "تحديث GPS", icon: <Locate className="h-4 w-4" />, onClick: () => simulateGPSUpdate(m) },
                          ] : undefined
                        }
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent></Card>

        {/* ===== Add/Edit Dialog ===== */}
        <Dialog open={showForm} onOpenChange={v => { if (!v) resetForm(); }}>
          <DialogContent className="max-w-4xl max-h-[95vh]" dir="rtl">
            <DialogHeader className="dialog-header-brand">
              <DialogTitle className="flex items-center gap-2">
                <div className="section-number">{editingId ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}</div>
                {editingId ? "تعديل سجل الحركة" : "تسجيل حركة سيارة"}
              </DialogTitle>
              <DialogDescription>
                {editingId ? "تعديل بيانات الحركة" : "يمكنك استيراد البيانات من طلب نقل معتمد أو تعبئة النموذج مباشرة"}
              </DialogDescription>
            </DialogHeader>

            {/* Mode Selection - only for new entries */}
            {!editingId && (
              <div className="flex gap-2 mb-1">
                <Button
                  variant={formMode === "direct" ? "default" : "outline"}
                  size="sm"
                  className="flex-1 gap-2"
                  onClick={() => { setFormMode("direct"); setSelectedRequestId(null); }}
                >
                  <Plus className="h-4 w-4" /> إدخال مباشر
                </Button>
                <Button
                  variant={formMode === "from_request" ? "default" : "outline"}
                  size="sm"
                  className="flex-1 gap-2"
                  onClick={() => { setFormMode("from_request"); fetchTransportRequests(); }}
                >
                  <FileText className="h-4 w-4" /> استيراد من طلب نقل
                </Button>
              </div>
            )}

            {/* Linked Request Badge */}
            {selectedRequestId && (
              <div className="flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-lg p-2.5">
                <Link2 className="h-4 w-4 text-primary shrink-0" />
                <span className="text-xs font-medium text-primary">
                  مرتبط بالطلب: {transportRequests.find(r => r.id === selectedRequestId)?.request_number} - {transportRequests.find(r => r.id === selectedRequestId)?.title}
                </span>
                <Button variant="ghost" size="sm" className="h-6 w-6 p-0 mr-auto" onClick={() => { setSelectedRequestId(null); setForm({ ...emptyForm }); }}>
                  <Unlink className="h-3 w-3 text-muted-foreground" />
                </Button>
              </div>
            )}

            {/* Transport Requests List */}
            {formMode === "from_request" && !editingId && !selectedRequestId && (
              <div className="border border-border rounded-lg overflow-hidden">
                <div className="bg-muted/30 p-3 flex items-center gap-2">
                  <Search className="h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="بحث في الطلبات بالرقم، العنوان، مقدم الطلب..."
                    value={requestSearch}
                    onChange={e => setRequestSearch(e.target.value)}
                    className="h-8 text-sm border-0 bg-transparent focus-visible:ring-0 p-0"
                  />
                </div>
                <div className="max-h-[200px] overflow-y-auto divide-y divide-border">
                  {filteredRequests.length === 0 ? (
                    <div className="text-center py-6 text-muted-foreground text-sm">
                      <FileText className="h-8 w-8 mx-auto mb-2 opacity-30" />
                      <p>لا توجد طلبات نقل معتمدة متاحة</p>
                    </div>
                  ) : filteredRequests.map(req => (
                    <div
                      key={req.id}
                      className="flex items-center gap-3 p-3 hover:bg-muted/30 cursor-pointer transition-colors"
                      onClick={() => fillFromRequest(req)}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono text-primary">{req.request_number}</span>
                          <Badge variant="outline" className="text-[10px]">{req.status}</Badge>
                        </div>
                        <p className="text-sm font-medium truncate">{req.title}</p>
                        <div className="flex items-center gap-3 text-[11px] text-muted-foreground mt-0.5">
                          <span>مقدم الطلب: {req.requester_name}</span>
                          {req.destination && <span>الوجهة: {req.destination}</span>}
                          <span>التاريخ: {req.trip_date}</span>
                        </div>
                      </div>
                      {req.assigned_vehicle && (
                        <div className="text-left text-[10px] text-muted-foreground">
                          <p>🚗 {req.assigned_vehicle}</p>
                          {req.assigned_driver && <p>👤 {req.assigned_driver}</p>}
                        </div>
                      )}
                      <Button size="sm" variant="ghost" className="h-8 px-3 text-xs text-primary shrink-0">
                        <FileDown className="h-3 w-3 ml-1" /> استيراد
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <Tabs value={formTab} onValueChange={setFormTab} dir="rtl">
              <FormTabs
                tabs={[
                  { id: "basic", label: "بيانات الرحلة", icon: Car },
                  { id: "details", label: "التفاصيل الفنية", icon: FileText },
                  { id: "attachments", label: "المستندات", icon: Paperclip },
                ] as FormTabItem[]}
                activeTab={formTab}
                onTabChange={setFormTab}
                className="mb-3"
              />
              <div className="overflow-y-auto max-h-[calc(90vh-380px)]">
                <TabsContent value="basic">
                  <div className="form-container space-y-4">
                    <div className="grid grid-cols-3 gap-3">
                      <div><Label className="text-xs font-bold">المركبة <span className="text-destructive">*</span></Label><Input value={form.vehicle} onChange={e => setForm(p => ({ ...p, vehicle: e.target.value }))} placeholder="مثال: تويوتا كامري 2024" /></div>
                      <div><Label className="text-xs font-bold">رقم اللوحة</Label><Input value={form.plate_number} onChange={e => setForm(p => ({ ...p, plate_number: e.target.value }))} placeholder="أ ب ج 1234" /></div>
                      <div><Label className="text-xs font-bold">السائق <span className="text-destructive">*</span></Label><Input value={form.driver} onChange={e => setForm(p => ({ ...p, driver: e.target.value }))} /></div>
                      <div><Label className="text-xs font-bold">هاتف السائق</Label><Input value={form.driver_phone} onChange={e => setForm(p => ({ ...p, driver_phone: e.target.value }))} /></div>
                      <div><Label className="text-xs font-bold">تاريخ الرحلة</Label><Input type="date" value={form.departure_date} onChange={e => setForm(p => ({ ...p, departure_date: e.target.value }))} /></div>
                      <div><Label className="text-xs font-bold">وقت الخروج</Label><Input type="time" value={form.departure_time} onChange={e => setForm(p => ({ ...p, departure_time: e.target.value }))} /></div>
                      <div><Label className="text-xs font-bold">نقطة الانطلاق</Label><Input value={form.pickup_location} onChange={e => setForm(p => ({ ...p, pickup_location: e.target.value }))} /></div>
                      <div><Label className="text-xs font-bold">الوجهة <span className="text-destructive">*</span></Label><Input value={form.destination} onChange={e => setForm(p => ({ ...p, destination: e.target.value }))} /></div>
                      <div><Label className="text-xs font-bold">عدد الركاب</Label><Input type="number" min={0} value={form.passengers_count} onChange={e => setForm(p => ({ ...p, passengers_count: parseInt(e.target.value) || 0 }))} /></div>
                    </div>
                    <div><Label className="text-xs font-bold">الغرض من الرحلة</Label><Textarea value={form.purpose} onChange={e => setForm(p => ({ ...p, purpose: e.target.value }))} rows={2} /></div>
                  </div>
                </TabsContent>
                <TabsContent value="details">
                  <div className="form-container space-y-4">
                    <div className="grid grid-cols-3 gap-3">
                      <div><Label className="text-xs font-bold">عداد البداية (KM)</Label><Input type="number" value={form.mileage_start} onChange={e => setForm(p => ({ ...p, mileage_start: +e.target.value }))} placeholder="0" /></div>
                      <div><Label className="text-xs font-bold">عداد النهاية (KM)</Label><Input type="number" value={form.mileage_end || ""} onChange={e => setForm(p => ({ ...p, mileage_end: +e.target.value }))} placeholder="عند العودة" disabled={!editingId} />
                        {!editingId && <p className="text-[10px] text-muted-foreground mt-0.5">يُعبأ عند تسجيل العودة</p>}
                      </div>
                      <div>
                        <Label className="text-xs font-bold">المسافة (KM)</Label>
                        <div className="flex items-center h-9 px-3 rounded-md border border-border bg-muted/30 text-sm">
                          <span className="font-mono font-bold text-primary">
                            {(form.mileage_end && form.mileage_end > 0 && form.mileage_start >= 0)
                              ? `${form.mileage_end - form.mileage_start} كم`
                              : "تلقائي"}
                          </span>
                          <Gauge className="h-3.5 w-3.5 text-muted-foreground mr-auto" />
                        </div>
                        <p className="text-[10px] text-muted-foreground mt-0.5">تُحسب تلقائياً من العدادين</p>
                      </div>
                      <div><Label className="text-xs font-bold">مستوى الوقود (بداية)</Label>
                        <Select value={form.fuel_level_start} onValueChange={v => setForm(p => ({ ...p, fuel_level_start: v }))}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="ممتلئ">ممتلئ</SelectItem>
                            <SelectItem value="3/4">3/4</SelectItem>
                            <SelectItem value="نصف">نصف</SelectItem>
                            <SelectItem value="1/4">1/4</SelectItem>
                            <SelectItem value="فارغ تقريباً">فارغ تقريباً</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div><Label className="text-xs font-bold">تاريخ العودة</Label><Input type="date" value={form.return_date} onChange={e => setForm(p => ({ ...p, return_date: e.target.value }))} /></div>
                      <div><Label className="text-xs font-bold">وقت العودة</Label><Input type="time" value={form.return_time} onChange={e => setForm(p => ({ ...p, return_time: e.target.value }))} /></div>
                    </div>
                    <div><Label className="text-xs font-bold">وصف المسار</Label><Textarea value={form.route_description} onChange={e => setForm(p => ({ ...p, route_description: e.target.value }))} rows={2} placeholder="مثال: الطريق الدائري → مخرج 15 → شارع الملك فهد" /></div>
                    <div><Label className="text-xs font-bold">ملاحظات</Label><Textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} rows={2} /></div>
                  </div>
                </TabsContent>
                <TabsContent value="attachments">
                  <div className="form-container">
                    <AttachmentManager recordId={editingId || "new"} attachments={formAttachments} onAttachmentsChange={setFormAttachments} />
                  </div>
                </TabsContent>
              </div>
            </Tabs>
            <DialogFooter className="gap-2 pt-3 border-t">
              <Button variant="outline" onClick={resetForm}>إلغاء</Button>
              <Button onClick={handleSave} className="bg-primary">{editingId ? "تحديث" : "تسجيل الحركة"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ===== Return Dialog ===== */}
        <Dialog open={showReturnDialog} onOpenChange={setShowReturnDialog}>
          <DialogContent dir="rtl" className="max-w-md">
            <DialogHeader className="dialog-header-brand"><DialogTitle className="flex items-center gap-2"><ArrowLeft className="h-5 w-5" /> تسجيل عودة المركبة</DialogTitle></DialogHeader>
            <div className="space-y-3">
              {selectedMovement && <p className="text-sm text-muted-foreground">المركبة: <strong>{selectedMovement.vehicle}</strong> - السائق: <strong>{selectedMovement.driver}</strong></p>}
              <div><Label>وقت العودة</Label><Input type="time" value={returnForm.return_time} onChange={e => setReturnForm(p => ({ ...p, return_time: e.target.value }))} /></div>
              <div><Label>قراءة العداد (نهاية)</Label><Input type="number" value={returnForm.mileage_end || ""} onChange={e => setReturnForm(p => ({ ...p, mileage_end: +e.target.value }))} /></div>
              <div><Label>مستوى الوقود</Label>
                <Select value={returnForm.fuel_level_end} onValueChange={v => setReturnForm(p => ({ ...p, fuel_level_end: v }))}>
                  <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ممتلئ">ممتلئ</SelectItem>
                    <SelectItem value="3/4">3/4</SelectItem>
                    <SelectItem value="نصف">نصف</SelectItem>
                    <SelectItem value="1/4">1/4</SelectItem>
                    <SelectItem value="فارغ تقريباً">فارغ تقريباً</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label>ملاحظات</Label><Textarea value={returnForm.notes} onChange={e => setReturnForm(p => ({ ...p, notes: e.target.value }))} rows={2} /></div>
            </div>
            <DialogFooter className="gap-2"><Button variant="outline" onClick={() => setShowReturnDialog(false)}>إلغاء</Button><Button onClick={handleReturn} className="bg-primary">تسجيل العودة</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ===== Detail Sheet ===== */}
        <Sheet open={showDetail} onOpenChange={setShowDetail}>
          <SheetContent side="left" className="w-full sm:max-w-2xl overflow-y-auto" dir="rtl">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                <Navigation className="h-5 w-5 text-primary" />
                تفاصيل الحركة - {selectedMovement?.movement_number}
              </SheetTitle>
            </SheetHeader>
            {selectedMovement && (
              <div className="space-y-4 mt-4">
                {/* GPS Status */}
                {(selectedMovement.status === "في الطريق" || selectedMovement.status === "متأخر") && (
                  <Card className="border-primary/30 bg-primary/5">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <div className="relative"><Wifi className="h-4 w-4 text-primary" /><span className="absolute -top-0.5 -right-0.5 h-2 w-2 bg-emerald-500 rounded-full animate-ping" /></div>
                          <span className="text-sm font-bold">التتبع المباشر</span>
                        </div>
                        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => simulateGPSUpdate(selectedMovement)}>
                          <Locate className="h-3 w-3 ml-1" /> تحديث الموقع
                        </Button>
                      </div>
                      <div className="grid grid-cols-3 gap-3 text-center">
                        <div className="bg-background rounded-lg p-2"><p className="text-lg font-bold text-primary">{selectedMovement.speed || 0}</p><p className="text-[10px] text-muted-foreground">كم/س</p></div>
                        <div className="bg-background rounded-lg p-2"><p className="text-lg font-bold">{getLiveDuration(selectedMovement)}</p><p className="text-[10px] text-muted-foreground">مدة الرحلة</p></div>
                        <div className="bg-background rounded-lg p-2">
                          <p className="text-[11px] font-mono">{selectedMovement.last_known_lat?.toFixed(4)}, {selectedMovement.last_known_lng?.toFixed(4)}</p>
                          <p className="text-[10px] text-muted-foreground">إحداثيات</p>
                        </div>
                      </div>
                      {selectedMovement.last_gps_update && <p className="text-[10px] text-muted-foreground mt-2">آخر تحديث: {new Date(selectedMovement.last_gps_update).toLocaleString("ar-SA")}</p>}
                    </CardContent>
                  </Card>
                )}

                <Separator />
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><span className="text-muted-foreground">السيارة:</span> <span className="font-medium">{selectedMovement.vehicle}</span></div>
                  <div><span className="text-muted-foreground">اللوحة:</span> {selectedMovement.plate_number || "-"}</div>
                  <div><span className="text-muted-foreground">السائق:</span> <span className="font-medium">{selectedMovement.driver}</span></div>
                  <div><span className="text-muted-foreground">الهاتف:</span> {selectedMovement.driver_phone || "-"}</div>
                  <div><span className="text-muted-foreground">تاريخ الخروج:</span> {selectedMovement.departure_date}</div>
                  <div><span className="text-muted-foreground">وقت الخروج:</span> {selectedMovement.departure_time || "-"}</div>
                  <div><span className="text-muted-foreground">تاريخ العودة:</span> {selectedMovement.return_date || "-"}</div>
                  <div><span className="text-muted-foreground">وقت العودة:</span> {selectedMovement.return_time || "-"}</div>
                  <div><span className="text-muted-foreground">الوجهة:</span> {selectedMovement.destination}</div>
                  <div><span className="text-muted-foreground">نقطة الانطلاق:</span> {selectedMovement.pickup_location || "-"}</div>
                  <div><span className="text-muted-foreground">عداد البداية:</span> {selectedMovement.mileage_start} كم</div>
                  <div><span className="text-muted-foreground">عداد النهاية:</span> {selectedMovement.mileage_end > 0 ? `${selectedMovement.mileage_end} كم` : "-"}</div>
                  <div><span className="text-muted-foreground">المسافة:</span> {selectedMovement.distance_km || (selectedMovement.mileage_end > 0 ? selectedMovement.mileage_end - selectedMovement.mileage_start : 0)} كم</div>
                  <div><span className="text-muted-foreground">الركاب:</span> {selectedMovement.passengers_count}</div>
                  <div><span className="text-muted-foreground">وقود البداية:</span> {selectedMovement.fuel_level_start || "-"}</div>
                  <div><span className="text-muted-foreground">وقود النهاية:</span> {selectedMovement.fuel_level_end || "-"}</div>
                  <div><span className="text-muted-foreground">الحالة:</span> <Badge className={statusConfig[selectedMovement.status]?.color}>{selectedMovement.status}</Badge></div>
                </div>
                {selectedMovement.purpose && <div className="text-sm"><span className="text-muted-foreground">الغرض:</span> <p className="mt-1">{selectedMovement.purpose}</p></div>}

                {/* Checkpoints */}
                {selectedMovement.checkpoints && selectedMovement.checkpoints.length > 0 && (
                  <div>
                    <h4 className="text-sm font-bold mb-2 flex items-center gap-1"><Target className="h-4 w-4 text-primary" /> نقاط المرور ({selectedMovement.checkpoints.length})</h4>
                    <div className="space-y-1">
                      {selectedMovement.checkpoints.map((cp, idx) => (
                        <div key={idx} className="flex items-center gap-2 text-xs bg-muted/30 rounded p-2">
                          <CircleDot className="h-3 w-3 text-primary shrink-0" />
                          <span className="font-medium">{cp.name}</span>
                          <span className="text-muted-foreground mr-auto">{cp.time}</span>
                          <span className="font-mono text-[10px] text-muted-foreground">{cp.lat?.toFixed(3)}, {cp.lng?.toFixed(3)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {selectedMovement.notes && <div className="text-sm"><span className="text-muted-foreground">ملاحظات:</span> <p>{selectedMovement.notes}</p></div>}
              </div>
            )}
          </SheetContent>
        </Sheet>

        {/* ===== Live Tracking Sheet with Map ===== */}
        <Sheet open={showTrackingSheet} onOpenChange={setShowTrackingSheet}>
          <SheetContent side="left" className="w-full sm:max-w-4xl overflow-y-auto" dir="rtl">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2"><Radio className="h-5 w-5 text-primary" /> التتبع المباشر GPS</SheetTitle>
            </SheetHeader>
            <div className="space-y-4 mt-4">
              {/* Interactive Map */}
              <VehicleTrackingMap
                vehicles={activeVehicles as any}
                selectedVehicleId={mapSelectedVehicle}
                onSelectVehicle={(v) => setMapSelectedVehicle(v.id)}
                onViewDetails={(v) => { setSelectedMovement(v as any); setShowDetail(true); setShowTrackingSheet(false); }}
                onUpdateGPS={(v) => simulateGPSUpdate(v as any)}
                onRegisterReturn={(v) => { setSelectedMovement(v as any); setReturnForm({ return_time: "", mileage_end: 0, fuel_level_end: "", notes: "" }); setShowReturnDialog(true); setShowTrackingSheet(false); }}
                getLiveDuration={(v) => getLiveDuration(v as any)}
                height="400px"
              />

              {/* Vehicle cards below map */}
              {activeVehicles.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <WifiOff className="h-12 w-12 mx-auto mb-3 opacity-30" />
                  <p>لا توجد مركبات نشطة حالياً</p>
                </div>
              ) : activeVehicles.map(m => (
                <Card key={m.id} className={`border-s-4 cursor-pointer transition-all ${mapSelectedVehicle === m.id ? "ring-2 ring-primary" : ""} ${m.status === "متأخر" ? "border-s-destructive" : "border-s-emerald-500"}`}
                  onClick={() => setMapSelectedVehicle(mapSelectedVehicle === m.id ? null : m.id)}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h4 className="font-bold text-sm">{m.vehicle} <span className="text-muted-foreground font-normal">({m.plate_number})</span></h4>
                        <p className="text-xs text-muted-foreground">{m.driver} • {m.driver_phone}</p>
                      </div>
                      <Badge className={statusConfig[m.status]?.color}>{m.status}</Badge>
                    </div>
                    <div className="grid grid-cols-4 gap-2 text-center mb-3">
                      <div className="bg-muted/30 rounded p-2"><Gauge className="h-4 w-4 mx-auto text-primary mb-1" /><p className="text-sm font-bold">{m.speed || 0}</p><p className="text-[9px] text-muted-foreground">كم/س</p></div>
                      <div className="bg-muted/30 rounded p-2"><Timer className="h-4 w-4 mx-auto text-primary mb-1" /><p className="text-sm font-bold">{getLiveDuration(m)}</p><p className="text-[9px] text-muted-foreground">المدة</p></div>
                      <div className="bg-muted/30 rounded p-2"><MapPin className="h-4 w-4 mx-auto text-primary mb-1" /><p className="text-[10px] font-mono">{m.last_known_lat?.toFixed(3)}</p><p className="text-[9px] text-muted-foreground">خط العرض</p></div>
                      <div className="bg-muted/30 rounded p-2"><MapPin className="h-4 w-4 mx-auto text-primary mb-1" /><p className="text-[10px] font-mono">{m.last_known_lng?.toFixed(3)}</p><p className="text-[9px] text-muted-foreground">خط الطول</p></div>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <MapPin className="h-3 w-3" />{m.pickup_location} → {m.destination}
                    </div>
                    <div className="flex gap-2 mt-3">
                      <Button size="sm" variant="outline" className="text-xs h-7 flex-1" onClick={(e) => { e.stopPropagation(); simulateGPSUpdate(m); }}>
                        <Locate className="h-3 w-3 ml-1" /> تحديث الموقع
                      </Button>
                      <Button size="sm" variant="outline" className="text-xs h-7 flex-1" onClick={(e) => { e.stopPropagation(); setSelectedMovement(m); setShowDetail(true); setShowTrackingSheet(false); }}>
                        <Eye className="h-3 w-3 ml-1" /> التفاصيل
                      </Button>
                      <Button size="sm" className="text-xs h-7 flex-1 bg-primary" onClick={(e) => { e.stopPropagation(); setSelectedMovement(m); setReturnForm({ return_time: "", mileage_end: 0, fuel_level_end: "", notes: "" }); setShowReturnDialog(true); setShowTrackingSheet(false); }}>
                        <ArrowLeft className="h-3 w-3 ml-1" /> تسجيل عودة
                      </Button>
                    </div>
                    {m.last_gps_update && <p className="text-[9px] text-muted-foreground mt-2">آخر تحديث GPS: {new Date(m.last_gps_update).toLocaleString("ar-SA")}</p>}
                  </CardContent>
                </Card>
              ))}
            </div>
          </SheetContent>
        </Sheet>

        {/* ===== Full Map Dialog ===== */}
        <Dialog open={showMapView} onOpenChange={setShowMapView}>
          <DialogContent className="max-w-6xl max-h-[95vh] p-0" dir="rtl">
            <DialogHeader className="p-4 pb-2">
              <DialogTitle className="flex items-center gap-2"><Map className="h-5 w-5 text-primary" /> خريطة تتبع المركبات التفاعلية</DialogTitle>
              <DialogDescription>عرض مواقع جميع المركبات على الخريطة في الوقت الفعلي</DialogDescription>
            </DialogHeader>
            <div className="px-4 pb-4">
              <VehicleTrackingMap
                vehicles={movements.filter(m => m.last_known_lat && m.last_known_lng) as any}
                selectedVehicleId={mapSelectedVehicle}
                onSelectVehicle={(v) => setMapSelectedVehicle(v.id)}
                onViewDetails={(v) => { setSelectedMovement(v as any); setShowDetail(true); setShowMapView(false); }}
                onUpdateGPS={(v) => simulateGPSUpdate(v as any)}
                onRegisterReturn={(v) => { setSelectedMovement(v as any); setReturnForm({ return_time: "", mileage_end: 0, fuel_level_end: "", notes: "" }); setShowReturnDialog(true); setShowMapView(false); }}
                getLiveDuration={(v) => getLiveDuration(v as any)}
                height="70vh"
              />
            </div>
          </DialogContent>
        </Dialog>

        {/* ===== Vehicle History Sheet ===== */}
        <Sheet open={showHistorySheet} onOpenChange={setShowHistorySheet}>
          <SheetContent side="left" className="w-full sm:max-w-3xl overflow-y-auto" dir="rtl">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2"><Clock className="h-5 w-5 text-primary" /> سجل حركة مركبة</SheetTitle>
            </SheetHeader>
            <div className="space-y-4 mt-4">
              <div className="grid grid-cols-3 gap-3">
                <Select value={historyVehicle} onValueChange={setHistoryVehicle}>
                  <SelectTrigger><SelectValue placeholder="اختر المركبة" /></SelectTrigger>
                  <SelectContent>
                    {vehicles.map(v => <SelectItem key={v} value={v}>{v}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Input type="date" value={historyFrom} onChange={e => setHistoryFrom(e.target.value)} placeholder="من تاريخ" />
                <Input type="date" value={historyTo} onChange={e => setHistoryTo(e.target.value)} placeholder="إلى تاريخ" />
              </div>

              {historyVehicle && (
                <>
                  <div className="grid grid-cols-3 gap-3">
                    <Card><CardContent className="p-3 text-center"><p className="text-lg font-bold">{vehicleHistory.length}</p><p className="text-[10px] text-muted-foreground">إجمالي الرحلات</p></CardContent></Card>
                    <Card><CardContent className="p-3 text-center"><p className="text-lg font-bold">{vehicleHistory.reduce((s, m) => s + (m.distance_km || (m.mileage_end > 0 ? m.mileage_end - m.mileage_start : 0)), 0)}</p><p className="text-[10px] text-muted-foreground">كم إجمالي</p></CardContent></Card>
                    <Card><CardContent className="p-3 text-center"><p className="text-lg font-bold">{vehicleHistory.reduce((s, m) => s + (m.duration_minutes || 0), 0)}</p><p className="text-[10px] text-muted-foreground">دقيقة إجمالي</p></CardContent></Card>
                  </div>

                  {vehicleHistory.length === 0 ? (
                    <p className="text-center py-8 text-muted-foreground">لا توجد حركات في الفترة المحددة</p>
                  ) : vehicleHistory.map(m => (
                    <Card key={m.id} className="hover:bg-muted/20">
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-mono">{m.movement_number}</span>
                          <Badge className={statusConfig[m.status]?.color} >{m.status}</Badge>
                        </div>
                        <div className="grid grid-cols-4 gap-2 text-xs">
                          <div><span className="text-muted-foreground">التاريخ:</span> {m.departure_date}</div>
                          <div><span className="text-muted-foreground">الوجهة:</span> {m.destination}</div>
                          <div><span className="text-muted-foreground">المسافة:</span> {m.distance_km || (m.mileage_end > 0 ? m.mileage_end - m.mileage_start : 0)} كم</div>
                          <div><span className="text-muted-foreground">السائق:</span> {m.driver}</div>
                        </div>
                        {m.checkpoints && m.checkpoints.length > 0 && (
                          <div className="mt-2 border-t pt-1">
                            <p className="text-[10px] text-muted-foreground">نقاط المرور: {m.checkpoints.map(c => c.name).join(" → ")}</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </>
              )}
            </div>
          </SheetContent>
        </Sheet>

        {/* Delete Confirm */}
        <ConfirmDialog open={showDelete} onOpenChange={setShowDelete} title="حذف سجل الحركة" description="هل أنت متأكد من حذف هذا السجل؟" confirmText="حذف" onConfirm={handleDelete} variant="danger" />

        {/* AI Panel */}
        <FleetAIPanel context={aiContext} activeTab="definitions" />
      </div>
    </Layout>
  );
}
