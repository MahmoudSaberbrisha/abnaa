import { useState, useMemo } from "react"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { Layout } from "@/components/Layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table"
import { 
  Plus, 
  Search, 
  Filter, 
  Edit, 
  Trash2, 
  QrCode,
  Eye, BarChart3, Lightbulb, TrendingUp} from "lucide-react"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { AddAssetDialog } from "@/components/AddAssetDialog"
import { FilterDialog } from "@/components/FilterDialog"
import { EditAssetDialog } from "@/components/EditAssetDialog"
import { toast } from "@/components/ui/sonner"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

// بيانات وهمية للأصول
const assets = [
  {
    id: "AST-001",
    name: "كمبيوتر مكتبي Dell OptiPlex",
    category: "أجهزة إلكترونية",
    serialNumber: "DL001234567",
    location: "مكتب 101 - الطابق الأول",
    user: "أحمد محمد علي",
    purchaseDate: "2024-01-15",
    value: "3,500 ريال",
    status: "نشط",
    condition: "ممتاز"
  },
  {
    id: "AST-002", 
    name: "طابعة HP LaserJet Pro",
    category: "أجهزة إلكترونية",
    serialNumber: "HP002345678",
    location: "مكتب 102 - الطابق الأول",
    user: "سارة عبد الله",
    purchaseDate: "2024-01-10",
    value: "1,200 ريال",
    status: "نشط",
    condition: "جيد"
  },
  {
    id: "AST-003",
    name: "مكتب خشبي مع أدراج",
    category: "أثاث",
    serialNumber: "FK003456789",
    location: "مكتب 103 - الطابق الأول",
    user: "خالد إبراهيم",
    purchaseDate: "2023-12-20",
    value: "2,800 ريال",
    status: "نشط",
    condition: "ممتاز"
  },
  {
    id: "AST-004",
    name: "شاشة سامسونج 24 بوصة",
    category: "أجهزة إلكترونية",
    serialNumber: "SM004567890",
    location: "مكتب 104 - الطابق الأول",
    user: "فاطمة الزهراني",
    purchaseDate: "2024-01-08",
    value: "800 ريال",
    status: "صيانة",
    condition: "يحتاج صيانة"
  }
]

const getStatusColor = (status: string) => {
  switch (status) {
    case "نشط":
      return "bg-success text-success-foreground"
    case "صيانة":
      return "bg-warning text-warning-foreground"
    case "معطل":
      return "bg-destructive text-destructive-foreground"
    default:
      return "bg-muted text-muted-foreground"
  }
}

export default function Assets() {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isFilterDialogOpen, setIsFilterDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [selectedAssetForEdit, setSelectedAssetForEdit] = useState<any>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [currentFilters, setCurrentFilters] = useState<any>({})
  const [assetList, setAssetList] = useState(assets)
  const [selectedAssets, setSelectedAssets] = useState<string[]>([])

  // تصفية الأصول حسب البحث والمرشحات
  const filteredAssets = useMemo(() => {
    let filtered = assetList.filter(asset => {
      const matchesSearch = !searchQuery || 
        asset.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        asset.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        asset.serialNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        asset.user.toLowerCase().includes(searchQuery.toLowerCase()) ||
        asset.location.toLowerCase().includes(searchQuery.toLowerCase())

      const matchesFilters = Object.keys(currentFilters).every(key => {
        if (!currentFilters[key] || currentFilters[key] === '') return true
        return asset[key as keyof typeof asset]?.toString().toLowerCase().includes(currentFilters[key].toLowerCase())
      })

      return matchesSearch && matchesFilters
    })

    return filtered
  }, [assetList, searchQuery, currentFilters])

  // وظائف الأزرار
  const handlePrintBarcode = (assetId?: string) => {
    if (assetId) {
      const asset = assetList.find(a => a.id === assetId)
      toast.success(`تم إرسال طلب طباعة الباركود للأصل: ${asset?.name}`)
    } else if (selectedAssets.length > 0) {
      toast.success(`تم إرسال طلب طباعة ${selectedAssets.length} باركود`)
    } else {
      toast.warning("يرجى تحديد أصل أو أكثر")
    }
  }

  const handleViewDetails = (assetId: string) => {
    const asset = assetList.find(a => a.id === assetId)
    toast.info(`عرض تفاصيل الأصل: ${asset?.name}`, {
      description: `الكود: ${assetId} | الحالة: ${asset?.status}`
    })
  }

  const handleEditAsset = (assetId: string) => {
    const asset = assetList.find(a => a.id === assetId)
    if (asset) {
      setSelectedAssetForEdit(asset)
      setIsEditDialogOpen(true)
    }
  }

  const handleSaveEditedAsset = (updatedAsset: any) => {
    setAssetList(prev => prev.map(asset => 
      asset.id === updatedAsset.id ? updatedAsset : asset
    ))
  }

  const [deleteAssetId, setDeleteAssetId] = useState<string | null>(null)
  const [showBulkDelete, setShowBulkDelete] = useState(false)

  const handleDeleteAsset = (assetId: string) => {
    setDeleteAssetId(assetId)
  }

  const confirmDeleteAsset = () => {
    if (deleteAssetId) {
      const asset = assetList.find(a => a.id === deleteAssetId)
      setAssetList(prev => prev.filter(a => a.id !== deleteAssetId))
      setSelectedAssets(prev => prev.filter(id => id !== deleteAssetId))
      toast.success(`تم حذف الأصل: ${asset?.name}`)
      setDeleteAssetId(null)
    }
  }

  const handleApplyFilter = (filters: any) => {
    setCurrentFilters(filters)
    toast.success("تم تطبيق المرشحات")
  }

  const handleSelectAsset = (assetId: string) => {
    setSelectedAssets(prev => 
      prev.includes(assetId) 
        ? prev.filter(id => id !== assetId)
        : [...prev, assetId]
    )
  }

  const handleSelectAll = () => {
    if (selectedAssets.length === filteredAssets.length) {
      setSelectedAssets([])
    } else {
      setSelectedAssets(filteredAssets.map(asset => asset.id))
    }
  }

  const handleBulkDelete = () => {
    if (selectedAssets.length === 0) {
      toast.warning("يرجى تحديد أصل أو أكثر للحذف")
      return
    }
    setShowBulkDelete(true)
  }

  const confirmBulkDelete = () => {
    setAssetList(prev => prev.filter(asset => !selectedAssets.includes(asset.id)))
    const count = selectedAssets.length
    setSelectedAssets([])
    toast.success(`تم حذف ${count} أصل بنجاح`)
    setShowBulkDelete(false)
  }

  const clearFilters = () => {
    setCurrentFilters({})
    setSearchQuery("")
    toast.info("تم مسح جميع المرشحات")
  }

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل شامل", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً للبيانات المعروضة" },
    { id: "patterns", label: "تحليل الأنماط", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل الأنماط والاتجاهات" },
    { id: "recommendations", label: "توصيات ذكية", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات عملية للتحسين" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات الأصول`


  return (
    <Layout 
      title="إدارة الأصول الثابتة"
      subtitle="عرض وإدارة جميع أصول المنظمة"
    >
      <div className="space-y-6" dir="rtl">
        {/* شريط الأدوات العلوي */}
        <Card className="shadow-elegant">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-4 items-center">
              <div className="grid grid-flow-col auto-cols-max gap-4 items-center">
                <div className="relative min-w-[200px] max-w-md">
                  <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                  <Input
                    placeholder="البحث في الأصول..."
                    className="pr-10"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setIsFilterDialogOpen(true)}
                >
                  <Filter className="h-4 w-4 mr-2" />
                  تصفية
                </Button>
                {Object.keys(currentFilters).length > 0 && (
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={clearFilters}
                  >
                    مسح المرشحات
                  </Button>
                )}
              </div>
              
              <div className="grid grid-flow-col auto-cols-max gap-2">
                {selectedAssets.length > 0 && (
                  <>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handlePrintBarcode()}
                    >
                      <QrCode className="h-4 w-4 mr-2" />
                      طباعة باركود ({selectedAssets.length})
                    </Button>
                    <Button 
                      variant="destructive" 
                      size="sm"
                      onClick={handleBulkDelete}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      حذف محدد ({selectedAssets.length})
                    </Button>
                  </>
                )}
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => handlePrintBarcode()}
                  disabled={selectedAssets.length === 0}
                >
                  <QrCode className="h-4 w-4 mr-2" />
                  طباعة باركود
                </Button>
                <Button 
                  size="sm" 
                  className="btn-primary"
                  onClick={() => setIsAddDialogOpen(true)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  إضافة أصل جديد
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* جدول الأصول */}
        <Card className="shadow-elegant">
          <CardHeader>
            <CardTitle className="grid grid-cols-[1fr_auto] items-center">
              <span>
                قائمة الأصول ({filteredAssets.length})
                {selectedAssets.length > 0 && (
                  <span className="text-primary"> - محدد ({selectedAssets.length})</span>
                )}
              </span>
              <div className="text-sm text-muted-foreground">
                إجمالي القيمة: {filteredAssets.reduce((sum, asset) => sum + parseInt(asset.value.replace(/[^\d]/g, '')), 0).toLocaleString('ar-SA')} ريال
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right w-12">
                      <input
                        type="checkbox"
                        checked={selectedAssets.length === filteredAssets.length && filteredAssets.length > 0}
                        onChange={handleSelectAll}
                        className="rounded border-input"
                      />
                    </TableHead>
                    <TableHead className="text-right">كود الأصل</TableHead>
                    <TableHead className="text-right">اسم الأصل</TableHead>
                    <TableHead className="text-right">التصنيف</TableHead>
                    <TableHead className="text-right">الرقم التسلسلي</TableHead>
                    <TableHead className="text-right">الموقع</TableHead>
                    <TableHead className="text-right">المستخدم</TableHead>
                    <TableHead className="text-right">القيمة</TableHead>
                    <TableHead className="text-right">الحالة</TableHead>
                    <TableHead className="text-right">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAssets.map((asset) => (
                    <TableRow 
                      key={asset.id} 
                      className={`hover:bg-muted/30 ${selectedAssets.includes(asset.id) ? 'bg-muted/50' : ''}`}
                    >
                      <TableCell>
                        <input
                          type="checkbox"
                          checked={selectedAssets.includes(asset.id)}
                          onChange={() => handleSelectAsset(asset.id)}
                          className="rounded border-input"
                        />
                      </TableCell>
                      <TableCell className="font-medium text-primary">
                        {asset.id}
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{asset.name}</div>
                          <div className="text-sm text-muted-foreground">
                            {asset.condition}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{asset.category}</Badge>
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {asset.serialNumber}
                      </TableCell>
                      <TableCell>{asset.location}</TableCell>
                      <TableCell>{asset.user}</TableCell>
                      <TableCell className="font-medium">{asset.value}</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(asset.status)}>
                          {asset.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <RowActionsMenu
                          onView={() => handleViewDetails(asset.id)}
                          onEdit={() => handleEditAsset(asset.id)}
                          onDelete={() => handleDeleteAsset(asset.id)}
                          extraActions={[
                            { label: "طباعة باركود", icon: <QrCode className="h-3.5 w-3.5" />, onClick: () => handlePrintBarcode(asset.id) }
                          ]}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* نموذج إضافة أصل جديد */}
        <AddAssetDialog 
          open={isAddDialogOpen}
          onOpenChange={setIsAddDialogOpen}
        />

        {/* نموذج تصفية الأصول */}
        <FilterDialog 
          open={isFilterDialogOpen}
          onOpenChange={setIsFilterDialogOpen}
          onApplyFilter={handleApplyFilter}
        />

        {/* نموذج تعديل الأصل */}
        <EditAssetDialog 
          open={isEditDialogOpen}
          onOpenChange={setIsEditDialogOpen}
          asset={selectedAssetForEdit}
          onSave={handleSaveEditedAsset}
        />
        {/* تأكيد حذف أصل */}
        <ConfirmDialog
          open={!!deleteAssetId}
          onOpenChange={(v) => { if (!v) setDeleteAssetId(null) }}
          onConfirm={confirmDeleteAsset}
          title="حذف الأصل"
          description={`هل أنت متأكد من حذف الأصل "${assetList.find(a => a.id === deleteAssetId)?.name}"؟ لا يمكن التراجع عن هذا الإجراء.`}
          confirmText="حذف"
          cancelText="إلغاء"
          variant="danger"
        />

        {/* تأكيد الحذف الجماعي */}
        <ConfirmDialog
          open={showBulkDelete}
          onOpenChange={setShowBulkDelete}
          onConfirm={confirmBulkDelete}
          title="حذف أصول متعددة"
          description={`هل أنت متأكد من حذف ${selectedAssets.length} أصل؟ لا يمكن التراجع عن هذا الإجراء.`}
          confirmText="حذف الكل"
          cancelText="إلغاء"
          variant="danger"
        />

        <PageAIAnalysisPanel title="تحليلات الأصول" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  )
}