import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Sparkles, Loader2, Wand2 } from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { supabase } from "@/integrations/supabase/client"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

interface FormAIAssistantProps {
  /** نوع النموذج لتحديد السياق */
  formType: "event_request" | "event_plan" | "event_operation" | "event_booking" | "event_correspondence" | "event_purchase"
  /** بيانات السياق لمساعدة AI */
  context?: Record<string, unknown>
  /** callback لتعبئة الحقول */
  onFillFields: (fields: Record<string, string>) => void
  /** عرض كزر صغير في الهيدر */
  variant?: "header" | "inline"
  /** نص مخصص */
  label?: string
}

const formTypeLabels: Record<string, string> = {
  event_request: "طلب فعالية",
  event_plan: "خطة تشغيل",
  event_operation: "عملية ميدانية",
  event_booking: "حجز",
  event_correspondence: "مراسلة",
  event_purchase: "طلب شراء",
}

export function FormAIAssistant({ formType, context, onFillFields, variant = "header", label }: FormAIAssistantProps) {
  const [loading, setLoading] = useState(false)

  const handleAIFill = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase.functions.invoke("events-ai", {
        body: {
          type: "fill_form",
          context: {
            formType,
            ...context,
          },
        },
      })

      if (error) {
        if (error.message?.includes("429")) {
          toast.error("تم تجاوز حد الطلبات، حاول لاحقاً")
        } else if (error.message?.includes("402")) {
          toast.error("يرجى إضافة رصيد لاستخدام الذكاء الاصطناعي")
        } else {
          toast.error("حدث خطأ أثناء التوليد")
        }
        return
      }

      if (data?.fields) {
        onFillFields(data.fields)
        toast.success("تم ملء النموذج بمساعدة الذكاء الاصطناعي")
      } else {
        toast.info("لم يتم الحصول على بيانات من AI")
      }
    } catch {
      toast.error("فشل الاتصال بالذكاء الاصطناعي")
    } finally {
      setLoading(false)
    }
  }

  if (variant === "inline") {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleAIFill}
        disabled={loading}
        className="gap-1.5 border-secondary/40 text-secondary hover:bg-secondary/10 hover:text-secondary"
      >
        {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
        {label || "ملء ذكي"}
      </Button>
    )
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            size="sm"
            onClick={handleAIFill}
            disabled={loading}
            className="h-8 gap-1.5 rounded-lg text-xs font-bold"
            style={{ background: 'hsl(0 0% 100% / 0.2)', color: 'white', border: '1px solid hsl(0 0% 100% / 0.3)' }}
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
            {label || `تعبئة ${formTypeLabels[formType] || "النموذج"} بالذكاء الاصطناعي`}
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          <p className="text-xs">سيقوم الذكاء الاصطناعي بتوليد بيانات نموذجية احترافية لمساعدتك</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
