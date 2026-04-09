import { useState, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { toast } from "@/components/ui/sonner"
import {
  FolderTree, Plus, Search,
  Package, BarChart3, Clock, Percent, Eye, CopyPlus, ToggleLeft, Info, GripVertical, Sparkles, DollarSign, Lightbulb, TrendingUp} from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { ClassificationFormDialog } from "@/components/classification-settings/ClassificationFormDialog"
import { ClassificationDetailsDialog } from "@/components/classification-settings/ClassificationDetailsDialog"
import { ClassificationTreeNode } from "@/components/classification-settings/ClassificationTreeNode"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { ClassificationAIPanel } from "@/components/classification-settings/ClassificationAIPanel"
import { type AssetClassification, mockClassifications } from "@/components/classification-settings/classificationData"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

export default function ClassificationSettings() {
  const [search, setSearch] = useState("")
  const [classifications, setClassifications] = useState<AssetClassification[]>(mockClassifications)
  const [formOpen, setFormOpen] = useState(false)
  const [editItem, setEditItem] = useState<AssetClassification | null>(null)
  const [parentIdForNew, setParentIdForNew] = useState<string | null>(null)
  const [viewItem, setViewItem] = useState<AssetClassification | null>(null)
  const [deleteItem, setDeleteItem] = useState<AssetClassification | null>(null)
  const [expandAll, setExpandAll] = useState(false)
  const [aiPanelOpen, setAiPanelOpen] = useState(false)

  // Drag state
  const [draggedItem, setDraggedItem] = useState<AssetClassification | null>(null)
  const [draggedLevel, setDraggedLevel] = useState<number>(0)
  const [dragOverId, setDragOverId] = useState<string | null>(null)
  const [dragPosition, setDragPosition] = useState<"before" | "after" | "inside" | null>(null)

  // Stats
  const countAll = (items: AssetClassification[]): { main: number; sub: number; types: number; assets: number } => {
    let main = 0, sub = 0, types = 0, assets = 0
    items.forEach(i => {
      main++
      assets += i.assetCount
      i.children?.forEach(c => {
        sub++
        assets += c.assetCount
        c.children?.forEach(t => {
          types++
          assets += t.assetCount
        })
      })
    })
    return { main, sub, types, assets }
  }
  const stats = countAll(classifications)

  // Search filter
  const filterTree = (items: AssetClassification[], q: string): AssetClassification[] => {
    if (!q) return items
    return items.reduce<AssetClassification[]>((acc, item) => {
      const childMatch = item.children ? filterTree(item.children, q) : []
      const selfMatch = item.name.includes(q) || item.code.toLowerCase().includes(q.toLowerCase())
      if (selfMatch || childMatch.length > 0) {
        acc.push({ ...item, children: selfMatch ? item.children : childMatch })
      }
      return acc
    }, [])
  }
  const filtered = filterTree(classifications, search)

  // ─── Drag & Drop Helpers ───
  const isDescendant = (parentItem: AssetClassification, childId: string): boolean => {
    if (parentItem.id === childId) return true
    return parentItem.children?.some(c => isDescendant(c, childId)) || false
  }

  const removeFromTree = (items: AssetClassification[], id: string): AssetClassification[] =>
    items.filter(i => i.id !== id).map(i => ({
      ...i,
      children: i.children ? removeFromTree(i.children, id) : undefined
    }))

  const insertIntoTree = (
    items: AssetClassification[],
    targetId: string,
    draggedItem: AssetClassification,
    position: "before" | "after" | "inside"
  ): AssetClassification[] => {
    if (position === "inside") {
      return items.map(i => {
        if (i.id === targetId) {
          return { ...i, children: [...(i.children || []), { ...draggedItem, parentId: i.id }] }
        }
        if (i.children) return { ...i, children: insertIntoTree(i.children, targetId, draggedItem, position) }
        return i
      })
    }

    // before/after
    const result: AssetClassification[] = []
    for (const i of items) {
      if (i.id === targetId && position === "before") {
        result.push({ ...draggedItem, parentId: i.parentId })
      }
      if (i.children) {
        result.push({ ...i, children: insertIntoTree(i.children, targetId, draggedItem, position) })
      } else {
        result.push(i)
      }
      if (i.id === targetId && position === "after") {
        result.push({ ...draggedItem, parentId: i.parentId })
      }
    }
    return result
  }

  const handleDragStart = useCallback((item: AssetClassification, level: number) => {
    setDraggedItem(item)
    setDraggedLevel(level)
  }, [])

  const handleDragOver = useCallback((e: React.DragEvent, targetItem: AssetClassification, position: "before" | "after" | "inside") => {
    e.preventDefault()
    if (!draggedItem || draggedItem.id === targetItem.id) return
    if (isDescendant(draggedItem, targetItem.id)) return
    setDragOverId(targetItem.id)
    setDragPosition(position)
  }, [draggedItem])

  const handleDrop = useCallback((e: React.DragEvent, targetItem: AssetClassification, position: "before" | "after" | "inside") => {
    e.preventDefault()
    if (!draggedItem || draggedItem.id === targetItem.id) return
    if (isDescendant(draggedItem, targetItem.id)) return

    setClassifications(prev => {
      const cleaned = removeFromTree(prev, draggedItem.id)
      const result = insertIntoTree(cleaned, targetItem.id, draggedItem, position)
      return result
    })

    const posLabel = position === "inside" ? "داخل" : position === "before" ? "قبل" : "بعد"
    toast.success(`تم نقل "${draggedItem.name}" ${posLabel} "${targetItem.name}"`)

    setDraggedItem(null)
    setDragOverId(null)
    setDragPosition(null)
  }, [draggedItem])

  const handleDragEnd = useCallback(() => {
    setDraggedItem(null)
    setDragOverId(null)
    setDragPosition(null)
  }, [])

  // CRUD helpers
  const handleSave = (data: AssetClassification) => {
    setClassifications(prev => {
      const updateTree = (items: AssetClassification[]): AssetClassification[] =>
        items.map(i => {
          if (i.id === data.id) return { ...data, children: i.children }
          if (i.children) return { ...i, children: updateTree(i.children) }
          return i
        })

      const exists = JSON.stringify(prev).includes(`"id":"${data.id}"`)
      if (exists) return updateTree(prev)

      if (data.parentId) {
        const addChild = (items: AssetClassification[]): AssetClassification[] =>
          items.map(i => {
            if (i.id === data.parentId) return { ...i, children: [...(i.children || []), data] }
            if (i.children) return { ...i, children: addChild(i.children) }
            return i
          })
        return addChild(prev)
      }
      return [...prev, data]
    })
    setFormOpen(false)
    setEditItem(null)
    setParentIdForNew(null)
  }

  const handleDelete = () => {
    if (!deleteItem) return
    setClassifications(prev => {
      const rm = (items: AssetClassification[]): AssetClassification[] =>
        items.filter(i => i.id !== deleteItem.id).map(i => ({
          ...i,
          children: i.children ? rm(i.children) : undefined
        }))
      return rm(prev)
    })
    toast.success(`تم حذف التصنيف "${deleteItem.name}" بنجاح`)
    setDeleteItem(null)
  }

  const handleAddChild = (parentId: string) => {
    setParentIdForNew(parentId)
    setEditItem(null)
    setFormOpen(true)
  }

  const handleAddNew = () => {
    setParentIdForNew(null)
    setEditItem(null)
    setFormOpen(true)
  }

  const handleEdit = (item: AssetClassification) => {
    setEditItem(item)
    setParentIdForNew(null)
    setFormOpen(true)
  }

  const findParentName = (parentId: string | null): string => {
    if (!parentId) return ""
    const s = (items: AssetClassification[]): string => {
      for (const i of items) {
        if (i.id === parentId) return i.name
        if (i.children) { const f = s(i.children); if (f) return f }
      }
      return ""
    }
    return s(classifications)
  }

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل شامل", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً للأصول الثابتة مع مؤشرات الأداء" },
    { id: "valuation", label: "تقييم مالي", icon: DollarSign, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل القيم المالية والإهلاك وقدم توصيات" },
    { id: "optimization", label: "توصيات تحسين", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات لتحسين إدارة الأصول" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات ClassificationSettings الذكية`



  return (
    <Layout title="تصنيفات الأصول" subtitle="شجرة تصنيف الأصول الثابتة (فئة رئيسية → فرعية → نوع) مع سياسات الإهلاك">
      <div className="space-y-6" dir="rtl">
        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <StatCard title="فئات رئيسية" value={stats.main} icon={FolderTree} variant="blue" />
          <StatCard title="فئات فرعية" value={stats.sub} icon={FolderTree} variant="green" />
          <StatCard title="أنواع الأصول" value={stats.types} icon={Package} variant="yellow" />
          <StatCard title="إجمالي الأصول المربوطة" value={stats.assets} icon={BarChart3} variant="info" />
        </div>

        {/* Legend */}
        <div className="grid grid-flow-col auto-cols-max items-center gap-4 text-xs text-muted-foreground bg-muted/30 rounded-lg p-3 border border-border/50">
          <div className="grid grid-flow-col auto-cols-max items-center gap-1.5">
            <Info className="h-3.5 w-3.5" />
            <span className="font-medium">دليل الرموز:</span>
          </div>
          <div className="grid grid-flow-col auto-cols-max items-center gap-1">
            <Clock className="h-3 w-3" /> العمر الافتراضي
          </div>
          <div className="grid grid-flow-col auto-cols-max items-center gap-1">
            <Percent className="h-3 w-3" /> القيمة المتبقية
          </div>
          <div className="grid grid-flow-col auto-cols-max items-center gap-1">
            <Package className="h-3 w-3" /> عدد الأصول
          </div>
          <div className="grid grid-flow-col auto-cols-max items-center gap-1">
            <GripVertical className="h-3 w-3" /> سحب وإفلات لإعادة الترتيب
          </div>
        </div>

        {/* Toolbar */}
        <div className="grid grid-cols-[1fr_auto] items-center gap-3">
          <div className="relative max-w-md">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="بحث بالاسم أو الكود..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pr-9"
            />
          </div>
          <div className="grid grid-flow-col auto-cols-max gap-2">
            <Button variant="outline" size="sm" onClick={() => setAiPanelOpen(true)} className="gap-1.5 border-primary/30 text-primary hover:bg-primary/5">
              <Sparkles className="h-4 w-4" />
              مساعد AI
            </Button>
            <Button variant="outline" size="sm" onClick={() => setExpandAll(p => !p)}>
              <ToggleLeft className="h-4 w-4 ml-1" />
              {expandAll ? "طي الكل" : "توسيع الكل"}
            </Button>
            <Button onClick={handleAddNew}>
              <Plus className="h-4 w-4 ml-1" /> إضافة فئة رئيسية
            </Button>
          </div>
        </div>

        {/* Tree */}
        <Card className="shadow-elegant">
          <CardHeader className="pb-3">
            <CardTitle className="text-base grid grid-flow-col auto-cols-max items-center gap-2">
              <FolderTree className="h-5 w-5 text-primary" />
              هيكل تصنيف الأصول
              <Badge variant="secondary" className="text-xs mr-2">
                {stats.main} فئة رئيسية · {stats.sub} فرعية · {stats.types} نوع
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {filtered.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground">
                <FolderTree className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p>لا توجد تصنيفات مطابقة للبحث</p>
              </div>
            ) : (
              filtered.map(item => (
                <ClassificationTreeNode
                  key={item.id}
                  item={item}
                  onEdit={handleEdit}
                  onView={setViewItem}
                  onDelete={setDeleteItem}
                  onAddChild={handleAddChild}
                  onDragStart={handleDragStart}
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                  onDragEnd={handleDragEnd}
                  isDragging={draggedItem?.id === item.id}
                  dragOverId={dragOverId}
                  dragPosition={dragPosition}
                />
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Dialogs */}
      <ClassificationFormDialog
        open={formOpen}
        onOpenChange={open => { setFormOpen(open); if (!open) { setEditItem(null); setParentIdForNew(null) } }}
        editItem={editItem}
        parentId={parentIdForNew}
        parentName={findParentName(parentIdForNew)}
        onSave={handleSave}
      />

      <ClassificationDetailsDialog
        open={!!viewItem}
        onOpenChange={open => { if (!open) setViewItem(null) }}
        item={viewItem}
      />

      <ConfirmDialog
        open={!!deleteItem}
        onOpenChange={open => { if (!open) setDeleteItem(null) }}
        title="حذف التصنيف"
        description={`هل أنت متأكد من حذف التصنيف "${deleteItem?.name}"؟ هذا الإجراء لا يمكن التراجع عنه.`}
        onConfirm={handleDelete}
      />

      <ClassificationAIPanel
        open={aiPanelOpen}
        onOpenChange={setAiPanelOpen}
        classifications={classifications}
      />
        <PageAIAnalysisPanel title="تحليلات ClassificationSettings الذكية" actions={aiActions} buildContext={buildContext} />
      </Layout>
  )
}
