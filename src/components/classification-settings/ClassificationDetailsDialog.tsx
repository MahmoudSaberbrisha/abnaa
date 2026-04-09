import { useState, useEffect } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { ScrollArea } from "@/components/ui/scroll-area"
import { type AssetClassification, depMethodLabels, depMethodDescriptions, depTypeLabels } from "./classificationData"
import { FolderTree, Clock, Percent, Package, Hash, FileText, BookOpen, Landmark, Calculator, Info, Settings2, ChevronRight, ArrowRight } from "lucide-react"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: AssetClassification | null
}

function InfoRow({ icon: Icon, label, value }: { icon: any; label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[auto_130px_1fr] items-start gap-3 py-2.5 border-b border-border/15 last:border-0">
      <Icon className="h-4 w-4 text-primary/60 mt-0.5 flex-shrink-0" />
      <span className="text-sm font-medium text-muted-foreground">{label}</span>
      <span className="text-sm font-semibold text-foreground text-left" dir="ltr">{value}</span>
    </div>
  )
}

export function ClassificationDetailsDialog({ open, onOpenChange, item }: Props) {
  const [stack, setStack] = useState<AssetClassification[]>([])
  const current = stack.length > 0 ? stack[stack.length - 1] : item

  useEffect(() => {
    if (open) setStack([])
  }, [open, item])

  if (!current) return null

  const annualRate = current.usefulLife > 0 ? ((100 - current.residualValue) / current.usefulLife).toFixed(2) : "0"

  const navigateTo = (child: AssetClassification) => {
    setStack(prev => [...prev, child])
  }

  const goBack = () => {
    setStack(prev => prev.slice(0, -1))
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-[480px] sm:max-w-[520px] p-0 flex flex-col gap-0" dir="rtl">
        {/* Header */}
        <div className="bg-gradient-to-l from-primary/8 to-primary/3 px-5 pt-5 pb-4 border-b border-border/40">
          <SheetHeader className="space-y-1">
            <SheetTitle className="flex items-center gap-2.5 text-base text-primary">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <FolderTree className="h-4 w-4 text-primary" />
              </div>
              تفاصيل التصنيف
            </SheetTitle>
          </SheetHeader>

          {/* Breadcrumb */}
          {stack.length > 0 && (
            <Button variant="ghost" size="sm" onClick={goBack} className="mt-2 gap-1.5 text-xs text-muted-foreground hover:text-foreground h-7 px-2">
              <ArrowRight className="h-3.5 w-3.5" />
              رجوع إلى {stack.length === 1 ? item?.name : stack[stack.length - 2].name}
            </Button>
          )}

          <div className="text-center mt-2">
            <h3 className="text-xl font-bold text-foreground">{current.name}</h3>
            <Badge variant="outline" className="font-mono mt-2 text-xs px-3 py-0.5 bg-background/60 border-primary/20 text-primary">
              {current.code}
            </Badge>
          </div>
        </div>

        {/* Tabs */}
        <ScrollArea className="flex-1">
          <Tabs defaultValue="general" key={current.id} className="px-5 pb-5 pt-2" dir="rtl">
            <TabsList className="w-full grid grid-cols-4 mb-3">
              <TabsTrigger value="general" className="gap-1.5 text-xs">
                <Info className="h-3.5 w-3.5" />
                عام
              </TabsTrigger>
              <TabsTrigger value="depreciation" className="gap-1.5 text-xs">
                <Calculator className="h-3.5 w-3.5" />
                الإهلاك
              </TabsTrigger>
              <TabsTrigger value="accounts" className="gap-1.5 text-xs">
                <Landmark className="h-3.5 w-3.5" />
                الحسابات
              </TabsTrigger>
              <TabsTrigger value="children" className="gap-1.5 text-xs" disabled={!current.children?.length}>
                <FolderTree className="h-3.5 w-3.5" />
                الفرعية
                {current.children?.length ? (
                  <Badge variant="secondary" className="h-4 min-w-4 px-1 text-[10px]">{current.children.length}</Badge>
                ) : null}
              </TabsTrigger>
            </TabsList>

            {/* Tab 1: General */}
            <TabsContent value="general" className="mt-0 space-y-0">
              <InfoRow icon={Hash} label="المعرّف" value={<span className="font-mono text-xs bg-muted/50 px-2 py-0.5 rounded">{current.id}</span>} />
              {current.description && <InfoRow icon={FileText} label="الوصف" value={<span className="text-right" dir="rtl">{current.description}</span>} />}
              <InfoRow icon={Package} label="عدد الأصول" value={current.assetCount} />
              <InfoRow icon={FolderTree} label="الحالة" value={
                <Badge variant="outline" className={
                  current.isActive
                    ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400"
                    : "bg-muted text-muted-foreground"
                }>
                  {current.isActive ? "نشط" : "معطّل"}
                </Badge>
              } />
              {current.children && current.children.length > 0 && (
                <InfoRow icon={FolderTree} label="التصنيفات الفرعية" value={`${current.children.length} تصنيف`} />
              )}
            </TabsContent>

            {/* Tab 2: Depreciation */}
            <TabsContent value="depreciation" className="mt-0 space-y-0">
              <InfoRow icon={BookOpen} label="طريقة الإهلاك" value={
                <div className="text-right" dir="rtl">
                  <span className="font-semibold">{depMethodLabels[current.depMethod]}</span>
                  <p className="text-[11px] text-muted-foreground mt-0.5 font-normal">{depMethodDescriptions[current.depMethod]}</p>
                </div>
              } />
              <InfoRow icon={Settings2} label="نوع الإهلاك" value={depTypeLabels[current.depType] || "عدد سنوات"} />
              <InfoRow icon={Clock} label="العمر الافتراضي" value={current.usefulLife === 0 ? "لا يُهلك" : `${current.usefulLife} سنة`} />
              <InfoRow icon={Percent} label="القيمة المتبقية" value={`${current.residualValue}%`} />
              {current.usefulLife > 0 && (
                <InfoRow icon={Percent} label="معدل الإهلاك السنوي" value={<span className="font-mono">{annualRate}%</span>} />
              )}
            </TabsContent>

            {/* Tab 3: GL Accounts */}
            <TabsContent value="accounts" className="mt-0 space-y-0">
              <InfoRow icon={Landmark} label="حساب الأصل" value={
                current.glAccountCode
                  ? <span className="font-mono bg-muted/50 px-2 py-0.5 rounded">{current.glAccountCode}</span>
                  : <span className="text-muted-foreground text-xs">غير محدد</span>
              } />
              <InfoRow icon={Landmark} label="حساب الإهلاك" value={
                current.depAccountCode
                  ? <span className="font-mono bg-muted/50 px-2 py-0.5 rounded">{current.depAccountCode}</span>
                  : <span className="text-muted-foreground text-xs">غير محدد</span>
              } />
              <InfoRow icon={Landmark} label="مجمع حساب الإهلاك" value={
                current.accumDepAccountCode
                  ? <span className="font-mono bg-muted/50 px-2 py-0.5 rounded">{current.accumDepAccountCode}</span>
                  : <span className="text-muted-foreground text-xs">غير محدد</span>
              } />
            </TabsContent>

            {/* Tab 4: Children */}
            <TabsContent value="children" className="mt-0">
              {current.children && current.children.length > 0 ? (
                <div className="divide-y divide-border/15">
                  {current.children.map((child) => (
                    <button
                      key={child.id}
                      onClick={() => navigateTo(child)}
                      className="flex items-center justify-between w-full py-2.5 gap-3 rounded-md px-2 -mx-2 hover:bg-muted/50 transition-colors group text-right"
                    >
                      <div className="flex items-center gap-2.5">
                        <FolderTree className="h-3.5 w-3.5 text-primary/50" />
                        <span className="text-sm font-medium group-hover:text-primary transition-colors">{child.name}</span>
                        {child.children?.length ? (
                          <Badge variant="secondary" className="text-[10px] h-4 px-1">{child.children.length}</Badge>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="font-mono text-[11px] px-2 bg-muted/40">{child.code}</Badge>
                        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors rtl:rotate-180" />
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-6">لا توجد تصنيفات فرعية</p>
              )}
            </TabsContent>
          </Tabs>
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
