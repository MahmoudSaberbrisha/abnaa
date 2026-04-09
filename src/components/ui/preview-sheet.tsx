import * as React from "react"
import { X, Eye, Edit, Printer } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"

interface PreviewSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  subtitle?: string
  icon?: React.ReactNode
  children: React.ReactNode
  onEdit?: () => void
  onPrint?: () => void
  actions?: React.ReactNode
  className?: string
}

export function PreviewSheet({
  open,
  onOpenChange,
  title,
  subtitle,
  icon,
  children,
  onEdit,
  onPrint,
  actions,
  className,
}: PreviewSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="left"
        className={cn(
          "w-[480px] sm:max-w-[520px] p-0 grid grid-rows-[auto_1fr_auto] gap-0",
          className
        )}
        dir="rtl"
        style={{ direction: "rtl" }}
      >
        {/* Header */}
        <div className="bg-gradient-to-l from-primary/8 to-primary/3 px-5 pt-5 pb-4 border-b border-border/40">
          <SheetHeader className="space-y-1">
            <SheetTitle className="flex items-center gap-2.5 text-base">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                {icon || <Eye className="h-4 w-4 text-primary" />}
              </div>
              <span className="truncate">{title}</span>
            </SheetTitle>
            {subtitle && (
              <SheetDescription className="text-xs pr-[42px]">
                {subtitle}
              </SheetDescription>
            )}
          </SheetHeader>

          {/* Action buttons */}
          {(onEdit || onPrint || actions) && (
            <div className="flex items-center gap-1.5 mt-3 pr-[42px]">
              {onEdit && (
                <Button variant="outline" size="sm" className="h-7 gap-1.5 text-xs" onClick={onEdit}>
                  <Edit className="h-3 w-3" /> تعديل
                </Button>
              )}
              {onPrint && (
                <Button variant="outline" size="sm" className="h-7 gap-1.5 text-xs" onClick={onPrint}>
                  <Printer className="h-3 w-3" /> طباعة
                </Button>
              )}
              {actions}
            </div>
          )}
        </div>

        {/* Content */}
        <ScrollArea className="min-h-0 px-5 py-4">
          <div className="space-y-4 text-sm pb-4">
            {children}
          </div>
        </ScrollArea>

        {/* Footer */}
        <div className="border-t border-border/40 px-5 py-3 bg-card/80">
          <Button variant="outline" className="w-full h-9 text-sm" onClick={() => onOpenChange(false)}>
            إغلاق
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}

/* Helper: Info grid for detail fields */
interface PreviewFieldProps {
  label: string
  value: React.ReactNode
  className?: string
}

export function PreviewField({ label, value, className }: PreviewFieldProps) {
  return (
    <div className={cn("border border-border/60 rounded-lg p-3", className)}>
      <span className="text-muted-foreground text-[11px] block mb-0.5">{label}</span>
      <div className="font-semibold text-foreground">{value || "—"}</div>
    </div>
  )
}

export function PreviewGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 gap-2.5", className)}>
      {children}
    </div>
  )
}

export function PreviewSection({ title, children, className }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("border border-border/60 rounded-xl overflow-hidden", className)}>
      {title && (
        <div className="p-3 bg-muted/20 border-b">
          <span className="text-foreground font-semibold text-xs">{title}</span>
        </div>
      )}
      {children}
    </div>
  )
}
