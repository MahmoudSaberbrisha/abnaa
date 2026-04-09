import { useState } from "react"
import { Workflow } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

export interface WorkflowStage {
  key: string
  label: string
  responsible?: string
  desc?: string
  icon?: React.ElementType
  n?: number
}

interface WorkflowMapButtonProps {
  title: string
  stages: WorkflowStage[]
  className?: string
}

export function WorkflowMapButton({ title, stages, className }: WorkflowMapButtonProps) {
  const [open, setOpen] = useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          className={cn(
            "fixed bottom-20 left-4 z-40 w-10 h-10 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center",
            "hover:bg-primary/20 hover:scale-110 transition-all duration-200 shadow-md backdrop-blur-sm",
            "group cursor-pointer",
            className
          )}
          title={title}
        >
          <Workflow className="h-4.5 w-4.5 text-primary group-hover:text-primary" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="start"
        className="w-auto max-w-[90vw] p-4"
        dir="rtl"
      >
        <p className="text-xs font-bold text-muted-foreground mb-3">{title}</p>
        <div className="flex items-center gap-1 overflow-x-auto pb-2">
          {stages.map((s, i) => (
            <div key={s.key} className="flex items-center">
              <div className="flex flex-col items-center min-w-[80px] group cursor-pointer" title={s.desc || s.label}>
                {s.icon ? (
                  <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center mb-1 group-hover:bg-primary/20 transition-colors">
                    <s.icon className="h-4 w-4 text-primary" />
                  </div>
                ) : (
                  <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center mb-1 text-xs font-bold text-primary">
                    {s.n ?? i + 1}
                  </div>
                )}
                <span className="text-[10px] font-bold text-foreground text-center leading-tight">{s.label}</span>
                {s.responsible && (
                  <span className="text-[8px] text-muted-foreground text-center leading-tight">{s.responsible}</span>
                )}
              </div>
              {i < stages.length - 1 && <div className="w-5 h-0.5 bg-primary/30 mx-0.5 mt-[-16px]" />}
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}
