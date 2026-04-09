// cache-bust
import { useState, useMemo, useCallback, useEffect } from "react"
import { supabase } from "@/integrations/supabase/client"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Key, CreditCard, Plus, Search, RotateCcw, CheckCircle2, Clock, AlertTriangle,
  FileText, ArrowDown, Shield, UserCheck, ClipboardCheck, Archive, Send, Eye, Printer,
  Pencil, XCircle, Link2 as Link, User, Hash, Trash2, BarChart3, CalendarDays, Filter, TrendingUp} from "lucide-react"
import { PrintShareButtons, buildInfoGridHTML, buildTableHTML, buildSignaturesHTML, buildPrintHTML } from "@/components/PrintFormView"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { StatCard } from "@/components/StatCard"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"
import KeyCodingTab from "@/components/facilities/KeyCodingTab"
import { useKeyCardData, type KeyCardRequest, type DeliveryRecord, type ReturnRecord, type Approval, type KeyItem, type RequestStatus, type ReturnStatus, type DeliveryStatus, type UsageClassification, type RequestType, type FormNumber } from "@/hooks/useKeyCardData"
import AttachmentManager, { type AttachmentInfo } from "@/components/facilities/AttachmentManager"
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from "recharts"
const deliveryWorkflowSteps = [
  { key: "إعداد", label: "إعداد النموذج", role: "مسؤول المفاتيح/التشغيل", icon: FileText, color: "bg-warning" },
  { key: "مراجعة", label: "مراجعة", role: "مسؤول المرافق والخدمات", icon: Eye, color: "bg-warning" },
  { key: "اعتماد", label: "اعتماد", role: "مشرف الوحدة", icon: ClipboardCheck, color: "bg-success" },
  { key: "تسليم", label: "تسليم وتوقيع التعهد", role: "المستلم", icon: UserCheck, color: "bg-primary" },
  { key: "إقفال", label: "إقفال وأرشفة", role: "النظام", icon: Archive, color: "bg-success" },
]

const requestWorkflowSteps = [
  { key: "إعداد", label: "إعداد", role: "المنشئ", icon: FileText, color: "bg-warning" },
  { key: "مراجعة", label: "مراجعة", role: "مالك المبنى", icon: Eye, color: "bg-warning" },
  { key: "اعتماد", label: "اعتماد", role: "مشرف الوحدة", icon: ClipboardCheck, color: "bg-success" },
  { key: "تنفيذ", label: "تنفيذ", role: "التنفيذ", icon: Send, color: "bg-warning" },
  { key: "إقفال", label: "إقفال", role: "الأرشفة", icon: Archive, color: "bg-success" },
]

const returnWorkflowSteps = [
  { key: "طلب استرجاع", label: "طلب استرجاع", role: "الإدارة/HR", icon: RotateCcw, color: "bg-warning" },
  { key: "تسليم", label: "تسليم المفتاح/البطاقة", role: "الموظف", icon: Key, color: "bg-warning" },
  { key: "تحقق ومطابقة", label: "تحقق ومطابقة", role: "مسؤول التشغيل", icon: CheckCircle2, color: "bg-warning" },
  { key: "تحديث السجل", label: "تحديث سجل العهد", role: "سلسلة الإمداد/التشغيل", icon: ClipboardCheck, color: "bg-info" },
  { key: "اعتماد وإقفال", label: "اعتماد وإقفال", role: "المشرف", icon: Archive, color: "bg-success" },
]

const initialCommitments = [
  "أتعهد بالمحافظة على المفتاح/البطاقة وعدم تسليمها لأي شخص آخر",
  "أتعهد بإعادة المفتاح/البطاقة فوراً عند انتهاء الحاجة أو عند الطلب",
  "أتعهد بعدم نسخ المفتاح أو البطاقة بأي شكل من الأشكال",
  "أتعهد بالإبلاغ فوراً في حالة فقدان أو تلف المفتاح/البطاقة",
  "أتعهد بعدم استخدام المفتاح/البطاقة إلا للغرض المخصص لها",
  "أتحمل المسؤولية الكاملة عن أي سوء استخدام أو إهمال",
]

const initialConditions = [
  "لا يتم تسليم أي مفتاح/بطاقة إلا بعد اعتماد النموذج من المشرف المختص",
  "يجب تسجيل كل مفتاح/بطاقة في سجل العهد الرسمي قبل التسليم",
  "يحق للإدارة سحب المفتاح/البطاقة في أي وقت دون إبداء أسباب",
  "في حالة الفقدان يتحمل المستلم تكلفة الاستبدال وأي أضرار ناتجة",
  "لا يسمح بدخول المرافق خارج أوقات الدوام إلا بإذن مسبق",
  "يجب مراجعة سجل المفاتيح/البطاقات النشطة دورياً (كل 3 أشهر)",
  "الموظف المنتهية خدمته ملزم بتسليم جميع المفاتيح/البطاقات قبل إخلاء الطرف",
]

const initialViolations = [
  { action: "نسخ المفتاح/البطاقة", penalty: "إنذار كتابي + سحب فوري" },
  { action: "تسليم لشخص غير مصرح", penalty: "إنذار + إحالة للجنة التحقيق" },
  { action: "فقدان متكرر", penalty: "خصم تكلفة الاستبدال + إنذار نهائي" },
  { action: "دخول غير مصرح به", penalty: "إحالة فورية للجهات المختصة" },
]

const employeeDirectory = [
  { id: "10001", name: "مسعد السيد عبدالعزيز أحمد", administration: "إدارة الشؤون المالية والخدمات المساندة", department: "وحدة كفاءة الانفاق وإدارة المبنى", jobTitle: "مشرف وحدة كفاءة الانفاق وإدارة المبنى", phone: "" },
  { id: "10007", name: "عبدالرحمن محمد عبدالرحمن العجلان", administration: "إدارة تنمية الموارد المالية", department: "—", jobTitle: "مدير إدارة تنمية الموارد المالية", phone: "" },
  { id: "10122", name: "سيد لطفي عبدربه مهران", administration: "إدارة الشؤون المالية والخدمات المساندة", department: "السلامة وأعمال الصيانة الخفيفة", jobTitle: "فني السلامة وأعمال الصيانة الخفيفة", phone: "" },
  { id: "10133", name: "عبدالله محمد علي الذريان", administration: "إدارة تنمية الموارد المالية", department: "—", jobTitle: "مساعد مدير إدارة تنمية الموارد المالية", phone: "" },
  { id: "10170", name: "عبدالله أحمد ابراهيم القصير", administration: "إدارة الشؤون المالية والخدمات المساندة", department: "المرافق والخدمات التشغيلية", jobTitle: "مسؤول تشغيل المرافق والخدمات التشغيلية", phone: "" },
  { id: "10173", name: "محمد عبدالملك محمد المنصور", administration: "إدارة الأكاديميات", department: "—", jobTitle: "مشرف رياضي", phone: "" },
]

// ─── Workflow Visual Component ───
function WorkflowMap({ steps, currentStep }: { steps: typeof requestWorkflowSteps; currentStep: string }) {
  const currentIdx = steps.findIndex(s => s.key === currentStep)




  return (
    <div className="w-full overflow-x-auto py-3">
      <div className="flex items-center justify-center gap-0 min-w-fit mx-auto">
        {steps.map((step, i) => {
          const done = i <= currentIdx
          const active = i === currentIdx
          const Icon = step.icon
          return (
            <div key={step.key} className="flex items-center">
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: i * 0.06 }}
                className="flex flex-col items-center gap-1 min-w-[90px]"
              >
                <div className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap",
                  done ? (active ? "bg-primary text-primary-foreground shadow-md" : "bg-success/80 text-success-foreground") : "bg-muted text-muted-foreground"
                )}>
                  <Icon className="h-3.5 w-3.5" />
                  {step.label}
                </div>
                <span className="text-[10px] text-muted-foreground text-center leading-tight">{step.role}</span>
              </motion.div>
              {i < steps.length - 1 && (
                <div className={cn("w-6 h-[2px] mx-1 shrink-0", done ? "bg-primary" : "bg-muted-foreground/20")} />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Approvals Table Component ───
function ApprovalsTable({ approvals }: { approvals: Approval[] }) {
  const allStages = ["إعداد", "مراجعة", "اعتماد", "تنفيذ/إقفال"]
  return (
    <div className="border rounded-xl overflow-hidden">
      <div className="bg-muted/50 px-3 py-2 text-xs font-bold text-foreground">الاعتمادات والتواقيع</div>
      <Table>
        <TableHeader>
          <TableRow className="text-[11px]">
            <TableHead className="text-right">المرحلة</TableHead>
            <TableHead className="text-right">التوقيع</TableHead>
            <TableHead className="text-right">الاسم/الصفة</TableHead>
            <TableHead className="text-right">التاريخ</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {allStages.map(stage => {
            const a = approvals.find(ap => ap.stage === stage || (stage === "تنفيذ/إقفال" && (ap.stage === "تنفيذ" || ap.stage === "إقفال")))
            return (
              <TableRow key={stage} className="text-xs">
                <TableCell className="font-medium">{stage}</TableCell>
                <TableCell>{a?.signature ? <CheckCircle2 className="h-4 w-4 text-success" /> : <span className="text-muted-foreground">—</span>}</TableCell>
                <TableCell>{a ? `${a.name} / ${a.title}` : "—"}</TableCell>
                <TableCell className="font-mono text-[10px]">{a?.date || "__ / __ / __"}</TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}

// ─── Main Component ───
export default function KeyCardManagement() {
  const {
    requests, deliveries, returns, loading,
    addRequest, updateRequest,
    addDelivery, updateDelivery,
    addReturn, updateReturn,
    nextRequestId, nextDeliveryId, nextReturnId,
  } = useKeyCardData()

  // Editable commitments, conditions, violations
  const [commitments, setCommitments] = useState<string[]>(initialCommitments)
  const [conditions, setConditions] = useState<string[]>(initialConditions)
  const [violations, setViolations] = useState<{ action: string; penalty: string }[]>(initialViolations)
  const [newCommitment, setNewCommitment] = useState("")
  const [newCondition, setNewCondition] = useState("")
  const [newViolationAction, setNewViolationAction] = useState("")
  const [newViolationPenalty, setNewViolationPenalty] = useState("")
  const [editingCommitmentIdx, setEditingCommitmentIdx] = useState<number | null>(null)
  const [editingConditionIdx, setEditingConditionIdx] = useState<number | null>(null)
  const [editingViolationIdx, setEditingViolationIdx] = useState<number | null>(null)
  const [editText, setEditText] = useState("")
  const [editText2, setEditText2] = useState("")

  // Load commitments/conditions/violations from database
  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from('app_settings')
        .select('*')
        .eq('id', 'key_card_terms')
        .maybeSingle()
      if (data?.form_order) {
        const saved = data.form_order as any
        if (saved.commitments) setCommitments(saved.commitments)
        if (saved.conditions) setConditions(saved.conditions)
        if (saved.violations) setViolations(saved.violations)
      }
    }
    load()
  }, [])

  // Save commitments/conditions/violations to database
  const saveTerms = useCallback(async (c: string[], cond: string[], v: { action: string; penalty: string }[]) => {
    const payload = { commitments: c, conditions: cond, violations: v }
    await supabase
      .from('app_settings')
      .upsert({ id: 'key_card_terms', form_order: payload as any, updated_at: new Date().toISOString() })
  }, [])

  // Wrap setters to auto-save
  const updateCommitments = useCallback((val: string[]) => {
    setCommitments(val)
    saveTerms(val, conditions, violations)
  }, [conditions, violations, saveTerms])

  const updateConditions = useCallback((val: string[]) => {
    setConditions(val)
    saveTerms(commitments, val, violations)
  }, [commitments, violations, saveTerms])

  const updateViolations = useCallback((val: { action: string; penalty: string }[]) => {
    setViolations(val)
    saveTerms(commitments, conditions, val)
  }, [commitments, conditions, saveTerms])

  const [activeTab, setActiveTab] = useState("requests")
  const [showNewRequest, setShowNewRequest] = useState(false)
  const [showReturnForm, setShowReturnForm] = useState(false)
  const [showDeliveryForm, setShowDeliveryForm] = useState(false)
  const [viewRequest, setViewRequest] = useState<KeyCardRequest | null>(null)
  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [logStatusFilter, setLogStatusFilter] = useState("all")
  const [logTypeFilter, setLogTypeFilter] = useState("all")
  const [selectedDeliveryId, setSelectedDeliveryId] = useState("")
  const [standaloneDeliveryRequestId, setStandaloneDeliveryRequestId] = useState("")
  const [deliveryLinkedRequestId, setDeliveryLinkedRequestId] = useState("")
  const [deliverySourceMode, setDeliverySourceMode] = useState<"request" | "employee">("request")
  const [deliveryEmployeeId, setDeliveryEmployeeId] = useState("")
  const deliveryEmployee = employeeDirectory.find(e => e.id === deliveryEmployeeId) || null
  const [requestReasons, setRequestReasons] = useState([
    "إصدار جديد", "تجديد", "استبدال تالف", "استبدال مفقود", "صيانة دورية", "صيانة طارئة", "فعالية/مناسبة", "تدريب", "زيارة رسمية", "أخرى"
  ])
  const [customReason, setCustomReason] = useState("")
  const [selectedReason, setSelectedReason] = useState("")
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("")
  const selectedEmployee = employeeDirectory.find(e => e.id === selectedEmployeeId) || null
  const [reqClassification, setReqClassification] = useState<UsageClassification>("دائم")
  const [deliveryClassification, setDeliveryClassification] = useState<UsageClassification>("دائم")
  const [deliveryKeys, setDeliveryKeys] = useState<KeyItem[]>([{ id: "k1", keyNumber: "", facility: "", location: "", keyCount: 1, usageReason: "عمل" }])
  const [requestItems, setRequestItems] = useState<{ facility: string; location: string }[]>([{ facility: "", location: "" }])
  const [editDeliveryKeys, setEditDeliveryKeys] = useState<KeyItem[]>([])
  const addDeliveryKey = () => setDeliveryKeys(prev => [...prev, { id: `k${Date.now()}`, keyNumber: "", facility: "", location: "", keyCount: 1, usageReason: "عمل" }])
  const removeDeliveryKey = (id: string) => setDeliveryKeys(prev => prev.length > 1 ? prev.filter(k => k.id !== id) : prev)
  const updateDeliveryKeyItem = (id: string, field: keyof KeyItem, value: string | number) => setDeliveryKeys(prev => prev.map(k => k.id === id ? { ...k, [field]: value } : k))

  const [editDeliveryRecord, setEditDeliveryRecord] = useState<DeliveryRecord | null>(null)
  const [editSourceMode, setEditSourceMode] = useState<"current" | "employee">("current")
  const [editEmployeeId, setEditEmployeeId] = useState("")
  const editEmployee = employeeDirectory.find(e => e.id === editEmployeeId) || null
  const [cancelDeliveryRecord, setCancelDeliveryRecord] = useState<DeliveryRecord | null>(null)
  const [cancelReason, setCancelReason] = useState("")
  const [previewDelivery, setPreviewDelivery] = useState<DeliveryRecord | null>(null)
  const [viewDeliveryDetail, setViewDeliveryDetail] = useState<DeliveryRecord | null>(null)

  // Request actions state
  const [editRequest, setEditRequest] = useState<KeyCardRequest | null>(null)
  const [cancelRequest, setCancelRequest] = useState<KeyCardRequest | null>(null)
  const [cancelRequestReason, setCancelRequestReason] = useState("")

  // Return actions state
  const [viewReturnDetail, setViewReturnDetail] = useState<ReturnRecord | null>(null)
  const [editReturnRecord, setEditReturnRecord] = useState<ReturnRecord | null>(null)
  const [cancelReturnRecord, setCancelReturnRecord] = useState<ReturnRecord | null>(null)
  const [cancelReturnReason, setCancelReturnReason] = useState("")
  const [returnLinkedDeliveryId, setReturnLinkedDeliveryId] = useState("")

  // التنبيهات للتسليمات المؤقتة
  const tempDeliveryAlerts = useMemo(() => {
    const today = new Date()
    return deliveries
      .filter(d => d.usageClassification === "مؤقت" && d.endDate && d.status !== "إقفال")
      .map(d => {
        const end = new Date(d.endDate!)
        const diffDays = Math.ceil((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
        return { ...d, daysRemaining: diffDays }
      })
      .filter(d => d.daysRemaining <= 7)
      .sort((a, b) => a.daysRemaining - b.daysRemaining)
  }, [deliveries])

  // Delivery filters
  const [deliverySearch, setDeliverySearch] = useState("")
  const [deliveryFilterStatus, setDeliveryFilterStatus] = useState("all")

  // Return filters
  const [returnSearch, setReturnSearch] = useState("")
  const [returnFilterStatus, setReturnFilterStatus] = useState("all")

  const stats = useMemo(() => ({
    total: requests.length,
    pending: requests.filter(r => r.status === "إعداد" || r.status === "مراجعة").length,
    inProgress: requests.filter(r => r.status === "اعتماد" || r.status === "تنفيذ").length,
    completed: requests.filter(r => r.status === "إقفال").length,
    keys: requests.filter(r => r.type === "مفتاح").length,
    cards: requests.filter(r => r.type === "بطاقة دخول").length,
    returned: returns.filter(r => r.status === "اعتماد وإقفال").length,
    activeDeliveries: deliveries.filter(d => d.status !== "إقفال").length,
    totalDeliveries: deliveries.length,
  }), [requests, returns, deliveries])

  const filtered = useMemo(() => requests.filter(r => {
    const matchSearch = !search || r.requesterName.includes(search) || r.id.includes(search) || r.facility.includes(search) || r.subject.includes(search)
    const matchStatus = filterStatus === "all" || r.status === filterStatus
    return matchSearch && matchStatus
  }), [requests, search, filterStatus])

  const filteredDeliveries = useMemo(() => deliveries.filter(d => {
    const matchSearch = !deliverySearch || d.recipientName.includes(deliverySearch) || d.id.includes(deliverySearch) || d.facility.includes(deliverySearch) || d.keyNumber.includes(deliverySearch)
    const matchStatus = deliveryFilterStatus === "all" || d.status === deliveryFilterStatus
    return matchSearch && matchStatus
  }), [deliveries, deliverySearch, deliveryFilterStatus])

  const filteredReturns = useMemo(() => returns.filter(r => {
    const matchSearch = !returnSearch || r.employeeName.includes(returnSearch) || r.id.includes(returnSearch) || r.department.includes(returnSearch)
    const matchStatus = returnFilterStatus === "all" || r.status === returnFilterStatus
    return matchSearch && matchStatus
  }), [returns, returnSearch, returnFilterStatus])

  const statusColor = (s: string) => {
    switch (s) {
      case "إقفال": case "اعتماد وإقفال": return "bg-success/15 text-success"
      case "تنفيذ": case "تسليم": return "bg-primary/15 text-primary"
      case "اعتماد": case "تحقق ومطابقة": return "bg-info/15 text-info"
      case "مراجعة": case "تحديث السجل": return "bg-warning/15 text-warning"
      default: return "bg-muted text-muted-foreground"
    }
  }

  const advanceRequest = async (id: string) => {
    const r = requests.find(req => req.id === id)
    if (!r) return
    const steps: RequestStatus[] = ["إعداد", "مراجعة", "اعتماد", "تنفيذ", "إقفال"]
    const idx = steps.indexOf(r.status)
    if (idx >= steps.length - 1) return
    const nextStatus = steps[idx + 1]
    const newApproval: Approval = {
      stage: nextStatus, name: "المستخدم الحالي", title: requestWorkflowSteps[idx + 1].role,
      date: new Date().toISOString().split("T")[0], signature: true
    }
    await updateRequest(id, { status: nextStatus, approvals: [...r.approvals, newApproval] })
    toast.success("تم تقديم الطلب للمرحلة التالية")
  }

  const advanceReturn = async (id: string) => {
    const r = returns.find(ret => ret.id === id)
    if (!r) return
    const steps: ReturnStatus[] = ["طلب استرجاع", "تسليم", "تحقق ومطابقة", "تحديث السجل", "اعتماد وإقفال"]
    const idx = steps.indexOf(r.status)
    if (idx >= steps.length - 1) return
    await updateReturn(id, { status: steps[idx + 1] })
    toast.success("تم تقدم عملية الاسترجاع")
  }

  const handleNewRequest = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const type = fd.get("type") as RequestType
    const req: KeyCardRequest = {
      id: nextRequestId(),
      formNumber: type === "مفتاح" ? "A1" : "A2",
      type,
      date: new Date().toISOString().split("T")[0],
      subject: fd.get("subject") as string,
      details: fd.get("details") as string,
      requesterName: fd.get("requester") as string,
      employeeId: fd.get("employeeId") as string,
      administration: fd.get("administration") as string,
      department: fd.get("department") as string,
      facility: requestItems[0]?.facility || fd.get("facility") as string,
      location: requestItems[0]?.location || fd.get("location") as string,
      reason: fd.get("reason") as string,
      items: requestItems.length > 1 ? requestItems.map((item, i) => ({
        id: `ki${i}`, keyNumber: "", facility: item.facility, location: item.location, keyCount: 1, usageReason: fd.get("reason") as string
      })) : undefined,
      status: "إعداد",
      approvals: [{
        stage: "إعداد", name: fd.get("requester") as string, title: "مقدم الطلب",
        date: new Date().toISOString().split("T")[0], signature: true,
      }],
      commitments: commitments,
      commitmentAccepted: true,
      usageClassification: (fd.get("usageClassification") as UsageClassification) || "دائم",
      tempDurationDays: fd.get("usageClassification") === "مؤقت" ? parseInt(fd.get("tempDurationDays") as string) || undefined : undefined,
    }
    await addRequest(req)
    setShowNewRequest(false)
    setReqClassification("دائم")
    toast.success("تم تقديم الطلب بنجاح", { description: `${req.formNumber} - ${req.type}` })
  }

  const handleNewReturn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const linkedDel = deliveries.find(d => d.id === returnLinkedDeliveryId)
    const ret: ReturnRecord = {
      id: nextReturnId(),
      originalRequestId: linkedDel?.linkedRequestId || fd.get("originalRequest") as string || "",
      linkedDeliveryId: returnLinkedDeliveryId || undefined,
      employeeName: linkedDel?.recipientName || fd.get("employeeName") as string,
      employeeId: linkedDel?.recipientId || fd.get("employeeId") as string,
      department: linkedDel?.department || fd.get("department") as string,
      returnType: (linkedDel?.type === "بطاقة دخول" ? "بطاقة" : "مفتاح") as "مفتاح" | "بطاقة",
      numberOfItems: parseInt(fd.get("numberOfItems") as string) || (linkedDel?.items?.length || linkedDel?.keyCount || 1),
      returnReason: fd.get("returnReason") as string,
      returnDate: new Date().toISOString().split("T")[0],
      custodian: fd.get("custodian") as string,
      supervisorApproval: "",
      status: "طلب استرجاع",
      notes: fd.get("notes") as string,
    }
    await addReturn(ret)
    setShowReturnForm(false)
    setReturnLinkedDeliveryId("")
    toast.success("تم تقديم طلب الاسترجاع بنجاح")
  }

  const handleDelivery = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const keyNum = fd.get("keyNumber") as string
    const deliveredBy = fd.get("deliveredBy") as string
    await updateRequest(selectedDeliveryId, {
      keyNumber: keyNum,
      deliveredDate: new Date().toISOString().split("T")[0],
      deliveredBy,
    })
    setShowDeliveryForm(false)
    setSelectedDeliveryId("")
    toast.success("تم تسجيل التسليم بنجاح مع التعهدات")
  }

  const handleEditDeliverySubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!editDeliveryRecord) return
    const fd = new FormData(e.currentTarget)
    const editClassification = fd.get("editClassification") as UsageClassification || editDeliveryRecord.usageClassification
    const tempDays = fd.get("editTempDays") ? Number(fd.get("editTempDays")) : editDeliveryRecord.tempDurationDays
    const startDateVal = fd.get("editStartDate") as string || editDeliveryRecord.startDate
    const endDateVal = editClassification === "مؤقت" ? (fd.get("editEndDate") as string || editDeliveryRecord.endDate) : undefined
    const firstKey = editDeliveryKeys[0]
    const recipientName = editSourceMode === "employee" && editEmployee ? editEmployee.name : (fd.get("recipientName") as string || editDeliveryRecord.recipientName)
    const recipientId = editSourceMode === "employee" && editEmployee ? editEmployee.id : editDeliveryRecord.recipientId
    const administration = editSourceMode === "employee" && editEmployee ? editEmployee.administration : editDeliveryRecord.administration
    const department = editSourceMode === "employee" && editEmployee ? editEmployee.department : editDeliveryRecord.department
    const jobTitle = editSourceMode === "employee" && editEmployee ? editEmployee.jobTitle : editDeliveryRecord.jobTitle
    const phone = editSourceMode === "employee" && editEmployee ? (editEmployee.phone || editDeliveryRecord.phone) : editDeliveryRecord.phone

    await updateDelivery(editDeliveryRecord.id, {
      recipientName,
      recipientId,
      administration,
      department,
      jobTitle,
      phone,
      keyNumber: firstKey?.keyNumber || editDeliveryRecord.keyNumber,
      keyCount: firstKey?.keyCount || editDeliveryRecord.keyCount,
      facility: firstKey?.facility || editDeliveryRecord.facility,
      location: firstKey?.location || editDeliveryRecord.location,
      usageReason: firstKey?.usageReason || editDeliveryRecord.usageReason,
      usageClassification: editClassification,
      tempDurationDays: editClassification === "مؤقت" ? tempDays : undefined,
      startDate: startDateVal,
      endDate: endDateVal,
      specialConditions: fd.get("editSpecialConditions") as string || editDeliveryRecord.specialConditions,
      deliveredBy: fd.get("deliveredBy") as string || editDeliveryRecord.deliveredBy,
      items: editDeliveryKeys.length > 1 ? editDeliveryKeys : undefined,
    })
    setEditDeliveryRecord(null)
    setEditSourceMode("current")
    setEditEmployeeId("")
    toast.success("تم تعديل بيانات التسليم بنجاح")
  }

  const handleCancelDeliveryConfirm = async () => {
    if (!cancelDeliveryRecord || !cancelReason.trim()) {
      toast.error("يرجى ذكر سبب الإلغاء")
      return
    }
    await updateDelivery(cancelDeliveryRecord.id, {
      status: "إقفال" as DeliveryStatus,
      notes: `[ملغي] ${cancelReason}${cancelDeliveryRecord.notes ? ` — ${cancelDeliveryRecord.notes}` : ""}`,
    })
    setCancelDeliveryRecord(null)
    setCancelReason("")
    toast.success("تم إلغاء التسليم بنجاح")
  }

  const advanceDelivery = async (id: string) => {
    const d = deliveries.find(del => del.id === id)
    if (!d) return
    const steps: DeliveryStatus[] = ["إعداد", "مراجعة", "اعتماد", "تسليم", "إقفال"]
    const idx = steps.indexOf(d.status)
    if (idx >= steps.length - 1) return
    const nextStatus = steps[idx + 1]
    const stageLabels: Record<string, { name: string; title: string }> = {
      "مراجعة": { name: "عبدالله أحمد ابراهيم القصير", title: "مسؤول تشغيل المرافق والخدمات التشغيلية" },
      "اعتماد": { name: "مسعد السيد عبدالعزيز أحمد", title: "مشرف وحدة كفاءة الانفاق وإدارة المبنى" },
      "تسليم": { name: d.recipientName, title: "المستلم" },
      "إقفال": { name: "النظام", title: "أرشفة تلقائية" },
    }
    const auto = stageLabels[nextStatus] || { name: "المستخدم", title: "—" }
    const newApproval: Approval = {
      stage: nextStatus, name: auto.name, title: auto.title,
      date: new Date().toISOString().split("T")[0], signature: true
    }
    const accepted = nextStatus === "تسليم" || nextStatus === "إقفال" ? true : d.commitmentAccepted
    await updateDelivery(id, {
      status: nextStatus,
      commitmentAccepted: accepted,
      approvals: [...d.approvals, newApproval],
    })
    toast.success("تم تقديم النموذج للمرحلة التالية")
  }

  const deliveryNextAction = (status: DeliveryStatus) => {
    switch (status) {
      case "إعداد": return "تقديم للمراجعة"
      case "مراجعة": return "اعتماد"
      case "اعتماد": return "تسليم للمستلم"
      case "تسليم": return "إقفال وأرشفة"
      default: return null
    }
  }

  const handleNewDelivery = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const linkedReq = deliverySourceMode === "request" ? requests.find(r => r.id === deliveryLinkedRequestId) : null
    const empDirect = deliverySourceMode === "employee" ? deliveryEmployee : null

    if (!linkedReq && !empDirect) {
      toast.error("يرجى اختيار طلب معتمد أو موظف من الدليل")
      return
    }

    const firstKey = deliveryKeys[0]
    const newDel: DeliveryRecord = {
      id: nextDeliveryId(),
      linkedRequestId: linkedReq?.id || undefined,
      type: linkedReq?.type || fd.get("type") as RequestType || "مفتاح",
      date: new Date().toISOString().split("T")[0],
      recipientName: linkedReq?.requesterName || empDirect?.name || "",
      recipientId: linkedReq?.employeeId || empDirect?.id || "",
      administration: linkedReq?.administration || empDirect?.administration || "",
      department: linkedReq?.department || empDirect?.department || "",
      jobTitle: linkedReq ? (fd.get("jobTitle") as string || "—") : (empDirect?.jobTitle || "—"),
      phone: linkedReq ? (fd.get("phone") as string || "—") : (empDirect?.phone || "—"),
      facility: firstKey.facility || linkedReq?.facility || "",
      location: firstKey.location || linkedReq?.location || "",
      keyNumber: firstKey.keyNumber,
      keyCount: firstKey.keyCount || 1,
      usageReason: firstKey.usageReason || "عمل",
      usageClassification: (fd.get("deliveryClassification") as UsageClassification) || "دائم",
      tempDurationDays: fd.get("deliveryClassification") === "مؤقت" ? parseInt(fd.get("deliveryTempDays") as string) || undefined : undefined,
      startDate: fd.get("startDate") as string,
      endDate: (fd.get("deliveryClassification") === "مؤقت") ? (fd.get("endDate") as string) : undefined,
      specialConditions: fd.get("specialConditions") as string,
      conditions: [],
      deliveredBy: fd.get("deliveredBy") as string,
      commitmentAccepted: false,
      status: "إعداد",
      approvals: [{
        stage: "إعداد", name: fd.get("deliveredBy") as string || "المُعِد",
        title: "مسؤول المفاتيح/التشغيل", date: new Date().toISOString().split("T")[0], signature: true
      }],
      items: deliveryKeys.length > 1 ? deliveryKeys : undefined,
    }
    await addDelivery(newDel)
    setShowDeliveryForm(false)
    setDeliveryLinkedRequestId("")
    setDeliveryEmployeeId("")
    setDeliverySourceMode("request")
    setDeliveryClassification("دائم")
    setDeliveryKeys([{ id: "k1", keyNumber: "", facility: "", location: "", keyCount: 1, usageReason: "عمل" }])
    toast.success("تم إنشاء نموذج التسليم بنجاح — يمكن تقديمه للمراجعة")
  }

  // توليد محتوى الطباعة لنموذج تسليم
  const getDeliveryPrintContent = (d: DeliveryRecord) => {
    const allKeys = d.items && d.items.length > 0 ? d.items : [{ id: "1", keyNumber: d.keyNumber, facility: d.facility, location: d.location, keyCount: d.keyCount, usageReason: d.usageReason }]
    const keysTableHTML = `<div class="section"><h3 class="section-title">المفاتيح/البطاقات المسلّمة</h3>
      <table style="width:100%;border-collapse:collapse;font-size:11px;margin-top:6px">
        <thead><tr style="background:#f1f5f9">
          <th style="border:1px solid #e2e8f0;padding:4px 8px;text-align:right">#</th>
          <th style="border:1px solid #e2e8f0;padding:4px 8px;text-align:right">رقم المفتاح</th>
          <th style="border:1px solid #e2e8f0;padding:4px 8px;text-align:right">المرفق</th>
          <th style="border:1px solid #e2e8f0;padding:4px 8px;text-align:right">الموقع</th>
          <th style="border:1px solid #e2e8f0;padding:4px 8px;text-align:right">العدد</th>
          <th style="border:1px solid #e2e8f0;padding:4px 8px;text-align:right">السبب</th>
        </tr></thead>
        <tbody>${allKeys.map((item, idx) => `<tr>
          <td style="border:1px solid #e2e8f0;padding:4px 8px">${idx + 1}</td>
          <td style="border:1px solid #e2e8f0;padding:4px 8px;font-family:monospace;font-weight:700">${item.keyNumber}</td>
          <td style="border:1px solid #e2e8f0;padding:4px 8px">${item.facility}</td>
          <td style="border:1px solid #e2e8f0;padding:4px 8px">${item.location}</td>
          <td style="border:1px solid #e2e8f0;padding:4px 8px">${item.keyCount}</td>
          <td style="border:1px solid #e2e8f0;padding:4px 8px">${item.usageReason}</td>
        </tr>`).join("")}</tbody>
      </table></div>`
    return buildInfoGridHTML([
      { label: "رقم النموذج", value: d.id },
      { label: "النوع", value: d.type },
      { label: "التاريخ", value: d.date },
      { label: "المستلم", value: d.recipientName },
      { label: "الرقم الوظيفي", value: d.recipientId },
      { label: "الإدارة", value: d.administration },
      { label: "القسم", value: d.department },
      { label: "المسلّم", value: d.deliveredBy || "—" },
      { label: "بداية الاستخدام", value: d.startDate ? new Date(d.startDate).toLocaleDateString("ar-SA", { year: "numeric", month: "short", day: "numeric" }) : "—" },
      { label: "التعهد", value: d.commitmentAccepted ? "تم التعهد ✓" : "لم يتعهد" },
      { label: "نوع الاستخدام", value: d.usageClassification },
      { label: "الحالة", value: d.status },
    ]) + keysTableHTML +
    `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">` +
    `<div class="section"><h3 class="section-title">تعهدات المستلم</h3><ol style="padding-right:18px;font-size:10.5px;line-height:1.7;margin:0">` +
    commitments.map(c => `<li>${c}</li>`).join("") + `</ol></div>` +
    `<div class="section"><h3 class="section-title">الاشتراطات والضوابط</h3><ol style="padding-right:18px;font-size:10.5px;line-height:1.7;margin:0">` +
    conditions.map(c => `<li>${c}</li>`).join("") + `</ol></div></div>` +
    `<div class="section" style="border:1.5px solid #5a8a32;border-radius:8px;padding:10px 12px;margin-top:10px">
      <h3 class="section-title" style="margin-bottom:6px;font-size:12px">إقرار الاستلام والتعهد</h3>
      <p style="font-size:11px;line-height:1.6;background:#f8fafc;padding:8px;border-radius:6px;margin-bottom:6px">
        أقر أنا الموقع أدناه <strong style="color:#5a8a32">${d.recipientName}</strong> بالرقم الوظيفي <strong style="font-family:monospace">${d.recipientId}</strong> باستلام ${allKeys.length > 1 ? `عدد (${allKeys.length}) مفاتيح/بطاقات` : `${d.type === "مفتاح" ? "المفتاح" : "بطاقة الدخول"} رقم <strong style="font-family:monospace;color:#5a8a32">${d.keyNumber}</strong>`} الموضحة أعلاه، وأتعهد بالالتزام بجميع الاشتراطات والتعهدات المذكورة أعلاه وأتحمل كامل المسؤولية.
      </p>
      ${d.commitmentAccepted ? '<p style="font-size:10px;color:#166534;background:#dcfce7;padding:3px 8px;border-radius:4px;display:inline-block;font-weight:700">✓ تم الإقرار والموافقة</p>' : '<p style="font-size:10px;color:#991b1b;background:#fee2e2;padding:3px 8px;border-radius:4px;display:inline-block;font-weight:700">✗ لم يتم الإقرار بعد</p>'}
      <div style="display:flex;align-items:flex-end;gap:14px;margin-top:10px">
        <div style="border:1px dashed #94a3b8;border-radius:6px;padding:8px;text-align:center;flex:1">
          <p style="font-size:10px;font-weight:700;color:#64748b">توقيع المستلم</p>
          <div style="height:24px"></div>
          <div style="border-top:1px solid #94a3b8;padding-top:3px">
            <p style="font-size:9px;color:#94a3b8">${d.recipientName}</p>
          </div>
        </div>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-top:12px">
      <div style="border:1px dashed #94a3b8;border-radius:6px;padding:8px;text-align:center">
        <p style="font-size:10px;font-weight:700;color:#64748b">المُسلّم</p>
        <div style="height:24px"></div>
        <div style="border-top:1px solid #94a3b8;padding-top:3px">
          <p style="font-size:9px;color:#94a3b8">${d.deliveredBy || "—"}</p>
        </div>
      </div>
      <div style="border:1px dashed #94a3b8;border-radius:6px;padding:8px;text-align:center">
        <p style="font-size:10px;font-weight:700;color:#64748b">المراجع</p>
        <div style="height:24px"></div>
        <div style="border-top:1px solid #94a3b8;padding-top:3px">
          <p style="font-size:9px;color:#94a3b8">${(d.approvals.find(a => a.stage === "مراجعة")?.name) || "—"}</p>
          <p style="font-size:8px;color:#b0b8c4">${(d.approvals.find(a => a.stage === "مراجعة")?.title) || ""}</p>
        </div>
      </div>
      <div style="border:1px dashed #94a3b8;border-radius:6px;padding:8px;text-align:center">
        <p style="font-size:10px;font-weight:700;color:#64748b">المعتمد</p>
        <div style="height:24px"></div>
        <div style="border-top:1px solid #94a3b8;padding-top:3px">
          <p style="font-size:9px;color:#94a3b8">${(d.approvals.find(a => a.stage === "اعتماد")?.name) || "—"}</p>
          <p style="font-size:8px;color:#b0b8c4">${(d.approvals.find(a => a.stage === "اعتماد")?.title) || ""}</p>
        </div>
      </div>
    </div>`
  }

  // طباعة مباشرة لنموذج تسليم
  const handleDirectPrint = useCallback((d: DeliveryRecord) => {
    const html = buildPrintHTML(`نموذج تسليم ${d.type}`, d.id, getDeliveryPrintContent(d))
    const win = window.open("", "_blank", "width=900,height=700")
    if (!win) { toast.error("يرجى السماح بالنوافذ المنبثقة"); return }
    win.document.write(html)
    win.document.close()
    setTimeout(() => win.print(), 500)
  }, [])

  // توليد محتوى الطباعة لنموذج طلب
  const getRequestPrintContent = (r: KeyCardRequest) => {
    const itemsHTML = r.items && r.items.length > 1 ? `<div class="section"><h3 class="section-title">المواقع المطلوبة</h3>
      <table style="width:100%;border-collapse:collapse;font-size:10px;margin-top:6px">
        <thead><tr style="background:#f1f5f9">
          <th style="border:1px solid #e2e8f0;padding:4px;text-align:right">#</th>
          <th style="border:1px solid #e2e8f0;padding:4px;text-align:right">المرفق</th>
          <th style="border:1px solid #e2e8f0;padding:4px;text-align:right">الموقع</th>
        </tr></thead>
        <tbody>${r.items.map((item, idx) => `<tr>
          <td style="border:1px solid #e2e8f0;padding:4px">${idx + 1}</td>
          <td style="border:1px solid #e2e8f0;padding:4px">${item.facility}</td>
          <td style="border:1px solid #e2e8f0;padding:4px">${item.location}</td>
        </tr>`).join("")}</tbody>
      </table></div>` : ""
    return buildInfoGridHTML([
      { label: "رقم الطلب", value: r.id },
      { label: "رقم النموذج", value: r.formNumber },
      { label: "النوع", value: r.type },
      { label: "التاريخ", value: r.date },
      { label: "الموضوع", value: r.subject },
      { label: "مقدم الطلب", value: r.requesterName },
      { label: "الرقم الوظيفي", value: r.employeeId },
      { label: "الإدارة", value: r.administration },
      { label: "القسم", value: r.department },
      { label: "المرفق", value: r.facility },
      { label: "الموقع", value: r.location },
      { label: "السبب", value: r.reason || "—" },
      { label: "التصنيف", value: r.usageClassification },
      { label: "الحالة", value: r.status },
    ]) + itemsHTML +
    (r.details ? `<div class="section"><h3 class="section-title">التفاصيل</h3><p style="font-size:10px">${r.details}</p></div>` : "") +
    `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">` +
    `<div class="section"><h3 class="section-title">تعهدات المستلم</h3><ol style="padding-right:16px;font-size:10px;line-height:1.7;margin:0">` +
    commitments.map(c => `<li>${c}</li>`).join("") + `</ol></div>` +
    `<div class="section"><h3 class="section-title">الاشتراطات والضوابط</h3><ol style="padding-right:16px;font-size:10px;line-height:1.7;margin:0">` +
    conditions.map(c => `<li>${c}</li>`).join("") + `</ol></div></div>` +
    buildSignaturesHTML(["إعداد", "مراجعة", "اعتماد", "تنفيذ/إقفال"])
  }

  const handleDirectPrintRequest = useCallback((r: KeyCardRequest) => {
    const html = buildPrintHTML(`طلب ${r.type} — ${r.formNumber}`, r.id, getRequestPrintContent(r))
    const win = window.open("", "_blank", "width=900,height=700")
    if (!win) { toast.error("يرجى السماح بالنوافذ المنبثقة"); return }
    win.document.write(html)
    win.document.close()
    setTimeout(() => win.print(), 500)
  }, [])

  // توليد محتوى الطباعة لنموذج استرجاع
  const getReturnPrintContent = (r: ReturnRecord) => {
    return buildInfoGridHTML([
      { label: "رقم الطلب", value: r.id },
      { label: "نوع الاسترجاع", value: r.returnType },
      { label: "تاريخ الاسترجاع", value: r.returnDate },
      { label: "اسم الموظف", value: r.employeeName },
      { label: "الرقم الوظيفي", value: r.employeeId },
      { label: "الجهة", value: r.department },
      { label: "عدد القطع", value: String(r.numberOfItems) },
      { label: "رقم الطلب الأصلي", value: r.originalRequestId || "—" },
      { label: "سبب الاسترجاع", value: r.returnReason },
      { label: "مستلم العهدة", value: r.custodian },
      { label: "الحالة", value: r.status },
    ]) + (r.notes ? `<div class="section"><h3 class="section-title">ملاحظات</h3><p style="font-size:10px">${r.notes}</p></div>` : "")
  }

  const handleDirectPrintReturn = useCallback((r: ReturnRecord) => {
    const html = buildPrintHTML(`نموذج استرجاع ${r.returnType}`, r.id, getReturnPrintContent(r))
    const win = window.open("", "_blank", "width=900,height=700")
    if (!win) { toast.error("يرجى السماح بالنوافذ المنبثقة"); return }
    win.document.write(html)
    win.document.close()
    setTimeout(() => win.print(), 500)
  }, [])

  // Cancel request
  const handleCancelRequestConfirm = async () => {
    if (!cancelRequest || !cancelRequestReason.trim()) { toast.error("يرجى ذكر سبب الإلغاء"); return }
    await updateRequest(cancelRequest.id, {
      status: "إقفال" as RequestStatus,
      notes: `[ملغي] ${cancelRequestReason}`,
    })
    setCancelRequest(null)
    setCancelRequestReason("")
    toast.success("تم إلغاء الطلب بنجاح")
  }

  // Cancel return
  const handleCancelReturnConfirm = async () => {
    if (!cancelReturnRecord || !cancelReturnReason.trim()) { toast.error("يرجى ذكر سبب الإلغاء"); return }
    await updateReturn(cancelReturnRecord.id, {
      status: "اعتماد وإقفال" as ReturnStatus,
      notes: `[ملغي] ${cancelReturnReason}${cancelReturnRecord.notes ? ` — ${cancelReturnRecord.notes}` : ""}`,
    })
    setCancelReturnRecord(null)
    setCancelReturnReason("")
    toast.success("تم إلغاء طلب الاسترجاع بنجاح")
  }

  // Edit request submit
  const handleEditRequestSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!editRequest) return
    const fd = new FormData(e.currentTarget)
    await updateRequest(editRequest.id, {
      subject: fd.get("subject") as string || editRequest.subject,
      details: fd.get("details") as string || editRequest.details,
      facility: fd.get("facility") as string || editRequest.facility,
      location: fd.get("location") as string || editRequest.location,
      reason: fd.get("reason") as string || editRequest.reason,
    })
    setEditRequest(null)
    toast.success("تم تعديل الطلب بنجاح")
  }

  // Edit return submit
  const handleEditReturnSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!editReturnRecord) return
    const fd = new FormData(e.currentTarget)
    await updateReturn(editReturnRecord.id, {
      returnReason: fd.get("returnReason") as string || editReturnRecord.returnReason,
      numberOfItems: parseInt(fd.get("numberOfItems") as string) || editReturnRecord.numberOfItems,
      custodian: fd.get("custodian") as string || editReturnRecord.custodian,
      notes: fd.get("notes") as string,
    })
    setEditReturnRecord(null)
    toast.success("تم تعديل طلب الاسترجاع بنجاح")
  }

  const eligibleForDelivery = requests.filter(r => (r.status === "تنفيذ" || r.status === "اعتماد") && !r.keyNumber)

  const nextAction = (status: RequestStatus) => {
    switch (status) {
      case "إعداد": return "تقديم للمراجعة"
      case "مراجعة": return "اعتماد"
      case "اعتماد": return "تنفيذ"
      case "تنفيذ": return "إقفال"
      default: return null
    }
  }

  if (loading) {
    return (
      <Layout title="إدارة المفاتيح والبطاقات" subtitle="جاري تحميل البيانات...">
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      </Layout>
    )
  }

  return (
    <Layout title="إدارة المفاتيح والبطاقات" subtitle="نماذج طلب المفتاح (A1) وبطاقة الدخول (A2) والاسترجاع (A3) مع التسليم والتعهدات">
      <div className="space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <StatCard title="إجمالي الطلبات" value={stats.total} icon={FileText} variant="blue" />
          <StatCard title="قيد المعالجة" value={stats.pending + stats.inProgress} icon={Clock} variant="yellow"
            subStats={[{ label: "انتظار", value: stats.pending }, { label: "تنفيذ", value: stats.inProgress }]} />
          <StatCard title="عهد نشطة" value={stats.activeDeliveries} icon={Key} variant="peach"
            trend={stats.activeDeliveries > 0 ? { value: `${stats.keys} مفتاح · ${stats.cards} بطاقة`, isPositive: false } : undefined} />
          <StatCard title="مكتملة / مسترجعة" value={stats.completed + stats.returned} icon={CheckCircle2} variant="green"
            subStats={[{ label: "مكتملة", value: stats.completed }, { label: "مسترجعة", value: stats.returned }]} />
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
          <TabsList className="bg-muted/50 p-1 rounded-xl flex-wrap h-auto">
            <TabsTrigger value="requests" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-4 text-sm">
              <Key className="h-4 w-4 ml-1" /> طلبات (A1/A2)
            </TabsTrigger>
            <TabsTrigger value="delivery" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-4 text-sm">
              <UserCheck className="h-4 w-4 ml-1" /> نموذج التسليم
            </TabsTrigger>
            <TabsTrigger value="returns" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-4 text-sm">
              <RotateCcw className="h-4 w-4 ml-1" /> استرجاع (A3)
            </TabsTrigger>
            <TabsTrigger value="movement-log" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-4 text-sm">
              <ArrowDown className="h-4 w-4 ml-1" /> سجل الحركة
            </TabsTrigger>
            <TabsTrigger value="coding" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-4 text-sm">
              <Hash className="h-4 w-4 ml-1" /> الترميز والتكويد
            </TabsTrigger>
            <TabsTrigger value="commitments" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-4 text-sm">
              <Shield className="h-4 w-4 ml-1" /> الاشتراطات والتعهدات
            </TabsTrigger>
            <TabsTrigger value="dashboard" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-4 text-sm">
              <BarChart3 className="h-4 w-4 ml-1" /> لوحة الإحصائيات
            </TabsTrigger>
          </TabsList>

          {/* ── Tab: Requests A1/A2 ── */}
          <TabsContent value="requests" className="space-y-4">
            <div className="flex flex-wrap gap-3 items-center justify-between">
              <div className="flex gap-2 items-center">
                <div className="relative w-56">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="بحث..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
                </div>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">الكل</SelectItem>
                    <SelectItem value="إعداد">إعداد</SelectItem>
                    <SelectItem value="مراجعة">مراجعة</SelectItem>
                    <SelectItem value="اعتماد">اعتماد</SelectItem>
                    <SelectItem value="تنفيذ">تنفيذ</SelectItem>
                    <SelectItem value="إقفال">مكتمل</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={() => setShowNewRequest(true)}>
                <Plus className="h-4 w-4 ml-1" /> طلب جديد (A1/A2)
              </Button>
            </div>

            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="text-xs">
                      <TableHead className="text-right">الرقم</TableHead>
                      <TableHead className="text-right">النموذج</TableHead>
                      <TableHead className="text-right">الموضوع</TableHead>
                      <TableHead className="text-right">مقدم الطلب</TableHead>
                      <TableHead className="text-right">المرفق</TableHead>
                      <TableHead className="text-right">التاريخ</TableHead>
                      <TableHead className="text-right">المرحلة</TableHead>
                      <TableHead className="text-right">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map(r => (
                      <TableRow key={r.id} className="group hover:bg-muted/30 cursor-pointer" onClick={() => setViewRequest(r)}>
                        <TableCell className="font-mono text-primary text-xs">{r.id}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={cn("text-[10px]", r.formNumber === "A1" ? "border-warning text-warning" : "border-info text-info")}>
                            {r.formNumber} — {r.type}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm font-medium max-w-[180px] truncate">{r.subject}</TableCell>
                        <TableCell>
                          <div className="text-sm">{r.requesterName}</div>
                          <div className="text-[10px] text-muted-foreground">{r.department} · {r.employeeId}</div>
                        </TableCell>
                        <TableCell className="text-xs">{r.facility}</TableCell>
                        <TableCell className="text-xs font-mono">{r.date}</TableCell>
                        <TableCell>
                          <Badge className={cn("text-[10px]", statusColor(r.status))}>{r.status}</Badge>
                        </TableCell>
                        <TableCell onClick={e => e.stopPropagation()}>
                          <div className="grid grid-flow-col auto-cols-max items-center gap-1">
                            {nextAction(r.status) && (
                              <Button size="sm" variant="outline" className="h-7 text-[10px]" onClick={() => advanceRequest(r.id)}>
                                {nextAction(r.status)}
                              </Button>
                            )}
                            {r.status === "تنفيذ" && !r.keyNumber && (
                              <Button size="sm" className="h-7 text-[10px]" onClick={() => { setSelectedDeliveryId(r.id); setShowDeliveryForm(true); setActiveTab("delivery") }}>
                                تسليم
                              </Button>
                            )}
                            {r.status === "إقفال" && (
                              <span className="text-[10px] text-success flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> مكتمل</span>
                            )}
                            <RowActionsMenu
                              onView={() => setViewRequest(r)}
                              onEdit={() => setEditRequest(r)}
                              onPrint={() => handleDirectPrintRequest(r)}
                              onDelete={() => setCancelRequest(r)}
                              printConfig={{
                                title: `طلب ${r.type} — ${r.formNumber}`,
                                formCode: r.id,
                                getContentHTML: () => getRequestPrintContent(r)
                              }}
                            />
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {filtered.length === 0 && (
                      <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">لا توجد طلبات مطابقة</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── Tab: Returns A3 ── */}
          <TabsContent value="returns" className="space-y-4">
            <div className="flex flex-wrap gap-3 items-center justify-between">
              <div className="flex gap-2 items-center">
                <div className="relative w-56">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="بحث بالاسم أو الرقم..." value={returnSearch} onChange={e => setReturnSearch(e.target.value)} className="pr-9" />
                </div>
                <Select value={returnFilterStatus} onValueChange={setReturnFilterStatus}>
                  <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل الحالات</SelectItem>
                    <SelectItem value="طلب استرجاع">طلب استرجاع</SelectItem>
                    <SelectItem value="تسليم">تسليم</SelectItem>
                    <SelectItem value="تحقق ومطابقة">تحقق ومطابقة</SelectItem>
                    <SelectItem value="تحديث السجل">تحديث السجل</SelectItem>
                    <SelectItem value="اعتماد وإقفال">مكتمل</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={() => setShowReturnForm(true)}>
                <Plus className="h-4 w-4 ml-1" /> طلب استرجاع (A3)
              </Button>
            </div>

            {/* تنبيهات التسليمات المؤقتة */}
            {tempDeliveryAlerts.length > 0 && (
              <Card className="border-warning/50 bg-warning/5">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm grid grid-flow-col auto-cols-max items-center gap-1.5">
                    <AlertTriangle className="h-4 w-4 text-warning" />
                    تنبيهات التسليمات محددة المدة ({tempDeliveryAlerts.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {tempDeliveryAlerts.map(d => (
                    <div key={d.id} className={cn(
                      "rounded-lg px-3 py-2 text-xs grid grid-cols-[1fr_auto] items-center gap-2 border",
                      d.daysRemaining <= 0 ? "bg-destructive/10 border-destructive/30" :
                      d.daysRemaining <= 3 ? "bg-warning/10 border-warning/30" :
                      "bg-info/10 border-info/30"
                    )}>
                      <div>
                        <div className="font-bold">{d.recipientName} — <span className="font-mono">{d.id}</span></div>
                        <div className="text-muted-foreground">{d.facility} · {d.location} · {d.type}</div>
                      </div>
                      <div className="text-center">
                        {d.daysRemaining <= 0 ? (
                          <Badge variant="destructive" className="text-[10px]">متأخر {Math.abs(d.daysRemaining)} يوم</Badge>
                        ) : (
                          <Badge variant="outline" className={cn("text-[10px]", d.daysRemaining <= 3 ? "border-warning text-warning" : "border-info text-info")}>
                            متبقي {d.daysRemaining} يوم
                          </Badge>
                        )}
                        <Button size="sm" variant="outline" className="h-6 text-[10px] mt-1" onClick={() => { setReturnLinkedDeliveryId(d.id); setShowReturnForm(true) }}>
                          استرجاع
                        </Button>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">خريطة تدفق الاسترجاع (A3)</CardTitle></CardHeader>
              <CardContent>
                <div className="flex justify-center">
                  <WorkflowMap steps={returnWorkflowSteps} currentStep={returns[0]?.status || "طلب استرجاع"} />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="text-xs">
                      <TableHead className="text-right">م</TableHead>
                      <TableHead className="text-right">الحقل</TableHead>
                      <TableHead className="text-right">القيمة</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                      <TableHead className="text-right">إجراء</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredReturns.map(r => (
                      <TableRow key={r.id}>
                        <TableCell className="font-mono text-primary text-xs">{r.id}</TableCell>
                        <TableCell className="text-sm">
                          <div>{r.employeeName} — {r.employeeId}</div>
                          <div className="text-[10px] text-muted-foreground">{r.department} · {r.returnType} × {r.numberOfItems}</div>
                          {r.linkedDeliveryId && <div className="text-[10px] text-info font-mono">مرتبط بتسليم: {r.linkedDeliveryId}</div>}
                        </TableCell>
                        <TableCell className="text-xs">
                          <div>السبب: {r.returnReason}</div>
                          <div className="text-muted-foreground">التاريخ: {r.returnDate} · مستلم: {r.custodian}</div>
                        </TableCell>
                        <TableCell><Badge className={cn("text-[10px]", statusColor(r.status))}>{r.status}</Badge></TableCell>
                        <TableCell>
                          <div className="grid grid-flow-col auto-cols-max items-center gap-1">
                            {r.status !== "اعتماد وإقفال" ? (
                              <Button size="sm" variant="outline" className="h-7 text-[10px]" onClick={() => advanceReturn(r.id)}>
                                المرحلة التالية
                              </Button>
                            ) : <span className="text-[10px] text-success">✓ مكتمل</span>}
                            <RowActionsMenu
                              onView={() => setViewReturnDetail(r)}
                              onEdit={() => setEditReturnRecord(r)}
                              onPrint={() => handleDirectPrintReturn(r)}
                              onDelete={() => setCancelReturnRecord(r)}
                              printConfig={{
                                title: `نموذج استرجاع ${r.returnType}`,
                                formCode: r.id,
                                getContentHTML: () => getReturnPrintContent(r)
                              }}
                            />
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {filteredReturns.length === 0 && (
                      <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-8">لا توجد طلبات استرجاع</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── Tab: Delivery (Register + New Form Button) ── */}
          <TabsContent value="delivery" className="space-y-4" dir="rtl">
            <div className="flex flex-wrap gap-3 items-center justify-between">
              <div className="flex gap-2 items-center">
                <div className="relative w-56">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="بحث بالاسم أو الرقم..." value={deliverySearch} onChange={e => setDeliverySearch(e.target.value)} className="pr-9" />
                </div>
                <Select value={deliveryFilterStatus} onValueChange={setDeliveryFilterStatus}>
                  <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل الحالات</SelectItem>
                    <SelectItem value="إعداد">إعداد</SelectItem>
                    <SelectItem value="مراجعة">مراجعة</SelectItem>
                    <SelectItem value="اعتماد">اعتماد</SelectItem>
                    <SelectItem value="تسليم">تسليم</SelectItem>
                    <SelectItem value="إقفال">مكتمل</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={() => setShowDeliveryForm(true)}>
                <Plus className="h-4 w-4 ml-1" /> نموذج تسليم جديد
              </Button>
            </div>

            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">خريطة تدفق عملية التسليم</CardTitle></CardHeader>
              <CardContent>
                <WorkflowMap steps={deliveryWorkflowSteps} currentStep={deliveries[0]?.status || "إعداد"} />
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="text-xs">
                      <TableHead className="text-right">رقم النموذج</TableHead>
                      <TableHead className="text-right">النوع</TableHead>
                      <TableHead className="text-right">رقم المفتاح/البطاقة</TableHead>
                      <TableHead className="text-right">المستلم</TableHead>
                      <TableHead className="text-right">المرفق/الموقع</TableHead>
                      <TableHead className="text-right">التاريخ</TableHead>
                      <TableHead className="text-right">التعهد</TableHead>
                      <TableHead className="text-right">المرحلة</TableHead>
                      <TableHead className="text-right">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredDeliveries.map(d => (
                      <TableRow key={d.id} className="hover:bg-muted/30">
                        <TableCell className="font-mono text-primary text-xs font-bold">{d.id}</TableCell>
                        <TableCell className="text-xs">
                          <div className="grid grid-flow-col auto-cols-max items-center gap-1">
                            {d.type === "مفتاح" ? <Key className="h-3 w-3" /> : <CreditCard className="h-3 w-3" />}
                            <span>{d.type}</span>
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-sm font-bold">
                          {d.keyNumber}
                          {d.items && d.items.length > 1 && (
                            <Badge className="mr-1 text-[9px] bg-info/15 text-info">{d.items.length} مفاتيح</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="text-sm font-medium">{d.recipientName}</div>
                          <div className="text-[10px] text-muted-foreground">{d.recipientId} · {d.department}</div>
                        </TableCell>
                        <TableCell className="text-xs">
                          {d.items && d.items.length > 1 ? (
                            <div className="space-y-0.5">
                              {d.items.map((item, idx) => (
                                <div key={item.id}><span className="text-muted-foreground">{idx + 1}.</span> {item.facility} — <span className="text-muted-foreground">{item.location}</span></div>
                              ))}
                            </div>
                          ) : (
                            <>{d.facility}<br /><span className="text-muted-foreground">{d.location}</span></>
                          )}
                        </TableCell>
                        <TableCell className="text-xs font-mono">{d.date}</TableCell>
                        <TableCell>
                          {d.commitmentAccepted ? (
                            <Badge className="bg-success/15 text-success text-[10px]"><CheckCircle2 className="h-3 w-3 ml-1" /> تم التعهد</Badge>
                          ) : (
                            <Badge className="bg-muted text-muted-foreground text-[10px]">لم يتعهد بعد</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge className={cn("text-[10px]", statusColor(d.status))}>{d.status}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="grid grid-flow-col auto-cols-max items-center gap-1">
                            {deliveryNextAction(d.status) && (
                              <Button size="sm" variant="default" className="h-7 text-[10px] px-2" onClick={() => advanceDelivery(d.id)}>
                                {deliveryNextAction(d.status)}
                              </Button>
                            )}
                            {d.status === "إقفال" && (
                              <span className="text-[10px] text-success flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> مكتمل</span>
                            )}
                            <RowActionsMenu
                              onView={() => setPreviewDelivery(d)}
                              onEdit={() => {
                                setEditDeliveryRecord(d)
                                setEditDeliveryKeys(d.items || [{ id: "ek1", keyNumber: d.keyNumber, facility: d.facility, location: d.location, keyCount: d.keyCount, usageReason: d.usageReason }])
                              }}
                              onPrint={() => handleDirectPrint(d)}
                              onDelete={() => setCancelDeliveryRecord(d)}
                              printConfig={{
                                title: `نموذج تسليم ${d.type}`,
                                formCode: d.id,
                                getContentHTML: () => getDeliveryPrintContent(d)
                              }}
                            />
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {filteredDeliveries.length === 0 && (
                      <TableRow><TableCell colSpan={9} className="text-center text-muted-foreground py-8">لا توجد عمليات تسليم مسجلة</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── Tab: Movement Log (سجل الحركة) ── */}
          <TabsContent value="movement-log" className="space-y-4">
            {(() => {
              // Build enriched movement log grouped by key
              const movementLog = [
                ...deliveries.flatMap(d => {
                  const items = d.items && d.items.length > 0 ? d.items : [{ id: d.id, keyNumber: d.keyNumber || "—", facility: d.facility || "", location: d.location || "", keyCount: d.keyCount || 1, usageReason: d.usageReason || "" }]
                  return items.map(item => ({
                    id: d.id,
                    movementType: "تسليم" as const,
                    date: d.date,
                    employeeName: d.recipientName,
                    employeeId: d.recipientId,
                    department: d.department,
                    administration: d.administration,
                    jobTitle: d.jobTitle,
                    itemType: d.type,
                    facility: item.facility || d.facility || "",
                    location: item.location || d.location || "",
                    keyNumber: item.keyNumber || d.keyNumber || "—",
                    keyCount: item.keyCount || 1,
                    usageReason: item.usageReason || d.usageReason || "",
                    status: d.status,
                    classification: d.usageClassification,
                    tempDurationDays: d.tempDurationDays,
                    startDate: d.startDate,
                    endDate: d.endDate,
                    deliveredBy: d.deliveredBy,
                    linkedRequestId: d.linkedRequestId,
                    approvals: d.approvals,
                    commitmentAccepted: d.commitmentAccepted,
                  }))
                }),
                ...returns.map(r => {
                  const linkedDel = r.linkedDeliveryId ? deliveries.find(d => d.id === r.linkedDeliveryId) : undefined
                  return {
                    id: r.id,
                    movementType: "استرجاع" as const,
                    date: r.returnDate,
                    employeeName: r.employeeName,
                    employeeId: r.employeeId,
                    department: r.department,
                    administration: "",
                    jobTitle: "",
                    itemType: r.returnType === "بطاقة" ? "بطاقة دخول" : "مفتاح",
                    facility: linkedDel?.facility || "",
                    location: linkedDel?.location || "",
                    keyNumber: linkedDel?.keyNumber || "—",
                    keyCount: r.numberOfItems || 1,
                    usageReason: "",
                    status: r.status,
                    classification: linkedDel?.usageClassification || "",
                    tempDurationDays: undefined as number | undefined,
                    startDate: undefined as string | undefined,
                    endDate: undefined as string | undefined,
                    deliveredBy: r.custodian || "",
                    linkedRequestId: r.originalRequestId || r.linkedDeliveryId || "",
                    approvals: [] as Approval[],
                    commitmentAccepted: false,
                  }
                }),
              ]

              // Group by keyNumber
              const keyGroups = new Map<string, typeof movementLog>()
              movementLog.forEach(m => {
                const key = m.keyNumber || "—"
                if (!keyGroups.has(key)) keyGroups.set(key, [])
                keyGroups.get(key)!.push(m)
              })
              keyGroups.forEach(group => group.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()))

              const filteredKeys = Array.from(keyGroups.entries()).filter(([keyNum, movements]) => {
                const s = search.toLowerCase()
                const matchSearch = !s || keyNum.includes(s) || movements.some(m => m.employeeName.includes(s) || m.facility.includes(s) || m.department.includes(s) || m.id.includes(s) || m.employeeId.includes(s))
                
                const isActiveDelivery = movements.some(m => m.movementType === "تسليم" && m.status !== "إقفال")
                const matchStatus = logStatusFilter === "all" || 
                  (logStatusFilter === "delivered" && isActiveDelivery) || 
                  (logStatusFilter === "returned" && !isActiveDelivery)
                
                const lastMovement = movements[0]
                const matchType = logTypeFilter === "all" || 
                  (logTypeFilter === "key" && lastMovement?.itemType === "مفتاح") || 
                  (logTypeFilter === "card" && lastMovement?.itemType === "بطاقة دخول")
                
                return matchSearch && matchStatus && matchType
              })

              const totalMovements = movementLog.length
              const deliveryCount = movementLog.filter(m => m.movementType === "تسليم").length
              const returnCount = movementLog.filter(m => m.movementType === "استرجاع").length
              const activeCount = Array.from(keyGroups.values()).filter(movements => 
                movements.some(m => m.movementType === "تسليم" && m.status !== "إقفال") && 
                !movements.some(m => m.movementType === "استرجاع" && m.status === "اعتماد وإقفال")
              ).length
              const tempCount = movementLog.filter(m => m.classification === "مؤقت" && m.movementType === "تسليم").length

              // Compute days held for each key
              const getDaysHeld = (movements: typeof movementLog) => {
                const firstDelivery = [...movements].reverse().find(m => m.movementType === "تسليم")
                if (!firstDelivery) return 0
                const lastReturn = movements.find(m => m.movementType === "استرجاع")
                const end = lastReturn ? new Date(lastReturn.date) : new Date()
                return Math.max(0, Math.floor((end.getTime() - new Date(firstDelivery.date).getTime()) / (1000 * 60 * 60 * 24)))
              }

              return (
                <>
                  {/* Summary Stats */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    <StatCard title="إجمالي المفاتيح" value={keyGroups.size} icon={Key} variant="blue" />
                    <StatCard title="مفاتيح نشطة" value={activeCount} icon={UserCheck} variant="peach" />
                    <StatCard title="عمليات التسليم" value={deliveryCount} icon={ArrowDown} variant="yellow" />
                    <StatCard title="عمليات الاسترجاع" value={returnCount} icon={RotateCcw} variant="green" />
                    <StatCard title="استخدام مؤقت" value={tempCount} icon={Clock} variant="blue" />
                  </div>

                  {/* Search & Filters */}
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <BarChart3 className="h-5 w-5 text-primary" />
                        سجل حركة المفاتيح والبطاقات التفصيلي
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="flex flex-wrap gap-3 items-center mb-4" dir="rtl">
                        <div className="relative flex-1 min-w-[200px]">
                          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input placeholder="بحث برقم المفتاح، اسم الموظف، رقم الموظف، الموقع..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
                        </div>
                        <Select value={logStatusFilter} onValueChange={setLogStatusFilter}>
                          <SelectTrigger className="w-[150px]">
                            <SelectValue placeholder="حالة المفتاح" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">جميع الحالات</SelectItem>
                            <SelectItem value="delivered">مُسلّم (نشط)</SelectItem>
                            <SelectItem value="returned">مُسترجع</SelectItem>
                          </SelectContent>
                        </Select>
                        <Select value={logTypeFilter} onValueChange={setLogTypeFilter}>
                          <SelectTrigger className="w-[150px]">
                            <SelectValue placeholder="نوع العنصر" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">الكل</SelectItem>
                            <SelectItem value="key">مفتاح</SelectItem>
                            <SelectItem value="card">بطاقة دخول</SelectItem>
                          </SelectContent>
                        </Select>
                        {(logStatusFilter !== "all" || logTypeFilter !== "all") && (
                          <Button variant="ghost" size="sm" className="text-xs gap-1" onClick={() => { setLogStatusFilter("all"); setLogTypeFilter("all") }}>
                            <XCircle className="h-3.5 w-3.5" /> مسح الفلاتر
                          </Button>
                        )}
                        <Badge variant="outline" className="text-[10px] mr-auto">{filteredKeys.length} من {keyGroups.size} مفتاح</Badge>
                      </div>

                      {filteredKeys.length === 0 ? (
                        <div className="text-center py-12 text-muted-foreground">
                          <Key className="h-12 w-12 mx-auto mb-3 opacity-30" />
                          <p className="font-medium">لا توجد مفاتيح/بطاقات مطابقة للبحث</p>
                        </div>
                      ) : (
                        <div className="space-y-3" dir="rtl">
                          {filteredKeys.map(([keyNum, movements]) => {
                            const lastMovement = movements[0]
                            const firstDelivery = [...movements].reverse().find(m => m.movementType === "تسليم")
                            const isActive = movements.some(m => m.movementType === "تسليم" && m.status !== "إقفال")
                            const hasReturn = movements.some(m => m.movementType === "استرجاع")
                            const currentHolder = movements.find(m => m.movementType === "تسليم")?.employeeName || "—"
                            const currentHolderId = movements.find(m => m.movementType === "تسليم")?.employeeId || ""
                            const daysHeld = getDaysHeld(movements)
                            const isTempOverdue = lastMovement?.classification === "مؤقت" && lastMovement?.endDate && new Date(lastMovement.endDate) < new Date()
                            const deliveryOps = movements.filter(m => m.movementType === "تسليم").length
                            const returnOps = movements.filter(m => m.movementType === "استرجاع").length

                            // Determine current status with icon
                            let statusLabel = "مُسترجع"
                            let statusIcon = <CheckCircle2 className="h-3 w-3" />
                            let statusClass = "bg-success/15 text-success border-success/30"
                            if (isActive && !hasReturn) {
                              statusLabel = "في العهدة"
                              statusIcon = <UserCheck className="h-3 w-3" />
                              statusClass = "bg-primary/15 text-primary border-primary/30"
                            } else if (isTempOverdue) {
                              statusLabel = "متأخر"
                              statusIcon = <AlertTriangle className="h-3 w-3" />
                              statusClass = "bg-destructive/15 text-destructive border-destructive/30"
                            } else if (isActive) {
                              statusLabel = "في العهدة"
                              statusIcon = <UserCheck className="h-3 w-3" />
                              statusClass = "bg-primary/15 text-primary border-primary/30"
                            }

                            return (
                              <details key={keyNum} className="group border rounded-xl overflow-hidden bg-card shadow-sm hover:shadow-md transition-shadow">
                                {/* ── Summary Header ── */}
                                <summary className="cursor-pointer flex items-center gap-3 p-4 hover:bg-muted/40 transition-colors list-none [&::-webkit-details-marker]:hidden">
                                  <div className={cn(
                                    "flex items-center justify-center h-11 w-11 rounded-xl shrink-0 border",
                                    isActive ? "bg-primary/10 border-primary/20" : "bg-muted border-border"
                                  )}>
                                    {lastMovement?.itemType === "مفتاح" 
                                      ? <Key className={cn("h-5 w-5", isActive ? "text-primary" : "text-muted-foreground")} />
                                      : <CreditCard className={cn("h-5 w-5", isActive ? "text-primary" : "text-muted-foreground")} />
                                    }
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className="font-bold text-sm font-mono text-primary">{keyNum}</span>
                                      <Badge variant="outline" className={cn("text-[10px] border gap-1", statusClass)}>
                                        {statusIcon} {statusLabel}
                                      </Badge>
                                      {lastMovement?.classification === "مؤقت" && (
                                        <Badge variant="outline" className="text-[10px] border-warning/40 text-warning gap-1">
                                          <Clock className="h-2.5 w-2.5" /> مؤقت
                                          {lastMovement.tempDurationDays && <span>({lastMovement.tempDurationDays} يوم)</span>}
                                        </Badge>
                                      )}
                                      {lastMovement?.classification === "دائم" && (
                                        <Badge variant="outline" className="text-[10px] border-primary/40 text-primary gap-1">
                                          <Shield className="h-2.5 w-2.5" /> دائم
                                        </Badge>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-2 mt-1.5 text-xs text-muted-foreground flex-wrap">
                                      <span className="flex items-center gap-1">
                                        <User className="h-3 w-3" />
                                        <span className="text-foreground font-medium">{currentHolder}</span>
                                        {currentHolderId && <span className="font-mono">({currentHolderId})</span>}
                                      </span>
                                      <span className="text-border">|</span>
                                      <span>{lastMovement?.facility}</span>
                                      {lastMovement?.location && <span>• {lastMovement.location}</span>}
                                    </div>
                                    <div className="flex items-center gap-3 mt-1 text-[11px] text-muted-foreground">
                                      <span>{deliveryOps} تسليم</span>
                                      <span>{returnOps} استرجاع</span>
                                      <span>• {daysHeld} يوم منذ أول تسليم</span>
                                    </div>
                                  </div>
                                  <svg className="h-5 w-5 text-muted-foreground transition-transform duration-200 group-open:rotate-180 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                                </summary>

                                {/* ── Expanded Detail ── */}
                                <div className="border-t">
                                  {/* Key Info Card */}
                                  <div className="bg-muted/20 p-4 border-b">
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                                      <div className="bg-background rounded-lg border p-3">
                                        <span className="text-muted-foreground block mb-1">رقم المفتاح</span>
                                        <span className="font-bold font-mono text-primary text-sm">{keyNum}</span>
                                      </div>
                                      <div className="bg-background rounded-lg border p-3">
                                        <span className="text-muted-foreground block mb-1">النوع</span>
                                        <span className="font-medium">{lastMovement?.itemType || "مفتاح"}</span>
                                      </div>
                                      <div className="bg-background rounded-lg border p-3">
                                        <span className="text-muted-foreground block mb-1">المنشأة / الموقع</span>
                                        <span className="font-medium">{lastMovement?.facility || "—"}</span>
                                        {lastMovement?.location && <span className="block text-muted-foreground">{lastMovement.location}</span>}
                                      </div>
                                      <div className="bg-background rounded-lg border p-3">
                                        <span className="text-muted-foreground block mb-1">سبب الاستخدام</span>
                                        <span className="font-medium">{firstDelivery?.usageReason || "—"}</span>
                                      </div>
                                    </div>
                                    {/* Temp duration info */}
                                    {lastMovement?.classification === "مؤقت" && (lastMovement.startDate || lastMovement.endDate) && (
                                      <div className={cn(
                                        "mt-3 rounded-lg border p-3 flex items-center gap-3 text-xs",
                                        isTempOverdue ? "bg-destructive/5 border-destructive/30" : "bg-warning/5 border-warning/30"
                                      )}>
                                        {isTempOverdue 
                                          ? <AlertTriangle className="h-4 w-4 text-destructive shrink-0" />
                                          : <Clock className="h-4 w-4 text-warning shrink-0" />
                                        }
                                        <div className="flex flex-wrap gap-4">
                                          {lastMovement.startDate && (
                                            <span>تاريخ البداية: <span className="font-mono font-medium">{new Date(lastMovement.startDate).toLocaleDateString("ar-SA")}</span></span>
                                          )}
                                          {lastMovement.endDate && (
                                            <span>تاريخ الانتهاء: <span className={cn("font-mono font-medium", isTempOverdue && "text-destructive")}>{new Date(lastMovement.endDate).toLocaleDateString("ar-SA")}</span></span>
                                          )}
                                          {lastMovement.tempDurationDays && (
                                            <span>المدة: <span className="font-medium">{lastMovement.tempDurationDays} يوم</span></span>
                                          )}
                                          {isTempOverdue && <Badge className="bg-destructive/15 text-destructive text-[10px]">متأخر عن الموعد</Badge>}
                                        </div>
                                      </div>
                                    )}
                                  </div>

                                  {/* Timeline */}
                                  <div className="p-4">
                                    <h4 className="text-xs font-bold text-muted-foreground mb-4 flex items-center gap-1.5">
                                      <CalendarDays className="h-4 w-4" /> التسلسل الزمني للعمليات
                                      <Badge variant="outline" className="text-[10px] mr-2">{movements.length} عملية</Badge>
                                    </h4>
                                    <div className="relative pr-5 space-y-0">
                                      {movements.map((m, idx) => {
                                        const isDelivery = m.movementType === "تسليم"
                                        const linkedReq = isDelivery && m.linkedRequestId ? requests.find(r => r.id === m.linkedRequestId) : null

                                        return (
                                          <div key={`${m.id}-${idx}`} className="relative flex gap-3 pb-5 last:pb-0">
                                            {/* Timeline connector */}
                                            {idx < movements.length - 1 && (
                                              <div className={cn(
                                                "absolute right-[9px] top-7 bottom-0 w-0.5",
                                                isDelivery ? "bg-primary/20" : "bg-success/20"
                                              )} />
                                            )}
                                            {/* Timeline node */}
                                            <div className={cn(
                                              "relative z-10 flex items-center justify-center h-5 w-5 rounded-full shrink-0 mt-0.5 ring-2 ring-background",
                                              isDelivery ? "bg-primary" : "bg-success"
                                            )}>
                                              {isDelivery
                                                ? <UserCheck className="h-3 w-3 text-primary-foreground" />
                                                : <RotateCcw className="h-3 w-3 text-success-foreground" />
                                              }
                                            </div>
                                            {/* Content card */}
                                            <div className="flex-1 bg-background rounded-xl border shadow-sm overflow-hidden">
                                              {/* Card header */}
                                              <div className={cn(
                                                "flex items-center justify-between px-3 py-2 border-b",
                                                isDelivery ? "bg-primary/5" : "bg-success/5"
                                              )}>
                                                <div className="flex items-center gap-2">
                                                  <Badge className={cn("text-[10px] gap-1", isDelivery ? "bg-primary/15 text-primary" : "bg-success/15 text-success")}>
                                                    {isDelivery ? <UserCheck className="h-2.5 w-2.5" /> : <RotateCcw className="h-2.5 w-2.5" />}
                                                    {m.movementType}
                                                  </Badge>
                                                  <span className="text-xs font-mono font-bold text-primary">{m.id}</span>
                                                  {linkedReq && (
                                                    <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                                                      <Link className="h-2.5 w-2.5" /> {linkedReq.id}
                                                    </span>
                                                  )}
                                                </div>
                                                <div className="flex items-center gap-2">
                                                  <Badge className={cn(statusColor(m.status), "text-[10px]")}>{m.status}</Badge>
                                                  <span className="text-[11px] font-mono text-muted-foreground">{m.date}</span>
                                                </div>
                                              </div>
                                              {/* Card body */}
                                              <div className="p-3 space-y-2.5">
                                                {/* Employee info */}
                                                <div className="flex items-start gap-3">
                                                  <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-muted shrink-0">
                                                    <User className="h-4 w-4 text-muted-foreground" />
                                                  </div>
                                                  <div className="text-xs space-y-0.5">
                                                    <div className="font-medium text-foreground">{m.employeeName}</div>
                                                    <div className="text-muted-foreground flex items-center gap-2 flex-wrap">
                                                      <span className="font-mono">#{m.employeeId}</span>
                                                      {m.department && m.department !== "—" && <span>• {m.department}</span>}
                                                      {m.administration && <span>• {m.administration}</span>}
                                                      {m.jobTitle && <span>• {m.jobTitle}</span>}
                                                    </div>
                                                  </div>
                                                </div>

                                                {/* Details grid */}
                                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs bg-muted/30 rounded-lg p-2.5">
                                                  {isDelivery && m.deliveredBy && (
                                                    <div>
                                                      <span className="text-muted-foreground text-[10px] block">المُسلِّم</span>
                                                      <span className="font-medium">{m.deliveredBy}</span>
                                                    </div>
                                                  )}
                                                  {!isDelivery && m.deliveredBy && (
                                                    <div>
                                                      <span className="text-muted-foreground text-[10px] block">أمين العهدة</span>
                                                      <span className="font-medium">{m.deliveredBy}</span>
                                                    </div>
                                                  )}
                                                  <div>
                                                    <span className="text-muted-foreground text-[10px] block">المنشأة</span>
                                                    <span className="font-medium">{m.facility || "—"}</span>
                                                  </div>
                                                  <div>
                                                    <span className="text-muted-foreground text-[10px] block">الموقع</span>
                                                    <span className="font-medium">{m.location || "—"}</span>
                                                  </div>
                                                  {isDelivery && (
                                                    <div>
                                                      <span className="text-muted-foreground text-[10px] block">التصنيف</span>
                                                      <Badge variant="outline" className={cn("text-[10px]", m.classification === "مؤقت" ? "border-warning text-warning" : "border-primary text-primary")}>
                                                        {m.classification || "دائم"}
                                                      </Badge>
                                                    </div>
                                                  )}
                                                  {isDelivery && m.commitmentAccepted && (
                                                    <div>
                                                      <span className="text-muted-foreground text-[10px] block">التعهد</span>
                                                      <Badge className="bg-success/15 text-success text-[10px] gap-1">
                                                        <CheckCircle2 className="h-2.5 w-2.5" /> تم التوقيع
                                                      </Badge>
                                                    </div>
                                                  )}
                                                </div>

                                                {/* Approval chain for deliveries */}
                                                {isDelivery && m.approvals && m.approvals.length > 0 && (
                                                  <div className="border rounded-lg p-2.5">
                                                    <span className="text-[10px] font-bold text-muted-foreground block mb-2">مسار الاعتماد</span>
                                                    <div className="flex flex-wrap gap-1.5">
                                                      {m.approvals.map((a, ai) => (
                                                        <div key={ai} className="flex items-center gap-1 text-[10px] bg-muted/50 rounded-md px-2 py-1">
                                                          {a.signature 
                                                            ? <CheckCircle2 className="h-3 w-3 text-success" />
                                                            : <Clock className="h-3 w-3 text-warning" />
                                                          }
                                                          <span className="font-medium">{a.stage}</span>
                                                          <span className="text-muted-foreground">({a.name?.split(" ").slice(0, 2).join(" ")})</span>
                                                        </div>
                                                      ))}
                                                    </div>
                                                  </div>
                                                )}
                                              </div>
                                            </div>
                                          </div>
                                        )
                                      })}
                                    </div>
                                  </div>
                                </div>
                              </details>
                            )
                          })}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </>
              )
            })()}
          </TabsContent>

          {/* ── Tab: Coding ── */}
          <TabsContent value="coding" className="space-y-4">
            <KeyCodingTab />
          </TabsContent>

          {/* ── Tab: Commitments ── */}
          <TabsContent value="commitments" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2"><Shield className="h-5 w-5 text-warning" /> الاشتراطات والتعهدات لاستلام المفاتيح والبطاقات</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* ── تعهدات المستلم الإلزامية ── */}
                <div className="bg-warning/10 border border-warning/30 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-success" /> تعهدات المستلم الإلزامية
                    </h4>
                    <Badge className="bg-warning/20 text-warning text-[10px]">{commitments.length} بند</Badge>
                  </div>
                  <div className="space-y-2">
                    {commitments.map((c, i) => (
                      <div key={i} className="flex items-start gap-2 group">
                        <CheckCircle2 className="h-4 w-4 text-success mt-0.5 shrink-0" />
                        {editingCommitmentIdx === i ? (
                          <div className="flex-1 flex gap-2">
                            <Input value={editText} onChange={e => setEditText(e.target.value)} className="text-xs flex-1" autoFocus />
                            <Button size="sm" className="h-7 text-[10px]" onClick={() => {
                              if (editText.trim()) { updateCommitments(commitments.map((item, idx) => idx === i ? editText.trim() : item)); }
                              setEditingCommitmentIdx(null); setEditText("");
                            }}>حفظ</Button>
                            <Button size="sm" variant="ghost" className="h-7 text-[10px]" onClick={() => { setEditingCommitmentIdx(null); setEditText(""); }}>إلغاء</Button>
                          </div>
                        ) : (
                          <>
                            <span className="text-sm flex-1">{c}</span>
                            <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                              <Button size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={() => { setEditingCommitmentIdx(i); setEditText(c); }}>
                                <Pencil className="h-3 w-3" />
                              </Button>
                              <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-destructive" onClick={() => updateCommitments(commitments.filter((_, idx) => idx !== i))}>
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2 pt-2 border-t border-warning/20">
                    <Input value={newCommitment} onChange={e => setNewCommitment(e.target.value)} placeholder="أضف تعهد جديد..." className="text-xs flex-1"
                      onKeyDown={e => { if (e.key === "Enter" && newCommitment.trim()) { e.preventDefault(); updateCommitments([...commitments, newCommitment.trim()]); setNewCommitment(""); } }} />
                    <Button size="sm" variant="outline" className="h-9 text-xs gap-1" disabled={!newCommitment.trim()}
                      onClick={() => { updateCommitments([...commitments, newCommitment.trim()]); setNewCommitment(""); }}>
                      <Plus className="h-3 w-3" /> إضافة
                    </Button>
                  </div>
                </div>

                {/* ── الاشتراطات والضوابط ── */}
                <div className="bg-info/10 border border-info/30 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                      <Shield className="h-4 w-4 text-info" /> الاشتراطات والضوابط
                    </h4>
                    <Badge className="bg-info/20 text-info text-[10px]">{conditions.length} شرط</Badge>
                  </div>
                  <div className="space-y-2 text-sm">
                    {conditions.map((rule, i) => (
                      <div key={i} className="flex items-start gap-2 group">
                        <span className="text-info font-bold text-xs mt-0.5 shrink-0">{i + 1}.</span>
                        {editingConditionIdx === i ? (
                          <div className="flex-1 flex gap-2">
                            <Input value={editText} onChange={e => setEditText(e.target.value)} className="text-xs flex-1" autoFocus />
                            <Button size="sm" className="h-7 text-[10px]" onClick={() => {
                              if (editText.trim()) { updateConditions(conditions.map((item, idx) => idx === i ? editText.trim() : item)); }
                              setEditingConditionIdx(null); setEditText("");
                            }}>حفظ</Button>
                            <Button size="sm" variant="ghost" className="h-7 text-[10px]" onClick={() => { setEditingConditionIdx(null); setEditText(""); }}>إلغاء</Button>
                          </div>
                        ) : (
                          <>
                            <span className="flex-1">{rule}</span>
                            <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                              <Button size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={() => { setEditingConditionIdx(i); setEditText(rule); }}>
                                <Pencil className="h-3 w-3" />
                              </Button>
                              <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-destructive" onClick={() => updateConditions(conditions.filter((_, idx) => idx !== i))}>
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2 pt-2 border-t border-info/20">
                    <Input value={newCondition} onChange={e => setNewCondition(e.target.value)} placeholder="أضف شرط جديد..." className="text-xs flex-1"
                      onKeyDown={e => { if (e.key === "Enter" && newCondition.trim()) { e.preventDefault(); updateConditions([...conditions, newCondition.trim()]); setNewCondition(""); } }} />
                    <Button size="sm" variant="outline" className="h-9 text-xs gap-1" disabled={!newCondition.trim()}
                      onClick={() => { updateConditions([...conditions, newCondition.trim()]); setNewCondition(""); }}>
                      <Plus className="h-3 w-3" /> إضافة
                    </Button>
                  </div>
                </div>

                {/* ── المخالفات والجزاءات ── */}
                <div className="bg-destructive/10 border border-destructive/30 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-destructive flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4" /> المخالفات والجزاءات
                    </h4>
                    <Badge className="bg-destructive/20 text-destructive text-[10px]">{violations.length} مخالفة</Badge>
                  </div>
                  <Table>
                    <TableHeader>
                      <TableRow className="text-[11px]">
                        <TableHead className="text-right">المخالفة</TableHead>
                        <TableHead className="text-right">الجزاء</TableHead>
                        <TableHead className="text-right w-16">إجراء</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {violations.map((v, i) => (
                        <TableRow key={i} className="group text-xs">
                          {editingViolationIdx === i ? (
                            <>
                              <TableCell><Input value={editText} onChange={e => setEditText(e.target.value)} className="text-xs" autoFocus /></TableCell>
                              <TableCell><Input value={editText2} onChange={e => setEditText2(e.target.value)} className="text-xs" /></TableCell>
                              <TableCell>
                                <div className="flex gap-1">
                                  <Button size="sm" className="h-6 text-[9px] px-2" onClick={() => {
                                    if (editText.trim() && editText2.trim()) { updateViolations(violations.map((item, idx) => idx === i ? { action: editText.trim(), penalty: editText2.trim() } : item)); }
                                    setEditingViolationIdx(null); setEditText(""); setEditText2("");
                                  }}>✓</Button>
                                  <Button size="sm" variant="ghost" className="h-6 text-[9px] px-2" onClick={() => { setEditingViolationIdx(null); setEditText(""); setEditText2(""); }}>✗</Button>
                                </div>
                              </TableCell>
                            </>
                          ) : (
                            <>
                              <TableCell className="font-medium">{v.action}</TableCell>
                              <TableCell>{v.penalty}</TableCell>
                              <TableCell>
                                <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                                  <Button size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={() => { setEditingViolationIdx(i); setEditText(v.action); setEditText2(v.penalty); }}>
                                    <Pencil className="h-3 w-3" />
                                  </Button>
                                  <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-destructive" onClick={() => updateViolations(violations.filter((_, idx) => idx !== i))}>
                                    <Trash2 className="h-3 w-3" />
                                  </Button>
                                </div>
                              </TableCell>
                            </>
                          )}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  <div className="grid grid-cols-[1fr_1fr_auto] gap-2 pt-2 border-t border-destructive/20">
                    <Input value={newViolationAction} onChange={e => setNewViolationAction(e.target.value)} placeholder="المخالفة..." className="text-xs" />
                    <Input value={newViolationPenalty} onChange={e => setNewViolationPenalty(e.target.value)} placeholder="الجزاء..." className="text-xs" />
                    <Button size="sm" variant="outline" className="h-9 text-xs gap-1" disabled={!newViolationAction.trim() || !newViolationPenalty.trim()}
                      onClick={() => { updateViolations([...violations, { action: newViolationAction.trim(), penalty: newViolationPenalty.trim() }]); setNewViolationAction(""); setNewViolationPenalty(""); }}>
                      <Plus className="h-3 w-3" /> إضافة
                    </Button>
                  </div>
                </div>

                {/* ── زر طباعة الاشتراطات ── */}
                <div className="flex justify-end pt-2">
                  <PrintShareButtons
                    title="الاشتراطات والتعهدات لاستلام المفاتيح والبطاقات"
                    formCode="TERMS"
                    getPrintContent={() => {
                      let html = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">`
                      html += `<div class="section"><h3 class="section-title">تعهدات المستلم الإلزامية</h3><ol style="padding-right:16px;font-size:10px;line-height:1.7;margin:0">`
                      html += commitments.map(c => `<li>${c}</li>`).join("")
                      html += `</ol></div>`
                      html += `<div class="section"><h3 class="section-title">الاشتراطات والضوابط</h3><ol style="padding-right:16px;font-size:10px;line-height:1.7;margin:0">`
                      html += conditions.map(c => `<li>${c}</li>`).join("")
                      html += `</ol></div></div>`
                      html += `<div class="section"><h3 class="section-title">المخالفات والجزاءات</h3>
                        <table style="width:100%;border-collapse:collapse;font-size:10px;margin-top:6px">
                          <thead><tr style="background:#fef2f2">
                            <th style="border:1px solid #fecaca;padding:4px;text-align:right">المخالفة</th>
                            <th style="border:1px solid #fecaca;padding:4px;text-align:right">الجزاء</th>
                          </tr></thead>
                          <tbody>${violations.map(v => `<tr>
                            <td style="border:1px solid #fecaca;padding:4px">${v.action}</td>
                            <td style="border:1px solid #fecaca;padding:4px">${v.penalty}</td>
                          </tr>`).join("")}</tbody>
                        </table></div>`
                      return html
                    }}
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── Tab: Dashboard ── */}
          <TabsContent value="dashboard" className="space-y-6">
            {(() => {
              const COLORS = ["hsl(var(--primary))", "hsl(var(--warning))", "hsl(var(--info))", "hsl(var(--success))", "hsl(var(--destructive))", "hsl(var(--accent))"]

              const statusDistribution = [
                { name: "إعداد", value: requests.filter(r => r.status === "إعداد").length },
                { name: "مراجعة", value: requests.filter(r => r.status === "مراجعة").length },
                { name: "اعتماد", value: requests.filter(r => r.status === "اعتماد").length },
                { name: "تنفيذ", value: requests.filter(r => r.status === "تنفيذ").length },
                { name: "مكتمل", value: requests.filter(r => r.status === "إقفال").length },
              ].filter(d => d.value > 0)

              const typeDistribution = [
                { name: "مفتاح", requests: requests.filter(r => r.type === "مفتاح").length, deliveries: deliveries.filter(d => d.type === "مفتاح").length },
                { name: "بطاقة دخول", requests: requests.filter(r => r.type === "بطاقة دخول").length, deliveries: deliveries.filter(d => d.type === "بطاقة دخول").length },
              ]

              const deliveryStatusDist = [
                { name: "إعداد", value: deliveries.filter(d => d.status === "إعداد").length },
                { name: "مراجعة", value: deliveries.filter(d => d.status === "مراجعة").length },
                { name: "اعتماد", value: deliveries.filter(d => d.status === "اعتماد").length },
                { name: "تسليم", value: deliveries.filter(d => d.status === "تسليم").length },
                { name: "مكتمل", value: deliveries.filter(d => d.status === "إقفال").length },
              ].filter(d => d.value > 0)

              const returnStatusDist = [
                { name: "طلب استرجاع", value: returns.filter(r => r.status === "طلب استرجاع").length },
                { name: "تسليم", value: returns.filter(r => r.status === "تسليم").length },
                { name: "تحقق", value: returns.filter(r => r.status === "تحقق ومطابقة").length },
                { name: "مكتمل", value: returns.filter(r => r.status === "اعتماد وإقفال").length },
              ].filter(d => d.value > 0)

              // Monthly trend
              const monthlyData: Record<string, { month: string; requests: number; deliveries: number; returns: number }> = {}
              requests.forEach(r => {
                const m = r.date?.substring(0, 7) || "غير محدد"
                if (!monthlyData[m]) monthlyData[m] = { month: m, requests: 0, deliveries: 0, returns: 0 }
                monthlyData[m].requests++
              })
              deliveries.forEach(d => {
                const m = d.date?.substring(0, 7) || "غير محدد"
                if (!monthlyData[m]) monthlyData[m] = { month: m, requests: 0, deliveries: 0, returns: 0 }
                monthlyData[m].deliveries++
              })
              returns.forEach(r => {
                const m = r.returnDate?.substring(0, 7) || "غير محدد"
                if (!monthlyData[m]) monthlyData[m] = { month: m, requests: 0, deliveries: 0, returns: 0 }
                monthlyData[m].returns++
              })
              const trendData = Object.values(monthlyData).sort((a, b) => a.month.localeCompare(b.month))

              const noData = requests.length === 0 && deliveries.length === 0 && returns.length === 0

              return (
                <>
                  {/* KPIs */}
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                    <StatCard title="إجمالي الطلبات" value={stats.total} icon={FileText} variant="blue" />
                    <StatCard title="إجمالي التسليم" value={stats.totalDeliveries} icon={UserCheck} variant="peach" />
                    <StatCard title="عهد نشطة" value={stats.activeDeliveries} icon={Key} variant="yellow" />
                    <StatCard title="مسترجعة" value={stats.returned} icon={RotateCcw} variant="green" />
                    <StatCard title="مكتملة" value={stats.completed} icon={CheckCircle2} variant="green" />
                  </div>

                  {noData ? (
                    <Card>
                      <CardContent className="py-16 text-center text-muted-foreground">
                        <BarChart3 className="h-12 w-12 mx-auto mb-3 opacity-30" />
                        <p className="text-sm">لا توجد بيانات كافية لعرض الإحصائيات</p>
                        <p className="text-xs mt-1">أنشئ طلبات ونماذج تسليم لتظهر الرسوم البيانية</p>
                      </CardContent>
                    </Card>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Request Status Pie */}
                        <Card>
                          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><FileText className="h-4 w-4" /> توزيع حالات الطلبات</CardTitle></CardHeader>
                          <CardContent>
                            {statusDistribution.length > 0 ? (
                              <ResponsiveContainer width="100%" height={250}>
                                <PieChart>
                                  <Pie data={statusDistribution} cx="50%" cy="50%" innerRadius={50} outerRadius={90} paddingAngle={3} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                                    {statusDistribution.map((_, idx) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
                                  </Pie>
                                  <Tooltip />
                                </PieChart>
                              </ResponsiveContainer>
                            ) : <p className="text-center text-muted-foreground text-xs py-8">لا توجد بيانات</p>}
                          </CardContent>
                        </Card>

                        {/* Delivery Status Pie */}
                        <Card>
                          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><UserCheck className="h-4 w-4" /> توزيع حالات التسليم</CardTitle></CardHeader>
                          <CardContent>
                            {deliveryStatusDist.length > 0 ? (
                              <ResponsiveContainer width="100%" height={250}>
                                <PieChart>
                                  <Pie data={deliveryStatusDist} cx="50%" cy="50%" innerRadius={50} outerRadius={90} paddingAngle={3} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                                    {deliveryStatusDist.map((_, idx) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
                                  </Pie>
                                  <Tooltip />
                                </PieChart>
                              </ResponsiveContainer>
                            ) : <p className="text-center text-muted-foreground text-xs py-8">لا توجد بيانات</p>}
                          </CardContent>
                        </Card>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Type Comparison Bar */}
                        <Card>
                          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Key className="h-4 w-4" /> مقارنة حسب النوع (مفتاح / بطاقة)</CardTitle></CardHeader>
                          <CardContent>
                            <ResponsiveContainer width="100%" height={250}>
                              <BarChart data={typeDistribution}>
                                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                                <YAxis tick={{ fontSize: 11 }} />
                                <Tooltip />
                                <Legend />
                                <Bar dataKey="requests" name="طلبات" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                                <Bar dataKey="deliveries" name="تسليم" fill="hsl(var(--warning))" radius={[4, 4, 0, 0]} />
                              </BarChart>
                            </ResponsiveContainer>
                          </CardContent>
                        </Card>

                        {/* Return Status */}
                        <Card>
                          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><RotateCcw className="h-4 w-4" /> توزيع حالات الاسترجاع</CardTitle></CardHeader>
                          <CardContent>
                            {returnStatusDist.length > 0 ? (
                              <ResponsiveContainer width="100%" height={250}>
                                <BarChart data={returnStatusDist}>
                                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                                  <YAxis tick={{ fontSize: 11 }} />
                                  <Tooltip />
                                  <Bar dataKey="value" name="العدد" fill="hsl(var(--info))" radius={[4, 4, 0, 0]} />
                                </BarChart>
                              </ResponsiveContainer>
                            ) : <p className="text-center text-muted-foreground text-xs py-8">لا توجد بيانات</p>}
                          </CardContent>
                        </Card>
                      </div>

                      {/* Monthly Trend */}
                      {trendData.length > 0 && (
                        <Card>
                          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><CalendarDays className="h-4 w-4" /> الاتجاه الشهري لحركة المفاتيح والبطاقات</CardTitle></CardHeader>
                          <CardContent>
                            <ResponsiveContainer width="100%" height={300}>
                              <LineChart data={trendData}>
                                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                                <YAxis tick={{ fontSize: 11 }} />
                                <Tooltip />
                                <Legend />
                                <Line type="monotone" dataKey="requests" name="طلبات" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 4 }} />
                                <Line type="monotone" dataKey="deliveries" name="تسليم" stroke="hsl(var(--warning))" strokeWidth={2} dot={{ r: 4 }} />
                                <Line type="monotone" dataKey="returns" name="استرجاع" stroke="hsl(var(--info))" strokeWidth={2} dot={{ r: 4 }} />
                              </LineChart>
                            </ResponsiveContainer>
                          </CardContent>
                        </Card>
                      )}
                    </>
                  )}
                </>
              )
            })()}
          </TabsContent>
        </Tabs>

        {/* ── Dialog: View Request Detail ── */}
        {viewRequest && (
          <Dialog open={!!viewRequest} onOpenChange={() => setViewRequest(null)}>
            <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto" dir="rtl">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Badge className={cn("text-xs", viewRequest.formNumber === "A1" ? "bg-warning/15 text-warning" : "bg-info/15 text-info")}>
                    {viewRequest.formNumber}
                  </Badge>
                  {viewRequest.subject}
                </DialogTitle>
                <DialogDescription>نموذج {viewRequest.formNumber === "A1" ? "طلب إصدار/تجديد/استبدال مفتاح" : "طلب بطاقة دخول/صلاحية وصول"}</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="border rounded-xl overflow-hidden">
                  <div className="bg-muted/50 px-3 py-2 text-xs font-bold">بيانات النموذج</div>
                  <div className="p-3 space-y-2 text-sm">
                    <div className="grid grid-cols-2 gap-2">
                      <div><span className="text-muted-foreground">التاريخ:</span> {viewRequest.date}</div>
                      <div><span className="text-muted-foreground">الرقم:</span> {viewRequest.id}</div>
                    </div>
                    <div><span className="text-muted-foreground">الموضوع:</span> {viewRequest.subject}</div>
                    <div><span className="text-muted-foreground">التفاصيل:</span> {viewRequest.details}</div>
                  </div>
                </div>

                <div className="border rounded-xl overflow-hidden">
                  <div className="bg-muted/50 px-3 py-2 text-xs font-bold">بيانات مقدم الطلب</div>
                  <div className="p-3 grid grid-cols-2 gap-2 text-sm">
                    <div><span className="text-muted-foreground">الاسم:</span> {viewRequest.requesterName}</div>
                    <div><span className="text-muted-foreground">الرقم الوظيفي:</span> {viewRequest.employeeId}</div>
                    <div><span className="text-muted-foreground">الإدارة:</span> {viewRequest.administration}</div>
                    <div><span className="text-muted-foreground">القسم:</span> {viewRequest.department}</div>
                    <div><span className="text-muted-foreground">المرفق:</span> {viewRequest.facility}</div>
                    <div className="col-span-2"><span className="text-muted-foreground">الموقع:</span> {viewRequest.location}</div>
                    <div className="col-span-2"><span className="text-muted-foreground">السبب:</span> {viewRequest.reason}</div>
                  </div>
                </div>

                {viewRequest.keyNumber && (
                  <div className="border border-success/30 rounded-xl overflow-hidden">
                    <div className="bg-success/10 px-3 py-2 text-xs font-bold text-success">بيانات التسليم</div>
                    <div className="p-3 grid grid-cols-3 gap-2 text-sm">
                      <div><span className="text-muted-foreground">رقم المفتاح:</span> <span className="font-mono font-bold">{viewRequest.keyNumber}</span></div>
                      <div><span className="text-muted-foreground">تاريخ التسليم:</span> {viewRequest.deliveredDate}</div>
                      <div><span className="text-muted-foreground">المسلّم:</span> {viewRequest.deliveredBy}</div>
                    </div>
                  </div>
                )}

                <ApprovalsTable approvals={viewRequest.approvals} />

                <div className="border rounded-xl overflow-hidden p-4">
                  <AttachmentManager
                    recordId={viewRequest.id}
                    attachments={(viewRequest.attachments || []) as AttachmentInfo[]}
                    onAttachmentsChange={(atts) => updateRequest(viewRequest.id, { attachments: atts } as any)}
                  />
                </div>

                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm">خريطة التدفق</CardTitle></CardHeader>
                  <CardContent>
                    <WorkflowMap steps={requestWorkflowSteps} currentStep={viewRequest.status} />
                  </CardContent>
                </Card>
              </div>
            </DialogContent>
          </Dialog>
        )}

        {/* ── Dialog: New Request A1/A2 ── */}
        <Dialog open={showNewRequest} onOpenChange={setShowNewRequest}>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto" dir="rtl">
            <DialogHeader>
              <DialogTitle>طلب مفتاح / بطاقة دخول (A1/A2)</DialogTitle>
              <DialogDescription>تعبئة نموذج الطلب حسب الإجراء المعتمد</DialogDescription>
            </DialogHeader>
            <form onSubmit={(e) => { handleNewRequest(e); setSelectedEmployeeId(""); setSelectedReason(""); setRequestItems([{ facility: "", location: "" }]) }} className="space-y-4">
              <div className="border border-info/30 rounded-xl overflow-hidden">
                <div className="bg-info/10 px-3 py-2 text-xs font-bold grid grid-flow-col auto-cols-max items-center gap-1">
                  <User className="h-3.5 w-3.5 text-info" />
                  <span>بيانات مقدم الطلب (تلقائية)</span>
                </div>
                <div className="p-4 space-y-3">
                  <div className="space-y-2">
                    <Label className="text-xs">اختر الموظف</Label>
                    <Select value={selectedEmployeeId} onValueChange={setSelectedEmployeeId}>
                      <SelectTrigger><SelectValue placeholder="ابحث واختر الموظف..." /></SelectTrigger>
                      <SelectContent>
                        {employeeDirectory.map(emp => (
                          <SelectItem key={emp.id} value={emp.id}>
                            {emp.id} — {emp.name} — {emp.department}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {selectedEmployee ? (
                    <div className="grid grid-cols-3 gap-3 bg-success/5 border border-success/20 rounded-lg p-3">
                      <div><span className="text-muted-foreground text-[10px] block">الاسم</span><span className="text-sm font-bold">{selectedEmployee.name}</span></div>
                      <div><span className="text-muted-foreground text-[10px] block">الرقم الوظيفي</span><span className="text-sm font-mono font-bold">{selectedEmployee.id}</span></div>
                      <div><span className="text-muted-foreground text-[10px] block">الإدارة</span><span className="text-sm">{selectedEmployee.administration}</span></div>
                      <div><span className="text-muted-foreground text-[10px] block">القسم</span><span className="text-sm">{selectedEmployee.department}</span></div>
                      <div><span className="text-muted-foreground text-[10px] block">الوظيفة</span><span className="text-sm">{selectedEmployee.jobTitle}</span></div>
                      <div><span className="text-muted-foreground text-[10px] block">الجوال</span><span className="text-sm font-mono">{selectedEmployee.phone}</span></div>
                      <input type="hidden" name="requester" value={selectedEmployee.name} />
                      <input type="hidden" name="employeeId" value={selectedEmployee.id} />
                      <input type="hidden" name="administration" value={selectedEmployee.administration} />
                      <input type="hidden" name="department" value={selectedEmployee.department} />
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground text-center py-2">⚠️ اختر الموظف لجلب بياناته تلقائياً</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-4 gap-3">
                <div className="space-y-2">
                  <Label>نوع الطلب</Label>
                  <Select name="type" defaultValue="مفتاح">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="مفتاح">مفتاح — A1</SelectItem>
                      <SelectItem value="بطاقة دخول">بطاقة دخول — A2</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>التصنيف</Label>
                  <Select name="usageClassification" value={reqClassification} onValueChange={(v) => setReqClassification(v as UsageClassification)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="دائم">دائم</SelectItem>
                      <SelectItem value="مؤقت">مؤقت</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {reqClassification === "مؤقت" && (
                  <div className="space-y-2">
                    <Label>المدة (بالأيام)</Label>
                    <Input name="tempDurationDays" type="number" min={1} placeholder="عدد الأيام" required />
                  </div>
                )}
                <div className={`${reqClassification === "مؤقت" ? "" : "col-span-2"} space-y-2`}><Label>الموضوع</Label><Input name="subject" required placeholder="مثال: طلب مفتاح غرفة الخوادم" /></div>
              </div>
              <div className="border rounded-xl overflow-hidden">
                <div className="bg-muted/50 px-3 py-2 text-xs font-bold flex items-center justify-between">
                  <span>المرافق والمواقع المطلوبة</span>
                  <Button type="button" size="sm" variant="outline" className="h-6 text-[10px] gap-1" onClick={() => setRequestItems(prev => [...prev, { facility: "", location: "" }])}>
                    <Plus className="h-3 w-3" /> إضافة موقع آخر
                  </Button>
                </div>
                <div className="p-4 space-y-3">
                  {requestItems.map((item, idx) => (
                    <div key={idx} className={cn("grid grid-cols-[1fr_1fr_auto] gap-3 items-end", idx > 0 && "border-t pt-3")}>
                      <div className="space-y-1"><Label className="text-xs">المرفق {idx + 1}</Label><Input value={item.facility} onChange={e => setRequestItems(prev => prev.map((p, i) => i === idx ? { ...p, facility: e.target.value } : p))} required className="text-xs" /></div>
                      <div className="space-y-1"><Label className="text-xs">الموقع المحدد</Label><Input value={item.location} onChange={e => setRequestItems(prev => prev.map((p, i) => i === idx ? { ...p, location: e.target.value } : p))} required className="text-xs" placeholder="غرفة الخوادم - الدور 2" /></div>
                      {requestItems.length > 1 ? (
                        <Button type="button" size="sm" variant="ghost" className="h-9 text-destructive" onClick={() => setRequestItems(prev => prev.filter((_, i) => i !== idx))}><Trash2 className="h-3.5 w-3.5" /></Button>
                      ) : <div />}
                    </div>
                  ))}
                  <input type="hidden" name="facility" value={requestItems[0]?.facility || ""} />
                  <input type="hidden" name="location" value={requestItems[0]?.location || ""} />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3">
                <div className="space-y-2">
                  <Label>سبب الطلب</Label>
                  <Select value={selectedReason} onValueChange={setSelectedReason}>
                    <SelectTrigger><SelectValue placeholder="اختر السبب..." /></SelectTrigger>
                    <SelectContent>
                      {requestReasons.map(r => (
                        <SelectItem key={r} value={r}>{r}</SelectItem>
                      ))}
                      <SelectItem value="__custom">+ إضافة سبب جديد</SelectItem>
                    </SelectContent>
                  </Select>
                  <input type="hidden" name="reason" value={selectedReason === "__custom" ? customReason : selectedReason} />
                </div>
              </div>
              {selectedReason === "__custom" && (
                <div className="space-y-2">
                  <Label>السبب الجديد</Label>
                  <Input
                    value={customReason}
                    onChange={e => setCustomReason(e.target.value)}
                    placeholder="اكتب السبب..."
                    required
                    onBlur={() => {
                      if (customReason.trim() && !requestReasons.includes(customReason.trim())) {
                        setRequestReasons(prev => [...prev.filter(r => r !== "أخرى"), customReason.trim(), "أخرى"])
                        setSelectedReason(customReason.trim())
                        setCustomReason("")
                      }
                    }}
                  />
                </div>
              )}
              <div className="space-y-2"><Label>التفاصيل الإضافية</Label><Textarea name="details" placeholder="أي تفاصيل إضافية..." rows={2} /></div>

              <div className="bg-warning/10 border border-warning/30 rounded-lg p-3 space-y-2">
                <h4 className="text-xs font-bold flex items-center gap-1"><Shield className="h-3 w-3" /> التعهد الإلزامي</h4>
                <p className="text-[11px] text-muted-foreground">بتقديم هذا الطلب أتعهد بالمحافظة على المفتاح/البطاقة وإعادتها عند الطلب وعدم نسخها وتحمل كامل المسؤولية.</p>
                <div className="flex items-center gap-2">
                  <Checkbox id="commitment" required />
                  <label htmlFor="commitment" className="text-xs font-medium">أوافق على جميع الاشتراطات والتعهدات</label>
                </div>
              </div>

              <Button type="submit" className="w-full" disabled={!selectedEmployee}>تقديم الطلب</Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* ── Dialog: Return A3 ── */}
        <Dialog open={showReturnForm} onOpenChange={(v) => { setShowReturnForm(v); if (!v) setReturnLinkedDeliveryId("") }}>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto" dir="rtl">
            <DialogHeader>
              <DialogTitle>نموذج استرجاع مفتاح/بطاقة (A3)</DialogTitle>
              <DialogDescription>اختر التسليم المراد استرجاعه وسيتم ملء البيانات تلقائياً</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleNewReturn} className="space-y-3">
              <div className="space-y-2">
                <Label className="font-bold">اختر التسليم المرتبط</Label>
                <Select value={returnLinkedDeliveryId} onValueChange={setReturnLinkedDeliveryId}>
                  <SelectTrigger className="text-xs"><SelectValue placeholder="اختر تسليماً نشطاً..." /></SelectTrigger>
                  <SelectContent>
                    {deliveries.filter(d => d.status !== "إقفال").map(d => (
                      <SelectItem key={d.id} value={d.id} className="text-xs">
                        {d.id} — {d.recipientName} — {d.type} — {d.facility || "—"}
                      </SelectItem>
                    ))}
                    {deliveries.filter(d => d.status !== "إقفال").length === 0 && (
                      <SelectItem value="__none" disabled className="text-xs text-muted-foreground">لا توجد تسليمات نشطة</SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
              {(() => {
                const linkedDel = deliveries.find(d => d.id === returnLinkedDeliveryId)
                return linkedDel ? (
                  <div className="bg-muted/50 rounded-lg p-3 space-y-1 text-xs">
                    <div className="grid grid-cols-2 gap-2">
                      <div><span className="text-muted-foreground">المستلم:</span> <strong>{linkedDel.recipientName}</strong></div>
                      <div><span className="text-muted-foreground">الرقم الوظيفي:</span> <strong className="font-mono">{linkedDel.recipientId}</strong></div>
                      <div><span className="text-muted-foreground">الإدارة:</span> {linkedDel.department}</div>
                      <div><span className="text-muted-foreground">النوع:</span> {linkedDel.type}</div>
                      <div><span className="text-muted-foreground">المرفق:</span> {linkedDel.facility}</div>
                      <div><span className="text-muted-foreground">الموقع:</span> {linkedDel.location}</div>
                      <div><span className="text-muted-foreground">العدد:</span> {linkedDel.items?.length || linkedDel.keyCount}</div>
                      <div><span className="text-muted-foreground">التصنيف:</span> <Badge variant="outline" className="text-[10px]">{linkedDel.usageClassification}</Badge></div>
                    </div>
                  </div>
                ) : null
              })()}
              {!returnLinkedDeliveryId && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>اسم الموظف</Label><Input name="employeeName" required /></div>
                    <div className="space-y-2"><Label>الرقم الوظيفي</Label><Input name="employeeId" required /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>الجهة</Label><Input name="department" required /></div>
                    <div className="space-y-2">
                      <Label>نوع الاسترجاع</Label>
                      <Select name="returnType" defaultValue="مفتاح">
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="مفتاح">مفتاح</SelectItem>
                          <SelectItem value="بطاقة">بطاقة</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>عدد القطع</Label><Input name="numberOfItems" type="number" min={1} defaultValue={returnLinkedDeliveryId ? (deliveries.find(d => d.id === returnLinkedDeliveryId)?.items?.length || deliveries.find(d => d.id === returnLinkedDeliveryId)?.keyCount || 1) : 1} required /></div>
                <div className="space-y-2"><Label>رقم الطلب الأصلي</Label><Input name="originalRequest" placeholder="KC-XXX" defaultValue={deliveries.find(d => d.id === returnLinkedDeliveryId)?.linkedRequestId || ""} /></div>
              </div>
              <div className="space-y-2"><Label>سبب الاسترجاع</Label><Textarea name="returnReason" required /></div>
              <div className="space-y-2"><Label>مستلم العهدة</Label><Input name="custodian" required placeholder="اسم مستلم المفتاح/البطاقة" /></div>
              <div className="space-y-2"><Label>ملاحظات</Label><Textarea name="notes" /></div>
              <Button type="submit" className="w-full">تقديم طلب الاسترجاع</Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* ── Dialog: New Delivery Form ── */}
        <Dialog open={showDeliveryForm} onOpenChange={(v) => { setShowDeliveryForm(v); if (!v) { setDeliveryLinkedRequestId(""); setDeliveryEmployeeId(""); setDeliverySourceMode("request") } }}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir="rtl">
            <DialogHeader>
              <DialogTitle className="text-center text-base">نموذج تسليم مفتاح وإذن استخدام مكان</DialogTitle>
              <DialogDescription className="text-center">اختر مصدر بيانات المستلم: من طلب معتمد أو مباشرة من دليل الموظفين</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleNewDelivery} className="space-y-4">
              <div className="border border-info/30 rounded-xl overflow-hidden">
                <div className="bg-info/10 px-3 py-2 text-xs font-bold grid grid-flow-col auto-cols-max items-center gap-1">
                  <Link className="h-3.5 w-3.5 text-info" />
                  <span>① مصدر بيانات المستلم</span>
                </div>
                <div className="p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <Button type="button" variant={deliverySourceMode === "request" ? "default" : "outline"} size="sm" className="text-xs gap-1.5"
                      onClick={() => { setDeliverySourceMode("request"); setDeliveryEmployeeId("") }}>
                      <FileText className="h-3.5 w-3.5" /> من طلب معتمد
                    </Button>
                    <Button type="button" variant={deliverySourceMode === "employee" ? "default" : "outline"} size="sm" className="text-xs gap-1.5"
                      onClick={() => { setDeliverySourceMode("employee"); setDeliveryLinkedRequestId("") }}>
                      <User className="h-3.5 w-3.5" /> من دليل الموظفين
                    </Button>
                  </div>

                  {deliverySourceMode === "request" && (
                    <div className="space-y-1">
                      <Label className="text-xs">اختر الطلب المعتمد</Label>
                      <Select value={deliveryLinkedRequestId} onValueChange={(val) => {
                        setDeliveryLinkedRequestId(val)
                        const req = requests.find(r => r.id === val)
                        if (req) {
                          if (req.items && req.items.length > 0) {
                            setDeliveryKeys(req.items.map((item, idx) => ({
                              id: `k${idx + 1}`,
                              keyNumber: "",
                              facility: (item as any).facility || req.facility || "",
                              location: (item as any).location || req.location || "",
                              keyCount: 1,
                              usageReason: "عمل",
                            })))
                          } else {
                            setDeliveryKeys([{
                              id: "k1",
                              keyNumber: "",
                              facility: req.facility || "",
                              location: req.location || "",
                              keyCount: 1,
                              usageReason: "عمل",
                            }])
                          }
                        }
                      }}>
                        <SelectTrigger className="text-xs"><SelectValue placeholder="اختر طلباً لربطه..." /></SelectTrigger>
                        <SelectContent>
                          {requests.filter(r => r.status === "اعتماد" || r.status === "تنفيذ").map(r => (
                            <SelectItem key={r.id} value={r.id} className="text-xs">
                              {r.id} — {r.formNumber} — {r.requesterName} — {r.subject}
                            </SelectItem>
                          ))}
                          {requests.filter(r => r.status === "اعتماد" || r.status === "تنفيذ").length === 0 && (
                            <SelectItem value="__none" disabled className="text-xs text-muted-foreground">لا توجد طلبات معتمدة</SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {deliverySourceMode === "employee" && (
                    <div className="space-y-1">
                      <Label className="text-xs">اختر الموظف من الدليل</Label>
                      <Select value={deliveryEmployeeId} onValueChange={setDeliveryEmployeeId}>
                        <SelectTrigger className="text-xs"><SelectValue placeholder="ابحث واختر الموظف..." /></SelectTrigger>
                        <SelectContent>
                          {employeeDirectory.map(emp => (
                            <SelectItem key={emp.id} value={emp.id} className="text-xs">
                              {emp.id} — {emp.name} — {emp.administration}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              </div>

              {/* ② بيانات المستلم */}
              {(() => {
                const linkedReq = deliverySourceMode === "request" ? requests.find(r => r.id === deliveryLinkedRequestId) : null
                const empDirect = deliverySourceMode === "employee" ? deliveryEmployee : null
                const hasData = linkedReq || empDirect

                return hasData ? (
                  <div className="border border-success/30 rounded-xl overflow-hidden">
                    <div className="bg-success/10 px-3 py-2 text-xs font-bold grid grid-flow-col auto-cols-max items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                      <span>② بيانات المستلم {deliverySourceMode === "employee" ? "(من دليل الموظفين)" : "(من الطلب)"}</span>
                    </div>
                    <div className="p-4 grid grid-cols-3 gap-3 text-sm">
                      <div><span className="text-muted-foreground text-[10px] block">الاسم</span><span className="font-bold">{linkedReq?.requesterName || empDirect?.name}</span></div>
                      <div><span className="text-muted-foreground text-[10px] block">الرقم الوظيفي</span><span className="font-mono font-bold">{linkedReq?.employeeId || empDirect?.id}</span></div>
                      <div><span className="text-muted-foreground text-[10px] block">الإدارة</span><span>{linkedReq?.administration || empDirect?.administration}</span></div>
                      <div><span className="text-muted-foreground text-[10px] block">القسم</span><span>{linkedReq?.department || empDirect?.department}</span></div>
                      {linkedReq && <div><span className="text-muted-foreground text-[10px] block">المرفق</span><span className="font-bold text-primary">{linkedReq.facility || "—"}</span></div>}
                      {linkedReq && <div><span className="text-muted-foreground text-[10px] block">الموقع/الغرفة</span><span className="font-bold text-primary">{linkedReq.location || "—"}</span></div>}
                      {empDirect && <div><span className="text-muted-foreground text-[10px] block">الوظيفة</span><span>{empDirect.jobTitle}</span></div>}
                      {empDirect && <div><span className="text-muted-foreground text-[10px] block">الجوال</span><span className="font-mono">{empDirect.phone || "—"}</span></div>}
                    </div>
                  </div>
                ) : null
              })()}

              {/* ② التصنيف */}
              <div className="grid grid-cols-3 gap-3">
                {deliverySourceMode === "employee" && (
                  <div className="space-y-1">
                    <Label className="text-xs">نوع التسليم</Label>
                    <Select name="type" defaultValue="مفتاح">
                      <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="مفتاح">مفتاح</SelectItem>
                        <SelectItem value="بطاقة دخول">بطاقة دخول</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
                <div className="space-y-1">
                  <Label className="text-xs">التصنيف</Label>
                  <Select name="deliveryClassification" value={deliveryClassification} onValueChange={(v) => setDeliveryClassification(v as UsageClassification)}>
                    <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="دائم">دائم</SelectItem>
                      <SelectItem value="مؤقت">مؤقت</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {deliveryClassification === "مؤقت" && (
                  <div className="space-y-1">
                    <Label className="text-xs">المدة (بالأيام)</Label>
                    <Input name="deliveryTempDays" type="number" min={1} placeholder="عدد الأيام" required className="text-xs" />
                  </div>
                )}
              </div>

              {/* ③ بيانات المرفق والمفتاح */}
              <div className="border rounded-xl overflow-hidden">
                <div className="bg-muted/50 px-3 py-2 text-xs font-bold flex items-center justify-between">
                  <span>③ بيانات المرفق والمفتاح (يعبئها المسؤول)</span>
                  <Button type="button" size="sm" variant="outline" className="h-6 text-[10px] gap-1" onClick={addDeliveryKey}>
                    <Plus className="h-3 w-3" /> إضافة مفتاح آخر
                  </Button>
                </div>
                <div className="p-4 space-y-4">
                  {deliveryKeys.map((keyItem, idx) => (
                    <div key={keyItem.id} className={cn("space-y-3", idx > 0 && "border-t pt-4")}>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-primary">مفتاح #{idx + 1}</span>
                        {deliveryKeys.length > 1 && (
                          <Button type="button" size="sm" variant="ghost" className="h-6 text-[10px] text-destructive gap-1" onClick={() => removeDeliveryKey(keyItem.id)}>
                            <Trash2 className="h-3 w-3" /> حذف
                          </Button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1"><Label className="text-xs">اسم المرفق</Label><Input value={keyItem.facility} onChange={e => updateDeliveryKeyItem(keyItem.id, "facility", e.target.value)} required className="text-xs" placeholder="المبنى / المرفق" /></div>
                        <div className="space-y-1"><Label className="text-xs">رقم الغرفة/الموقع</Label><Input value={keyItem.location} onChange={e => updateDeliveryKeyItem(keyItem.id, "location", e.target.value)} required className="text-xs" placeholder="الطابق / الغرفة" /></div>
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        <div className="space-y-1"><Label className="text-xs">رقم المفتاح/البطاقة</Label><Input value={keyItem.keyNumber} onChange={e => updateDeliveryKeyItem(keyItem.id, "keyNumber", e.target.value)} required placeholder="MK-XXX" className="text-xs font-mono" /></div>
                        <div className="space-y-1"><Label className="text-xs">عدد المفاتيح</Label><Input type="number" min={1} value={keyItem.keyCount} onChange={e => updateDeliveryKeyItem(keyItem.id, "keyCount", parseInt(e.target.value) || 1)} className="text-xs" /></div>
                        <div className="space-y-1">
                          <Label className="text-xs">سبب الاستلام</Label>
                          <Select value={keyItem.usageReason} onValueChange={v => updateDeliveryKeyItem(keyItem.id, "usageReason", v)}>
                            <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {["عمل", "فعالية", "تدريب", "صيانة", "أخرى"].map(r => (
                                <SelectItem key={r} value={r}>{r}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                  ))}
                  <div className={`grid ${deliveryClassification === "مؤقت" ? "grid-cols-2" : "grid-cols-1"} gap-3`}>
                    <div className="space-y-1"><Label className="text-xs">بداية الاستخدام</Label><Input name="startDate" type="datetime-local" className="text-xs" /></div>
                    {deliveryClassification === "مؤقت" && (
                      <div className="space-y-1"><Label className="text-xs">نهاية الاستخدام</Label><Input name="endDate" type="datetime-local" className="text-xs" /></div>
                    )}
                  </div>
                  <div className="space-y-1"><Label className="text-xs">شروط خاصة</Label><Textarea name="specialConditions" rows={2} className="text-xs" placeholder="أي شروط خاصة بالمكان..." /></div>
                </div>
              </div>

              {/* ④ الاشتراطات والتعهدات */}
              <div className="border border-warning/30 rounded-xl overflow-hidden">
                <div className="bg-warning/10 px-3 py-2 text-xs font-bold grid grid-flow-col auto-cols-max items-center gap-1">
                  <Shield className="h-3.5 w-3.5 text-warning" />
                  <span>④ الاشتراطات والتعهدات (يقر بها المستلم عند التسليم)</span>
                </div>
                <div className="p-3 space-y-1.5 text-[11px] leading-relaxed">
                  {[
                    "العناية بالمكان والمحافظة على النظافة والترتيب وعدم العبث بالمرافق أو التجهيزات",
                    "عدم تسليم المفتاح أو نسخه أو تصويره أو تمكين أي شخص غير مخول من الدخول",
                    "الالتزام بفترة الاستخدام المحددة وعدم تمديدها إلا بموافقة/اعتماد رسمي",
                    "الإبلاغ الفوري عن أي عطل/حادث/تلف يحدث أثناء فترة الاستخدام",
                    "تحمل المسؤولية عن أي تلفيات أو فقد أو سوء استخدام",
                    "إرجاع المفتاح في الموعد المحدد وتسليم المكان بالحالة المستلمة",
                    "تطبيق الإجراءات النظامية عند عدم الإعادة خلال 24 ساعة",
                  ].map((item, i) => (
                    <div key={i} className="grid grid-cols-[auto_1fr] items-start gap-1.5">
                      <span className="text-warning font-bold shrink-0">{i + 1}.</span>
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
                <div className="px-3 pb-3">
                  <div className="bg-info/5 border border-info/20 rounded-lg p-2 text-[10px] text-muted-foreground">
                    ℹ️ سيتم عرض هذه التعهدات للمستلم عند مرحلة التسليم للإقرار والتوقيع عليها
                  </div>
                </div>
              </div>

              {/* ⑤ إقرار المُعِد */}
              <div className="border border-primary/30 rounded-xl overflow-hidden">
                <div className="bg-primary/10 px-3 py-2 text-xs font-bold">⑤ إقرار المُعِد (المسؤول)</div>
                <div className="p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1"><Label className="text-xs">اسم المُعِد (المسؤول)</Label><Input name="deliveredBy" required className="text-xs" /></div>
                    <div className="space-y-1"><Label className="text-xs">التاريخ</Label><Input type="date" defaultValue={new Date().toISOString().split("T")[0]} className="text-xs" name="prepDate" /></div>
                  </div>
                  <div className="space-y-1"><Label className="text-xs">الوظيفة</Label><Input name="jobTitle" className="text-xs" placeholder="مسؤول المفاتيح / فني التشغيل" /></div>
                  <div className="flex items-center gap-2 bg-warning/5 p-2 rounded-lg">
                    <Checkbox id="deliveryConfirmNew" required />
                    <label htmlFor="deliveryConfirmNew" className="text-xs font-medium">أقر بصحة البيانات المدخلة وأوافق على تقديم النموذج للمراجعة</label>
                  </div>
                </div>
              </div>

              <Button type="submit" className="w-full" disabled={deliverySourceMode === "request" ? !deliveryLinkedRequestId : !deliveryEmployeeId}>
                <FileText className="h-4 w-4 ml-1" />
                حفظ النموذج (مرحلة الإعداد)
              </Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* ── Dialog: Preview Delivery ── */}
        {previewDelivery && (
          <Sheet open={!!previewDelivery} onOpenChange={() => setPreviewDelivery(null)}>
            <SheetContent side="left" className="w-[520px] sm:max-w-[560px] p-0 flex flex-col gap-0" dir="rtl">
              <div className="bg-gradient-to-l from-primary/8 to-primary/3 px-5 pt-5 pb-4 border-b border-border/40">
                <SheetHeader className="space-y-1">
                  <SheetTitle className="flex items-center gap-2.5 text-base">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Eye className="h-4 w-4 text-primary" />
                    </div>
                    معاينة نموذج التسليم — {previewDelivery.id}
                  </SheetTitle>
                  <SheetDescription className="text-xs pr-[42px]">نموذج تسليم {previewDelivery.type} مع التعهدات والاعتمادات</SheetDescription>
                </SheetHeader>
                <div className="flex gap-2 mt-3 pr-[42px]">
                  <PrintShareButtons
                    title={`نموذج تسليم ${previewDelivery.type}`}
                    formCode={previewDelivery.id}
                    getPrintContent={() => getDeliveryPrintContent(previewDelivery)}
                  />
                </div>
              </div>
              <ScrollArea className="flex-1 px-5 py-4">
              <div className="space-y-4">
                <div className="border rounded-xl overflow-hidden">
                  <div className="bg-muted/50 px-3 py-2 text-xs font-bold">بيانات التسليم</div>
                  <div className="p-3 grid grid-cols-2 gap-3 text-sm">
                    <div><span className="text-muted-foreground">رقم النموذج:</span> <span className="font-mono font-bold text-primary">{previewDelivery.id}</span></div>
                    <div><span className="text-muted-foreground">النوع:</span> {previewDelivery.type}</div>
                    <div><span className="text-muted-foreground">التاريخ:</span> {previewDelivery.date}</div>
                    <div><span className="text-muted-foreground">المستلم:</span> {previewDelivery.recipientName}</div>
                    <div><span className="text-muted-foreground">الرقم الوظيفي:</span> {previewDelivery.recipientId}</div>
                    <div><span className="text-muted-foreground">الإدارة:</span> {previewDelivery.administration}</div>
                    <div><span className="text-muted-foreground">القسم:</span> {previewDelivery.department}</div>
                    <div><span className="text-muted-foreground">المسلّم:</span> {previewDelivery.deliveredBy || "—"}</div>
                    <div><span className="text-muted-foreground">التعهد:</span> {previewDelivery.commitmentAccepted ? <Badge className="bg-success/15 text-success text-[10px]">تم التعهد ✓</Badge> : "لم يتعهد"}</div>
                  </div>
                </div>

                <div className="border rounded-xl overflow-hidden">
                  <div className="bg-muted/50 px-3 py-2 text-xs font-bold">المفاتيح/البطاقات المسلّمة</div>
                  <Table>
                    <TableHeader>
                      <TableRow className="text-[11px]">
                        <TableHead className="text-right">#</TableHead>
                        <TableHead className="text-right">رقم المفتاح</TableHead>
                        <TableHead className="text-right">المرفق</TableHead>
                        <TableHead className="text-right">الموقع</TableHead>
                        <TableHead className="text-right">العدد</TableHead>
                        <TableHead className="text-right">السبب</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(previewDelivery.items && previewDelivery.items.length > 0 ? previewDelivery.items : [{
                        id: "1", keyNumber: previewDelivery.keyNumber, facility: previewDelivery.facility,
                        location: previewDelivery.location, keyCount: previewDelivery.keyCount, usageReason: previewDelivery.usageReason
                      }]).map((item, idx) => (
                        <TableRow key={item.id} className="text-xs">
                          <TableCell>{idx + 1}</TableCell>
                          <TableCell className="font-mono font-bold">{item.keyNumber}</TableCell>
                          <TableCell>{item.facility}</TableCell>
                          <TableCell>{item.location}</TableCell>
                          <TableCell>{item.keyCount}</TableCell>
                          <TableCell>{item.usageReason}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                <div className="border border-warning/30 rounded-xl overflow-hidden">
                  <div className="bg-warning/10 px-3 py-2 text-xs font-bold grid grid-flow-col auto-cols-max items-center gap-1">
                    <Shield className="h-3.5 w-3.5 text-warning" /> الاشتراطات والتعهدات
                  </div>
                  <div className="p-3 space-y-1 text-[11px]">
                    {commitments.map((c, i) => (
                      <div key={i} className="grid grid-cols-[auto_1fr] items-start gap-1.5">
                        <span className="text-warning font-bold shrink-0">{i + 1}.</span>
                        <span>{c}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border border-primary/30 rounded-xl overflow-hidden">
                  <div className="bg-primary/10 px-3 py-2 text-xs font-bold grid grid-flow-col auto-cols-max items-center gap-1">
                    <FileText className="h-3.5 w-3.5 text-primary" /> إقرار المستلم بالاستلام والتعهد
                  </div>
                  <div className="p-4 space-y-3">
                    {previewDelivery.commitmentAccepted ? (
                      <>
                        <div className="bg-muted/30 rounded-lg p-3 text-xs leading-relaxed">
                          أقر أنا الموقع أدناه <span className="font-bold text-primary">{previewDelivery.recipientName}</span> بالرقم الوظيفي <span className="font-mono font-bold">{previewDelivery.recipientId}</span> باستلام {previewDelivery.items && previewDelivery.items.length > 1 ? `عدد (${previewDelivery.items.length}) مفاتيح/بطاقات` : <>{previewDelivery.type === "مفتاح" ? "المفتاح" : "بطاقة الدخول"} رقم <span className="font-mono font-bold text-primary">{previewDelivery.keyNumber}</span></>} الموضحة أعلاه، وأتعهد بالالتزام بجميع الاشتراطات والتعهدات المذكورة أعلاه وأتحمل كامل المسؤولية عن أي مخالفة أو إهمال.
                        </div>
                        <div className="grid grid-cols-2 gap-4 pt-2">
                          <div className="border border-dashed border-muted-foreground/30 rounded-lg p-3 text-center space-y-4">
                            <p className="text-xs font-bold text-muted-foreground">توقيع المستلم</p>
                            <div className="h-8" />
                            <div className="border-t border-muted-foreground/40 pt-1">
                              <p className="text-[10px] text-muted-foreground">{previewDelivery.recipientName}</p>
                              <p className="text-[10px] text-muted-foreground">{previewDelivery.date}</p>
                            </div>
                          </div>
                          <div className="border border-dashed border-muted-foreground/30 rounded-lg p-3 text-center space-y-4">
                            <p className="text-xs font-bold text-muted-foreground">توقيع المُسلّم (المسؤول)</p>
                            <div className="h-8" />
                            <div className="border-t border-muted-foreground/40 pt-1">
                              <p className="text-[10px] text-muted-foreground">{previewDelivery.deliveredBy || "—"}</p>
                              <p className="text-[10px] text-muted-foreground">{previewDelivery.date}</p>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 bg-success/10 border border-success/30 rounded-lg p-2">
                          <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
                          <span className="text-xs font-medium text-success">تم الإقرار والموافقة على جميع الاشتراطات والتعهدات من المستلم</span>
                        </div>
                      </>
                    ) : (
                      <div className="bg-warning/10 border border-warning/30 rounded-lg p-3 text-center space-y-2">
                        <p className="text-xs font-bold text-warning">⏳ في انتظار إقرار المستلم</p>
                        <p className="text-[10px] text-muted-foreground">سيتم عرض الإقرار والتوقيعات عند وصول النموذج لمرحلة التسليم وموافقة المستلم</p>
                      </div>
                    )}
                  </div>
                </div>

                <ApprovalsTable approvals={previewDelivery.approvals} />

                <div className="border rounded-xl overflow-hidden p-4">
                  <AttachmentManager
                    recordId={previewDelivery.id}
                    attachments={(previewDelivery.attachments || []) as AttachmentInfo[]}
                    onAttachmentsChange={(atts) => updateDelivery(previewDelivery.id, { attachments: atts } as any)}
                  />
                </div>

                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm">خريطة التدفق</CardTitle></CardHeader>
                  <CardContent>
                    <WorkflowMap steps={deliveryWorkflowSteps} currentStep={previewDelivery.status} />
                  </CardContent>
                </Card>
              </div>
              </ScrollArea>
              <div className="border-t border-border/40 px-5 py-3 bg-card/80">
                <Button variant="outline" className="w-full h-9 text-sm" onClick={() => setPreviewDelivery(null)}>إغلاق</Button>
              </div>
            </SheetContent>
          </Sheet>
        )}

        {/* ── Dialog: Edit Delivery ── */}
        {editDeliveryRecord && (
          <Dialog open={!!editDeliveryRecord} onOpenChange={() => { setEditDeliveryRecord(null); setEditSourceMode("current"); setEditEmployeeId("") }}>
            <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto" dir="rtl">
              <DialogHeader>
                <DialogTitle>تعديل نموذج التسليم — {editDeliveryRecord.id}</DialogTitle>
                <DialogDescription>تعديل بيانات نموذج التسليم {editDeliveryRecord.id}</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleEditDeliverySubmit} className="space-y-4">
                <div className="border border-info/30 rounded-xl overflow-hidden">
                  <div className="bg-info/10 px-3 py-2 text-xs font-bold grid grid-flow-col auto-cols-max items-center gap-1">
                    <Link className="h-3.5 w-3.5 text-info" />
                    <span>① مصدر بيانات المستلم</span>
                  </div>
                  <div className="p-4 space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      <Button type="button" variant={editSourceMode === "current" ? "default" : "outline"} size="sm" className="text-xs gap-1.5"
                        onClick={() => { setEditSourceMode("current"); setEditEmployeeId("") }}>
                        <User className="h-3.5 w-3.5" /> البيانات الحالية
                      </Button>
                      <Button type="button" variant={editSourceMode === "employee" ? "default" : "outline"} size="sm" className="text-xs gap-1.5"
                        onClick={() => setEditSourceMode("employee")}>
                        <User className="h-3.5 w-3.5" /> تغيير من دليل الموظفين
                      </Button>
                    </div>

                    {editSourceMode === "employee" && (
                      <div className="space-y-1">
                        <Label className="text-xs">اختر الموظف من الدليل</Label>
                        <Select value={editEmployeeId} onValueChange={setEditEmployeeId}>
                          <SelectTrigger className="text-xs"><SelectValue placeholder="ابحث واختر الموظف..." /></SelectTrigger>
                          <SelectContent>
                            {employeeDirectory.map(emp => (
                              <SelectItem key={emp.id} value={emp.id} className="text-xs">
                                {emp.id} — {emp.name} — {emp.administration}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>
                </div>

                {(() => {
                  const empData = editSourceMode === "employee" && editEmployee ? {
                    name: editEmployee.name, id: editEmployee.id, administration: editEmployee.administration,
                    department: editEmployee.department, jobTitle: editEmployee.jobTitle, phone: editEmployee.phone
                  } : {
                    name: editDeliveryRecord.recipientName, id: editDeliveryRecord.recipientId, administration: editDeliveryRecord.administration,
                    department: editDeliveryRecord.department, jobTitle: editDeliveryRecord.jobTitle, phone: editDeliveryRecord.phone
                  }
                  return (
                    <div className="border border-success/30 rounded-xl overflow-hidden">
                      <div className="bg-success/10 px-3 py-2 text-xs font-bold grid grid-flow-col auto-cols-max items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                        <span>② بيانات المستلم {editSourceMode === "employee" && editEmployee ? "(من دليل الموظفين)" : "(الحالية)"}</span>
                      </div>
                      <div className="p-4 grid grid-cols-2 gap-3 text-sm">
                        <div><span className="text-muted-foreground text-xs">الاسم:</span> <span className="font-bold text-sm">{empData.name}</span></div>
                        <div><span className="text-muted-foreground text-xs">الرقم الوظيفي:</span> <span className="font-mono font-bold">{empData.id}</span></div>
                        <div><span className="text-muted-foreground text-xs">الإدارة:</span> {empData.administration}</div>
                        <div><span className="text-muted-foreground text-xs">القسم:</span> {empData.department}</div>
                        <div><span className="text-muted-foreground text-xs">الوظيفة:</span> {empData.jobTitle}</div>
                        <div><span className="text-muted-foreground text-xs">الجوال:</span> {empData.phone || "—"}</div>
                        {editSourceMode !== "employee" && (
                          <div className="col-span-2">
                            <div className="space-y-1"><Label className="text-xs">اسم المستلم (قابل للتعديل)</Label><Input name="recipientName" defaultValue={editDeliveryRecord.recipientName} className="text-xs" /></div>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })()}

                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">التصنيف</Label>
                    <select name="editClassification" defaultValue={editDeliveryRecord.usageClassification} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-xs ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      onChange={(e) => {
                        const el = e.target.closest("form")
                        const tempField = el?.querySelector("[name='editTempDays']") as HTMLElement
                        const endField = el?.querySelector("[name='editEndDate']")?.closest(".space-y-1") as HTMLElement
                        if (e.target.value === "مؤقت") {
                          if (tempField) tempField.style.display = ""
                          if (endField) endField.style.display = ""
                        } else {
                          if (tempField) tempField.style.display = "none"
                          if (endField) endField.style.display = "none"
                        }
                      }}
                    >
                      <option value="دائم">دائم</option>
                      <option value="مؤقت">مؤقت</option>
                    </select>
                  </div>
                  <div className="space-y-1" style={{ display: editDeliveryRecord.usageClassification === "مؤقت" ? "" : "none" }}>
                    <Label className="text-xs">المدة (بالأيام)</Label>
                    <Input name="editTempDays" type="number" min={1} defaultValue={editDeliveryRecord.tempDurationDays || ""} className="text-xs" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">سبب الاستلام</Label>
                    <select name="editUsageReason" defaultValue={editDeliveryRecord.usageReason} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-xs ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      {["عمل", "فعالية", "تدريب", "صيانة", "أخرى"].map(r => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="border rounded-xl overflow-hidden">
                  <div className="bg-muted/50 px-3 py-2 text-xs font-bold flex items-center justify-between">
                    <span>③ بيانات المرفق والمفتاح</span>
                    <Button type="button" size="sm" variant="outline" className="h-6 text-[10px] gap-1" onClick={() => setEditDeliveryKeys(prev => [...prev, { id: `ek${Date.now()}`, keyNumber: "", facility: "", location: "", keyCount: 1, usageReason: "عمل" }])}>
                      <Plus className="h-3 w-3" /> إضافة مفتاح آخر
                    </Button>
                  </div>
                  <div className="p-4 space-y-4">
                    {editDeliveryKeys.map((keyItem, idx) => (
                      <div key={keyItem.id} className={cn("space-y-3", idx > 0 && "border-t pt-4")}>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-primary">مفتاح #{idx + 1}</span>
                          {editDeliveryKeys.length > 1 && (
                            <Button type="button" size="sm" variant="ghost" className="h-6 text-[10px] text-destructive gap-1" onClick={() => setEditDeliveryKeys(prev => prev.filter(k => k.id !== keyItem.id))}>
                              <Trash2 className="h-3 w-3" /> حذف
                            </Button>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1"><Label className="text-xs">اسم المرفق</Label><Input value={keyItem.facility} onChange={e => setEditDeliveryKeys(prev => prev.map(k => k.id === keyItem.id ? { ...k, facility: e.target.value } : k))} required className="text-xs" placeholder="المبنى / المرفق" /></div>
                          <div className="space-y-1"><Label className="text-xs">رقم الغرفة/الموقع</Label><Input value={keyItem.location} onChange={e => setEditDeliveryKeys(prev => prev.map(k => k.id === keyItem.id ? { ...k, location: e.target.value } : k))} required className="text-xs" placeholder="الطابق / الغرفة" /></div>
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                          <div className="space-y-1"><Label className="text-xs">رقم المفتاح/البطاقة</Label><Input value={keyItem.keyNumber} onChange={e => setEditDeliveryKeys(prev => prev.map(k => k.id === keyItem.id ? { ...k, keyNumber: e.target.value } : k))} required placeholder="MK-XXX" className="text-xs font-mono" /></div>
                          <div className="space-y-1"><Label className="text-xs">عدد المفاتيح</Label><Input type="number" min={1} value={keyItem.keyCount} onChange={e => setEditDeliveryKeys(prev => prev.map(k => k.id === keyItem.id ? { ...k, keyCount: parseInt(e.target.value) || 1 } : k))} className="text-xs" /></div>
                          <div className="space-y-1">
                            <Label className="text-xs">سبب الاستلام</Label>
                            <select value={keyItem.usageReason} onChange={e => setEditDeliveryKeys(prev => prev.map(k => k.id === keyItem.id ? { ...k, usageReason: e.target.value } : k))} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-xs ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                              {["عمل", "فعالية", "تدريب", "صيانة", "أخرى"].map(r => (
                                <option key={r} value={r}>{r}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>
                    ))}
                    <div className={`grid ${editDeliveryRecord.usageClassification === "مؤقت" ? "grid-cols-2" : "grid-cols-1"} gap-3`}>
                      <div className="space-y-1"><Label className="text-xs">بداية الاستخدام</Label><Input name="editStartDate" type="datetime-local" defaultValue={editDeliveryRecord.startDate || ""} className="text-xs" /></div>
                      <div className="space-y-1" style={{ display: editDeliveryRecord.usageClassification === "مؤقت" ? "" : "none" }}>
                        <Label className="text-xs">نهاية الاستخدام</Label><Input name="editEndDate" type="datetime-local" defaultValue={editDeliveryRecord.endDate || ""} className="text-xs" />
                      </div>
                    </div>
                    <div className="space-y-1"><Label className="text-xs">شروط خاصة</Label><Textarea name="editSpecialConditions" rows={2} className="text-xs" defaultValue={editDeliveryRecord.specialConditions || ""} /></div>
                  </div>
                </div>

                <div className="border rounded-xl overflow-hidden">
                  <div className="bg-muted/50 px-3 py-2 text-xs font-bold">④ بيانات المُعِد (المسؤول)</div>
                  <div className="p-4 grid grid-cols-2 gap-3">
                    <div className="space-y-1"><Label className="text-xs">اسم المُعِد</Label><Input name="deliveredBy" defaultValue={editDeliveryRecord.deliveredBy} required className="text-xs" /></div>
                    <div className="space-y-1"><Label className="text-xs">التاريخ</Label><Input type="date" defaultValue={editDeliveryRecord.date} className="text-xs" name="prepDate" /></div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Button type="button" variant="outline" onClick={() => { setEditDeliveryRecord(null); setEditSourceMode("current"); setEditEmployeeId("") }}>إلغاء</Button>
                  <Button type="submit">حفظ التعديلات</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        )}

        {/* ── Dialog: Cancel Delivery with Reason ── */}
        {cancelDeliveryRecord && (
          <Dialog open={!!cancelDeliveryRecord} onOpenChange={() => { setCancelDeliveryRecord(null); setCancelReason("") }}>
            <DialogContent className="max-w-md" dir="rtl">
              <DialogHeader>
                <DialogTitle className="text-destructive grid grid-flow-col auto-cols-max items-center gap-2">
                  <XCircle className="h-5 w-5" /> إلغاء التسليم — {cancelDeliveryRecord.id}
                </DialogTitle>
                <DialogDescription>سيتم إلغاء تسليم {cancelDeliveryRecord.type} ({cancelDeliveryRecord.keyNumber}) للموظف {cancelDeliveryRecord.recipientName}</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3 text-sm">
                  <p className="font-bold text-destructive mb-1">تنبيه:</p>
                  <p className="text-muted-foreground text-xs">سيتم إلغاء نموذج التسليم وتسجيل سبب الإلغاء في الملاحظات.</p>
                </div>
                <div className="space-y-2">
                  <Label>سبب الإلغاء <span className="text-destructive">*</span></Label>
                  <Textarea value={cancelReason} onChange={e => setCancelReason(e.target.value)} placeholder="اذكر سبب إلغاء التسليم بالتفصيل..." rows={3} required />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Button variant="outline" onClick={() => { setCancelDeliveryRecord(null); setCancelReason("") }}>تراجع</Button>
                  <Button variant="destructive" onClick={handleCancelDeliveryConfirm} disabled={!cancelReason.trim()}>تأكيد الإلغاء</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}

        {/* ── Dialog: Cancel Request with Reason ── */}
        {cancelRequest && (
          <Dialog open={!!cancelRequest} onOpenChange={() => { setCancelRequest(null); setCancelRequestReason("") }}>
            <DialogContent className="max-w-md" dir="rtl">
              <DialogHeader>
                <DialogTitle className="text-destructive grid grid-flow-col auto-cols-max items-center gap-2">
                  <XCircle className="h-5 w-5" /> إلغاء الطلب — {cancelRequest.id}
                </DialogTitle>
                <DialogDescription>سيتم إلغاء طلب {cancelRequest.type} — {cancelRequest.subject}</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3 text-sm">
                  <p className="font-bold text-destructive mb-1">تنبيه:</p>
                  <p className="text-muted-foreground text-xs">سيتم إلغاء الطلب وتسجيل سبب الإلغاء.</p>
                </div>
                <div className="space-y-2">
                  <Label>سبب الإلغاء <span className="text-destructive">*</span></Label>
                  <Textarea value={cancelRequestReason} onChange={e => setCancelRequestReason(e.target.value)} placeholder="اذكر سبب الإلغاء بالتفصيل..." rows={3} required />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Button variant="outline" onClick={() => { setCancelRequest(null); setCancelRequestReason("") }}>تراجع</Button>
                  <Button variant="destructive" onClick={handleCancelRequestConfirm} disabled={!cancelRequestReason.trim()}>تأكيد الإلغاء</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}

        {/* ── Dialog: Edit Request ── */}
        {editRequest && (
          <Dialog open={!!editRequest} onOpenChange={() => setEditRequest(null)}>
            <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto" dir="rtl">
              <DialogHeader>
                <DialogTitle>تعديل الطلب — {editRequest.id}</DialogTitle>
                <DialogDescription>تعديل بيانات طلب {editRequest.type} — {editRequest.formNumber}</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleEditRequestSubmit} className="space-y-4">
                <div className="border border-success/30 rounded-xl overflow-hidden">
                  <div className="bg-success/10 px-3 py-2 text-xs font-bold">بيانات مقدم الطلب (غير قابلة للتعديل)</div>
                  <div className="p-3 grid grid-cols-2 gap-2 text-sm">
                    <div><span className="text-muted-foreground text-xs">الاسم:</span> <span className="font-bold">{editRequest.requesterName}</span></div>
                    <div><span className="text-muted-foreground text-xs">الرقم الوظيفي:</span> <span className="font-mono font-bold">{editRequest.employeeId}</span></div>
                    <div><span className="text-muted-foreground text-xs">الإدارة:</span> {editRequest.administration}</div>
                    <div><span className="text-muted-foreground text-xs">القسم:</span> {editRequest.department}</div>
                  </div>
                </div>
                <div className="space-y-2"><Label>الموضوع</Label><Input name="subject" defaultValue={editRequest.subject} required /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2"><Label>المرفق</Label><Input name="facility" defaultValue={editRequest.facility} required /></div>
                  <div className="space-y-2"><Label>الموقع</Label><Input name="location" defaultValue={editRequest.location} required /></div>
                </div>
                <div className="space-y-2"><Label>السبب</Label><Input name="reason" defaultValue={editRequest.reason} /></div>
                <div className="space-y-2"><Label>التفاصيل</Label><Textarea name="details" defaultValue={editRequest.details} rows={3} /></div>
                <div className="grid grid-cols-2 gap-3">
                  <Button type="button" variant="outline" onClick={() => setEditRequest(null)}>إلغاء</Button>
                  <Button type="submit">حفظ التعديلات</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        )}

        {/* ── Dialog: View Return Detail ── */}
        {viewReturnDetail && (
          <Sheet open={!!viewReturnDetail} onOpenChange={() => setViewReturnDetail(null)}>
            <SheetContent side="left" className="w-[520px] sm:max-w-[560px] p-0 flex flex-col gap-0" dir="rtl">
              <div className="bg-gradient-to-l from-primary/8 to-primary/3 px-5 pt-5 pb-4 border-b border-border/40">
                <SheetHeader className="space-y-1">
                  <SheetTitle className="flex items-center gap-2.5 text-base">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Eye className="h-4 w-4 text-primary" />
                    </div>
                    معاينة طلب الاسترجاع — {viewReturnDetail.id}
                  </SheetTitle>
                  <SheetDescription className="text-xs pr-[42px]">نموذج استرجاع {viewReturnDetail.returnType} — {viewReturnDetail.employeeName}</SheetDescription>
                </SheetHeader>
                <div className="flex gap-2 mt-3 pr-[42px]">
                  <PrintShareButtons
                    title={`نموذج استرجاع ${viewReturnDetail.returnType}`}
                    formCode={viewReturnDetail.id}
                    getPrintContent={() => getReturnPrintContent(viewReturnDetail)}
                  />
                </div>
              </div>
              <ScrollArea className="flex-1 px-5 py-4">
              <div className="space-y-4">
                <div className="border rounded-xl overflow-hidden">
                  <div className="bg-muted/50 px-3 py-2 text-xs font-bold">بيانات الاسترجاع</div>
                  <div className="p-3 grid grid-cols-2 gap-3 text-sm">
                    <div><span className="text-muted-foreground">رقم الطلب:</span> <span className="font-mono font-bold text-primary">{viewReturnDetail.id}</span></div>
                    <div><span className="text-muted-foreground">النوع:</span> {viewReturnDetail.returnType}</div>
                    <div><span className="text-muted-foreground">التاريخ:</span> {viewReturnDetail.returnDate}</div>
                    <div><span className="text-muted-foreground">الموظف:</span> {viewReturnDetail.employeeName}</div>
                    <div><span className="text-muted-foreground">الرقم الوظيفي:</span> {viewReturnDetail.employeeId}</div>
                    <div><span className="text-muted-foreground">الجهة:</span> {viewReturnDetail.department}</div>
                    <div><span className="text-muted-foreground">عدد القطع:</span> {viewReturnDetail.numberOfItems}</div>
                    <div><span className="text-muted-foreground">الطلب الأصلي:</span> {viewReturnDetail.originalRequestId || "—"}</div>
                    <div className="col-span-2"><span className="text-muted-foreground">السبب:</span> {viewReturnDetail.returnReason}</div>
                    <div><span className="text-muted-foreground">مستلم العهدة:</span> {viewReturnDetail.custodian}</div>
                    <div><span className="text-muted-foreground">الحالة:</span> <Badge className={cn("text-[10px]", statusColor(viewReturnDetail.status))}>{viewReturnDetail.status}</Badge></div>
                  </div>
                </div>
                {viewReturnDetail.notes && (
                  <div className="border rounded-xl overflow-hidden">
                    <div className="bg-muted/50 px-3 py-2 text-xs font-bold">ملاحظات</div>
                    <div className="p-3 text-sm">{viewReturnDetail.notes}</div>
                  </div>
                )}
                <div className="border rounded-xl overflow-hidden p-4">
                  <AttachmentManager
                    recordId={viewReturnDetail.id}
                    attachments={(viewReturnDetail.attachments || []) as AttachmentInfo[]}
                    onAttachmentsChange={(atts) => updateReturn(viewReturnDetail.id, { attachments: atts } as any)}
                  />
                </div>

                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm">خريطة التدفق</CardTitle></CardHeader>
                  <CardContent>
                    <WorkflowMap steps={returnWorkflowSteps} currentStep={viewReturnDetail.status} />
                  </CardContent>
                </Card>
              </div>
              </ScrollArea>
              <div className="border-t border-border/40 px-5 py-3 bg-card/80">
                <Button variant="outline" className="w-full h-9 text-sm" onClick={() => setViewReturnDetail(null)}>إغلاق</Button>
              </div>
            </SheetContent>
          </Sheet>
        )}

        {/* ── Dialog: Edit Return ── */}
        {editReturnRecord && (
          <Dialog open={!!editReturnRecord} onOpenChange={() => setEditReturnRecord(null)}>
            <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto" dir="rtl">
              <DialogHeader>
                <DialogTitle>تعديل طلب الاسترجاع — {editReturnRecord.id}</DialogTitle>
                <DialogDescription>تعديل بيانات الاسترجاع</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleEditReturnSubmit} className="space-y-4">
                <div className="border border-success/30 rounded-xl overflow-hidden">
                  <div className="bg-success/10 px-3 py-2 text-xs font-bold">بيانات الموظف</div>
                  <div className="p-3 grid grid-cols-2 gap-2 text-sm">
                    <div><span className="text-muted-foreground text-xs">الاسم:</span> <span className="font-bold">{editReturnRecord.employeeName}</span></div>
                    <div><span className="text-muted-foreground text-xs">الرقم الوظيفي:</span> <span className="font-mono font-bold">{editReturnRecord.employeeId}</span></div>
                    <div><span className="text-muted-foreground text-xs">الجهة:</span> {editReturnRecord.department}</div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2"><Label>عدد القطع</Label><Input name="numberOfItems" type="number" min={1} defaultValue={editReturnRecord.numberOfItems} required /></div>
                  <div className="space-y-2"><Label>مستلم العهدة</Label><Input name="custodian" defaultValue={editReturnRecord.custodian} required /></div>
                </div>
                <div className="space-y-2"><Label>سبب الاسترجاع</Label><Textarea name="returnReason" defaultValue={editReturnRecord.returnReason} required /></div>
                <div className="space-y-2"><Label>ملاحظات</Label><Textarea name="notes" defaultValue={editReturnRecord.notes || ""} /></div>
                <div className="grid grid-cols-2 gap-3">
                  <Button type="button" variant="outline" onClick={() => setEditReturnRecord(null)}>إلغاء</Button>
                  <Button type="submit">حفظ التعديلات</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        )}

        {/* ── Dialog: Cancel Return with Reason ── */}
        {cancelReturnRecord && (
          <Dialog open={!!cancelReturnRecord} onOpenChange={() => { setCancelReturnRecord(null); setCancelReturnReason("") }}>
            <DialogContent className="max-w-md" dir="rtl">
              <DialogHeader>
                <DialogTitle className="text-destructive grid grid-flow-col auto-cols-max items-center gap-2">
                  <XCircle className="h-5 w-5" /> إلغاء طلب الاسترجاع — {cancelReturnRecord.id}
                </DialogTitle>
                <DialogDescription>سيتم إلغاء طلب استرجاع {cancelReturnRecord.returnType} للموظف {cancelReturnRecord.employeeName}</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3 text-sm">
                  <p className="font-bold text-destructive mb-1">تنبيه:</p>
                  <p className="text-muted-foreground text-xs">سيتم إلغاء طلب الاسترجاع وتسجيل سبب الإلغاء.</p>
                </div>
                <div className="space-y-2">
                  <Label>سبب الإلغاء <span className="text-destructive">*</span></Label>
                  <Textarea value={cancelReturnReason} onChange={e => setCancelReturnReason(e.target.value)} placeholder="اذكر سبب الإلغاء بالتفصيل..." rows={3} required />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Button variant="outline" onClick={() => { setCancelReturnRecord(null); setCancelReturnReason("") }}>تراجع</Button>
                  <Button variant="destructive" onClick={handleCancelReturnConfirm} disabled={!cancelReturnReason.trim()}>تأكيد الإلغاء</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>
      </Layout>
  )
}
