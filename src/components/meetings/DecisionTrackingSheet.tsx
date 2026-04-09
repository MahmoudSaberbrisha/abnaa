import { useState } from "react"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { toast } from "@/components/ui/sonner"
import {
  CheckCircle2, Clock, AlertTriangle, Circle, Save, CalendarDays,
  User, FileText, ArrowLeft, BarChart3
} from "lucide-react"
import type { Meeting, MeetingDecision } from "@/hooks/useMeetingsData"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  meeting: Meeting
  onUpdateDecisions: (meetingId: string, decisions: MeetingDecision[]) => void
}

const statusConfig: Record<string, { color: string; icon: any; label: string }> = {
  "بانتظار": { color: "bg-muted text-muted-foreground", icon: Circle, label: "بانتظار" },
  "قيد التنفيذ": { color: "bg-info/10 text-info", icon: Clock, label: "قيد التنفيذ" },
  "منفذ": { color: "bg-success/10 text-success", icon: CheckCircle2, label: "منفذ" },
  "متأخر": { color: "bg-destructive/10 text-destructive", icon: AlertTriangle, label: "متأخر" },
}

export function DecisionTrackingSheet({ open, onOpenChange, meeting, onUpdateDecisions }: Props) {
  const [decisions, setDecisions] = useState<MeetingDecision[]>(meeting.decisions || [])
  const [notes, setNotes] = useState<Record<string, string>>({})

  const updateStatus = (id: string, status: string) => {
    setDecisions(prev => prev.map(d => d.id === id ? { ...d, status } : d))
  }

  const handleSave = () => {
    onUpdateDecisions(meeting.id, decisions)
    toast.success("تم تحديث حالة القرارات بنجاح")
    onOpenChange(false)
  }

  const total = decisions.length
  const completed = decisions.filter(d => d.status === "منفذ").length
  const inProgress = decisions.filter(d => d.status === "قيد التنفيذ").length
  const overdue = decisions.filter(d => d.status === "متأخر").length
  const pending = decisions.filter(d => d.status === "بانتظار" || !d.status).length
  const progressPercent = total > 0 ? Math.round((completed / total) * 100) : 0

  const isOverdue = (date: string) => {
    if (!date) return false
    return new Date(date) < new Date() 
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-2xl overflow-y-auto p-0" dir="rtl">
        <SheetHeader className="px-6 py-4 border-b border-border/60 bg-muted/30">
          <div className="flex items-center justify-between">
            <div>
              <SheetTitle className="text-base font-bold text-foreground flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-primary" />
                متابعة تنفيذ القرارات
              </SheetTitle>
              <p className="text-xs text-muted-foreground mt-1">{meeting.subject}</p>
              <p className="text-[10px] text-muted-foreground/70 font-mono mt-0.5">{meeting.code}</p>
            </div>
          </div>
        </SheetHeader>

        <div className="p-6 space-y-5">
          {/* Progress Overview */}
          <Card className="rounded-xl border-border/60">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-foreground">نسبة الإنجاز الكلية</span>
                <span className="text-lg font-extrabold text-primary">{progressPercent}%</span>
              </div>
              <Progress value={progressPercent} className="h-2.5" />
              <div className="grid grid-cols-4 gap-2 mt-3">
                {[
                  { label: "منفذ", value: completed, color: "text-success", bg: "bg-success/10" },
                  { label: "قيد التنفيذ", value: inProgress, color: "text-info", bg: "bg-info/10" },
                  { label: "بانتظار", value: pending, color: "text-muted-foreground", bg: "bg-muted" },
                  { label: "متأخر", value: overdue, color: "text-destructive", bg: "bg-destructive/10" },
                ].map((stat, i) => (
                  <div key={i} className={cn("rounded-lg p-2.5 text-center", stat.bg)}>
                    <p className={cn("text-lg font-extrabold", stat.color)}>{stat.value}</p>
                    <p className="text-[9px] font-bold text-muted-foreground">{stat.label}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Decisions List */}
          <div className="space-y-3">
            {decisions.map((decision, idx) => {
              const config = statusConfig[decision.status || "بانتظار"] || statusConfig["بانتظار"]
              const Icon = config.icon
              const isLate = isOverdue(decision.implementationDate) && decision.status !== "منفذ"

              return (
                <Card key={decision.id} className={cn(
                  "rounded-xl border-border/60 transition-all",
                  isLate && "border-destructive/30 bg-destructive/5"
                )}>
                  <CardContent className="p-4 space-y-3">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 flex-1">
                        <div className={cn(
                          "w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-extrabold",
                          decision.status === "منفذ" ? "bg-success/15 text-success" : "bg-primary/10 text-primary"
                        )}>
                          {idx + 1}
                        </div>
                        <div className="flex-1">
                          <h4 className="text-sm font-bold text-foreground">{decision.subject}</h4>
                          <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{decision.decisions}</p>
                        </div>
                      </div>
                      {isLate && (
                        <Badge variant="destructive" className="text-[9px] font-bold flex-shrink-0">
                          <AlertTriangle className="h-3 w-3 me-1" /> متأخر
                        </Badge>
                      )}
                    </div>

                    {/* Meta Info */}
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <CalendarDays className="h-3 w-3" />
                        موعد التنفيذ: <strong className={isLate ? "text-destructive" : ""}>{decision.implementationDate || "غير محدد"}</strong>
                      </span>
                      <span className="flex items-center gap-1">
                        <User className="h-3 w-3" />
                        المسؤول: <strong>{decision.responsible || "غير محدد"}</strong>
                      </span>
                    </div>

                    {/* Status Update */}
                    <div className="flex items-center gap-3 pt-2 border-t border-border/40">
                      <span className="text-[10px] font-bold text-muted-foreground whitespace-nowrap">تحديث الحالة:</span>
                      <Select value={decision.status || "بانتظار"} onValueChange={v => updateStatus(decision.id, v)}>
                        <SelectTrigger className="h-8 flex-1 text-xs rounded-lg">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(statusConfig).map(([key, val]) => (
                            <SelectItem key={key} value={key} className="text-xs">
                              <span className="flex items-center gap-1.5">
                                <val.icon className="h-3 w-3" /> {val.label}
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          {/* Save Button */}
          <Button onClick={handleSave} className="w-full gap-2 rounded-lg font-bold">
            <Save className="h-4 w-4" /> حفظ التحديثات
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
