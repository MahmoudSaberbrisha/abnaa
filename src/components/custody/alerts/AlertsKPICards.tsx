import { motion } from "framer-motion"
import { StatCard } from "@/components/StatCard"
import { Bell, AlertTriangle, Zap, ArrowUpRight, CheckCircle, Clock, ShieldAlert, Timer } from "lucide-react"
import { CustodyAlert } from "@/utils/custodyHelpers"

interface AlertsKPICardsProps {
  alerts: CustodyAlert[]
  avgResponseMinutes: number
}

const item = { hidden: { opacity: 0, y: 15 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 200 } } }

export function AlertsKPICards({ alerts, avgResponseMinutes }: AlertsKPICardsProps) {
  const unack = alerts.filter(a => !a.acknowledged)
  const escalated = alerts.filter(a => a.escalated)
  const highSeverity = alerts.filter(a => a.severity === "عالي")
  const withAction = alerts.filter(a => a.actionTaken)
  
  // SLA breach calculation (alerts that are overdue and not acknowledged)
  const now = Date.now()
  const slaBreaches = alerts.filter(a => {
    if (a.acknowledged) return false
    const dueTime = new Date(a.dueDate).getTime()
    const hoursOverdue = (now - dueTime) / (1000 * 60 * 60)
    if (a.severity === "عالي" && hoursOverdue > 2) return true
    if (a.severity === "متوسط" && hoursOverdue > 8) return true
    if (a.severity === "منخفض" && hoursOverdue > 48) return true
    return false
  })

  return (
    <motion.div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3" variants={item}>
      <StatCard title="إجمالي التنبيهات" value={alerts.length} icon={Bell} variant="blue" />
      <StatCard title="غير مقروءة" value={unack.length} icon={AlertTriangle} variant="peach" />
      <StatCard title="عالية الخطورة" value={highSeverity.length} icon={Zap} variant="yellow" />
      <StatCard title="مُصعّدة" value={escalated.length} icon={ArrowUpRight} variant="peach" />
      <StatCard title="مقروءة" value={alerts.filter(a => a.acknowledged).length} icon={CheckCircle} variant="green" />
      <StatCard title="إجراء متخذ" value={withAction.length} icon={ShieldAlert} variant="blue" />
      <StatCard title="تجاوز SLA" value={slaBreaches.length} icon={Timer} variant="peach" />
      <StatCard 
        title="متوسط الاستجابة" 
        value={avgResponseMinutes > 0 ? `${avgResponseMinutes} د` : "—"} 
        icon={Clock} 
        variant="green" 
      />
    </motion.div>
  )
}
