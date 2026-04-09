import { CheckCircle, Circle, ArrowLeft, Ban, ClipboardList, UserSearch, Bell, CreditCard, Lock } from "lucide-react";

type ViolationWorkflowProps = {
  violation: {
    violation_number?: string;
    vehicle_name?: string;
    driver_name?: string | null;
    payment_status?: string;
    payment_date?: string | null;
    responsible_party?: string | null;
    status?: string;
  };
};

const stages = [
  { key: "issued", label: "صدور المخالفة", icon: Ban },
  { key: "registered", label: "تسجيل بالنظام", icon: ClipboardList },
  { key: "driver_identified", label: "تحديد السائق", icon: UserSearch },
  { key: "notified", label: "إشعار الإدارة", icon: Bell },
  { key: "payment_tracking", label: "متابعة السداد", icon: CreditCard },
  { key: "closed", label: "إغلاق المخالفة", icon: Lock },
];

export function ViolationWorkflowMap({ violation }: ViolationWorkflowProps) {
  const getStageStatus = (key: string): "completed" | "active" | "future" => {
    const v = violation;
    switch (key) {
      case "issued":
        return "completed"; // always done if violation exists
      case "registered":
        return v.violation_number ? "completed" : "active";
      case "driver_identified":
        if (v.driver_name) return "completed";
        if (v.violation_number) return "active";
        return "future";
      case "notified":
        // Consider notified if driver is identified (notification happens on registration)
        if (v.driver_name && v.responsible_party) return "completed";
        if (v.driver_name) return "active";
        return "future";
      case "payment_tracking":
        if (v.payment_status === "مدفوعة") return "completed";
        if (v.driver_name && v.responsible_party) return "active";
        return "future";
      case "closed":
        if (v.status === "مغلقة") return "completed";
        if (v.payment_status === "مدفوعة") return "active";
        return "future";
      default:
        return "future";
    }
  };

  const completedCount = stages.filter(s => getStageStatus(s.key) === "completed").length;
  const progress = Math.round((completedCount / stages.length) * 100);

  return (
    <div className="bg-gradient-to-l from-amber-500/5 to-transparent border border-amber-500/20 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
          <Ban className="h-4 w-4 text-amber-500" />
          خريطة تدفق المخالفة
        </h4>
        <span className="text-[10px] text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
          {completedCount}/{stages.length} مراحل • {progress}%
        </span>
      </div>

      {/* Progress bar */}
      <div className="w-full bg-muted rounded-full h-1.5 mb-4">
        <div
          className="bg-amber-500 h-1.5 rounded-full transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Stages */}
      <div className="flex items-center justify-between gap-1">
        {stages.map((stage, idx) => {
          const status = getStageStatus(stage.key);
          const Icon = stage.icon;
          return (
            <div key={stage.key} className="flex items-center gap-1 flex-1">
              <div className="flex flex-col items-center gap-1 flex-1 min-w-0">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                  status === "completed"
                    ? "bg-emerald-500 text-white shadow-sm shadow-emerald-500/30"
                    : status === "active"
                    ? "bg-amber-500 text-white shadow-sm shadow-amber-500/30 animate-pulse"
                    : "bg-muted text-muted-foreground"
                }`}>
                  {status === "completed" ? (
                    <CheckCircle className="h-4 w-4" />
                  ) : (
                    <Icon className="h-3.5 w-3.5" />
                  )}
                </div>
                <span className={`text-[9px] text-center leading-tight ${
                  status === "completed"
                    ? "text-emerald-600 font-medium"
                    : status === "active"
                    ? "text-amber-600 font-bold"
                    : "text-muted-foreground"
                }`}>
                  {stage.label}
                </span>
              </div>
              {idx < stages.length - 1 && (
                <ArrowLeft className={`h-3 w-3 shrink-0 mt-[-12px] ${
                  status === "completed" ? "text-emerald-400" : "text-muted-foreground/30"
                }`} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
