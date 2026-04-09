import { useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  AlertTriangle, MapPin, UserX, Shield, Clock,
  Bell, ExternalLink, Users
} from "lucide-react"
import { Asset } from "@/utils/assetHelpers"
import { useWarranties } from "@/hooks/useAssetsData"
import { useNavigate } from "react-router-dom"
import { BulkActionDialog } from "./BulkActionDialog"

interface ExceptionAlert {
  id: string
  type: string
  icon: typeof AlertTriangle
  severity: "critical" | "high" | "medium" | "low"
  count: number
  title: string
  description: string
  action: string
  actionUrl: string
  bulkAction?: string
  assets: { id: string; name: string; detail: string }[]
}

interface Props {
  assets: Asset[]
}

const severityConfig = {
  critical: { bg: "border-destructive/40 bg-destructive/5", icon: "text-destructive", badge: "bg-destructive text-destructive-foreground" },
  high: { bg: "border-destructive/30 bg-destructive/5", icon: "text-destructive", badge: "bg-destructive/80 text-destructive-foreground" },
  medium: { bg: "border-warning/30 bg-warning/5", icon: "text-warning", badge: "bg-warning text-warning-foreground" },
  low: { bg: "border-border bg-muted/30", icon: "text-muted-foreground", badge: "bg-muted text-muted-foreground" },
}

export function ExceptionAlerts({ assets }: Props) {
  const navigate = useNavigate()
  const { data: warranties = [] } = useWarranties()
  const [bulkDialog, setBulkDialog] = useState<{ open: boolean; type: string; assets: { id: string; name: string; detail: string }[] }>({ open: false, type: "", assets: [] })

  const alerts = useMemo(() => {
    const result: ExceptionAlert[] = []
    const active = assets.filter(a => ["نشط", "صيانة"].includes(a.status))

    // 1. Assets without location
    const noLocation = active.filter(a => !a.location || a.location.trim() === "")
    if (noLocation.length > 0) {
      result.push({
        id: "no-location",
        type: "موقع",
        icon: MapPin,
        severity: "high",
        count: noLocation.length,
        title: "أصول بدون موقع",
        description: `${noLocation.length} أصل فعّال بدون موقع محدد في النظام`,
        action: "تعيين موقع",
        actionUrl: "/fixed-assets/movements",
        bulkAction: "تعيين موقع جماعي",
        assets: noLocation.map(a => ({ id: a.id, name: a.name, detail: a.department })),
      })
    }

    // 2. Assets without custody
    const noCustody = active.filter(a => !a.user || a.user.trim() === "" || a.user === "—")
    if (noCustody.length > 0) {
      result.push({
        id: "no-custody",
        type: "عهدة",
        icon: UserX,
        severity: "high",
        count: noCustody.length,
        title: "أصول بدون عهدة",
        description: `${noCustody.length} أصل بدون مستحفظ مسجل`,
        action: "إنشاء محضر عهدة",
        actionUrl: "/custody",
        bulkAction: "إنشاء محضر جماعي",
        assets: noCustody.map(a => ({ id: a.id, name: a.name, detail: a.location })),
      })
    }

    // 3. Warranty expiry
    const expiredW = warranties.filter(w => w.status === "منتهي")
    const expiringW = warranties.filter(w => w.status === "قريب الانتهاء")
    if (expiredW.length > 0) {
      result.push({
        id: "warranty-expired",
        type: "ضمان منتهي",
        icon: Shield,
        severity: "high",
        count: expiredW.length,
        title: "ضمانات/عقود منتهية",
        description: `${expiredW.length} ضمان أو عقد صيانة منتهي`,
        action: "تجديد العقد",
        actionUrl: "/fixed-assets/warranties",
        assets: expiredW.map(w => ({ id: w.asset_id, name: (w as any).assetName || w.provider, detail: `انتهى: ${w.end_date}` })),
      })
    }
    if (expiringW.length > 0) {
      result.push({
        id: "warranty-expiring",
        type: "ضمان قريب الانتهاء",
        icon: Shield,
        severity: "medium",
        count: expiringW.length,
        title: "ضمانات قريبة الانتهاء",
        description: `${expiringW.length} ضمان/عقد ينتهي قريباً`,
        action: "طلب تمديد",
        actionUrl: "/fixed-assets/warranties",
        assets: expiringW.map(w => ({ id: w.asset_id, name: (w as any).assetName || w.provider, detail: `ينتهي: ${w.end_date}` })),
      })
    }

    // 4. Over useful life
    const overLife = active.filter(a => {
      const months = (new Date().getTime() - new Date(a.purchaseDate).getTime()) / (1000 * 60 * 60 * 24 * 30)
      return months > a.usefulLife * 12
    })
    const nearEnd = active.filter(a => {
      const months = (new Date().getTime() - new Date(a.purchaseDate).getTime()) / (1000 * 60 * 60 * 24 * 30)
      const remaining = (a.usefulLife * 12) - months
      return remaining > 0 && remaining <= 3
    })

    if (overLife.length > 0) {
      result.push({
        id: "over-life",
        type: "عمر إنتاجي",
        icon: Clock,
        severity: "medium",
        count: overLife.length,
        title: "تجاوز العمر الإنتاجي",
        description: `${overLife.length} أصل تجاوز عمره الإنتاجي المقدّر`,
        action: "تقييم استبدال/شطب",
        actionUrl: "/fixed-assets/disposal",
        assets: overLife.map(a => {
          const years = Math.round((new Date().getTime() - new Date(a.purchaseDate).getTime()) / (1000 * 60 * 60 * 24 * 365))
          return { id: a.id, name: a.name, detail: `عمر فعلي: ${years} سنة / مقدّر: ${a.usefulLife} سنة` }
        }),
      })
    }

    // 4b. Near end of useful life (within 90 days / 3 months)
    if (nearEnd.length > 0) {
      result.push({
        id: "near-end-life",
        type: "قرب نهاية العمر",
        icon: Clock,
        severity: "medium",
        count: nearEnd.length,
        title: "قريب من نهاية العمر الإنتاجي",
        description: `${nearEnd.length} أصل سينتهي عمره الإنتاجي خلال 90 يوماً`,
        action: "تخطيط استبدال",
        actionUrl: "/fixed-assets/lifecycle",
        assets: nearEnd.map(a => {
          const months = (new Date().getTime() - new Date(a.purchaseDate).getTime()) / (1000 * 60 * 60 * 24 * 30)
          const remaining = Math.round((a.usefulLife * 12) - months)
          return { id: a.id, name: a.name, detail: `متبقي: ${remaining} شهر` }
        }),
      })
    }

    // 5. Disabled assets
    const disabled = assets.filter(a => a.status === "معطل")
    if (disabled.length > 0) {
      result.push({
        id: "disabled",
        type: "حالة",
        icon: AlertTriangle,
        severity: "high",
        count: disabled.length,
        title: "أصول معطلة",
        description: `${disabled.length} أصل معطل يحتاج مراجعة لاتخاذ قرار`,
        action: "مراجعة وتقييم",
        actionUrl: "/fixed-assets/register",
        assets: disabled.map(a => ({ id: a.id, name: a.name, detail: a.condition })),
      })
    }

    return result.sort((a, b) => {
      const order = { critical: 0, high: 1, medium: 2, low: 3 }
      return order[a.severity] - order[b.severity]
    })
  }, [assets])

  const totalExceptions = alerts.reduce((s, a) => s + a.count, 0)

  return (
    <>
      <Card className="shadow-elegant">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-destructive/10 grid place-items-center">
              <Bell className="h-4 w-4 text-destructive" />
            </div>
            تنبيهات واستثناءات
            <Badge variant="outline" className="mr-auto text-xs">{totalExceptions} استثناء</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <ScrollArea className="max-h-[420px]">
            <div className="space-y-3">
              {alerts.map(alert => {
                const cfg = severityConfig[alert.severity]
                const Icon = alert.icon
                return (
                  <div key={alert.id} className={`rounded-xl border p-4 ${cfg.bg} transition-all hover:shadow-sm`}>
                    <div className="flex items-start gap-3">
                      <div className={`w-9 h-9 rounded-lg grid place-items-center flex-shrink-0 ${alert.severity === "high" || alert.severity === "critical" ? "bg-destructive/10" : "bg-warning/10"}`}>
                        <Icon className={`h-5 w-5 ${cfg.icon}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge className={`text-[10px] ${cfg.badge}`}>{alert.type}</Badge>
                          <span className="text-lg font-bold">{alert.count}</span>
                        </div>
                        <p className="text-sm font-medium">{alert.title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{alert.description}</p>
                        
                        {/* Show first 2 affected assets */}
                        {alert.assets.length > 0 && (
                          <div className="mt-2 space-y-1">
                            {alert.assets.slice(0, 2).map(a => (
                              <div key={a.id} className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-current flex-shrink-0" />
                                <span className="font-medium">{a.id}</span>
                                <span className="truncate">{a.name}</span>
                                <span className="text-[10px] mr-auto opacity-70">{a.detail}</span>
                              </div>
                            ))}
                            {alert.assets.length > 2 && (
                              <p className="text-[10px] text-muted-foreground/70">+ {alert.assets.length - 2} آخرون</p>
                            )}
                          </div>
                        )}

                        <div className="flex items-center gap-2 mt-3">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs gap-1"
                            onClick={() => navigate(alert.actionUrl)}
                          >
                            {alert.action} <ExternalLink className="h-3 w-3" />
                          </Button>
                          {alert.bulkAction && (
                            <Button
                              size="sm"
                              variant="secondary"
                              className="h-7 text-xs gap-1"
                              onClick={() => setBulkDialog({ open: true, type: alert.id, assets: alert.assets })}
                            >
                              <Users className="h-3 w-3" /> {alert.bulkAction}
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}

              {alerts.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <Shield className="h-10 w-10 mx-auto mb-2 text-success/40" />
                  <p className="text-sm">لا توجد استثناءات حالياً ✓</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      <BulkActionDialog
        open={bulkDialog.open}
        onOpenChange={(open) => setBulkDialog(prev => ({ ...prev, open }))}
        type={bulkDialog.type}
        assets={bulkDialog.assets}
      />
    </>
  )
}
