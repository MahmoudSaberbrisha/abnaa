import { useState, useMemo } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { toast } from "@/components/ui/sonner"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { MapPin, Plus, Pencil, Trash2, Search, Eye, Building, Layers, Filter, BarChart3, DollarSign, Lightbulb, TrendingUp} from "lucide-react"
import { useSettingLocations } from "@/hooks/useSettingLocations"
import { useSettingBranches } from "@/hooks/useSettingBranches"
import { AssetLocation, LocationFormData, locationTypeColors, statusColors, locationTypes } from "@/components/location-settings/types"
import LocationFormDialog from "@/components/location-settings/LocationFormDialog"
import LocationDetailsDialog from "@/components/location-settings/LocationDetailsDialog"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

function toLocation(row: any): AssetLocation {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    branch: row.branch || "",
    floor: row.floor || "",
    room: row.room || "",
    type: row.type as any,
    capacity: row.capacity || 0,
    assetCount: row.asset_count || 0,
    status: row.status as any,
    responsiblePerson: row.responsible_person || "",
  }
}

export default function LocationSettings() {
  const { locations: rawLocations, isLoading, addLocation, updateLocation, deleteLocation } = useSettingLocations()
  const { branches: rawBranches } = useSettingBranches()
  const locations = useMemo(() => rawLocations.map(toLocation), [rawLocations])
  const branchNames = useMemo(() => rawBranches.map(b => b.name), [rawBranches])
  const [search, setSearch] = useState("")
  const [filterType, setFilterType] = useState<string>("all")
  const [filterBranch, setFilterBranch] = useState<string>("all")
  const [filterStatus, setFilterStatus] = useState<string>("all")

  const [formOpen, setFormOpen] = useState(false)
  const [editLocation, setEditLocation] = useState<AssetLocation | null>(null)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [detailsLocation, setDetailsLocation] = useState<AssetLocation | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    return locations.filter(l => {
      const matchSearch = !search || l.name.includes(search) || l.id.includes(search) || l.room.includes(search) || l.code.includes(search)
      const matchType = filterType === "all" || l.type === filterType
      const matchBranch = filterBranch === "all" || l.branch === filterBranch
      const matchStatus = filterStatus === "all" || l.status === filterStatus
      return matchSearch && matchType && matchBranch && matchStatus
    })
  }, [locations, search, filterType, filterBranch, filterStatus])

  const stats = useMemo(() => ({
    total: locations.length,
    active: locations.filter(l => l.status === "نشط").length,
    totalAssets: locations.reduce((s, l) => s + l.assetCount, 0),
    types: new Set(locations.map(l => l.type)).size,
  }), [locations])

  const handleSave = async (data: LocationFormData) => {
    if (editLocation) {
      await updateLocation({
        id: editLocation.id, code: data.code, name: data.name, branch: data.branch,
        floor: data.floor, room: data.room, type: data.type, capacity: data.capacity,
        status: data.status, responsible_person: data.responsiblePerson,
      })
    } else {
      await addLocation({
        code: data.code, name: data.name, branch: data.branch,
        floor: data.floor, room: data.room, type: data.type, capacity: data.capacity,
        status: data.status, responsible_person: data.responsiblePerson,
      })
    }
    setEditLocation(null)
  }

  const handleDelete = async () => {
    if (deleteId) {
      await deleteLocation(deleteId)
      setDeleteId(null)
    }
  }

  const openEdit = (loc: AssetLocation) => {
    setEditLocation(loc)
    setFormOpen(true)
  }

  const openAdd = () => {
    setEditLocation(null)
    setFormOpen(true)
  }

  const openDetails = (loc: AssetLocation) => {
    setDetailsLocation(loc)
    setDetailsOpen(true)
  }

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل شامل", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً للأصول الثابتة مع مؤشرات الأداء" },
    { id: "valuation", label: "تقييم مالي", icon: DollarSign, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل القيم المالية والإهلاك وقدم توصيات" },
    { id: "optimization", label: "توصيات تحسين", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات لتحسين إدارة الأصول" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات LocationSettings الذكية`



  return (
    <Layout title="أماكن الأصول" subtitle="إدارة أماكن الأصول والمباني والغرف">
      <div className="space-y-4" dir="rtl">
        {/* Stat Cards */}
        <div className="grid grid-cols-4 gap-4">
          <StatMini icon={<MapPin className="h-5 w-5" />} label="إجمالي الأماكن" value={stats.total} color="text-primary" />
          <StatMini icon={<Building className="h-5 w-5" />} label="أماكن نشطة" value={stats.active} color="text-success" />
          <StatMini icon={<Layers className="h-5 w-5" />} label="أنواع الأماكن" value={stats.types} color="text-amber-600" />
          <StatMini icon={<BarChart3 className="h-5 w-5" />} label="إجمالي الأصول" value={stats.totalAssets} color="text-blue-600" />
        </div>

        {/* Toolbar */}
        <div className="grid grid-cols-[1fr_auto] items-center gap-4">
          <div className="grid grid-flow-col auto-cols-max items-center gap-3">
            <div className="relative w-72">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="بحث بالاسم أو الكود..." value={search} onChange={e => setSearch(e.target.value)} className="pr-10" />
            </div>
            <Select value={filterBranch} onValueChange={setFilterBranch}>
              <SelectTrigger className="w-44"><SelectValue placeholder="الفرع" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الفروع</SelectItem>
                {branchNames.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-40"><SelectValue placeholder="النوع" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الأنواع</SelectItem>
                {locationTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-36"><SelectValue placeholder="الحالة" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الحالات</SelectItem>
                <SelectItem value="نشط">نشط</SelectItem>
                <SelectItem value="غير نشط">غير نشط</SelectItem>
                <SelectItem value="صيانة">صيانة</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={openAdd}>
            <Plus className="h-4 w-4 ml-1" /> إضافة مكان
          </Button>
        </div>

        {/* Table */}
        <Card className="shadow-elegant">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">الترميز</TableHead>
                  <TableHead className="text-right">اسم المكان</TableHead>
                  <TableHead className="text-right">الفرع</TableHead>
                  <TableHead className="text-right">الطابق</TableHead>
                  <TableHead className="text-right">الغرفة</TableHead>
                  <TableHead className="text-right">النوع</TableHead>
                  <TableHead className="text-right">الحالة</TableHead>
                  <TableHead className="text-right">الأصول</TableHead>
                  <TableHead className="text-right">المسؤول</TableHead>
                  <TableHead className="text-right w-[110px]">إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center py-10 text-muted-foreground">
                      لا توجد أماكن مطابقة لمعايير البحث
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map(l => (
                    <TableRow key={l.id} className="cursor-pointer hover:bg-muted/30" onClick={() => openDetails(l)}>
                      <TableCell className="font-mono text-primary text-xs">{l.code}</TableCell>
                      <TableCell className="font-medium">{l.name}</TableCell>
                      <TableCell className="text-sm">{l.branch}</TableCell>
                      <TableCell className="text-sm">{l.floor}</TableCell>
                      <TableCell className="text-sm font-mono">{l.room}</TableCell>
                      <TableCell><Badge className={`${locationTypeColors[l.type]} border`}>{l.type}</Badge></TableCell>
                      <TableCell><Badge className={`${statusColors[l.status]} border`}>{l.status}</Badge></TableCell>
                      <TableCell><Badge variant="outline">{l.assetCount}</Badge></TableCell>
                      <TableCell className="text-sm">{l.responsiblePerson}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                          <RowActionsMenu
                            onView={() => openDetails(l)}
                            onEdit={() => openEdit(l)}
                            onDelete={() => setDeleteId(l.id)}
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div className="text-sm text-muted-foreground">
          عرض {filtered.length} من {locations.length} مكان
        </div>
      </div>

      {/* Dialogs */}
      <LocationFormDialog open={formOpen} onOpenChange={setFormOpen} onSave={handleSave} editData={editLocation} />
      <LocationDetailsDialog open={detailsOpen} onOpenChange={setDetailsOpen} location={detailsLocation} />
      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={() => setDeleteId(null)}
        title="حذف مكان الأصل"
        description="هل أنت متأكد من حذف هذا المكان؟ سيتم إلغاء ربطه بجميع الأصول المرتبطة."
        confirmText="حذف"
        cancelText="إلغاء"
        onConfirm={handleDelete}
        variant="danger"
      />
        <PageAIAnalysisPanel title="تحليلات LocationSettings الذكية" actions={aiActions} buildContext={buildContext} />
      </Layout>
  )
}

function StatMini({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number; color: string }) {
  return (
    <Card className="shadow-sm">
      <CardContent className="p-4 grid grid-cols-[auto_1fr] items-center gap-3">
        <div className={`${color} bg-muted rounded-lg p-2.5`}>{icon}</div>
        <div>
          <p className="text-2xl font-bold">{value}</p>
          <p className="text-xs text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  )
}
