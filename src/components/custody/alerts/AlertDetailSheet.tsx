import { useState } from "react"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Progress } from "@/components/ui/progress"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { 
  Package, User, Calendar, Clock, CheckCircle, ArrowUpRight, XCircle, 
  MessageSquare, Phone, Mail, Wrench, AlertTriangle, History, Send
} from "lucide-react"
import { CustodyAlert, getAlertSeverityColor, formatDate } from "@/utils/custodyHelpers"
import { toast } from "@/components/ui/sonner"
import { motion, AnimatePresence } from "framer-motion"

interface AlertDetailSheetProps {
  alert: CustodyAlert | null
  onClose: () => void
  onMarkRead: (id: string) => void
  onEscalate: (id: string, level: string) => void
  onTakeAction: (id: string, action: string, notes?: string) => void
  onDismiss: (id: string) => void
}

const SLA_CONFIG: Record<string, { responseHours: number; resolutionHours: number; levels: string[] }> = {
  "عالي": { responseHours: 2, resolutionHours: 24, levels: ["مدير القسم", "مدير الإدارة", "المدير العام"] },
  "متوسط": { responseHours: 8, resolutionHours: 72, levels: ["مدير القسم", "مدير الإدارة"] },
  "منخفض": { responseHours: 48, resolutionHours: 168, levels: ["مدير القسم"] },
}

const ACTION_TYPES = [
  { value: "contact_employee", label: "تم التواصل مع الموظف", icon: Phone },
  { value: "send_email", label: "إرسال بريد إلكتروني", icon: Mail },
  { value: "schedule_maintenance", label: "جدولة صيانة", icon: Wrench },
  { value: "escalate_issue", label: "تصعيد المشكلة", icon: ArrowUpRight },
  { value: "resolve_issue", label: "حل المشكلة", icon: CheckCircle },
  { value: "custom", label: "إجراء مخصص", icon: MessageSquare },
]

export function AlertDetailSheet({ 
  alert, 
  onClose, 
  onMarkRead, 
  onEscalate, 
  onTakeAction, 
  onDismiss 
}: AlertDetailSheetProps) {
  const [actionType, setActionType] = useState("")
  const [actionNotes, setActionNotes] = useState("")
  const [showActionForm, setShowActionForm] = useState(false)

  if (!alert) return null

  const slaConfig = SLA_CONFIG[alert.severity] || SLA_CONFIG["منخفض"]
  const dueTime = new Date(alert.dueDate).getTime()
  const now = Date.now()
  const hoursRemaining = Math.floor((dueTime - now) / (1000 * 60 * 60))
  const minutesRemaining = Math.floor(((dueTime - now) % (1000 * 60 * 60)) / (1000 * 60))
  const isOverdue = hoursRemaining < 0
  const slaProgress = alert.acknowledged ? 100 : Math.max(0, Math.min(100, ((slaConfig.resolutionHours - Math.abs(hoursRemaining)) / slaConfig.resolutionHours) * 100))

  const currentEscalationLevel = alert.escalatedTo 
    ? slaConfig.levels.indexOf(alert.escalatedTo) + 1 
    : 0

  const handleTakeAction = () => {
    if (!actionType) {
      toast.error("يرجى اختيار نوع الإجراء")
      return
    }
    const actionLabel = ACTION_TYPES.find(a => a.value === actionType)?.label || actionType
    const fullAction = actionNotes ? `${actionLabel}: ${actionNotes}` : actionLabel
    onTakeAction(alert.id, fullAction, actionNotes)
    setActionType("")
    setActionNotes("")
    setShowActionForm(false)
  }

  const handleEscalate = () => {
    const nextLevel = slaConfig.levels[currentEscalationLevel]
    if (nextLevel) {
      onEscalate(alert.id, nextLevel)
    } else {
      toast.info("تم الوصول لأعلى مستوى تصعيد")
    }
  }

  return (
    <Sheet open={!!alert} onOpenChange={onClose}>
      <SheetContent side="left" className="w-[480px] overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="text-right flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-warning" />
            تفاصيل التنبيه — {alert.id}
          </SheetTitle>
        </SheetHeader>

        <div className="mt-5 space-y-4">
          {/* Status Badges */}
          <div className="flex gap-2 justify-end flex-wrap">
            <Badge className={getAlertSeverityColor(alert.severity)}>{alert.severity}</Badge>
            <Badge variant="outline">{alert.type}</Badge>
            {alert.acknowledged && <Badge className="bg-success/15 text-success">مقروء</Badge>}
            {alert.escalated && (
              <Badge className="bg-destructive/15 text-destructive">
                مُصعّد → {alert.escalatedTo}
              </Badge>
            )}
          </div>

          {/* SLA Progress */}
          <div className="bg-muted/30 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">حالة SLA</span>
              <div className={`flex items-center gap-1 text-sm ${isOverdue ? "text-destructive" : "text-success"}`}>
                <Clock className="h-4 w-4" />
                {alert.acknowledged ? (
                  <span>تم الإنجاز</span>
                ) : isOverdue ? (
                  <span>متأخر {Math.abs(hoursRemaining)} ساعة</span>
                ) : (
                  <span>متبقي {hoursRemaining} س {minutesRemaining} د</span>
                )}
              </div>
            </div>
            <Progress value={slaProgress} className={`h-2 ${isOverdue ? "[&>div]:bg-destructive" : ""}`} />
            <div className="flex justify-between text-[10px] text-muted-foreground">
              <span>استجابة: {slaConfig.responseHours} ساعة</span>
              <span>حل: {slaConfig.resolutionHours} ساعة</span>
            </div>
          </div>

          {/* Escalation Path */}
          <div className="bg-muted/30 rounded-lg p-4">
            <p className="text-sm font-medium mb-3">مسار التصعيد</p>
            <div className="flex items-center gap-2">
              {slaConfig.levels.map((level, i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className={`flex items-center justify-center w-8 h-8 rounded-full text-[10px] font-medium transition-all ${
                    i < currentEscalationLevel 
                      ? "bg-success text-success-foreground" 
                      : i === currentEscalationLevel && alert.escalated
                        ? "bg-warning text-warning-foreground animate-pulse"
                        : "bg-muted text-muted-foreground"
                  }`}>
                    {i + 1}
                  </div>
                  <div className="text-[10px]">
                    <p className={i < currentEscalationLevel || (i === currentEscalationLevel && alert.escalated) ? "font-medium" : "text-muted-foreground"}>
                      {level}
                    </p>
                  </div>
                  {i < slaConfig.levels.length - 1 && (
                    <div className={`w-6 h-0.5 ${i < currentEscalationLevel ? "bg-success" : "bg-muted"}`} />
                  )}
                </div>
              ))}
            </div>
          </div>

          <Separator />

          {/* Alert Info */}
          <div className="space-y-3">
            <div className="flex items-start gap-3 py-1.5">
              <Package className="h-4 w-4 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-[10px] text-muted-foreground">الأصل</p>
                <p className="text-sm font-medium">{alert.assetName}</p>
              </div>
            </div>
            <div className="flex items-start gap-3 py-1.5">
              <User className="h-4 w-4 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-[10px] text-muted-foreground">الموظف</p>
                <p className="text-sm font-medium">{alert.employeeName}</p>
              </div>
            </div>
            <div className="flex items-start gap-3 py-1.5">
              <Calendar className="h-4 w-4 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-[10px] text-muted-foreground">تاريخ الاستحقاق</p>
                <p className="text-sm font-medium">{formatDate(alert.dueDate)}</p>
              </div>
            </div>
          </div>

          <Separator />

          {/* Message */}
          <div className="bg-muted/50 rounded-lg p-3">
            <p className="text-sm">{alert.message}</p>
          </div>

          {/* Action Taken */}
          {alert.actionTaken && (
            <div className="bg-success/10 border border-success/30 rounded-lg p-3">
              <div className="flex items-center gap-2 mb-1">
                <History className="h-4 w-4 text-success" />
                <p className="text-[10px] text-success font-semibold">الإجراء المتخذ</p>
              </div>
              <p className="text-sm">{alert.actionTaken}</p>
            </div>
          )}

          <Separator />

          {/* Action Form */}
          <AnimatePresence>
            {showActionForm && !alert.acknowledged && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-3 overflow-hidden"
              >
                <Select value={actionType} onValueChange={setActionType}>
                  <SelectTrigger>
                    <SelectValue placeholder="اختر نوع الإجراء" />
                  </SelectTrigger>
                  <SelectContent>
                    {ACTION_TYPES.map(action => (
                      <SelectItem key={action.value} value={action.value}>
                        <div className="flex items-center gap-2">
                          <action.icon className="h-4 w-4" />
                          {action.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Textarea
                  value={actionNotes}
                  onChange={e => setActionNotes(e.target.value)}
                  placeholder="ملاحظات إضافية (اختياري)..."
                  className="min-h-[80px]"
                />
                <div className="flex gap-2">
                  <Button className="flex-1 gap-2" onClick={handleTakeAction}>
                    <Send className="h-4 w-4" />
                    تنفيذ الإجراء
                  </Button>
                  <Button variant="outline" onClick={() => setShowActionForm(false)}>
                    إلغاء
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Actions */}
          <div className="space-y-2">
            {!alert.acknowledged && (
              <>
                {!showActionForm && (
                  <Button className="w-full gap-2" onClick={() => setShowActionForm(true)}>
                    <MessageSquare className="h-4 w-4" />
                    تسجيل إجراء
                  </Button>
                )}
                <Button 
                  className="w-full gap-2" 
                  variant="outline"
                  onClick={() => onMarkRead(alert.id)}
                >
                  <CheckCircle className="h-4 w-4" />
                  تعليم كمقروء
                </Button>
                {currentEscalationLevel < slaConfig.levels.length && (
                  <Button 
                    className="w-full gap-2" 
                    variant="outline"
                    onClick={handleEscalate}
                  >
                    <ArrowUpRight className="h-4 w-4" />
                    تصعيد إلى {slaConfig.levels[currentEscalationLevel]}
                  </Button>
                )}
              </>
            )}
            <Button 
              className="w-full gap-2" 
              variant="destructive"
              onClick={() => onDismiss(alert.id)}
            >
              <XCircle className="h-4 w-4" />
              حذف التنبيه
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
