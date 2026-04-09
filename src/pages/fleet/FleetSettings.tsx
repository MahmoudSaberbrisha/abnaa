import { useState, useMemo } from "react";
import { Layout } from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/sonner";
import { StatCard } from "@/components/StatCard";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { RowActionsMenu } from "@/components/RowActionsMenu";
import { FleetAIPanel } from "@/components/fleet/FleetAIPanel";
import { useFleetDefinitions, type FleetDefinition } from "@/hooks/useFleetDefinitions";
import {
  Settings, Plus, Search, Shield, Car, Fuel, Palette,
  FileText, CreditCard, MapPin, Paperclip, Tag, ClipboardList, ListChecks,
  BookOpen, Clock, AlertTriangle, UserCheck, Gauge, Ban, CalendarDays, Wrench, ShieldCheck,
  CheckCircle2, List, FileDown, Layers, Printer, Copy, ToggleLeft, Eye,
  Pencil, Trash2, BarChart3, TrendingUp
} from "lucide-react";

// ===== Types =====
interface DefinitionItem {
  id: string;
  name: string;
  name_en?: string;
  code?: string;
  is_active: boolean;
  notes?: string;
  created_at?: string;
  priority?: "high" | "medium" | "low";
}

interface CategoryMeta {
  key: string;
  label: string;
  icon: React.ElementType;
  group: "definitions" | "policies";
}

const categoryMetaList: CategoryMeta[] = [
  { key: "insurance_companies", label: "أسماء شركات التأمين", icon: Shield, group: "definitions" },
  { key: "insurance_types", label: "أنواع التأمينات", icon: CreditCard, group: "definitions" },
  { key: "car_brands", label: "ماركات السيارات", icon: Car, group: "definitions" },
  { key: "car_models", label: "طراز السيارات", icon: Tag, group: "definitions" },
  { key: "car_colors", label: "ألوان السيارات", icon: Palette, group: "definitions" },
  { key: "fuel_types", label: "أنواع الوقود", icon: Fuel, group: "definitions" },
  { key: "car_classification", label: "تصنيف السيارات", icon: ListChecks, group: "definitions" },
  { key: "document_names", label: "أسماء الوثائق", icon: FileText, group: "definitions" },
  { key: "registration_types", label: "نوع التسجيل", icon: ClipboardList, group: "definitions" },
  { key: "license_types", label: "نوع الرخصة", icon: CreditCard, group: "definitions" },
  { key: "locations", label: "أماكن التواجد", icon: MapPin, group: "definitions" },
  { key: "vehicle_documents", label: "مستندات المركبة", icon: FileText, group: "definitions" },
  { key: "vehicle_attachments", label: "مرفقات المركبة", icon: Paperclip, group: "definitions" },
  { key: "usage_policy", label: "سياسة استخدام المركبات", icon: BookOpen, group: "policies" },
  { key: "driver_eligibility", label: "شروط أهلية السائق", icon: UserCheck, group: "policies" },
  { key: "speed_limits", label: "حدود السرعة والمسافات", icon: Gauge, group: "policies" },
  { key: "maintenance_policy", label: "سياسة الصيانة الوقائية", icon: Wrench, group: "policies" },
  { key: "fuel_policy", label: "سياسة التزود بالوقود", icon: Fuel, group: "policies" },
  { key: "violation_policy", label: "سياسة المخالفات والعقوبات", icon: Ban, group: "policies" },
  { key: "renewal_alerts", label: "سياسة التنبيهات والتجديد", icon: AlertTriangle, group: "policies" },
  { key: "safety_policy", label: "سياسة السلامة والأمان", icon: ShieldCheck, group: "policies" },
  { key: "working_hours", label: "سياسة ساعات العمل والرحلات", icon: Clock, group: "policies" },
  { key: "scheduling_policy", label: "سياسة الجدولة والحجز", icon: CalendarDays, group: "policies" },
];

function toItem(row: FleetDefinition): DefinitionItem {
  return { id: row.id, name: row.name, name_en: row.name_en || "", code: row.code || "", is_active: row.is_active, notes: row.notes || "", created_at: row.created_at?.split("T")[0] || "", priority: (row.priority as any) || "medium" };
}

// ===== Component =====
export default function FleetSettings() {
  const { definitions, isLoading, addDefinition, updateDefinition, deleteDefinition, toggleDefinition } = useFleetDefinitions();
  const [activeTab, setActiveTab] = useState<"definitions" | "policies">("definitions");
  const [activeCategory, setActiveCategory] = useState(categoryMetaList[0].key);
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editItem, setEditItem] = useState<DefinitionItem | null>(null);
  const [formData, setFormData] = useState({ name: "", name_en: "", code: "", is_active: true, notes: "", priority: "medium" as "high" | "medium" | "low" });
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingItem, setDeletingItem] = useState<DefinitionItem | null>(null);
  const [detailItem, setDetailItem] = useState<DefinitionItem | null>(null);
  const [bulkSelected, setBulkSelected] = useState<Set<string>>(new Set());

  const categories = useMemo(() => categoryMetaList.map(meta => ({
    ...meta,
    items: definitions.filter(d => d.category === meta.key).map(toItem),
  })), [definitions]);

  const currentCat = categories.find(c => c.key === activeCategory) || categories[0];
  const CurrentIcon = currentCat.icon;
  const isPolicy = currentCat.group === "policies";

  const filtered = useMemo(() => currentCat.items.filter(item =>
    !search || item.name.includes(search) || (item.name_en || "").toLowerCase().includes(search.toLowerCase()) || (item.code || "").includes(search)
  ), [currentCat.items, search]);

  const definitionCats = categories.filter(c => c.group === "definitions");
  const policyCats = categories.filter(c => c.group === "policies");
  const totalDefinitions = definitionCats.reduce((s, c) => s + c.items.length, 0);
  const totalPolicies = policyCats.reduce((s, c) => s + c.items.length, 0);
  const activeItems = currentCat.items.filter(i => i.is_active).length;
  const inactiveItems = currentCat.items.filter(i => !i.is_active).length;

  const openAdd = () => {
    setEditItem(null);
    const nextNum = currentCat.items.length + 1;
    const prefix = currentCat.items[0]?.code?.split("-")[0] || "XX";
    setFormData({ name: "", name_en: "", code: `${prefix}-${String(nextNum).padStart(2, "0")}`, is_active: true, notes: "", priority: "medium" });
    setFormOpen(true);
  };

  const openEdit = (item: DefinitionItem) => {
    setEditItem(item);
    setFormData({ name: item.name, name_en: item.name_en || "", code: item.code || "", is_active: item.is_active, notes: item.notes || "", priority: item.priority || "medium" });
    setFormOpen(true);
  };

  const handleSave = async () => {
    if (!formData.name.trim()) { toast.error("يرجى إدخال الاسم"); return; }
    if (editItem) {
      await updateDefinition({ id: editItem.id, name: formData.name, name_en: formData.name_en, code: formData.code, is_active: formData.is_active, notes: formData.notes, priority: formData.priority });
    } else {
      await addDefinition({ category: activeCategory, name: formData.name, name_en: formData.name_en, code: formData.code, is_active: formData.is_active, notes: formData.notes, priority: formData.priority, sort_order: currentCat.items.length + 1, updated_at: new Date().toISOString() });
    }
    setFormOpen(false);
  };

  const handleDelete = async () => {
    if (!deletingItem) return;
    await deleteDefinition(deletingItem.id);
    setDeleteOpen(false);
    setDeletingItem(null);
  };

  const toggleActive = async (id: string) => {
    const item = currentCat.items.find(i => i.id === id);
    if (item) await toggleDefinition({ id, is_active: !item.is_active });
  };

  const duplicateItem = async (item: DefinitionItem) => {
    await addDefinition({ category: activeCategory, name: `${item.name} (نسخة)`, name_en: item.name_en || "", code: `${item.code}-C`, is_active: item.is_active, notes: item.notes || "", priority: item.priority || "medium", sort_order: currentCat.items.length + 1, updated_at: new Date().toISOString() });
  };

  const bulkToggleActive = async (active: boolean) => {
    if (bulkSelected.size === 0) { toast.error("يرجى تحديد عناصر أولاً"); return; }
    for (const id of bulkSelected) { await toggleDefinition({ id, is_active: active }); }
    setBulkSelected(new Set());
  };

  const bulkDelete = async () => {
    if (bulkSelected.size === 0) { toast.error("يرجى تحديد عناصر أولاً"); return; }
    for (const id of bulkSelected) { await deleteDefinition(id); }
    toast.success(`تم حذف ${bulkSelected.size} عنصر`);
    setBulkSelected(new Set());
  };

  const toggleBulkSelect = (id: string) => {
    setBulkSelected(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (bulkSelected.size === filtered.length) {
      setBulkSelected(new Set());
    } else {
      setBulkSelected(new Set(filtered.map(i => i.id)));
    }
  };

  const exportCSV = () => {
    const headers = ["#", "الكود", "الاسم (عربي)", "الاسم (إنجليزي)", "الحالة", ...(isPolicy ? ["الأولوية"] : [])];
    const rows = currentCat.items.map((item, i) => [
      i + 1, item.code || "", item.name, item.name_en || "", item.is_active ? "فعّال" : "معطّل",
      ...(isPolicy ? [item.priority === "high" ? "عالية" : item.priority === "low" ? "منخفضة" : "متوسطة"] : [])
    ]);
    const csv = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fleet_${currentCat.key}_${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("تم تصدير البيانات بنجاح");
  };

  const printTable = () => {
    const printContent = `
      <html dir="rtl"><head><title>${currentCat.label}</title>
      <style>body{font-family:Tajawal,sans-serif;padding:20px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #ddd;padding:8px;text-align:right}th{background:#96BE3C;color:white}h1{color:#333;font-size:18px}.badge{padding:2px 8px;border-radius:4px;font-size:12px}.active{background:#e8f5e9;color:#2e7d32}.inactive{background:#fce4ec;color:#c62828}</style>
      </head><body>
      <h1>🚗 ${currentCat.label} — إدارة النقل</h1>
      <p>تاريخ الطباعة: ${new Date().toLocaleDateString("ar-SA")}</p>
      <table><thead><tr><th>#</th><th>الكود</th><th>الاسم</th><th>الاسم (EN)</th><th>الحالة</th>${isPolicy ? "<th>الأولوية</th>" : ""}</tr></thead>
      <tbody>${currentCat.items.map((item, i) => `<tr><td>${i + 1}</td><td>${item.code}</td><td>${item.name}</td><td>${item.name_en || "—"}</td><td><span class="badge ${item.is_active ? "active" : "inactive"}">${item.is_active ? "فعّال" : "معطّل"}</span></td>${isPolicy ? `<td>${item.priority === "high" ? "🔴 عالية" : item.priority === "low" ? "🟢 منخفضة" : "🟡 متوسطة"}</td>` : ""}</tr>`).join("")}
      </tbody></table>
      <p style="margin-top:20px;font-size:12px;color:#999">إجمالي العناصر: ${currentCat.items.length} | فعّال: ${activeItems} | معطّل: ${inactiveItems}</p>
      </body></html>
    `;
    const win = window.open("", "_blank");
    if (win) { win.document.write(printContent); win.document.close(); win.print(); }
  };

  const switchTab = (tab: "definitions" | "policies") => {
    setActiveTab(tab);
    const first = categories.find(c => c.group === tab);
    if (first) { setActiveCategory(first.key); setSearch(""); setBulkSelected(new Set()); }
  };

  const priorityBadge = (p?: string) => {
    if (p === "high") return <Badge className="bg-destructive/10 text-destructive border-destructive/20 text-[10px]">عالية</Badge>;
    if (p === "low") return <Badge className="bg-primary/10 text-primary border-primary/20 text-[10px]">منخفضة</Badge>;
    return <Badge className="bg-secondary/10 text-secondary-dark border-secondary/20 text-[10px]">متوسطة</Badge>;
  };

  // AI context
  const aiContext = `القسم الحالي: ${currentCat.label} | التبويب: ${activeTab === "definitions" ? "التعريفات" : "السياسات"} | عدد العناصر: ${currentCat.items.length} | فعّال: ${activeItems} | معطّل: ${inactiveItems} | البيانات: ${currentCat.items.map(i => i.name).join(", ")}`;

  return (
    <Layout title="إعدادات وتعريفات إدارة النقل" subtitle="تعريف البيانات الأساسية والسياسات التشغيلية للمركبات والسائقين">
      <div className="space-y-5" dir="rtl">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard title="أقسام التعريفات" value={definitionCats.length} icon={Layers} variant="violet" unit="قسم" />
          <StatCard title="إجمالي التعريفات" value={totalDefinitions} icon={List} variant="sky" unit="عنصر" />
          <StatCard title="أقسام السياسات" value={policyCats.length} icon={BookOpen} variant="amber" unit="سياسة" />
          <StatCard title="إجمالي بنود السياسات" value={totalPolicies} icon={ShieldCheck} variant="emerald" unit="بند" />
          <StatCard title={`${currentCat.label} - فعّال`} value={activeItems} icon={CheckCircle2} variant="green" unit="عنصر" />
          <StatCard title={`${currentCat.label} - معطّل`} value={inactiveItems} icon={Ban} variant="rose" unit="عنصر" />
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-5">
          {/* Sidebar */}
          <Card className="shadow-elegant h-fit sticky top-4">
            <CardContent className="p-0">
              {/* Tabs */}
              <Tabs value={activeTab} className="tabs-brand">
                <TabsList className="w-full grid grid-cols-2 h-12 rounded-none rounded-t-xl">
                  <TabsTrigger value="definitions" onClick={() => switchTab("definitions")} className="gap-1.5 text-sm font-extrabold">
                    <Layers className="h-4 w-4" />
                    التعريفات
                  </TabsTrigger>
                  <TabsTrigger value="policies" onClick={() => switchTab("policies")} className="gap-1.5 text-sm font-extrabold">
                    <BookOpen className="h-4 w-4" />
                    السياسات
                  </TabsTrigger>
                </TabsList>
              </Tabs>

              {/* Category List */}
              <div className="space-y-0.5 py-1 max-h-[calc(100vh-300px)] overflow-y-auto">
                {categories.filter(c => c.group === activeTab).map(cat => {
                  const Icon = cat.icon;
                  const isActive = cat.key === activeCategory;
                  return (
                    <button
                      key={cat.key}
                      onClick={() => { setActiveCategory(cat.key); setSearch(""); setBulkSelected(new Set()); }}
                      className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-bold transition-all ${
                        isActive
                          ? "bg-primary text-primary-foreground"
                          : "text-foreground hover:bg-muted/60"
                      }`}
                    >
                      <Icon className="h-4 w-4 flex-shrink-0" />
                      <span className="truncate">{cat.label}</span>
                      <Badge variant={isActive ? "secondary" : "outline"} className="ms-auto text-[10px] px-1.5 py-0">
                        {cat.items.length}
                      </Badge>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Content */}
          <div className="space-y-4">
            {/* Toolbar */}
            <Card className="shadow-card">
              <CardContent className="p-3">
                <div className="flex flex-wrap items-center gap-3">
                  {/* Search */}
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="بحث بالاسم أو الكود..."
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                      className="ps-9"
                    />
                  </div>

                  {/* Current category info */}
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border/60 bg-muted/30">
                    <CurrentIcon className="h-4 w-4 text-primary" />
                    <span className="text-sm font-bold text-foreground">{currentCat.label}</span>
                    <Badge variant="outline" className="text-[10px]">{filtered.length} عنصر</Badge>
                  </div>

                  {/* Bulk actions */}
                  {bulkSelected.size > 0 && (
                    <div className="flex items-center gap-1.5">
                      <Badge className="bg-primary/10 text-primary">{bulkSelected.size} محدد</Badge>
                      <Button variant="outline" size="sm" className="h-8 text-xs gap-1" onClick={() => bulkToggleActive(true)}>
                        <ToggleLeft className="h-3.5 w-3.5" /> تفعيل
                      </Button>
                      <Button variant="outline" size="sm" className="h-8 text-xs gap-1 text-destructive" onClick={bulkDelete}>
                        <Trash2 className="h-3.5 w-3.5" /> حذف
                      </Button>
                    </div>
                  )}

                  {/* Action buttons */}
                  <div className="flex items-center gap-2 ms-auto">
                    <Button variant="outline" size="sm" className="h-9 gap-1" onClick={printTable}>
                      <Printer className="h-4 w-4" /> طباعة
                    </Button>
                    <Button variant="outline" size="sm" className="h-9 gap-1" onClick={exportCSV}>
                      <FileDown className="h-4 w-4" /> تصدير
                    </Button>
                    <Button size="sm" className="h-9 gap-1" onClick={openAdd}>
                      <Plus className="h-4 w-4" /> إضافة جديد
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
                      <TableHead className="text-right w-10">
                        <input
                          type="checkbox"
                          checked={bulkSelected.size === filtered.length && filtered.length > 0}
                          onChange={selectAll}
                          className="rounded border-border"
                        />
                      </TableHead>
                      <TableHead className="text-right w-12">#</TableHead>
                      <TableHead className="text-right w-20">الكود</TableHead>
                      <TableHead className="text-right">الاسم (عربي)</TableHead>
                      <TableHead className="text-right">الاسم (إنجليزي)</TableHead>
                      {isPolicy && <TableHead className="text-right w-24">الأولوية</TableHead>}
                      <TableHead className="text-right w-20">الحالة</TableHead>
                      <TableHead className="text-right w-[100px]">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={isPolicy ? 8 : 7} className="text-center py-16">
                          <div className="table-empty-state">
                            <CurrentIcon className="h-12 w-12 mb-3 opacity-30" />
                            <p className="text-sm text-muted-foreground">لا توجد نتائج مطابقة</p>
                            <Button variant="outline" size="sm" className="mt-3 gap-1" onClick={openAdd}>
                              <Plus className="h-3.5 w-3.5" /> إضافة عنصر جديد
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      filtered.map((item, idx) => (
                        <TableRow key={item.id} className={`table-row-enhanced ${!item.is_active ? "opacity-50" : ""} ${bulkSelected.has(item.id) ? "bg-primary/5" : ""}`}>
                          <TableCell>
                            <input
                              type="checkbox"
                              checked={bulkSelected.has(item.id)}
                              onChange={() => toggleBulkSelect(item.id)}
                              className="rounded border-border"
                            />
                          </TableCell>
                          <TableCell className="text-muted-foreground text-xs font-mono">{idx + 1}</TableCell>
                          <TableCell>
                            <span className="font-mono text-primary text-xs bg-primary/5 px-1.5 py-0.5 rounded">{item.code}</span>
                          </TableCell>
                          <TableCell>
                            <div className="font-medium text-sm">{item.name}</div>
                            {item.notes && <div className="text-[11px] text-muted-foreground truncate max-w-[300px]">{item.notes}</div>}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">{item.name_en || "—"}</TableCell>
                          {isPolicy && <TableCell>{priorityBadge(item.priority)}</TableCell>}
                          <TableCell>
                            <Badge
                              variant={item.is_active ? "default" : "secondary"}
                              className="cursor-pointer text-[10px]"
                              onClick={() => toggleActive(item.id)}
                            >
                              {item.is_active ? "فعّال" : "معطّل"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <RowActionsMenu
                              onView={() => setDetailItem(item)}
                              onEdit={() => openEdit(item)}
                              onDelete={() => { setDeletingItem(item); setDeleteOpen(true); }}
                              extraActions={[
                                { label: "نسخ العنصر", icon: <Copy className="h-4 w-4" />, onClick: () => duplicateItem(item) },
                              ]}
                              hide={["attachments"]}
                            />
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>

                {/* Pagination footer */}
                <div className="pagination-footer">
                  <span className="page-info">
                    عرض {filtered.length} من {currentCat.items.length} عنصر في «{currentCat.label}»
                  </span>
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-muted-foreground">
                      فعّال: <strong className="text-primary">{activeItems}</strong> | معطّل: <strong className="text-destructive">{inactiveItems}</strong>
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Add/Edit Dialog - Unified Design System */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-lg" dir="rtl">
          <DialogHeader>
            <DialogTitle className="dialog-header-brand">
              <div className="section-number">{editItem ? <Pencil className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}</div>
              {editItem ? `تعديل: ${editItem.name}` : `إضافة إلى ${currentCat.label}`}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {/* Section 1: Basic Info */}
            <div className="form-container">
              <div className="section-title">
                <span className="section-number">1</span>
                البيانات الأساسية
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">الاسم (عربي) *</Label>
                  <Input value={formData.name} onChange={e => setFormData(p => ({ ...p, name: e.target.value }))} placeholder="أدخل الاسم بالعربية" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">الاسم (إنجليزي)</Label>
                  <Input value={formData.name_en} onChange={e => setFormData(p => ({ ...p, name_en: e.target.value }))} dir="ltr" placeholder="Enter English name" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">الكود</Label>
                  <Input value={formData.code} onChange={e => setFormData(p => ({ ...p, code: e.target.value }))} dir="ltr" className="font-mono" />
                </div>
                {isPolicy && (
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold">الأولوية</Label>
                    <select
                      value={formData.priority}
                      onChange={e => setFormData(p => ({ ...p, priority: e.target.value as any }))}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="high">عالية</option>
                      <option value="medium">متوسطة</option>
                      <option value="low">منخفضة</option>
                    </select>
                  </div>
                )}
              </div>
            </div>

            {/* Section 2: Settings */}
            <div className="form-container gold">
              <div className="section-title gold">
                <span className="section-number gold">2</span>
                الإعدادات
              </div>
              <div className="toggle-row">
                <div className="flex items-center gap-2">
                  <ToggleLeft className="h-4 w-4 text-primary" />
                  <Label className="text-sm font-bold">{formData.is_active ? "فعّال — مُستخدم في النظام" : "معطّل — غير مُستخدم حالياً"}</Label>
                </div>
                <Switch checked={formData.is_active} onCheckedChange={v => setFormData(p => ({ ...p, is_active: v }))} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">ملاحظات</Label>
                <Textarea value={formData.notes} onChange={e => setFormData(p => ({ ...p, notes: e.target.value }))} rows={2} placeholder="أضف ملاحظات اختيارية..." />
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setFormOpen(false)}>إلغاء</Button>
            <Button onClick={handleSave} className="gap-1">
              <CheckCircle2 className="h-4 w-4" />
              {editItem ? "حفظ التعديلات" : "إضافة"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail Dialog - Unified Design System */}
      <Dialog open={!!detailItem} onOpenChange={() => setDetailItem(null)}>
        <DialogContent className="max-w-md" dir="rtl">
          <DialogHeader>
            <DialogTitle className="dialog-header-brand">
              <div className="section-number"><Eye className="h-3.5 w-3.5" /></div>
              تفاصيل العنصر
            </DialogTitle>
          </DialogHeader>
          {detailItem && (
            <div className="space-y-4 py-2">
              <div className="form-container">
                <div className="section-title">
                  <span className="section-number">1</span>
                  المعلومات الأساسية
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <p className="text-[11px] text-muted-foreground font-bold">الكود</p>
                    <p className="font-mono text-sm text-primary bg-primary/5 inline-block px-2 py-0.5 rounded">{detailItem.code || "—"}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[11px] text-muted-foreground font-bold">الحالة</p>
                    <Badge variant={detailItem.is_active ? "default" : "secondary"}>
                      {detailItem.is_active ? "✅ فعّال" : "⛔ معطّل"}
                    </Badge>
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-[11px] text-muted-foreground font-bold">الاسم (عربي)</p>
                  <p className="text-sm font-bold">{detailItem.name}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[11px] text-muted-foreground font-bold">الاسم (إنجليزي)</p>
                  <p className="text-sm">{detailItem.name_en || "—"}</p>
                </div>
              </div>

              <div className="form-container gold">
                <div className="section-title gold">
                  <span className="section-number gold">2</span>
                  معلومات إضافية
                </div>
                {isPolicy && detailItem.priority && (
                  <div className="space-y-1">
                    <p className="text-[11px] text-muted-foreground font-bold">الأولوية</p>
                    {priorityBadge(detailItem.priority)}
                  </div>
                )}
                <div className="space-y-1">
                  <p className="text-[11px] text-muted-foreground font-bold">القسم</p>
                  <div className="flex items-center gap-2">
                    <CurrentIcon className="h-4 w-4 text-primary" />
                    <p className="text-sm">{currentCat.label}</p>
                  </div>
                </div>
                {detailItem.notes && (
                  <div className="space-y-1">
                    <p className="text-[11px] text-muted-foreground font-bold">ملاحظات</p>
                    <p className="text-sm text-muted-foreground bg-muted/30 p-2 rounded-lg">{detailItem.notes}</p>
                  </div>
                )}
                {detailItem.created_at && (
                  <div className="space-y-1">
                    <p className="text-[11px] text-muted-foreground font-bold">تاريخ الإنشاء</p>
                    <p className="text-sm">{detailItem.created_at}</p>
                  </div>
                )}
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setDetailItem(null)}>إغلاق</Button>
            {detailItem && (
              <Button variant="outline" className="gap-1" onClick={() => { setDetailItem(null); openEdit(detailItem); }}>
                <Pencil className="h-3.5 w-3.5" /> تعديل
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onConfirm={handleDelete}
        title="حذف العنصر"
        description={`هل أنت متأكد من حذف "${deletingItem?.name}"؟ لا يمكن التراجع عن هذا الإجراء.`}
        confirmText="حذف"
        cancelText="إلغاء"
        variant="danger"
      />

      {/* AI Panel */}
      <FleetAIPanel context={aiContext} activeTab={activeTab} />
    </Layout>
  );
}
