import { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"

export interface FormTabItem {
  id: string
  label: string
  icon: LucideIcon
  badge?: number | string
}

interface FormTabsProps {
  tabs: FormTabItem[]
  activeTab: string
  onTabChange: (tab: string) => void
  className?: string
}

export function FormTabs({ tabs, activeTab, onTabChange, className }: FormTabsProps) {
  return (
    <div className={cn("relative flex items-stretch rounded-xl border border-border/60 bg-muted/30 p-1 gap-1 overflow-hidden", className)} dir="rtl">
      {/* Background glow */}
      <div className="absolute inset-0 bg-gradient-to-l from-primary/3 via-transparent to-secondary/3 pointer-events-none" />
      
      {tabs.map((tab, index) => {
        const isActive = activeTab === tab.id
        const Icon = tab.icon
        const number = index + 1

        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            className={cn(
              "relative flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-semibold transition-all duration-300 z-10",
              isActive
                ? "text-white shadow-lg"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
            )}
          >
            {/* Active background with animation */}
            {isActive && (
              <motion.div
                layoutId="formTabActive"
                className="absolute inset-0 rounded-lg"
                style={{
                  background: "linear-gradient(135deg, hsl(82 53% 49%), hsl(82 45% 38%))",
                  boxShadow: "0 4px 15px hsl(82 53% 49% / 0.35), inset 0 1px 0 hsl(82 60% 65% / 0.3)"
                }}
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
              />
            )}

            {/* Number circle */}
            <span className={cn(
              "relative z-10 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 transition-all duration-300",
              isActive
                ? "bg-white/25 text-white border border-white/30"
                : "bg-muted text-muted-foreground border border-border/60"
            )}>
              {number}
            </span>

            {/* Icon */}
            <Icon className={cn(
              "relative z-10 h-3.5 w-3.5 shrink-0 transition-colors duration-300",
              isActive ? "text-white" : "text-secondary"
            )} />

            {/* Label */}
            <span className="relative z-10 truncate">{tab.label}</span>

            {/* Badge */}
            {tab.badge !== undefined && tab.badge !== 0 && (
              <span className={cn(
                "relative z-10 min-w-[18px] h-[18px] rounded-full flex items-center justify-center text-[9px] font-bold px-1 shrink-0 transition-all duration-300",
                isActive
                  ? "bg-white/25 text-white border border-white/30"
                  : "bg-secondary/15 text-secondary border border-secondary/30"
              )}>
                {tab.badge}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
