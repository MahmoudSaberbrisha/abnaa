import { cn } from "@/lib/utils"
import { ClipboardList, FileText, Wrench, ShoppingBag, BarChart3, CheckCircle2, ArrowLeft } from "lucide-react"
import { useNavigate } from "react-router-dom"

const stages = [
  { key: "requests", label: "طلبات الفعاليات", icon: ClipboardList, path: "/events/requests", description: "استقبال واعتماد الطلبات" },
  { key: "planning", label: "التخطيط والاعتماد", icon: FileText, path: "/events/planning", description: "خطط التشغيل والميزانية" },
  { key: "operations", label: "التجهيز الميداني", icon: Wrench, path: "/events/operations", description: "تجهيز وتنسيق ميداني" },
  { key: "procurement", label: "المشتريات", icon: ShoppingBag, path: "/events/procurement", description: "مستلزمات تشغيلية" },
  { key: "evaluation", label: "التقييم والإقفال", icon: BarChart3, path: "/events/evaluation", description: "تقييم ودروس مستفادة" },
]

interface EventWorkflowMapProps {
  activeStage: string
  stats?: Record<string, number>
}

export function EventWorkflowMap({ activeStage, stats }: EventWorkflowMapProps) {
  const navigate = useNavigate()
  const activeIndex = stages.findIndex(s => s.key === activeStage)

  return (
    <div className="bg-card border border-border rounded-xl p-4 mb-6">
      <h3 className="text-xs font-bold text-muted-foreground mb-3">خريطة تدفق العمل — دورة حياة الفعالية</h3>
      <div className="flex items-center gap-1 overflow-x-auto pb-2">
        {stages.map((stage, i) => {
          const Icon = stage.icon
          const isActive = stage.key === activeStage
          const isPast = i < activeIndex

          const count = stats?.[stage.key]

          return (
            <div key={stage.key} className="flex items-center">
              <button
                onClick={() => navigate(stage.path)}
                className={cn(
                  "flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-all duration-200 min-w-[100px] relative group",
                  isActive && "bg-primary/10 border-2 border-primary shadow-sm",
                  isPast && !isActive && "bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800",
                  !isActive && !isPast && "hover:bg-muted/50 border border-transparent"
                )}
              >
                <div className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center transition-colors",
                  isActive && "bg-primary text-primary-foreground",
                  isPast && !isActive && "bg-emerald-500 text-white",
                  !isActive && !isPast && "bg-muted text-muted-foreground"
                )}>
                  {isPast && !isActive ? <CheckCircle2 className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                </div>
                <span className={cn(
                  "text-[10px] font-medium text-center leading-tight",
                  isActive ? "text-primary" : isPast ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground"
                )}>{stage.label}</span>
                {count !== undefined && count > 0 && (
                  <span className="absolute -top-1 -left-1 bg-primary text-primary-foreground text-[9px] font-bold rounded-full w-4 h-4 flex items-center justify-center">{count}</span>
                )}
                <span className="hidden group-hover:block absolute -bottom-6 text-[9px] text-muted-foreground whitespace-nowrap z-10">{stage.description}</span>
              </button>
              {i < stages.length - 1 && (
                <ArrowLeft className={cn(
                  "h-3 w-3 mx-0.5 shrink-0",
                  i < activeIndex ? "text-emerald-500" : "text-muted-foreground/30"
                )} />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
