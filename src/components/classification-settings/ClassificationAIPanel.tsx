import { useState, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription
} from "@/components/ui/sheet"
import { toast } from "@/components/ui/sonner"
import {
  Sparkles, FolderTree, Landmark, BarChart3, TreePine,
  Loader2, Send, Copy, CheckCircle2
} from "lucide-react"
import { type AssetClassification } from "./classificationData"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  classifications: AssetClassification[]
}

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/classification-ai`

function treeToText(items: AssetClassification[], level = 0): string {
  return items.map(i => {
    const indent = "  ".repeat(level)
    const depInfo = `[${i.depMethod}, ${i.usefulLife}سنة, ${i.residualValue}%]`
    const children = i.children ? "\n" + treeToText(i.children, level + 1) : ""
    return `${indent}- ${i.code}: ${i.name} ${depInfo} (${i.assetCount} أصل)${children}`
  }).join("\n")
}

export function ClassificationAIPanel({ open, onOpenChange, classifications }: Props) {
  const [activeTab, setActiveTab] = useState("suggest")
  const [assetName, setAssetName] = useState("")
  const [sectorDesc, setSectorDesc] = useState("")
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState("")
  const [copied, setCopied] = useState(false)

  const currentTreeText = treeToText(classifications)

  const streamAI = useCallback(async (mode: string, extraParams: Record<string, string> = {}) => {
    setLoading(true)
    setResult("")

    try {
      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          mode,
          currentTree: currentTreeText,
          ...extraParams,
        }),
      })

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({ error: "خطأ غير متوقع" }))
        if (resp.status === 429) {
          toast.error("تم تجاوز حد الاستخدام", "يرجى المحاولة بعد قليل")
        } else if (resp.status === 402) {
          toast.error("رصيد غير كافٍ", "يرجى إضافة رصيد للذكاء الاصطناعي")
        } else {
          toast.error(err.error || "خطأ في الاتصال")
        }
        setLoading(false)
        return
      }

      if (!resp.body) throw new Error("No stream body")

      const reader = resp.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ""
      let fullText = ""

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })

        let newlineIndex: number
        while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, newlineIndex)
          buffer = buffer.slice(newlineIndex + 1)
          if (line.endsWith("\r")) line = line.slice(0, -1)
          if (line.startsWith(":") || line.trim() === "") continue
          if (!line.startsWith("data: ")) continue
          const jsonStr = line.slice(6).trim()
          if (jsonStr === "[DONE]") break
          try {
            const parsed = JSON.parse(jsonStr)
            const content = parsed.choices?.[0]?.delta?.content
            if (content) {
              fullText += content
              setResult(fullText)
            }
          } catch {
            buffer = line + "\n" + buffer
            break
          }
        }
      }
    } catch (e) {
      console.error(e)
      toast.error("خطأ في الاتصال بالذكاء الاصطناعي")
    } finally {
      setLoading(false)
    }
  }, [currentTreeText])

  const handleSuggest = () => {
    if (!assetName.trim()) { toast.error("يرجى إدخال اسم الأصل"); return }
    streamAI("suggest_classification", { assetName: assetName.trim() })
  }

  const handleAnalyze = () => streamAI("analyze_structure")

  const handleSuggestAccounts = () => {
    if (!assetName.trim()) { toast.error("يرجى إدخال اسم التصنيف"); return }
    streamAI("suggest_accounts", { assetName: assetName.trim() })
  }

  const handleGenerate = () => {
    if (!sectorDesc.trim()) { toast.error("يرجى وصف طبيعة النشاط"); return }
    streamAI("generate_tree", { sectorDescription: sectorDesc.trim() })
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(result)
    setCopied(true)
    toast.success("تم نسخ النتيجة")
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-[480px] sm:w-[540px] p-0 flex flex-col">
        <SheetHeader className="p-5 pb-3 border-b border-border/50">
          <SheetTitle className="flex items-center gap-2 text-base">
            <div className="p-1.5 rounded-lg bg-primary/10">
              <Sparkles className="h-5 w-5 text-primary" />
            </div>
            مساعد تصنيفات الأصول الذكي
          </SheetTitle>
          <SheetDescription className="text-xs">
            تحليل واقتراح التصنيفات والحسابات المالية باستخدام الذكاء الاصطناعي
          </SheetDescription>
        </SheetHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
          <TabsList className="mx-4 mt-3 grid grid-cols-4 h-auto">
            <TabsTrigger value="suggest" className="text-[11px] py-1.5 gap-1 flex-col h-auto">
              <FolderTree className="h-3.5 w-3.5" />
              اقتراح تصنيف
            </TabsTrigger>
            <TabsTrigger value="analyze" className="text-[11px] py-1.5 gap-1 flex-col h-auto">
              <BarChart3 className="h-3.5 w-3.5" />
              تحليل الهيكل
            </TabsTrigger>
            <TabsTrigger value="accounts" className="text-[11px] py-1.5 gap-1 flex-col h-auto">
              <Landmark className="h-3.5 w-3.5" />
              حسابات مالية
            </TabsTrigger>
            <TabsTrigger value="generate" className="text-[11px] py-1.5 gap-1 flex-col h-auto">
              <TreePine className="h-3.5 w-3.5" />
              توليد شجرة
            </TabsTrigger>
          </TabsList>

          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Suggest Classification */}
            <TabsContent value="suggest" className="flex-1 flex flex-col m-0 p-4 gap-3 overflow-hidden">
              <div className="space-y-2">
                <Label className="text-sm font-medium">اسم الأصل</Label>
                <div className="flex gap-2">
                  <Input
                    value={assetName}
                    onChange={e => setAssetName(e.target.value)}
                    placeholder="مثال: جهاز بروجكتور، سيارة تويوتا، برنامج ERP..."
                    onKeyDown={e => e.key === "Enter" && handleSuggest()}
                  />
                  <Button onClick={handleSuggest} disabled={loading} size="sm" className="shrink-0">
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  </Button>
                </div>
                <p className="text-[11px] text-muted-foreground">أدخل اسم الأصل وسيقترح النظام التصنيف المناسب مع سياسة الإهلاك</p>
              </div>
              <ResultArea result={result} loading={loading} onCopy={handleCopy} copied={copied} />
            </TabsContent>

            {/* Analyze Structure */}
            <TabsContent value="analyze" className="flex-1 flex flex-col m-0 p-4 gap-3 overflow-hidden">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium">تحليل هيكل التصنيفات الحالي</Label>
                  <Badge variant="secondary" className="text-[10px]">
                    {classifications.length} فئة رئيسية
                  </Badge>
                </div>
                <Button onClick={handleAnalyze} disabled={loading} className="w-full">
                  {loading ? <Loader2 className="h-4 w-4 ml-2 animate-spin" /> : <BarChart3 className="h-4 w-4 ml-2" />}
                  تحليل الهيكل واكتشاف الفجوات
                </Button>
                <p className="text-[11px] text-muted-foreground">يحلل الشجرة الحالية ويكتشف التكرارات والفجوات ويقترح تحسينات</p>
              </div>
              <ResultArea result={result} loading={loading} onCopy={handleCopy} copied={copied} />
            </TabsContent>

            {/* Suggest Accounts */}
            <TabsContent value="accounts" className="flex-1 flex flex-col m-0 p-4 gap-3 overflow-hidden">
              <div className="space-y-2">
                <Label className="text-sm font-medium">اسم التصنيف</Label>
                <div className="flex gap-2">
                  <Input
                    value={assetName}
                    onChange={e => setAssetName(e.target.value)}
                    placeholder="مثال: أجهزة حاسب آلي، مركبات، أثاث مكتبي..."
                    onKeyDown={e => e.key === "Enter" && handleSuggestAccounts()}
                  />
                  <Button onClick={handleSuggestAccounts} disabled={loading} size="sm" className="shrink-0">
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Landmark className="h-4 w-4" />}
                  </Button>
                </div>
                <p className="text-[11px] text-muted-foreground">يقترح حساب الأصل وحساب الإهلاك ومجمع الإهلاك المناسب</p>
              </div>
              <ResultArea result={result} loading={loading} onCopy={handleCopy} copied={copied} />
            </TabsContent>

            {/* Generate Tree */}
            <TabsContent value="generate" className="flex-1 flex flex-col m-0 p-4 gap-3 overflow-hidden">
              <div className="space-y-2">
                <Label className="text-sm font-medium">وصف طبيعة النشاط / القطاع</Label>
                <Textarea
                  value={sectorDesc}
                  onChange={e => setSectorDesc(e.target.value)}
                  placeholder="مثال: شركة تقنية معلومات تقدم خدمات استشارية ولديها 3 فروع..."
                  rows={3}
                />
                <Button onClick={handleGenerate} disabled={loading} className="w-full">
                  {loading ? <Loader2 className="h-4 w-4 ml-2 animate-spin" /> : <TreePine className="h-4 w-4 ml-2" />}
                  توليد شجرة تصنيفات كاملة
                </Button>
                <p className="text-[11px] text-muted-foreground">ينشئ شجرة تصنيفات كاملة مع سياسات الإهلاك والحسابات المالية</p>
              </div>
              <ResultArea result={result} loading={loading} onCopy={handleCopy} copied={copied} />
            </TabsContent>
          </div>
        </Tabs>
      </SheetContent>
    </Sheet>
  )
}

function ResultArea({ result, loading, onCopy, copied }: {
  result: string; loading: boolean; onCopy: () => void; copied: boolean
}) {
  if (!result && !loading) return null

  return (
    <div className="flex-1 flex flex-col min-h-0 border border-border/50 rounded-lg overflow-hidden bg-muted/20">
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-border/30 bg-muted/40">
        <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
          <Sparkles className="h-3 w-3 text-primary" />
          نتيجة التحليل
        </span>
        {result && (
          <Button variant="ghost" size="sm" className="h-6 px-2 text-[10px]" onClick={onCopy}>
            {copied ? <CheckCircle2 className="h-3 w-3 ml-1 text-success" /> : <Copy className="h-3 w-3 ml-1" />}
            {copied ? "تم النسخ" : "نسخ"}
          </Button>
        )}
      </div>
      <ScrollArea className="flex-1 p-3">
        <div className="text-sm whitespace-pre-wrap leading-relaxed" dir="auto">
          {result || (loading && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              جاري التحليل...
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  )
}
