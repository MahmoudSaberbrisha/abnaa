import { useState, useMemo } from "react";
import { Layout } from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { FormTabs, type FormTabItem } from "@/components/ui/form-tabs";
import { toast } from "@/components/ui/sonner";
import { StatCard } from "@/components/StatCard";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { RowActionsMenu } from "@/components/RowActionsMenu";
import { FleetAIPanel } from "@/components/fleet/FleetAIPanel";
import AttachmentManager, { type AttachmentInfo } from "@/components/facilities/AttachmentManager";
import { useVehiclesData, type Vehicle } from "@/hooks/useVehiclesData";
import {
  Car, Plus, Search, CheckCircle2, AlertTriangle, Wrench, XCircle,
  FileDown, Printer, Filter, Fuel, Gauge, Shield, Calendar,
  MapPin, User, Tag, Palette, CreditCard, Hash, Eye, Pencil,
  BarChart3, Truck, Bus, CarFront, Copy, ToggleLeft, Trash2,
  Paperclip, FileText, IdCard
} from "lucide-react";

const statusConfig: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; icon: any; color: string }> = {
  "جاهزة": { variant: "default", icon: CheckCircle2, color: "text-primary" },
  "في الصيانة": { variant: "secondary", icon: Wrench, color: "text-secondary-dark" },
  "معطّلة": { variant: "destructive", icon: XCircle, color: "text-destructive" },
};

const typeIcons: Record<string, any> = {
  "سيدان": CarFront, "دفع رباعي": Car, "بيك أب": Truck, "حافلة صغيرة": Bus,
  "حافلة كبيرة": Bus, "شاحنة": Truck, "فان": Truck,
};

const emptyForm = {
  plate_number: "", brand: "", model: "", year: new Date().getFullYear(), color: "",
  type: "سيدان", vin: "", registration_expiry: "", insurance_expiry: "",
  insurance_company: "", insurance_type: "شامل", fuel_type: "بنزين 91",
  assigned_driver: "", driver_phone: "", mileage: 0, location: "المقر الرئيسي",
  department: "", classification: "سيدان", purchase_date: "", purchase_cost: 0, notes: "",
};

export default function VehicleData() {
  const { vehicles, isLoading, addVehicle, updateVehicle, deleteVehicle } = useVehiclesData();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editItem, setEditItem] = useState<Vehicle | null>(null);
  const [detailItem, setDetailItem] = useState<Vehicle | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingItem, setDeletingItem] = useState<Vehicle | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [formTab, setFormTab] = useState("basic");
  const [formAttachments, setFormAttachments] = useState<AttachmentInfo[]>([]);

  // Filter
  const filtered = useMemo(() => vehicles.filter(v => {
    if (search && !v.plate_number.includes(search) && !v.brand.includes(search) && !v.model.includes(search) && !v.assigned_driver.includes(search) && !v.vin.toLowerCase().includes(search.toLowerCase())) return false;
    if (statusFilter !== "all" && v.status !== statusFilter) return false;
    if (typeFilter !== "all" && v.type !== typeFilter) return false;
    return true;
  }), [vehicles, search, statusFilter, typeFilter]);

  // Stats
  const totalVehicles = vehicles.length;
  const readyCount = vehicles.filter(v => v.status === "جاهزة").length;
  const maintenanceCount = vehicles.filter(v => v.status === "في الصيانة").length;
  const disabledCount = vehicles.filter(v => v.status === "معطّلة").length;
  const totalMileage = vehicles.reduce((s, v) => s + v.mileage, 0);
  const totalValue = vehicles.reduce((s, v) => s + v.purchase_cost, 0);

  // CRUD
  const openAdd = () => {
    setEditItem(null);
    setForm(emptyForm);
    setFormAttachments([]);
    setFormTab("basic");
    setFormOpen(true);
  };

  const openEdit = (v: Vehicle) => {
    setEditItem(v);
    setForm({
      plate_number: v.plate_number, brand: v.brand, model: v.model, year: v.year, color: v.color,
      type: v.type, vin: v.vin, registration_expiry: v.registration_expiry, insurance_expiry: v.insurance_expiry,
      insurance_company: v.insurance_company, insurance_type: v.insurance_type, fuel_type: v.fuel_type,
      assigned_driver: v.assigned_driver, driver_phone: v.driver_phone, mileage: v.mileage,
      location: v.location, department: v.department, classification: v.classification,
      purchase_date: v.purchase_date, purchase_cost: v.purchase_cost, notes: v.notes,
    });
    setFormAttachments([]);
    setFormTab("basic");
    setFormOpen(true);
  };

  const handleSave = () => {
    if (!form.plate_number.trim() || !form.brand.trim()) {
      toast.error("يرجى إدخال رقم اللوحة والماركة");
      return;
    }
    if (editItem) {
      updateVehicle.mutate({ id: editItem.id, ...form });
    } else {
      addVehicle.mutate({ ...form, status: "جاهزة", is_active: true });
    }
    setFormOpen(false);
  };

  const handleDelete = () => {
    if (!deletingItem) return;
    deleteVehicle.mutate(deletingItem.id);
    setDeleteOpen(false);
    setDeletingItem(null);
  };

  const changeStatus = (id: string, status: string) => {
    updateVehicle.mutate({ id, status, is_active: status !== "معطّلة" });
  };

  const duplicateVehicle = (v: Vehicle) => {
    const { id, ...rest } = v;
    addVehicle.mutate({ ...rest, plate_number: `${v.plate_number} (نسخة)`, notes: `نسخة من ${v.plate_number}` });
  };

  // Export
  const exportCSV = () => {
    const headers = ["#", "رقم اللوحة", "الماركة", "الموديل", "السنة", "اللون", "النوع", "رقم الهيكل", "الوقود", "العداد", "السائق", "الحالة", "موقع", "انتهاء الرخصة", "انتهاء التأمين"];
    const rows = filtered.map((v, i) => [i + 1, v.plate_number, v.brand, v.model, v.year, v.color, v.type, v.vin, v.fuel_type, v.mileage, v.assigned_driver, v.status, v.location, v.registration_expiry, v.insurance_expiry]);
    const csv = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `vehicles_${new Date().toISOString().split("T")[0]}.csv`; a.click();
    URL.revokeObjectURL(url);
    toast.success("تم تصدير البيانات");
  };

  // Print
  const printTable = () => {
    const html = `<html dir="rtl"><head><title>سجل المركبات</title>
    <style>body{font-family:Tajawal,sans-serif;padding:20px}table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #ddd;padding:6px;text-align:right}th{background:#96BE3C;color:white}h1{color:#333;font-size:18px}.badge{padding:2px 8px;border-radius:4px;font-size:11px}.ready{background:#e8f5e9;color:#2e7d32}.maint{background:#fff3e0;color:#e65100}.disabled{background:#fce4ec;color:#c62828}@media print{body{padding:0}}</style>
    </head><body>
    <h1>🚗 سجل المركبات — إدارة النقل</h1>
    <p>تاريخ الطباعة: ${new Date().toLocaleDateString("ar-SA")} | إجمالي: ${filtered.length} مركبة</p>
    <table><thead><tr><th>#</th><th>اللوحة</th><th>الماركة</th><th>الموديل</th><th>السنة</th><th>النوع</th><th>الوقود</th><th>العداد</th><th>السائق</th><th>الموقع</th><th>الحالة</th></tr></thead>
    <tbody>${filtered.map((v, i) => `<tr><td>${i + 1}</td><td><strong>${v.plate_number}</strong></td><td>${v.brand}</td><td>${v.model}</td><td>${v.year}</td><td>${v.type}</td><td>${v.fuel_type}</td><td>${v.mileage.toLocaleString()} كم</td><td>${v.assigned_driver}</td><td>${v.location}</td><td><span class="badge ${v.status === "جاهزة" ? "ready" : v.status === "في الصيانة" ? "maint" : "disabled"}">${v.status}</span></td></tr>`).join("")}</tbody></table>
    <p style="margin-top:16px;font-size:11px;color:#999">جاهزة: ${readyCount} | في الصيانة: ${maintenanceCount} | معطّلة: ${disabledCount} | إجمالي المسافة: ${totalMileage.toLocaleString()} كم</p>
    </body></html>`;
    const win = window.open("", "_blank");
    if (win) { win.document.write(html); win.document.close(); win.print(); }
  };

  // Print single vehicle
  const printVehicleCard = (v: Vehicle) => {
    const html = `<html dir="rtl"><head><title>بطاقة مركبة - ${v.plate_number}</title>
    <style>body{font-family:Tajawal,sans-serif;padding:30px;max-width:700px;margin:auto}.header{background:linear-gradient(135deg,#96BE3C,#7aa530);color:white;padding:20px;border-radius:12px;margin-bottom:20px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.item{padding:10px;border:1px solid #e0e0e0;border-radius:8px}.item label{font-size:11px;color:#888;display:block;margin-bottom:2px}.item strong{font-size:14px}@media print{body{padding:10px}}</style>
    </head><body>
    <div class="header"><h2 style="margin:0">🚗 بطاقة المركبة</h2><p style="margin:4px 0 0;opacity:0.9">${v.plate_number} — ${v.brand} ${v.model}</p></div>
    <div class="grid">
    <div class="item"><label>رقم اللوحة</label><strong>${v.plate_number}</strong></div>
    <div class="item"><label>الماركة / الموديل</label><strong>${v.brand} ${v.model} (${v.year})</strong></div>
    <div class="item"><label>اللون</label><strong>${v.color}</strong></div>
    <div class="item"><label>النوع / التصنيف</label><strong>${v.type}</strong></div>
    <div class="item"><label>رقم الهيكل (VIN)</label><strong style="font-family:monospace;font-size:12px">${v.vin}</strong></div>
    <div class="item"><label>نوع الوقود</label><strong>${v.fuel_type}</strong></div>
    <div class="item"><label>عداد المسافة</label><strong>${v.mileage.toLocaleString()} كم</strong></div>
    <div class="item"><label>الحالة</label><strong>${v.status}</strong></div>
    <div class="item"><label>السائق المعيّن</label><strong>${v.assigned_driver}</strong></div>
    <div class="item"><label>هاتف السائق</label><strong>${v.driver_phone || "—"}</strong></div>
    <div class="item"><label>الموقع</label><strong>${v.location}</strong></div>
    <div class="item"><label>القسم</label><strong>${v.department}</strong></div>
    <div class="item"><label>شركة التأمين</label><strong>${v.insurance_company}</strong></div>
    <div class="item"><label>نوع التأمين</label><strong>${v.insurance_type}</strong></div>
    <div class="item"><label>انتهاء الرخصة</label><strong>${v.registration_expiry}</strong></div>
    <div class="item"><label>انتهاء التأمين</label><strong>${v.insurance_expiry}</strong></div>
    <div class="item"><label>تاريخ الشراء</label><strong>${v.purchase_date}</strong></div>
    <div class="item"><label>تكلفة الشراء</label><strong>${v.purchase_cost.toLocaleString()} ر.س</strong></div>
    </div>
    ${v.notes ? `<div style="margin-top:16px;padding:12px;border:1px solid #e0e0e0;border-radius:8px;background:#f9f9f9"><label style="font-size:11px;color:#888">ملاحظات</label><p style="margin:4px 0 0">${v.notes}</p></div>` : ""}
    <p style="margin-top:20px;font-size:10px;color:#aaa;text-align:center">تم الطباعة: ${new Date().toLocaleDateString("ar-SA")} — نظام إدارة النقل</p>
    </body></html>`;
    const win = window.open("", "_blank");
    if (win) { win.document.write(html); win.document.close(); win.print(); }
  };

  // Expiry helpers
  const daysUntil = (d: string) => {
    if (!d) return 999;
    return Math.ceil((new Date(d).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  };

  const expiryBadge = (d: string) => {
    const days = daysUntil(d);
    if (days < 0) return <Badge className="bg-destructive/10 text-destructive text-[10px]">منتهية</Badge>;
    if (days <= 30) return <Badge className="bg-destructive/10 text-destructive text-[10px]">{days} يوم</Badge>;
    if (days <= 90) return <Badge className="bg-secondary/10 text-secondary-dark text-[10px]">{days} يوم</Badge>;
    return <Badge className="bg-primary/10 text-primary text-[10px]">{days} يوم</Badge>;
  };

  const aiContext = `إجمالي المركبات: ${totalVehicles} | جاهزة: ${readyCount} | في الصيانة: ${maintenanceCount} | معطّلة: ${disabledCount} | إجمالي المسافة: ${totalMileage.toLocaleString()} كم | القيمة الإجمالية: ${totalValue.toLocaleString()} ر.س | المركبات: ${vehicles.map(v => `${v.brand} ${v.model} (${v.plate_number}) - ${v.status}`).join(", ")}`;

  return (
    <Layout title="بيانات السيارات" subtitle="سجل شامل لجميع مركبات المنشأة">
      <div className="space-y-5" dir="rtl">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard title="إجمالي المركبات" value={totalVehicles} icon={Car} variant="violet" unit="مركبة" />
          <StatCard title="جاهزة للتشغيل" value={readyCount} icon={CheckCircle2} variant="green" unit="مركبة" />
          <StatCard title="في الصيانة" value={maintenanceCount} icon={Wrench} variant="amber" unit="مركبة" />
          <StatCard title="معطّلة" value={disabledCount} icon={XCircle} variant="rose" unit="مركبة" />
          <StatCard title="إجمالي المسافات" value={Math.round(totalMileage / 1000)} icon={Gauge} variant="sky" unit="ألف كم" />
          <StatCard title="القيمة الإجمالية" value={Math.round(totalValue / 1000)} icon={BarChart3} variant="teal" unit="ألف ر.س" />
        </div>

        {/* Toolbar */}
        <Card className="shadow-card">
          <CardContent className="p-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث بالرقم، الماركة، الموديل، السائق، VIN..." value={search} onChange={e => setSearch(e.target.value)} className="ps-9" />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[130px] h-9"><SelectValue placeholder="الحالة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الحالات</SelectItem>
                  <SelectItem value="جاهزة">جاهزة</SelectItem>
                  <SelectItem value="في الصيانة">في الصيانة</SelectItem>
                  <SelectItem value="معطّلة">معطّلة</SelectItem>
                </SelectContent>
              </Select>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-[140px] h-9"><SelectValue placeholder="النوع" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الأنواع</SelectItem>
                  <SelectItem value="سيدان">سيدان</SelectItem>
                  <SelectItem value="دفع رباعي">دفع رباعي</SelectItem>
                  <SelectItem value="بيك أب">بيك أب</SelectItem>
                  <SelectItem value="حافلة صغيرة">حافلة صغيرة</SelectItem>
                  <SelectItem value="حافلة كبيرة">حافلة كبيرة</SelectItem>
                </SelectContent>
              </Select>
              <Badge variant="outline" className="text-xs h-9 px-3 flex items-center">{filtered.length} مركبة</Badge>
              <div className="flex items-center gap-2 ms-auto">
                <Button variant="outline" size="sm" className="h-9 gap-1" onClick={printTable}>
                  <Printer className="h-4 w-4" /> طباعة
                </Button>
                <Button variant="outline" size="sm" className="h-9 gap-1" onClick={exportCSV}>
                  <FileDown className="h-4 w-4" /> تصدير
                </Button>
                <Button size="sm" className="h-9 gap-1" onClick={openAdd}>
                  <Plus className="h-4 w-4" /> إضافة مركبة
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Table */}
        <Card className="shadow-elegant">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="text-right w-12">#</TableHead>
                  <TableHead className="text-right">رقم اللوحة</TableHead>
                  <TableHead className="text-right">الماركة / الموديل</TableHead>
                  <TableHead className="text-right">النوع</TableHead>
                  <TableHead className="text-right">السائق</TableHead>
                  <TableHead className="text-right">العداد</TableHead>
                  <TableHead className="text-right">الموقع</TableHead>
                  <TableHead className="text-right">الرخصة</TableHead>
                  <TableHead className="text-right">التأمين</TableHead>
                  <TableHead className="text-right">الحالة</TableHead>
                  <TableHead className="text-right w-[100px]">إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={11} className="text-center py-16">
                      <div className="table-empty-state">
                        <Car />
                        <p>لا توجد مركبات مطابقة</p>
                        <Button variant="outline" size="sm" className="mt-3 gap-1" onClick={openAdd}>
                          <Plus className="h-3.5 w-3.5" /> إضافة مركبة جديدة
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : filtered.map((v, idx) => {
                  const sc = statusConfig[v.status] || { variant: "outline" as const, icon: Car, color: "text-muted-foreground" };
                  const StatusIcon = sc.icon;
                  const TypeIcon = typeIcons[v.type] || Car;
                  return (
                    <TableRow key={v.id} className={`table-row-enhanced ${!v.is_active ? "opacity-50" : ""}`}>
                      <TableCell className="text-muted-foreground text-xs font-mono">{idx + 1}</TableCell>
                      <TableCell>
                        <span className="font-mono font-bold text-sm bg-primary/5 text-primary px-2 py-0.5 rounded">{v.plate_number}</span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div>
                            <div className="font-medium text-sm">{v.brand} {v.model}</div>
                            <div className="text-[11px] text-muted-foreground">{v.year} • {v.color}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5 text-sm">
                          <TypeIcon className="h-3.5 w-3.5 text-muted-foreground" />
                          {v.type}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">{v.assigned_driver}</div>
                        {v.driver_phone && <div className="text-[10px] text-muted-foreground font-mono">{v.driver_phone}</div>}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm font-medium">{v.mileage.toLocaleString()}</div>
                        <div className="text-[10px] text-muted-foreground">كم</div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{v.location}</TableCell>
                      <TableCell>{expiryBadge(v.registration_expiry)}</TableCell>
                      <TableCell>{expiryBadge(v.insurance_expiry)}</TableCell>
                      <TableCell>
                        <Badge variant={sc.variant} className="gap-1 text-[10px]">
                          <StatusIcon className="h-3 w-3" />{v.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <RowActionsMenu
                          onView={() => setDetailItem(v)}
                          onEdit={() => openEdit(v)}
                          onDelete={() => { setDeletingItem(v); setDeleteOpen(true); }}
                          onPrint={() => printVehicleCard(v)}
                          extraActions={[
                            { label: "نسخ المركبة", icon: <Copy className="h-4 w-4" />, onClick: () => duplicateVehicle(v) },
                            ...(v.status !== "جاهزة" ? [{ label: "تعيين كجاهزة", icon: <CheckCircle2 className="h-4 w-4" />, onClick: () => changeStatus(v.id, "جاهزة") }] : []),
                            ...(v.status !== "في الصيانة" ? [{ label: "إرسال للصيانة", icon: <Wrench className="h-4 w-4" />, onClick: () => changeStatus(v.id, "في الصيانة") }] : []),
                            ...(v.status !== "معطّلة" ? [{ label: "تعطيل المركبة", icon: <XCircle className="h-4 w-4" />, onClick: () => changeStatus(v.id, "معطّلة"), destructive: true }] : []),
                          ]}
                          hide={["attachments"]}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            <div className="pagination-footer">
              <span className="page-info">عرض {filtered.length} من {vehicles.length} مركبة</span>
              <span className="text-xs text-muted-foreground">
                جاهزة: <strong className="text-primary">{readyCount}</strong> | صيانة: <strong className="text-secondary-dark">{maintenanceCount}</strong> | معطّلة: <strong className="text-destructive">{disabledCount}</strong>
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ===== Add/Edit Dialog with Tabs ===== */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col" dir="rtl">
          <DialogHeader>
            <DialogTitle className="dialog-header-brand">
              <div className="section-number">{editItem ? <Pencil className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}</div>
              {editItem ? `تعديل مركبة: ${editItem.plate_number}` : "إضافة مركبة جديدة"}
            </DialogTitle>
          </DialogHeader>

          <Tabs value={formTab} onValueChange={setFormTab} className="flex-1 min-h-0 flex flex-col" dir="rtl">
            <FormTabs
              tabs={[
                { id: "basic", label: "بيانات المركبة", icon: Car },
                { id: "driver", label: "السائق والتشغيل", icon: User },
                { id: "insurance", label: "التراخيص والتأمين", icon: Shield },
                { id: "attachments", label: "المستندات والوثائق", icon: Paperclip, badge: formAttachments.length || undefined },
              ] as FormTabItem[]}
              activeTab={formTab}
              onTabChange={setFormTab}
              className="mb-3"
            />

            <div className="flex-1 min-h-0 overflow-y-auto max-h-[calc(90vh-220px)]" dir="ltr">
              <div className="p-1" dir="rtl">
                {/* === Tab 1: بيانات المركبة === */}
                <TabsContent value="basic" className="mt-0 space-y-4">
                  <div className="form-container">
                    <div className="section-title">
                      <span className="section-number">1</span>
                      البيانات الأساسية
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">كود السيارة</Label>
                        <Input value={editItem?.id?.slice(0, 8) || "تلقائي"} disabled className="font-mono bg-muted/30" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">ماركة السيارة *</Label>
                        <Select value={form.brand} onValueChange={v => setForm(p => ({ ...p, brand: v }))}>
                          <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                          <SelectContent>
                            {["تويوتا", "هيونداي", "نيسان", "كيا", "ميتسوبيشي", "فورد", "شيفروليه", "مرسيدس", "بي إم دبليو", "لكزس"].map(b =>
                              <SelectItem key={b} value={b}>{b}</SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">طراز السيارة *</Label>
                        <Select value={form.model} onValueChange={v => setForm(p => ({ ...p, model: v }))}>
                          <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                          <SelectContent>
                            {["هايلكس", "كامري", "لاندكروزر", "باترول", "H350", "روزا", "سبورتاج", "سوناتا", "اكسنت", "باجيرو"].map(m =>
                              <SelectItem key={m} value={m}>{m}</SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">رقم اللوحة *</Label>
                        <Input value={form.plate_number} onChange={e => setForm(p => ({ ...p, plate_number: e.target.value }))} placeholder="أ ب ج 1234" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">سنة الموديل</Label>
                        <Select value={String(form.year)} onValueChange={v => setForm(p => ({ ...p, year: +v }))}>
                          <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                          <SelectContent>
                            {Array.from({ length: 15 }, (_, i) => new Date().getFullYear() - i).map(y =>
                              <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">اللون</Label>
                        <Select value={form.color} onValueChange={v => setForm(p => ({ ...p, color: v }))}>
                          <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                          <SelectContent>
                            {["أبيض", "أسود", "فضي", "رمادي", "أحمر", "أزرق", "أخضر", "بني", "ذهبي", "بيج"].map(c =>
                              <SelectItem key={c} value={c}>{c}</SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>

                  <div className="form-container gold">
                    <div className="section-title gold">
                      <span className="section-number gold">2</span>
                      التفاصيل الفنية
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">النوع</Label>
                        <Select value={form.type} onValueChange={v => setForm(p => ({ ...p, type: v }))}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {["سيدان", "دفع رباعي", "بيك أب", "حافلة صغيرة", "حافلة كبيرة", "شاحنة", "فان"].map(t =>
                              <SelectItem key={t} value={t}>{t}</SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">نوع التسجيل</Label>
                        <Select value={form.classification} onValueChange={v => setForm(p => ({ ...p, classification: v }))}>
                          <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                          <SelectContent>
                            {["خاص", "نقل عام", "تجاري", "حكومي", "دبلوماسي"].map(c =>
                              <SelectItem key={c} value={c}>{c}</SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">نوع الوقود</Label>
                        <Select value={form.fuel_type} onValueChange={v => setForm(p => ({ ...p, fuel_type: v }))}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {["بنزين 91", "بنزين 95", "ديزل", "هجين", "كهربائي"].map(f =>
                              <SelectItem key={f} value={f}>{f}</SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">رقم الهيكل (VIN)</Label>
                        <Input value={form.vin} onChange={e => setForm(p => ({ ...p, vin: e.target.value }))} dir="ltr" className="font-mono" placeholder="JTFHX02P500123456" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">الرقم التسلسلي</Label>
                        <Input value="" onChange={() => {}} placeholder="رقم تسلسلي اختياري" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">عداد المسافة (كم)</Label>
                        <Input type="number" value={form.mileage} onChange={e => setForm(p => ({ ...p, mileage: +e.target.value }))} />
                      </div>
                    </div>
                  </div>

                  <div className="form-container">
                    <div className="section-title">
                      <span className="section-number">3</span>
                      بيانات الشراء والملاحظات
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">تاريخ الشراء</Label>
                        <Input type="date" value={form.purchase_date} onChange={e => setForm(p => ({ ...p, purchase_date: e.target.value }))} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">تكلفة الشراء (ر.س)</Label>
                        <Input type="number" value={form.purchase_cost} onChange={e => setForm(p => ({ ...p, purchase_cost: +e.target.value }))} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">مكان التواجد</Label>
                        <Select value={form.location} onValueChange={v => setForm(p => ({ ...p, location: v }))}>
                          <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                          <SelectContent>
                            {["المقر الرئيسي", "فرع الرياض", "فرع جدة", "فرع الدمام", "فرع المدينة"].map(l =>
                              <SelectItem key={l} value={l}>{l}</SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-1.5 mt-3">
                      <Label className="text-xs font-bold">ملاحظات</Label>
                      <Textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} rows={2} placeholder="أضف ملاحظات اختيارية..." />
                    </div>
                  </div>
                </TabsContent>

                {/* === Tab 2: السائق والتشغيل === */}
                <TabsContent value="driver" className="mt-0 space-y-4">
                  <div className="form-container">
                    <div className="section-title">
                      <span className="section-number">1</span>
                      إسم المالك وبياناته
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">إسم المالك</Label>
                        <Input value="" onChange={() => {}} placeholder="اسم مالك المركبة" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">هويته</Label>
                        <Input value="" onChange={() => {}} placeholder="رقم الهوية" dir="ltr" className="font-mono" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">القسم</Label>
                        <Input value={form.department} onChange={e => setForm(p => ({ ...p, department: e.target.value }))} placeholder="الإدارة العامة" />
                      </div>
                    </div>
                  </div>

                  <div className="form-container gold">
                    <div className="section-title gold">
                      <span className="section-number gold">2</span>
                      المستخدم الفعلي (السائق)
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">اسم المستخدم الفعلي</Label>
                        <Input value={form.assigned_driver} onChange={e => setForm(p => ({ ...p, assigned_driver: e.target.value }))} placeholder="اسم السائق" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">هويته</Label>
                        <Input value="" onChange={() => {}} placeholder="رقم هوية السائق" dir="ltr" className="font-mono" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">هاتف السائق</Label>
                        <Input value={form.driver_phone} onChange={e => setForm(p => ({ ...p, driver_phone: e.target.value }))} placeholder="05XXXXXXXX" dir="ltr" className="font-mono" />
                      </div>
                    </div>
                  </div>
                </TabsContent>

                {/* === Tab 3: التراخيص والتأمين === */}
                <TabsContent value="insurance" className="mt-0 space-y-4">
                  <div className="form-container">
                    <div className="section-title">
                      <span className="section-number">1</span>
                      بيانات الرخصة
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">تاريخ انتهاء الرخصة</Label>
                        <Input type="date" value={form.registration_expiry} onChange={e => setForm(p => ({ ...p, registration_expiry: e.target.value }))} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">رقم الرخصة</Label>
                        <Input value="" onChange={() => {}} placeholder="رقم رخصة السير" dir="ltr" className="font-mono" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">جهة الإصدار</Label>
                        <Input value="" onChange={() => {}} placeholder="المرور" />
                      </div>
                    </div>
                  </div>

                  <div className="form-container gold">
                    <div className="section-title gold">
                      <span className="section-number gold">2</span>
                      بيانات التأمين
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">شركة التأمين</Label>
                        <Input value={form.insurance_company} onChange={e => setForm(p => ({ ...p, insurance_company: e.target.value }))} placeholder="التعاونية للتأمين" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">نوع التأمين</Label>
                        <Select value={form.insurance_type} onValueChange={v => setForm(p => ({ ...p, insurance_type: v }))}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="شامل">تأمين شامل</SelectItem>
                            <SelectItem value="ضد الغير">تأمين ضد الغير</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">تاريخ انتهاء التأمين</Label>
                        <Input type="date" value={form.insurance_expiry} onChange={e => setForm(p => ({ ...p, insurance_expiry: e.target.value }))} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">رقم وثيقة التأمين</Label>
                        <Input value="" onChange={() => {}} placeholder="رقم الوثيقة" dir="ltr" className="font-mono" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">مبلغ التأمين (ر.س)</Label>
                        <Input type="number" value="" onChange={() => {}} placeholder="0" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">تاريخ بداية التأمين</Label>
                        <Input type="date" value="" onChange={() => {}} />
                      </div>
                    </div>
                  </div>

                  <div className="form-container">
                    <div className="section-title">
                      <span className="section-number">3</span>
                      الفحص الدوري
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">تاريخ آخر فحص</Label>
                        <Input type="date" value="" onChange={() => {}} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">تاريخ الفحص القادم</Label>
                        <Input type="date" value="" onChange={() => {}} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">نتيجة الفحص</Label>
                        <Select value="" onValueChange={() => {}}>
                          <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="ناجح">ناجح</SelectItem>
                            <SelectItem value="يحتاج إصلاح">يحتاج إصلاح</SelectItem>
                            <SelectItem value="راسب">راسب</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                </TabsContent>

                {/* === Tab 4: المستندات والوثائق === */}
                <TabsContent value="attachments" className="mt-0 space-y-4">
                  <div className="form-container">
                    <div className="section-title">
                      <span className="section-number">
                        <Paperclip className="h-3.5 w-3.5" />
                      </span>
                      المستندات والوثائق المرفقة
                    </div>
                    <p className="text-xs text-muted-foreground mb-3">
                      أرفق جميع الوثائق المتعلقة بالمركبة: رخصة السير، وثيقة التأمين، عقد الشراء، تقارير الفحص، صور المركبة، وأي مستندات أخرى.
                    </p>
                    <AttachmentManager
                      recordId={editItem?.id || `new-vehicle-${Date.now()}`}
                      attachments={formAttachments}
                      onAttachmentsChange={setFormAttachments}
                    />
                  </div>

                  <div className="form-container gold">
                    <div className="section-title gold">
                      <span className="section-number gold">
                        <FileText className="h-3.5 w-3.5" />
                      </span>
                      صورة المركبة
                    </div>
                    <p className="text-xs text-muted-foreground mb-3">
                      أرفق صورة واضحة للمركبة من الأمام والجانب لتوثيق حالتها.
                    </p>
                    <label className="grid place-items-center border-2 border-dashed border-muted-foreground/30 rounded-lg p-6 cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-colors">
                      <input type="file" accept="image/*" className="hidden" onChange={() => toast.info("يتم رفع الصورة عبر قسم المرفقات أعلاه")} />
                      <Car className="h-8 w-8 text-muted-foreground/50 mb-2" />
                      <span className="text-xs text-muted-foreground">انقر لاختيار صورة المركبة</span>
                    </label>
                  </div>
                </TabsContent>
              </div>
            </div>
          </Tabs>

          <DialogFooter className="gap-2 border-t pt-3 mt-auto">
            <Button variant="outline" onClick={() => setFormOpen(false)}>إلغاء</Button>
            <Button onClick={handleSave} disabled={!form.plate_number || !form.brand} className="gap-1">
              <CheckCircle2 className="h-4 w-4" />
              {editItem ? "حفظ التعديلات" : "إضافة المركبة"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===== Detail Dialog ===== */}
      <Dialog open={!!detailItem} onOpenChange={() => setDetailItem(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh]" dir="rtl">
          <DialogHeader>
            <DialogTitle className="dialog-header-brand">
              <div className="section-number"><Eye className="h-3.5 w-3.5" /></div>
              تفاصيل المركبة — {detailItem?.plate_number}
            </DialogTitle>
          </DialogHeader>
          {detailItem && (
            <div className="overflow-y-auto max-h-[calc(90vh-200px)]">
              <div className="space-y-4 p-1">
                {/* Section 1 */}
                <div className="form-container">
                  <div className="section-title">
                    <span className="section-number">1</span>
                    البيانات الأساسية
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">رقم اللوحة</p>
                      <p className="font-mono font-bold text-primary bg-primary/5 inline-block px-2 py-0.5 rounded">{detailItem.plate_number}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">الماركة / الموديل</p>
                      <p className="text-sm font-bold">{detailItem.brand} {detailItem.model} ({detailItem.year})</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">الحالة</p>
                      <Badge variant={statusConfig[detailItem.status]?.variant || "outline"} className="gap-1">
                        {(() => { const SI = statusConfig[detailItem.status]?.icon || Car; return <SI className="h-3 w-3" />; })()}
                        {detailItem.status}
                      </Badge>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">اللون</p>
                      <p className="text-sm">{detailItem.color}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">النوع / التصنيف</p>
                      <p className="text-sm">{detailItem.type} — {detailItem.classification}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">رقم الهيكل (VIN)</p>
                      <p className="font-mono text-xs bg-muted/50 inline-block px-2 py-0.5 rounded">{detailItem.vin}</p>
                    </div>
                  </div>
                </div>

                {/* Section 2 */}
                <div className="form-container gold">
                  <div className="section-title gold">
                    <span className="section-number gold">2</span>
                    التشغيل والسائق
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">السائق المعيّن</p>
                      <p className="text-sm font-bold">{detailItem.assigned_driver}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">هاتف السائق</p>
                      <p className="text-sm font-mono">{detailItem.driver_phone || "—"}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">نوع الوقود</p>
                      <p className="text-sm">{detailItem.fuel_type}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">عداد المسافة</p>
                      <p className="text-sm font-bold text-primary">{detailItem.mileage.toLocaleString()} كم</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">الموقع</p>
                      <p className="text-sm">{detailItem.location}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">القسم</p>
                      <p className="text-sm">{detailItem.department}</p>
                    </div>
                  </div>
                </div>

                {/* Section 3 */}
                <div className="form-container">
                  <div className="section-title">
                    <span className="section-number">3</span>
                    التراخيص والتأمين
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">انتهاء الرخصة</p>
                      <div className="flex items-center gap-2">
                        <p className="text-sm">{detailItem.registration_expiry}</p>
                        {expiryBadge(detailItem.registration_expiry)}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">انتهاء التأمين</p>
                      <div className="flex items-center gap-2">
                        <p className="text-sm">{detailItem.insurance_expiry}</p>
                        {expiryBadge(detailItem.insurance_expiry)}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">شركة التأمين</p>
                      <p className="text-sm">{detailItem.insurance_company}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">نوع التأمين</p>
                      <p className="text-sm">{detailItem.insurance_type}</p>
                    </div>
                  </div>
                </div>

                {/* Section 4 */}
                <div className="form-container gold">
                  <div className="section-title gold">
                    <span className="section-number gold">4</span>
                    بيانات الشراء
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">تاريخ الشراء</p>
                      <p className="text-sm">{detailItem.purchase_date || "—"}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">تكلفة الشراء</p>
                      <p className="text-sm font-bold text-primary">{detailItem.purchase_cost.toLocaleString()} ر.س</p>
                    </div>
                  </div>
                  {detailItem.notes && (
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">ملاحظات</p>
                      <p className="text-sm text-muted-foreground bg-muted/30 p-2 rounded-lg">{detailItem.notes}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setDetailItem(null)}>إغلاق</Button>
            {detailItem && (
              <>
                <Button variant="outline" className="gap-1" onClick={() => { printVehicleCard(detailItem); }}>
                  <Printer className="h-3.5 w-3.5" /> طباعة بطاقة
                </Button>
                <Button variant="outline" className="gap-1" onClick={() => { setDetailItem(null); openEdit(detailItem); }}>
                  <Pencil className="h-3.5 w-3.5" /> تعديل
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onConfirm={handleDelete}
        title="حذف المركبة"
        description={`هل أنت متأكد من حذف المركبة "${deletingItem?.plate_number} — ${deletingItem?.brand} ${deletingItem?.model}"؟ لا يمكن التراجع عن هذا الإجراء.`}
        confirmText="حذف"
        cancelText="إلغاء"
        variant="danger"
      />

      {/* AI Panel */}
      <FleetAIPanel context={aiContext} activeTab="definitions" />
    </Layout>
  );
}
