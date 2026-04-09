import { useState, useMemo } from "react";
import { Layout } from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { FormTabs, type FormTabItem } from "@/components/ui/form-tabs";
import { toast } from "@/components/ui/sonner";
import { StatCard } from "@/components/StatCard";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { RowActionsMenu } from "@/components/RowActionsMenu";
import { FleetAIPanel } from "@/components/fleet/FleetAIPanel";
import AttachmentManager, { type AttachmentInfo } from "@/components/facilities/AttachmentManager";
import { useDriversData, type Driver } from "@/hooks/useDriversData";
import {
  Users, Plus, Search, CheckCircle2, AlertTriangle, XCircle, Eye, Pencil,
  FileDown, Printer, Wrench, Car, Shield, Calendar, Phone, IdCard,
  MapPin, Fuel, BarChart3, Copy, Trash2, Paperclip, FileText,
  UserCheck, UserX, Clock, Droplets, Building2, Briefcase, Hash
} from "lucide-react";

const statusConfig: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; icon: any }> = {
  "نشط": { variant: "default", icon: CheckCircle2 },
  "إجازة": { variant: "secondary", icon: Clock },
  "منتهي الرخصة": { variant: "destructive", icon: AlertTriangle },
  "موقوف": { variant: "destructive", icon: XCircle },
};

const emptyForm = {
  name: "", id_number: "", phone: "", department: "", job_title: "",
  employee_number: "", nationality: "سعودي", blood_type: "",
  license_number: "", license_type: "خصوصي", license_issue_date: "",
  license_expiry: "", assigned_vehicle: "", join_date: "", notes: "",
};

export default function DriverData() {
  const { drivers, isLoading, addDriver, updateDriver, deleteDriver } = useDriversData();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editItem, setEditItem] = useState<Driver | null>(null);
  const [detailItem, setDetailItem] = useState<Driver | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingItem, setDeletingItem] = useState<Driver | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [formTab, setFormTab] = useState("personal");
  const [formAttachments, setFormAttachments] = useState<AttachmentInfo[]>([]);

  // Filter
  const filtered = useMemo(() => drivers.filter(d => {
    if (search && !d.name.includes(search) && !d.id_number.includes(search) && !d.phone.includes(search) && !d.employee_number.toLowerCase().includes(search.toLowerCase())) return false;
    if (statusFilter !== "all" && d.status !== statusFilter) return false;
    return true;
  }), [drivers, search, statusFilter]);

  // Stats
  const totalDrivers = drivers.length;
  const activeCount = drivers.filter(d => d.status === "نشط").length;
  const leaveCount = drivers.filter(d => d.status === "إجازة").length;
  const expiredCount = drivers.filter(d => d.status === "منتهي الرخصة").length;
  const suspendedCount = drivers.filter(d => d.status === "موقوف").length;
  const expiringCount = drivers.filter(d => {
    const days = Math.ceil((new Date(d.license_expiry).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    return days > 0 && days <= 90;
  }).length;

  // CRUD
  const openAdd = () => {
    setEditItem(null);
    setForm(emptyForm);
    setFormAttachments([]);
    setFormTab("personal");
    setFormOpen(true);
  };

  const openEdit = (d: Driver) => {
    setEditItem(d);
    setForm({
      name: d.name, id_number: d.id_number, phone: d.phone, department: d.department,
      job_title: d.job_title, employee_number: d.employee_number, nationality: d.nationality,
      blood_type: d.blood_type, license_number: d.license_number, license_type: d.license_type,
      license_issue_date: d.license_issue_date, license_expiry: d.license_expiry,
      assigned_vehicle: d.assigned_vehicle, join_date: d.join_date, notes: d.notes,
    });
    setFormAttachments([]);
    setFormTab("personal");
    setFormOpen(true);
  };

  const handleSave = () => {
    if (!form.name.trim() || !form.id_number.trim()) {
      toast.error("يرجى إدخال الاسم ورقم الهوية");
      return;
    }
    if (editItem) {
      updateDriver.mutate({ id: editItem.id, ...form });
    } else {
      addDriver.mutate({ ...form, status: "نشط", is_active: true });
    }
    setFormOpen(false);
  };

  const handleDelete = () => {
    if (!deletingItem) return;
    deleteDriver.mutate(deletingItem.id);
    setDeleteOpen(false);
    setDeletingItem(null);
  };

  const changeStatus = (id: string, status: string) => {
    updateDriver.mutate({ id, status, is_active: status === "نشط" });
  };

  const duplicateDriver = (d: Driver) => {
    const { id, ...rest } = d;
    addDriver.mutate({ ...rest, name: `${d.name} (نسخة)`, notes: `نسخة من ${d.name}` });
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

  // Export
  const exportCSV = () => {
    const headers = ["#", "الاسم", "رقم الهوية", "الجوال", "الإدارة", "المسمى", "الجنسية", "نوع الرخصة", "رقم الرخصة", "انتهاء الرخصة", "السيارة", "الحالة"];
    const rows = filtered.map((d, i) => [i + 1, d.name, d.id_number, d.phone, d.department, d.job_title, d.nationality, d.license_type, d.license_number, d.license_expiry, d.assigned_vehicle, d.status]);
    const csv = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `drivers_${new Date().toISOString().split("T")[0]}.csv`; a.click();
    URL.revokeObjectURL(url);
    toast.success("تم تصدير البيانات");
  };

  // Print
  const printTable = () => {
    const html = `<html dir="rtl"><head><title>سجل السائقين</title>
    <style>body{font-family:Tajawal,sans-serif;padding:20px}table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #ddd;padding:6px;text-align:right}th{background:#96BE3C;color:white}h1{color:#333;font-size:18px}.badge{padding:2px 8px;border-radius:4px;font-size:11px}.active{background:#e8f5e9;color:#2e7d32}.leave{background:#fff3e0;color:#e65100}.expired{background:#fce4ec;color:#c62828}@media print{body{padding:0}}</style>
    </head><body>
    <h1>👤 سجل السائقين — إدارة النقل</h1>
    <p>تاريخ الطباعة: ${new Date().toLocaleDateString("ar-SA")} | إجمالي: ${filtered.length} سائق</p>
    <table><thead><tr><th>#</th><th>الاسم</th><th>الهوية</th><th>الجوال</th><th>الإدارة</th><th>نوع الرخصة</th><th>انتهاء الرخصة</th><th>السيارة</th><th>الحالة</th></tr></thead>
    <tbody>${filtered.map((d, i) => `<tr><td>${i + 1}</td><td><strong>${d.name}</strong></td><td>${d.id_number}</td><td>${d.phone}</td><td>${d.department}</td><td>${d.license_type}</td><td>${d.license_expiry}</td><td>${d.assigned_vehicle}</td><td><span class="badge ${d.status === "نشط" ? "active" : d.status === "إجازة" ? "leave" : "expired"}">${d.status}</span></td></tr>`).join("")}</tbody></table>
    </body></html>`;
    const win = window.open("", "_blank");
    if (win) { win.document.write(html); win.document.close(); win.print(); }
  };

  const printDriverCard = (d: Driver) => {
    const html = `<html dir="rtl"><head><title>بطاقة سائق - ${d.name}</title>
    <style>body{font-family:Tajawal,sans-serif;padding:30px;max-width:700px;margin:auto}.header{background:linear-gradient(135deg,#96BE3C,#7aa530);color:white;padding:20px;border-radius:12px;margin-bottom:20px}.grid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px}.item{padding:10px;border:1px solid #e0e0e0;border-radius:8px}.item label{font-size:11px;color:#888;display:block;margin-bottom:2px}.item strong{font-size:14px}@media print{body{padding:10px}}</style>
    </head><body>
    <div class="header"><h2 style="margin:0">👤 بطاقة السائق</h2><p style="margin:4px 0 0;opacity:0.9">${d.name} — ${d.employee_number}</p></div>
    <div class="grid">
    <div class="item"><label>الاسم</label><strong>${d.name}</strong></div>
    <div class="item"><label>رقم الهوية</label><strong>${d.id_number}</strong></div>
    <div class="item"><label>الجوال</label><strong>${d.phone}</strong></div>
    <div class="item"><label>الإدارة</label><strong>${d.department}</strong></div>
    <div class="item"><label>المسمى الوظيفي</label><strong>${d.job_title}</strong></div>
    <div class="item"><label>الجنسية</label><strong>${d.nationality}</strong></div>
    <div class="item"><label>فصيلة الدم</label><strong>${d.blood_type || "—"}</strong></div>
    <div class="item"><label>نوع الرخصة</label><strong>${d.license_type}</strong></div>
    <div class="item"><label>رقم الرخصة</label><strong>${d.license_number}</strong></div>
    <div class="item"><label>إصدار الرخصة</label><strong>${d.license_issue_date}</strong></div>
    <div class="item"><label>انتهاء الرخصة</label><strong>${d.license_expiry}</strong></div>
    <div class="item"><label>السيارة المعيّنة</label><strong>${d.assigned_vehicle}</strong></div>
    <div class="item"><label>الحالة</label><strong>${d.status}</strong></div>
    <div class="item"><label>تاريخ الالتحاق</label><strong>${d.join_date}</strong></div>
    </div>
    ${d.notes ? `<div style="margin-top:16px;padding:12px;border:1px solid #e0e0e0;border-radius:8px;background:#f9f9f9"><label style="font-size:11px;color:#888">ملاحظات</label><p style="margin:4px 0 0">${d.notes}</p></div>` : ""}
    <p style="margin-top:20px;font-size:10px;color:#aaa;text-align:center">تم الطباعة: ${new Date().toLocaleDateString("ar-SA")} — نظام إدارة النقل</p>
    </body></html>`;
    const win = window.open("", "_blank");
    if (win) { win.document.write(html); win.document.close(); win.print(); }
  };

  const aiContext = `إجمالي السائقين: ${totalDrivers} | نشط: ${activeCount} | إجازة: ${leaveCount} | منتهي الرخصة: ${expiredCount} | موقوف: ${suspendedCount} | رخص تنتهي خلال 90 يوم: ${expiringCount} | السائقون: ${drivers.map(d => `${d.name} (${d.license_type}) - ${d.status}`).join(", ")}`;

  return (
    <Layout title="بيانات السائقين" subtitle="سجل شامل لبيانات السائقين ورخص القيادة">
      <div className="space-y-5" dir="rtl">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard title="إجمالي السائقين" value={totalDrivers} icon={Users} variant="violet" unit="سائق" />
          <StatCard title="نشط" value={activeCount} icon={UserCheck} variant="green" unit="سائق" />
          <StatCard title="في إجازة" value={leaveCount} icon={Clock} variant="amber" unit="سائق" />
          <StatCard title="منتهي الرخصة" value={expiredCount} icon={AlertTriangle} variant="rose" unit="سائق" />
          <StatCard title="موقوف" value={suspendedCount} icon={XCircle} variant="rose" unit="سائق" />
          <StatCard title="رخص تنتهي قريباً" value={expiringCount} icon={Shield} variant="sky" unit="رخصة" />
        </div>

        {/* Toolbar */}
        <Card className="shadow-card">
          <CardContent className="p-3">
            <div className="grid grid-cols-[1fr_auto_auto_auto] gap-3 items-center">
              <div className="relative">
                <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث بالاسم، رقم الهوية، الجوال، الرقم الوظيفي..." value={search} onChange={e => setSearch(e.target.value)} className="ps-9" />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[140px] h-9"><SelectValue placeholder="الحالة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الحالات</SelectItem>
                  <SelectItem value="نشط">نشط</SelectItem>
                  <SelectItem value="إجازة">إجازة</SelectItem>
                  <SelectItem value="منتهي الرخصة">منتهي الرخصة</SelectItem>
                  <SelectItem value="موقوف">موقوف</SelectItem>
                </SelectContent>
              </Select>
              <Badge variant="outline" className="text-xs h-9 px-3 grid place-items-center">{filtered.length} سائق</Badge>
              <div className="grid grid-cols-3 gap-2">
                <Button variant="outline" size="sm" className="h-9 gap-1" onClick={printTable}>
                  <Printer className="h-4 w-4" /> طباعة
                </Button>
                <Button variant="outline" size="sm" className="h-9 gap-1" onClick={exportCSV}>
                  <FileDown className="h-4 w-4" /> تصدير
                </Button>
                <Button size="sm" className="h-9 gap-1" onClick={openAdd}>
                  <Plus className="h-4 w-4" /> إضافة سائق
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
                  <TableHead className="text-right">الاسم</TableHead>
                  <TableHead className="text-right">رقم الهوية</TableHead>
                  <TableHead className="text-right">الجوال</TableHead>
                  <TableHead className="text-right">الإدارة</TableHead>
                  <TableHead className="text-right">نوع الرخصة</TableHead>
                  <TableHead className="text-right">انتهاء الرخصة</TableHead>
                  <TableHead className="text-right">السيارة المعيّنة</TableHead>
                  <TableHead className="text-right">الحالة</TableHead>
                  <TableHead className="text-right w-[100px]">إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center py-16">
                      <div className="table-empty-state">
                        <Users />
                        <p>لا يوجد سائقون مطابقون</p>
                        <Button variant="outline" size="sm" className="mt-3 gap-1" onClick={openAdd}>
                          <Plus className="h-3.5 w-3.5" /> إضافة سائق جديد
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : filtered.map((d, idx) => {
                  const sc = statusConfig[d.status] || { variant: "outline" as const, icon: Users };
                  const StatusIcon = sc.icon;
                  return (
                    <TableRow key={d.id} className={`table-row-enhanced ${!d.is_active ? "opacity-50" : ""}`}>
                      <TableCell className="text-muted-foreground text-xs font-mono">{idx + 1}</TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium text-sm">{d.name}</div>
                          <div className="text-[11px] text-muted-foreground">{d.employee_number} • {d.job_title}</div>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs">{d.id_number}</TableCell>
                      <TableCell className="font-mono text-xs" dir="ltr">{d.phone}</TableCell>
                      <TableCell className="text-sm">{d.department}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[10px]">{d.license_type}</Badge>
                      </TableCell>
                      <TableCell>{expiryBadge(d.license_expiry)}</TableCell>
                      <TableCell>
                        <span className="font-mono text-xs bg-primary/5 text-primary px-2 py-0.5 rounded">{d.assigned_vehicle}</span>
                      </TableCell>
                      <TableCell>
                        <Badge variant={sc.variant} className="gap-1 text-[10px]">
                          <StatusIcon className="h-3 w-3" />{d.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <RowActionsMenu
                          onView={() => setDetailItem(d)}
                          onEdit={() => openEdit(d)}
                          onDelete={() => { setDeletingItem(d); setDeleteOpen(true); }}
                          onPrint={() => printDriverCard(d)}
                          extraActions={[
                            { label: "نسخ البيانات", icon: <Copy className="h-4 w-4" />, onClick: () => duplicateDriver(d) },
                            ...(d.status !== "نشط" ? [{ label: "تعيين كنشط", icon: <UserCheck className="h-4 w-4" />, onClick: () => changeStatus(d.id, "نشط") }] : []),
                            ...(d.status !== "إجازة" ? [{ label: "تعيين كإجازة", icon: <Clock className="h-4 w-4" />, onClick: () => changeStatus(d.id, "إجازة") }] : []),
                            ...(d.status !== "موقوف" ? [{ label: "إيقاف السائق", icon: <XCircle className="h-4 w-4" />, onClick: () => changeStatus(d.id, "موقوف"), destructive: true }] : []),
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
              <span className="page-info">عرض {filtered.length} من {drivers.length} سائق</span>
              <span className="text-xs text-muted-foreground">
                نشط: <strong className="text-primary">{activeCount}</strong> | إجازة: <strong className="text-secondary-dark">{leaveCount}</strong> | منتهي: <strong className="text-destructive">{expiredCount}</strong>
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
              {editItem ? `تعديل سائق: ${editItem.name}` : "إضافة سائق جديد"}
            </DialogTitle>
            <DialogDescription className="sr-only">نموذج إضافة أو تعديل بيانات السائق</DialogDescription>
          </DialogHeader>

          <Tabs value={formTab} onValueChange={setFormTab} className="flex-1 min-h-0 flex flex-col" dir="rtl">
            <FormTabs
              tabs={[
                { id: "personal", label: "البيانات الشخصية", icon: Users },
                { id: "license", label: "بيانات الرخصة", icon: IdCard },
                { id: "attachments", label: "المستندات والوثائق", icon: Paperclip, badge: formAttachments.length || undefined },
              ] as FormTabItem[]}
              activeTab={formTab}
              onTabChange={setFormTab}
              className="mb-3"
            />

            <div className="flex-1 min-h-0 overflow-y-auto max-h-[calc(90vh-220px)]" dir="ltr">
              <div className="p-1" dir="rtl">
                {/* === Tab 1: البيانات الشخصية === */}
                <TabsContent value="personal" className="mt-0 space-y-4">
                  <div className="form-container">
                    <div className="section-title">
                      <span className="section-number">1</span>
                      البيانات الوظيفية
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">الإدارة *</Label>
                        <Select value={form.department} onValueChange={v => setForm(p => ({ ...p, department: v }))}>
                          <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                          <SelectContent>
                            {["الإدارة العامة", "النقل", "العمليات", "الشؤون المالية", "الإدارة التنفيذية", "الموارد البشرية", "تقنية المعلومات"].map(d =>
                              <SelectItem key={d} value={d}>{d}</SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">الاسم *</Label>
                        <Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="الاسم الكامل" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">الرقم الوظيفي</Label>
                        <Input value={form.employee_number} onChange={e => setForm(p => ({ ...p, employee_number: e.target.value }))} placeholder="EMP-XXXX" dir="ltr" className="font-mono" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">المسمى الوظيفي</Label>
                        <Select value={form.job_title} onValueChange={v => setForm(p => ({ ...p, job_title: v }))}>
                          <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                          <SelectContent>
                            {["سائق", "سائق حافلة", "سائق شاحنة", "سائق إدارة", "سائق خاص", "سائق توصيل", "مشرف نقل"].map(j =>
                              <SelectItem key={j} value={j}>{j}</SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">تاريخ الالتحاق</Label>
                        <Input type="date" value={form.join_date} onChange={e => setForm(p => ({ ...p, join_date: e.target.value }))} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">السيارة المعيّنة</Label>
                        <Input value={form.assigned_vehicle} onChange={e => setForm(p => ({ ...p, assigned_vehicle: e.target.value }))} placeholder="رقم اللوحة" />
                      </div>
                    </div>
                  </div>

                  <div className="form-container gold">
                    <div className="section-title gold">
                      <span className="section-number gold">2</span>
                      بيانات الهوية والتواصل
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">رقم الهوية (10 أرقام) *</Label>
                        <Input value={form.id_number} onChange={e => setForm(p => ({ ...p, id_number: e.target.value }))} placeholder="10XXXXXXXX" dir="ltr" className="font-mono" maxLength={10} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">الجوال (10 أرقام)</Label>
                        <Input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} placeholder="05XXXXXXXX" dir="ltr" className="font-mono" maxLength={10} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">الجنسية</Label>
                        <Select value={form.nationality} onValueChange={v => setForm(p => ({ ...p, nationality: v }))}>
                          <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                          <SelectContent>
                            {["سعودي", "مقيم"].map(n =>
                              <SelectItem key={n} value={n}>{n}</SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">فصيلة الدم</Label>
                        <Select value={form.blood_type} onValueChange={v => setForm(p => ({ ...p, blood_type: v }))}>
                          <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                          <SelectContent>
                            {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map(b =>
                              <SelectItem key={b} value={b}>{b}</SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-1.5 mt-3">
                      <Label className="text-xs font-bold">ملاحظات</Label>
                      <Textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} rows={2} placeholder="ملاحظات اختيارية..." />
                    </div>
                  </div>
                </TabsContent>

                {/* === Tab 2: بيانات الرخصة === */}
                <TabsContent value="license" className="mt-0 space-y-4">
                  <div className="form-container">
                    <div className="section-title">
                      <span className="section-number">1</span>
                      بيانات رخصة القيادة
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">تاريخ إصدار الرخصة</Label>
                        <Input type="date" value={form.license_issue_date} onChange={e => setForm(p => ({ ...p, license_issue_date: e.target.value }))} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">تاريخ انتهاء الرخصة</Label>
                        <Input type="date" value={form.license_expiry} onChange={e => setForm(p => ({ ...p, license_expiry: e.target.value }))} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">نوع الرخصة</Label>
                        <Select value={form.license_type} onValueChange={v => setForm(p => ({ ...p, license_type: v }))}>
                          <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="خصوصي">خصوصي</SelectItem>
                            <SelectItem value="عمومي">عمومي</SelectItem>
                            <SelectItem value="عمومي ثقيل">عمومي ثقيل</SelectItem>
                            <SelectItem value="دراجة نارية">دراجة نارية</SelectItem>
                            <SelectItem value="معدات ثقيلة">معدات ثقيلة</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">رقم الرخصة</Label>
                        <Input value={form.license_number} onChange={e => setForm(p => ({ ...p, license_number: e.target.value }))} placeholder="DL-XXXX" dir="ltr" className="font-mono" />
                      </div>
                    </div>
                  </div>

                  <div className="form-container gold">
                    <div className="section-title gold">
                      <span className="section-number gold">2</span>
                      المخالفات والتدريب
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">عدد المخالفات المسجلة</Label>
                        <Input type="number" value="" onChange={() => {}} placeholder="0" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">آخر دورة تدريبية</Label>
                        <Input type="date" value="" onChange={() => {}} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">نوع الدورة</Label>
                        <Select value="" onValueChange={() => {}}>
                          <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="سلامة مرورية">سلامة مرورية</SelectItem>
                            <SelectItem value="قيادة دفاعية">قيادة دفاعية</SelectItem>
                            <SelectItem value="إسعافات أولية">إسعافات أولية</SelectItem>
                            <SelectItem value="مواد خطرة">نقل مواد خطرة</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">تاريخ الفحص الطبي</Label>
                        <Input type="date" value="" onChange={() => {}} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">نتيجة الفحص</Label>
                        <Select value="" onValueChange={() => {}}>
                          <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="لائق">لائق طبياً</SelectItem>
                            <SelectItem value="غير لائق">غير لائق</SelectItem>
                            <SelectItem value="مشروط">لائق مشروط</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold">الفحص القادم</Label>
                        <Input type="date" value="" onChange={() => {}} />
                      </div>
                    </div>
                  </div>
                </TabsContent>

                {/* === Tab 3: المستندات والوثائق === */}
                <TabsContent value="attachments" className="mt-0 space-y-4">
                  <div className="form-container">
                    <div className="section-title">
                      <span className="section-number">
                        <Paperclip className="h-3.5 w-3.5" />
                      </span>
                      المستندات والوثائق المرفقة
                    </div>
                    <p className="text-xs text-muted-foreground mb-3">
                      أرفق جميع الوثائق المتعلقة بالسائق: صورة الهوية، رخصة القيادة، شهادات التدريب، التقارير الطبية، وأي مستندات أخرى.
                    </p>
                    <AttachmentManager
                      recordId={editItem?.id || `new-driver-${Date.now()}`}
                      attachments={formAttachments}
                      onAttachmentsChange={setFormAttachments}
                    />
                  </div>
                </TabsContent>
              </div>
            </div>
          </Tabs>

          <DialogFooter className="gap-2 border-t pt-3 mt-auto">
            <Button variant="outline" onClick={() => setFormOpen(false)}>إلغاء</Button>
            <Button onClick={handleSave} disabled={!form.name || !form.id_number} className="gap-1">
              <CheckCircle2 className="h-4 w-4" />
              {editItem ? "حفظ التعديلات" : "إضافة السائق"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===== Detail Dialog ===== */}
      <Dialog open={!!detailItem} onOpenChange={() => setDetailItem(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col" dir="rtl">
          <DialogHeader>
            <DialogTitle className="dialog-header-brand">
              <div className="section-number"><Eye className="h-3.5 w-3.5" /></div>
              تفاصيل السائق — {detailItem?.name}
            </DialogTitle>
            <DialogDescription className="sr-only">تفاصيل بيانات السائق</DialogDescription>
          </DialogHeader>
          {detailItem && (
            <div className="flex-1 min-h-0 overflow-y-auto max-h-[calc(90vh-200px)]">
              <div className="space-y-4 p-1">
                <div className="form-container">
                  <div className="section-title">
                    <span className="section-number">1</span>
                    البيانات الشخصية والوظيفية
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">الاسم</p>
                      <p className="text-sm font-bold">{detailItem.name}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">رقم الهوية</p>
                      <p className="font-mono text-sm">{detailItem.id_number}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">الجوال</p>
                      <p className="font-mono text-sm" dir="ltr">{detailItem.phone}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">الإدارة</p>
                      <p className="text-sm">{detailItem.department}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">المسمى الوظيفي</p>
                      <p className="text-sm">{detailItem.job_title}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">الرقم الوظيفي</p>
                      <p className="font-mono text-sm">{detailItem.employee_number}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">الجنسية</p>
                      <p className="text-sm">{detailItem.nationality}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">فصيلة الدم</p>
                      <p className="text-sm">{detailItem.blood_type || "—"}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">الحالة</p>
                      <Badge variant={statusConfig[detailItem.status]?.variant || "outline"} className="gap-1">
                        {(() => { const SI = statusConfig[detailItem.status]?.icon || Users; return <SI className="h-3 w-3" />; })()}
                        {detailItem.status}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div className="form-container gold">
                  <div className="section-title gold">
                    <span className="section-number gold">2</span>
                    بيانات الرخصة
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">نوع الرخصة</p>
                      <Badge variant="outline">{detailItem.license_type}</Badge>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">رقم الرخصة</p>
                      <p className="font-mono text-sm">{detailItem.license_number}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">تاريخ الإصدار</p>
                      <p className="text-sm">{detailItem.license_issue_date}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">تاريخ الانتهاء</p>
                      <div className="flex items-center gap-2">
                        <p className="text-sm">{detailItem.license_expiry}</p>
                        {expiryBadge(detailItem.license_expiry)}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">السيارة المعيّنة</p>
                      <p className="font-mono text-sm bg-primary/5 text-primary inline-block px-2 py-0.5 rounded">{detailItem.assigned_vehicle}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground font-bold">تاريخ الالتحاق</p>
                      <p className="text-sm">{detailItem.join_date}</p>
                    </div>
                  </div>
                </div>

                {detailItem.notes && (
                  <div className="form-container">
                    <div className="section-title">
                      <span className="section-number">3</span>
                      ملاحظات
                    </div>
                    <p className="text-sm text-muted-foreground bg-muted/30 p-2 rounded-lg">{detailItem.notes}</p>
                  </div>
                )}
              </div>
            </div>
          )}
          <DialogFooter className="gap-2 border-t pt-3 mt-auto">
            <Button variant="outline" onClick={() => setDetailItem(null)}>إغلاق</Button>
            {detailItem && (
              <>
                <Button variant="outline" className="gap-1" onClick={() => printDriverCard(detailItem)}>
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
        title="حذف السائق"
        description={`هل أنت متأكد من حذف السائق "${deletingItem?.name}"؟ لا يمكن التراجع عن هذا الإجراء.`}
        confirmText="حذف"
        cancelText="إلغاء"
        variant="danger"
      />

      {/* AI Panel */}
      <FleetAIPanel context={aiContext} activeTab="definitions" />
    </Layout>
  );
}
