import { useState, useMemo } from "react"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { Progress } from "@/components/ui/progress"
import { CheckCircle, AlertTriangle, XCircle, FileWarning, Printer, Scale, ShieldCheck, ShieldAlert, ArrowLeftRight } from "lucide-react"
import { toast } from "sonner"
import {
  formatCurrency, formatDate, getMatchStatusColor, getNCRStatusColor,
  type GoodsReceipt, type NCR, type QualityCheck
} from "@/utils/procurementHelpers"
import { usePurchaseOrders } from "@/hooks/useProcurementData"
import { buildGRNPrintHTML } from "@/utils/procurementPrintTemplates"

interface Props {
  receipt: GoodsReceipt | null
  onClose: () => void
  ncrs: NCR[]
  onUpdateReceipt: (updated: GoodsReceipt) => void
  onAutoNCR: (receipt: GoodsReceipt, failedChecks: QualityCheck[]) => void
}

const SEVERITY_COLORS: Record<string, string> = {
  "منخفضة": "bg-muted text-muted-foreground",
  "متوسطة": "bg-warning/15 text-warning",
  "عالية": "bg-orange-500/15 text-orange-600",
  "حرجة": "bg-destructive/15 text-destructive",
}

export function ReceivingDetailDialog({ receipt, onClose, ncrs, onUpdateReceipt, onAutoNCR }: Props) {
  const { data: dbPOs = [] } = usePurchaseOrders()
  const [tab, setTab] = useState("info")
  const [inspectionNotes, setInspectionNotes] = useState<Record<number, string>>({})

  const poRaw = receipt ? dbPOs.find((p: any) => (p.po_number || p.id) === receipt.poId) : null
  const po = poRaw ? { ...poRaw, items: Array.isArray(poRaw.items) ? poRaw.items : [] } as any : null
  const relatedNCRs = receipt ? ncrs.filter(n => n.grnId === receipt.id) : []
  const qualityChecklist = receipt?.qualityChecklist || []
  const passedCount = qualityChecklist.filter(q => q.passed).length
  const qualityScore = qualityChecklist.length > 0 ? Math.round((passedCount / qualityChecklist.length) * 100) : 0

  // 3-Way match calculation per item
  const itemMatches = useMemo(() => {
    if (!po || !receipt) return []
    return receipt.items.map(item => {
      const poItem = po.items.find(p => p.name === item.name)
      const qtyVariance = item.orderedQty - item.receivedQty
      const priceVariance = (item.unitPrice || 0) - (item.invoiceUnitPrice || item.unitPrice || 0)
      const poTotal = (poItem?.unitPrice || item.unitPrice || 0) * item.orderedQty
      const grnTotal = (item.unitPrice || 0) * item.receivedQty
      const invTotal = (item.invoiceUnitPrice || item.unitPrice || 0) * item.receivedQty
      const isQtyMatch = qtyVariance === 0
      const isPriceMatch = priceVariance === 0
      return {
        name: item.name,
        unit: item.unit,
        poQty: item.orderedQty,
        grnQty: item.receivedQty,
        qtyVariance,
        poPrice: poItem?.unitPrice || item.unitPrice || 0,
        grnPrice: item.unitPrice || 0,
        invPrice: item.invoiceUnitPrice || item.unitPrice || 0,
        priceVariance,
        poTotal, grnTotal, invTotal,
        isQtyMatch, isPriceMatch,
        condition: item.condition,
        status: isQtyMatch && isPriceMatch && item.condition === "جيد" ? "مطابق" : "فرق"
      }
    })
  }, [receipt, po])

  if (!receipt) return null

  const totalPO = itemMatches.reduce((s, m) => s + m.poTotal, 0)
  const totalGRN = itemMatches.reduce((s, m) => s + m.grnTotal, 0)
  const totalINV = itemMatches.reduce((s, m) => s + m.invTotal, 0)

  const handleToggleCheck = (idx: number) => {
    if (!receipt.qualityChecklist) return
    const updated = { ...receipt }
    updated.qualityChecklist = updated.qualityChecklist!.map((q, i) =>
      i === idx ? { ...q, passed: !q.passed, notes: inspectionNotes[i] || q.notes } : q
    )
    onUpdateReceipt(updated)
  }

  const handleCompleteInspection = () => {
    if (!receipt.qualityChecklist) return
    const failed = receipt.qualityChecklist.filter(q => !q.passed)
    if (failed.length > 0) {
      onAutoNCR(receipt, failed)
      toast.warning(`تم توليد NCR تلقائياً — ${failed.length} بند فحص فاشل`)
    } else {
      toast.success("جميع بنود الفحص ناجحة — لا حاجة لتقرير عدم مطابقة")
    }
  }

  const handlePrint = () => {
    const html = buildGRNPrintHTML(receipt)
    const w = window.open("", "_blank")
    if (!w) return
    w.document.write(html)
    w.document.close()
    w.print()
  }

  return (
    <Sheet open={!!receipt} onOpenChange={onClose}>
      <SheetContent side="left" className="w-[580px] sm:max-w-[620px] p-0 flex flex-col gap-0" dir="rtl">
        {/* Header */}
        <div className="bg-gradient-to-l from-primary/8 to-primary/3 px-5 pt-5 pb-4 border-b border-border/40">
          <SheetHeader className="space-y-2">
            <SheetTitle className="flex items-center gap-2.5 text-base">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Scale className="h-4 w-4 text-primary" />
              </div>
              <span className="font-mono text-primary">{receipt.id}</span>
              <Badge className={getMatchStatusColor(receipt.matchStatus)}>{receipt.matchStatus}</Badge>
              <Badge variant="outline">{receipt.status}</Badge>
            </SheetTitle>
          </SheetHeader>
          <div className="flex gap-2 mt-3 pr-[42px]">
            <Button size="sm" variant="outline" className="h-7 gap-1.5 text-xs" onClick={handlePrint}><Printer className="h-3 w-3" />طباعة</Button>
          </div>
        </div>

        <ScrollArea className="flex-1 px-5 py-4">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="w-full grid grid-cols-5">
            <TabsTrigger value="info">التفاصيل</TabsTrigger>
            <TabsTrigger value="items">الأصناف</TabsTrigger>
            <TabsTrigger value="quality" className="relative">
              فحص الجودة
              {qualityChecklist.length > 0 && qualityScore < 100 && (
                <span className="absolute -top-1 -left-1 h-2 w-2 rounded-full bg-warning animate-pulse" />
              )}
            </TabsTrigger>
            <TabsTrigger value="match">المطابقة الثلاثية</TabsTrigger>
            <TabsTrigger value="ncr">
              NCR
              {relatedNCRs.length > 0 && <Badge className="mr-1 h-5 bg-destructive/15 text-destructive text-[10px]">{relatedNCRs.length}</Badge>}
            </TabsTrigger>
          </TabsList>

          {/* INFO TAB */}
          <TabsContent value="info" className="mt-4 space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
              <div><span className="text-muted-foreground">أمر الشراء:</span> <span className="font-mono font-bold">{receipt.poId}</span></div>
              <div><span className="text-muted-foreground">المورد:</span> <span className="font-medium">{receipt.vendor}</span></div>
              <div><span className="text-muted-foreground">تاريخ الاستلام:</span> {formatDate(receipt.receivedDate)}</div>
              <div><span className="text-muted-foreground">المستلم:</span> {receipt.receivedBy || "—"}</div>
              <div><span className="text-muted-foreground">رقم الفاتورة:</span> <span className="font-mono">{receipt.invoiceNumber || "—"}</span></div>
              {receipt.invoiceAmount && <div><span className="text-muted-foreground">مبلغ الفاتورة:</span> <span className="font-bold">{formatCurrency(receipt.invoiceAmount)}</span></div>}
            </div>
            {receipt.notes && (
              <Card className="border-warning/30 bg-warning/5"><CardContent className="p-3 text-sm"><AlertTriangle className="h-4 w-4 text-warning inline ml-1" />{receipt.notes}</CardContent></Card>
            )}
            {/* Summary cards */}
            <div className="grid grid-cols-3 gap-3">
              <Card><CardContent className="p-4 text-center">
                <div className="text-2xl font-bold">{receipt.items.length}</div>
                <div className="text-xs text-muted-foreground">عدد الأصناف</div>
              </CardContent></Card>
              <Card><CardContent className="p-4 text-center">
                <div className="text-2xl font-bold">{qualityScore}%</div>
                <div className="text-xs text-muted-foreground">نسبة اجتياز الجودة</div>
                <Progress value={qualityScore} className="h-2 mt-2" />
              </CardContent></Card>
              <Card><CardContent className="p-4 text-center">
                <div className="text-2xl font-bold">{relatedNCRs.length}</div>
                <div className="text-xs text-muted-foreground">تقارير عدم مطابقة</div>
              </CardContent></Card>
            </div>
          </TabsContent>

          {/* ITEMS TAB */}
          <TabsContent value="items" className="mt-4">
            <Table>
              <TableHeader><TableRow>
                <TableHead className="text-right">#</TableHead>
                <TableHead className="text-right">الصنف</TableHead>
                <TableHead className="text-right">المطلوب</TableHead>
                <TableHead className="text-right">المستلم</TableHead>
                <TableHead className="text-right">الفرق</TableHead>
                <TableHead className="text-right">الوحدة</TableHead>
                <TableHead className="text-right">سعر PO</TableHead>
                <TableHead className="text-right">سعر الفاتورة</TableHead>
                <TableHead className="text-right">الحالة</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {receipt.items.map((item, i) => {
                  const diff = item.orderedQty - item.receivedQty
                  return (
                    <TableRow key={i} className={diff > 0 || item.condition !== "جيد" ? "bg-warning/5" : ""}>
                      <TableCell className="text-xs text-muted-foreground">{i + 1}</TableCell>
                      <TableCell className="font-medium">{item.name}</TableCell>
                      <TableCell>{item.orderedQty}</TableCell>
                      <TableCell className={diff > 0 ? "text-warning font-bold" : "font-bold"}>{item.receivedQty}</TableCell>
                      <TableCell className={diff > 0 ? "text-destructive font-bold" : "text-success"}>
                        {diff === 0 ? "✓" : `-${diff}`}
                      </TableCell>
                      <TableCell>{item.unit}</TableCell>
                      <TableCell>{item.unitPrice ? formatCurrency(item.unitPrice) : "—"}</TableCell>
                      <TableCell className={item.invoiceUnitPrice && item.unitPrice && item.invoiceUnitPrice !== item.unitPrice ? "text-destructive font-bold" : ""}>
                        {item.invoiceUnitPrice ? formatCurrency(item.invoiceUnitPrice) : "—"}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={item.condition !== "جيد" ? "border-destructive/50 text-destructive" : "border-success/50 text-success"}>
                          {item.condition}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </TabsContent>

          {/* QUALITY INSPECTION TAB */}
          <TabsContent value="quality" className="mt-4 space-y-4">
            {qualityChecklist.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">لا توجد قائمة فحص لهذا الاستلام</p>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {qualityScore === 100 ? (
                      <ShieldCheck className="h-6 w-6 text-success" />
                    ) : (
                      <ShieldAlert className="h-6 w-6 text-warning" />
                    )}
                    <div>
                      <h4 className="font-bold">نتيجة الفحص: {qualityScore}%</h4>
                      <p className="text-xs text-muted-foreground">{passedCount} من {qualityChecklist.length} بند ناجح</p>
                    </div>
                  </div>
                  <Badge className={qualityScore === 100 ? "bg-success/15 text-success" : qualityScore >= 50 ? "bg-warning/15 text-warning" : "bg-destructive/15 text-destructive"}>
                    {qualityScore === 100 ? "ناجح" : qualityScore >= 50 ? "جزئي" : "فاشل"}
                  </Badge>
                </div>
                <Progress value={qualityScore} className="h-3" />

                <div className="space-y-2">
                  {qualityChecklist.map((qc, i) => (
                    <div key={i} className={`border rounded-lg p-4 transition-colors ${qc.passed ? "border-success/30 bg-success/5" : "border-destructive/30 bg-destructive/5"}`}>
                      <div className="flex items-center gap-3 cursor-pointer" onClick={() => handleToggleCheck(i)}>
                        {qc.passed ? (
                          <CheckCircle className="h-5 w-5 text-success shrink-0" />
                        ) : (
                          <XCircle className="h-5 w-5 text-destructive shrink-0" />
                        )}
                        <span className={`font-medium text-sm flex-1 ${qc.passed ? "" : ""}`}>{qc.item}</span>
                        <Badge className={qc.passed ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"}>
                          {qc.passed ? "ناجح ✓" : "فاشل ✗"}
                        </Badge>
                      </div>
                      <div className="mt-2 mr-8">
                        <Textarea
                          placeholder="ملاحظات الفحص..."
                          value={inspectionNotes[i] ?? qc.notes ?? ""}
                          onChange={e => setInspectionNotes(prev => ({ ...prev, [i]: e.target.value }))}
                          className="h-16 text-xs"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {receipt.status !== "بانتظار الاستلام" && (
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => {
                      const updated = { ...receipt }
                      updated.qualityChecklist = qualityChecklist.map((q, i) => ({
                        ...q, notes: inspectionNotes[i] || q.notes
                      }))
                      onUpdateReceipt(updated)
                      toast.success("تم حفظ ملاحظات الفحص")
                    }}>حفظ الملاحظات</Button>
                    <Button onClick={handleCompleteInspection} className={qualityScore < 100 ? "bg-destructive hover:bg-destructive/90" : ""}>
                      <FileWarning className="h-4 w-4 ml-1" />
                      {qualityScore < 100 ? "إنهاء الفحص وتوليد NCR" : "إنهاء الفحص — ناجح"}
                    </Button>
                  </div>
                )}
              </>
            )}
          </TabsContent>

          {/* 3-WAY MATCH TAB */}
          <TabsContent value="match" className="mt-4 space-y-4">
            {!po ? (
              <p className="text-muted-foreground text-center py-8">لا تتوفر بيانات أمر الشراء</p>
            ) : (
              <>
                {/* Visual 3-pillar summary */}
                <div className="grid grid-cols-3 gap-3">
                  <Card className="border-primary/30">
                    <CardContent className="p-4 text-center space-y-1">
                      <Scale className="h-5 w-5 text-primary mx-auto" />
                      <div className="text-xs text-muted-foreground">أمر الشراء PO</div>
                      <div className="text-lg font-bold">{formatCurrency(totalPO)}</div>
                      <div className="font-mono text-xs text-primary">{receipt.poId}</div>
                    </CardContent>
                  </Card>
                  <Card className="border-success/30">
                    <CardContent className="p-4 text-center space-y-1">
                      <ArrowLeftRight className="h-5 w-5 text-success mx-auto" />
                      <div className="text-xs text-muted-foreground">محضر الاستلام GRN</div>
                      <div className="text-lg font-bold">{formatCurrency(totalGRN)}</div>
                      <div className="font-mono text-xs text-success">{receipt.id}</div>
                    </CardContent>
                  </Card>
                  <Card className="border-warning/30">
                    <CardContent className="p-4 text-center space-y-1">
                      <FileWarning className="h-5 w-5 text-warning mx-auto" />
                      <div className="text-xs text-muted-foreground">الفاتورة Invoice</div>
                      <div className="text-lg font-bold">{receipt.invoiceAmount ? formatCurrency(totalINV) : "—"}</div>
                      <div className="font-mono text-xs text-warning">{receipt.invoiceNumber || "بانتظار"}</div>
                    </CardContent>
                  </Card>
                </div>

                {/* Variance indicator */}
                {totalPO > 0 && (
                  <div className="flex items-center justify-center gap-4 py-2">
                    <div className="text-center">
                      <div className="text-xs text-muted-foreground">فرق PO ↔ GRN</div>
                      <Badge className={totalPO === totalGRN ? "bg-success/15 text-success" : "bg-warning/15 text-warning"}>
                        {totalPO === totalGRN ? "مطابق" : `${formatCurrency(totalPO - totalGRN)} (${((totalPO - totalGRN) / totalPO * 100).toFixed(1)}%)`}
                      </Badge>
                    </div>
                    <div className="text-center">
                      <div className="text-xs text-muted-foreground">فرق PO ↔ فاتورة</div>
                      <Badge className={totalPO === totalINV ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"}>
                        {!receipt.invoiceAmount ? "بانتظار" : totalPO === totalINV ? "مطابق" : `${formatCurrency(totalPO - totalINV)} (${((totalPO - totalINV) / totalPO * 100).toFixed(1)}%)`}
                      </Badge>
                    </div>
                  </div>
                )}

                {/* Item-level comparison */}
                <Table>
                  <TableHeader><TableRow>
                    <TableHead className="text-right">الصنف</TableHead>
                    <TableHead className="text-right text-primary">كمية PO</TableHead>
                    <TableHead className="text-right text-success">كمية GRN</TableHead>
                    <TableHead className="text-right">فرق الكمية</TableHead>
                    <TableHead className="text-right text-primary">سعر PO</TableHead>
                    <TableHead className="text-right text-warning">سعر الفاتورة</TableHead>
                    <TableHead className="text-right">فرق السعر</TableHead>
                    <TableHead className="text-right">النتيجة</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {itemMatches.map((m, i) => (
                      <TableRow key={i} className={m.status !== "مطابق" ? "bg-warning/5" : ""}>
                        <TableCell className="font-medium text-sm">{m.name}</TableCell>
                        <TableCell className="font-mono">{m.poQty}</TableCell>
                        <TableCell className={`font-mono font-bold ${!m.isQtyMatch ? "text-warning" : ""}`}>{m.grnQty}</TableCell>
                        <TableCell className={m.qtyVariance !== 0 ? "text-destructive font-bold" : "text-success"}>
                          {m.qtyVariance === 0 ? "✓" : `-${m.qtyVariance}`}
                        </TableCell>
                        <TableCell className="font-mono">{formatCurrency(m.poPrice)}</TableCell>
                        <TableCell className={`font-mono ${!m.isPriceMatch ? "text-destructive font-bold" : ""}`}>{formatCurrency(m.invPrice)}</TableCell>
                        <TableCell className={m.priceVariance !== 0 ? "text-destructive font-bold" : "text-success"}>
                          {m.priceVariance === 0 ? "✓" : formatCurrency(m.priceVariance)}
                        </TableCell>
                        <TableCell>
                          {m.status === "مطابق" ? (
                            <CheckCircle className="h-4 w-4 text-success" />
                          ) : (
                            <AlertTriangle className="h-4 w-4 text-warning" />
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </>
            )}
          </TabsContent>

          {/* NCR TAB */}
          <TabsContent value="ncr" className="mt-4 space-y-4">
            {relatedNCRs.length === 0 ? (
              <div className="text-center py-8 space-y-2">
                <ShieldCheck className="h-10 w-10 text-success mx-auto" />
                <p className="text-muted-foreground">لا توجد تقارير عدم مطابقة لهذا الاستلام</p>
              </div>
            ) : (
              relatedNCRs.map(n => (
                <Card key={n.id} className="border-destructive/20">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-primary font-bold">{n.id}</span>
                        <Badge className={getNCRStatusColor(n.status)}>{n.status}</Badge>
                        <Badge variant="outline">{n.type}</Badge>
                        <Badge className={SEVERITY_COLORS[n.severity]}>{n.severity}</Badge>
                      </div>
                      <span className="text-xs text-muted-foreground">{formatDate(n.createdAt)}</span>
                    </div>
                    <p className="text-sm">{n.description}</p>
                    {n.correctiveAction && (
                      <div className="text-sm"><span className="text-muted-foreground">الإجراء التصحيحي:</span> <Badge variant="outline">{n.correctiveAction}</Badge></div>
                    )}
                    {n.assignedTo && (
                      <div className="text-sm"><span className="text-muted-foreground">المكلف:</span> {n.assignedTo}</div>
                    )}
                    {n.deadline && (
                      <div className="text-sm"><span className="text-muted-foreground">الموعد النهائي:</span> {n.deadline}</div>
                    )}
                    {n.autoGenerated && (
                      <Badge className="bg-primary/10 text-primary text-[10px]">تم التوليد تلقائياً</Badge>
                    )}
                    {n.items.length > 0 && (
                      <Table>
                        <TableHeader><TableRow>
                          <TableHead className="text-right">الصنف</TableHead>
                          <TableHead className="text-right">المطلوب</TableHead>
                          <TableHead className="text-right">المستلم</TableHead>
                          <TableHead className="text-right">المشكلة</TableHead>
                        </TableRow></TableHeader>
                        <TableBody>
                          {n.items.map((it, i) => (
                            <TableRow key={i}>
                              <TableCell className="font-medium">{it.name}</TableCell>
                              <TableCell>{it.orderedQty}</TableCell>
                              <TableCell className="text-warning font-bold">{it.receivedQty}</TableCell>
                              <TableCell className="text-sm text-destructive">{it.issue}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>
        </ScrollArea>

        {/* Footer */}
        <div className="border-t border-border/40 px-5 py-3 bg-card/80">
          <Button variant="outline" className="w-full h-9 text-sm" onClick={() => onClose()}>
            إغلاق
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
