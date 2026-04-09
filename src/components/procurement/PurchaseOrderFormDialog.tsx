import { useState, useMemo } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Plus, Trash2, CheckCircle, AlertTriangle, FileCheck, Package, Paperclip } from "lucide-react"
import { toast } from "sonner"
import { formatCurrency, type PurchaseOrder, type POItem, type RequisitionCategory } from "@/utils/procurementHelpers"
import { usePurchaseRequisitions } from "@/hooks/useProcurementData"
import AttachmentManager, { type AttachmentInfo } from "@/components/facilities/AttachmentManager"

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
  onSubmit: (po: Omit<PurchaseOrder, "id">) => void
  editPO?: PurchaseOrder | null
}

const defaultItem: POItem = { name: "", quantity: 1, unit: "قطعة", unitPrice: 0, total: 0 }

export function PurchaseOrderFormDialog({ open, onOpenChange, onSubmit, editPO }: Props) {
  const { data: dbReqs = [] } = usePurchaseRequisitions()
  const requisitions = dbReqs.map((r: any) => ({ id: r.pr_number || r.id, title: r.title || "", status: r.status || "", department: r.department || "", category: r.category || "تشغيلي", items: Array.isArray(r.items) ? r.items : [], totalEstimate: (r as any).total_estimate || (Array.isArray(r.items) ? r.items.reduce((s: number, i: any) => s + (i.quantity || 0) * (i.estimatedPrice || 0), 0) : 0) }))
  const approvedReqs = requisitions.filter((r: any) => r.status === "معتمد" || r.status === "محول لأمر شراء")

  const [tab, setTab] = useState("basic")
  const [requisitionId, setRequisitionId] = useState(editPO?.requisitionId || "")
  const [vendor, setVendor] = useState(editPO?.vendor || "")
  const [expectedDelivery, setExpectedDelivery] = useState(editPO?.expectedDelivery?.split("T")[0] || "")
  const [paymentTerms, setPaymentTerms] = useState(editPO?.paymentTerms || "")
  const [deliveryTerms, setDeliveryTerms] = useState(editPO?.deliveryTerms || "")
  const [category, setCategory] = useState<RequisitionCategory>(editPO?.category || "تشغيلي")
  const [items, setItems] = useState<POItem[]>(editPO?.items || [{ ...defaultItem }])
  const [attachments, setAttachments] = useState<AttachmentInfo[]>([])
  const [errors, setErrors] = useState<string[]>([])

  // Auto-populate from requisition
  const handleReqChange = (reqId: string) => {
    setRequisitionId(reqId)
    const req = requisitions.find(r => r.id === reqId)
    if (req) {
      setCategory(req.category)
      setItems(req.items.map(i => ({ name: i.name, quantity: i.quantity, unit: i.unit, unitPrice: i.estimatedPrice, total: i.quantity * i.estimatedPrice })))
    }
  }

  const totalAmount = useMemo(() => items.reduce((s, i) => s + i.quantity * i.unitPrice, 0), [items])

  const updateItem = (idx: number, field: keyof POItem, value: string | number) => {
    setItems(prev => prev.map((it, i) => {
      if (i !== idx) return it
      const updated = { ...it, [field]: value }
      updated.total = updated.quantity * updated.unitPrice
      return updated
    }))
  }

  const validate = (): boolean => {
    const errs: string[] = []
    if (!editPO && !requisitionId) errs.push("يجب اختيار طلب الاحتياج")
    if (!vendor.trim()) errs.push("يجب إدخال اسم المورد")
    if (!expectedDelivery) errs.push("يجب تحديد تاريخ التسليم المتوقع")
    if (!paymentTerms.trim()) errs.push("يجب إدخال شروط الدفع")
    if (items.length === 0) errs.push("يجب إضافة صنف واحد على الأقل")
    items.forEach((it, i) => {
      if (!it.name.trim()) errs.push(`الصنف ${i + 1}: الاسم مطلوب`)
      if (it.quantity <= 0) errs.push(`الصنف ${i + 1}: الكمية يجب أن تكون أكبر من صفر`)
      if (it.unitPrice <= 0) errs.push(`الصنف ${i + 1}: السعر يجب أن يكون أكبر من صفر`)
    })
    setErrors(errs)
    return errs.length === 0
  }

  const handleSubmit = (asDraft: boolean) => {
    if (!validate()) {
      setTab("review")
      return
    }
    onSubmit({
      requisitionId: requisitionId || editPO?.requisitionId || "",
      vendor,
      items: items.map(i => ({ ...i, total: i.quantity * i.unitPrice })),
      status: asDraft ? "مسودة" : "صادر",
      totalAmount,
      createdAt: editPO?.createdAt || new Date().toISOString(),
      expectedDelivery,
      paymentTerms,
      deliveryTerms,
      approvedBy: asDraft ? "" : "سعد محمد الحربي",
      category,
    })
    toast.success(editPO ? "تم حفظ التعديلات" : asDraft ? "تم حفظ المسودة" : "تم إصدار أمر الشراء")
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{editPO ? `تعديل أمر الشراء ${editPO.id}` : "إنشاء أمر شراء جديد"}</DialogTitle></DialogHeader>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="w-full grid grid-cols-5">
            <TabsTrigger value="basic">بيانات أساسية</TabsTrigger>
            <TabsTrigger value="items">الأصناف</TabsTrigger>
            <TabsTrigger value="terms">الشروط</TabsTrigger>
            <TabsTrigger value="attachments"><Paperclip className="h-3.5 w-3.5 ml-1" />المرفقات</TabsTrigger>
            <TabsTrigger value="review">مراجعة</TabsTrigger>
          </TabsList>

          <TabsContent value="basic" className="space-y-4 mt-4">
            {!editPO && (
              <div className="space-y-2">
                <Label>طلب الاحتياج المعتمد *</Label>
                <Select value={requisitionId} onValueChange={handleReqChange}>
                  <SelectTrigger><SelectValue placeholder="اختر الطلب..." /></SelectTrigger>
                  <SelectContent>
                    {approvedReqs.map(r => <SelectItem key={r.id} value={r.id}>{r.id} - {r.title} ({formatCurrency((r as any).totalEstimate || 0)})</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-2"><Label>المورد *</Label><Input value={vendor} onChange={e => setVendor(e.target.value)} placeholder="اسم المورد" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>التسليم المتوقع *</Label><Input type="date" value={expectedDelivery} onChange={e => setExpectedDelivery(e.target.value)} /></div>
              <div className="space-y-2">
                <Label>الفئة</Label>
                <Select value={category} onValueChange={v => setCategory(v as RequisitionCategory)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="تشغيلي">تشغيلي</SelectItem>
                    <SelectItem value="أصل رأسمالي">أصل رأسمالي</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex justify-end"><Button onClick={() => setTab("items")}>التالي →</Button></div>
          </TabsContent>

          <TabsContent value="items" className="space-y-4 mt-4">
            <div className="space-y-3">
              {items.map((item, i) => (
                <div key={i} className="border rounded-lg p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">الصنف {i + 1}</span>
                    {items.length > 1 && <Button size="icon" variant="ghost" onClick={() => setItems(prev => prev.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Input placeholder="اسم الصنف" value={item.name} onChange={e => updateItem(i, "name", e.target.value)} />
                    <Input placeholder="الوحدة" value={item.unit} onChange={e => updateItem(i, "unit", e.target.value)} />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="space-y-1">
                      <Label className="text-xs">الكمية</Label>
                      <Input type="number" min={1} value={item.quantity} onChange={e => updateItem(i, "quantity", Number(e.target.value))} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">سعر الوحدة</Label>
                      <Input type="number" min={0} value={item.unitPrice} onChange={e => updateItem(i, "unitPrice", Number(e.target.value))} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">الإجمالي</Label>
                      <Input disabled value={formatCurrency(item.quantity * item.unitPrice)} className="font-bold" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <Button variant="outline" className="w-full" onClick={() => setItems(prev => [...prev, { ...defaultItem }])}><Plus className="h-4 w-4 ml-1" />إضافة صنف</Button>
            <Card className="bg-primary/5 border-primary/20">
              <CardContent className="p-3 flex items-center justify-between">
                <span className="font-bold">الإجمالي الكلي</span>
                <span className="text-xl font-bold text-primary">{formatCurrency(totalAmount)}</span>
              </CardContent>
            </Card>
            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setTab("basic")}>← السابق</Button>
              <Button onClick={() => setTab("terms")}>التالي →</Button>
            </div>
          </TabsContent>

          <TabsContent value="terms" className="space-y-4 mt-4">
            <div className="space-y-2"><Label>شروط الدفع *</Label><Input value={paymentTerms} onChange={e => setPaymentTerms(e.target.value)} placeholder="مثال: 30 يوم من تاريخ الاستلام" /></div>
            <div className="space-y-2"><Label>شروط التوريد</Label><Textarea value={deliveryTerms} onChange={e => setDeliveryTerms(e.target.value)} placeholder="شروط ومكان وطريقة التسليم..." rows={3} /></div>
            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setTab("items")}>← السابق</Button>
              <Button onClick={() => setTab("attachments")}>التالي →</Button>
            </div>
          </TabsContent>

          <TabsContent value="attachments" className="space-y-4 mt-4">
            <AttachmentManager
              recordId={editPO?.id || "new-po"}
              attachments={attachments}
              onAttachmentsChange={setAttachments}
            />
            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setTab("terms")}>← السابق</Button>
              <Button onClick={() => setTab("review")}>التالي →</Button>
            </div>
          </TabsContent>

          <TabsContent value="review" className="space-y-4 mt-4">
            {errors.length > 0 && (
              <Card className="border-destructive/30 bg-destructive/5">
                <CardContent className="p-3">
                  <div className="flex items-center gap-2 mb-2"><AlertTriangle className="h-4 w-4 text-destructive" /><span className="font-bold text-sm text-destructive">يرجى تصحيح الأخطاء التالية:</span></div>
                  <ul className="text-sm text-destructive space-y-1 list-disc list-inside">
                    {errors.map((e, i) => <li key={i}>{e}</li>)}
                  </ul>
                </CardContent>
              </Card>
            )}
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><span className="text-muted-foreground">طلب الاحتياج:</span> <span className="font-mono">{requisitionId || editPO?.requisitionId}</span></div>
              <div><span className="text-muted-foreground">المورد:</span> <span className="font-medium">{vendor}</span></div>
              <div><span className="text-muted-foreground">التسليم المتوقع:</span> {expectedDelivery}</div>
              <div><span className="text-muted-foreground">شروط الدفع:</span> {paymentTerms}</div>
              <div><span className="text-muted-foreground">الفئة:</span> <Badge variant="outline">{category}</Badge></div>
              <div><span className="text-muted-foreground">الإجمالي:</span> <span className="font-bold text-primary">{formatCurrency(totalAmount)}</span></div>
            </div>
            {deliveryTerms && <div className="text-sm"><span className="text-muted-foreground">شروط التوريد:</span> {deliveryTerms}</div>}
            <Table>
              <TableHeader><TableRow>
                <TableHead className="text-right">الصنف</TableHead>
                <TableHead className="text-right">الكمية</TableHead>
                <TableHead className="text-right">الوحدة</TableHead>
                <TableHead className="text-right">سعر الوحدة</TableHead>
                <TableHead className="text-right">الإجمالي</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {items.map((it, i) => (
                  <TableRow key={i}>
                    <TableCell>{it.name}</TableCell>
                    <TableCell>{it.quantity}</TableCell>
                    <TableCell>{it.unit}</TableCell>
                    <TableCell>{formatCurrency(it.unitPrice)}</TableCell>
                    <TableCell className="font-bold">{formatCurrency(it.quantity * it.unitPrice)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setTab("terms")}>← السابق</Button>
              <Button variant="outline" onClick={() => handleSubmit(true)}><FileCheck className="h-4 w-4 ml-1" />حفظ كمسودة</Button>
              <Button onClick={() => handleSubmit(false)}><Package className="h-4 w-4 ml-1" />إصدار أمر الشراء</Button>
            </DialogFooter>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
