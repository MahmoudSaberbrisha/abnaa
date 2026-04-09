import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Consumable, formatCurrency } from "@/utils/consumableHelpers"
import { motion } from "framer-motion"
import { Package2, MapPin, Truck, Calendar, Barcode, AlertTriangle, TrendingUp, Edit, Copy, Trash2, Printer, DollarSign, Clock } from "lucide-react"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
  consumable: Consumable | null
  onEdit?: (c: Consumable) => void
  onDuplicate?: (c: Consumable) => void
  onDelete?: (c: Consumable) => void
}

export default function ConsumableDetailSheet({ open, onOpenChange, consumable, onEdit, onDuplicate, onDelete }: Props) {
  if (!consumable) return null
  const c = consumable
  const stockPct = Math.min((c.currentStock / c.maxStock) * 100, 100)
  const isLow = c.currentStock <= c.reorderLevel
  const isExpired = c.expiryDate && new Date(c.expiryDate) < new Date()
  const daysSupply = c.monthlyRate > 0 ? Math.round((c.currentStock / c.monthlyRate) * 30) : 999
  const totalValue = c.currentStock * c.unitCost
  const monthlyBurn = c.monthlyRate * c.unitCost

  const printCard = () => {
    const html = `<html dir="rtl"><head><title>بطاقة مستهلك - ${c.name}</title>
    <style>body{font-family:sans-serif;padding:30px;max-width:600px;margin:auto}.header{text-align:center;border-bottom:2px solid #333;padding-bottom:15px;margin-bottom:20px}h1{font-size:16px;margin:5px 0}.field{display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #eee;font-size:13px}.label{color:#666}.value{font-weight:bold}.alert{color:red;font-weight:bold;text-align:center;padding:10px;border:2px solid red;border-radius:8px;margin:15px 0}</style></head>
    <body><div class="header"><h1>${c.name}</h1><p style="color:#666">${c.id} | ${c.category}</p></div>
    ${isLow ? '<div class="alert">⚠️ المخزون أقل من نقطة إعادة الطلب</div>' : ''}
    <div class="field"><span class="label">المخزون الحالي</span><span class="value">${c.currentStock} ${c.unit}</span></div>
    <div class="field"><span class="label">نقطة إعادة الطلب</span><span class="value">${c.reorderLevel}</span></div>
    <div class="field"><span class="label">الحد الأقصى</span><span class="value">${c.maxStock}</span></div>
    <div class="field"><span class="label">المعدل الشهري</span><span class="value">${c.monthlyRate} ${c.unit}</span></div>
    <div class="field"><span class="label">أيام التغطية</span><span class="value">${daysSupply} يوم</span></div>
    <div class="field"><span class="label">تكلفة الوحدة</span><span class="value">${formatCurrency(c.unitCost)}</span></div>
    <div class="field"><span class="label">القيمة الإجمالية</span><span class="value">${formatCurrency(totalValue)}</span></div>
    <div class="field"><span class="label">المورد</span><span class="value">${c.supplier}</span></div>
    <div class="field"><span class="label">الموقع</span><span class="value">${c.location}</span></div>
    <div class="field"><span class="label">الباركود</span><span class="value">${c.barcode}</span></div>
    ${c.expiryDate ? `<div class="field"><span class="label">تاريخ الانتهاء</span><span class="value">${c.expiryDate}</span></div>` : ''}
    ${c.batchNumber ? `<div class="field"><span class="label">رقم الدُفعة</span><span class="value">${c.batchNumber}</span></div>` : ''}
    ${c.notes ? `<div style="margin-top:15px;padding:10px;background:#f5f5f5;border-radius:6px;font-size:12px"><strong>ملاحظات:</strong> ${c.notes}</div>` : ''}
    <p style="text-align:center;font-size:10px;color:#999;margin-top:30px">طُبع بتاريخ ${new Date().toLocaleDateString("ar-SA")}</p></body></html>`
    const w = window.open('', '_blank')
    if (w) { w.document.write(html); w.document.close(); w.print() }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-[460px] sm:w-[520px] overflow-y-auto p-0" dir="rtl">
        <div className="p-6 pb-3">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <Package2 className="h-5 w-5 text-primary" />
              {c.name}
            </SheetTitle>
          </SheetHeader>

          {/* Action Buttons */}
          <div className="flex gap-2 mt-3">
            {onEdit && <Button size="sm" variant="outline" onClick={() => onEdit(c)}><Edit className="h-3.5 w-3.5 ml-1" />تعديل</Button>}
            {onDuplicate && <Button size="sm" variant="outline" onClick={() => onDuplicate(c)}><Copy className="h-3.5 w-3.5 ml-1" />نسخ</Button>}
            <Button size="sm" variant="outline" onClick={printCard}><Printer className="h-3.5 w-3.5 ml-1" />طباعة</Button>
            {onDelete && <Button size="sm" variant="outline" className="text-destructive mr-auto" onClick={() => onDelete(c)}><Trash2 className="h-3.5 w-3.5 ml-1" />حذف</Button>}
          </div>
        </div>

        <div className="px-6 pb-6 space-y-4">
          {/* Status Banner */}
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
            className={`rounded-xl p-4 text-center ${isLow ? "bg-destructive/10 border border-destructive/30" : "bg-primary/5 border border-primary/20"}`}>
            <p className="text-3xl font-black">{c.currentStock} <span className="text-sm font-normal text-muted-foreground">{c.unit}</span></p>
            <Progress value={stockPct} className="mt-2 h-2.5" />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>0</span><span>ROP: {c.reorderLevel}</span><span>{c.maxStock}</span>
            </div>
            {isLow && <div className="flex items-center gap-1 justify-center mt-2 text-destructive text-sm font-bold"><AlertTriangle className="h-4 w-4" />أقل من نقطة إعادة الطلب</div>}
            {isExpired && <div className="flex items-center gap-1 justify-center mt-2 text-warning text-sm font-bold"><AlertTriangle className="h-4 w-4" />منتهي الصلاحية</div>}
          </motion.div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: "أيام التغطية", value: `${daysSupply}`, sub: "يوم", icon: Clock, color: daysSupply < 14 ? "text-destructive" : "text-primary" },
              { label: "القيمة", value: formatCurrency(totalValue), sub: "", icon: DollarSign, color: "text-primary" },
              { label: "الشهري", value: `${c.monthlyRate}`, sub: c.unit, icon: TrendingUp, color: "text-primary" },
              { label: "الحرق الشهري", value: formatCurrency(monthlyBurn), sub: "", icon: TrendingUp, color: "text-warning" },
            ].map((m, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                className="rounded-lg bg-muted/50 p-2.5 text-center">
                <m.icon className={`h-3.5 w-3.5 mx-auto mb-1 ${m.color}`} />
                <p className="text-sm font-bold leading-tight">{m.value}</p>
                {m.sub && <p className="text-[9px] text-muted-foreground">{m.sub}</p>}
                <p className="text-[10px] text-muted-foreground mt-0.5">{m.label}</p>
              </motion.div>
            ))}
          </div>

          <Separator />

          {/* Tabs */}
          <Tabs defaultValue="info" dir="rtl">
            <TabsList className="w-full grid grid-cols-3">
              <TabsTrigger value="info">المعلومات</TabsTrigger>
              <TabsTrigger value="supply">التوريد</TabsTrigger>
              <TabsTrigger value="batch">الصلاحية</TabsTrigger>
            </TabsList>

            <TabsContent value="info" className="space-y-1 mt-3">
              {[
                { label: "الرمز", value: c.id, icon: Barcode },
                { label: "الفئة", value: c.category, icon: Package2 },
                { label: "الوحدة", value: c.unit },
                { label: "الباركود", value: c.barcode, icon: Barcode },
                { label: "الموقع التخزيني", value: c.location, icon: MapPin },
                { label: "نقطة إعادة الطلب", value: String(c.reorderLevel) },
                { label: "الحد الأقصى", value: String(c.maxStock) },
              ].map((d, i) => (
                <div key={i} className="flex justify-between items-center py-2 border-b border-muted/50 last:border-0">
                  <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                    {d.icon && <d.icon className="h-3.5 w-3.5" />}{d.label}
                  </span>
                  <span className="text-sm font-medium">{d.value}</span>
                </div>
              ))}
            </TabsContent>

            <TabsContent value="supply" className="space-y-1 mt-3">
              {[
                { label: "المورد", value: c.supplier, icon: Truck },
                { label: "تكلفة الوحدة", value: formatCurrency(c.unitCost), icon: DollarSign },
                { label: "القيمة الإجمالية", value: formatCurrency(totalValue) },
                { label: "الحرق الشهري", value: formatCurrency(monthlyBurn) },
                { label: "آخر تعبئة", value: c.lastRefill, icon: Calendar },
              ].map((d, i) => (
                <div key={i} className="flex justify-between items-center py-2 border-b border-muted/50 last:border-0">
                  <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                    {d.icon && <d.icon className="h-3.5 w-3.5" />}{d.label}
                  </span>
                  <span className="text-sm font-medium">{d.value}</span>
                </div>
              ))}
            </TabsContent>

            <TabsContent value="batch" className="space-y-3 mt-3">
              {c.expiryDate ? (
                <div className={`rounded-lg p-3 border ${isExpired ? "bg-destructive/10 border-destructive/30" : "bg-primary/5 border-primary/20"}`}>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">تاريخ الانتهاء</span>
                    <span className={`text-sm font-bold ${isExpired ? "text-destructive" : ""}`}>{c.expiryDate}</span>
                  </div>
                  {isExpired && <p className="text-xs text-destructive mt-1 font-bold">⚠️ هذا الصنف منتهي الصلاحية</p>}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">لا يوجد تاريخ انتهاء مسجل</p>
              )}
              {c.batchNumber && (
                <div className="flex justify-between items-center py-2 border-b border-muted/50">
                  <span className="text-sm text-muted-foreground">رقم الدُفعة</span>
                  <span className="text-sm font-mono font-medium">{c.batchNumber}</span>
                </div>
              )}
            </TabsContent>
          </Tabs>

          {c.notes && (
            <div className="rounded-lg bg-muted/30 p-3 mt-3">
              <p className="text-xs text-muted-foreground mb-1">ملاحظات</p>
              <p className="text-sm">{c.notes}</p>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
