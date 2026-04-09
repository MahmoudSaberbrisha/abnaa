import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { CustodyHandover, getHandoverStatusColor, getConditionColor, formatDate } from "@/utils/custodyHelpers"
import { Package, User, Calendar, MapPin, Shield, FileText } from "lucide-react"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: CustodyHandover | null
}

export function CustodyDetailSheet({ open, onOpenChange, item }: Props) {
  if (!item) return null

  const Field = ({ icon: Icon, label, value }: { icon: any; label: string; value: React.ReactNode }) => (
    <div className="flex items-start gap-3 py-2">
      <Icon className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <div className="text-sm font-medium">{value}</div>
      </div>
    </div>
  )

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-[420px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="text-right">تفاصيل العهدة — {item.id}</SheetTitle>
        </SheetHeader>
        <div className="mt-6 space-y-4">
          <div className="flex gap-2 justify-end">
            <Badge className={getHandoverStatusColor(item.status)}>{item.status}</Badge>
            <Badge className={getConditionColor(item.condition)}>{item.condition}</Badge>
          </div>
          <Separator />
          <Field icon={Package} label="الأصل" value={item.assetName} />
          <Field icon={Package} label="نوع العهدة" value={<Badge variant="outline">{item.assetType}</Badge>} />
          {item.serialNumber && <Field icon={Shield} label="الرقم التسلسلي" value={item.serialNumber} />}
          <Separator />
          <Field icon={User} label="الموظف" value={item.employeeName} />
          <Field icon={MapPin} label="القسم" value={item.department} />
          <Field icon={User} label="المسلِّم" value={item.handedBy} />
          <Separator />
          <Field icon={Calendar} label="تاريخ التسليم" value={formatDate(item.handoverDate)} />
          {item.expectedReturn && <Field icon={Calendar} label="موعد الإرجاع المتوقع" value={formatDate(item.expectedReturn)} />}
          <Field icon={Shield} label="إقرار الاستلام" value={item.acknowledgment ? "✓ تم التوقيع" : "✗ لم يوقّع"} />
          {item.notes && (
            <>
              <Separator />
              <Field icon={FileText} label="ملاحظات" value={item.notes} />
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
