import { useTheme } from "next-themes"
import { Toaster as Sonner, toast as sonnerToast } from "sonner"
import { CheckCircle2, AlertTriangle, XCircle, Info, Loader2 } from "lucide-react"

type ToasterProps = React.ComponentProps<typeof Sonner>

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      position="top-center"
      dir="rtl"
      gap={8}
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border group-[.toaster]:shadow-xl group-[.toaster]:rounded-xl group-[.toaster]:px-4 group-[.toaster]:py-3",
          description: "group-[.toast]:text-muted-foreground group-[.toast]:text-xs",
          actionButton:
            "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground group-[.toast]:rounded-lg group-[.toast]:font-bold group-[.toast]:text-xs",
          cancelButton:
            "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground group-[.toast]:rounded-lg",
          title: "group-[.toast]:font-bold group-[.toast]:text-sm",
        },
      }}
      {...props}
    />
  )
}

// إشعارات مخصصة مع أيقونات
type DescArg = string | { description?: string } | undefined

const extractDesc = (arg?: DescArg): string | undefined => {
  if (!arg) return undefined
  if (typeof arg === "string") return arg
  return arg.description
}

const toast = {
  success: (message: string, descOrOpts?: DescArg) =>
    sonnerToast(message, {
      description: extractDesc(descOrOpts),
      icon: <CheckCircle2 className="h-5 w-5 text-success shrink-0" />,
      className: "border-success/30 bg-success/5",
    }),

  error: (message: string, descOrOpts?: DescArg) =>
    sonnerToast(message, {
      description: extractDesc(descOrOpts),
      icon: <XCircle className="h-5 w-5 text-destructive shrink-0" />,
      className: "border-destructive/30 bg-destructive/5",
    }),

  warning: (message: string, descOrOpts?: DescArg) =>
    sonnerToast(message, {
      description: extractDesc(descOrOpts),
      icon: <AlertTriangle className="h-5 w-5 text-warning shrink-0" />,
      className: "border-warning/30 bg-warning/5",
    }),

  info: (message: string, descOrOpts?: DescArg) =>
    sonnerToast(message, {
      description: extractDesc(descOrOpts),
      icon: <Info className="h-5 w-5 text-info shrink-0" />,
      className: "border-info/30 bg-info/5",
    }),

  loading: (message: string) =>
    sonnerToast(message, {
      icon: <Loader2 className="h-5 w-5 text-primary shrink-0 animate-spin" />,
      className: "border-primary/30 bg-primary/5",
      duration: Infinity,
    }),

  dismiss: sonnerToast.dismiss,

  promise: <T,>(
    promise: Promise<T>,
    msgs: { loading: string; success: string; error: string }
  ) =>
    sonnerToast.promise(promise, {
      loading: msgs.loading,
      success: msgs.success,
      error: msgs.error,
    }),
}

export { Toaster, toast }
