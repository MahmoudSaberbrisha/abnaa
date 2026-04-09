import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { MapPin, Package } from "lucide-react"
import { AssetLocation, locationTypeColors, statusColors } from "./types"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  location: AssetLocation | null
}

export default function LocationDetailsDialog({ open, onOpenChange, location }: Props) {
  if (!location) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-primary" />
            تفاصيل مكان الأصل: {location.name}
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-3 gap-4 mt-4">
          <InfoRow label="الترميز" value={location.code} mono />
          <InfoRow label="الاسم" value={location.name} />
          <InfoRow label="الفرع" value={location.branch} />
          <InfoRow label="الطابق" value={location.floor} />
          <InfoRow label="الطابق" value={location.floor} />
          <InfoRow label="الغرفة" value={location.room} mono />
          <div className="space-y-1">
            <span className="text-xs text-muted-foreground">النوع</span>
            <div><Badge className={`${locationTypeColors[location.type]} border`}>{location.type}</Badge></div>
          </div>
          <div className="space-y-1">
            <span className="text-xs text-muted-foreground">الحالة</span>
            <div><Badge className={`${statusColors[location.status]} border`}>{location.status}</Badge></div>
          </div>
          <InfoRow label="السعة" value={location.capacity > 0 ? `${location.capacity} شخص` : "غير محدد"} />
          <InfoRow label="عدد الأصول" value={`${location.assetCount} أصل`} />
          <InfoRow label="المسؤول" value={location.responsiblePerson || "-"} />
        </div>
      </DialogContent>
    </Dialog>
  )
}

function InfoRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="space-y-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      <p className={`text-sm font-medium ${mono ? "font-mono text-primary" : ""}`}>{value}</p>
    </div>
  )
}
