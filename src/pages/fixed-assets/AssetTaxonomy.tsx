import { useState } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { FolderTree, Plus, ChevronDown, ChevronLeft, Search, Settings, DollarSign, Lightbulb, TrendingUp} from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { assetTaxonomy, type AssetCategory } from "@/utils/assetExtendedHelpers"
import { StatCard } from "@/components/StatCard"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

export default function AssetTaxonomy() {
  const [search, setSearch] = useState("")
  const [expandedCategories, setExpandedCategories] = useState<string[]>(
    assetTaxonomy.filter(c => !c.parent).map(c => c.id)
  )

  const rootCategories = assetTaxonomy.filter(c => !c.parent)
  const getChildren = (parentId: string) => assetTaxonomy.filter(c => c.parent === parentId)

  const toggleExpand = (id: string) => {
    setExpandedCategories(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id])
  }

  const filteredRoot = search
    ? assetTaxonomy.filter(c => c.name.includes(search) || c.code.includes(search))
    : rootCategories

  const stats = {
    mainCategories: rootCategories.length,
    subCategories: assetTaxonomy.filter(c => c.parent).length,
    totalAssets: assetTaxonomy.filter(c => !c.parent).reduce((s, c) => s + c.count, 0),
  }

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل شامل", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً للأصول الثابتة مع مؤشرات الأداء" },
    { id: "valuation", label: "تقييم مالي", icon: DollarSign, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل القيم المالية والإهلاك وقدم توصيات" },
    { id: "optimization", label: "توصيات تحسين", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات لتحسين إدارة الأصول" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات تصنيف الأصول`



  return (
    <Layout title="شجرة تصنيف الأصول" subtitle="فئة رئيسية → فرعية → نوع مع سياسات الإهلاك">
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard title="فئات رئيسية" value={stats.mainCategories} icon={FolderTree} variant="blue" />
          <StatCard title="فئات فرعية" value={stats.subCategories} icon={FolderTree} variant="green" />
          <StatCard title="إجمالي الأصول" value={stats.totalAssets} icon={FolderTree} variant="yellow" />
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="بحث بالاسم أو الكود..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
          </div>
          <Button className="btn-primary" onClick={() => toast.info("إضافة تصنيف قيد التطوير")}>
            <Plus className="h-4 w-4 ml-1" /> إضافة تصنيف
          </Button>
        </div>

        <Card className="shadow-elegant">
          <CardHeader><CardTitle className="text-base">هيكل التصنيف</CardTitle></CardHeader>
          <CardContent>
            {search ? (
              <Table>
                <TableHeader><TableRow>
                  <TableHead className="text-right">الكود</TableHead>
                  <TableHead className="text-right">الاسم</TableHead>
                  <TableHead className="text-right">الفئة الأب</TableHead>
                  <TableHead className="text-right">طريقة الإهلاك</TableHead>
                  <TableHead className="text-right">العمر الإنتاجي</TableHead>
                  <TableHead className="text-right">عدد الأصول</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {filteredRoot.map(c => (
                    <TableRow key={c.id}>
                      <TableCell className="font-mono text-primary">{c.code}</TableCell>
                      <TableCell className="font-medium">{c.name}</TableCell>
                      <TableCell>{c.parent ? assetTaxonomy.find(p => p.id === c.parent)?.name || "—" : "—"}</TableCell>
                      <TableCell><Badge variant="outline">{c.depreciationMethod}</Badge></TableCell>
                      <TableCell>{c.usefulLife > 0 ? `${c.usefulLife} سنة` : "—"}</TableCell>
                      <TableCell className="font-bold">{c.count}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="space-y-2">
                {rootCategories.map(cat => {
                  const children = getChildren(cat.id)
                  const isExpanded = expandedCategories.includes(cat.id)
                  return (
                    <div key={cat.id} className="border rounded-lg overflow-hidden">
                      <button
                        onClick={() => toggleExpand(cat.id)}
                        className="w-full flex items-center gap-3 p-4 hover:bg-muted/50 transition-colors"
                      >
                        {children.length > 0 ? (
                          isExpanded ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronLeft className="h-4 w-4 text-muted-foreground" />
                        ) : <div className="w-4" />}
                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                          <FolderTree className="h-5 w-5 text-primary" />
                        </div>
                        <div className="flex-1 text-right">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{cat.name}</span>
                            <code className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">{cat.code}</code>
                          </div>
                          <div className="flex gap-4 text-xs text-muted-foreground mt-1">
                            <span>الإهلاك: {cat.depreciationMethod}</span>
                            <span>العمر: {cat.usefulLife > 0 ? `${cat.usefulLife} سنة` : "—"}</span>
                          </div>
                        </div>
                        <Badge variant="outline" className="mr-2">{cat.count} أصل</Badge>
                        <Button variant="ghost" size="sm" onClick={e => { e.stopPropagation(); toast.info("إعدادات التصنيف") }}>
                          <Settings className="h-4 w-4" />
                        </Button>
                      </button>
                      {isExpanded && children.length > 0 && (
                        <div className="border-t bg-muted/20">
                          {children.map(child => (
                            <div key={child.id} className="flex items-center gap-3 px-4 py-3 pr-16 border-b last:border-b-0 hover:bg-muted/30 transition-colors">
                              <div className="w-8 h-8 rounded bg-secondary/10 flex items-center justify-center">
                                <FolderTree className="h-4 w-4 text-secondary" />
                              </div>
                              <div className="flex-1 text-right">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-medium">{child.name}</span>
                                  <code className="text-[10px] text-muted-foreground bg-muted px-1 py-0.5 rounded">{child.code}</code>
                                </div>
                              </div>
                              <span className="text-xs text-muted-foreground">{child.usefulLife > 0 ? `${child.usefulLife} سنة` : ""}</span>
                              <Badge variant="outline" className="text-xs">{child.count}</Badge>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <PageAIAnalysisPanel title="تحليلات تصنيف الأصول" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  )
}
