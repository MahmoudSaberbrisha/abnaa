import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  FolderTree, Pencil, Trash2, ChevronLeft, ChevronDown,
  Package, Clock, Percent, Eye, CopyPlus, GripVertical
} from "lucide-react"
import { type AssetClassification, depMethodLabels } from "./classificationData"

interface TreeNodeProps {
  item: AssetClassification
  level?: number
  onEdit: (item: AssetClassification) => void
  onView: (item: AssetClassification) => void
  onDelete: (item: AssetClassification) => void
  onAddChild: (parentId: string) => void
  onDragStart: (item: AssetClassification, level: number) => void
  onDragOver: (e: React.DragEvent, targetItem: AssetClassification, position: "before" | "after" | "inside") => void
  onDrop: (e: React.DragEvent, targetItem: AssetClassification, position: "before" | "after" | "inside") => void
  onDragEnd: () => void
  isDragging: boolean
  dragOverId: string | null
  dragPosition: "before" | "after" | "inside" | null
}

export function ClassificationTreeNode({
  item, level = 0, onEdit, onView, onDelete, onAddChild,
  onDragStart, onDragOver, onDrop, onDragEnd, isDragging, dragOverId, dragPosition
}: TreeNodeProps) {
  const [expanded, setExpanded] = useState(level < 1)
  const hasChildren = item.children && item.children.length > 0
  const nodeRef = useRef<HTMLDivElement>(null)

  const levelColors = [
    "bg-primary/5 border border-primary/15 shadow-sm",
    "bg-secondary/5 border border-secondary/10",
    "bg-muted/40 border border-border/50",
  ]

  const handleDragStart = (e: React.DragEvent) => {
    e.stopPropagation()
    e.dataTransfer.effectAllowed = "move"
    e.dataTransfer.setData("text/plain", item.id)
    onDragStart(item, level)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!nodeRef.current) return

    const rect = nodeRef.current.getBoundingClientRect()
    const y = e.clientY - rect.top
    const height = rect.height

    let position: "before" | "after" | "inside"
    if (y < height * 0.25) {
      position = "before"
    } else if (y > height * 0.75) {
      position = "after"
    } else {
      position = level < 2 ? "inside" : "after"
    }

    onDragOver(e, item, position)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!nodeRef.current) return

    const rect = nodeRef.current.getBoundingClientRect()
    const y = e.clientY - rect.top
    const height = rect.height

    let position: "before" | "after" | "inside"
    if (y < height * 0.25) {
      position = "before"
    } else if (y > height * 0.75) {
      position = "after"
    } else {
      position = level < 2 ? "inside" : "after"
    }

    onDrop(e, item, position)
  }

  const isDropTarget = dragOverId === item.id
  const dropIndicatorClass = isDropTarget
    ? dragPosition === "before"
      ? "ring-2 ring-primary/50 ring-offset-1 border-t-2 border-t-primary"
      : dragPosition === "after"
        ? "ring-2 ring-primary/50 ring-offset-1 border-b-2 border-b-primary"
        : "ring-2 ring-primary/60 ring-offset-2 bg-primary/10"
    : ""

  return (
    <div className={level > 0 ? "pr-5 border-r-2 border-primary/10 mr-2 mt-1" : "mb-2"}>
      <div
        ref={nodeRef}
        draggable
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onDragEnd={onDragEnd}
        className={`flex items-center gap-2 p-2.5 rounded-lg cursor-pointer transition-all hover:bg-muted/60 group ${levelColors[Math.min(level, 2)]} ${isDragging ? "opacity-40" : ""} ${dropIndicatorClass}`}
        onClick={() => setExpanded(p => !p)}
      >
        {/* Drag Handle */}
        <div
          className="cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-60 hover:!opacity-100 transition-opacity flex-shrink-0"
          onMouseDown={e => e.stopPropagation()}
        >
          <GripVertical className="h-4 w-4 text-muted-foreground" />
        </div>

        {/* Expand/Collapse */}
        {hasChildren ? (
          expanded ?
            <ChevronDown className="h-4 w-4 text-primary flex-shrink-0 transition-transform" /> :
            <ChevronLeft className="h-4 w-4 text-muted-foreground flex-shrink-0 transition-transform" />
        ) : (
          <div className="w-4 h-4 flex items-center justify-center flex-shrink-0">
            <div className="w-1.5 h-1.5 rounded-full bg-primary/40" />
          </div>
        )}

        {/* Icon & Name */}
        <FolderTree className={`h-4 w-4 flex-shrink-0 ${level === 0 ? "text-primary" : level === 1 ? "text-secondary" : "text-muted-foreground"}`} />
        <span className={`text-sm flex-1 ${level === 0 ? "font-bold" : level === 1 ? "font-medium" : ""}`}>
          {item.name}
        </span>

        {/* Badges */}
        <Badge variant="outline" className="text-[10px] font-mono px-1.5">{item.code}</Badge>
        {item.assetCount > 0 && (
          <Badge variant="secondary" className="text-[10px] gap-0.5">
            <Package className="h-2.5 w-2.5" />
            {item.assetCount}
          </Badge>
        )}

        {/* Depreciation Info */}
        <div className="hidden sm:flex items-center gap-2 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-0.5">
            <Clock className="h-3 w-3" />
            {item.usefulLife} سنة
          </span>
          <span className="flex items-center gap-0.5">
            <Percent className="h-3 w-3" />
            {item.residualValue}%
          </span>
          <Badge variant="outline" className="text-[9px] px-1">
            {depMethodLabels[item.depMethod]}
          </Badge>
        </div>

        {/* Status */}
        {!item.isActive && (
          <Badge variant="outline" className="text-[9px] bg-muted text-muted-foreground">معطّل</Badge>
        )}

        {/* Actions */}
        <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onView(item)} title="عرض التفاصيل">
            <Eye className="h-3 w-3" />
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onEdit(item)} title="تعديل">
            <Pencil className="h-3 w-3" />
          </Button>
          {level < 2 && (
            <Button variant="ghost" size="icon" className="h-7 w-7 text-primary" onClick={() => onAddChild(item.id)} title="إضافة فرعي">
              <CopyPlus className="h-3 w-3" />
            </Button>
          )}
          {item.assetCount === 0 && (
            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => onDelete(item)} title="حذف">
              <Trash2 className="h-3 w-3" />
            </Button>
          )}
        </div>
      </div>

      {hasChildren && expanded && (
        <div className="mt-1">
          {item.children!.map(child => (
            <ClassificationTreeNode
              key={child.id}
              item={child}
              level={level + 1}
              onEdit={onEdit}
              onView={onView}
              onDelete={onDelete}
              onAddChild={onAddChild}
              onDragStart={onDragStart}
              onDragOver={onDragOver}
              onDrop={onDrop}
              onDragEnd={onDragEnd}
              isDragging={isDragging}
              dragOverId={dragOverId}
              dragPosition={dragPosition}
            />
          ))}
        </div>
      )}
    </div>
  )
}
