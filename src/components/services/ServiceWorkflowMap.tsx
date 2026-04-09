import { cn } from "@/lib/utils"
import { FilePlus2, Search, Stamp, Users, Play, CheckCheck, Lock, ArrowLeft } from "lucide-react"

const stages = [
  { key: "create", label: "إنشاء الطلب", icon: FilePlus2, description: "تقديم طلب جديد" },
  { key: "review", label: "مراجعة الطلب", icon: Search, description: "مراجعة البيانات والمتطلبات" },
  { key: "approve", label: "اعتماد الطلب", icon: Stamp, description: "اعتماد من المسؤول المختص" },
  { key: "assign", label: "تخصيص الفريق", icon: Users, description: "تخصيص فريق التنفيذ إن لزم" },
  { key: "execute", label: "تنفيذ الخدمة", icon: Play, description: "تنفيذ المهمة المطلوبة" },
  { key: "confirm", label: "تأكيد التنفيذ", icon: CheckCheck, description: "تأكيد إتمام الخدمة" },
  { key: "close", label: "إغلاق الطلب", icon: Lock, description: "إقفال الطلب نهائياً" },
]

interface ServiceWorkflowMapProps {
  activeStage?: string
  currentStatus?: string
}

function getActiveFromStatus(status?: string): string {
  switch (status) {
    case "جديد": return "create"
    case "قيد المعالجة": return "review"
    case "معتمد": return "execute"
    case "مكتمل": return "close"
    default: return ""
  }
}

export function ServiceWorkflowMap({ activeStage, currentStatus }: ServiceWorkflowMapProps) {
  const resolved = activeStage || getActiveFromStatus(currentStatus)
  const activeIndex = stages.findIndex(s => s.key === resolved)

  return (
    <div className="bg-card border border-border rounded-xl p-4 mb-2">
      <h3 className="text-xs font-bold text-muted-foreground mb-3">خريطة تدفق العمل — دورة حياة طلب الخدمة</h3>
      <div className="flex items-center gap-1 overflow-x-auto pb-2">
        {stages.map((stage, i) => {
          const Icon = stage.icon
          const isActive = stage.key === resolved
          const isPast = activeIndex >= 0 && i < activeIndex

          return (
            <div key={stage.key} className="flex items-center">
              <div
                className={cn(
                  "flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-all duration-200 min-w-[90px] relative group",
                  isActive && "bg-primary/10 border-2 border-primary shadow-sm",
                  isPast && !isActive && "bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800",
                  !isActive && !isPast && "border border-transparent"
                )}
              >
                <div className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center transition-colors",
                  isActive && "bg-primary text-primary-foreground animate-pulse",
                  isPast && !isActive && "bg-emerald-500 text-white",
                  !isActive && !isPast && "bg-muted text-muted-foreground"
                )}>
                  {isPast && !isActive ? <CheckCheck className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                </div>
                <span className={cn(
                  "text-[10px] font-medium text-center leading-tight",
                  isActive ? "text-primary font-bold" : isPast ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground"
                )}>{stage.label}</span>
                <span className="hidden group-hover:block absolute -bottom-6 text-[9px] text-muted-foreground whitespace-nowrap z-10 bg-popover px-2 py-0.5 rounded shadow-sm border">{stage.description}</span>
              </div>
              {i < stages.length - 1 && (
                <ArrowLeft className={cn(
                  "h-3 w-3 mx-0.5 shrink-0",
                  isPast ? "text-emerald-500" : "text-muted-foreground/30"
                )} />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
