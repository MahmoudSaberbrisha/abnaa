import { LucideIcon, ArrowUpRight } from "lucide-react"
import { cn } from "@/lib/utils"

interface StatCardProps {
  title: string
  value: string | number
  icon: LucideIcon
  trend?: {
    value: string
    isPositive: boolean
  }
  subtitle?: string
  unit?: string
  variant?: "green" | "yellow" | "blue" | "peach" | "primary" | "secondary" | "accent" | "success" | "warning" | "info" | "violet" | "amber" | "sky" | "emerald" | "rose" | "cyan" | "teal"
  subStats?: { label: string; value: string | number }[]
  className?: string
}

const variantStyles: Record<string, {
  gradient: string
  borderColor: string
  iconBg: string
  accentColor: string
  decorBg: string
}> = {
  green:     { gradient: "from-emerald-100 via-green-50 to-teal-50",   borderColor: "border-emerald-200/60", iconBg: "bg-emerald-500",  accentColor: "text-emerald-600", decorBg: "bg-emerald-500" },
  emerald:   { gradient: "from-emerald-100 via-green-50 to-teal-50",   borderColor: "border-emerald-200/60", iconBg: "bg-emerald-500",  accentColor: "text-emerald-600", decorBg: "bg-emerald-500" },
  yellow:    { gradient: "from-amber-100 via-yellow-50 to-orange-50",  borderColor: "border-amber-200/60",   iconBg: "bg-amber-500",    accentColor: "text-amber-600",   decorBg: "bg-amber-500" },
  amber:     { gradient: "from-amber-100 via-yellow-50 to-orange-50",  borderColor: "border-amber-200/60",   iconBg: "bg-amber-500",    accentColor: "text-amber-600",   decorBg: "bg-amber-500" },
  blue:      { gradient: "from-sky-100 via-blue-50 to-cyan-50",        borderColor: "border-sky-200/60",     iconBg: "bg-sky-500",      accentColor: "text-sky-600",     decorBg: "bg-sky-500" },
  sky:       { gradient: "from-sky-100 via-blue-50 to-cyan-50",        borderColor: "border-sky-200/60",     iconBg: "bg-sky-500",      accentColor: "text-sky-600",     decorBg: "bg-sky-500" },
  peach:     { gradient: "from-orange-100 via-orange-50 to-amber-50",  borderColor: "border-orange-200/60",  iconBg: "bg-orange-500",   accentColor: "text-orange-600",  decorBg: "bg-orange-500" },
  primary:   { gradient: "from-emerald-100 via-green-50 to-teal-50",   borderColor: "border-emerald-200/60", iconBg: "bg-primary",      accentColor: "text-primary",     decorBg: "bg-primary" },
  secondary: { gradient: "from-amber-100 via-yellow-50 to-orange-50",  borderColor: "border-amber-200/60",   iconBg: "bg-secondary",    accentColor: "text-secondary-dark", decorBg: "bg-secondary" },
  accent:    { gradient: "from-amber-100 via-yellow-50 to-orange-50",  borderColor: "border-amber-200/60",   iconBg: "bg-accent",       accentColor: "text-secondary-dark", decorBg: "bg-accent" },
  success:   { gradient: "from-emerald-100 via-green-50 to-teal-50",   borderColor: "border-emerald-200/60", iconBg: "bg-success",      accentColor: "text-emerald-600", decorBg: "bg-success" },
  warning:   { gradient: "from-amber-100 via-yellow-50 to-orange-50",  borderColor: "border-amber-200/60",   iconBg: "bg-warning",      accentColor: "text-amber-600",   decorBg: "bg-warning" },
  info:      { gradient: "from-sky-100 via-blue-50 to-cyan-50",        borderColor: "border-sky-200/60",     iconBg: "bg-info",         accentColor: "text-sky-600",     decorBg: "bg-info" },
  violet:    { gradient: "from-violet-100 via-purple-50 to-fuchsia-50", borderColor: "border-violet-200/60", iconBg: "bg-violet-500",   accentColor: "text-violet-600",  decorBg: "bg-violet-500" },
  rose:      { gradient: "from-rose-100 via-pink-50 to-red-50",        borderColor: "border-rose-200/60",    iconBg: "bg-rose-500",     accentColor: "text-rose-600",    decorBg: "bg-rose-500" },
  cyan:      { gradient: "from-cyan-100 via-cyan-50 to-sky-50",        borderColor: "border-cyan-200/60",    iconBg: "bg-cyan-500",     accentColor: "text-cyan-600",    decorBg: "bg-cyan-500" },
  teal:      { gradient: "from-teal-100 via-teal-50 to-emerald-50",    borderColor: "border-teal-200/60",    iconBg: "bg-teal-500",     accentColor: "text-teal-600",    decorBg: "bg-teal-500" },
}

export function StatCard({ 
  title, 
  value, 
  icon: Icon, 
  trend, 
  subtitle,
  unit,
  variant = "green",
  subStats,
  className 
}: StatCardProps) {
  const style = variantStyles[variant] || variantStyles.green

  return (
    <div className={cn(
      "group relative overflow-hidden rounded-2xl border",
      style.borderColor,
      `bg-gradient-to-br ${style.gradient}`,
      "p-4 transition-all duration-300 ease-out",
      "hover:shadow-lg hover:shadow-black/5 hover:-translate-y-1 hover:scale-[1.02]",
      "cursor-default",
      className
    )}>
      {/* Arrow icon */}
      <ArrowUpRight className={cn("absolute top-3 start-3 h-3.5 w-3.5 opacity-30 group-hover:opacity-70 transition-opacity", style.accentColor)} />

      {/* Icon */}
      <div className="flex justify-end mb-3">
        <div className={cn(
          "p-2.5 rounded-2xl shadow-lg shadow-black/10 group-hover:scale-110 transition-transform duration-300",
          style.iconBg
        )}>
          <Icon className="h-5 w-5 text-white" />
        </div>
      </div>

      {/* Title + subtitle */}
      <h3 className="text-sm font-bold text-foreground mb-0.5 leading-snug">{title}</h3>
      {(subtitle || trend) && (
        <p className="text-[11px] text-muted-foreground mb-2">
          {subtitle || trend?.value}
        </p>
      )}

      {/* Value */}
      <div className="flex items-baseline gap-1 mb-1">
        <span className={cn("text-2xl font-extrabold tracking-tight", style.accentColor)}>
          {typeof value === 'number' ? value.toLocaleString('ar-SA') : value}
        </span>
        {unit && <span className="text-xs text-muted-foreground">{unit}</span>}
      </div>

      {/* Sub stats as pills */}
      {subStats && subStats.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 mt-2">
          {subStats.map((sub, i) => (
            <div key={i} className="flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] bg-white/60 shadow-sm">
              <span className="font-bold text-foreground">{sub.value}</span>
              <span className="text-muted-foreground truncate">{sub.label}</span>
            </div>
          ))}
        </div>
      )}

      {/* Decorative circle */}
      <div className={cn("absolute -bottom-6 -start-6 h-24 w-24 rounded-full opacity-[0.06] group-hover:opacity-[0.1] transition-opacity", style.decorBg)} />
    </div>
  )
}

interface MiniStatCardProps {
  label: string
  value: string | number
  icon: LucideIcon
  iconColor?: string
}

export function MiniStatCard({ label, value, icon: Icon, iconColor = "text-primary" }: MiniStatCardProps) {
  return (
    <div className="group rounded-2xl border border-border/60 bg-card p-4 text-center transition-all duration-200 hover:shadow-md hover:-translate-y-0.5">
      <div className="flex justify-center mb-2.5">
        <div className={cn(
          "w-9 h-9 rounded-xl flex items-center justify-center bg-muted/50",
          iconColor
        )}>
          <Icon className="h-4.5 w-4.5" />
        </div>
      </div>
      <p className="text-2xl font-extrabold text-foreground">{typeof value === 'number' ? value.toLocaleString('ar-SA') : value}</p>
      <p className="text-[10px] text-muted-foreground mt-1">{label}</p>
    </div>
  )
}
