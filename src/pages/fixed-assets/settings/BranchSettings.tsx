import { useState, useMemo } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "@/components/ui/sonner"
import { StatCard } from "@/components/StatCard"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { BranchFormDialog } from "@/components/branch-settings/BranchFormDialog"
import { BranchDetailsDialog } from "@/components/branch-settings/BranchDetailsDialog"
import { useSettingBranches } from "@/hooks/useSettingBranches"
import { Branch, BranchFormData, statusColors, branchTypeColors } from "@/components/branch-settings/types"
import {
  Building, Plus, Pencil, Trash2, Search, Eye, Users, Package,
  CheckCircle2, XCircle, FileDown, MapPin, DollarSign, Lightbulb, TrendingUp} from "lucide-react"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

// Convert DB row to UI Branch
function toBranch(row: any): Branch {
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    city: row.city,
    address: row.address || "",
    manager: row.manager || "",
    phone: row.phone || "",
    email: row.email || "",
    fax: row.fax || "",
    postalCode: row.postal_code || "",
    latitude: row.latitude || "",
    longitude: row.longitude || "",
    type: row.type as any,
    status: row.status as any,
    employeeCount: row.employee_count || 0,
    assetCount: row.asset_count || 0,
    openingDate: row.opening_date || "",
    workingHours: row.working_hours || "",
    notes: row.notes || "",
    createdAt: row.created_at?.split("T")[0] || "",
    documents: [],
  }
}

export default function BranchSettings() {
  const { branches: rawBranches, isLoading, addBranch, updateBranch, deleteBranch } = useSettingBranches()
  const branches = useMemo(() => rawBranches.map(toBranch), [rawBranches])
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [typeFilter, setTypeFilter] = useState<string>("all")

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<"add" | "edit">("add")
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deletingBranch, setDeletingBranch] = useState<Branch | null>(null)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [selectedBranch, setSelectedBranch] = useState<Branch | null>(null)

  const filtered = branches.filter(b => {
    const matchSearch = b.name.includes(search) || b.code.includes(search) || b.city.includes(search) || b.id.includes(search)
    const matchStatus = statusFilter === "all" || b.status === statusFilter
    const matchType = typeFilter === "all" || b.type === typeFilter
    return matchSearch && matchStatus && matchType
  })

  const activeCount = branches.filter(b => b.status === "نشط").length
  const inactiveCount = branches.filter(b => b.status === "غير نشط").length
  const totalEmployees = branches.reduce((s, b) => s + b.employeeCount, 0)
  const totalAssets = branches.reduce((s, b) => s + b.assetCount, 0)
  const uniqueTypes = [...new Set(branches.map(b => b.type))]

  const handleAdd = async (data: BranchFormData) => {
    await addBranch({
      name: data.name, code: data.code, city: data.city, address: data.address,
      manager: data.manager, phone: data.phone, email: data.email, fax: data.fax,
      postal_code: data.postalCode, latitude: data.latitude, longitude: data.longitude,
      type: data.type, status: data.status, employee_count: data.employeeCount,
      asset_count: 0, opening_date: data.openingDate, working_hours: data.workingHours, notes: data.notes,
    })
    setFormOpen(false)
  }

  const handleEdit = async (data: BranchFormData) => {
    if (!editingBranch) return
    await updateBranch({
      id: editingBranch.id, name: data.name, code: data.code, city: data.city, address: data.address,
      manager: data.manager, phone: data.phone, email: data.email, fax: data.fax,
      postal_code: data.postalCode, latitude: data.latitude, longitude: data.longitude,
      type: data.type, status: data.status, employee_count: data.employeeCount,
      opening_date: data.openingDate, working_hours: data.workingHours, notes: data.notes,
    })
    setFormOpen(false)
    setEditingBranch(null)
  }

  const handleDelete = async () => {
    if (!deletingBranch) return
    await deleteBranch(deletingBranch.id)
    setDeleteOpen(false)
    setDeletingBranch(null)
  }

  const openEdit = (branch: Branch) => { setEditingBranch(branch); setFormMode("edit"); setFormOpen(true) }
  const openDelete = (branch: Branch) => { setDeletingBranch(branch); setDeleteOpen(true) }
  const openDetails = (branch: Branch) => { setSelectedBranch(branch); setDetailsOpen(true) }

  const exportCSV = () => {
    const headers = ["الكود", "الرمز", "الاسم", "النوع", "المدينة", "المدير", "الهاتف", "الموظفين", "الأصول", "الحالة"]
    const rows = branches.map(b => [b.id, b.code, b.name, b.type, b.city, b.manager, b.phone, b.employeeCount, b.assetCount, b.status])
    const csv = [headers.join(","), ...rows.map(r => r.join(","))].join("\n")
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url; a.download = `branches_${new Date().toISOString().split("T")[0]}.csv`; a.click()
    URL.revokeObjectURL(url)
    toast.success("تم تصدير البيانات بنجاح")
  }

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل شامل", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً للأصول الثابتة مع مؤشرات الأداء" },
    { id: "valuation", label: "تقييم مالي", icon: DollarSign, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل القيم المالية والإهلاك وقدم توصيات" },
    { id: "optimization", label: "توصيات تحسين", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات لتحسين إدارة الأصول" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات BranchSettings الذكية`



  return (
    <Layout title="إعدادات الفروع" subtitle="إدارة الفروع والمقرات والمستودعات">
      <div className="space-y-5" dir="rtl">
        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard title="إجمالي الفروع" value={branches.length} icon={Building} variant="blue" />
          <StatCard title="فروع نشطة" value={activeCount} icon={CheckCircle2} variant="green" />
          <StatCard title="فروع غير نشطة" value={inactiveCount} icon={XCircle} variant="yellow" />
          <StatCard title="إجمالي الموظفين" value={totalEmployees} icon={Users} variant="peach" />
          <StatCard title="إجمالي الأصول" value={totalAssets} icon={Package} variant="info" />
        </div>

        {/* Toolbar */}
        <div className="grid grid-cols-[1fr_auto] items-center gap-3">
          <div className="grid grid-flow-col auto-cols-max items-center gap-3">
            <div className="relative w-72">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="بحث بالاسم أو الرمز أو المدينة..." value={search} onChange={e => setSearch(e.target.value)} className="pr-10" />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-36"><SelectValue placeholder="الحالة" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الحالات</SelectItem>
                <SelectItem value="نشط">نشط</SelectItem>
                <SelectItem value="غير نشط">غير نشط</SelectItem>
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-40"><SelectValue placeholder="النوع" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الأنواع</SelectItem>
                {uniqueTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-flow-col auto-cols-max gap-2">
            <Button variant="outline" onClick={exportCSV}><FileDown className="h-4 w-4 ml-1" /> تصدير</Button>
            <Button onClick={() => { setFormMode("add"); setEditingBranch(null); setFormOpen(true) }}>
              <Plus className="h-4 w-4 ml-1" /> إضافة فرع
            </Button>
          </div>
        </div>

        {/* Table */}
        <Card className="shadow-elegant">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">الكود</TableHead>
                  <TableHead className="text-right">اسم الفرع</TableHead>
                  <TableHead className="text-right">النوع</TableHead>
                  <TableHead className="text-right">المدينة</TableHead>
                  <TableHead className="text-right">المدير</TableHead>
                  <TableHead className="text-right">الموظفين</TableHead>
                  <TableHead className="text-right">الأصول</TableHead>
                  <TableHead className="text-right">الحالة</TableHead>
                  <TableHead className="text-right w-[120px]">إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-10 text-muted-foreground">
                      <Building className="h-10 w-10 mx-auto mb-2 opacity-30" />
                      <p>لا توجد نتائج</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map(b => (
                    <TableRow key={b.id} className="cursor-pointer" onClick={() => openDetails(b)}>
                      <TableCell className="font-mono text-primary text-xs">{b.id}</TableCell>
                      <TableCell>
                        <div className="font-medium text-sm">{b.name}</div>
                        <div className="text-xs text-muted-foreground">{b.code}</div>
                      </TableCell>
                      <TableCell><Badge variant="outline" className={branchTypeColors[b.type]}>{b.type}</Badge></TableCell>
                      <TableCell className="text-sm">{b.city}</TableCell>
                      <TableCell className="text-sm">{b.manager}</TableCell>
                      <TableCell className="text-sm font-medium">{b.employeeCount}</TableCell>
                      <TableCell><Badge variant="outline">{b.assetCount}</Badge></TableCell>
                      <TableCell><Badge variant="outline" className={statusColors[b.status]}>{b.status}</Badge></TableCell>
                      <TableCell onClick={e => e.stopPropagation()}>
                        <RowActionsMenu
                          onView={() => openDetails(b)}
                          onEdit={() => openEdit(b)}
                          onDelete={() => openDelete(b)}
                        />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <p className="text-xs text-muted-foreground text-center">عرض {filtered.length} من {branches.length} فرع</p>
      
        <PageAIAnalysisPanel title="تحليلات BranchSettings الذكية" actions={aiActions} buildContext={buildContext} />
</div>

      <BranchFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        onSubmit={formMode === "add" ? handleAdd : handleEdit}
        initialData={editingBranch ? {
          name: editingBranch.name, code: editingBranch.code, city: editingBranch.city,
          address: editingBranch.address, manager: editingBranch.manager, phone: editingBranch.phone,
          email: editingBranch.email, fax: editingBranch.fax, postalCode: editingBranch.postalCode,
          latitude: editingBranch.latitude, longitude: editingBranch.longitude, type: editingBranch.type,
          status: editingBranch.status, employeeCount: editingBranch.employeeCount,
          openingDate: editingBranch.openingDate, workingHours: editingBranch.workingHours, notes: editingBranch.notes,
          facilityLocation: editingBranch.facilityLocation,
          documents: editingBranch.documents || [],
        } : undefined}
        mode={formMode}
      />

      <BranchDetailsDialog open={detailsOpen} onOpenChange={setDetailsOpen} branch={selectedBranch} />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onConfirm={handleDelete}
        title="حذف الفرع"
        description={`هل أنت متأكد من حذف الفرع "${deletingBranch?.name}"؟ سيتم حذف جميع البيانات المرتبطة.`}
        confirmText="حذف"
        cancelText="إلغاء"
        variant="danger"
      />
      </Layout>
  )
}
