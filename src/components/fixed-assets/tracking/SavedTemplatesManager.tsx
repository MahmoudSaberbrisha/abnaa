import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Save, Trash2, FolderOpen } from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import {
  type LabelDesignOptions,
  type SavedLabelTemplate,
  getSavedTemplates,
  saveTemplate,
  deleteTemplate,
} from "./labelDesignTypes"
import { type LabelSize, getLabelTemplate } from "./labelTemplates"

interface SavedTemplatesManagerProps {
  currentDesign: LabelDesignOptions
  currentSize: LabelSize
  onLoad: (design: LabelDesignOptions, size: LabelSize) => void
}

export function SavedTemplatesManager({ currentDesign, currentSize, onLoad }: SavedTemplatesManagerProps) {
  const [templates, setTemplates] = useState<SavedLabelTemplate[]>(getSavedTemplates)
  const [newName, setNewName] = useState("")
  const [showSaveInput, setShowSaveInput] = useState(false)

  const handleSave = () => {
    const name = newName.trim()
    if (!name) {
      toast.warning("يرجى إدخال اسم للقالب")
      return
    }
    saveTemplate(name, currentDesign, currentSize)
    setTemplates(getSavedTemplates())
    setNewName("")
    setShowSaveInput(false)
    toast.success(`تم حفظ القالب "${name}"`)
  }

  const handleDelete = (id: string, name: string) => {
    deleteTemplate(id)
    setTemplates(getSavedTemplates())
    toast.success(`تم حذف القالب "${name}"`)
  }

  const handleLoad = (tpl: SavedLabelTemplate) => {
    onLoad(tpl.design, tpl.labelSize)
    toast.success(`تم تحميل القالب "${tpl.name}"`)
  }

  const enabledCount = (d: LabelDesignOptions) =>
    Object.values(d).filter(Boolean).length

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
          <FolderOpen className="h-3.5 w-3.5" /> القوالب المحفوظة
        </p>
        {!showSaveInput && (
          <Button variant="outline" size="sm" className="h-7 text-[11px] gap-1" onClick={() => setShowSaveInput(true)}>
            <Save className="h-3 w-3" /> حفظ كقالب
          </Button>
        )}
      </div>

      {showSaveInput && (
        <div className="flex gap-2 animate-in fade-in slide-in-from-top-1">
          <Input
            placeholder="اسم القالب..."
            value={newName}
            onChange={e => setNewName(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleSave()}
            className="h-8 text-xs flex-1"
            autoFocus
          />
          <Button size="sm" className="h-8 text-xs" onClick={handleSave}>حفظ</Button>
          <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => { setShowSaveInput(false); setNewName("") }}>إلغاء</Button>
        </div>
      )}

      {templates.length === 0 ? (
        <p className="text-[11px] text-muted-foreground text-center py-2">لا توجد قوالب محفوظة بعد</p>
      ) : (
        <div className="grid gap-1.5 max-h-[140px] overflow-y-auto">
          {templates.map(tpl => {
            const sizeTpl = getLabelTemplate(tpl.labelSize)
            return (
              <div
                key={tpl.id}
                className={cn(
                  "flex items-center justify-between gap-2 p-2 rounded-lg border cursor-pointer transition-colors",
                  "hover:bg-primary/5 hover:border-primary/30"
                )}
                onClick={() => handleLoad(tpl)}
              >
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate">{tpl.name}</p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <Badge variant="secondary" className="text-[9px] h-4">{sizeTpl.nameAr}</Badge>
                    <span className="text-[9px] text-muted-foreground">{enabledCount(tpl.design)}/8 عنصر</span>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 text-destructive hover:text-destructive shrink-0"
                  onClick={e => { e.stopPropagation(); handleDelete(tpl.id, tpl.name) }}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
