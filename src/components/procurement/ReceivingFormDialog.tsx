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
import { Checkbox } from "@/components/ui/checkbox"
import { AlertTriangle, CheckCircle, PackageCheck } from "lucide-react"
import { toast } from "sonner"
import { formatCurrency, type GoodsReceipt, type ReceiptItem, type QualityCheck, type PurchaseOrder } from "@/utils/procurementHelpers"

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
  onSubmit: (grn: GoodsReceipt) => void
  nextId: string
  pendingPOs: PurchaseOrder[]
}

const defaultChecklist: QualityCheck[] = [
  { item: "فحص الكميات ومطابقتها مع أمر الشراء", passed: false },
  { item: "فحص جودة المواد والمطابقة للمواصفات", passed: false },
  { item: "فحص سلامة التغليف والتعبئة", passed: false },
  { item: "مطابقة بيانات الشحنة مع إشعار التوصيل", passed: false },
  { item: "التحقق من صلاحية المنتجات (إن وُجد)", passed: false },
]

export function ReceivingFormDialog({ open, onOpenChange, onSubmit, nextId, pendingPOs }: Props) {
  // Use pendingPOs prop instead of mock data
  const [tab, setTab] = useState("basic")
  const [poId, setPOId] = useState("")
  const [receivedBy, setReceivedBy] = useState("")
  const [invoiceNumber, setInvoiceNumber] = useState("")
  const [notes, setNotes] = useState("")
  const [items, setItems] = useState<(ReceiptItem & { _key: number })[]>([])
  const [checklist, setChecklist] = useState<QualityCheck[]>(defaultChecklist.map(c => ({ ...c })))
  const [errors, setErrors] = useState<string[]>([])

  const selectedPO = pendingPOs.find(p => p.id === poId)

  const handlePOChange = (id: string) => {
    setPOId(id)
    const po = pendingPOs.find(p => p.id === id)
    if (po) {
      setItems(po.items.map((it, i) => ({
        _key: i,
        name: it.name,
        orderedQty: it.quantity,
        receivedQty: it.quantity,
        unit: it.unit,
        condition: "جيد" as const,
        unitPrice: it.unitPrice,
      })))
    }
  }

  const updateItem = (idx: number, field: string, value: any) => {
    setItems(prev => prev.map((it, i) => i === idx ? { ...it, [field]: value } : it))
  }

  const toggleChecklist = (idx: number) => {
    setChecklist(prev => prev.map((c, i) => i === idx ? { ...c, passed: !c.passed } : c))
  }

  const allPassed = checklist.every(c => c.passed)
  const passedCount = checklist.filter(c => c.passed).length

  const matchStatus = useMemo(() => {
    if (!selectedPO) return "بانتظار الفاتورة" as const
    const qtyMatch = items.every(it => it.orderedQty === it.receivedQty)
    if (!qtyMatch) return "فرق في الكمية" as const
    return "مطابق" as const
  }, [items, selectedPO])

  const validate = (): boolean => {
    const errs: string[] = []
    if (!poId) errs.push("يجب اختيار أمر الشراء")
    if (!receivedBy.trim()) errs.push("يجب إدخال اسم المستلم")
    if (items.some(it => it.receivedQty < 0)) errs.push("الكمية المستلمة لا يمكن أن تكون سالبة")
    setErrors(errs)
    return errs.length === 0
  }

  const handleSubmit = () => {
    if (!validate()) { setTab("review"); return }
    if (!selectedPO) return
    const grn: GoodsReceipt = {
      id: nextId,
      poId,
      vendor: selectedPO.vendor,
      receivedDate: new Date().toISOString(),
      receivedBy,
      status: items.every(it => it.receivedQty >= it.orderedQty) ? "مستلم بالكامل" : "مستلم جزئياً",
      matchStatus,
      items: items.map(({ _key, ...rest }) => rest),
      invoiceNumber: invoiceNumber || undefined,
      notes: notes || undefined,
      qualityChecklist: checklist,
    }
    onSubmit(grn)
    toast.success("تم تسجيل الاستلام بنجاح")
    onOpenChange(false)
    // Reset
    setPOId(""); setReceivedBy(""); setInvoiceNumber(""); setNotes("")
    setItems([]); setChecklist(defaultChecklist.map(c => ({ ...c }))); setTab("basic")
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>إنشاء محضر استلام مواد جديد</DialogTitle></DialogHeader>
        {pendingPOs.length === 0 ? (
          <p className="text-muted-foreground text-center py-8">لا توجد أوامر شراء بانتظار الاستلام</p>
        ) : (
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="w-full grid grid-cols-4">
              <TabsTrigger value="basic">بيانات الاستلام</TabsTrigger>
              <TabsTrigger value="items">الأصناف</TabsTrigger>
              <TabsTrigger value="quality">فحص الجودة</TabsTrigger>
              <TabsTrigger value="review">مراجعة وحفظ</TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>أمر الشراء *</Label>
                <Select value={poId} onValueChange={handlePOChange}>
                  <SelectTrigger><SelectValue placeholder="اختر أمر الشراء..." /></SelectTrigger>
                  <SelectContent>
                    {pendingPOs.map(p => <SelectItem key={p.id} value={p.id}>{p.id} - {p.vendor} ({formatCurrency(p.totalAmount)})</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              {selectedPO && (
                <Card className="bg-muted/30">
                  <CardContent className="p-3 grid grid-cols-2 gap-2 text-sm">
                    <div><span className="text-muted-foreground">المورد:</span> {selectedPO.vendor}</div>
                    <div><span className="text-muted-foreground">القيمة:</span> {formatCurrency(selectedPO.totalAmount)}</div>
                    <div><span className="text-muted-foreground">الأصناف:</span> {selectedPO.items.length} صنف</div>
                    <div><span className="text-muted-foreground">التسليم المتوقع:</span> {selectedPO.expectedDelivery?.split("T")[0]}</div>
                  </CardContent>
                </Card>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>المستلم *</Label><Input value={receivedBy} onChange={e => setReceivedBy(e.target.value)} placeholder="اسم أمين المستودع" /></div>
                <div className="space-y-2"><Label>رقم الفاتورة</Label><Input value={invoiceNumber} onChange={e => setInvoiceNumber(e.target.value)} placeholder="اختياري" /></div>
              </div>
              <div className="space-y-2"><Label>ملاحظات</Label><Textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="أي ملاحظات على الشحنة..." rows={2} /></div>
              <div className="flex justify-end"><Button onClick={() => setTab("items")} disabled={!poId}>التالي →</Button></div>
            </TabsContent>

            <TabsContent value="items" className="space-y-4 mt-4">
              {items.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">اختر أمر شراء أولاً</p>
              ) : (
                <>
                  <Table>
                    <TableHeader><TableRow>
                      <TableHead className="text-right">الصنف</TableHead>
                      <TableHead className="text-right">المطلوب</TableHead>
                      <TableHead className="text-right">المستلم</TableHead>
                      <TableHead className="text-right">الوحدة</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      {items.map((it, i) => (
                        <TableRow key={it._key} className={it.receivedQty < it.orderedQty ? "bg-warning/5" : ""}>
                          <TableCell className="font-medium">{it.name}</TableCell>
                          <TableCell>{it.orderedQty}</TableCell>
                          <TableCell>
                            <Input type="number" min={0} max={it.orderedQty * 2} className="w-20 h-8" value={it.receivedQty} onChange={e => updateItem(i, "receivedQty", Number(e.target.value))} />
                          </TableCell>
                          <TableCell>{it.unit}</TableCell>
                          <TableCell>
                            <Select value={it.condition} onValueChange={v => updateItem(i, "condition", v)}>
                              <SelectTrigger className="w-24 h-8"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="جيد">جيد</SelectItem>
                                <SelectItem value="تالف">تالف</SelectItem>
                                <SelectItem value="مرفوض">مرفوض</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  <div className="flex justify-between">
                    <Button variant="outline" onClick={() => setTab("basic")}>← السابق</Button>
                    <Button onClick={() => setTab("quality")}>التالي →</Button>
                  </div>
                </>
              )}
            </TabsContent>

            <TabsContent value="quality" className="space-y-4 mt-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-bold text-sm">قائمة فحص الجودة</h4>
                <Badge variant="outline">{passedCount}/{checklist.length} ناجح</Badge>
              </div>
              <div className="space-y-2">
                {checklist.map((qc, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 border rounded-lg hover:bg-muted/30 cursor-pointer" onClick={() => toggleChecklist(i)}>
                    <Checkbox checked={qc.passed} onCheckedChange={() => toggleChecklist(i)} />
                    <span className={`text-sm flex-1 ${qc.passed ? "line-through text-muted-foreground" : ""}`}>{qc.item}</span>
                    {qc.passed ? <CheckCircle className="h-4 w-4 text-success" /> : <AlertTriangle className="h-4 w-4 text-muted-foreground" />}
                  </div>
                ))}
              </div>
              <div className="flex justify-between">
                <Button variant="outline" onClick={() => setTab("items")}>← السابق</Button>
                <Button onClick={() => setTab("review")}>التالي →</Button>
              </div>
            </TabsContent>

            <TabsContent value="review" className="space-y-4 mt-4">
              {errors.length > 0 && (
                <Card className="border-destructive/30 bg-destructive/5">
                  <CardContent className="p-3">
                    <div className="flex items-center gap-2 mb-2"><AlertTriangle className="h-4 w-4 text-destructive" /><span className="font-bold text-sm text-destructive">يرجى التصحيح:</span></div>
                    <ul className="text-sm text-destructive space-y-1 list-disc list-inside">{errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
                  </CardContent>
                </Card>
              )}
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-muted-foreground">رقم GRN:</span> <span className="font-mono font-bold">{nextId}</span></div>
                <div><span className="text-muted-foreground">أمر الشراء:</span> <span className="font-mono">{poId}</span></div>
                <div><span className="text-muted-foreground">المورد:</span> {selectedPO?.vendor}</div>
                <div><span className="text-muted-foreground">المستلم:</span> {receivedBy}</div>
                <div><span className="text-muted-foreground">المطابقة:</span> <Badge variant="outline">{matchStatus}</Badge></div>
                <div><span className="text-muted-foreground">الجودة:</span> <Badge variant="outline" className={allPassed ? "border-success/50 text-success" : ""}>{passedCount}/{checklist.length} ناجح</Badge></div>
              </div>
              {items.some(it => it.receivedQty < it.orderedQty || it.condition !== "جيد") && (
                <Card className="border-warning/30 bg-warning/5">
                  <CardContent className="p-3 text-sm">
                    <AlertTriangle className="h-4 w-4 text-warning inline ml-1" />
                    يوجد فروقات في الكميات أو حالة بعض الأصناف — يُنصح بإنشاء تقرير عدم مطابقة (NCR) بعد الحفظ
                  </CardContent>
                </Card>
              )}
              <DialogFooter className="gap-2">
                <Button variant="outline" onClick={() => setTab("quality")}>← السابق</Button>
                <Button onClick={handleSubmit}><PackageCheck className="h-4 w-4 ml-1" />تسجيل الاستلام</Button>
              </DialogFooter>
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  )
}
