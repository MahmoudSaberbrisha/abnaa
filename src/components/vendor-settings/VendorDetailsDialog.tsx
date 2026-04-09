import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Building, User, CreditCard, FileText, Star, BarChart3,
  Phone, Mail, MapPin, Calendar, Hash, Paperclip,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Vendor, statusColors } from "./types"

interface VendorDetailsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  vendor: Vendor | null
}

function InfoRow({ label, value, icon: Icon, dir }: { label: string; value: string; icon?: any; dir?: string }) {
  return (
    <div className="flex items-start gap-3 py-2 border-b border-border/50 last:border-0">
      {Icon && <Icon className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />}
      <div className="flex-1 text-right">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium" dir={dir}>{value || "—"}</p>
      </div>
    </div>
  )
}

function RatingStars({ rating, size = "sm" }: { rating: number; size?: "sm" | "lg" }) {
  const cls = size === "lg" ? "h-5 w-5" : "h-3.5 w-3.5"
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <Star key={i} className={cn(cls, i <= Math.round(rating) ? "fill-warning text-warning" : "text-muted-foreground/30")} />
      ))}
      <span className={cn("font-bold mr-1", size === "lg" ? "text-lg" : "text-xs")}>({rating})</span>
    </div>
  )
}

export function VendorDetailsDialog({ open, onOpenChange, vendor }: VendorDetailsDialogProps) {
  if (!vendor) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Badge variant="outline" className={statusColors[vendor.status]}>{vendor.status}</Badge>
              <Badge variant="outline" className="font-mono text-xs">{vendor.id}</Badge>
            </div>
            <DialogTitle className="text-lg">{vendor.name}</DialogTitle>
          </div>
          <div className="flex items-center justify-end gap-2 mt-1">
            <RatingStars rating={vendor.rating} size="lg" />
          </div>
        </DialogHeader>

        <Tabs defaultValue="info" className="mt-2" dir="rtl">
          <TabsList className="grid w-full grid-cols-5 h-auto [direction:rtl]">
            <TabsTrigger value="info" className="gap-1.5 text-xs py-2">
              <Building className="h-3.5 w-3.5" /> البيانات
            </TabsTrigger>
            <TabsTrigger value="financial" className="gap-1.5 text-xs py-2">
              <CreditCard className="h-3.5 w-3.5" /> المالية
            </TabsTrigger>
            <TabsTrigger value="evaluations" className="gap-1.5 text-xs py-2">
              <BarChart3 className="h-3.5 w-3.5" /> التقييمات
            </TabsTrigger>
            <TabsTrigger value="documents" className="gap-1.5 text-xs py-2">
              <Paperclip className="h-3.5 w-3.5" /> المرفقات
            </TabsTrigger>
            <TabsTrigger value="stats" className="gap-1.5 text-xs py-2">
              <FileText className="h-3.5 w-3.5" /> الإحصائيات
            </TabsTrigger>
          </TabsList>

          <TabsContent value="info" className="mt-4 space-y-1">
            <div className="grid grid-cols-2 gap-6">
              <div>
                <h4 className="text-xs font-bold text-muted-foreground mb-2">بيانات الشركة</h4>
                <InfoRow label="النوع" value={vendor.type} icon={Building} />
                <InfoRow label="التخصص" value={vendor.specialization} />
                <InfoRow label="الهاتف" value={vendor.phone} icon={Phone} dir="ltr" />
                <InfoRow label="البريد" value={vendor.email} icon={Mail} dir="ltr" />
                <InfoRow label="المدينة" value={vendor.city} icon={MapPin} />
                <InfoRow label="العنوان" value={vendor.address} />
              </div>
              <div>
                <h4 className="text-xs font-bold text-muted-foreground mb-2">جهة الاتصال والتسجيل</h4>
                <InfoRow label="مسؤول التواصل" value={vendor.contactPerson} icon={User} />
                <InfoRow label="هاتف المسؤول" value={vendor.contactPhone} icon={Phone} dir="ltr" />
                <InfoRow label="السجل التجاري" value={vendor.crNumber} icon={Hash} dir="ltr" />
                <InfoRow label="الرقم الضريبي" value={vendor.taxNumber} icon={Hash} dir="ltr" />
                <InfoRow label="تاريخ التسجيل" value={vendor.createdAt} icon={Calendar} />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="financial" className="mt-4 space-y-1">
            <InfoRow label="اسم البنك" value={vendor.bankName} icon={CreditCard} />
            <InfoRow label="رقم IBAN" value={vendor.iban} dir="ltr" />
            <InfoRow label="شروط الدفع" value={vendor.paymentTerms} />
            <InfoRow label="بداية العقد" value={vendor.contractStart} icon={Calendar} />
            <InfoRow label="نهاية العقد" value={vendor.contractEnd} icon={Calendar} />
            <InfoRow label="ملاحظات" value={vendor.notes} icon={FileText} />
          </TabsContent>

          <TabsContent value="evaluations" className="mt-4">
            {vendor.evaluations.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground">
                <BarChart3 className="h-10 w-10 mx-auto mb-2 opacity-30" />
                <p className="text-sm">لا توجد تقييمات بعد</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right">التاريخ</TableHead>
                    <TableHead className="text-right">الجودة</TableHead>
                    <TableHead className="text-right">التسليم</TableHead>
                    <TableHead className="text-right">السعر</TableHead>
                    <TableHead className="text-right">التواصل</TableHead>
                    <TableHead className="text-right">الإجمالي</TableHead>
                    <TableHead className="text-right">المقيّم</TableHead>
                    <TableHead className="text-right">ملاحظات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {vendor.evaluations.map(ev => (
                    <TableRow key={ev.id}>
                      <TableCell className="text-xs">{ev.date}</TableCell>
                      <TableCell className="text-xs font-medium">{ev.qualityScore}</TableCell>
                      <TableCell className="text-xs font-medium">{ev.deliveryScore}</TableCell>
                      <TableCell className="text-xs font-medium">{ev.priceScore}</TableCell>
                      <TableCell className="text-xs font-medium">{ev.communicationScore}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn(
                          "text-xs font-bold",
                          ev.overallScore >= 4 ? "bg-success/10 text-success" :
                          ev.overallScore >= 3 ? "bg-warning/10 text-warning" : "bg-destructive/10 text-destructive"
                        )}>
                          {ev.overallScore}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs">{ev.evaluator}</TableCell>
                      <TableCell className="text-xs text-muted-foreground max-w-[150px] truncate">{ev.notes}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </TabsContent>

          <TabsContent value="documents" className="mt-4">
            {(vendor.documents || []).length === 0 ? (
              <div className="text-center py-10 text-muted-foreground">
                <Paperclip className="h-10 w-10 mx-auto mb-2 opacity-30" />
                <p className="text-sm">لا توجد مرفقات</p>
              </div>
            ) : (
              <div className="space-y-2">
                {(vendor.documents || []).map((doc) => (
                  <div key={doc.id} className="grid grid-cols-[auto_auto_1fr_auto] items-center gap-3 border rounded-lg p-3">
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium whitespace-nowrap">{doc.category || "غير مصنف"}</span>
                    <p className="text-xs text-muted-foreground">{doc.sizeKb} كيلوبايت</p>
                    <div className="grid text-right">
                      <p className="text-sm font-medium truncate">{doc.name}</p>
                      <p className="text-xs text-muted-foreground">{doc.uploadedAt}</p>
                    </div>
                    <Paperclip className="h-4 w-4 text-muted-foreground" />
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="stats" className="mt-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-4 rounded-xl bg-primary/5 border">
                <p className="text-3xl font-black text-primary">{vendor.totalOrders}</p>
                <p className="text-xs text-muted-foreground mt-1">إجمالي الطلبات</p>
              </div>
              <div className="text-center p-4 rounded-xl bg-success/5 border">
                <p className="text-3xl font-black text-success">{(vendor.totalAmount / 1000).toFixed(0)}K</p>
                <p className="text-xs text-muted-foreground mt-1">إجمالي المبالغ (ر.س)</p>
              </div>
              <div className="text-center p-4 rounded-xl bg-warning/5 border">
                <p className="text-3xl font-black text-warning">{vendor.evaluations.length}</p>
                <p className="text-xs text-muted-foreground mt-1">عدد التقييمات</p>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
