import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { CheckCircle, Clock, XCircle, Send, FileText, ShoppingCart, PackageCheck, Sparkles, Loader2, ArrowLeftRight, ExternalLink, DollarSign, Shield, Users } from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { useState } from "react"
import { useNavigate } from "react-router-dom"
import type { AcquisitionRequest } from "@/utils/assetExtendedHelpers"
import { getAcquisitionStatusColor, getPriorityColor } from "@/utils/assetExtendedHelpers"
import RFQComparisonTable from "./RFQComparisonTable"
import RFQFormDialog from "./RFQFormDialog"

interface Props {
  request: AcquisitionRequest | null
  open: boolean
  onOpenChange: (v: boolean) => void
  onStatusChange: (id: string, newStatus: AcquisitionRequest["status"]) => void
  onRFQUpdate?: (id: string, quotes: any[]) => void
}

const lifecycleSteps = [
  { key: "PR", label: "طلب احتياج", icon: FileText },
  { key: "RFQ", label: "عروض أسعار", icon: ArrowLeftRight },
  { key: "PO", label: "أمر شراء", icon: ShoppingCart },
  { key: "GRN", label: "استلام", icon: PackageCheck },
  { key: "CAP", label: "رسملة", icon: CheckCircle },
]

function getActiveStep(status: string) {
  switch (status) {
    case "مسودة": return 0
    case "بانتظار الموافقة": return 0
    case "معتمد": return 1
    case "أمر شراء": return 2
    case "مستلم": return 3
    default: return 0
  }
}

type AIQuickAction = "cost" | "risk" | "vendors" | "general"

const quickActions: { key: AIQuickAction; label: string; icon: any; prompt: string }[] = [
  { key: "cost", label: "تقييم التكلفة", icon: DollarSign, prompt: "قيّم التكلفة المقدرة مقارنة بأسعار السوق وهل هي معقولة." },
  { key: "risk", label: "تحليل المخاطر", icon: Shield, prompt: "حلل المخاطر المحتملة لهذا الطلب واقترح إجراءات وقائية." },
  { key: "vendors", label: "اقتراح موردين", icon: Users, prompt: "اقترح أفضل الموردين المحتملين لهذا النوع من الأصول مع التبرير." },
  { key: "general", label: "تحليل شامل", icon: Sparkles, prompt: "حلّل هذا الطلب وقدم تقييماً شاملاً للمبرر والتكلفة والأولوية." },
]

export default function AcquisitionDetailSheet({ request, open, onOpenChange, onStatusChange, onRFQUpdate }: Props) {
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [rfqFormOpen, setRfqFormOpen] = useState(false)
  const navigate = useNavigate()

  if (!request) return null
  const activeStep = getActiveStep(request.status)

  const handleAIAnalyze = async (action: AIQuickAction = "general") => {
    setAiLoading(true)
    setAiResult("")
    const actionConfig = quickActions.find(a => a.key === action) || quickActions[3]
    try {
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-assistant`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          type: "acquisition",
          context: `طلب اقتناء: ${request.assetDescription}
التصنيف: ${request.category}
التكلفة المقدرة: ${request.estimatedCost} ر.س
الكمية: ${request.quantity}
المبرر: ${request.justification}
الأولوية: ${request.priority}
${actionConfig.prompt}`
        }),
      })

      if (response.status === 429) { toast.error("تم تجاوز حد الطلبات، حاول لاحقاً"); return }
      if (response.status === 402) { toast.error("يرجى إضافة رصيد لاستخدام الذكاء الاصطناعي"); return }
      if (!response.ok) throw new Error("AI error")

      const reader = response.body?.getReader()
      if (!reader) throw new Error("No stream")
      const decoder = new TextDecoder()
      let buffer = ""
      let accumulated = ""

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        let idx: number
        while ((idx = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, idx)
          buffer = buffer.slice(idx + 1)
          if (line.endsWith("\r")) line = line.slice(0, -1)
          if (line.startsWith(":") || line.trim() === "") continue
          if (!line.startsWith("data: ")) continue
          const json = line.slice(6).trim()
          if (json === "[DONE]") break
          try {
            const parsed = JSON.parse(json)
            const content = parsed.choices?.[0]?.delta?.content
            if (content) {
              accumulated += content
              setAiResult(accumulated)
            }
          } catch {
            buffer = line + "\n" + buffer
            break
          }
        }
      }
    } catch {
      toast.error("خطأ في تحليل الذكاء الاصطناعي")
    } finally {
      setAiLoading(false)
    }
  }

  const handleAction = (action: string) => {
    switch (action) {
      case "submit":
        onStatusChange(request.id, "بانتظار الموافقة")
        toast.success("تم إرسال الطلب للاعتماد")
        break
      case "approve":
        onStatusChange(request.id, "معتمد")
        toast.success("تم اعتماد الطلب")
        break
      case "reject":
        onStatusChange(request.id, "مرفوض")
        toast.warning("تم رفض الطلب")
        break
      case "create_rfq":
        setRfqFormOpen(true)
        break
      case "create_po":
        onStatusChange(request.id, "أمر شراء")
        toast.success("تم إصدار أمر الشراء")
        break
      case "receive":
        onStatusChange(request.id, "مستلم")
        toast.success("تم تأكيد الاستلام — جاري الانتقال لصفحة الاستلام والتسجيل")
        onOpenChange(false)
        setTimeout(() => {
          navigate(`/fixed-assets/receiving?po=${request.poNumber || request.id}`)
        }, 500)
        break
      case "go_receiving":
        onOpenChange(false)
        navigate(`/fixed-assets/receiving?po=${request.poNumber || request.id}`)
        break
    }
  }

  const handleRFQSubmit = (quotes: any[]) => {
    onRFQUpdate?.(request.id, quotes)
    toast.success("تم إضافة عروض الأسعار")
  }

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="w-full sm:max-w-2xl overflow-y-auto" side="left" dir="rtl">
          <SheetHeader>
            <SheetTitle className="grid grid-flow-col auto-cols-max items-center gap-3">
              <span className="font-mono text-primary">{request.id}</span>
              <Badge className={getAcquisitionStatusColor(request.status)}>{request.status}</Badge>
              <Badge className={getPriorityColor(request.priority)}>{request.priority}</Badge>
            </SheetTitle>
          </SheetHeader>

          {/* Lifecycle Map */}
          <div className="grid grid-flow-col auto-cols-max items-center gap-1 my-5 overflow-x-auto pb-2" dir="rtl">
            {lifecycleSteps.map((s, i) => {
              const Icon = s.icon
              const isActive = i <= activeStep && request.status !== "مرفوض"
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

          {/* Action Buttons */}
          <div className="grid grid-flow-col auto-cols-max gap-2 mb-4">
            {request.status === "مسودة" && (
              <Button size="sm" onClick={() => handleAction("submit")}><Send className="h-4 w-4 ml-1" /> إرسال للاعتماد</Button>
            )}
            {request.status === "بانتظار الموافقة" && (
              <>
                <Button size="sm" onClick={() => handleAction("approve")}><CheckCircle className="h-4 w-4 ml-1" /> موافقة</Button>
                <Button size="sm" variant="destructive" onClick={() => handleAction("reject")}><XCircle className="h-4 w-4 ml-1" /> رفض</Button>
              </>
            )}
            {request.status === "معتمد" && (
              <>
                <Button size="sm" variant="outline" onClick={() => handleAction("create_rfq")}><ArrowLeftRight className="h-4 w-4 ml-1" /> إنشاء RFQ</Button>
                <Button size="sm" onClick={() => handleAction("create_po")}><ShoppingCart className="h-4 w-4 ml-1" /> إصدار أمر شراء</Button>
              </>
            )}
            {request.status === "أمر شراء" && (
              <Button size="sm" onClick={() => handleAction("receive")}><PackageCheck className="h-4 w-4 ml-1" /> تأكيد الاستلام</Button>
            )}
            {request.status === "مستلم" && (
              <Button size="sm" variant="outline" onClick={() => handleAction("go_receiving")}>
                <ExternalLink className="h-4 w-4 ml-1" /> فتح صفحة الاستلام والتسجيل
              </Button>
            )}
          </div>

          {/* AI Quick Actions */}
          <div className="flex flex-wrap gap-1.5 mb-4">
            {quickActions.map(qa => {
              const Icon = qa.icon
              return (
                <Button
                  key={qa.key}
                  size="sm"
                  variant="outline"
                  className="text-xs h-7 gap-1"
                  onClick={() => handleAIAnalyze(qa.key)}
                  disabled={aiLoading}
                >
                  {aiLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Icon className="h-3 w-3" />}
                  {qa.label}
                </Button>
              )
            })}
          </div>

          {/* AI Result — Streaming */}
          {aiResult && (
            <Card className="mb-4 border-primary/20 bg-primary/5">
              <CardContent className="p-4">
                <h4 className="font-bold text-sm grid grid-flow-col auto-cols-max items-center gap-1 mb-2">
                  <Sparkles className="h-4 w-4 text-primary" /> تحليل الذكاء الاصطناعي
                  {aiLoading && <Loader2 className="h-3 w-3 animate-spin text-primary" />}
                </h4>
                <p className="text-sm whitespace-pre-wrap leading-relaxed">{aiResult}</p>
              </CardContent>
            </Card>
          )}

          <Tabs defaultValue="details" className="mt-2">
            <TabsList className="w-full grid grid-cols-5" dir="rtl">
              <TabsTrigger value="details">البيانات</TabsTrigger>
              <TabsTrigger value="approvals">الموافقات</TabsTrigger>
              <TabsTrigger value="rfq">عروض الأسعار</TabsTrigger>
              <TabsTrigger value="attachments">المرفقات</TabsTrigger>
              <TabsTrigger value="audit">السجل</TabsTrigger>
            </TabsList>

            <TabsContent value="details" className="mt-4 space-y-3">
              <h3 className="font-bold">{request.assetDescription}</h3>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-muted-foreground">التصنيف:</span> {request.category}</div>
                <div><span className="text-muted-foreground">مركز التكلفة:</span> <span className="font-mono">{request.costCenter}</span></div>
                <div><span className="text-muted-foreground">الكمية:</span> {request.quantity}</div>
                <div><span className="text-muted-foreground">التكلفة المقدرة:</span> <span className="font-bold">{request.estimatedCost.toLocaleString("ar-SA")} ر.س</span></div>
                <div><span className="text-muted-foreground">مقدم الطلب:</span> {request.requestedBy}</div>
                <div><span className="text-muted-foreground">التاريخ:</span> {request.requestDate}</div>
                {request.poNumber && <div><span className="text-muted-foreground">أمر الشراء:</span> <span className="font-mono">{request.poNumber}</span></div>}
                {request.supplier && <div><span className="text-muted-foreground">المورد:</span> {request.supplier}</div>}
              </div>
              <div>
                <span className="text-sm text-muted-foreground">المبرر:</span>
                <p className="text-sm mt-1 p-3 bg-muted/30 rounded-lg">{request.justification}</p>
              </div>
              {request.poDetails && (
                <div>
                  <h4 className="font-medium text-sm mb-2">بيانات أمر الشراء</h4>
                  <div className="grid grid-cols-2 gap-2 text-sm p-3 bg-info/5 rounded-lg border border-info/20">
                    <div><span className="text-muted-foreground">تاريخ الإصدار:</span> {request.poDetails.poDate}</div>
                    <div><span className="text-muted-foreground">تاريخ التسليم:</span> {request.poDetails.deliveryDate}</div>
                    <div><span className="text-muted-foreground">شروط الدفع:</span> {request.poDetails.paymentTerms}</div>
                    <div><span className="text-muted-foreground">القيمة الإجمالية:</span> <span className="font-bold">{request.poDetails.totalValue.toLocaleString("ar-SA")} ر.س</span></div>
                  </div>
                </div>
              )}
            </TabsContent>

            <TabsContent value="approvals" className="mt-4">
              {request.approvals.length === 0 ? (
                <p className="text-center py-8 text-muted-foreground">لا يوجد مسار موافقات (مسودة)</p>
              ) : (
                <div className="grid grid-flow-col auto-cols-max items-center gap-2 overflow-x-auto pb-2" dir="rtl">
                  {request.approvals.map((a, i) => (
                    <div key={i} className="grid grid-flow-col auto-cols-max items-center gap-2">
                      <div className={`p-3 rounded-lg border min-w-[140px] text-center ${
                        a.status === "معتمد" ? "border-success/40 bg-success/5" :
                        a.status === "بانتظار" ? "border-warning/40 bg-warning/5" :
                        "border-destructive/40 bg-destructive/5"
                      }`}>
                        <div className="grid justify-items-center mb-1">
                          {a.status === "معتمد" ? <CheckCircle className="h-5 w-5 text-success" /> :
                           a.status === "بانتظار" ? <Clock className="h-5 w-5 text-warning" /> :
                           <XCircle className="h-5 w-5 text-destructive" />}
                        </div>
                        <p className="text-xs font-medium">{a.role}</p>
                        <p className="text-[10px] text-muted-foreground">{a.name || "—"}</p>
                        <p className="text-[10px] text-muted-foreground">{a.date || "—"}</p>
                      </div>
                      {i < request.approvals.length - 1 && <div className="w-6 h-0.5 bg-border flex-shrink-0" />}
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="rfq" className="mt-4 space-y-3">
              <RFQComparisonTable quotes={request.rfqQuotes} />
              {request.rfqQuotes.length > 1 && (
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full"
                  onClick={() => handleAIAnalyze("cost")}
                  disabled={aiLoading}
                >
                  <Sparkles className="h-4 w-4 ml-1" /> مقارنة العروض بالذكاء الاصطناعي
                </Button>
              )}
            </TabsContent>

            <TabsContent value="attachments" className="mt-4">
              {(!request.attachments || request.attachments.length === 0) ? (
                <p className="text-center py-8 text-muted-foreground">لا توجد مرفقات لهذا الطلب</p>
              ) : (
                <div className="space-y-2">
                  {request.attachments.map((name, i) => (
                    <div key={i} className="grid grid-cols-[auto_1fr] items-center gap-3 p-3 rounded-lg border bg-card">
                      <div className="w-10 h-10 rounded bg-muted grid place-items-center">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{name}</p>
                        <p className="text-xs text-muted-foreground">مرفق محلي</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="audit" className="mt-4" dir="rtl">
              {request.auditTrail.length === 0 ? (
                <p className="text-center py-8 text-muted-foreground">لا يوجد سجل عمليات</p>
              ) : (
                <div className="space-y-3">
                  {request.auditTrail.map((entry, i) => (
                    <div key={i} className="grid grid-cols-[auto_1fr] gap-3 text-sm" dir="rtl">
                      <div className="w-2 h-2 rounded-full bg-primary mt-2 shrink-0" />
                      <div className="text-right">
                        <div className="grid grid-flow-col auto-cols-max items-center gap-2">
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

      {/* RFQ Form Dialog */}
      <RFQFormDialog
        open={rfqFormOpen}
        onOpenChange={setRfqFormOpen}
        onSubmit={handleRFQSubmit}
        assetDescription={request.assetDescription}
        quantity={request.quantity}
      />
    </>
  )
}
