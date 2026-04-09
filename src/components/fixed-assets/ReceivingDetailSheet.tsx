import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { CheckCircle, XCircle, Clock, Sparkles, Loader2, PackageCheck, ArrowLeftRight, ShieldCheck, AlertTriangle, Pencil, Trash2, Printer, Paperclip } from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { useState } from "react"
import type { ReceivingRecord } from "@/utils/assetExtendedHelpers"
import { getReceivingStatusColor } from "@/utils/assetExtendedHelpers"
import AttachmentManager, { type AttachmentInfo } from "@/components/facilities/AttachmentManager"

interface Props {
  record: ReceivingRecord | null
  open: boolean
  onOpenChange: (v: boolean) => void
  onStatusChange: (id: string, newStatus: ReceivingRecord["status"]) => void
  onCapitalize: (id: string, details: ReceivingRecord["capitalizationDetails"]) => void
  onEdit?: (rec: ReceivingRecord) => void
  onDelete?: (rec: ReceivingRecord) => void
  onPrint?: (rec: ReceivingRecord) => void
  attachments?: AttachmentInfo[]
  onAttachmentsChange?: (atts: AttachmentInfo[]) => void
}

const lifecycleSteps = [
  { key: "GRN", label: "استلام", icon: PackageCheck },
  { key: "INS", label: "فحص", icon: ShieldCheck },
  { key: "3WM", label: "مطابقة ثلاثية", icon: ArrowLeftRight },
  { key: "CAP", label: "رسملة", icon: CheckCircle },
]

function getActiveStep(status: string) {
  switch (status) {
    case "قيد الفحص": return 1
    case "مقبول": return 2
    case "مرفوض": return 1
    case "مُفعّل": return 3
    default: return 0
  }
}

export default function ReceivingDetailSheet({ record, open, onOpenChange, onStatusChange, onCapitalize, onEdit, onDelete, onPrint, attachments = [], onAttachmentsChange }: Props) {
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [capForm, setCapForm] = useState({
    assetCode: "",
    costCenter: "CC-IT-001",
    location: "",
    depreciationMethod: "قسط ثابت",
    usefulLife: 5,
    salvageValue: 0,
  })

  if (!record) return null
  const activeStep = getActiveStep(record.status)

  const handleAI = async (prompt: string) => {
    setAiLoading(true)
    setAiResult("")
    try {
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-assistant`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ type: "analyze", context: prompt }),
      })
      if (response.status === 429) { toast.error("تم تجاوز حد الطلبات"); return }
      if (response.status === 402) { toast.error("يرجى إضافة رصيد"); return }
      if (!response.ok) throw new Error()
      const reader = response.body?.getReader()
      if (!reader) throw new Error()
      const decoder = new TextDecoder()
      let buffer = "", acc = ""
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        let idx: number
        while ((idx = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, idx); buffer = buffer.slice(idx + 1)
          if (line.endsWith("\r")) line = line.slice(0, -1)
          if (!line.startsWith("data: ")) continue
          const json = line.slice(6).trim()
          if (json === "[DONE]") break
          try {
            const p = JSON.parse(json)
            const c = p.choices?.[0]?.delta?.content
            if (c) { acc += c; setAiResult(acc) }
          } catch { buffer = line + "\n" + buffer; break }
        }
      }
    } catch { toast.error("خطأ في الذكاء الاصطناعي") }
    finally { setAiLoading(false) }
  }

  const handleCapitalize = () => {
    if (!capForm.assetCode || !capForm.location) {
      toast.error("أدخل كود الأصل والموقع")
      return
    }
    const now = new Date()
    onCapitalize(record.id, {
      assetCode: capForm.assetCode,
      costCenter: capForm.costCenter,
      location: capForm.location,
      depreciationMethod: capForm.depreciationMethod,
      usefulLife: capForm.usefulLife,
      salvageValue: capForm.salvageValue,
      activatedBy: "المستخدم الحالي",
      activatedDate: now.toISOString().split("T")[0],
    })
    toast.success(`تم تفعيل الأصل بكود ${capForm.assetCode}`)
  }

  const getConditionColor = (c: string) => c === "مطابق" ? "bg-success text-success-foreground" : c === "مطابق جزئياً" ? "bg-warning text-warning-foreground" : "bg-destructive text-destructive-foreground"
  const getMatchColor = (s: string) => s === "مطابق" ? "bg-success text-success-foreground" : s === "فرق بسيط" ? "bg-warning text-warning-foreground" : s === "فرق جوهري" ? "bg-destructive text-destructive-foreground" : "bg-muted text-muted-foreground"

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-2xl overflow-y-auto" side="left" dir="rtl">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-3">
            <span className="font-mono text-primary">{record.id}</span>
            <Badge className={getReceivingStatusColor(record.status)}>{record.status}</Badge>
            <Badge className={getConditionColor(record.condition)}>{record.condition}</Badge>
          </SheetTitle>
        </SheetHeader>

        {/* Lifecycle */}
        <div className="grid grid-flow-col auto-cols-max items-center gap-1 my-5 overflow-x-auto pb-2">
          {lifecycleSteps.map((s, i) => {
            const Icon = s.icon
            const isActive = i <= activeStep && record.status !== "مرفوض"
            return (
              <div key={s.key} className="grid grid-flow-col auto-cols-max items-center gap-1">
                <div className={`grid justify-items-center min-w-[60px] ${isActive ? "text-primary" : "text-muted-foreground"}`}>
                  <div className={`w-9 h-9 rounded-full grid place-items-center text-xs ${isActive ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="text-[10px] mt-1 text-center">{s.label}</span>
                </div>
                {i < lifecycleSteps.length - 1 && <div className={`w-6 h-0.5 mt-[-14px] ${i < activeStep ? "bg-primary" : "bg-border"}`} />}
              </div>
            )
          })}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap gap-2 mb-4">
          {record.status === "قيد الفحص" && (
            <>
              <Button size="sm" onClick={() => onStatusChange(record.id, "مقبول")}><CheckCircle className="h-4 w-4 ml-1" /> قبول الاستلام</Button>
              <Button size="sm" variant="destructive" onClick={() => onStatusChange(record.id, "مرفوض")}><XCircle className="h-4 w-4 ml-1" /> رفض</Button>
            </>
          )}
          {onEdit && (
            <Button size="sm" variant="outline" onClick={() => { onOpenChange(false); onEdit(record) }}>
              <Pencil className="h-4 w-4 ml-1" /> تعديل
            </Button>
          )}
          {onPrint && (
            <Button size="sm" variant="outline" onClick={() => onPrint(record)}>
              <Printer className="h-4 w-4 ml-1" /> طباعة
            </Button>
          )}
          {onDelete && (
            <Button size="sm" variant="outline" className="text-destructive hover:text-destructive" onClick={() => { onOpenChange(false); onDelete(record) }}>
              <Trash2 className="h-4 w-4 ml-1" /> حذف
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={() => handleAI(`حلل محضر استلام الأصل: ${record.assetDescription}\nالمورد: ${record.supplier}\nنتيجة الفحص: ${record.condition}\nالملاحظات: ${record.notes}\nقدم توصيات حول جودة الاستلام والخطوات التالية.`)} disabled={aiLoading}>
            {aiLoading ? <Loader2 className="h-4 w-4 ml-1 animate-spin" /> : <Sparkles className="h-4 w-4 ml-1" />}
            تحليل AI
          </Button>
        </div>

        {/* AI Result */}
        {aiResult && (
          <Card className="mb-4 border-primary/20 bg-primary/5">
            <CardContent className="p-4">
              <h4 className="font-bold text-sm flex items-center gap-1 mb-2"><Sparkles className="h-4 w-4 text-primary" /> تحليل الذكاء الاصطناعي {aiLoading && <Loader2 className="h-3 w-3 animate-spin" />}</h4>
              <p className="text-sm whitespace-pre-wrap leading-relaxed">{aiResult}</p>
            </CardContent>
          </Card>
        )}

        <Tabs defaultValue="details" className="mt-2">
          <TabsList className="w-full grid grid-cols-6">
            <TabsTrigger value="details">البيانات</TabsTrigger>
            <TabsTrigger value="inspection">الفحص</TabsTrigger>
            <TabsTrigger value="match">المطابقة</TabsTrigger>
            <TabsTrigger value="capitalize">الرسملة</TabsTrigger>
            <TabsTrigger value="attachments">
              <Paperclip className="h-3.5 w-3.5 ml-1" />
              المرفقات {attachments.length > 0 && <Badge variant="secondary" className="mr-1 h-4 px-1 text-[10px]">{attachments.length}</Badge>}
            </TabsTrigger>
            <TabsTrigger value="audit">السجل</TabsTrigger>
          </TabsList>

          {/* Details */}
          <TabsContent value="details" className="mt-4 space-y-3">
            <h3 className="font-bold">{record.assetDescription}</h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><span className="text-muted-foreground">أمر الشراء:</span> <span className="font-mono">{record.poNumber}</span></div>
              <div><span className="text-muted-foreground">المورد:</span> {record.supplier}</div>
              <div><span className="text-muted-foreground">التصنيف:</span> {record.category}</div>
              <div><span className="text-muted-foreground">الكمية:</span> {record.quantity}</div>
              <div><span className="text-muted-foreground">قيمة PO:</span> <span className="font-bold">{record.poValue.toLocaleString("ar-SA")} ر.س</span></div>
              <div><span className="text-muted-foreground">تاريخ الاستلام:</span> {record.receivedDate}</div>
              <div><span className="text-muted-foreground">المستلم:</span> {record.receivedBy}</div>
              <div><span className="text-muted-foreground">المفتش:</span> {record.inspectedBy}</div>
              {record.invoiceNumber && <div><span className="text-muted-foreground">الفاتورة:</span> <span className="font-mono">{record.invoiceNumber}</span></div>}
              {record.invoiceValue && <div><span className="text-muted-foreground">قيمة الفاتورة:</span> {record.invoiceValue.toLocaleString("ar-SA")} ر.س</div>}
              {record.deliveryNoteNumber && <div><span className="text-muted-foreground">إشعار التسليم:</span> <span className="font-mono">{record.deliveryNoteNumber}</span></div>}
            </div>
            {record.serialNumbers && record.serialNumbers.length > 0 && (
              <div>
                <span className="text-sm text-muted-foreground">الأرقام التسلسلية:</span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {record.serialNumbers.map((sn, i) => <Badge key={i} variant="outline" className="font-mono text-xs">{sn}</Badge>)}
                </div>
              </div>
            )}
            {record.notes && <div><span className="text-sm text-muted-foreground">ملاحظات:</span><p className="text-sm mt-1 p-3 bg-muted/30 rounded-lg">{record.notes}</p></div>}
          </TabsContent>

          {/* Inspection */}
          <TabsContent value="inspection" className="mt-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm">قائمة الفحص</h4>
              <Badge className={getConditionColor(record.condition)}>{record.condition}</Badge>
            </div>
            <div className="space-y-2">
              {record.inspectionChecklist.map((c, i) => (
                <div key={i} className="flex items-start gap-3 p-2 rounded-lg border bg-card text-sm">
                  <div className="mt-0.5">
                    {c.result === "مطابق" ? <CheckCircle className="h-4 w-4 text-success" /> :
                     c.result === "غير مطابق" ? <XCircle className="h-4 w-4 text-destructive" /> :
                     <Clock className="h-4 w-4 text-muted-foreground" />}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">{c.item}</p>
                    {c.notes && <p className="text-xs text-muted-foreground mt-0.5">{c.notes}</p>}
                  </div>
                  <Badge variant="outline" className={`text-[10px] ${c.result === "مطابق" ? "border-success/40" : c.result === "غير مطابق" ? "border-destructive/40" : ""}`}>
                    {c.result}
                  </Badge>
                </div>
              ))}
            </div>
            <div className="p-3 bg-muted/20 rounded-lg text-xs text-muted-foreground">
              {record.inspectionChecklist.filter(c => c.result === "مطابق").length} / {record.inspectionChecklist.length} بنود مطابقة
              {record.inspectionChecklist.some(c => c.result === "غير مطابق") && (
                <span className="text-destructive mr-2">⚠ يوجد بنود غير مطابقة</span>
              )}
            </div>
          </TabsContent>

          {/* 3-Way Match */}
          <TabsContent value="match" className="mt-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm">المطابقة الثلاثية (PO ↔ GRN ↔ Invoice)</h4>
              <Badge className={getMatchColor(record.matchStatus)}>{record.matchStatus}</Badge>
            </div>
            {record.threeWayMatch.length === 0 ? (
              <p className="text-center py-8 text-muted-foreground">لم يتم إدخال بيانات المطابقة بعد</p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right text-xs">البند</TableHead>
                      <TableHead className="text-right text-xs">كمية PO</TableHead>
                      <TableHead className="text-right text-xs">سعر PO</TableHead>
                      <TableHead className="text-right text-xs">كمية GRN</TableHead>
                      <TableHead className="text-right text-xs">كمية فاتورة</TableHead>
                      <TableHead className="text-right text-xs">سعر فاتورة</TableHead>
                      <TableHead className="text-right text-xs">الفرق</TableHead>
                      <TableHead className="text-right text-xs">الحالة</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {record.threeWayMatch.map((l, i) => (
                      <TableRow key={i} className={l.matched ? "" : "bg-warning/5"}>
                        <TableCell className="text-sm font-medium">{l.item}</TableCell>
                        <TableCell className="text-center">{l.poQty}</TableCell>
                        <TableCell className="font-mono text-xs">{l.poPrice.toLocaleString("ar-SA")}</TableCell>
                        <TableCell className="text-center">{l.grnQty}</TableCell>
                        <TableCell className="text-center">{l.invoiceQty}</TableCell>
                        <TableCell className="font-mono text-xs">{l.invoicePrice.toLocaleString("ar-SA")}</TableCell>
                        <TableCell className={`font-mono text-xs ${l.variance > 0 ? "text-destructive" : ""}`}>{l.variance.toLocaleString("ar-SA")}</TableCell>
                        <TableCell>{l.matched ? <CheckCircle className="h-4 w-4 text-success" /> : <AlertTriangle className="h-4 w-4 text-warning" />}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
            {record.threeWayMatch.length > 0 && (
              <div className="p-3 bg-muted/20 rounded-lg text-xs text-muted-foreground flex gap-4">
                <span>إجمالي PO: <strong>{record.threeWayMatch.reduce((s, l) => s + l.poQty * l.poPrice, 0).toLocaleString("ar-SA")} ر.س</strong></span>
                <span>إجمالي الفاتورة: <strong>{record.threeWayMatch.reduce((s, l) => s + l.invoiceQty * l.invoicePrice, 0).toLocaleString("ar-SA")} ر.س</strong></span>
              </div>
            )}
            <Button size="sm" variant="outline" className="w-full" onClick={() => handleAI(
              `حلل المطابقة الثلاثية لاستلام "${record.assetDescription}":\n${record.threeWayMatch.map(l => `${l.item}: PO(${l.poQty}×${l.poPrice}) GRN(${l.grnQty}) Invoice(${l.invoiceQty}×${l.invoicePrice}) فرق=${l.variance}`).join("\n")}\nقدم تقييماً للمطابقة وأي مخاطر محتملة.`
            )} disabled={aiLoading}>
              <Sparkles className="h-4 w-4 ml-1" /> تحليل المطابقة بالذكاء الاصطناعي
            </Button>
          </TabsContent>

          {/* Capitalization */}
          <TabsContent value="capitalize" className="mt-4 space-y-3">
            {record.capitalizationDetails ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle className="h-5 w-5 text-success" />
                  <h4 className="font-bold text-sm text-success">تم تفعيل الأصل (Capitalized)</h4>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm p-4 bg-success/5 rounded-lg border border-success/20">
                  <div><span className="text-muted-foreground">كود الأصل:</span> <span className="font-mono font-bold">{record.capitalizationDetails.assetCode}</span></div>
                  <div><span className="text-muted-foreground">مركز التكلفة:</span> <span className="font-mono">{record.capitalizationDetails.costCenter}</span></div>
                  <div><span className="text-muted-foreground">الموقع:</span> {record.capitalizationDetails.location}</div>
                  <div><span className="text-muted-foreground">طريقة الإهلاك:</span> {record.capitalizationDetails.depreciationMethod}</div>
                  <div><span className="text-muted-foreground">العمر الإنتاجي:</span> {record.capitalizationDetails.usefulLife} سنوات</div>
                  <div><span className="text-muted-foreground">القيمة المتبقية:</span> {record.capitalizationDetails.salvageValue.toLocaleString("ar-SA")} ر.س</div>
                  <div><span className="text-muted-foreground">فُعّل بواسطة:</span> {record.capitalizationDetails.activatedBy}</div>
                  <div><span className="text-muted-foreground">تاريخ التفعيل:</span> {record.capitalizationDetails.activatedDate}</div>
                </div>
              </div>
            ) : record.status === "مقبول" ? (
              <div className="space-y-4">
                <h4 className="font-bold text-sm">تفعيل الأصل (Capitalization)</h4>
                <p className="text-xs text-muted-foreground">أدخل بيانات الرسملة لتحويل المستلم إلى أصل مسجّل في سجل الأصول</p>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>كود الأصل *</Label><Input value={capForm.assetCode} onChange={e => setCapForm(p => ({ ...p, assetCode: e.target.value }))} placeholder="AST-XXX" /></div>
                  <div>
                    <Label>مركز التكلفة</Label>
                    <Select value={capForm.costCenter} onValueChange={v => setCapForm(p => ({ ...p, costCenter: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {["CC-IT-001", "CC-HR-002", "CC-SEC-001", "CC-ADM-001"].map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-2"><Label>الموقع *</Label><Input value={capForm.location} onChange={e => setCapForm(p => ({ ...p, location: e.target.value }))} placeholder="مثال: غرفة الخوادم - الطابق الأرضي" /></div>
                  <div>
                    <Label>طريقة الإهلاك</Label>
                    <Select value={capForm.depreciationMethod} onValueChange={v => setCapForm(p => ({ ...p, depreciationMethod: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="قسط ثابت">قسط ثابت (SLM)</SelectItem>
                        <SelectItem value="قسط متناقص">قسط متناقص (DDB)</SelectItem>
                        <SelectItem value="وحدات إنتاج">وحدات إنتاج</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div><Label>العمر الإنتاجي (سنوات)</Label><Input type="number" min={1} value={capForm.usefulLife} onChange={e => setCapForm(p => ({ ...p, usefulLife: Number(e.target.value) }))} /></div>
                  <div><Label>القيمة المتبقية (ر.س)</Label><Input type="number" min={0} value={capForm.salvageValue} onChange={e => setCapForm(p => ({ ...p, salvageValue: Number(e.target.value) }))} /></div>
                </div>
                <div className="p-3 bg-info/5 rounded-lg border border-info/20 text-xs space-y-1">
                  <p><strong>قيمة الأصل:</strong> {record.poValue.toLocaleString("ar-SA")} ر.س</p>
                  <p><strong>الإهلاك السنوي (تقديري):</strong> {capForm.usefulLife > 0 ? ((record.poValue - capForm.salvageValue) / capForm.usefulLife).toLocaleString("ar-SA", { maximumFractionDigits: 0 }) : "—"} ر.س</p>
                </div>
                <Button className="w-full" onClick={handleCapitalize}>
                  <CheckCircle className="h-4 w-4 ml-1" /> تفعيل الأصل وتسجيله
                </Button>
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <p>{record.status === "مرفوض" ? "لا يمكن تفعيل أصل مرفوض" : "يجب قبول الاستلام أولاً قبل التفعيل"}</p>
              </div>
            )}
          </TabsContent>

          {/* Attachments */}
          <TabsContent value="attachments" className="mt-4">
            <AttachmentManager
              recordId={record.id}
              attachments={attachments}
              onAttachmentsChange={(atts) => onAttachmentsChange?.(atts)}
            />
          </TabsContent>

          {/* Audit Trail */}
          <TabsContent value="audit" className="mt-4">
            {record.auditTrail.length === 0 ? (
              <p className="text-center py-8 text-muted-foreground">لا يوجد سجل عمليات</p>
            ) : (
              <div className="space-y-3">
                {record.auditTrail.map((entry, i) => (
                  <div key={i} className="grid grid-cols-[auto_1fr] gap-3 text-sm">
                    <div className="w-2 h-2 rounded-full bg-primary mt-2 shrink-0" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{entry.action}</span>
                        <span className="text-xs text-muted-foreground">— {entry.by}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">{entry.date}</p>
                      <p className="text-xs mt-0.5">{entry.details}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  )
}
