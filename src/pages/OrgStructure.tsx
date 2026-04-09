import { useState, useMemo, useCallback, useRef } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { StatCard } from "@/components/StatCard"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import { OrgStructureAIPanel } from "@/components/org-structure/OrgStructureAIPanel"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import { motion, AnimatePresence } from "framer-motion"
import { supabase } from "@/integrations/supabase/client"
import {
  Network, Plus, Edit2, Trash2, ChevronDown,
  Phone, Mail, Users, Search, Download, UserPlus,
  Eye, Camera, X, User, ZoomIn, ZoomOut, Maximize, GripVertical,
  Sparkles, Filter, Building2, Briefcase, SlidersHorizontal,
  Loader2, RotateCcw, Crown, Shield, Wrench
} from "lucide-react"

// ============ Types ============
interface OrgNode {
  id: string
  title: string
  name: string
  department: string
  phone: string
  email: string
  level: "leadership" | "management" | "supervision" | "execution"
  parentId: string | null
  color: string
  avatar?: string
  jobDescription?: string
  employeeId?: string
  joinDate?: string
}

// ============ Enhanced Mock Data ============
const initialNodes: OrgNode[] = [
  {
    id: "1",
    title: "مشرف وحدة كفاءة الإنفاق وترشيد الاستهلاك وإدارة المبنى",
    name: "م. خالد العتيبي",
    department: "الإدارة العليا",
    phone: "0501234567",
    email: "k.otaibi@abnaa.org",
    level: "leadership",
    parentId: null,
    color: "hsl(142, 44%, 28%)",
    employeeId: "EMP-001",
    joinDate: "2020-01-15",
    jobDescription: "الإشراف العام على وحدة كفاءة الإنفاق وترشيد الاستهلاك وإدارة المباني والمرافق"
  },
  {
    id: "2",
    title: "مسؤول تشغيل المرافق والخدمات التشغيلية",
    name: "م. فهد السبيعي",
    department: "تشغيل المرافق",
    phone: "0509876543",
    email: "f.subaie@abnaa.org",
    level: "management",
    parentId: "1",
    color: "hsl(199, 50%, 40%)",
    employeeId: "EMP-002",
    joinDate: "2020-03-01",
    jobDescription: "إدارة عمليات تشغيل المرافق والصيانة والخدمات التشغيلية"
  },
  {
    id: "3",
    title: "مسؤول الأصول وسلسلة الإمداد",
    name: "أ. عبدالله القحطاني",
    department: "الأصول والإمداد",
    phone: "0507654321",
    email: "a.qahtani@abnaa.org",
    level: "management",
    parentId: "1",
    color: "hsl(260, 40%, 45%)",
    employeeId: "EMP-003",
    joinDate: "2020-06-15",
    jobDescription: "إدارة الأصول الثابتة والمخزون وسلسلة الإمداد والمشتريات"
  },
  {
    id: "4",
    title: "مسؤول الخدمات اللوجستية والخدمات الميدانية",
    name: "أ. سعد الحربي",
    department: "الخدمات اللوجستية",
    phone: "0503456789",
    email: "s.harbi@abnaa.org",
    level: "management",
    parentId: "1",
    color: "hsl(199, 50%, 40%)",
    employeeId: "EMP-004",
    joinDate: "2021-01-10",
    jobDescription: "إدارة الخدمات اللوجستية والميدانية والنظافة والتوزيع"
  },
  {
    id: "5",
    title: "مشرف الصيانة الوقائية",
    name: "م. عبدالرحمن الزهراني",
    department: "تشغيل المرافق",
    phone: "0505551234",
    email: "a.zahrani@abnaa.org",
    level: "supervision",
    parentId: "2",
    color: "hsl(260, 40%, 45%)",
    employeeId: "EMP-005",
    joinDate: "2021-04-01",
    jobDescription: "الإشراف على خطط الصيانة الوقائية وجداول الفحص الدوري"
  },
  {
    id: "6",
    title: "مشرف النظافة والضيافة",
    name: "أ. ناصر الشمري",
    department: "الخدمات اللوجستية",
    phone: "0506667788",
    email: "n.shamri@abnaa.org",
    level: "supervision",
    parentId: "4",
    color: "hsl(260, 40%, 45%)",
    employeeId: "EMP-006",
    joinDate: "2021-06-15",
    jobDescription: "الإشراف على فرق النظافة والضيافة وتوزيع الوجبات"
  },
  {
    id: "7",
    title: "فني السلامة وأعمال الصيانة الحقيقية",
    name: "أحمد الدوسري",
    department: "تشغيل المرافق",
    phone: "0508765432",
    email: "a.dosari@abnaa.org",
    level: "execution",
    parentId: "5",
    color: "hsl(33, 80%, 50%)",
    employeeId: "EMP-007",
    joinDate: "2021-09-01",
  },
  {
    id: "8",
    title: "فني كهرباء وصيانة عامة",
    name: "سالم العنزي",
    department: "تشغيل المرافق",
    phone: "0502345678",
    email: "s.anazi@abnaa.org",
    level: "execution",
    parentId: "5",
    color: "hsl(33, 80%, 50%)",
    employeeId: "EMP-008",
    joinDate: "2022-01-15",
  },
  {
    id: "9",
    title: "فني تكييف وتبريد",
    name: "ماجد العمري",
    department: "تشغيل المرافق",
    phone: "0501239876",
    email: "m.amri@abnaa.org",
    level: "execution",
    parentId: "5",
    color: "hsl(33, 80%, 50%)",
    employeeId: "EMP-009",
    joinDate: "2022-03-01",
  },
  {
    id: "10",
    title: "ضيافة/نظافة",
    name: "ياسر الغامدي",
    department: "الخدمات اللوجستية",
    phone: "0504567890",
    email: "y.ghamdi@abnaa.org",
    level: "execution",
    parentId: "6",
    color: "hsl(33, 80%, 50%)",
    employeeId: "EMP-010",
    joinDate: "2022-05-01",
  },
  {
    id: "11",
    title: "عامل نظافة",
    name: "محمود أحمد",
    department: "الخدمات اللوجستية",
    phone: "0501112233",
    email: "",
    level: "execution",
    parentId: "6",
    color: "hsl(33, 80%, 50%)",
    employeeId: "EMP-011",
    joinDate: "2022-07-01",
  },
  {
    id: "12",
    title: "نظافة/توزيع وجبات",
    name: "عمر حسن",
    department: "الخدمات اللوجستية",
    phone: "0504445566",
    email: "",
    level: "execution",
    parentId: "6",
    color: "hsl(33, 80%, 50%)",
    employeeId: "EMP-012",
    joinDate: "2022-08-15",
  },
  {
    id: "13",
    title: "أمين مستودع",
    name: "فيصل المالكي",
    department: "الأصول والإمداد",
    phone: "0509998877",
    email: "f.malki@abnaa.org",
    level: "execution",
    parentId: "3",
    color: "hsl(33, 80%, 50%)",
    employeeId: "EMP-013",
    joinDate: "2022-10-01",
  },
  {
    id: "14",
    title: "مسجل أصول",
    name: "تركي الحارثي",
    department: "الأصول والإمداد",
    phone: "0503334455",
    email: "t.harthi@abnaa.org",
    level: "execution",
    parentId: "3",
    color: "hsl(33, 80%, 50%)",
    employeeId: "EMP-014",
    joinDate: "2023-01-15",
  },
  {
    id: "15",
    title: "سائق ومراسل",
    name: "خالد محمد",
    department: "الخدمات اللوجستية",
    phone: "0507778899",
    email: "",
    level: "execution",
    parentId: "4",
    color: "hsl(33, 80%, 50%)",
    employeeId: "EMP-015",
    joinDate: "2023-03-01",
  },
]

const LEVEL_LABELS: Record<OrgNode["level"], string> = {
  leadership: "قيادة",
  management: "إدارة",
  supervision: "إشراف",
  execution: "تنفيذ",
}

const LEVEL_COLORS: Record<OrgNode["level"], string> = {
  leadership: "hsl(142, 44%, 28%)",
  management: "hsl(199, 50%, 40%)",
  supervision: "hsl(260, 40%, 45%)",
  execution: "hsl(33, 80%, 50%)",
}

const emptyNode: Omit<OrgNode, "id"> = {
  title: "", name: "", department: "", phone: "", email: "",
  level: "execution", parentId: null, color: LEVEL_COLORS.execution,
  avatar: "", jobDescription: "", employeeId: "", joinDate: "",
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) return parts[0][0] + parts[parts.length - 1][0]
  return name.slice(0, 2)
}

// ============ Employee Avatar Component ============
function EmployeeAvatar({ node, size = "md" }: { node: OrgNode; size?: "sm" | "md" | "lg" }) {
  const sizeClasses = { sm: "h-8 w-8 text-[10px]", md: "h-11 w-11 text-xs", lg: "h-16 w-16 text-base" }
  const levelColor = LEVEL_COLORS[node.level]
  return (
    <Avatar className={cn(sizeClasses[size], "ring-2 ring-offset-1 ring-offset-background")} style={{ ["--tw-ring-color" as any]: levelColor }}>
      {node.avatar ? <AvatarImage src={node.avatar} alt={node.name} className="object-cover" /> : null}
      <AvatarFallback className="font-bold text-white" style={{ backgroundColor: levelColor }}>
        {getInitials(node.name)}
      </AvatarFallback>
    </Avatar>
  )
}

// ============ Photo Upload Component ============
function PhotoUploader({ value, onChange }: { value?: string; onChange: (v: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) { toast.error("حجم الصورة يجب ألا يتجاوز 2 ميجابايت"); return }
    const reader = new FileReader()
    reader.onload = () => onChange(reader.result as string)
    reader.readAsDataURL(file)
    e.target.value = ""
  }
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative group">
        <Avatar className="h-20 w-20 ring-2 ring-primary/30 ring-offset-2 ring-offset-background">
          {value ? <AvatarImage src={value} alt="صورة الموظف" className="object-cover" /> : null}
          <AvatarFallback className="bg-muted text-muted-foreground"><User className="h-8 w-8" /></AvatarFallback>
        </Avatar>
        <button type="button" onClick={() => inputRef.current?.click()} className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <Camera className="h-5 w-5 text-white" />
        </button>
        {value && (
          <button type="button" onClick={() => onChange("")} className="absolute -top-1 -left-1 h-5 w-5 rounded-full bg-destructive text-white flex items-center justify-center shadow-sm opacity-0 group-hover:opacity-100 transition-opacity">
            <X className="h-3 w-3" />
          </button>
        )}
      </div>
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
      <button type="button" onClick={() => inputRef.current?.click()} className="text-[11px] text-primary hover:underline">
        {value ? "تغيير الصورة" : "إضافة صورة"}
      </button>
    </div>
  )
}

// ============ Org Tree Node Component ============
function OrgTreeNode({
  node, children: childNodes, allNodes, onEdit, onDelete, onAddChild, onView,
  expandedIds, toggleExpand, draggedId, dropTargetId,
  onDragStart, onDragOver, onDrop, onDragEnd,
}: {
  node: OrgNode; children: OrgNode[]; allNodes: OrgNode[]
  onEdit: (node: OrgNode) => void; onDelete: (id: string) => void
  onAddChild: (parentId: string) => void; onView: (node: OrgNode) => void
  expandedIds: Set<string>; toggleExpand: (id: string) => void
  draggedId: string | null; dropTargetId: string | null
  onDragStart: (id: string) => void; onDragOver: (id: string) => void
  onDrop: (targetId: string) => void; onDragEnd: () => void
}) {
  const hasChildren = childNodes.length > 0
  const isExpanded = expandedIds.has(node.id)
  const levelColor = LEVEL_COLORS[node.level]
  const isDragging = draggedId === node.id
  const isDropTarget = dropTargetId === node.id && draggedId !== node.id

  return (
    <div className="grid justify-items-center">
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="relative group">
        <div
          draggable
          onDragStart={(e) => { e.stopPropagation(); e.dataTransfer.effectAllowed = "move"; onDragStart(node.id) }}
          onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); if (draggedId && draggedId !== node.id) onDragOver(node.id) }}
          onDrop={(e) => { e.preventDefault(); e.stopPropagation(); onDrop(node.id) }}
          onDragEnd={onDragEnd}
          onClick={() => onView(node)}
          className={cn(
            "relative rounded-xl border-2 shadow-md px-5 py-4 min-w-[220px] max-w-[280px] text-center transition-all duration-200 cursor-grab active:cursor-grabbing",
            "hover:shadow-lg hover:-translate-y-0.5", "bg-card",
            isDragging && "opacity-40 scale-95",
            isDropTarget && "ring-2 ring-primary ring-offset-2 scale-105 shadow-xl"
          )}
          style={{ borderColor: isDropTarget ? "hsl(var(--primary))" : levelColor }}
        >
          <div className="absolute top-1.5 left-1.5 opacity-0 group-hover:opacity-50 transition-opacity">
            <GripVertical className="h-3.5 w-3.5 text-muted-foreground" />
          </div>
          <div className="absolute -top-2.5 left-1/2 -translate-x-1/2">
            <Badge className="text-[10px] px-2 py-0 text-white border-0" style={{ backgroundColor: levelColor }}>
              {LEVEL_LABELS[node.level]}
            </Badge>
          </div>
          <div className="grid justify-items-center mt-1 mb-2">
            <EmployeeAvatar node={node} size="md" />
          </div>
          <p className="font-bold text-sm leading-tight" style={{ color: levelColor }}>{node.title}</p>
          <p className="text-xs text-muted-foreground mt-1">{node.name}</p>
          <p className="text-[10px] text-muted-foreground/70 mt-0.5">{node.department}</p>
          {node.phone && (
            <div className="grid grid-flow-col auto-cols-max items-center justify-center gap-1 mt-2 text-[10px] text-muted-foreground">
              <Phone className="h-3 w-3" /><span dir="ltr">{node.phone}</span>
            </div>
          )}
          <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 grid grid-flow-col auto-cols-max gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button size="sm" variant="outline" className="h-6 w-6 p-0 rounded-full bg-card shadow-sm border" onClick={(e) => { e.stopPropagation(); onView(node) }} title="عرض">
              <Eye className="h-3 w-3" />
            </Button>
            <Button size="sm" variant="outline" className="h-6 w-6 p-0 rounded-full bg-card shadow-sm border" onClick={(e) => { e.stopPropagation(); onEdit(node) }} title="تعديل">
              <Edit2 className="h-3 w-3" />
            </Button>
            <Button size="sm" variant="outline" className="h-6 w-6 p-0 rounded-full bg-card shadow-sm border" onClick={(e) => { e.stopPropagation(); onAddChild(node.id) }} title="إضافة تابع">
              <Plus className="h-3 w-3" />
            </Button>
            {node.parentId !== null && (
              <Button size="sm" variant="outline" className="h-6 w-6 p-0 rounded-full bg-card shadow-sm border text-destructive hover:text-destructive" onClick={(e) => { e.stopPropagation(); onDelete(node.id) }} title="حذف">
                <Trash2 className="h-3 w-3" />
              </Button>
            )}
          </div>
          {hasChildren && (
            <button
              onClick={(e) => { e.stopPropagation(); toggleExpand(node.id) }}
              className="absolute -bottom-3 right-1/2 translate-x-1/2 mt-1 w-5 h-5 rounded-full border bg-card shadow-sm grid place-items-center z-10 translate-y-4"
              style={{ borderColor: levelColor }}
            >
              <ChevronDown className={cn("h-3 w-3 transition-transform", isExpanded ? "" : "-rotate-90")} style={{ color: levelColor }} />
            </button>
          )}
        </div>
      </motion.div>

      {hasChildren && isExpanded && <div className="w-px h-8 bg-border" />}
      <AnimatePresence>
        {hasChildren && isExpanded && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3 }} className="overflow-visible">
            {childNodes.length > 1 && (
              <div className="grid justify-items-center">
                <div className="h-px bg-border" style={{ width: `${Math.max((childNodes.length - 1) * 280, 100)}px` }} />
              </div>
            )}
            <div className="grid grid-flow-col gap-6 justify-center items-start pt-0">
              {childNodes.map((child) => {
                const grandchildren = allNodes.filter((n) => n.parentId === child.id)
                return (
                  <div key={child.id} className="grid justify-items-center">
                    <div className="w-px h-8 bg-border" />
                    <OrgTreeNode
                      node={child} children={grandchildren} allNodes={allNodes}
                      onEdit={onEdit} onDelete={onDelete} onAddChild={onAddChild} onView={onView}
                      expandedIds={expandedIds} toggleExpand={toggleExpand}
                      draggedId={draggedId} dropTargetId={dropTargetId}
                      onDragStart={onDragStart} onDragOver={onDragOver} onDrop={onDrop} onDragEnd={onDragEnd}
                    />
                  </div>
                )
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ============ Main Page ============
export default function OrgStructurePage() {
  const [nodes, setNodes] = useState<OrgNode[]>(initialNodes)
  const [showFormDialog, setShowFormDialog] = useState(false)
  const [editingNode, setEditingNode] = useState<OrgNode | null>(null)
  const [formData, setFormData] = useState<Omit<OrgNode, "id">>(emptyNode)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [viewMode, setViewMode] = useState<"tree" | "list">("tree")
  const [zoom, setZoom] = useState(0.75)
  const [draggedId, setDraggedId] = useState<string | null>(null)
  const [dropTargetId, setDropTargetId] = useState<string | null>(null)
  const [showAI, setShowAI] = useState(false)
  const [showDetail, setShowDetail] = useState<OrgNode | null>(null)
  const [showFilters, setShowFilters] = useState(false)
  const [filterLevel, setFilterLevel] = useState<string>("all")
  const [filterDepartment, setFilterDepartment] = useState<string>("all")
  const [isSmartFilling, setIsSmartFilling] = useState(false)

  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    new Set(initialNodes.map((n) => n.id))
  )

  const toggleExpand = useCallback((id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }, [])

  const departments = useMemo(() => [...new Set(nodes.map(n => n.department))], [nodes])

  const rootNodes = useMemo(() => nodes.filter((n) => n.parentId === null), [nodes])

  const stats = useMemo(() => ({
    total: nodes.length,
    leadership: nodes.filter((n) => n.level === "leadership").length,
    management: nodes.filter((n) => n.level === "management").length,
    supervision: nodes.filter((n) => n.level === "supervision").length,
    execution: nodes.filter((n) => n.level === "execution").length,
  }), [nodes])

  const filteredNodes = useMemo(() => {
    let result = nodes
    if (searchQuery) {
      const q = searchQuery.toLowerCase()
      result = result.filter(n => n.title.includes(q) || n.name.includes(q) || n.department.includes(q) || n.phone.includes(q) || (n.employeeId || "").includes(q))
    }
    if (filterLevel !== "all") result = result.filter(n => n.level === filterLevel)
    if (filterDepartment !== "all") result = result.filter(n => n.department === filterDepartment)
    return result
  }, [nodes, searchQuery, filterLevel, filterDepartment])

  const hasActiveFilters = filterLevel !== "all" || filterDepartment !== "all"

  // ---- Drag & Drop ----
  const handleDragDrop = useCallback((targetId: string) => {
    if (!draggedId || draggedId === targetId) { setDraggedId(null); setDropTargetId(null); return }
    const isDescendant = (parentId: string, childId: string): boolean => {
      const children = nodes.filter(n => n.parentId === parentId)
      return children.some(c => c.id === childId || isDescendant(c.id, childId))
    }
    if (isDescendant(draggedId, targetId)) {
      toast.error("لا يمكن نقل العنصر إلى أحد تابعيه")
      setDraggedId(null); setDropTargetId(null); return
    }
    setNodes(prev => prev.map(n => n.id === draggedId ? { ...n, parentId: targetId } : n))
    setExpandedIds(prev => new Set([...prev, targetId]))
    toast.success("تم نقل الموظف بنجاح")
    setDraggedId(null); setDropTargetId(null)
  }, [draggedId, nodes])

  // ---- CRUD ----
  const openAdd = (parentId: string | null = null) => {
    const level = parentId
      ? (() => {
          const parent = nodes.find((n) => n.id === parentId)
          if (!parent) return "execution" as const
          if (parent.level === "leadership") return "management" as const
          if (parent.level === "management") return "supervision" as const
          return "execution" as const
        })()
      : "leadership" as const
    setEditingNode(null)
    setFormData({ ...emptyNode, parentId, level, color: LEVEL_COLORS[level] })
    setShowFormDialog(true)
  }

  const openEdit = (node: OrgNode) => {
    setEditingNode(node)
    setFormData({ ...node })
    setShowFormDialog(true)
  }

  const handleSave = () => {
    if (!formData.title || !formData.name) {
      toast.error("يرجى تعبئة المسمى الوظيفي والاسم على الأقل"); return
    }
    if (editingNode) {
      setNodes((prev) => prev.map((n) => n.id === editingNode.id ? { ...n, ...formData, color: LEVEL_COLORS[formData.level] } : n))
      toast.success("تم تحديث البيانات بنجاح")
    } else {
      const newId = String(Date.now())
      setNodes((prev) => [...prev, { id: newId, ...formData, color: LEVEL_COLORS[formData.level] }])
      if (formData.parentId) setExpandedIds((prev) => new Set([...prev, formData.parentId!, newId]))
      toast.success("تمت إضافة الموظف بنجاح")
    }
    setShowFormDialog(false); setFormData(emptyNode); setEditingNode(null)
  }

  const handleDelete = () => {
    if (!deleteId) return
    const hasChildren = nodes.some((n) => n.parentId === deleteId)
    if (hasChildren) {
      const deletedNode = nodes.find((n) => n.id === deleteId)
      setNodes((prev) => prev.filter((n) => n.id !== deleteId).map((n) => n.parentId === deleteId ? { ...n, parentId: deletedNode?.parentId || null } : n))
      toast.success("تم حذف الموظف ونقل التابعين للمستوى الأعلى")
    } else {
      setNodes((prev) => prev.filter((n) => n.id !== deleteId))
      toast.success("تم حذف الموظف بنجاح")
    }
    setDeleteId(null)
  }

  const handleExport = () => {
    const data = nodes.map((n) => ({
      "رقم الموظف": n.employeeId || "-",
      المسمى: n.title,
      الاسم: n.name,
      القسم: n.department,
      المستوى: LEVEL_LABELS[n.level],
      الهاتف: n.phone,
      البريد: n.email,
      "تاريخ الالتحاق": n.joinDate || "-",
      المرجع: nodes.find((p) => p.id === n.parentId)?.title || "-",
    }))
    const csv = [Object.keys(data[0]).join(","), ...data.map((row) => Object.values(row).join(","))].join("\n")
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url; a.download = "الهيكل_التنظيمي.csv"; a.click()
    URL.revokeObjectURL(url)
    toast.success("تم تصدير الهيكل التنظيمي")
  }

  // ---- AI Smart Fill ----
  const handleSmartFill = async () => {
    setIsSmartFilling(true)
    try {
      const parentNode = formData.parentId ? nodes.find(n => n.id === formData.parentId) : null
      const context = `أنشئ بيانات موظف جديد في الهيكل التنظيمي لجمعية أبناء لرعاية الأيتام.
المستوى الوظيفي المطلوب: ${LEVEL_LABELS[formData.level]}
${parentNode ? `يتبع: ${parentNode.title} (${parentNode.name}) في قسم ${parentNode.department}` : "بدون مرجع (مستوى أعلى)"}
${formData.title ? `المسمى المبدئي: ${formData.title}` : ""}
الأقسام الموجودة: ${departments.join("، ")}
أنشئ بيانات واقعية ومناسبة لطبيعة عمل الجمعية.`

      const { data, error } = await supabase.functions.invoke("org-structure-ai", {
        body: { type: "smart-fill", context },
      })

      if (error) throw error
      if (data?.result) {
        setFormData(prev => ({
          ...prev,
          title: data.result.title || prev.title,
          name: data.result.name || prev.name,
          department: data.result.department || prev.department,
          phone: data.result.phone || prev.phone,
          email: data.result.email || prev.email,
          level: data.result.level || prev.level,
        }))
        toast.success("تم الملء الذكي بنجاح")
      }
    } catch (e: any) {
      toast.error(e.message || "حدث خطأ أثناء الملء الذكي")
    } finally {
      setIsSmartFilling(false)
    }
  }

  const clearFilters = () => { setFilterLevel("all"); setFilterDepartment("all"); setSearchQuery("") }

  return (
    <Layout title="الهيكل التنظيمي" subtitle="إدارة الهيكل التنظيمي للوحدة — الإضافة والتعديل والحذف">
      <div className="space-y-6" dir="rtl">
        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div onClick={() => clearFilters()} className="cursor-pointer">
            <StatCard title="إجمالي الموظفين" value={stats.total} icon={Users} variant="primary" />
          </div>
          <div onClick={() => { setFilterLevel("leadership"); setViewMode("list") }} className="cursor-pointer">
            <StatCard title="قيادة" value={stats.leadership} icon={Crown} variant="emerald" />
          </div>
          <div onClick={() => { setFilterLevel("management"); setViewMode("list") }} className="cursor-pointer">
            <StatCard title="إدارة" value={stats.management} icon={Briefcase} variant="blue" />
          </div>
          <div onClick={() => { setFilterLevel("supervision"); setViewMode("list") }} className="cursor-pointer">
            <StatCard title="إشراف" value={stats.supervision} icon={Shield} variant="violet" />
          </div>
          <div onClick={() => { setFilterLevel("execution"); setViewMode("list") }} className="cursor-pointer">
            <StatCard title="تنفيذ" value={stats.execution} icon={Wrench} variant="amber" />
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="بحث بالاسم أو المسمى أو القسم أو رقم الموظف..." className="pr-9" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
          </div>

          <Button variant={showFilters ? "default" : "outline"} size="sm" onClick={() => setShowFilters(!showFilters)} className={cn("gap-1", hasActiveFilters && "ring-2 ring-primary/50")}>
            <SlidersHorizontal className="h-4 w-4" /> فلترة
            {hasActiveFilters && <Badge variant="secondary" className="h-4 px-1 text-[9px]">!</Badge>}
          </Button>

          <div className="grid grid-flow-col auto-cols-max gap-2">
            <Button variant={viewMode === "tree" ? "default" : "outline"} size="sm" onClick={() => setViewMode("tree")} className="gap-1">
              <Network className="h-4 w-4" /> شجري
            </Button>
            <Button variant={viewMode === "list" ? "default" : "outline"} size="sm" onClick={() => setViewMode("list")} className="gap-1">
              <Eye className="h-4 w-4" /> قائمة
            </Button>
          </div>

          <div className="grid grid-flow-col auto-cols-max gap-2">
            <Button onClick={() => openAdd(null)} className="gap-1">
              <UserPlus className="h-4 w-4" /> إضافة موظف
            </Button>
            <Button variant="outline" onClick={handleExport} className="gap-1">
              <Download className="h-4 w-4" /> تصدير
            </Button>
          </div>
        </div>

        {/* Filters Bar */}
        <AnimatePresence>
          {showFilters && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <Card className="p-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                  <div>
                    <Label className="text-xs mb-1 block">المستوى الوظيفي</Label>
                    <Select value={filterLevel} onValueChange={setFilterLevel}>
                      <SelectTrigger><SelectValue placeholder="الكل" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">الكل</SelectItem>
                        <SelectItem value="leadership">قيادة</SelectItem>
                        <SelectItem value="management">إدارة</SelectItem>
                        <SelectItem value="supervision">إشراف</SelectItem>
                        <SelectItem value="execution">تنفيذ</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs mb-1 block">القسم</Label>
                    <Select value={filterDepartment} onValueChange={setFilterDepartment}>
                      <SelectTrigger><SelectValue placeholder="الكل" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">الكل</SelectItem>
                        {departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1 self-end">
                    <RotateCcw className="h-3.5 w-3.5" /> إعادة تعيين
                  </Button>
                </div>
                {hasActiveFilters && (
                  <p className="text-xs text-muted-foreground mt-3">
                    عرض {filteredNodes.length} من {nodes.length} موظف
                  </p>
                )}
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tree View */}
        {viewMode === "tree" && (
          <Card className="shadow-elegant overflow-hidden relative min-h-[500px]">
            <div className="absolute top-3 left-3 z-20 grid gap-1">
              <Button variant="outline" size="icon" className="h-8 w-8 bg-card shadow-sm" onClick={() => setZoom(z => Math.min(+(z + 0.1).toFixed(1), 1.5))} title="تكبير"><ZoomIn className="h-4 w-4" /></Button>
              <Button variant="outline" size="icon" className="h-8 w-8 bg-card shadow-sm" onClick={() => setZoom(z => Math.max(+(z - 0.1).toFixed(1), 0.3))} title="تصغير"><ZoomOut className="h-4 w-4" /></Button>
              <Button variant="outline" size="icon" className="h-8 w-8 bg-card shadow-sm" onClick={() => setZoom(0.75)} title="إعادة ضبط"><Maximize className="h-4 w-4" /></Button>
              <span className="text-[10px] text-muted-foreground text-center">{Math.round(zoom * 100)}%</span>
            </div>
            <CardContent className="py-10 px-6 overflow-auto grid place-items-center">
              <div className="grid justify-items-center w-max transition-all duration-200" style={{ zoom }}>
                {rootNodes.map((root) => {
                  const children = nodes.filter((n) => n.parentId === root.id)
                  return (
                    <OrgTreeNode key={root.id} node={root} children={children} allNodes={nodes}
                      onEdit={openEdit} onDelete={(id) => setDeleteId(id)} onAddChild={openAdd} onView={setShowDetail}
                      expandedIds={expandedIds} toggleExpand={toggleExpand}
                      draggedId={draggedId} dropTargetId={dropTargetId}
                      onDragStart={setDraggedId} onDragOver={setDropTargetId}
                      onDrop={handleDragDrop} onDragEnd={() => { setDraggedId(null); setDropTargetId(null) }}
                    />
                  )
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* List View */}
        {viewMode === "list" && (
          <Card className="shadow-elegant">
            <CardContent className="p-0">
              <div className="divide-y">
                {filteredNodes.map((node) => {
                  const parent = nodes.find((n) => n.id === node.parentId)
                  const childCount = nodes.filter((n) => n.parentId === node.id).length
                  return (
                    <div key={node.id} className="grid grid-cols-[auto_1fr_auto] items-center gap-4 p-4 hover:bg-muted/30 transition-colors cursor-pointer"
                      onClick={() => setShowDetail(node)}
                    >
                      <EmployeeAvatar node={node} size="md" />
                      <div className="flex-1 min-w-0">
                        <div className="grid grid-flow-col auto-cols-max items-center gap-2">
                          <p className="font-medium text-sm">{node.title}</p>
                          <Badge className="text-[10px] px-1.5 py-0 text-white border-0" style={{ backgroundColor: LEVEL_COLORS[node.level] }}>
                            {LEVEL_LABELS[node.level]}
                          </Badge>
                          {node.employeeId && <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">{node.employeeId}</span>}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {node.name} • {node.department}
                          {parent && ` • يتبع: ${parent.title}`}
                        </p>
                        <div className="grid grid-flow-col auto-cols-max items-center gap-3 mt-1 text-[11px] text-muted-foreground">
                          {node.phone && <span className="grid grid-flow-col auto-cols-max items-center gap-1"><Phone className="h-3 w-3" /><span dir="ltr">{node.phone}</span></span>}
                          {node.email && <span className="grid grid-flow-col auto-cols-max items-center gap-1"><Mail className="h-3 w-3" />{node.email}</span>}
                          {childCount > 0 && <span className="grid grid-flow-col auto-cols-max items-center gap-1"><Users className="h-3 w-3" />{childCount} تابع</span>}
                        </div>
                      </div>
                      <div className="grid grid-flow-col auto-cols-max gap-1 shrink-0">
                        <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={(e) => { e.stopPropagation(); openEdit(node) }}><Edit2 className="h-4 w-4" /></Button>
                        <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={(e) => { e.stopPropagation(); openAdd(node.id) }}><Plus className="h-4 w-4" /></Button>
                        {node.parentId !== null && (
                          <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-destructive hover:text-destructive" onClick={(e) => { e.stopPropagation(); setDeleteId(node.id) }}><Trash2 className="h-4 w-4" /></Button>
                        )}
                      </div>
                    </div>
                  )
                })}
                {filteredNodes.length === 0 && (
                  <p className="text-center text-sm text-muted-foreground py-12">لا توجد نتائج مطابقة</p>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* ===== AI Floating Button ===== */}
      <Button
        onClick={() => setShowAI(true)}
        className="fixed bottom-6 left-6 z-50 h-12 w-12 rounded-full shadow-lg bg-gradient-to-br from-primary to-secondary hover:from-primary/90 hover:to-secondary/90"
        size="icon"
      >
        <Sparkles className="h-5 w-5 text-white" />
      </Button>

      {/* ===== AI Panel ===== */}
      <OrgStructureAIPanel open={showAI} onOpenChange={setShowAI} nodes={nodes} />

      {/* ===== Detail Sheet ===== */}
      <Sheet open={!!showDetail} onOpenChange={(open) => !open && setShowDetail(null)}>
        <SheetContent side="left" className="w-[420px] sm:max-w-[420px] p-0 flex flex-col">
          {showDetail && (() => {
            const node = showDetail
            const parent = nodes.find(n => n.id === node.parentId)
            const children = nodes.filter(n => n.parentId === node.id)
            const levelColor = LEVEL_COLORS[node.level]
            return (
              <>
                <div className="p-6 border-b text-center" style={{ background: `linear-gradient(135deg, ${levelColor}15, ${levelColor}05)` }}>
                  <div className="flex justify-center mb-3">
                    <EmployeeAvatar node={node} size="lg" />
                  </div>
                  <Badge className="text-xs px-3 py-0.5 text-white border-0 mb-2" style={{ backgroundColor: levelColor }}>
                    {LEVEL_LABELS[node.level]}
                  </Badge>
                  <h3 className="font-bold text-lg" style={{ color: levelColor }}>{node.title}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{node.name}</p>
                  {node.employeeId && <p className="text-xs text-muted-foreground mt-1">{node.employeeId}</p>}
                </div>
                <ScrollArea className="flex-1 p-5" dir="ltr">
                  <div className="space-y-5" dir="rtl">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-[11px] text-muted-foreground mb-1">القسم</p>
                        <p className="text-sm font-medium flex items-center gap-1"><Building2 className="h-3.5 w-3.5" />{node.department}</p>
                      </div>
                      {node.joinDate && (
                        <div>
                          <p className="text-[11px] text-muted-foreground mb-1">تاريخ الالتحاق</p>
                          <p className="text-sm font-medium">{node.joinDate}</p>
                        </div>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      {node.phone && (
                        <div>
                          <p className="text-[11px] text-muted-foreground mb-1">الهاتف</p>
                          <p className="text-sm font-medium flex items-center gap-1"><Phone className="h-3.5 w-3.5" /><span dir="ltr">{node.phone}</span></p>
                        </div>
                      )}
                      {node.email && (
                        <div>
                          <p className="text-[11px] text-muted-foreground mb-1">البريد</p>
                          <p className="text-sm font-medium flex items-center gap-1"><Mail className="h-3.5 w-3.5" />{node.email}</p>
                        </div>
                      )}
                    </div>
                    {parent && (
                      <div>
                        <p className="text-[11px] text-muted-foreground mb-1">يتبع</p>
                        <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
                          <EmployeeAvatar node={parent} size="sm" />
                          <div>
                            <p className="text-xs font-medium">{parent.title}</p>
                            <p className="text-[10px] text-muted-foreground">{parent.name}</p>
                          </div>
                        </div>
                      </div>
                    )}
                    {node.jobDescription && (
                      <div>
                        <p className="text-[11px] text-muted-foreground mb-1">الوصف الوظيفي</p>
                        <p className="text-sm leading-relaxed bg-muted/30 p-3 rounded-lg">{node.jobDescription}</p>
                      </div>
                    )}
                    {children.length > 0 && (
                      <div>
                        <p className="text-[11px] text-muted-foreground mb-2">التابعين ({children.length})</p>
                        <div className="space-y-2">
                          {children.map(child => (
                            <div key={child.id} className="flex items-center gap-2 p-2 rounded-lg bg-muted/50 cursor-pointer hover:bg-muted/70 transition-colors"
                              onClick={() => setShowDetail(child)}>
                              <EmployeeAvatar node={child} size="sm" />
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-medium truncate">{child.title}</p>
                                <p className="text-[10px] text-muted-foreground">{child.name}</p>
                              </div>
                              <Badge className="text-[9px] px-1 py-0 text-white border-0" style={{ backgroundColor: LEVEL_COLORS[child.level] }}>
                                {LEVEL_LABELS[child.level]}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </ScrollArea>
                <div className="border-t p-3 flex gap-2 justify-end">
                  <Button variant="outline" size="sm" className="gap-1" onClick={() => { setShowDetail(null); openEdit(node) }}>
                    <Edit2 className="h-3.5 w-3.5" /> تعديل
                  </Button>
                  <Button variant="outline" size="sm" className="gap-1" onClick={() => { setShowDetail(null); openAdd(node.id) }}>
                    <Plus className="h-3.5 w-3.5" /> إضافة تابع
                  </Button>
                </div>
              </>
            )
          })()}
        </SheetContent>
      </Sheet>

      {/* ===== Add/Edit Dialog ===== */}
      <Dialog open={showFormDialog} onOpenChange={setShowFormDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
          <DialogHeader className="pb-3 border-b bg-gradient-to-l from-primary/5 to-secondary/5 -mx-6 -mt-6 px-6 pt-6 rounded-t-lg">
            <DialogTitle className="grid grid-flow-col auto-cols-max items-center gap-2">
              <Network className="h-5 w-5 text-primary" />
              {editingNode ? "تعديل بيانات الموظف" : "إضافة موظف جديد"}
            </DialogTitle>
          </DialogHeader>
          <ScrollArea className="flex-1 -mx-6 px-6" dir="ltr">
            <div className="space-y-4 py-4" dir="rtl">
              {/* AI Smart Fill */}
              <div className="flex items-center justify-between bg-gradient-to-l from-primary/5 to-secondary/5 rounded-lg p-3">
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  استخدم الذكاء الاصطناعي لتعبئة البيانات تلقائياً
                </span>
                <Button variant="outline" size="sm" onClick={handleSmartFill} disabled={isSmartFilling} className="gap-1">
                  {isSmartFilling ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                  ملء ذكي
                </Button>
              </div>

              {/* Photo Upload */}
              <div className="flex justify-center">
                <PhotoUploader value={formData.avatar} onChange={(v) => setFormData((p) => ({ ...p, avatar: v }))} />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <Label>المسمى الوظيفي *</Label>
                  <Input className="mt-1" value={formData.title} onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))} placeholder="مثال: مشرف الصيانة" />
                </div>
                <div>
                  <Label>رقم الموظف</Label>
                  <Input className="mt-1" value={formData.employeeId || ""} onChange={(e) => setFormData((p) => ({ ...p, employeeId: e.target.value }))} placeholder="EMP-XXX" dir="ltr" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label>اسم الموظف *</Label>
                  <Input className="mt-1" value={formData.name} onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))} placeholder="الاسم الكامل" />
                </div>
                <div>
                  <Label>القسم</Label>
                  <Input className="mt-1" value={formData.department} onChange={(e) => setFormData((p) => ({ ...p, department: e.target.value }))} placeholder="القسم أو الإدارة" />
                </div>
                <div>
                  <Label>تاريخ الالتحاق</Label>
                  <Input className="mt-1" type="date" value={formData.joinDate || ""} onChange={(e) => setFormData((p) => ({ ...p, joinDate: e.target.value }))} />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label>رقم الهاتف</Label>
                  <Input className="mt-1" value={formData.phone} onChange={(e) => setFormData((p) => ({ ...p, phone: e.target.value }))} placeholder="05xxxxxxxx" dir="ltr" />
                </div>
                <div>
                  <Label>البريد الإلكتروني</Label>
                  <Input className="mt-1" value={formData.email} onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))} placeholder="email@domain.com" dir="ltr" />
                </div>
                <div>
                  <Label>المستوى الوظيفي</Label>
                  <Select value={formData.level} onValueChange={(v) => setFormData((p) => ({ ...p, level: v as OrgNode["level"] }))}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="leadership">قيادة</SelectItem>
                      <SelectItem value="management">إدارة</SelectItem>
                      <SelectItem value="supervision">إشراف</SelectItem>
                      <SelectItem value="execution">تنفيذ</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>يتبع</Label>
                <Select value={formData.parentId || "none"} onValueChange={(v) => setFormData((p) => ({ ...p, parentId: v === "none" ? null : v }))}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">— بدون (المستوى الأعلى) —</SelectItem>
                    {nodes.filter((n) => n.id !== editingNode?.id).map((n) => (
                      <SelectItem key={n.id} value={n.id}>{n.title} ({n.name})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>الوصف الوظيفي</Label>
                <Textarea className="mt-1" rows={3} value={formData.jobDescription || ""} onChange={(e) => setFormData((p) => ({ ...p, jobDescription: e.target.value }))} placeholder="وصف المهام والمسؤوليات..." />
              </div>
            </div>
          </ScrollArea>
          <DialogFooter className="border-t pt-3">
            <Button variant="outline" onClick={() => setShowFormDialog(false)}>إلغاء</Button>
            <Button onClick={handleSave}>{editingNode ? "حفظ التعديلات" : "إضافة"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===== Delete Confirmation ===== */}
      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title="حذف موظف"
        description={
          deleteId && nodes.some((n) => n.parentId === deleteId)
            ? "هذا الموظف لديه تابعين. سيتم نقلهم تلقائياً للمستوى الأعلى. هل تريد المتابعة؟"
            : "هل أنت متأكد من حذف هذا الموظف من الهيكل التنظيمي؟"
        }
        onConfirm={handleDelete}
      />
    </Layout>
  )
}
