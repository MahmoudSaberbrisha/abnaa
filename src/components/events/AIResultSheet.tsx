import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Sparkles, Loader2 } from "lucide-react"
import { toast } from "@/components/ui/sonner"
import ReactMarkdown from "react-markdown"

interface AIResultSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  subtitle?: string
  result: string
  loading: boolean
  loadingContext?: string
}

export function AIResultSheet({ open, onOpenChange, title, subtitle, result, loading, loadingContext }: AIResultSheetProps) {
  const handleCopy = () => {
    navigator.clipboard.writeText(result)
    toast.success("تم نسخ التحليل")
  }

  const handlePrint = () => {
    const printWin = window.open("", "_blank")
    if (!printWin) return
    printWin.document.write(`<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>${title}</title><style>
      body { font-family: 'Segoe UI', Tahoma, Arial, sans-serif; padding: 40px 50px; font-size: 13px; line-height: 1.9; color: #333; max-width: 800px; margin: 0 auto; }
      h1 { font-size: 18px; color: #2d5016; border-bottom: 3px solid #82a532; padding-bottom: 10px; margin-bottom: 20px; }
      h2 { font-size: 15px; color: #333; margin-top: 24px; margin-bottom: 8px; border-right: 4px solid #82a532; padding-right: 10px; }
      h3 { font-size: 13px; color: #555; margin-top: 16px; margin-bottom: 6px; font-weight: bold; }
      p { margin-bottom: 8px; }
      strong { color: #111; }
      table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 12px; }
      th { background: #f0f4e8; border: 1px solid #d4ddc4; padding: 8px 12px; text-align: right; font-weight: bold; color: #2d5016; }
      td { border: 1px solid #e0e0e0; padding: 8px 12px; text-align: right; }
      tr:nth-child(even) td { background: #fafafa; }
      tr:last-child td { font-weight: bold; background: #f5f8ef; }
      ul, ol { padding-right: 20px; margin: 8px 0; }
      li { margin-bottom: 4px; }
      blockquote { border-right: 3px solid #82a532; padding: 8px 16px; margin: 12px 0; background: #f9faf5; border-radius: 4px; }
      hr { border: none; border-top: 1px solid #e0e0e0; margin: 20px 0; }
      @media print { body { padding: 20px; } }
    </style></head><body></body></html>`)
    const container = printWin.document.createElement("div")
    container.innerHTML = result
      .replace(/^# (.*$)/gm, '<h1>$1</h1>')
      .replace(/^## (.*$)/gm, '<h2>$1</h2>')
      .replace(/^### (.*$)/gm, '<h3>$1</h3>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n/g, '<br>')
    printWin.document.body.appendChild(container)
    printWin.document.close()
    setTimeout(() => printWin.print(), 300)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-[520px] sm:w-[620px] overflow-y-auto p-0" dir="rtl">
        <div className="px-6 py-4 sticky top-0 z-10" style={{ background: 'linear-gradient(135deg, hsl(43 80% 51%), hsl(43 70% 40%))' }}>
          <SheetHeader>
            <SheetTitle className="text-white text-lg font-bold flex items-center gap-2">
              <Sparkles className="h-5 w-5" /> {title}
            </SheetTitle>
          </SheetHeader>
          {subtitle && <p className="text-white/70 text-xs mt-1">{subtitle}</p>}
        </div>
        <div className="p-6">
          {loading ? (
            <div className="flex flex-col items-center py-20 gap-4">
              <div className="relative">
                <div className="absolute inset-0 rounded-full bg-secondary/20 animate-ping" style={{ animationDuration: '2s' }} />
                <div className="relative bg-secondary/10 rounded-full p-5">
                  <Sparkles className="h-8 w-8 text-secondary animate-pulse" />
                </div>
              </div>
              <div className="text-center space-y-1.5">
                <p className="text-sm font-bold">جاري التحليل الذكي...</p>
                {loadingContext && <p className="text-xs text-muted-foreground">{loadingContext}</p>}
                <div className="flex items-center justify-center gap-1 mt-3">
                  {[0, 1, 2].map(i => (
                    <div key={i} className="w-2 h-2 rounded-full bg-secondary/60 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="ai-result-content prose prose-sm dark:prose-invert max-w-none
                [&_h1]:text-base [&_h1]:font-bold [&_h1]:text-primary [&_h1]:border-b [&_h1]:border-border [&_h1]:pb-2 [&_h1]:mb-3
                [&_h2]:text-sm [&_h2]:font-bold [&_h2]:text-foreground [&_h2]:mt-5 [&_h2]:mb-2
                [&_h3]:text-xs [&_h3]:font-bold [&_h3]:text-primary [&_h3]:mt-4 [&_h3]:mb-1.5
                [&_p]:text-xs [&_p]:leading-relaxed [&_p]:text-muted-foreground [&_p]:mb-2
                [&_ul]:space-y-1 [&_ul]:my-2
                [&_ol]:space-y-1.5 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pr-5
                [&_li]:text-xs [&_li]:text-muted-foreground [&_li]:leading-relaxed
                [&_strong]:text-foreground [&_strong]:font-bold
                [&_table]:w-full [&_table]:text-xs [&_table]:border-collapse [&_table]:my-3 [&_table]:rounded-lg [&_table]:overflow-hidden [&_table]:border [&_table]:border-border
                [&_thead]:bg-muted/60
                [&_th]:text-right [&_th]:py-2 [&_th]:px-3 [&_th]:font-bold [&_th]:text-foreground [&_th]:text-[11px] [&_th]:border-b [&_th]:border-border
                [&_td]:py-2 [&_td]:px-3 [&_td]:text-[11px] [&_td]:border-b [&_td]:border-border/50 [&_td]:text-muted-foreground
                [&_tr:last-child_td]:border-b-0 [&_tr:last-child_td]:font-bold [&_tr:last-child_td]:text-foreground [&_tr:last-child_td]:bg-muted/30
                [&_tr:hover_td]:bg-muted/20
                [&_blockquote]:border-r-2 [&_blockquote]:border-primary [&_blockquote]:pr-3 [&_blockquote]:py-2 [&_blockquote]:my-3 [&_blockquote]:bg-primary/5 [&_blockquote]:rounded-sm [&_blockquote]:text-xs
                [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-[10px] [&_code]:font-mono
                [&_hr]:my-4 [&_hr]:border-border
              ">
                <ReactMarkdown>{result}</ReactMarkdown>
              </div>
              <div className="border-t pt-3 flex gap-2">
                <Button variant="outline" size="sm" className="gap-1.5 flex-1 text-xs" onClick={handleCopy}>
                  📋 نسخ النص
                </Button>
                <Button variant="outline" size="sm" className="gap-1.5 flex-1 text-xs" onClick={handlePrint}>
                  🖨️ طباعة التقرير
                </Button>
              </div>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
