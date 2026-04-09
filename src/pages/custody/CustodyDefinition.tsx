import React, { useState, useMemo } from "react"
import { motion } from "framer-motion"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import { FormTabs } from "@/components/ui/form-tabs"
import { FileType, Plus, Pencil, Trash2, Search, Eye, Download, Copy, Shield, Clock, FileText, CheckCircle2, Wrench, Printer, Building2, Tag, AlertTriangle, BarChart3, TrendingUp} from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { CustodyDefinition } from "@/utils/custodyHelpers"
import { useCustodyDefinitions } from "@/hooks/useCustodyData"
import { CustodyDefinitionFormDialog } from "@/components/custody/CustodyDefinitionFormDialog"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { toast } from "@/components/ui/sonner"
import { CustodyAIPanel } from "@/components/custody/CustodyAIPanel"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

const container = { hidden: {}, visible: { transition: { staggerChildren: 0.05 } } }
const item = { hidden: { opacity: 0, y: 15 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 200 } } }

export default function CustodyDefinition_() {
  const { data: dbDefinitions = [] } = useCustodyDefinitions()
  const [items, setItems] = useState<any[]>([])
  React.useEffect(() => { if (dbDefinitions.length > 0) setItems(dbDefinitions) }, [dbDefinitions])
  const [formOpen, setFormOpen] = useState(false)
  const [editItem, setEditItem] = useState<CustodyDefinition | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [typeFilter, setTypeFilter] = useState("all")
  const [approvalFilter, setApprovalFilter] = useState("all")
  const [detailItem, setDetailItem] = useState<CustodyDefinition | null>(null)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [detailTab, setDetailTab] = useState("info")
  const types = useMemo(() => [...new Set(items.map(d => d.type))], [items])

  const filtered = useMemo(() => {
    return items.filter(d => {
      const matchSearch = !search || d.name.includes(search) || d.id.includes(search) || d.description.includes(search)
      const matchType = typeFilter === "all" || d.type === typeFilter
      const matchApproval = approvalFilter === "all" || (approvalFilter === "yes" ? d.requiresApproval : !d.requiresApproval)
      return matchSearch && matchType && matchApproval
    })
  }, [items, search, typeFilter, approvalFilter])

  const toggleSelect = (id: string) => setSelectedIds(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id])
  const toggleAll = () => setSelectedIds(p => p.length === filtered.length ? [] : filtered.map(d => d.id))

  const handleSave = (def: CustodyDefinition) => {
    setItems(prev => {
      const exists = prev.find(d => d.id === def.id)
      if (exists) { toast.success("تم تحديث نوع العهدة"); return prev.map(d => d.id === def.id ? def : d) }
      toast.success("تمت إضافة نوع العهدة"); return [...prev, def]
    })
    setEditItem(null)
  }

  const handleDelete = () => {
    if (!deleteId) return
    setItems(prev => prev.filter(d => d.id !== deleteId))
    toast.success("تم حذف نوع العهدة")
    setDeleteId(null)
  }

  const handleBulkDelete = () => {
    setItems(prev => prev.filter(d => !selectedIds.includes(d.id)))
    toast.success(`تم حذف ${selectedIds.length} نوع`)
    setSelectedIds([])
  }

  const handleDuplicate = (d: CustodyDefinition) => {
    const dup: CustodyDefinition = { ...d, id: `CD-${String(Date.now()).slice(-3)}`, name: `${d.name} (نسخة)` }
    setItems(prev => [...prev, dup])
    toast.success("تم نسخ النوع")
  }

  const printDefinition = (d: CustodyDefinition) => {
    const w = window.open("", "_blank")
    if (!w) return
    w.document.write(`<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>تعريف العهدة - ${d.id}</title>
      <style>body{font-family:'Segoe UI',Tahoma,sans-serif;padding:40px;color:#1a1a1a;max-width:700px;margin:auto}
      .header{text-align:center;border-bottom:3px double #1a1a1a;padding-bottom:16px;margin-bottom:24px}
      .grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:16px 0}
      .field{padding:8px;border:1px solid #e5e5e5;border-radius:6px}
      .field label{font-size:10px;color:#888;display:block;margin-bottom:2px}
      .field p{font-size:13px;font-weight:600;margin:0}
      .badge{display:inline-block;padding:2px 8px;border-radius:12px;font-size:10px;margin:2px;border:1px solid #ddd}
      .section{margin-top:20px;padding-top:12px;border-top:1px solid #eee}
      .section h3{font-size:13px;color:#555;margin-bottom:8px}
      @media print{body{padding:20px}}</style></head><body>
      <div class="header"><h2>بطاقة تعريف العهدة</h2><p style="color:#888;font-size:12px">${d.id}</p></div>
      <div class="grid">
        <div class="field"><label>النوع</label><p>${d.type}</p></div>
        <div class="field"><label>الاسم</label><p>${d.name}</p></div>
        <div class="field"><label>الإدارة المسؤولة</label><p>${d.responsibleDept || "—"}</p></div>
        <div class="field"><label>المدة القصوى</label><p>${d.maxDuration}</p></div>
      </div>
      <div class="field"><label>الوصف</label><p>${d.description}</p></div>
      <div class="field" style="margin-top:8px"><label>سياسة الإرجاع</label><p>${d.returnPolicy}</p></div>
      <div class="section"><h3>المتطلبات</h3>
        <span class="badge">${d.requiresApproval ? "✅ يتطلب اعتماد" : "❌ لا يتطلب اعتماد"}</span>
        <span class="badge">${d.inspectionRequired ? "✅ يتطلب فحص" : "❌ لا يتطلب فحص"}</span>
        <span class="badge">${d.insuranceRequired ? "✅ يتطلب تأمين" : "❌ لا يتطلب تأمين"}</span>
      </div>
      ${d.maintenanceCycle || d.depreciationCategory ? `<div class="section"><h3>الصيانة والتصنيف</h3><div class="grid">
        ${d.maintenanceCycle ? `<div class="field"><label>دورة الصيانة</label><p>${d.maintenanceCycle}</p></div>` : ""}
        ${d.depreciationCategory ? `<div class="field"><label>فئة الإهلاك</label><p>${d.depreciationCategory}</p></div>` : ""}
      </div></div>` : ""}
      <div style="margin-top:40px;display:grid;grid-template-columns:1fr 1fr;gap:40px;text-align:center">
        <div><div style="border-top:1px solid #aaa;padding-top:8px;font-size:11px">المعد</div></div>
        <div><div style="border-top:1px solid #aaa;padding-top:8px;font-size:11px">المعتمد</div></div>
      </div>
      <p style="text-align:center;margin-top:24px;font-size:10px;color:#aaa">طُبع في: ${new Date().toLocaleString("ar-SA")}</p>
      </body></html>`)
    w.document.close()
    w.print()
  }

  const exportCSV = () => {
    const headers = "الرمز,النوع,الاسم,الوصف,سياسة الإرجاع,المدة,اعتماد,فحص,تأمين,الإدارة,الصيانة,الإهلاك\n"
    const rows = filtered.map(d =>
      `${d.id},${d.type},${d.name},"${d.description}","${d.returnPolicy}",${d.maxDuration},${d.requiresApproval ? "نعم" : "لا"},${d.inspectionRequired ? "نعم" : "لا"},${d.insuranceRequired ? "نعم" : "لا"},${d.responsibleDept || "—"},${d.maintenanceCycle || "—"},${d.depreciationCategory || "—"}`
    ).join("\n")
    const blob = new Blob(["\ufeff" + headers + rows], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = "custody_definitions.csv"; link.click()
    toast.success("تم التصدير")
  }

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل العهد", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً لحالة العهد والتوزيع" },
    { id: "tracking", label: "تتبع الحركة", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل حركة العهد والتسليم والإرجاع" },
    { id: "alerts", label: "تنبيهات ذكية", icon: AlertTriangle, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "حدد العهد المتأخرة والمشكلات المحتملة" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات تعريف العهد`



  return (
    <Layout title="تعريف العهد" subtitle="أنواع العهد وسياسات الإرجاع والفحص والصيانة والتصنيف">
      <motion.div className="space-y-5" variants={container} initial="hidden" animate="visible">
        {/* KPIs */}
        <motion.div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3" variants={item}>
          <StatCard title="أنواع العهد" value={items.length} icon={FileType} variant="blue" />
          <StatCard title="تتطلب اعتماد" value={items.filter(d => d.requiresApproval).length} icon={Shield} variant="yellow" />
          <StatCard title="تتطلب فحص" value={items.filter(d => d.inspectionRequired).length} icon={CheckCircle2} variant="green" />
          <StatCard title="بتأمين" value={items.filter(d => d.insuranceRequired).length} icon={AlertTriangle} variant="peach" />
          <StatCard title="بصيانة دورية" value={items.filter(d => d.maintenanceCycle).length} icon={Wrench} variant="blue" />
          <StatCard title="بإهلاك" value={items.filter(d => d.depreciationCategory).length} icon={Tag} variant="yellow" />
        </motion.div>

        {/* Filters & Actions */}
        <motion.div variants={item} className="flex flex-wrap gap-3 items-center justify-between">
          <div className="flex flex-wrap gap-2 items-center flex-1">
            <div className="relative max-w-xs flex-1 min-w-[180px]">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="بحث..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
            </div>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-[130px]"><SelectValue placeholder="النوع" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل الأنواع</SelectItem>
                {types.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={approvalFilter} onValueChange={setApprovalFilter}>
              <SelectTrigger className="w-[130px]"><SelectValue placeholder="الاعتماد" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">الكل</SelectItem>
                <SelectItem value="yes">يتطلب اعتماد</SelectItem>
                <SelectItem value="no">بدون اعتماد</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2">
            {selectedIds.length > 0 && (
              <Button variant="destructive" size="sm" onClick={handleBulkDelete} className="gap-1.5">
                <Trash2 className="h-3.5 w-3.5" /> حذف ({selectedIds.length})
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1.5"><Download className="h-3.5 w-3.5" /> تصدير</Button>
            <Button onClick={() => { setEditItem(null); setFormOpen(true) }} className="gap-1.5"><Plus className="h-4 w-4" /> إضافة نوع</Button>
          </div>
        </motion.div>

        {/* Table */}
        <motion.div variants={item}>
          <Card className="shadow-sm">
            <CardContent className="pt-5">
              <Table>
                <TableHeader><TableRow>
                  <TableHead className="w-10"><input type="checkbox" checked={selectedIds.length === filtered.length && filtered.length > 0} onChange={toggleAll} className="rounded" /></TableHead>
                  <TableHead className="text-right">الرمز</TableHead><TableHead className="text-right">النوع</TableHead><TableHead className="text-right">الاسم</TableHead>
                  <TableHead className="text-right">سياسة الإرجاع</TableHead><TableHead className="text-right">المدة</TableHead>
                  <TableHead className="text-right">المتطلبات</TableHead><TableHead className="text-right">الإدارة</TableHead><TableHead className="text-right">إجراءات</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {filtered.length === 0 && (
                    <TableRow><TableCell colSpan={9} className="text-center py-10 text-muted-foreground">لا توجد نتائج</TableCell></TableRow>
                  )}
                  {filtered.map((d, i) => (
                    <motion.tr
                      key={d.id}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.03 }}
                      className="border-b transition-colors hover:bg-muted/50 cursor-pointer"
                      onClick={() => setDetailItem(d)}
                    >
                      <TableCell onClick={e => e.stopPropagation()}>
                        <input type="checkbox" checked={selectedIds.includes(d.id)} onChange={() => toggleSelect(d.id)} className="rounded" />
                      </TableCell>
                      <TableCell className="font-mono text-primary text-xs">{d.id}</TableCell>
                      <TableCell><Badge variant="outline" className="text-[10px]">{d.type}</Badge></TableCell>
                      <TableCell className="font-medium text-sm">{d.name}</TableCell>
                      <TableCell className="text-xs max-w-[150px] truncate">{d.returnPolicy}</TableCell>
                      <TableCell className="text-xs">{d.maxDuration}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          {d.requiresApproval && <Badge className="bg-warning/15 text-warning text-[9px] px-1.5">اعتماد</Badge>}
                          {d.inspectionRequired && <Badge className="bg-primary/15 text-primary text-[9px] px-1.5">فحص</Badge>}
                          {d.insuranceRequired && <Badge className="bg-success/15 text-success text-[9px] px-1.5">تأمين</Badge>}
                        </div>
                      </TableCell>
                      <TableCell className="text-[11px]">{d.responsibleDept || "—"}</TableCell>
                      <TableCell>
                        <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                          <RowActionsMenu
                            onView={() => setDetailItem(d)}
                            onEdit={() => { setEditItem(d); setFormOpen(true) }}
                            onPrint={() => printDefinition(d)}
                            onDelete={() => setDeleteId(d.id)}
                            extraActions={[
                              { label: "نسخ", icon: <Copy className="h-3.5 w-3.5" />, onClick: () => handleDuplicate(d) }
                            ]}
                          />
                        </div>
                      </TableCell>
                    </motion.tr>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      {/* Detail Sheet with Tabs */}
      <Sheet open={!!detailItem} onOpenChange={() => setDetailItem(null)}>
        <SheetContent side="left" className="w-[450px] overflow-y-auto">
          {detailItem && (
            <>
              <SheetHeader><SheetTitle className="text-right">تفاصيل النوع — {detailItem.id}</SheetTitle></SheetHeader>
               <Tabs value={detailTab} onValueChange={setDetailTab} className="mt-4">
                 <FormTabs
                   tabs={[
                     { id: "info", label: "المعلومات", icon: FileText },
                     { id: "policy", label: "السياسات", icon: Shield },
                     { id: "classification", label: "التصنيف", icon: Tag },
                   ]}
                   activeTab={detailTab}
                   onTabChange={setDetailTab}
                 />

                <TabsContent value="info" className="space-y-3 mt-3">
                  <Badge variant="outline">{detailItem.type}</Badge>
                  <Separator />
                  <div><p className="text-[10px] text-muted-foreground">الاسم</p><p className="text-sm font-medium">{detailItem.name}</p></div>
                  <div><p className="text-[10px] text-muted-foreground">الوصف</p><p className="text-sm">{detailItem.description}</p></div>
                  {detailItem.responsibleDept && (
                    <div className="flex items-start gap-3"><Building2 className="h-4 w-4 text-muted-foreground mt-0.5" /><div><p className="text-[10px] text-muted-foreground">الإدارة المسؤولة</p><p className="text-sm font-medium">{detailItem.responsibleDept}</p></div></div>
                  )}
                </TabsContent>

                <TabsContent value="policy" className="space-y-3 mt-3">
                  <div className="flex items-start gap-3"><Clock className="h-4 w-4 text-muted-foreground mt-0.5" /><div><p className="text-[10px] text-muted-foreground">المدة القصوى</p><p className="text-sm font-medium">{detailItem.maxDuration}</p></div></div>
                  <div className="flex items-start gap-3"><FileText className="h-4 w-4 text-muted-foreground mt-0.5" /><div><p className="text-[10px] text-muted-foreground">سياسة الإرجاع</p><p className="text-sm">{detailItem.returnPolicy}</p></div></div>
                  <Separator />
                  <div className="grid grid-cols-2 gap-3">
                    <Card className="border"><CardContent className="p-3 text-center"><p className="text-[10px] text-muted-foreground">اعتماد</p><p className={`text-sm font-bold ${detailItem.requiresApproval ? "text-warning" : "text-muted-foreground"}`}>{detailItem.requiresApproval ? "مطلوب" : "غير مطلوب"}</p></CardContent></Card>
                    <Card className="border"><CardContent className="p-3 text-center"><p className="text-[10px] text-muted-foreground">فحص</p><p className={`text-sm font-bold ${detailItem.inspectionRequired ? "text-primary" : "text-muted-foreground"}`}>{detailItem.inspectionRequired ? "مطلوب" : "غير مطلوب"}</p></CardContent></Card>
                    <Card className="border"><CardContent className="p-3 text-center"><p className="text-[10px] text-muted-foreground">تأمين</p><p className={`text-sm font-bold ${detailItem.insuranceRequired ? "text-success" : "text-muted-foreground"}`}>{detailItem.insuranceRequired ? "مطلوب" : "غير مطلوب"}</p></CardContent></Card>
                    <Card className="border"><CardContent className="p-3 text-center"><p className="text-[10px] text-muted-foreground">صيانة</p><p className={`text-sm font-bold ${detailItem.maintenanceCycle ? "text-primary" : "text-muted-foreground"}`}>{detailItem.maintenanceCycle || "—"}</p></CardContent></Card>
                  </div>
                </TabsContent>

                <TabsContent value="classification" className="space-y-3 mt-3">
                  {detailItem.depreciationCategory ? (
                    <div className="flex items-start gap-3"><Tag className="h-4 w-4 text-muted-foreground mt-0.5" /><div><p className="text-[10px] text-muted-foreground">فئة الإهلاك</p><p className="text-sm font-medium">{detailItem.depreciationCategory}</p></div></div>
                  ) : <p className="text-xs text-muted-foreground">لم يتم تحديد فئة إهلاك</p>}
                  {detailItem.maintenanceCycle && (
                    <div className="flex items-start gap-3"><Wrench className="h-4 w-4 text-muted-foreground mt-0.5" /><div><p className="text-[10px] text-muted-foreground">دورة الصيانة</p><p className="text-sm font-medium">{detailItem.maintenanceCycle}</p></div></div>
                  )}

                  {/* Workflow Map */}
                  <Separator />
                  <p className="text-xs font-medium">مسار العمل</p>
                  <div className="space-y-2">
                    {["تعريف النوع", "تحديد السياسات", "ربط التصنيف", "اعتماد", "تفعيل"].map((s, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <div className="h-6 w-6 rounded-full bg-primary/15 text-primary flex items-center justify-center text-[10px] font-bold">{i + 1}</div>
                        <div className="flex-1 h-0.5 bg-primary/20 rounded" />
                        <span className="text-[10px] text-muted-foreground">{s}</span>
                      </div>
                    ))}
                  </div>
                </TabsContent>
              </Tabs>

              <Separator className="my-4" />
              <div className="space-y-2">
                <Button className="w-full gap-2" variant="outline" onClick={() => printDefinition(detailItem)}>
                  <Printer className="h-4 w-4" /> طباعة بطاقة التعريف
                </Button>
                <Button className="w-full gap-2" variant="outline" onClick={() => { setEditItem(detailItem); setFormOpen(true); setDetailItem(null) }}>
                  <Pencil className="h-4 w-4" /> تعديل
                </Button>
                <Button className="w-full gap-2" variant="destructive" onClick={() => { setDeleteId(detailItem.id); setDetailItem(null) }}>
                  <Trash2 className="h-4 w-4" /> حذف
                </Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <CustodyDefinitionFormDialog open={formOpen} onOpenChange={setFormOpen} onSave={handleSave} editItem={editItem} />
      <ConfirmDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)} title="حذف نوع العهدة" description="هل أنت متأكد؟ لا يمكن التراجع." onConfirm={handleDelete} />
      <CustodyAIPanel context={`أنواع العهد المسجلة: ${items.map(d => `${d.name} (${d.type}) - سياسة: ${d.returnPolicy} - مدة: ${d.maxDuration} - اعتماد: ${d.requiresApproval ? "نعم" : "لا"} - فحص: ${d.inspectionRequired ? "نعم" : "لا"} - تأمين: ${d.insuranceRequired ? "نعم" : "لا"} - صيانة: ${d.maintenanceCycle || "لا"} - إهلاك: ${d.depreciationCategory || "لا"}`).join(" | ")}`} />
        <PageAIAnalysisPanel title="تحليلات تعريف العهد" actions={aiActions} buildContext={buildContext} />
      </Layout>
  )
}
