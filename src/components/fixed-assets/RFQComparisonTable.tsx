import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CheckCircle, Star } from "lucide-react"
import type { RFQVendorQuote } from "@/utils/assetExtendedHelpers"

interface Props {
  quotes: RFQVendorQuote[]
  onSelect?: (vendorName: string) => void
  readOnly?: boolean
}

export default function RFQComparisonTable({ quotes, onSelect, readOnly = true }: Props) {
  if (!quotes.length) return (
    <div className="text-center py-8 text-muted-foreground">
      <p>لا توجد عروض أسعار بعد</p>
    </div>
  )

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="text-right">المورد</TableHead>
            <TableHead className="text-right">سعر الوحدة</TableHead>
            <TableHead className="text-right">الإجمالي</TableHead>
            <TableHead className="text-right">مدة التوريد</TableHead>
            <TableHead className="text-right">الضمان</TableHead>
            <TableHead className="text-right">التقييم</TableHead>
            <TableHead className="text-right">ملاحظات</TableHead>
            {!readOnly && <TableHead className="text-right">إجراء</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {quotes.map((q, i) => (
            <TableRow key={i} className={q.selected ? "bg-success/5 border-success/30" : ""}>
              <TableCell className="font-medium">
                <div className="flex items-center gap-2">
                  {q.vendorName}
                  {q.selected && <Badge className="bg-success text-success-foreground text-[10px]">مختار</Badge>}
                </div>
              </TableCell>
              <TableCell className="font-mono">{q.unitPrice.toLocaleString("ar-SA")} ر.س</TableCell>
              <TableCell className="font-mono font-bold">{q.totalPrice.toLocaleString("ar-SA")} ر.س</TableCell>
              <TableCell>{q.deliveryDays} يوم</TableCell>
              <TableCell>{q.warranty}</TableCell>
              <TableCell>
                <div className="flex gap-0.5">
                  {Array.from({ length: 5 }, (_, s) => (
                    <Star key={s} className={`h-3.5 w-3.5 ${s < q.rating ? "fill-warning text-warning" : "text-muted"}`} />
                  ))}
                </div>
              </TableCell>
              <TableCell className="text-xs text-muted-foreground max-w-[150px] truncate">{q.notes}</TableCell>
              {!readOnly && (
                <TableCell>
                  <Button size="sm" variant={q.selected ? "default" : "outline"} onClick={() => onSelect?.(q.vendorName)}>
                    <CheckCircle className="h-3.5 w-3.5 ml-1" /> اختيار
                  </Button>
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}