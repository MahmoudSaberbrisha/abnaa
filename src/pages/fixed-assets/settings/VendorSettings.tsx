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
import { VendorFormDialog } from "@/components/vendor-settings/VendorFormDialog"
import { VendorEvaluationDialog } from "@/components/vendor-settings/VendorEvaluationDialog"
import { VendorDetailsDialog } from "@/components/vendor-settings/VendorDetailsDialog"
import { useSettingVendors } from "@/hooks/useSettingVendors"
import { Vendor, VendorFormData, VendorEvaluation, statusColors, qualificationStatusColors } from "@/components/vendor-settings/types"
import {
  Truck, Plus, Pencil, Trash2, Search, Star, Eye, ClipboardCheck,
  CheckCircle2, AlertTriangle, DollarSign, FileDown,
} from "lucide-react"
import { cn } from "@/lib/utils"

function toVendor(row: any, evals: any[]): Vendor {
  return {
    id: row.id,
    name: row.name,
    type: row.type || "",
    phone: row.phone || "",
    email: row.email || "",
    address: row.address || "",
    city: row.city || "",
    rating: Number(row.rating) || 0,
    status: row.status as any,
    qualificationStatus: row.qualification_status as any,
    specialization: row.specialization || "",
    taxNumber: row.tax_number || "",
    crNumber: row.cr_number || "",
    contactPerson: row.contact_person || "",
    contactPhone: row.contact_phone || "",
    bankName: row.bank_name || "",
    iban: row.iban || "",
    contractStart: row.contract_start || "",
    contractEnd: row.contract_end || "",
    paymentTerms: row.payment_terms || "",
    notes: row.notes || "",
    createdAt: row.created_at?.split("T")[0] || "",
    totalOrders: row.total_orders || 0,
    totalAmount: Number(row.total_amount) || 0,
    evaluations: evals.filter(e => e.vendor_id === row.id).map(e => ({
      id: e.id,
      date: e.date,
      qualityScore: Number(e.quality_score),
      deliveryScore: Number(e.delivery_score),
      priceScore: Number(e.price_score),
      communicationScore: Number(e.communication_score),
      overallScore: Number(e.overall_score),
      evaluator: e.evaluator || "",
      notes: e.notes || "",
    })),
  }
}

function RatingStars({ rating }: { rating: number }) {
  return (
    <div className="grid grid-flow-col auto-cols-max items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <Star key={i} className={cn("h-3.5 w-3.5", i <= Math.round(rating) ? "fill-warning text-warning" : "text-muted-foreground/30")} />
      ))}
      <span className="text-xs text-muted-foreground mr-1">({rating})</span>
    </div>
  )
}

export default function VendorSettings() {
  const { vendors: rawVendors, evaluations, isLoading, addVendor, updateVendor, deleteVendor, addEvaluation } = useSettingVendors()
  const vendors = useMemo(() => rawVendors.map(v => toVendor(v, evaluations)), [rawVendors, evaluations])
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [typeFilter, setTypeFilter] = useState<string>("all")

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<"add" | "edit">("add")
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deletingVendor, setDeletingVendor] = useState<Vendor | null>(null)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null)
  const [evalOpen, setEvalOpen] = useState(false)
  const [evalVendor, setEvalVendor] = useState<Vendor | null>(null)

  const filtered = vendors.filter(v => {
    const matchSearch = v.name.includes(search) || v.specialization.includes(search) || v.id.includes(search)
    const matchStatus = statusFilter === "all" || v.status === statusFilter
    const matchType = typeFilter === "all" || v.type === typeFilter
    return matchSearch && matchStatus && matchType
  })

  const activeCount = vendors.filter(v => v.status === "نشط").length
  const suspendedCount = vendors.filter(v => v.status === "معلق").length
  const avgRating = vendors.length > 0 ? +(vendors.reduce((s, v) => s + v.rating, 0) / vendors.length).toFixed(1) : 0
  const totalAmount = vendors.reduce((s, v) => s + v.totalAmount, 0)
  const uniqueTypes = [...new Set(vendors.map(v => v.type))]

  const handleAdd = async (data: VendorFormData) => {
    await addVendor({
      name: data.name, type: data.type, phone: data.phone, email: data.email,
      address: data.address, city: data.city, status: data.status,
      qualification_status: data.qualificationStatus, specialization: data.specialization,
      tax_number: data.taxNumber, cr_number: data.crNumber,
      contact_person: data.contactPerson, contact_phone: data.contactPhone,
      bank_name: data.bankName, iban: data.iban,
      contract_start: data.contractStart, contract_end: data.contractEnd,
      payment_terms: data.paymentTerms, notes: data.notes,
    })
    setFormOpen(false)
  }

  const handleEdit = async (data: VendorFormData) => {
    if (!editingVendor) return
    await updateVendor({
      id: editingVendor.id, name: data.name, type: data.type, phone: data.phone, email: data.email,
      address: data.address, city: data.city, status: data.status,
      qualification_status: data.qualificationStatus, specialization: data.specialization,
      tax_number: data.taxNumber, cr_number: data.crNumber,
      contact_person: data.contactPerson, contact_phone: data.contactPhone,
      bank_name: data.bankName, iban: data.iban,
      contract_start: data.contractStart, contract_end: data.contractEnd,
      payment_terms: data.paymentTerms, notes: data.notes,
    })
    setFormOpen(false)
    setEditingVendor(null)
  }

  const handleDelete = async () => {
    if (!deletingVendor) return
    await deleteVendor(deletingVendor.id)
    setDeleteOpen(false)
    setDeletingVendor(null)
  }

  const handleEvaluation = async (vendorId: string, evaluation: VendorEvaluation) => {
    await addEvaluation({
      vendor_id: vendorId,
      date: evaluation.date,
      quality_score: evaluation.qualityScore,
      delivery_score: evaluation.deliveryScore,
      price_score: evaluation.priceScore,
      communication_score: evaluation.communicationScore,
      overall_score: evaluation.overallScore,
      evaluator: evaluation.evaluator,
      notes: evaluation.notes,
    })
    setEvalOpen(false)
    setEvalVendor(null)
  }

  const openEdit = (vendor: Vendor) => {
    setEditingVendor(vendor)
    setFormMode("edit")
    setFormOpen(true)
  }

  const openDelete = (vendor: Vendor) => {
    setDeletingVendor(vendor)
    setDeleteOpen(true)
  }

  const openDetails = (vendor: Vendor) => {
    setSelectedVendor(vendor)
    setDetailsOpen(true)
  }

  const openEval = (vendor: Vendor) => {
    setEvalVendor(vendor)
    setEvalOpen(true)
  }

  const exportCSV = () => {
    const headers = ["الكود", "الاسم", "النوع", "التخصص", "الهاتف", "البريد", "المدينة", "التقييم", "الحالة"]
    const rows = vendors.map(v => [v.id, v.name, v.type, v.specialization, v.phone, v.email, v.city, v.rating, v.status])
    const csv = [headers.join(","), ...rows.map(r => r.join(","))].join("\n")
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `vendors_${new Date().toISOString().split("T")[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success("تم تصدير البيانات بنجاح")
  }

  return (
    <Layout title="إعدادات الموردين" subtitle="إدارة بيانات الموردين والتقييمات والعقود">
      <div className="space-y-5" dir="rtl">
        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard title="إجمالي الموردين" value={vendors.length} icon={Truck} variant="blue" />
          <StatCard title="موردون نشطون" value={activeCount} icon={CheckCircle2} variant="green" />
          <StatCard title="موردون معلقون" value={suspendedCount} icon={AlertTriangle} variant="yellow" />
          <StatCard title="متوسط التقييم" value={avgRating} icon={Star} variant="peach" />
          <StatCard title="إجمالي التعاملات" value={`${(totalAmount / 1000000).toFixed(1)}M`} icon={DollarSign} variant="info" />
        </div>

        {/* Toolbar */}
        <div className="grid grid-cols-[1fr_auto] items-center gap-3">
          <div className="grid grid-flow-col auto-cols-max items-center gap-3">
            <div className="relative w-72">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="بحث بالاسم أو الكود أو التخصص..." value={search} onChange={e => setSearch(e.target.value)} className="pr-10" />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-36">
                <SelectValue placeholder="الحالة" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الحالات</SelectItem>
                <SelectItem value="نشط">نشط</SelectItem>
                <SelectItem value="معلق">معلق</SelectItem>
                <SelectItem value="غير نشط">غير نشط</SelectItem>
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="النوع" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الأنواع</SelectItem>
                {uniqueTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-flow-col auto-cols-max gap-2">
            <Button variant="outline" onClick={exportCSV}>
              <FileDown className="h-4 w-4 ml-1" /> تصدير
            </Button>
            <Button onClick={() => { setFormMode("add"); setEditingVendor(null); setFormOpen(true) }}>
              <Plus className="h-4 w-4 ml-1" /> إضافة مورد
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
                  <TableHead className="text-right">اسم المورد</TableHead>
                  <TableHead className="text-right">التخصص</TableHead>
                  <TableHead className="text-right">المدينة</TableHead>
                  <TableHead className="text-right">المسؤول</TableHead>
                  <TableHead className="text-right">التقييم</TableHead>
                  <TableHead className="text-right">الطلبات</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                      <TableHead className="text-right">التأهيل</TableHead>
                      <TableHead className="text-right w-[140px]">إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center py-10 text-muted-foreground">
                      <Truck className="h-10 w-10 mx-auto mb-2 opacity-30" />
                      <p>لا توجد نتائج</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map(v => (
                    <TableRow key={v.id} className="cursor-pointer" onClick={() => openDetails(v)}>
                      <TableCell className="font-mono text-primary text-xs">{v.id}</TableCell>
                      <TableCell>
                        <div className="font-medium text-sm">{v.name}</div>
                        <div className="text-xs text-muted-foreground">{v.type}</div>
                      </TableCell>
                      <TableCell className="text-sm">{v.specialization}</TableCell>
                      <TableCell className="text-sm">{v.city}</TableCell>
                      <TableCell className="text-sm">{v.contactPerson}</TableCell>
                      <TableCell><RatingStars rating={v.rating} /></TableCell>
                      <TableCell className="text-sm font-medium">{v.totalOrders}</TableCell>
                      <TableCell><Badge variant="outline" className={statusColors[v.status]}>{v.status}</Badge></TableCell>
                      <TableCell><Badge variant="outline" className={qualificationStatusColors[v.qualificationStatus] || ""}>{v.qualificationStatus}</Badge></TableCell>
                        <TableCell onClick={e => e.stopPropagation()}>
                          <RowActionsMenu
                            onView={() => openDetails(v)}
                            onEdit={() => openEdit(v)}
                            onDelete={() => openDelete(v)}
                            extraActions={[
                              { label: "تقييم", icon: <ClipboardCheck className="h-3.5 w-3.5" />, onClick: () => openEval(v) }
                            ]}
                          />
                        </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Results count */}
        <p className="text-xs text-muted-foreground text-center">
          عرض {filtered.length} من {vendors.length} مورد
        </p>
      </div>

      {/* Dialogs */}
      <VendorFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        onSubmit={formMode === "add" ? handleAdd : handleEdit}
        initialData={editingVendor ? {
          name: editingVendor.name, type: editingVendor.type, phone: editingVendor.phone,
          email: editingVendor.email, address: editingVendor.address, city: editingVendor.city,
          status: editingVendor.status, qualificationStatus: editingVendor.qualificationStatus,
          specialization: editingVendor.specialization,
          taxNumber: editingVendor.taxNumber, crNumber: editingVendor.crNumber,
          contactPerson: editingVendor.contactPerson, contactPhone: editingVendor.contactPhone,
          bankName: editingVendor.bankName, iban: editingVendor.iban,
          contractStart: editingVendor.contractStart, contractEnd: editingVendor.contractEnd,
          paymentTerms: editingVendor.paymentTerms, notes: editingVendor.notes, documents: editingVendor.documents || [],
        } : undefined}
        mode={formMode}
      />

      <VendorDetailsDialog
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
        vendor={selectedVendor}
      />

      <VendorEvaluationDialog
        open={evalOpen}
        onOpenChange={setEvalOpen}
        vendor={evalVendor}
        onSubmit={handleEvaluation}
      />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onConfirm={handleDelete}
        title="حذف المورد"
        description={`هل أنت متأكد من حذف المورد "${deletingVendor?.name}"؟ لا يمكن التراجع عن هذا الإجراء.`}
        confirmText="حذف"
        cancelText="إلغاء"
        variant="danger"
      />
    </Layout>
  )
}
