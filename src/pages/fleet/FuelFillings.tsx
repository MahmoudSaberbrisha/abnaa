import { useState, useMemo, useEffect, useCallback } from "react";
import { Layout } from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { StatCard } from "@/components/StatCard";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { FleetAIPanel } from "@/components/fleet/FleetAIPanel";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";
import {
  Fuel, Plus, Search, DollarSign, Gauge, Eye, Edit, Trash2,
  FileDown, Calendar, Car, MapPin, Clock, Droplets, Sparkles, RefreshCw
} from "lucide-react";

interface Filling {
  id: string; filling_number: string; card_id: string; vehicle: string; plate_number: string;
  driver: string; filling_date: string; filling_time: string; fuel_type: string;
  quantity_liters: number; unit_price: number; total_cost: number; odometer_reading: number;
  station_name: string; station_location: string; efficiency_km_per_liter: number;
  linked_movement_id: string; notes: string; created_at: string;
}

interface FuelCard { id: string; card_number: string; vehicle: string; driver: string; current_balance: number; }

const emptyForm = {
  card_id: "", vehicle: "", plate_number: "", driver: "",
  filling_date: new Date().toISOString().split("T")[0], filling_time: "",
  fuel_type: "بنزين 91", quantity_liters: 0, unit_price: 2.18,
  total_cost: 0, odometer_reading: 0, station_name: "", station_location: "", notes: "",
};


export default function FuelFillings() {
  const [fillings, setFillings] = useState<Filling[]>([]);
  const [cards, setCards] = useState<FuelCard[]>([]);
  const [movements, setMovements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");
  const [filterFuelType, setFilterFuelType] = useState("الكل");
  const [showForm, setShowForm] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Filling | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [selectedMovementId, setSelectedMovementId] = useState("");
  const [form, setForm] = useState({ ...emptyForm });

  const fetchData = useCallback(async () => {
    setLoading(true);
    const [f, c, m] = await Promise.all([
      supabase.from("fuel_fillings").select("*").order("filling_date", { ascending: false }),
      supabase.from("fuel_cards").select("id, card_number, vehicle, driver, current_balance").eq("status", "نشطة"),
      supabase.from("vehicle_movements").select("id, movement_number, vehicle, driver, departure_date, destination, mileage_start, mileage_end, distance_km, status").order("departure_date", { ascending: false }).limit(50),
    ]);
    setFillings((f.data as any[]) || []);
    setCards((c.data as any[]) || []);
    setMovements((m.data as any[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    const ch = supabase.channel("fuel_fillings_rt").on("postgres_changes", { event: "*", schema: "public", table: "fuel_fillings" }, () => fetchData()).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [fetchData]);

  const filtered = useMemo(() => fillings.filter(f => {
    if (search && !f.vehicle?.includes(search) && !f.driver?.includes(search) && !f.filling_number?.includes(search) && !f.station_name?.includes(search)) return false;
    if (filterDateFrom && f.filling_date < filterDateFrom) return false;
    if (filterDateTo && f.filling_date > filterDateTo) return false;
    if (filterFuelType !== "الكل" && f.fuel_type !== filterFuelType) return false;
    return true;
  }), [fillings, search, filterDateFrom, filterDateTo, filterFuelType]);

  const kpis = useMemo(() => {
    const thisMonth = new Date().toISOString().slice(0, 7);
    const mf = fillings.filter(f => f.filling_date?.startsWith(thisMonth));
    return {
      total: fillings.length,
      monthLiters: Math.round(mf.reduce((s, f) => s + (f.quantity_liters || 0), 0)),
      monthCost: Math.round(mf.reduce((s, f) => s + (f.total_cost || 0), 0)),
      avgEfficiency: (() => {
        const eff = fillings.filter(f => f.efficiency_km_per_liter && f.efficiency_km_per_liter > 0);
        return eff.length > 0 ? Math.round((eff.reduce((s, f) => s + f.efficiency_km_per_liter, 0) / eff.length) * 10) / 10 : 0;
      })(),
    };
  }, [fillings]);

  const updateCost = (qty: number, price: number) => {
    setForm(p => ({ ...p, quantity_liters: qty, unit_price: price, total_cost: Math.round(qty * price * 100) / 100 }));
  };

  const fillFromCard = (cardId: string) => {
    const card = cards.find(c => c.id === cardId);
    if (card) setForm(p => ({ ...p, card_id: cardId, vehicle: card.vehicle, driver: card.driver }));
  };

  const handleSave = async () => {
    if (!form.vehicle || !form.driver || form.quantity_liters <= 0) { toast.error("يرجى تعبئة الحقول المطلوبة (المركبة، السائق، الكمية)"); return; }
    const payload: any = { ...form, total_cost: form.quantity_liters * form.unit_price, card_id: form.card_id || null, linked_movement_id: selectedMovementId || null, updated_at: new Date().toISOString() };
    if (editingId) {
      const { error } = await supabase.from("fuel_fillings").update(payload).eq("id", editingId);
      if (error) { toast.error("خطأ في التحديث"); return; }
      toast.success("تم تحديث سجل التعبئة");
    } else {
      payload.filling_number = `FF-${Date.now().toString().slice(-6)}`;
      if (form.card_id) {
        const card = cards.find(c => c.id === form.card_id);
        if (card) {
          if (card.current_balance < payload.total_cost) {
            toast.error(`رصيد الشريحة غير كافٍ (${card.current_balance} ريال)`, { description: `التكلفة المطلوبة: ${payload.total_cost} ريال` });
            return;
          }
          await supabase.from("fuel_cards").update({
            current_balance: Math.max(0, card.current_balance - payload.total_cost),
            updated_at: new Date().toISOString(),
          }).eq("id", form.card_id);
        }
      }
      const { error } = await supabase.from("fuel_fillings").insert(payload);
      if (error) { toast.error("خطأ في الحفظ"); return; }
      toast.success("تم تسجيل تعبئة الوقود بنجاح");
    }
    resetForm();
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    await supabase.from("fuel_fillings").delete().eq("id", deleteId);
    toast.success("تم الحذف"); setShowDelete(false); setDeleteId(null);
  };

  const resetForm = () => { setForm({ ...emptyForm }); setEditingId(null); setSelectedMovementId(""); setShowForm(false); };

  const exportCsv = () => {
    const headers = ["رقم التعبئة", "المركبة", "رقم اللوحة", "السائق", "التاريخ", "نوع الوقود", "الكمية (لتر)", "سعر اللتر", "التكلفة", "العداد", "المحطة", "الكفاءة"];
    const rows = filtered.map(f => [f.filling_number, f.vehicle, f.plate_number || "-", f.driver, f.filling_date, f.fuel_type, f.quantity_liters, f.unit_price, f.total_cost, f.odometer_reading || "-", f.station_name || "-", f.efficiency_km_per_liter || "-"]);
    const csv = "\uFEFF" + [headers, ...rows].map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = `fuel_fillings_${new Date().toISOString().split("T")[0]}.csv`;
    a.click(); toast.success("تم التصدير");
  };

  const openEdit = (f: Filling) => {
    setEditingId(f.id);
    setForm({
      card_id: f.card_id || "", vehicle: f.vehicle, plate_number: f.plate_number || "",
      driver: f.driver, filling_date: f.filling_date, filling_time: f.filling_time || "",
      fuel_type: f.fuel_type || "بنزين 91", quantity_liters: f.quantity_liters,
      unit_price: f.unit_price || 2.18, total_cost: f.total_cost,
      odometer_reading: f.odometer_reading || 0, station_name: f.station_name || "",
      station_location: f.station_location || "", notes: f.notes || ""
    });
    setShowForm(true);
  };

  return (
    <Layout title="تسجيل تعبئة الوقود" subtitle="تسجيل ومتابعة عمليات تعبئة الوقود للمركبات">
      <div className="space-y-5" dir="rtl">
        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3" dir="rtl">
          <StatCard title="إجمالي التعبئات" value={kpis.total} icon={Fuel} variant="primary" />
          <StatCard title="وقود الشهر" value={`${kpis.monthLiters}`} icon={Droplets} variant="emerald" subtitle="لتر" />
          <StatCard title="تكلفة الشهر" value={`${kpis.monthCost.toLocaleString()}`} icon={DollarSign} variant="amber" subtitle="ريال" />
          <StatCard title="كفاءة متوسطة" value={`${kpis.avgEfficiency}`} icon={Gauge} variant="sky" subtitle="كم/لتر" />
        </div>

        {/* Filters */}
        <Card dir="rtl"><CardContent className="p-4">
          <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
            <div className="col-span-2 relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="بحث بالمركبة، السائق، رقم التعبئة، المحطة..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
            </div>
            <Input type="date" value={filterDateFrom} onChange={e => setFilterDateFrom(e.target.value)} title="من تاريخ" />
            <Input type="date" value={filterDateTo} onChange={e => setFilterDateTo(e.target.value)} title="إلى تاريخ" />
            <Select value={filterFuelType} onValueChange={setFilterFuelType}>
              <SelectTrigger><SelectValue placeholder="نوع الوقود" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="الكل">جميع الأنواع</SelectItem>
                <SelectItem value="بنزين 91">بنزين 91</SelectItem>
                <SelectItem value="بنزين 95">بنزين 95</SelectItem>
                <SelectItem value="ديزل">ديزل</SelectItem>
              </SelectContent>
            </Select>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" size="sm" onClick={exportCsv} className="h-9"><FileDown className="h-4 w-4 ml-1" />تصدير</Button>
              <Button onClick={() => { resetForm(); setShowForm(true); }} className="h-9"><Plus className="h-4 w-4 ml-1" />تعبئة جديدة</Button>
            </div>
          </div>
        </CardContent></Card>

        {/* Table */}
        <Card dir="rtl"><CardContent className="p-0">
          <ScrollArea className="w-full" dir="ltr">
            <Table dir="rtl">
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead className="text-right font-bold">رقم التعبئة</TableHead>
                  <TableHead className="text-right font-bold">المركبة</TableHead>
                  <TableHead className="text-right font-bold">السائق</TableHead>
                  <TableHead className="text-right font-bold">التاريخ</TableHead>
                  <TableHead className="text-right font-bold">نوع الوقود</TableHead>
                  <TableHead className="text-right font-bold">الكمية</TableHead>
                  <TableHead className="text-right font-bold">التكلفة</TableHead>
                  <TableHead className="text-right font-bold">العداد</TableHead>
                  <TableHead className="text-right font-bold">المحطة</TableHead>
                  <TableHead className="text-right font-bold">الكفاءة</TableHead>
                  <TableHead className="text-center font-bold w-28">إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={11} className="text-center py-12 text-muted-foreground">جاري التحميل...</TableCell></TableRow>
                ) : filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={11} className="text-center py-12">
                    <div className="table-empty-state">
                      <Fuel className="h-12 w-12" />
                      <p>لا توجد تعبئات تطابق معايير البحث</p>
                    </div>
                  </TableCell></TableRow>
                ) : filtered.map(f => (
                  <TableRow key={f.id} className="table-row-enhanced">
                    <TableCell className="font-mono text-xs text-primary font-bold">{f.filling_number}</TableCell>
                    <TableCell className="text-xs font-medium">{f.vehicle}</TableCell>
                    <TableCell className="text-xs">{f.driver}</TableCell>
                    <TableCell className="text-xs">{f.filling_date}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[10px]">{f.fuel_type}</Badge>
                    </TableCell>
                    <TableCell className="text-xs font-bold">{f.quantity_liters} لتر</TableCell>
                    <TableCell className="text-xs font-bold text-primary">{f.total_cost?.toFixed(2)} ريال</TableCell>
                    <TableCell className="text-xs font-mono">{f.odometer_reading > 0 ? `${f.odometer_reading.toLocaleString()} كم` : "-"}</TableCell>
                    <TableCell className="text-xs max-w-[120px] truncate">{f.station_name || "-"}</TableCell>
                    <TableCell>
                      {f.efficiency_km_per_liter && f.efficiency_km_per_liter > 0 ? (
                        <Badge variant="outline" className={`text-[10px] ${f.efficiency_km_per_liter < 6 ? "border-destructive text-destructive" : f.efficiency_km_per_liter < 10 ? "border-amber-500 text-amber-600" : "border-emerald-500 text-emerald-600"}`}>
                          {f.efficiency_km_per_liter} كم/لتر
                        </Badge>
                      ) : "-"}
                    </TableCell>
                    <TableCell>
                      <div className="grid grid-flow-col auto-cols-max gap-1 justify-center">
                        <button className="action-icon view" onClick={() => { setSelected(f); setShowDetail(true); }} title="معاينة"><Eye className="h-3.5 w-3.5" /></button>
                        <button className="action-icon edit" onClick={() => openEdit(f)} title="تعديل"><Edit className="h-3.5 w-3.5" /></button>
                        <button className="action-icon delete" onClick={() => { setDeleteId(f.id); setShowDelete(true); }} title="حذف"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent></Card>

        {/* Form Dialog */}
        <Dialog open={showForm} onOpenChange={v => { if (!v) resetForm(); }}>
          <DialogContent className="max-w-3xl" dir="rtl">
            <DialogHeader>
              <div className="dialog-header-brand">
                <Fuel className="h-5 w-5" />
                {editingId ? "تعديل سجل التعبئة" : "تسجيل تعبئة وقود جديدة"}
              </div>
              <DialogDescription className="text-xs text-muted-foreground mt-1">F-FUEL-03 — نموذج تسجيل تعبئة وقود</DialogDescription>
            </DialogHeader>
            <ScrollArea className="max-h-[65vh]" dir="ltr">
              <div className="space-y-4 p-1" dir="rtl">
                {/* Card selection */}
                {!editingId && cards.length > 0 && (
                  <div className="form-container gold">
                    <div className="section-title gold">
                      <span className="section-number gold">⚡</span>
                      استيراد من شريحة وقود
                    </div>
                    <Select value={form.card_id} onValueChange={v => fillFromCard(v)}>
                      <SelectTrigger><SelectValue placeholder="اختر شريحة لاستيراد بيانات المركبة والسائق تلقائياً" /></SelectTrigger>
                      <SelectContent>
                        {cards.map(c => <SelectItem key={c.id} value={c.id}>{c.card_number} — {c.vehicle} ({c.driver}) | الرصيد: {c.current_balance} ريال</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {/* Section 1: Vehicle & Driver */}
                <div className="form-container">
                  <div className="section-title">
                    <span className="section-number">1</span>
                    بيانات المركبة والسائق
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <Label className="form-field-label">المركبة <span className="text-destructive">*</span></Label>
                      <Input value={form.vehicle} onChange={e => setForm(p => ({ ...p, vehicle: e.target.value }))} placeholder="مثال: تويوتا هايلكس 2023" />
                    </div>
                    <div>
                      <Label className="form-field-label">رقم اللوحة</Label>
                      <Input value={form.plate_number} onChange={e => setForm(p => ({ ...p, plate_number: e.target.value }))} placeholder="أ ب ج 1234" />
                    </div>
                    <div>
                      <Label className="form-field-label">السائق <span className="text-destructive">*</span></Label>
                      <Input value={form.driver} onChange={e => setForm(p => ({ ...p, driver: e.target.value }))} placeholder="اسم السائق" />
                    </div>
                  </div>
                </div>

                {/* Section 2: Date & Fuel */}
                <div className="form-container gold">
                  <div className="section-title gold">
                    <span className="section-number gold">2</span>
                    بيانات التعبئة
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <Label className="form-field-label">تاريخ التعبئة</Label>
                      <Input type="date" value={form.filling_date} onChange={e => setForm(p => ({ ...p, filling_date: e.target.value }))} />
                    </div>
                    <div>
                      <Label className="form-field-label">وقت التعبئة</Label>
                      <Input type="time" value={form.filling_time} onChange={e => setForm(p => ({ ...p, filling_time: e.target.value }))} />
                    </div>
                    <div>
                      <Label className="form-field-label">نوع الوقود</Label>
                      <Select value={form.fuel_type} onValueChange={v => setForm(p => ({ ...p, fuel_type: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="بنزين 91">بنزين 91</SelectItem>
                          <SelectItem value="بنزين 95">بنزين 95</SelectItem>
                          <SelectItem value="ديزل">ديزل</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="form-field-label">كمية الوقود (لتر) <span className="text-destructive">*</span></Label>
                      <Input type="number" value={form.quantity_liters || ""} onChange={e => updateCost(+e.target.value, form.unit_price)} placeholder="0" />
                    </div>
                    <div>
                      <Label className="form-field-label">سعر اللتر (ريال)</Label>
                      <Input type="number" step="0.01" value={form.unit_price} onChange={e => updateCost(form.quantity_liters, +e.target.value)} />
                    </div>
                    <div>
                      <Label className="form-field-label">التكلفة الإجمالية</Label>
                      <div className="grid grid-cols-1 items-center h-9 px-3 rounded-md border border-primary/30 bg-primary/5 text-sm font-bold text-primary">
                        {(form.quantity_liters * form.unit_price).toFixed(2)} ريال
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 3: Odometer & Station */}
                <div className="form-container">
                  <div className="section-title">
                    <span className="section-number">3</span>
                    العداد والمحطة
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <Label className="form-field-label">عداد المركبة (KM)</Label>
                      <Input type="number" value={form.odometer_reading || ""} onChange={e => setForm(p => ({ ...p, odometer_reading: +e.target.value }))} placeholder="0" />
                    </div>
                    <div>
                      <Label className="form-field-label">محطة الوقود</Label>
                      <Input value={form.station_name} onChange={e => setForm(p => ({ ...p, station_name: e.target.value }))} placeholder="مثال: محطة أرامكو" />
                    </div>
                    <div>
                      <Label className="form-field-label">موقع المحطة</Label>
                      <Input value={form.station_location} onChange={e => setForm(p => ({ ...p, station_location: e.target.value }))} placeholder="المدينة / الحي" />
                    </div>
                  </div>
                </div>

                {/* Section 3.5: Link to Trip */}
                <div className="form-container">
                  <div className="section-title">
                    <span className="section-number">🔗</span>
                    ربط بالرحلة (اختياري)
                  </div>
                  <Select value={selectedMovementId} onValueChange={v => {
                    setSelectedMovementId(v);
                    const mv = movements.find((m: any) => m.id === v);
                    if (mv) {
                      setForm(p => ({ ...p, vehicle: mv.vehicle, driver: mv.driver, odometer_reading: mv.mileage_end || mv.mileage_start || p.odometer_reading }));
                      toast.info("تم استيراد بيانات الرحلة");
                    }
                  }}>
                    <SelectTrigger><SelectValue placeholder="اختر رحلة لربط التعبئة بها وحساب الكفاءة" /></SelectTrigger>
                    <SelectContent>
                      {movements.filter((m: any) => !form.vehicle || m.vehicle === form.vehicle).map((m: any) => (
                        <SelectItem key={m.id} value={m.id}>
                          {m.movement_number} — {m.vehicle} → {m.destination} ({m.departure_date}) {m.distance_km ? `| ${m.distance_km} كم` : ""}
                        </SelectItem>
                      ))}
                      {movements.filter((m: any) => !form.vehicle || m.vehicle === form.vehicle).length === 0 && (
                        <SelectItem value="none" disabled>لا توجد رحلات متاحة</SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>

                {/* Notes */}
                <div className="form-container gold">
                  <div className="section-title gold">
                    <span className="section-number gold">4</span>
                    ملاحظات
                  </div>
                  <Textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} rows={2} placeholder="ملاحظات إضافية (اختياري)" />
                </div>
              </div>
            </ScrollArea>
            <div className="dialog-footer">
              <Button variant="outline" onClick={resetForm}>إلغاء</Button>
              <Button onClick={handleSave} className="btn-brand-submit">{editingId ? "تحديث" : "تسجيل التعبئة"}</Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Detail Sheet */}
        <Sheet open={showDetail} onOpenChange={setShowDetail}>
          <SheetContent side="left" className="w-full sm:max-w-xl" dir="rtl">
            <SheetHeader>
              <SheetTitle className="grid grid-flow-col auto-cols-max items-center gap-2 text-lg">
                <div className="w-8 h-8 rounded-lg bg-primary/10 grid place-items-center">
                  <Fuel className="h-4 w-4 text-primary" />
                </div>
                تفاصيل التعبئة
              </SheetTitle>
            </SheetHeader>
            {selected && (
              <ScrollArea className="h-[calc(100vh-100px)] mt-4" dir="ltr">
                <div className="space-y-4 pe-2" dir="rtl">
                  {/* Header badge */}
                  <div className="grid grid-flow-col auto-cols-max items-center gap-2">
                    <Badge variant="outline" className="font-mono text-primary">{selected.filling_number}</Badge>
                    <Badge variant="outline">{selected.fuel_type}</Badge>
                  </div>

                  {/* Section 1 */}
                  <div className="form-container">
                    <div className="section-title">
                      <span className="section-number">1</span>
                      المركبة والسائق
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="grid grid-cols-[auto_1fr] items-center gap-2">
                        <Car className="h-4 w-4 text-primary" />
                        <div><span className="text-muted-foreground text-xs">المركبة</span><br /><strong>{selected.vehicle}</strong></div>
                      </div>
                      <div>
                        <span className="text-muted-foreground text-xs">رقم اللوحة</span><br /><strong>{selected.plate_number || "-"}</strong>
                      </div>
                      <div>
                        <span className="text-muted-foreground text-xs">السائق</span><br /><strong>{selected.driver}</strong>
                      </div>
                      <div className="grid grid-cols-[auto_1fr] items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <div><span className="text-muted-foreground text-xs">التاريخ</span><br /><strong>{selected.filling_date}</strong></div>
                      </div>
                    </div>
                  </div>

                  {/* Section 2 */}
                  <div className="form-container gold">
                    <div className="section-title gold">
                      <span className="section-number gold">2</span>
                      بيانات الوقود
                    </div>
                    <div className="grid grid-cols-3 gap-3 text-sm">
                      <div className="text-center p-3 rounded-lg bg-primary/5 border border-primary/20">
                        <Droplets className="h-5 w-5 text-primary mx-auto mb-1" />
                        <p className="text-lg font-extrabold text-primary">{selected.quantity_liters}</p>
                        <p className="text-[10px] text-muted-foreground">لتر</p>
                      </div>
                      <div className="text-center p-3 rounded-lg bg-secondary/5 border border-secondary/20">
                        <DollarSign className="h-5 w-5 text-secondary mx-auto mb-1" />
                        <p className="text-lg font-extrabold text-secondary-dark">{selected.total_cost?.toFixed(2)}</p>
                        <p className="text-[10px] text-muted-foreground">ريال</p>
                      </div>
                      <div className="text-center p-3 rounded-lg bg-sky-50 border border-sky-200">
                        <Gauge className="h-5 w-5 text-sky-600 mx-auto mb-1" />
                        <p className="text-lg font-extrabold text-sky-700">{selected.efficiency_km_per_liter || "-"}</p>
                        <p className="text-[10px] text-muted-foreground">كم/لتر</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-sm mt-2">
                      <div><span className="text-muted-foreground text-xs">سعر اللتر:</span> <strong>{selected.unit_price} ريال</strong></div>
                      <div><span className="text-muted-foreground text-xs">الوقت:</span> <strong>{selected.filling_time || "-"}</strong></div>
                    </div>
                  </div>

                  {/* Section 3 */}
                  <div className="form-container">
                    <div className="section-title">
                      <span className="section-number">3</span>
                      العداد والمحطة
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="grid grid-cols-[auto_1fr] items-center gap-2">
                        <Gauge className="h-4 w-4 text-muted-foreground" />
                        <div><span className="text-muted-foreground text-xs">عداد المركبة</span><br /><strong>{selected.odometer_reading > 0 ? `${selected.odometer_reading.toLocaleString()} كم` : "-"}</strong></div>
                      </div>
                      <div className="grid grid-cols-[auto_1fr] items-center gap-2">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        <div><span className="text-muted-foreground text-xs">المحطة</span><br /><strong>{selected.station_name || "-"}</strong></div>
                      </div>
                    </div>
                  </div>

                  {/* Linked Trip */}
                  {selected.linked_movement_id && (() => {
                    const trip = movements.find((m: any) => m.id === selected.linked_movement_id);
                    return trip ? (
                      <div className="form-container">
                        <div className="section-title">
                          <span className="section-number">🔗</span>
                          الرحلة المرتبطة
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div><span className="text-muted-foreground text-xs">رقم الرحلة</span><br /><strong>{trip.movement_number}</strong></div>
                          <div><span className="text-muted-foreground text-xs">الوجهة</span><br /><strong>{trip.destination}</strong></div>
                          <div><span className="text-muted-foreground text-xs">المسافة</span><br /><strong>{trip.distance_km ? `${trip.distance_km} كم` : "-"}</strong></div>
                          <div><span className="text-muted-foreground text-xs">الحالة</span><br /><strong>{trip.status}</strong></div>
                        </div>
                      </div>
                    ) : null;
                  })()}

                  {selected.notes && (
                    <div className="form-container gold">
                      <div className="section-title gold">
                        <span className="section-number gold">4</span>
                        ملاحظات
                      </div>
                      <p className="text-sm text-muted-foreground">{selected.notes}</p>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <Button variant="outline" onClick={() => { setShowDetail(false); openEdit(selected); }}>
                      <Edit className="h-4 w-4 ml-1" /> تعديل
                    </Button>
                    <Button variant="outline" className="border-destructive/30 text-destructive hover:bg-destructive/5" onClick={() => { setShowDetail(false); setDeleteId(selected.id); setShowDelete(true); }}>
                      <Trash2 className="h-4 w-4 ml-1" /> حذف
                    </Button>
                  </div>
                </div>
              </ScrollArea>
            )}
          </SheetContent>
        </Sheet>

        <ConfirmDialog open={showDelete} onOpenChange={setShowDelete} title="حذف التعبئة" description="هل أنت متأكد من حذف سجل التعبئة هذا؟ لا يمكن التراجع عن هذا الإجراء." confirmText="حذف" onConfirm={handleDelete} variant="danger" />
        <FleetAIPanel context={`تعبئات الوقود: ${kpis.total} تعبئة، شهري ${kpis.monthLiters} لتر، تكلفة ${kpis.monthCost} ريال، متوسط الكفاءة ${kpis.avgEfficiency} كم/لتر`} activeTab="definitions" />
      </div>
    </Layout>
  );
}
