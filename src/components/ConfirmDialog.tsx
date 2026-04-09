import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog"
import { AlertTriangle, Trash2, LogOut, Info } from "lucide-react"
import { cn } from "@/lib/utils"
import { motion, AnimatePresence } from "framer-motion"

export type ConfirmVariant = "danger" | "warning" | "info" | "logout"

export interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
  title?: string
  description?: string
  confirmText?: string
  cancelText?: string
  variant?: ConfirmVariant
  children?: React.ReactNode
}

const variantConfig: Record<ConfirmVariant, {
  icon: typeof Trash2
  iconBg: string
  iconColor: string
  actionClass: string
}> = {
  danger: {
    icon: Trash2,
    iconBg: "bg-destructive/10",
    iconColor: "text-destructive",
    actionClass: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
  },
  warning: {
    icon: AlertTriangle,
    iconBg: "bg-warning/10",
    iconColor: "text-warning",
    actionClass: "bg-warning text-warning-foreground hover:bg-warning/90",
  },
  info: {
    icon: Info,
    iconBg: "bg-primary/10",
    iconColor: "text-primary",
    actionClass: "bg-primary text-primary-foreground hover:bg-primary/90",
  },
  logout: {
    icon: LogOut,
    iconBg: "bg-destructive/10",
    iconColor: "text-destructive",
    actionClass: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
  },
}

export function ConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
  title = "تأكيد العملية",
  description = "هل أنت متأكد من المتابعة؟ لا يمكن التراجع عن هذا الإجراء.",
  confirmText = "تأكيد",
  cancelText = "إلغاء",
  variant = "danger",
  children,
}: ConfirmDialogProps) {
  const config = variantConfig[variant]
  const Icon = config.icon

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-md rounded-2xl p-0 overflow-hidden border-none shadow-2xl" dir="rtl" asChild>
        <motion.div
          initial={{ opacity: 0, scale: 0.85, y: 30 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          transition={{ type: "spring", damping: 25, stiffness: 350 }}
        >
          {/* الشريط العلوي الملون */}
          <motion.div
            className={cn("h-1.5 w-full origin-right",
              variant === "danger" || variant === "logout" ? "bg-destructive" :
              variant === "warning" ? "bg-warning" : "bg-primary"
            )}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ delay: 0.15, duration: 0.4, ease: "easeOut" }}
          />

          <div className="p-6 pt-5 space-y-5">
            <AlertDialogHeader className="space-y-4 text-center sm:text-center">
              {/* الأيقونة */}
              <div className="flex justify-center">
                <motion.div
                  className={cn("w-16 h-16 rounded-2xl flex items-center justify-center", config.iconBg)}
                  initial={{ scale: 0, rotate: -20 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", damping: 12, stiffness: 200, delay: 0.1 }}
                >
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", damping: 10, stiffness: 300, delay: 0.25 }}
                  >
                    <Icon className={cn("h-8 w-8", config.iconColor)} />
                  </motion.div>
                </motion.div>
              </div>
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.3 }}
              >
                <AlertDialogTitle className="text-xl font-bold">{title}</AlertDialogTitle>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.28, duration: 0.3 }}
              >
                <AlertDialogDescription className="text-sm leading-relaxed text-muted-foreground">
                  {description}
                </AlertDialogDescription>
              </motion.div>
              {children}
            </AlertDialogHeader>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35, duration: 0.3 }}
            >
              <AlertDialogFooter className="flex-row-reverse sm:flex-row-reverse gap-3 pt-2">
                <AlertDialogAction
                  onClick={onConfirm}
                  className={cn("flex-1 rounded-xl h-11 font-bold text-sm transition-transform active:scale-95", config.actionClass)}
                >
                  {confirmText}
                </AlertDialogAction>
                <AlertDialogCancel className="flex-1 rounded-xl h-11 font-bold text-sm border-2 mt-0 sm:mt-0 transition-transform active:scale-95">
                  {cancelText}
                </AlertDialogCancel>
              </AlertDialogFooter>
            </motion.div>
          </div>
        </motion.div>
      </AlertDialogContent>
    </AlertDialog>
  )
}
