import { useState, useMemo, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { buildPrintHTML } from "@/components/PrintFormView"
import { ScrollArea } from "@/components/ui/scroll-area"
import { StatCard } from "@/components/StatCard"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { AIResultSheet } from "@/components/events/AIResultSheet"
import { cn } from "@/lib/utils"
import { motion, AnimatePresence } from "framer-motion"
import {
  BookOpen, Plus, Search, Eye, Trash2, Edit, ThumbsUp, Tag,
  FileText, Download, Printer, Filter, Brain, Loader2, XCircle,
  Sparkles, Clock, BookMarked, Paperclip, Upload, File, Video,
  Image as ImageIcon, FileSpreadsheet, X, Share2
} from "lucide-react"
import { useKBArticles, useCreateKBArticle, useUpdateKBArticle, useDeleteKBArticle, type KBArticle } from "@/hooks/useITKnowledgeBase"
import { useITProjectsAI } from "@/hooks/useITProjectsData"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"
import ReactMarkdown from "react-markdown"
import { useDropzone } from "react-dropzone"

const BUCKET = "it-kb-attachments"
const categories = ["أجهزة", "شبكات", "برمجيات", "حسابات", "بريد إلكتروني", "طابعات", "أمن معلومات", "عام"]
const statusOptions = ["منشورة", "مسودة", "مؤرشفة"]
const statusConfig: Record<string, string> = {
  "منشورة": "bg-success/15 text-success",
  "مسودة": "bg-muted text-muted-foreground",
  "مؤرشفة": "bg-accent text-accent-foreground",
}

interface Attachment {
  name: string
  url: string
  path: string
  size: number
  type: string
}

const formTabs = [
  { id: "basic", label: "البيانات الأساسية", icon: FileText },
  { id: "details", label: "التفاصيل والمرفقات", icon: Paperclip },
]

function getFileIcon(type: string) {
  if (type.startsWith("video/")) return <Video className="h-4 w-4 text-violet-500" />
  if (type.startsWith("image/")) return <ImageIcon className="h-4 w-4 text-info" />
  if (type.includes("pdf")) return <FileText className="h-4 w-4 text-destructive" />
  if (type.includes("sheet") || type.includes("excel") || type.includes("csv")) return <FileSpreadsheet className="h-4 w-4 text-success" />
  return <File className="h-4 w-4 text-muted-foreground" />
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return bytes + " B"
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + " KB"
  return (bytes / 1048576).toFixed(1) + " MB"
}

export default function ITKnowledgeBase() {
  const { data: articles = [], isLoading } = useKBArticles()
  const createArticle = useCreateKBArticle()
  const updateArticle = useUpdateKBArticle()
  const deleteArticle = useDeleteKBArticle()
  const aiMut = useITProjectsAI()

  const [search, setSearch] = useState("")
  const [filterCategory, setFilterCategory] = useState("all")
  const [filterStatus, setFilterStatus] = useState("all")
  const [showForm, setShowForm] = useState(false)
  const [formTab, setFormTab] = useState("basic")
  const [editArticle, setEditArticle] = useState<KBArticle | null>(null)
  const [detailArticle, setDetailArticle] = useState<KBArticle | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [showAiSheet, setShowAiSheet] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [aiLoading, setAiLoading] = useState(false)
  const [aiTitle, setAiTitle] = useState("")
  const [uploading, setUploading] = useState(false)

  const [form, setForm] = useState({
    title: "", content: "", category: "عام", tags: "", author: "",
    solutionSummary: "", deviceCategory: "", status: "منشورة"
  })
  const [formAttachments, setFormAttachments] = useState<Attachment[]>([])

  const filtered = useMemo(() => {
    return articles.filter(a => {
      if (search && !a.title.includes(search) && !(a.content || "").includes(search) && !a.articleNumber.includes(search) && !(a.solutionSummary || "").includes(search)) return false
      if (filterCategory !== "all" && a.category !== filterCategory) return false
      if (filterStatus !== "all" && a.status !== filterStatus) return false
      return true
    })
  }, [articles, search, filterCategory, filterStatus])

  const stats = useMemo(() => ({
    total: articles.length,
    published: articles.filter(a => a.status === "منشورة").length,
    drafts: articles.filter(a => a.status === "مسودة").length,
    totalViews: articles.reduce((s, a) => s + a.viewsCount, 0),
    totalHelpful: articles.reduce((s, a) => s + a.helpfulCount, 0),
    topCategory: (() => {
      const map: Record<string, number> = {}
      articles.forEach(a => { map[a.category] = (map[a.category] || 0) + 1 })
      const sorted = Object.entries(map).sort((a, b) => b[1] - a[1])
      return sorted[0]?.[0] || "-"
    })(),
  }), [articles])

  const hasFilters = search || filterCategory !== "all" || filterStatus !== "all"
  const clearFilters = () => { setSearch(""); setFilterCategory("all"); setFilterStatus("all") }

  const handleUploadFiles = useCallback(async (files: File[]) => {
    setUploading(true)
    const newAttachments: Attachment[] = []
    for (const file of files) {
      if (file.size > 50 * 1024 * 1024) {
        toast.error(`الملف ${file.name} يتجاوز 50 ميجابايت`)
        continue
      }
      const ext = file.name.split(".").pop()
      const path = `kb/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
      const { error } = await supabase.storage.from(BUCKET).upload(path, file)
      if (error) { toast.error(`فشل رفع ${file.name}`); continue }
      const { data: urlData } = supabase.storage.from(BUCKET).getPublicUrl(path)
      newAttachments.push({ name: file.name, url: urlData.publicUrl, path, size: file.size, type: file.type })
    }
    setFormAttachments(prev => [...prev, ...newAttachments])
    if (newAttachments.length > 0) toast.success(`تم رفع ${newAttachments.length} ملف`)
    setUploading(false)
  }, [])

  const removeAttachment = async (att: Attachment) => {
    await supabase.storage.from(BUCKET).remove([att.path])
    setFormAttachments(prev => prev.filter(a => a.path !== att.path))
    toast.success("تم حذف المرفق")
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: handleUploadFiles, multiple: true, noClick: false,
  })

  const openNew = () => {
    setEditArticle(null)
    setForm({ title: "", content: "", category: "عام", tags: "", author: "", solutionSummary: "", deviceCategory: "", status: "منشورة" })
    setFormAttachments([])
    setFormTab("basic")
    setShowForm(true)
  }

  const openEdit = (a: KBArticle) => {
    setEditArticle(a)
    setForm({
      title: a.title, content: a.content || "", category: a.category,
      tags: (a.tags || []).join("، "), author: a.author || "",
      solutionSummary: a.solutionSummary || "", deviceCategory: a.deviceCategory || "",
      status: a.status
    })
    setFormAttachments((a.attachments as Attachment[]) || [])
    setFormTab("basic")
    setShowForm(true)
  }

  const handleSave = () => {
    if (!form.title.trim()) { toast.error("يرجى إدخال العنوان"); return }
    const payload: Record<string, unknown> = {
      title: form.title, content: form.content || null, category: form.category,
      tags: form.tags.split("،").map(t => t.trim()).filter(Boolean),
      author: form.author || null, solution_summary: form.solutionSummary || null,
      device_category: form.deviceCategory || null, status: form.status,
      attachments: formAttachments,
    }
    if (editArticle) {
      updateArticle.mutate({ id: editArticle.id, ...payload })
    } else {
      createArticle.mutate(payload)
    }
    setShowForm(false)
  }

  const handleMarkHelpful = async (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation()
    const article = articles.find(a => a.id === id)
    if (!article) return
    await supabase.from("it_knowledge_base").update({ helpful_count: article.helpfulCount + 1 } as any).eq("id", id)
    toast.success("شكراً لتقييمك!")
  }

  const handleIncrementViews = async (article: KBArticle) => {
    await supabase.from("it_knowledge_base").update({ views_count: article.viewsCount + 1 } as any).eq("id", article.id)
    setDetailArticle(article)
  }

  const handleShareArticle = (a: KBArticle) => {
    const text = `📚 ${a.title}\n📂 ${a.category}\n✅ ${a.solutionSummary || ""}\n\nرقم المقال: ${a.articleNumber}`
    navigator.clipboard.writeText(text)
    toast.success("تم نسخ بيانات المقال")
  }

  const exportCSV = () => {
    const headers = ["الرقم", "العنوان", "التصنيف", "الحالة", "المؤلف", "ملخص الحل", "المشاهدات", "تقييم مفيد", "المرفقات", "تاريخ الإنشاء"]
    const rows = filtered.map(a => [
      a.articleNumber, a.title, a.category, a.status, a.author || "-",
      a.solutionSummary || "-", a.viewsCount, a.helpfulCount,
      (a.attachments || []).length, a.createdAt?.slice(0, 10) || "-"
    ])
    const csv = "\uFEFF" + [headers.join(","), ...rows.map(r => r.map(c => `"${c}"`).join(","))].join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url; a.download = `قاعدة_المعرفة_${new Date().toISOString().slice(0, 10)}.csv`
    a.click(); URL.revokeObjectURL(url)
    toast.success("تم تصدير البيانات")
  }

  const handlePrint = () => {
    const w = window.open("", "_blank")
    if (!w) return
    w.document.write(`<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>قاعدة المعرفة التقنية</title>
    <style>body{font-family:'Segoe UI',Arial,sans-serif;padding:30px;font-size:12px;color:#1a1a1a}
    h1{font-size:20px;color:#1a5c2e;border-bottom:3px solid #1a5c2e;padding-bottom:8px}
    .summary{display:flex;gap:20px;margin:15px 0;flex-wrap:wrap}
    .summary-item{background:#f0f9f0;border:1px solid #d4edda;border-radius:8px;padding:10px 16px;min-width:100px;text-align:center}
    .summary-item .label{font-size:11px;color:#666;margin-bottom:4px}.summary-item .val{font-size:18px;font-weight:bold;color:#1a5c2e}
    table{width:100%;border-collapse:collapse;margin-top:15px}th,td{border:1px solid #ddd;padding:8px 10px;text-align:right}
    th{background:#f0f9f0;font-weight:bold;font-size:11px;color:#1a5c2e}td{font-size:11px}tr:nth-child(even){background:#fafafa}
    .footer{margin-top:20px;color:#94a3b8;font-size:10px;border-top:1px solid #e2e8f0;padding-top:8px}
    @media print{body{padding:15px}}</style></head><body>
    <h1>📚 قاعدة المعرفة التقنية</h1>
    <div class="summary">
      <div class="summary-item"><div class="label">إجمالي المقالات</div><div class="val">${stats.total}</div></div>
      <div class="summary-item"><div class="label">منشورة</div><div class="val">${stats.published}</div></div>
      <div class="summary-item"><div class="label">المشاهدات</div><div class="val">${stats.totalViews}</div></div>
      <div class="summary-item"><div class="label">تقييم مفيد</div><div class="val">${stats.totalHelpful}</div></div>
    </div>
    <table><thead><tr><th>الرقم</th><th>العنوان</th><th>التصنيف</th><th>ملخص الحل</th><th>المؤلف</th><th>الحالة</th><th>المرفقات</th></tr></thead>
    <tbody>${filtered.map(a => `<tr><td>${a.articleNumber}</td><td>${a.title}</td><td>${a.category}</td><td>${a.solutionSummary || "-"}</td><td>${a.author || "-"}</td><td>${a.status}</td><td>${(a.attachments || []).length}</td></tr>`).join("")}</tbody></table>
    <div class="footer">تاريخ الطباعة: ${new Date().toLocaleDateString("ar-SA")} | إدارة نظم المعلومات — جمعية أبناء</div>
    </body></html>`)
    w.document.close(); w.print()
  }

  const runAI = async (title: string, prompt: string) => {
    setShowAiSheet(true); setAiLoading(true); setAiResult(""); setAiTitle(title)
    try {
      const ctx = filtered.map(a => ({ title: a.title, category: a.category, status: a.status, viewsCount: a.viewsCount, helpfulCount: a.helpfulCount, solutionSummary: a.solutionSummary, tags: a.tags }))
      const data = await aiMut.mutateAsync({ type: "analyze", prompt, context: { articles: ctx, stats } })
      setAiResult(data?.result || "لم يتم الحصول على نتائج")
    } catch { setAiResult("حدث خطأ أثناء التحليل") }
    setAiLoading(false)
  }

  const handleAnalyze = () => runAI("تحليل قاعدة المعرفة", "حلل قاعدة المعرفة التقنية وقدم: 1) ملخص تنفيذي 2) الفجوات في التغطية 3) المقالات الأكثر فائدة 4) توصيات لتحسين المحتوى 5) اقتراحات لمقالات جديدة")
  const handleAISuggest = () => runAI("اقتراح مقالات جديدة", "بناءً على المقالات الحالية، اقترح 5-8 مقالات جديدة مع: العنوان، التصنيف، ملخص المحتوى، الأولوية")

  const handleAIFillForm = async () => {
    if (!form.title.trim()) { toast.error("أدخل العنوان أولاً"); return }
    setAiLoading(true)
    try {
      const data = await aiMut.mutateAsync({
        type: "analyze",
        prompt: `أنت خبير تقني. بناءً على العنوان "${form.title}" والتصنيف "${form.category}"، أنشئ محتوى مقال تقني احترافي:
[ملخص]: جملة مختصرة
[محتوى]: بتنسيق Markdown (المشكلة، الأسباب، خطوات الحل، الوقاية)
[وسوم]: 5 كلمات مفصولة بفاصلة`,
        context: { title: form.title, category: form.category }
      })
      const result = data?.result || ""
      const summaryMatch = result.match(/\[ملخص\]:\s*(.+?)(?=\[محتوى\])/s)
      const contentMatch = result.match(/\[محتوى\]:\s*(.+?)(?=\[وسوم\])/s)
      const tagsMatch = result.match(/\[وسوم\]:\s*(.+)/s)
      setForm(f => ({
        ...f,
        solutionSummary: summaryMatch?.[1]?.trim() || f.solutionSummary,
        content: contentMatch?.[1]?.trim() || result,
        tags: tagsMatch?.[1]?.trim() || f.tags,
      }))
      toast.success("تم الملء الذكي بنجاح")
    } catch { toast.error("فشل الملء الذكي") }
    setAiLoading(false)
  }

  const renderAttachment = (att: Attachment, canDelete = false) => {
    const isImage = att.type?.startsWith("image/")
    const isVideo = att.type?.startsWith("video/")
    return (
      <div key={att.path} className="group flex items-center gap-2 p-2 rounded-lg border border-border/50 bg-muted/20 hover:bg-muted/40 transition-colors">
        {isImage ? (
          <a href={att.url} target="_blank" rel="noopener noreferrer" className="shrink-0">
            <img src={att.url} alt={att.name} className="h-10 w-10 rounded object-cover border border-border/30" />
          </a>
        ) : isVideo ? (
          <div className="h-10 w-10 rounded bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center shrink-0">
            <Video className="h-5 w-5 text-violet-500" />
          </div>
        ) : (
          <div className="h-10 w-10 rounded bg-muted/50 flex items-center justify-center shrink-0">
            {getFileIcon(att.type || "")}
          </div>
        )}
        <div className="flex-1 min-w-0">
          <a href={att.url} target="_blank" rel="noopener noreferrer" className="text-xs font-medium text-foreground hover:text-primary truncate block">{att.name}</a>
          <p className="text-[10px] text-muted-foreground">{formatFileSize(att.size)}</p>
        </div>
        {canDelete && (
          <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100 text-destructive" onClick={() => removeAttachment(att)}>
            <X className="h-3 w-3" />
          </Button>
        )}
      </div>
    )
  }

  return (
    <Layout title="قاعدة المعرفة التقنية">
      <div className="space-y-6 p-6" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary/10"><BookOpen className="h-6 w-6 text-primary" /></div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">قاعدة المعرفة التقنية</h1>
              <p className="text-xs text-muted-foreground mt-0.5">حلول وأدلة فنية مبنية على التجارب السابقة</p>
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button variant="outline" size="sm" onClick={handleAnalyze} disabled={articles.length === 0}><Brain className="h-4 w-4 ml-1" />تحليل ذكي</Button>
            <Button variant="outline" size="sm" onClick={handleAISuggest} disabled={articles.length === 0}><Sparkles className="h-4 w-4 ml-1" />اقتراح مقالات</Button>
            <Button variant="outline" size="sm" onClick={exportCSV} disabled={filtered.length === 0}><Download className="h-4 w-4 ml-1" />تصدير</Button>
            <Button variant="outline" size="sm" onClick={handlePrint} disabled={filtered.length === 0}><Printer className="h-4 w-4 ml-1" />طباعة</Button>
            <Button onClick={openNew}><Plus className="h-4 w-4 ml-1" />مقال جديد</Button>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard title="إجمالي المقالات" value={stats.total} icon={BookOpen} variant="primary" />
          <StatCard title="منشورة" value={stats.published} icon={FileText} variant="success" />
          <StatCard title="مسودات" value={stats.drafts} icon={Edit} variant="amber" />
          <StatCard title="المشاهدات" value={stats.totalViews} icon={Eye} variant="info" />
          <StatCard title="تقييم مفيد" value={stats.totalHelpful} icon={ThumbsUp} variant="warning" />
          <StatCard title="أكثر تصنيف" value={stats.topCategory} icon={BookMarked} variant="violet" />
        </div>

        {/* Filters */}
        <Card className="border-border/50">
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-2 mb-3">
              <Filter className="h-4 w-4 text-primary" />
              <span className="text-sm font-semibold text-foreground">فلاتر البحث</span>
              {hasFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters} className="text-xs text-destructive h-7 px-2">
                  <XCircle className="h-3 w-3 ml-1" />مسح الفلاتر
                </Button>
              )}
              <span className="text-xs text-muted-foreground mr-auto">({filtered.length} نتيجة)</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs text-muted-foreground mb-1 block">بحث</Label>
                <div className="relative">
                  <Search className="absolute right-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="عنوان، رقم، محتوى، ملخص..." value={search} onChange={e => setSearch(e.target.value)} className="pr-8 h-9 text-sm" />
                </div>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1 block">التصنيف</Label>
                <Select value={filterCategory} onValueChange={setFilterCategory}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">جميع التصنيفات</SelectItem>
                    {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1 block">الحالة</Label>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">جميع الحالات</SelectItem>
                    {statusOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Table */}
        <Card className="border-border/50">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="text-right w-28 font-bold">رقم المقال</TableHead>
                  <TableHead className="text-right font-bold">العنوان</TableHead>
                  <TableHead className="text-right w-24 font-bold">التصنيف</TableHead>
                  <TableHead className="text-right w-20 font-bold">الحالة</TableHead>
                  <TableHead className="text-right w-24 font-bold">المؤلف</TableHead>
                  <TableHead className="text-center w-20 font-bold">مشاهدات</TableHead>
                  <TableHead className="text-center w-16 font-bold">مفيد</TableHead>
                  <TableHead className="text-center w-20 font-bold">مرفقات</TableHead>
                  <TableHead className="text-center w-20 font-bold">التاريخ</TableHead>
                  <TableHead className="text-center w-16 font-bold">إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow><TableCell colSpan={10} className="text-center py-12"><Loader2 className="h-6 w-6 mx-auto animate-spin text-muted-foreground" /></TableCell></TableRow>
                ) : filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={10} className="text-center py-12 text-muted-foreground">لا توجد مقالات مطابقة</TableCell></TableRow>
                ) : filtered.map(a => (
                  <TableRow key={a.id} className="hover:bg-muted/30 group">
                    <TableCell className="font-mono text-xs text-primary font-semibold">{a.articleNumber}</TableCell>
                    <TableCell>
                      <div>
                        <span className="font-medium text-sm">{a.title}</span>
                        {a.solutionSummary && <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">{a.solutionSummary}</p>}
                        {a.tags && a.tags.length > 0 && (
                          <div className="flex gap-1 mt-1 flex-wrap">
                            {a.tags.slice(0, 3).map((t, i) => <Badge key={i} variant="secondary" className="text-[9px] h-4 px-1.5">{t}</Badge>)}
                            {a.tags.length > 3 && <span className="text-[9px] text-muted-foreground">+{a.tags.length - 3}</span>}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell><Badge variant="outline" className="text-[10px]">{a.category}</Badge></TableCell>
                    <TableCell><Badge className={cn("text-[10px]", statusConfig[a.status] || "")}>{a.status}</Badge></TableCell>
                    <TableCell className="text-xs text-muted-foreground">{a.author || "-"}</TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1"><Eye className="h-3 w-3 text-muted-foreground" /><span className="text-xs">{a.viewsCount}</span></div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1"><ThumbsUp className="h-3 w-3 text-muted-foreground" /><span className="text-xs">{a.helpfulCount}</span></div>
                    </TableCell>
                    <TableCell className="text-center">
                      {(a.attachments || []).length > 0 ? (
                        <div className="flex items-center justify-center gap-1"><Paperclip className="h-3 w-3 text-muted-foreground" /><span className="text-xs">{(a.attachments || []).length}</span></div>
                      ) : <span className="text-xs text-muted-foreground">-</span>}
                    </TableCell>
                    <TableCell className="text-center text-xs text-muted-foreground">{a.createdAt?.slice(0, 10)}</TableCell>
                    <TableCell>
                      <RowActionsMenu
                        onView={() => handleIncrementViews(a)}
                        onEdit={() => openEdit(a)}
                        onDelete={() => setDeleteId(a.id)}
                        onAttachments={(a.attachments as Attachment[] || []).length > 0 ? () => handleIncrementViews(a) : undefined}
                        printConfig={{
                          title: a.title,
                          formCode: a.articleNumber,
                          getContentHTML: () => `
                            <div style="margin-bottom:10px"><strong>التصنيف:</strong> ${a.category} | <strong>الحالة:</strong> ${a.status} | <strong>المؤلف:</strong> ${a.author || "-"}</div>
                            <div style="margin-bottom:10px"><strong>ملخص الحل:</strong> ${a.solutionSummary || "-"}</div>
                            <div style="margin-bottom:10px"><strong>المحتوى:</strong><br/>${(a.content || "-").replace(/\n/g, "<br/>")}</div>
                            <div><strong>الوسوم:</strong> ${(a.tags || []).join("، ") || "-"}</div>
                            <div style="margin-top:8px"><strong>المشاهدات:</strong> ${a.viewsCount} | <strong>تقييم مفيد:</strong> ${a.helpfulCount} | <strong>المرفقات:</strong> ${(a.attachments || []).length}</div>
                          `
                        }}
                        extraActions={[
                          {
                            label: "تقييم مفيد",
                            icon: <ThumbsUp className="h-3.5 w-3.5" />,
                            onClick: () => handleMarkHelpful(a.id)
                          }
                        ]}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Detail Sheet */}
        <Sheet open={!!detailArticle} onOpenChange={() => setDetailArticle(null)}>
          <SheetContent side="left" className="w-full sm:max-w-2xl overflow-y-auto" dir="rtl">
            <SheetHeader>
              <SheetTitle className="dialog-header-brand"><BookOpen className="h-5 w-5" /><span>{detailArticle?.title}</span></SheetTitle>
            </SheetHeader>
            {detailArticle && (
              <div className="space-y-5 mt-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="outline" className="font-mono text-xs">{detailArticle.articleNumber}</Badge>
                  <Badge variant="outline">{detailArticle.category}</Badge>
                  <Badge className={cn("text-[10px]", statusConfig[detailArticle.status])}>{detailArticle.status}</Badge>
                  {detailArticle.author && <span className="text-xs text-muted-foreground">بواسطة: {detailArticle.author}</span>}
                  <span className="text-xs text-muted-foreground mr-auto"><Clock className="inline h-3 w-3 ml-0.5" />{detailArticle.createdAt?.slice(0, 10)}</span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center gap-2 p-2.5 rounded-lg bg-info/10 border border-info/20">
                    <Eye className="h-4 w-4 text-info" />
                    <div><p className="text-xs text-muted-foreground">المشاهدات</p><p className="text-sm font-bold">{detailArticle.viewsCount}</p></div>
                  </div>
                  <div className="flex items-center gap-2 p-2.5 rounded-lg bg-success/10 border border-success/20">
                    <ThumbsUp className="h-4 w-4 text-success" />
                    <div><p className="text-xs text-muted-foreground">تقييم مفيد</p><p className="text-sm font-bold">{detailArticle.helpfulCount}</p></div>
                  </div>
                </div>

                {detailArticle.solutionSummary && (
                  <div className="form-container">
                    <div className="section-title"><span className="section-number check">✓</span><span>ملخص الحل</span></div>
                    <p className="text-sm text-foreground leading-relaxed">{detailArticle.solutionSummary}</p>
                  </div>
                )}

                <div className="form-container">
                  <div className="section-title"><span className="section-number">1</span><span>المحتوى التفصيلي</span></div>
                  <div className="prose prose-sm max-w-none text-foreground [&_h2]:text-primary [&_h2]:text-base [&_h2]:font-bold [&_h2]:mt-4 [&_h2]:mb-2 [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-xs [&_ol]:pr-5 [&_ul]:pr-5 [&_li]:text-sm">
                    <ReactMarkdown>{detailArticle.content || "لا يوجد محتوى"}</ReactMarkdown>
                  </div>
                </div>

                {detailArticle.tags && detailArticle.tags.length > 0 && (
                  <div className="form-container gold">
                    <div className="section-title"><span className="section-number gold">2</span><span>الوسوم</span></div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                      {detailArticle.tags.map((t, i) => <Badge key={i} variant="secondary" className="text-[10px]">{t}</Badge>)}
                    </div>
                  </div>
                )}

                {(detailArticle.attachments as Attachment[] || []).length > 0 && (
                  <div className="form-container">
                    <div className="section-title"><span className="section-number">3</span><span>المرفقات ({(detailArticle.attachments as Attachment[]).length})</span></div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(detailArticle.attachments as Attachment[]).map(att => (
                        <div key={att.path} className="flex items-center gap-2 p-2 rounded-lg border border-border/50 bg-muted/20">
                          {att.type?.startsWith("image/") ? (
                            <a href={att.url} target="_blank" rel="noopener noreferrer" className="shrink-0">
                              <img src={att.url} alt={att.name} className="h-10 w-10 rounded object-cover" />
                            </a>
                          ) : (
                            <div className="h-10 w-10 rounded bg-muted/50 flex items-center justify-center shrink-0">
                              {getFileIcon(att.type || "")}
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <a href={att.url} target="_blank" rel="noopener noreferrer" className="text-xs font-medium hover:text-primary truncate block">{att.name}</a>
                            <p className="text-[10px] text-muted-foreground">{formatFileSize(att.size)}</p>
                          </div>
                          <a href={att.url} target="_blank" rel="noopener noreferrer">
                            <Button variant="ghost" size="icon" className="h-7 w-7"><Download className="h-3.5 w-3.5" /></Button>
                          </a>
                        </div>
                      ))}
                    </div>
                    {(detailArticle.attachments as Attachment[]).filter(a => a.type?.startsWith("video/")).map(att => (
                      <div key={att.path + "-preview"} className="mt-3">
                        <video controls className="w-full rounded-lg border border-border/50 max-h-64">
                          <source src={att.url} type={att.type} />
                        </video>
                      </div>
                    ))}
                    {(detailArticle.attachments as Attachment[]).filter(a => a.type?.startsWith("image/")).map(att => (
                      <div key={att.path + "-preview"} className="mt-3">
                        <a href={att.url} target="_blank" rel="noopener noreferrer">
                          <img src={att.url} alt={att.name} className="w-full rounded-lg border border-border/50 max-h-64 object-contain" />
                        </a>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex gap-2 pt-2 border-t border-border/50">
                  <Button variant="outline" size="sm" onClick={() => handleMarkHelpful(detailArticle.id)}>
                    <ThumbsUp className="ml-1 h-3.5 w-3.5" /> مفيد ({detailArticle.helpfulCount})
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => { setDetailArticle(null); openEdit(detailArticle) }}>
                    <Edit className="ml-1 h-3.5 w-3.5" /> تعديل
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => handleShareArticle(detailArticle)}>
                    <Share2 className="ml-1 h-3.5 w-3.5" /> مشاركة
                  </Button>
                </div>
              </div>
            )}
          </SheetContent>
        </Sheet>

        {/* Form Dialog - 2 Tabs */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col p-0 gap-0" dir="rtl">
            {/* Sticky Header */}
            <div className="px-6 pt-5 pb-3 border-b border-border/50 shrink-0">
              <DialogHeader>
                <DialogTitle className="dialog-header-brand"><BookOpen className="h-5 w-5" /><span>{editArticle ? "تعديل المقال" : "مقال جديد"}</span></DialogTitle>
              </DialogHeader>

              {/* Manual Tabs */}
              <div className="flex items-center gap-1 mt-4 p-1 rounded-xl bg-muted/60 backdrop-blur-sm border border-border/40">
                {formTabs.map((tab, idx) => {
                  const Icon = tab.icon
                  const isActive = formTab === tab.id
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setFormTab(tab.id)}
                      className={cn(
                        "relative flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200",
                        isActive
                          ? "bg-primary text-primary-foreground shadow-md"
                          : "text-muted-foreground hover:bg-background/60 hover:text-foreground"
                      )}
                    >
                      <Icon className={cn("h-4 w-4", isActive ? "text-primary-foreground" : "text-secondary")} />
                      <span>{tab.label}</span>
                      {isActive && (
                        <motion.div
                          layoutId="kb-tab-indicator"
                          className="absolute -bottom-1 right-1/4 left-1/4 h-0.5 rounded-full bg-secondary"
                          transition={{ type: "spring", bounce: 0.2, duration: 0.4 }}
                        />
                      )}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Scrollable Content */}
            <ScrollArea className="flex-1 min-h-0">
              <div className="px-6 py-4 space-y-4">
                <AnimatePresence mode="wait">
                  {formTab === "basic" && (
                    <motion.div
                      key="basic"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-4"
                    >
                      <div className="form-container">
                        <div className="section-title"><span className="section-number">1</span><span>البيانات الأساسية</span></div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div className="space-y-1.5 md:col-span-2">
                            <Label className="text-xs font-medium">العنوان *</Label>
                            <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} className="h-9 text-sm" placeholder="عنوان المقال التقني..." />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs font-medium">التصنيف</Label>
                            <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
                              <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                              <SelectContent>{categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs font-medium">الحالة</Label>
                            <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                              <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                              <SelectContent>{statusOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs font-medium">المؤلف</Label>
                            <Input value={form.author} onChange={e => setForm(f => ({ ...f, author: e.target.value }))} className="h-9 text-sm" />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs font-medium">تصنيف الجهاز</Label>
                            <Input value={form.deviceCategory} onChange={e => setForm(f => ({ ...f, deviceCategory: e.target.value }))} className="h-9 text-sm" placeholder="حاسب، طابعة، سيرفر..." />
                          </div>
                          <div className="space-y-1.5 md:col-span-2">
                            <Label className="text-xs font-medium">الوسوم (مفصولة بفاصلة)</Label>
                            <Input value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))} className="h-9 text-sm" placeholder="VPN، شبكات، حل..." />
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {formTab === "details" && (
                    <motion.div
                      key="details"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-4"
                    >
                      {/* Solution & Content */}
                      <div className="form-container gold">
                        <div className="flex items-center justify-between">
                          <div className="section-title"><span className="section-number gold">2</span><span>الحل والمحتوى</span></div>
                          <Button variant="outline" size="sm" onClick={handleAIFillForm} disabled={aiLoading || !form.title.trim()} className="h-7 text-xs">
                            {aiLoading ? <Loader2 className="h-3 w-3 ml-1 animate-spin" /> : <Sparkles className="h-3 w-3 ml-1" />}ملء ذكي
                          </Button>
                        </div>
                        <div className="space-y-3">
                          <div className="space-y-1.5">
                            <Label className="text-xs font-medium">ملخص الحل</Label>
                            <Textarea value={form.solutionSummary} onChange={e => setForm(f => ({ ...f, solutionSummary: e.target.value }))} rows={2} className="text-sm" placeholder="جملة مختصرة تصف الحل..." />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs font-medium">المحتوى التفصيلي (يدعم Markdown)</Label>
                            <Textarea value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} rows={8} className="text-sm font-mono" placeholder="## المشكلة&#10;...&#10;## خطوات الحل&#10;1. ..." />
                          </div>
                        </div>
                      </div>

                      {/* Attachments */}
                      <div className="form-container">
                        <div className="section-title"><span className="section-number">3</span><span>المرفقات</span></div>
                        <div
                          {...getRootProps()}
                          className={cn(
                            "border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors",
                            isDragActive ? "border-primary bg-primary/5" : "border-border/60 hover:border-primary/50 hover:bg-muted/30"
                          )}
                        >
                          <input {...getInputProps()} />
                          {uploading ? (
                            <div className="flex items-center justify-center gap-2">
                              <Loader2 className="h-5 w-5 animate-spin text-primary" />
                              <span className="text-sm text-muted-foreground">جاري الرفع...</span>
                            </div>
                          ) : (
                            <div className="space-y-1">
                              <Upload className="h-6 w-6 mx-auto text-muted-foreground" />
                              <p className="text-xs text-muted-foreground">اسحب الملفات هنا أو اضغط للاختيار</p>
                              <p className="text-[10px] text-muted-foreground">يدعم: صور، فيديو، PDF، Word، Excel وغيرها (حد أقصى 50 ميجابايت)</p>
                            </div>
                          )}
                        </div>
                        {formAttachments.length > 0 && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
                            {formAttachments.map(att => renderAttachment(att, true))}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </ScrollArea>

            {/* Sticky Footer */}
            <DialogFooter className="gap-2 px-6 py-3 border-t border-border/50 shrink-0">
              <Button variant="outline" onClick={() => setShowForm(false)}>إلغاء</Button>
              <Button onClick={handleSave} disabled={createArticle.isPending || updateArticle.isPending}>
                {(createArticle.isPending || updateArticle.isPending) && <Loader2 className="h-4 w-4 ml-1 animate-spin" />}
                {editArticle ? "تحديث" : "إنشاء"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <ConfirmDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)} title="حذف المقال" description="هل أنت متأكد من حذف هذا المقال؟ لا يمكن التراجع." onConfirm={() => { if (deleteId) deleteArticle.mutate(deleteId); setDeleteId(null) }} />
        <AIResultSheet open={showAiSheet} onOpenChange={setShowAiSheet} title={aiTitle} result={aiResult} loading={aiLoading} />
      </div>
    </Layout>
  )
}
