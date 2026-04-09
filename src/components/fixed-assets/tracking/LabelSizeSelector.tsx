import { cn } from "@/lib/utils"
import { type LabelSize, labelTemplates } from "./labelTemplates"

interface LabelSizeSelectorProps {
  value: LabelSize
  onChange: (size: LabelSize) => void
}

export function LabelSizeSelector({ value, onChange }: LabelSizeSelectorProps) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {labelTemplates.map(tpl => (
        <button
          key={tpl.key}
          onClick={() => onChange(tpl.key)}
          className={cn(
            "flex flex-col items-center gap-1 p-3 rounded-xl border-2 transition-all text-center cursor-pointer",
            value === tpl.key
              ? "border-primary bg-primary/5 shadow-sm"
              : "border-muted hover:border-primary/30 hover:bg-muted/50"
          )}
        >
          <span className="text-xl">{tpl.icon}</span>
          <span className="text-xs font-bold">{tpl.nameAr}</span>
          <span className="text-[10px] text-muted-foreground leading-tight">{tpl.description}</span>
          <span className="text-[9px] font-mono text-muted-foreground">{tpl.width}×{tpl.height} مم</span>
        </button>
      ))}
    </div>
  )
}
