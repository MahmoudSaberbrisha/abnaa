import { motion } from "framer-motion"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Eye, CheckCircle, ArrowUpRight, Clock, AlertTriangle } from "lucide-react"
import { CustodyAlert, getAlertSeverityColor, formatDate } from "@/utils/custodyHelpers"

interface AlertsTableProps {
  alerts: CustodyAlert[]
  selectedIds: string[]
  onSelectAll: (checked: boolean) => void
  onSelectOne: (id: string, checked: boolean) => void
  onViewDetail: (alert: CustodyAlert) => void
  onMarkRead: (id: string) => void
  onEscalate: (id: string) => void
}

const item = { hidden: { opacity: 0, y: 15 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 200 } } }

export function AlertsTable({
  alerts,
  selectedIds,
  onSelectAll,
  onSelectOne,
  onViewDetail,
  onMarkRead,
  onEscalate,
}: AlertsTableProps) {
  const now = Date.now()

  const getTimeStatus = (alert: CustodyAlert) => {
    if (alert.acknowledged) return { label: "مُنجز", color: "text-success", urgent: false }
    
    const dueTime = new Date(alert.dueDate).getTime()
    const hoursRemaining = (dueTime - now) / (1000 * 60 * 60)
    
    if (hoursRemaining < 0) {
      return { label: `متأخر ${Math.abs(Math.floor(hoursRemaining))} س`, color: "text-destructive", urgent: true }
    }
    if (hoursRemaining < 2) {
      return { label: `${Math.floor(hoursRemaining * 60)} دقيقة`, color: "text-warning", urgent: true }
    }
    if (hoursRemaining < 24) {
      return { label: `${Math.floor(hoursRemaining)} ساعة`, color: "text-warning", urgent: false }
    }
    return { label: `${Math.floor(hoursRemaining / 24)} يوم`, color: "text-muted-foreground", urgent: false }
  }

  return (
    <motion.div variants={item}>
      <Card className="shadow-sm">
        <CardContent className="pt-5">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[40px]">
                  <Checkbox
                    checked={selectedIds.length === alerts.length && alerts.length > 0}
                    onCheckedChange={onSelectAll}
                  />
                </TableHead>
                <TableHead className="text-right">النوع</TableHead>
                <TableHead className="text-right">الأصل</TableHead>
                <TableHead className="text-right">الموظف</TableHead>
                <TableHead className="text-right">الرسالة</TableHead>
                <TableHead className="text-right">الوقت المتبقي</TableHead>
                <TableHead className="text-right">الخطورة</TableHead>
                <TableHead className="text-right">الحالة</TableHead>
                <TableHead className="text-right">إجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {alerts.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-10 text-muted-foreground">
                    <AlertTriangle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    لا توجد تنبيهات مطابقة للفلاتر
                  </TableCell>
                </TableRow>
              )}
              {alerts.map((alert, i) => {
                const timeStatus = getTimeStatus(alert)
                return (
                  <motion.tr
                    key={alert.id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className={`border-b transition-colors hover:bg-muted/50 cursor-pointer ${
                      !alert.acknowledged ? "bg-warning/5" : ""
                    } ${timeStatus.urgent ? "animate-pulse" : ""}`}
                    onClick={() => onViewDetail(alert)}
                  >
                    <TableCell onClick={e => e.stopPropagation()}>
                      <Checkbox
                        checked={selectedIds.includes(alert.id)}
                        onCheckedChange={(checked) => onSelectOne(alert.id, !!checked)}
                      />
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[10px]">{alert.type}</Badge>
                    </TableCell>
                    <TableCell className="font-medium text-sm">{alert.assetName}</TableCell>
                    <TableCell>{alert.employeeName}</TableCell>
                    <TableCell className="text-xs max-w-[200px] truncate">{alert.message}</TableCell>
                    <TableCell>
                      <div className={`flex items-center gap-1 text-xs ${timeStatus.color}`}>
                        <Clock className="h-3 w-3" />
                        {timeStatus.label}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={getAlertSeverityColor(alert.severity)}>{alert.severity}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1 flex-wrap">
                        {alert.acknowledged ? (
                          <Badge className="bg-success/15 text-success text-[10px]">مقروء</Badge>
                        ) : (
                          <Badge className="bg-warning/15 text-warning text-[10px]">جديد</Badge>
                        )}
                        {alert.escalated && (
                          <Badge className="bg-destructive/15 text-destructive text-[10px]">مُصعّد</Badge>
                        )}
                        {alert.actionTaken && (
                          <Badge className="bg-primary/15 text-primary text-[10px]">إجراء</Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                        <button className="action-icon view" onClick={() => onViewDetail(alert)}>
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        {!alert.acknowledged && (
                          <>
                            <button 
                              className="action-icon start"
                              onClick={() => onMarkRead(alert.id)} 
                            >
                              <CheckCircle className="h-3.5 w-3.5" />
                            </button>
                            {alert.severity === "عالي" && !alert.escalated && (
                              <button 
                                className="action-icon end"
                                onClick={() => onEscalate(alert.id)}
                              >
                                <ArrowUpRight className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </TableCell>
                  </motion.tr>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </motion.div>
  )
}
