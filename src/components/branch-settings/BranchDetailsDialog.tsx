import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Branch, statusColors, branchTypeColors } from "./types"
import { Building, Phone, Mail, MapPin, Calendar, Clock, Users, Package, FileText, Paperclip, CalendarDays } from "lucide-react"
import { MapContainer, TileLayer, Marker } from "react-leaflet"
import L from "leaflet"
import "leaflet/dist/leaflet.css"

// Fix leaflet default marker icon
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
})

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  branch: Branch | null
}

function InfoRow({ icon: Icon, label, value }: { icon: any; label: string; value: string | number }) {
  if (!value && value !== 0) return null
  return (
    <div className="grid grid-cols-[auto_1fr] items-start gap-3">
      <Icon className="h-4 w-4 text-muted-foreground mt-0.5" />
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium">{value}</p>
      </div>
    </div>
  )
}

const formatSize = (bytes: number) => {
  if (bytes < 1024) return bytes + " B"
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + " KB"
  return (bytes / (1024 * 1024)).toFixed(1) + " MB"
}

export function BranchDetailsDialog({ open, onOpenChange, branch }: Props) {
  if (!branch) return null

  const lat = branch.facilityLocation?.lat || (branch.latitude ? parseFloat(branch.latitude) : null)
  const lng = branch.facilityLocation?.lng || (branch.longitude ? parseFloat(branch.longitude) : null)
  const hasLocation = lat && lng && !isNaN(lat) && !isNaN(lng)
  const hasDocs = branch.documents && branch.documents.length > 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto" dir="rtl" style={{ direction: "rtl" }}>
        <DialogHeader>
          <div className="grid grid-cols-[1fr_auto] items-start gap-2">
            <div>
              <DialogTitle className="grid grid-flow-col auto-cols-max items-center gap-2 text-lg">
                <Building className="h-5 w-5 text-primary" />
                {branch.name}
              </DialogTitle>
              <p className="text-xs text-muted-foreground mt-1">{branch.id} • {branch.code}</p>
            </div>
            <div className="grid gap-1">
              <Badge variant="outline" className={statusColors[branch.status]}>{branch.status}</Badge>
              <Badge variant="outline" className={branchTypeColors[branch.type]}>{branch.type}</Badge>
            </div>
          </div>
        </DialogHeader>

        <Tabs defaultValue="info" dir="rtl">
          <TabsList className="grid grid-cols-3 w-full">
            <TabsTrigger value="info">البيانات الأساسية</TabsTrigger>
            <TabsTrigger value="location" className="flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              الموقع
            </TabsTrigger>
            <TabsTrigger value="documents" className="flex items-center gap-1">
              <Paperclip className="h-3.5 w-3.5" />
              المستندات
              {hasDocs && <Badge variant="secondary" className="text-[10px] px-1.5 py-0">{branch.documents.length}</Badge>}
            </TabsTrigger>
          </TabsList>

          {/* Info Tab */}
          <TabsContent value="info" className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <InfoRow icon={MapPin} label="المدينة" value={branch.facilityLocation?.city || branch.city} />
              <InfoRow icon={MapPin} label="العنوان" value={branch.address} />
              <InfoRow icon={Phone} label="الهاتف" value={branch.phone} />
              <InfoRow icon={Mail} label="البريد" value={branch.email} />
              <InfoRow icon={Users} label="المدير" value={branch.manager} />
              <InfoRow icon={Users} label="عدد الموظفين" value={branch.employeeCount} />
              <InfoRow icon={Package} label="عدد الأصول" value={branch.assetCount} />
              <InfoRow icon={Calendar} label="تاريخ الافتتاح" value={branch.openingDate} />
              <InfoRow icon={Clock} label="ساعات العمل" value={branch.workingHours} />
              <InfoRow icon={MapPin} label="الرمز البريدي" value={branch.facilityLocation?.postalCode || branch.postalCode} />
            </div>
            {branch.notes && (
              <>
                <Separator />
                <div>
                  <p className="text-xs text-muted-foreground mb-1">ملاحظات</p>
                  <p className="text-sm">{branch.notes}</p>
                </div>
              </>
            )}
          </TabsContent>

          {/* Location Tab */}
          <TabsContent value="location" className="mt-4 space-y-4">
            {branch.facilityLocation && (
              <div className="grid grid-cols-2 gap-4">
                <InfoRow icon={MapPin} label="المنطقة" value={branch.facilityLocation.region} />
                <InfoRow icon={MapPin} label="المدينة" value={branch.facilityLocation.city} />
                <InfoRow icon={MapPin} label="الحي" value={branch.facilityLocation.neighborhood} />
                <InfoRow icon={MapPin} label="الشارع" value={branch.facilityLocation.street || ""} />
              </div>
            )}
            {hasLocation && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <InfoRow icon={MapPin} label="خط العرض" value={lat!.toString()} />
                  <InfoRow icon={MapPin} label="خط الطول" value={lng!.toString()} />
                </div>
                <div className="rounded-xl overflow-hidden border h-[300px]">
                  <MapContainer
                    center={[lat!, lng!]}
                    zoom={14}
                    style={{ height: "100%", width: "100%" }}
                    scrollWheelZoom={false}
                  >
                    <TileLayer
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    <Marker position={[lat!, lng!]} />
                  </MapContainer>
                </div>
              </>
            )}
            {!hasLocation && !branch.facilityLocation?.region && (
              <p className="text-center text-sm text-muted-foreground py-8">لم يتم تحديد موقع لهذا الفرع</p>
            )}
          </TabsContent>

          {/* Documents Tab */}
          <TabsContent value="documents" className="mt-4 space-y-3">
            {hasDocs ? (
              branch.documents.map(doc => (
                <div key={doc.id} className="grid grid-cols-[auto_1fr_auto_auto] gap-3 items-center border rounded-lg p-3 bg-muted/30">
                  <FileText className="h-4 w-4 text-primary" />
                  <div className="min-w-0">
                    <p className="text-sm truncate font-medium">{doc.name}</p>
                    <p className="text-[10px] text-muted-foreground">{formatSize(doc.size)}</p>
                  </div>
                  <Badge variant="outline" className="text-[10px] shrink-0">{doc.category}</Badge>
                  {doc.expiryDate && (
                    <span className="text-[10px] text-muted-foreground flex items-center gap-1 shrink-0">
                      <CalendarDays className="h-3 w-3" />
                      {doc.expiryDate}
                    </span>
                  )}
                </div>
              ))
            ) : (
              <p className="text-center text-sm text-muted-foreground py-8">لا توجد مستندات مرفقة لهذا الفرع</p>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
