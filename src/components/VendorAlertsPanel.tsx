import { useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Bell, AlertTriangle, FileText, Shield, Receipt, Clock, ChevronLeft } from "lucide-react"
import { VendorAlert, getAllVendorAlerts, getContractAlerts, getDocumentAlerts } from "@/utils/vendorAlerts"
import { useFacilityVendors } from "@/hooks/useFacilitiesData"
import { cn } from "@/lib/utils"

const iconMap = {
  receipt: Receipt,
  file: FileText,
  shield: Shield,
  clock: Clock,
}

const severityStyles = {
  critical: "border-r-destructive bg-destructive/5",
  warning: "border-r-warning bg-warning/5",
  info: "border-r-info bg-info/5",
}

const severityBadge = {
  critical: { variant: "destructive" as const, label: "حرج" },
  warning: { variant: "secondary" as const, label: "تحذير" },
  info: { variant: "outline" as const, label: "تنبيه" },
}

interface VendorAlertsPanelProps {
  /** Pass invoices from VendorManagement for overdue invoice alerts */
  invoices?: { id: string; vendorName: string; vendorId: string; description: string; totalAmount: number; dueDate: string; status: string }[]
  /** Max number of alerts to show */
  maxAlerts?: number
  /** Compact mode for main dashboard */
  compact?: boolean
  /** Navigate to vendor management */
  onViewAll?: () => void
}

export function VendorAlertsPanel({ invoices = [], maxAlerts = 10, compact = false, onViewAll }: VendorAlertsPanelProps) {
  const vendorsQuery = useFacilityVendors()
  const vendors = vendorsQuery.data || []
  const alerts = useMemo(() => {
    return getAllVendorAlerts(vendors as any, invoices).slice(0, maxAlerts)
  }, [vendors, invoices, maxAlerts])

  const counts = useMemo(() => ({
    critical: alerts.filter(a => a.severity === "critical").length,
    warning: alerts.filter(a => a.severity === "warning").length,
    info: alerts.filter(a => a.severity === "info").length,
    total: alerts.length,
  }), [alerts])

  if (alerts.length === 0) return null

  return (
    <Card className={cn("shadow-elegant rounded-2xl", counts.critical > 0 && "border-destructive/30")}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Bell className={cn("h-5 w-5", counts.critical > 0 ? "text-destructive animate-pulse" : "text-warning")} />
            تنبيهات مزودي الخدمات
            <Badge variant="secondary" className="text-xs rounded-full mr-2">{counts.total}</Badge>
          </CardTitle>
          <div className="flex items-center gap-2">
            {counts.critical > 0 && (
              <Badge variant="destructive" className="text-xs rounded-full">{counts.critical} حرج</Badge>
            )}
            {counts.warning > 0 && (
              <Badge variant="secondary" className="text-xs rounded-full">{counts.warning} تحذير</Badge>
            )}
            {onViewAll && (
              <Button variant="ghost" size="sm" className="text-xs gap-1" onClick={onViewAll}>
                عرض الكل <ChevronLeft className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {alerts.map(alert => {
          const Icon = iconMap[alert.icon]
          const badge = severityBadge[alert.severity]
          return (
            <div
              key={alert.id}
              className={cn(
                "p-3 rounded-xl border-r-4 transition-colors hover:opacity-90",
                severityStyles[alert.severity]
              )}
            >
              <div className="flex items-start gap-3">
                <div className={cn(
                  "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5",
                  alert.severity === "critical" && "bg-destructive/15",
                  alert.severity === "warning" && "bg-warning/15",
                  alert.severity === "info" && "bg-info/15",
                )}>
                  <Icon className={cn(
                    "h-4 w-4",
                    alert.severity === "critical" && "text-destructive",
                    alert.severity === "warning" && "text-warning",
                    alert.severity === "info" && "text-info",
                  )} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <p className="text-sm font-medium truncate">{alert.title}</p>
                    <Badge variant={badge.variant} className="text-[10px] rounded-full shrink-0">{badge.label}</Badge>
                  </div>
                  {!compact && (
                    <p className="text-xs text-muted-foreground">{alert.description}</p>
                  )}
                </div>
                {alert.daysRemaining < 0 && (
                  <span className="text-xs font-bold text-destructive shrink-0 mt-1">
                    متأخر {Math.abs(alert.daysRemaining)} يوم
                  </span>
                )}
                {alert.daysRemaining >= 0 && alert.daysRemaining <= 30 && (
                  <span className="text-xs font-medium text-muted-foreground shrink-0 mt-1">
                    {alert.daysRemaining} يوم
                  </span>
                )}
              </div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
