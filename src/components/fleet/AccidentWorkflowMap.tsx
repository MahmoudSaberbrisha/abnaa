import { CheckCircle, Circle, AlertTriangle, FileText, FileSearch, Shield, Wrench, Lock, Megaphone, ClipboardList } from "lucide-react";
import { cn } from "@/lib/utils";

interface WorkflowStage {
  label: string;
  icon: React.ElementType;
  completed: boolean;
  active: boolean;
}

interface AccidentWorkflowMapProps {
  accident: {
    reported_by?: string | null;
    attachments?: any;
    has_traffic_report?: boolean;
    claim_status?: string;
    repair_status?: string;
    status?: string;
  };
}

export function AccidentWorkflowMap({ accident }: AccidentWorkflowMapProps) {
  const attachments = Array.isArray(accident.attachments) ? accident.attachments : [];
  const hasAccidentReport = attachments.some((a: any) => a?.type === "accident-report");
  const hasTrafficReport = accident.has_traffic_report || attachments.some((a: any) => a?.type === "traffic-report");
  const hasInsuranceClaim = accident.claim_status && accident.claim_status !== "لم يتم";
  const repairDone = accident.repair_status === "منتهي";
  const isClosed = accident.status === "مغلق";

  const stages: WorkflowStage[] = [
    { label: "وقوع حادث", icon: AlertTriangle, completed: true, active: false },
    { label: "إبلاغ الإدارة", icon: Megaphone, completed: !!accident.reported_by, active: !accident.reported_by },
    { label: "تسجيل الحادث", icon: ClipboardList, completed: true, active: false },
    { label: "رفع تقرير الحادث", icon: FileText, completed: hasAccidentReport, active: !hasAccidentReport && !!accident.reported_by },
    { label: "إرفاق تقرير المرور", icon: FileSearch, completed: hasTrafficReport, active: !hasTrafficReport && hasAccidentReport },
    { label: "فتح مطالبة تأمين", icon: Shield, completed: !!hasInsuranceClaim, active: !hasInsuranceClaim && hasTrafficReport },
    { label: "إصلاح المركبة", icon: Wrench, completed: repairDone, active: !repairDone && !!hasInsuranceClaim },
    { label: "إغلاق الحادث", icon: Lock, completed: isClosed, active: !isClosed && repairDone },
  ];

  // Find current active stage
  const activeIndex = stages.findIndex(s => s.active);

  return (
    <div className="border border-border/50 rounded-xl p-4 bg-gradient-to-l from-destructive/5 to-transparent">
      <h4 className="text-xs font-bold text-foreground mb-3 flex items-center gap-2">
        <AlertTriangle className="h-3.5 w-3.5 text-destructive" />
        مسار معالجة الحادث
      </h4>
      <div className="flex items-center gap-0 overflow-x-auto pb-2" dir="rtl">
        {stages.map((stage, i) => {
          const Icon = stage.icon;
          const isCompleted = stage.completed;
          const isActive = stage.active;
          const isFuture = !isCompleted && !isActive;

          return (
            <div key={i} className="flex items-center shrink-0">
              <div className="flex flex-col items-center gap-1.5 min-w-[72px]">
                <div
                  className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all",
                    isCompleted && "bg-emerald-500 border-emerald-500 text-white",
                    isActive && "bg-primary border-primary text-primary-foreground animate-pulse",
                    isFuture && "bg-muted border-border text-muted-foreground"
                  )}
                >
                  {isCompleted ? (
                    <CheckCircle className="h-4 w-4" />
                  ) : (
                    <Icon className="h-3.5 w-3.5" />
                  )}
                </div>
                <span
                  className={cn(
                    "text-[9px] text-center leading-tight max-w-[68px] font-medium",
                    isCompleted && "text-emerald-600",
                    isActive && "text-primary font-bold",
                    isFuture && "text-muted-foreground"
                  )}
                >
                  {stage.label}
                </span>
              </div>
              {i < stages.length - 1 && (
                <div
                  className={cn(
                    "h-0.5 w-4 shrink-0 mt-[-16px]",
                    isCompleted ? "bg-emerald-400" : "bg-border"
                  )}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
