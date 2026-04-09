import { useState, useMemo, useCallback } from "react"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { Layout } from "@/components/Layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from "@/components/ui/table"
import { 
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select"
import { Plus, Search, Filter, Edit, Trash2, QrCode, Eye, Download, X, Brain, ChevronLeft, ChevronRight, Sparkles, CheckSquare, Tag, ChevronDown, ChevronUp, Layers, Copy, PackagePlus, ArrowUpDown, ArrowUp, ArrowDown, Paperclip, DollarSign, Lightbulb, TrendingUp } from "lucide-react"
import { Separator } from "@/components/ui/separator"
import { toast } from "@/components/ui/sonner"
import { 
  getStatusColor, formatCurrency, categories, departments, locations, mapDbAssetToUi, type Asset, type AssetSubUnit 
} from "@/utils/assetHelpers"
import { useAssets } from "@/hooks/useAssetsData"
import { StatCard } from "@/components/StatCard"
import { Package, AlertTriangle, Wrench } from "lucide-react"
import { AddAssetDialog } from "@/components/AddAssetDialog"
import { EditAssetDialog } from "@/components/EditAssetDialog"
import { AssetDetailSheet } from "@/components/fixed-assets/AssetDetailSheet"
import { AIInsightsPanel } from "@/components/fixed-assets/AIInsightsPanel"
import { AddQuantityDialog } from "@/components/fixed-assets/AddQuantityDialog"
import { SubUnitAttachmentsDialog, SubUnitAttachment } from "@/components/fixed-assets/SubUnitAttachmentsDialog"
import { exportAssetsCsv } from "@/utils/exportCsv"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

const PAGE_SIZE = 10

type SortField = "id" | "name" | "category" | "currentValue" | "status" | "quantity"
type SortDir = "asc" | "desc"

export default function AssetRegister() {
  const { data: dbAssets = [] } = useAssets()
  const mappedAssets = useMemo(() => dbAssets.map(a => mapDbAssetToUi(a as unknown as Record<string, unknown>)), [dbAssets])
  const [assets, setAssets] = useState<Asset[]>([])
  
  // Sync DB data into local state
  useMemo(() => { if (mappedAssets.length > 0) setAssets(mappedAssets) }, [mappedAssets])
  const [searchQuery, setSearchQuery] = useState("")
  const [filterCategory, setFilterCategory] = useState("")
  const [filterStatus, setFilterStatus] = useState("")
  const [filterDepartment, setFilterDepartment] = useState("")
  const [selectedAssets, setSelectedAssets] = useState<string[]>([])
  const [showFilters, setShowFilters] = useState(false)
  const [showAI, setShowAI] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [sortField, setSortField] = useState<SortField | null>(null)
  const [sortDir, setSortDir] = useState<SortDir>("asc")

  // Dialogs
  const [addOpen, setAddOpen] = useState(false)
  const [editAsset, setEditAsset] = useState<Asset | null>(null)
  const [detailAsset, setDetailAsset] = useState<Asset | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [expandedAssets, setExpandedAssets] = useState<Set<string>>(new Set())
  const [editingUnit, setEditingUnit] = useState<string | null>(null)
  const [addQuantityAsset, setAddQuantityAsset] = useState<Asset | null>(null)
  
  // Sub-unit delete confirmation
  const [deleteSubUnit, setDeleteSubUnit] = useState<{ assetId: string; unitId: string } | null>(null)

  // Sub-unit attachments
  const [subUnitAttachments, setSubUnitAttachments] = useState<Record<string, SubUnitAttachment[]>>({})
  const [attachmentUnit, setAttachmentUnit] = useState<{ unitId: string; assetName: string } | null>(null)

  const handleAddQuantity = useCallback((assetId: string, newUnits: AssetSubUnit[]) => {
    setAssets(prev => prev.map(a => {
      if (a.id !== assetId) return a
      const existing = a.subUnits || []
      return { ...a, subUnits: [...existing, ...newUnits], quantity: (a.quantity || existing.length) + newUnits.length }
    }))
    setExpandedAssets(prev => new Set(prev).add(assetId))
  }, [])

  const handleSubUnitUpdate = useCallback((assetId: string, unitId: string, field: keyof AssetSubUnit, value: string) => {
    setAssets(prev => prev.map(a => {
      if (a.id !== assetId || !a.subUnits) return a
      return { ...a, subUnits: a.subUnits.map(u => u.unitId === unitId ? { ...u, [field]: value } : u) }
    }))
  }, [])

  const saveSubUnit = useCallback(() => {
    setEditingUnit(null)
    toast.success("تم تحديث بيانات الوحدة")
  }, [])

  const confirmDeleteSubUnit = useCallback(() => {
    if (!deleteSubUnit) return
    const { assetId, unitId } = deleteSubUnit
    setAssets(prev => prev.map(a => {
      if (a.id !== assetId || !a.subUnits) return a
      const filtered = a.subUnits.filter(u => u.unitId !== unitId)
      return { ...a, subUnits: filtered, quantity: filtered.length || undefined }
    }))
    toast.success("تم حذف الوحدة الفرعية")
    setDeleteSubUnit(null)
  }, [deleteSubUnit])

  const handleDuplicate = (asset: Asset) => {
    const newId = `AST-${Date.now().toString().slice(-6)}`
    const clone: Asset = {
      ...asset,
      id: newId,
      serialNumber: "",
      barcode: `490${Date.now().toString().slice(-10)}`,
      createdAt: new Date().toISOString().split("T")[0],
      subUnits: undefined,
      quantity: undefined,
    }
    setAssets(prev => [clone, ...prev])
    setEditAsset(clone)
    toast.success(`تم نسخ الأصل "${asset.name}" — عدّل الرقم التسلسلي`)
  }

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      if (sortDir === "asc") setSortDir("desc")
      else { setSortField(null); setSortDir("asc") }
    } else {
      setSortField(field)
      setSortDir("asc")
    }
  }

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) return <ArrowUpDown className="h-3 w-3 opacity-40" />
    return sortDir === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
  }

  const filteredAssets = useMemo(() => {
    let result = assets.filter(asset => {
      const matchSearch = !searchQuery || 
        asset.name.includes(searchQuery) ||
        asset.id.includes(searchQuery) ||
        asset.serialNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        asset.user.includes(searchQuery)
      const matchCategory = !filterCategory || asset.category === filterCategory
      const matchStatus = !filterStatus || asset.status === filterStatus
      const matchDept = !filterDepartment || asset.department === filterDepartment
      return matchSearch && matchCategory && matchStatus && matchDept
    })

    if (sortField) {
      result = [...result].sort((a, b) => {
        let valA: any, valB: any
        switch (sortField) {
          case "id": valA = a.id; valB = b.id; break
          case "name": valA = a.name; valB = b.name; break
          case "category": valA = a.category; valB = b.category; break
          case "currentValue": valA = a.currentValue; valB = b.currentValue; break
          case "status": valA = a.status; valB = b.status; break
          case "quantity": valA = a.subUnits?.length || 1; valB = b.subUnits?.length || 1; break
        }
        if (typeof valA === "number") return sortDir === "asc" ? valA - valB : valB - valA
        return sortDir === "asc" ? String(valA).localeCompare(String(valB), "ar") : String(valB).localeCompare(String(valA), "ar")
      })
    }

    return result
  }, [assets, searchQuery, filterCategory, filterStatus, filterDepartment, sortField, sortDir])

  // Pagination
  const totalPages = Math.ceil(filteredAssets.length / PAGE_SIZE)
  const paginatedAssets = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE
    return filteredAssets.slice(start, start + PAGE_SIZE)
  }, [filteredAssets, currentPage])

  // Reset page on filter change
  useMemo(() => { setCurrentPage(1) }, [searchQuery, filterCategory, filterStatus, filterDepartment])

  const stats = useMemo(() => ({
    total: assets.length,
    totalValue: assets.reduce((s, a) => s + a.currentValue, 0),
    maintenance: assets.filter(a => a.status === "صيانة").length,
    disabled: assets.filter(a => a.status === "معطل").length,
  }), [assets])

  const handleSelectAll = () => {
    setSelectedAssets(prev => 
      prev.length === paginatedAssets.length ? [] : paginatedAssets.map(a => a.id)
    )
  }

  const confirmDelete = () => {
    if (deleteId) {
      setAssets(prev => prev.filter(a => a.id !== deleteId))
      toast.success("تم حذف الأصل بنجاح")
      setDeleteId(null)
    }
  }

  const clearFilters = () => {
    setFilterCategory("")
    setFilterStatus("")
    setFilterDepartment("")
    setSearchQuery("")
  }

  const toggleExpanded = (assetId: string) => {
    setExpandedAssets(prev => {
      const next = new Set(prev)
      if (next.has(assetId)) next.delete(assetId)
      else next.add(assetId)
      return next
    })
  }

  const handleAddAsset = (newAssetData: any) => {
    const newAsset: Asset = {
      id: newAssetData.id || `AST-${Date.now().toString().slice(-6)}`,
      name: newAssetData.masterName || newAssetData.assetName || newAssetData.name || "",
      category: categories.find(c => c.includes(newAssetData.category)) || newAssetData.category || "أخرى",
      subCategory: newAssetData.subCategory || "",
      serialNumber: newAssetData.serialNumber || "",
      barcode: `490${Date.now().toString().slice(-10)}`,
      location: newAssetData.location || "",
      department: newAssetData.department || "",
      user: newAssetData.user || "",
      purchaseDate: newAssetData.purchaseDate || new Date().toISOString().split("T")[0],
      purchaseValue: Number(newAssetData.purchaseCost || newAssetData.purchaseValue) || 0,
      currentValue: Number(newAssetData.purchaseCost || newAssetData.purchaseValue) || 0,
      salvageValue: Math.round((Number(newAssetData.purchaseCost || newAssetData.purchaseValue) || 0) * 0.1),
      usefulLife: Number(newAssetData.productiveLife || newAssetData.defaultAge) || 5,
      depreciationMethod: "straight-line",
      depreciationRate: Number(newAssetData.depreciationRate) || 20,
      accumulatedDepreciation: 0,
      acquisitionType: "شراء",
      status: (newAssetData.status as Asset["status"]) || "نشط",
      condition: (newAssetData.condition as Asset["condition"]) || "ممتاز",
      lifecycleStage: "شراء",
      warrantyExpiry: "",
      lastMaintenanceDate: "",
      nextMaintenanceDate: "",
      manufacturer: newAssetData.manufacturer || "",
      model: newAssetData.model || "",
      invoiceNumber: newAssetData.invoiceNumber || "",
      supplier: "",
      notes: newAssetData.notes || "",
      createdAt: new Date().toISOString().split("T")[0],
      branch: newAssetData.branch || "المقر الرئيسي",
      costCenter: newAssetData.costCenter || "CC-ADM-001",
      quantity: newAssetData.quantity,
      subUnits: newAssetData.subUnits,
    }
    setAssets(prev => [newAsset, ...prev])
  }

  const handleEditSave = (updated: any) => {
    setAssets(prev => prev.map(a => a.id === updated.id ? { ...a, ...updated } : a))
  }

  const handleBulkStatusUpdate = (status: string) => {
    setAssets(prev => prev.map(a => selectedAssets.includes(a.id) ? { ...a, status: status as Asset["status"] } : a))
    toast.success(`تم تحديث حالة ${selectedAssets.length} أصل إلى "${status}"`)
    setSelectedAssets([])
  }

  const handleExport = () => {
    exportAssetsCsv(filteredAssets)
    toast.success(`تم تصدير ${filteredAssets.length} أصل إلى ملف CSV`)
  }

  const handleExportSelected = () => {
    const selected = assets.filter(a => selectedAssets.includes(a.id))
    exportAssetsCsv(selected, "assets-selected.csv")
    toast.success(`تم تصدير ${selected.length} أصل إلى ملف CSV`)
    setSelectedAssets([])
  }

  const handlePrintBarcode = (asset: Asset) => {
    const printWindow = window.open("", "_blank", "width=400,height=300")
    if (!printWindow) { toast.error("يرجى السماح بالنوافذ المنبثقة"); return }
    printWindow.document.write(`
      <html dir="rtl"><head><title>باركود - ${asset.id}</title>
      <style>body{font-family:monospace;text-align:center;padding:40px}
      .barcode{font-size:28px;letter-spacing:4px;margin:20px 0}
      .info{font-size:14px;margin:5px 0}
      @media print{button{display:none}}</style></head>
      <body>
        <p class="info"><strong>${asset.name}</strong></p>
        <p class="info">الكود: ${asset.id}</p>
        <div class="barcode">||||| ${asset.barcode} |||||</div>
        <p class="info">${asset.barcode}</p>
        <p class="info">الرقم التسلسلي: ${asset.serialNumber}</p>
        <button onclick="window.print()" style="margin-top:20px;padding:8px 24px;cursor:pointer">طباعة</button>
      </body></html>
    `)
    printWindow.document.close()
  }

  const handleSubUnitAttachmentUpdate = (unitId: string, attachments: SubUnitAttachment[]) => {
    setSubUnitAttachments(prev => ({ ...prev, [unitId]: attachments }))
  }

  const hasFilters = filterCategory || filterStatus || filterDepartment

  const SortableHead = ({ field, children }: { field: SortField; children: React.ReactNode }) => (
    <TableHead className="text-right">
      <button className="flex items-center gap-1 hover:text-foreground transition-colors" onClick={() => handleSort(field)}>
        {children}
        {getSortIcon(field)}
      </button>
    </TableHead>
  )

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل شامل", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً للأصول الثابتة مع مؤشرات الأداء" },
    { id: "valuation", label: "تقييم مالي", icon: DollarSign, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل القيم المالية والإهلاك وقدم توصيات" },
    { id: "optimization", label: "توصيات تحسين", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات لتحسين إدارة الأصول" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات سجل الأصول`



  return (
    <Layout title="سجل الأصول" subtitle="إدارة وعرض جميع الأصول الثابتة المسجلة">
      <div className="space-y-6">
        {/* الإحصائيات */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="إجمالي الأصول" value={stats.total} icon={Package} variant="blue" />
          <StatCard title="إجمالي القيمة الحالية" value={formatCurrency(stats.totalValue)} icon={DollarSign} variant="green" />
          <StatCard title="تحت الصيانة" value={stats.maintenance} icon={Wrench} variant="yellow" />
          <StatCard title="معطلة" value={stats.disabled} icon={AlertTriangle} variant="peach" />
        </div>

        {showAI && <AIInsightsPanel />}

        {/* شريط الأدوات */}
        <Card className="shadow-elegant">
          <CardContent className="p-4">
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap gap-3 items-center justify-between">
                <div className="relative flex-1 min-w-[250px] max-w-md">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
                  <Input placeholder="بحث بالاسم، الكود، الرقم التسلسلي..." className="pr-10" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
                </div>
                <div className="flex gap-2 flex-wrap">
                  <Button variant={showAI ? "default" : "outline"} size="sm" onClick={() => setShowAI(!showAI)}>
                    <Brain className="h-4 w-4 ml-1" /> تحليل ذكي
                    <Badge variant="secondary" className="mr-1 text-[9px] px-1 py-0"><Sparkles className="h-2.5 w-2.5" /></Badge>
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setShowFilters(!showFilters)}>
                    <Filter className="h-4 w-4 ml-1" /> تصفية
                  </Button>
                  {hasFilters && (
                    <Button variant="ghost" size="sm" onClick={clearFilters}>
                      <X className="h-4 w-4 ml-1" /> مسح الفلاتر
                    </Button>
                  )}
                  <Button variant="outline" size="sm" onClick={handleExport}>
                    <Download className="h-4 w-4 ml-1" /> تصدير
                  </Button>
                  <Button size="sm" className="btn-primary" onClick={() => setAddOpen(true)}>
                    <Plus className="h-4 w-4 ml-1" /> إضافة أصل
                  </Button>
                </div>
              </div>

              {showFilters && (
                <div className="flex flex-wrap gap-3 pt-2 border-t">
                  <Select value={filterCategory} onValueChange={setFilterCategory}>
                    <SelectTrigger className="w-[180px]"><SelectValue placeholder="التصنيف" /></SelectTrigger>
                    <SelectContent>
                      {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Select value={filterStatus} onValueChange={setFilterStatus}>
                    <SelectTrigger className="w-[150px]"><SelectValue placeholder="الحالة" /></SelectTrigger>
                    <SelectContent>
                      {["نشط", "صيانة", "معطل", "مستودع", "مستبعد"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Select value={filterDepartment} onValueChange={setFilterDepartment}>
                    <SelectTrigger className="w-[180px]"><SelectValue placeholder="القسم" /></SelectTrigger>
                    <SelectContent>
                      {departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {selectedAssets.length > 0 && (
                <div className="flex items-center gap-3 pt-2 border-t bg-muted/30 rounded-lg p-3">
                  <CheckSquare className="h-4 w-4 text-primary" />
                  <span className="text-sm font-medium">محدد: {selectedAssets.length} أصل</span>
                  <Separator orientation="vertical" className="h-5" />
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm"><Tag className="h-3.5 w-3.5 ml-1" /> تحديث الحالة</Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      {["نشط", "صيانة", "معطل", "مستودع"].map(s => (
                        <DropdownMenuItem key={s} onClick={() => handleBulkStatusUpdate(s)}>{s}</DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <Button variant="outline" size="sm" onClick={handleExportSelected}>
                    <Download className="h-3.5 w-3.5 ml-1" /> تصدير المحدد
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* الجدول */}
        <Card className="shadow-elegant">
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-base">
              <span>قائمة الأصول ({filteredAssets.length})</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right w-10">
                      <input type="checkbox" checked={selectedAssets.length === paginatedAssets.length && paginatedAssets.length > 0} onChange={handleSelectAll} />
                    </TableHead>
                    <SortableHead field="id">الكود</SortableHead>
                    <SortableHead field="name">اسم الأصل</SortableHead>
                    <SortableHead field="category">التصنيف</SortableHead>
                    <TableHead className="text-right">الموقع</TableHead>
                    <TableHead className="text-right">نوع الاقتناء</TableHead>
                    <SortableHead field="currentValue">القيمة الحالية</SortableHead>
                    <SortableHead field="quantity">الكمية</SortableHead>
                    <TableHead className="text-right">الحالة الفنية</TableHead>
                    <SortableHead field="status">الحالة</SortableHead>
                    <TableHead className="text-right">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedAssets.map(asset => {
                    const hasSubUnits = asset.subUnits && asset.subUnits.length > 0
                    const isExpanded = expandedAssets.has(asset.id)
                    return (
                      <>
                        <TableRow key={asset.id} className={selectedAssets.includes(asset.id) ? "bg-muted/50" : ""}>
                          <TableCell>
                            <input type="checkbox" checked={selectedAssets.includes(asset.id)} onChange={() => setSelectedAssets(prev => prev.includes(asset.id) ? prev.filter(i => i !== asset.id) : [...prev, asset.id])} />
                          </TableCell>
                          <TableCell className="font-medium text-primary font-mono">
                            <div className="flex items-center gap-1.5">
                              {hasSubUnits && (
                                <Button variant="ghost" size="icon" className="h-5 w-5 shrink-0" onClick={() => toggleExpanded(asset.id)}>
                                  {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                                </Button>
                              )}
                              {asset.id}
                              {hasSubUnits && (
                                <Badge variant="secondary" className="text-[9px] px-1.5 py-0 h-4 gap-0.5">
                                  <Layers className="h-2.5 w-2.5" />
                                  {asset.subUnits!.length}
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1.5">
                              <span className="font-medium">{asset.name}</span>
                              {(subUnitAttachments[asset.id]?.length || 0) > 0 && (
                                <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 gap-0.5">
                                  <Paperclip className="h-2.5 w-2.5" />
                                  {subUnitAttachments[asset.id].length}
                                </Badge>
                              )}
                            </div>
                            <div className="text-xs text-muted-foreground">{hasSubUnits ? `${asset.subUnits!.length} وحدة` : asset.serialNumber}</div>
                          </TableCell>
                          <TableCell><Badge variant="outline">{asset.category}</Badge></TableCell>
                          <TableCell className="text-sm">{asset.location}</TableCell>
                          <TableCell><Badge variant="secondary" className="text-xs">{asset.acquisitionType}</Badge></TableCell>
                          <TableCell className="font-medium">{formatCurrency(asset.currentValue)}</TableCell>
                          <TableCell className="text-center">
                            <Badge variant="outline" className="font-mono">
                              {asset.subUnits?.length || asset.quantity || 1}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm">{asset.condition}</TableCell>
                          <TableCell><Badge className={getStatusColor(asset.status)}>{asset.status}</Badge></TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                              <RowActionsMenu
                                onView={() => setDetailAsset(asset)}
                                onEdit={() => setEditAsset(asset)}
                                onAttachments={() => setAttachmentUnit({ unitId: asset.id, assetName: asset.name })}
                                onDelete={() => setDeleteId(asset.id)}
                                extraActions={[
                                  { label: "باركود", icon: <QrCode className="h-3.5 w-3.5" />, onClick: () => handlePrintBarcode(asset) },
                                  { label: "نسخ", icon: <Copy className="h-3.5 w-3.5" />, onClick: () => handleDuplicate(asset) },
                                  { label: "إضافة كمية", icon: <PackagePlus className="h-3.5 w-3.5" />, onClick: () => setAddQuantityAsset(asset) },
                                ]}
                                hide={["print"]}
                              />
                            </div>
                          </TableCell>
                        </TableRow>
                        {/* Sub-units rows */}
                        {hasSubUnits && isExpanded && asset.subUnits!.map((unit, idx) => {
                          const isEditing = editingUnit === unit.unitId
                          const unitAttachmentCount = subUnitAttachments[unit.unitId]?.length || 0
                          return (
                          <TableRow key={unit.unitId} className="bg-muted/20 border-r-2 border-r-primary/20">
                            <TableCell></TableCell>
                            <TableCell className="font-mono text-xs text-muted-foreground pr-8">
                              ↳ {unit.unitId}
                            </TableCell>
                            <TableCell>
                              <div className="text-xs text-muted-foreground">وحدة {idx + 1}</div>
                              <div className="text-xs font-mono">{unit.serialNumber || "—"}</div>
                            </TableCell>
                            <TableCell></TableCell>
                            <TableCell>
                              {isEditing ? (
                                <Select value={unit.location || asset.location} onValueChange={v => handleSubUnitUpdate(asset.id, unit.unitId, "location", v)}>
                                  <SelectTrigger className="h-7 text-xs w-[160px]"><SelectValue /></SelectTrigger>
                                  <SelectContent>
                                    {locations.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                                  </SelectContent>
                                </Select>
                              ) : (
                                <span className="text-xs">{unit.location || asset.location}</span>
                              )}
                            </TableCell>
                            <TableCell></TableCell>
                            <TableCell></TableCell>
                            <TableCell></TableCell>
                            <TableCell>
                              {isEditing ? (
                                <Select value={unit.condition} onValueChange={v => handleSubUnitUpdate(asset.id, unit.unitId, "condition", v as any)}>
                                  <SelectTrigger className="h-7 text-xs w-[120px]"><SelectValue /></SelectTrigger>
                                  <SelectContent>
                                    {["ممتاز", "جيد جداً", "جيد", "مقبول", "يحتاج صيانة", "تالف"].map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                                  </SelectContent>
                                </Select>
                              ) : (
                                <span className="text-xs">{unit.condition}</span>
                              )}
                            </TableCell>
                            <TableCell>
                              {isEditing ? (
                                <Select value={unit.status} onValueChange={v => handleSubUnitUpdate(asset.id, unit.unitId, "status", v as any)}>
                                  <SelectTrigger className="h-7 text-xs w-[100px]"><SelectValue /></SelectTrigger>
                                  <SelectContent>
                                    {["نشط", "صيانة", "معطل", "مستودع", "مستبعد"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                                  </SelectContent>
                                </Select>
                              ) : (
                                <Badge className={`text-[10px] ${getStatusColor(unit.status)}`}>{unit.status}</Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1">
                                {isEditing ? (
                                  <Button variant="default" size="sm" className="h-6 text-xs px-2" onClick={() => saveSubUnit()}>
                                    حفظ
                                  </Button>
                                ) : (
                                  <Button variant="ghost" size="sm" className="h-6 text-xs px-2" onClick={() => setEditingUnit(unit.unitId)}>
                                    <Edit className="h-3 w-3 ml-1" /> تعديل
                                  </Button>
                                )}
                                <Button
                                  variant="ghost" size="sm"
                                  className="h-6 text-xs px-1.5"
                                  onClick={() => setAttachmentUnit({ unitId: unit.unitId, assetName: asset.name })}
                                >
                                  <Paperclip className="h-3 w-3" />
                                  {unitAttachmentCount > 0 && (
                                    <span className="text-[9px] mr-0.5">{unitAttachmentCount}</span>
                                  )}
                                </Button>
                                <Button
                                  variant="ghost" size="sm"
                                  className="h-6 text-xs px-1.5 text-destructive hover:text-destructive"
                                  onClick={() => setDeleteSubUnit({ assetId: asset.id, unitId: unit.unitId })}
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                          )
                        })}
                        {/* Add sub-unit row */}
                        {hasSubUnits && isExpanded && (
                          <TableRow className="bg-muted/10">
                            <TableCell colSpan={10}></TableCell>
                            <TableCell>
                              <Button variant="outline" size="sm" className="h-6 text-xs px-2" onClick={() => setAddQuantityAsset(asset)}>
                                <Plus className="h-3 w-3 ml-1" /> إضافة وحدة
                              </Button>
                            </TableCell>
                          </TableRow>
                        )}
                      </>
                    )
                  })}
                  {paginatedAssets.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={11} className="text-center py-8 text-muted-foreground">
                        لا توجد أصول مطابقة للبحث
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-4 border-t mt-4">
                <p className="text-sm text-muted-foreground">
                  عرض {(currentPage - 1) * PAGE_SIZE + 1} - {Math.min(currentPage * PAGE_SIZE, filteredAssets.length)} من {filteredAssets.length}
                </p>
                <div className="flex items-center gap-1">
                  <Button variant="outline" size="icon" className="h-8 w-8" disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                    <Button key={p} variant={p === currentPage ? "default" : "outline"} size="icon" className="h-8 w-8 text-xs" onClick={() => setCurrentPage(p)}>
                      {p}
                    </Button>
                  ))}
                  <Button variant="outline" size="icon" className="h-8 w-8" disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Dialogs */}
        <AddAssetDialog open={addOpen} onOpenChange={setAddOpen} onAssetAdded={handleAddAsset} />
        <EditAssetDialog
          open={!!editAsset}
          onOpenChange={(v) => { if (!v) setEditAsset(null) }}
          asset={editAsset}
          onSave={handleEditSave}
        />
        <AssetDetailSheet
          open={!!detailAsset}
          onOpenChange={(v) => { if (!v) setDetailAsset(null) }}
          asset={detailAsset}
          onAddMovement={(assetId, mov) => {
            // Update asset user/department/location on transfer or handover
            if (mov.type === "تسليم" || mov.type === "نقل") {
              setAssets(prev => prev.map(a => {
                if (a.id !== assetId) return a
                return {
                  ...a,
                  user: mov.toEmployee || a.user,
                  department: mov.toDepartment || a.department,
                  location: mov.toLocation || a.location,
                }
              }))
              // Update detail view
              setDetailAsset(prev => prev && prev.id === assetId ? {
                ...prev,
                user: mov.toEmployee || prev.user,
                department: mov.toDepartment || prev.department,
                location: mov.toLocation || prev.location,
              } : prev)
            }
          }}
        />
        <AddQuantityDialog
          open={!!addQuantityAsset}
          onOpenChange={(v) => { if (!v) setAddQuantityAsset(null) }}
          asset={addQuantityAsset}
          onSave={handleAddQuantity}
        />
        {attachmentUnit && (
          <SubUnitAttachmentsDialog
            open={!!attachmentUnit}
            onOpenChange={(v) => { if (!v) setAttachmentUnit(null) }}
            unitId={attachmentUnit.unitId}
            assetName={attachmentUnit.assetName}
            attachments={subUnitAttachments[attachmentUnit.unitId] || []}
            onUpdate={handleSubUnitAttachmentUpdate}
          />
        )}
        <ConfirmDialog
          open={!!deleteId}
          onOpenChange={(v) => { if (!v) setDeleteId(null) }}
          onConfirm={confirmDelete}
          title="حذف الأصل"
          description="هل أنت متأكد من حذف هذا الأصل؟ لا يمكن التراجع عن هذا الإجراء."
          confirmText="حذف"
          cancelText="إلغاء"
          variant="danger"
        />
        <ConfirmDialog
          open={!!deleteSubUnit}
          onOpenChange={(v) => { if (!v) setDeleteSubUnit(null) }}
          onConfirm={confirmDeleteSubUnit}
          title="حذف الوحدة الفرعية"
          description={`هل أنت متأكد من حذف الوحدة "${deleteSubUnit?.unitId}"؟ سيتم تحديث عدد الوحدات تلقائياً.`}
          confirmText="حذف الوحدة"
          cancelText="إلغاء"
          variant="danger"
        />

        <PageAIAnalysisPanel title="تحليلات سجل الأصول" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  )
}
