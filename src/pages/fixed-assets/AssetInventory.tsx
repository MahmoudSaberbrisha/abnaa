import { useMemo, useState, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import {
  ShieldCheck, QrCode, Plus, Eye, CheckCircle, XCircle, Search, AlertTriangle,
  TrendingUp, ArrowRight, Download, Printer, Filter, Building2, BarChart3,
  Trash2, Play, Clock, ScanLine, MapPin, User, CalendarDays, Activity,
  RefreshCw, PackageCheck, UserCheck, ClipboardCheck, FileText, Settings,
  ArrowLeftRight, Archive, Boxes, ChevronRight, Clipboard,
  PackageSearch, Scan, CircleCheck, CircleX, CircleDot, Handshake, CheckCircle2
} from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { type InventoryCampaign, getCampaignStatusColor } from "@/utils/assetExtendedHelpers"
import { formatCurrency, branches, costCenters, type Asset } from "@/utils/assetHelpers"
import { useAssets } from "@/hooks/useAssetsData"
import { mapDbAssetToUi } from "@/utils/assetHelpers"
import { StatCard } from "@/components/StatCard"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"
import {
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid
} from "recharts"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

const COLORS = ["hsl(142,44%,28%)", "hsl(45,85%,55%)", "hsl(0,65%,50%)", "hsl(200,60%,50%)", "hsl(280,50%,55%)"]

// ─── Types ───
type ScanResult = "مطابق" | "منقول" | "مفقود" | "غير معرّف"
type CampaignStatus = "مخططة" | "قيد التنفيذ" | "مكتملة" | "ملغاة" | "معلقة"
type CampaignType = "دوري" | "مفاجئ" | "مستمر" | "انتقالي"

interface ScannedAsset {
  assetId: string
  assetName: string
  expectedLocation: string
  actualLocation: string
  result: ScanResult
  scannedAt: string
  scannedBy: string
  condition: string
  notes: string
  custodian?: string
  custodyVerified?: boolean
}

interface CampaignFull extends InventoryCampaign {
  type: CampaignType
  branch: string
  costCenter: string
  progress: number
  scannedAssets: ScannedAsset[]
  custodyScope?: boolean
  transitionPhase?: "pre-automation" | "post-automation" | "reconciliation"
  custodyAssigned?: boolean
}

type PhysicalStatus = "موجود" | "مفقود" | "تالف" | "منقول"
type CustodyAction = "تثبيت عهدة" | "نقل عهدة" | "استرجاع" | "شطب" | "بدون إجراء"

// ─── Transition Item (for current assets before automation) ───
interface TransitionItem {
  id: string
  assetId: string
  assetName: string
  category: string
  currentHolder: string
  department: string
  location: string
  physicalStatus: PhysicalStatus
  custodyAction: CustodyAction
  newCustodian?: string
  notes: string
  verified: boolean
  verifiedDate?: string
  custodyAssigned?: boolean
  isManual?: boolean
  serialNumber?: string
  quantity?: number
  registeredInSystem?: boolean
}

// ─── Initial data is now built inside the component from live DB assets ───

// ─── AI Actions ───
const inventoryAIActions: AIQuickAction[] = [
  { id: "accuracy", label: "تحليل دقة الجرد", icon: ShieldCheck, color: "text-primary", bgColor: "bg-primary/10", prompt: "حلل دقة عمليات الجرد ونسب المطابقة والفروقات وقدم توصيات لتحسين الدقة وفق ISO 55001" },
  { id: "missing", label: "تحليل المفقودات", icon: AlertTriangle, color: "text-destructive", bgColor: "bg-destructive/10", prompt: "حلل الأصول المفقودة والمنقولة وقدم توصيات للحد من الفقدان وتعزيز الرقابة وخطة التحقيق" },
  { id: "transition", label: "خطة الجرد الانتقالي", icon: ArrowLeftRight, color: "text-warning", bgColor: "bg-warning/10", prompt: "اقترح خطة تفصيلية لتنفيذ الجرد الانتقالي وحصر الأصناف الحالية وتسليمها كعُهد للموظفين وفق أفضل ممارسات إدارة التغيير" },
  { id: "custody", label: "تحليل العُهد والحيازة", icon: UserCheck, color: "text-success", bgColor: "bg-success/10", prompt: "حلل حالة العُهد والحيازة الحالية واقترح آلية لتسوية الفروقات وتحديث سجلات العهد بعد الجرد" },
]

// ─── Component ───
export default function AssetInventory() {
  const { data: dbAssets } = useAssets()
  const allAssets = useMemo(() => (dbAssets || []).map(mapDbAssetToUi), [dbAssets])

  const buildInitialCampaigns = useCallback((): CampaignFull[] => {
    const sample = allAssets.slice(0, 6)
    return [
      {
        id: "INV-2025-001", name: "جرد سنوي شامل - المقر الرئيسي", scope: "جميع الأصول في المقر الرئيسي",
        startDate: "2025-01-15", endDate: "2025-01-25", assignedTo: ["فريق الجرد الأول", "فريق الجرد الثاني"],
        status: "مكتملة", totalAssets: 45, scanned: 45, matched: 40, moved: 3, missing: 1, unidentified: 1,
        type: "دوري", branch: "المقر الرئيسي", costCenter: "", progress: 100, custodyScope: true,
        scannedAssets: sample.slice(0, 5).map((a, i) => ({
          assetId: a.id, assetName: a.name, expectedLocation: a.location, actualLocation: i === 3 ? "مستودع الفرع" : a.location,
          result: (i === 3 ? "منقول" : i === 4 ? "مفقود" : "مطابق") as ScanResult,
          scannedAt: `2025-01-${16 + i} 10:${30 + i * 5}`, scannedBy: "فريق الجرد الأول",
          condition: a.condition, notes: i === 4 ? "لم يتم العثور على الأصل في الموقع المسجل" : "",
          custodian: a.user, custodyVerified: i !== 4
        }))
      },
      {
        id: "INV-2025-002", name: "جرد مفاجئ - فرع جدة", scope: "أجهزة إلكترونية في فرع جدة",
        startDate: "2025-02-10", endDate: "2025-02-12", assignedTo: ["لجنة الجرد الثانية"],
        status: "قيد التنفيذ", totalAssets: 28, scanned: 18, matched: 16, moved: 1, missing: 1, unidentified: 0,
        type: "مفاجئ", branch: "فرع جدة", costCenter: "CC-IT-001", progress: 64, custodyScope: true,
        scannedAssets: sample.slice(0, 3).map(a => ({
          assetId: a.id, assetName: a.name, expectedLocation: a.location, actualLocation: a.location,
          result: "مطابق" as ScanResult, scannedAt: "2025-02-10 09:15", scannedBy: "لجنة الجرد الثانية",
          condition: a.condition, notes: "", custodian: a.user, custodyVerified: true
        }))
      },
      {
        id: "INV-2025-003", name: "جرد ربعي - أثاث ومعدات", scope: "فئة الأثاث والمعدات في جميع الفروع",
        startDate: "2025-03-01", endDate: "2025-03-10", assignedTo: ["فريق الأصول"],
        status: "مخططة", totalAssets: 35, scanned: 0, matched: 0, moved: 0, missing: 0, unidentified: 0,
        type: "دوري", branch: "", costCenter: "", progress: 0, custodyScope: false, scannedAssets: []
      },
      {
        id: "INV-2025-T01", name: "جرد انتقالي - حصر الأصناف الحالية", scope: "حصر وتوثيق جميع الأصناف الحالية قبل الأتمتة وتسليمها كعُهد",
        startDate: "2025-03-01", endDate: "2025-03-15", assignedTo: ["فريق الجرد الانتقالي", "فريق العُهد"],
        status: "قيد التنفيذ", totalAssets: 120, scanned: 45, matched: 38, moved: 4, missing: 2, unidentified: 1,
        type: "انتقالي", branch: "", costCenter: "", progress: 38, custodyScope: true,
        transitionPhase: "pre-automation",
        scannedAssets: sample.map((a, i) => ({
          assetId: a.id, assetName: a.name, expectedLocation: a.location,
          actualLocation: i === 2 ? "غرفة التخزين" : a.location,
          result: (i === 2 ? "منقول" : i === 5 ? "مفقود" : "مطابق") as ScanResult,
          scannedAt: `2025-03-0${2 + i} 08:${10 + i * 10}`, scannedBy: "فريق الجرد الانتقالي",
          condition: a.condition, notes: "",
          custodian: a.user, custodyVerified: i < 4
        }))
      },
    ]
  }, [allAssets])

  const buildInitialTransition = useCallback((): TransitionItem[] => {
    return allAssets.slice(0, 12).map((a, i) => ({
      id: `TRN-${String(i + 1).padStart(3, "0")}`,
      assetId: a.id, assetName: a.name, category: a.category,
      currentHolder: a.user, department: a.department, location: a.location,
      physicalStatus: (i === 7 ? "مفقود" : i === 9 ? "تالف" : i === 10 ? "منقول" : "موجود") as PhysicalStatus,
      custodyAction: (i === 7 ? "شطب" : i === 9 ? "استرجاع" : i === 10 ? "نقل عهدة" : "تثبيت عهدة") as CustodyAction,
      newCustodian: i === 10 ? "خالد العتيبي" : undefined,
      verified: i < 6,
      verifiedDate: i < 6 ? "2025-03-05" : undefined,
      notes: i === 7 ? "لم يُعثر عليه" : "",
      quantity: a.quantity || 1
    }))
  }, [allAssets])

  const [campaignsInitialized, setCampaignsInitialized] = useState(false)
  const [campaigns, setCampaigns] = useState<CampaignFull[]>([])
  const [selected, setSelected] = useState<CampaignFull | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [showScanner, setShowScanner] = useState(false)
  const [scannerCampaign, setScannerCampaign] = useState<CampaignFull | null>(null)
  const [filterStatus, setFilterStatus] = useState("")
  const [filterType, setFilterType] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [mainTab, setMainTab] = useState("campaigns")

  // Transition state
  const [transitionItems, setTransitionItems] = useState<TransitionItem[]>([])
  
  // Initialize campaigns & transition items when assets load
  useMemo(() => {
    if (allAssets.length > 0 && !campaignsInitialized) {
      setCampaigns(buildInitialCampaigns())
      setTransitionItems(buildInitialTransition())
      setCampaignsInitialized(true)
    }
  }, [allAssets, campaignsInitialized, buildInitialCampaigns, buildInitialTransition])
  const [transitionFilter, setTransitionFilter] = useState("all")
  const [transitionSearch, setTransitionSearch] = useState("")
  const [editingTransition, setEditingTransition] = useState<TransitionItem | null>(null)

  // New campaign form
  const [newName, setNewName] = useState("")
  const [newScope, setNewScope] = useState("")
  const [newType, setNewType] = useState<CampaignType>("دوري")
  const [newBranch, setNewBranch] = useState("")
  const [newCC, setNewCC] = useState("")
  const [newStart, setNewStart] = useState("")
  const [newEnd, setNewEnd] = useState("")
  const [newTeam, setNewTeam] = useState("")
  const [newCustodyScope, setNewCustodyScope] = useState(true)
  const [createStep, setCreateStep] = useState(0)

  // Scanner
  const [scanInput, setScanInput] = useState("")
  const [scanResults, setScanResults] = useState<ScannedAsset[]>([])

  // Add transition item
  const [showAddTransition, setShowAddTransition] = useState(false)
  const [addTransAssetId, setAddTransAssetId] = useState("")
  const [addTransHolder, setAddTransHolder] = useState("")
  const [addTransStatus, setAddTransStatus] = useState("موجود")
  const [addTransNotes, setAddTransNotes] = useState("")
  const [addTransMode, setAddTransMode] = useState<"registered" | "manual">("registered")
  const [addTransManualName, setAddTransManualName] = useState("")
  const [addTransManualCategory, setAddTransManualCategory] = useState("")
  const [addTransManualSerial, setAddTransManualSerial] = useState("")
  const [addTransManualDept, setAddTransManualDept] = useState("")
  const [addTransManualLocation, setAddTransManualLocation] = useState("")
  const [addTransManualQty, setAddTransManualQty] = useState("1")

  // Edit campaign
  const [editingCampaign, setEditingCampaign] = useState<CampaignFull | null>(null)
  const [editName, setEditName] = useState("")
  const [editScope, setEditScope] = useState("")
  const [editBranch, setEditBranch] = useState("")
  const [editEnd, setEditEnd] = useState("")
  const [editTeam, setEditTeam] = useState("")
  const filtered = useMemo(() => {
    let r = [...campaigns]
    if (filterStatus) r = r.filter(c => c.status === filterStatus)
    if (filterType) r = r.filter(c => c.type === filterType)
    if (searchTerm) {
      const s = searchTerm.toLowerCase()
      r = r.filter(c => c.name.toLowerCase().includes(s) || c.id.toLowerCase().includes(s))
    }
    return r
  }, [campaigns, filterStatus, filterType, searchTerm])

  const stats = useMemo(() => {
    const all = campaigns
    const scanned = all.reduce((s, c) => s + c.scanned, 0)
    const matched = all.reduce((s, c) => s + c.matched, 0)
    return {
      total: all.length,
      active: all.filter(c => c.status === "قيد التنفيذ").length,
      completed: all.filter(c => c.status === "مكتملة").length,
      planned: all.filter(c => c.status === "مخططة").length,
      totalAssets: all.reduce((s, c) => s + c.totalAssets, 0),
      totalScanned: scanned,
      totalMatched: matched,
      totalMissing: all.reduce((s, c) => s + c.missing, 0),
      totalMoved: all.reduce((s, c) => s + c.moved, 0),
      accuracy: scanned > 0 ? Math.round((matched / scanned) * 1000) / 10 : 0,
      custodyVerified: campaigns.flatMap(c => c.scannedAssets).filter(s => s.custodyVerified).length,
    }
  }, [campaigns])

  const transitionStats = useMemo(() => {
    const total = transitionItems.length
    const verified = transitionItems.filter(t => t.verified).length
    const pending = total - verified
    const custody = transitionItems.filter(t => t.custodyAction === "تثبيت عهدة").length
    const transfer = transitionItems.filter(t => t.custodyAction === "نقل عهدة").length
    const retrieve = transitionItems.filter(t => t.custodyAction === "استرجاع").length
    const dispose = transitionItems.filter(t => t.custodyAction === "شطب").length
    const missing = transitionItems.filter(t => t.physicalStatus === "مفقود").length
    return { total, verified, pending, custody, transfer, retrieve, dispose, missing, progress: total > 0 ? Math.round((verified / total) * 100) : 0 }
  }, [transitionItems])

  const filteredTransition = useMemo(() => {
    let items = [...transitionItems]
    if (transitionFilter === "verified") items = items.filter(t => t.verified)
    else if (transitionFilter === "pending") items = items.filter(t => !t.verified)
    else if (transitionFilter === "missing") items = items.filter(t => t.physicalStatus === "مفقود")
    if (transitionSearch) {
      const s = transitionSearch.toLowerCase()
      items = items.filter(t => t.assetName.toLowerCase().includes(s) || t.assetId.toLowerCase().includes(s) || t.currentHolder.toLowerCase().includes(s))
    }
    return items
  }, [transitionItems, transitionFilter, transitionSearch])

  // Charts
  const statusChart = useMemo(() => [
    { name: "مكتملة", value: stats.completed },
    { name: "قيد التنفيذ", value: stats.active },
    { name: "مخططة", value: stats.planned },
    { name: "ملغاة", value: campaigns.filter(c => c.status === "ملغاة").length },
  ].filter(d => d.value > 0), [stats, campaigns])

  const resultChart = useMemo(() => [
    { name: "مطابق", value: stats.totalMatched },
    { name: "منقول", value: stats.totalMoved },
    { name: "مفقود", value: stats.totalMissing },
    { name: "غير معرّف", value: campaigns.reduce((s, c) => s + c.unidentified, 0) },
  ].filter(d => d.value > 0), [stats, campaigns])

  // ─── Actions ───
  const handleCreateCampaign = () => {
    if (!newName || !newStart) { toast.error("يرجى تعبئة اسم الحملة وتاريخ البداية"); return }
    const targetAssets = allAssets.filter(a => {
      let match = true
      if (newBranch) match = match && a.branch === newBranch
      if (newCC) match = match && a.costCenter === newCC
      return match
    })
    const newC: CampaignFull = {
      id: `INV-2025-${String(campaigns.length + 1).padStart(3, "0")}`,
      name: newName, scope: newScope || "جميع الأصول", startDate: newStart, endDate: newEnd || newStart,
      assignedTo: newTeam ? newTeam.split(",").map(t => t.trim()) : ["فريق الجرد"],
      status: "مخططة", totalAssets: targetAssets.length, scanned: 0, matched: 0, moved: 0, missing: 0, unidentified: 0,
      type: newType, branch: newBranch, costCenter: newCC, progress: 0, scannedAssets: [],
      custodyScope: newCustodyScope,
      transitionPhase: newType === "انتقالي" ? "pre-automation" : undefined,
    }
    setCampaigns(prev => [...prev, newC])
    setShowCreate(false)
    resetCreateForm()
    toast.success("تم إنشاء حملة الجرد بنجاح")
  }

  const resetCreateForm = () => {
    setNewName(""); setNewScope(""); setNewType("دوري"); setNewBranch(""); setNewCC("")
    setNewStart(""); setNewEnd(""); setNewTeam(""); setNewCustodyScope(true); setCreateStep(0)
  }

  const handleStartCampaign = (c: CampaignFull) => {
    setCampaigns(prev => prev.map(x => x.id === c.id ? { ...x, status: "قيد التنفيذ" as const } : x))
    toast.success(`تم بدء حملة: ${c.name}`)
  }

  const handleCompleteCampaign = (c: CampaignFull) => {
    setCampaigns(prev => prev.map(x => x.id === c.id ? { ...x, status: "مكتملة" as const, progress: 100 } : x))
    toast.success(`تم إتمام حملة: ${c.name}`)
  }

  const handleCancelCampaign = (c: CampaignFull) => {
    setCampaigns(prev => prev.map(x => x.id === c.id ? { ...x, status: "ملغاة" as const } : x))
    toast.info(`تم إلغاء حملة: ${c.name}`)
  }

  const handleDeleteCampaign = (c: CampaignFull) => {
    setCampaigns(prev => prev.filter(x => x.id !== c.id))
    toast.success(`تم حذف الحملة: ${c.name}`)
  }

  const openScanner = (c: CampaignFull) => {
    setScannerCampaign(c)
    setScanResults([...c.scannedAssets])
    setShowScanner(true)
  }

  const handleScan = () => {
    if (!scanInput.trim() || !scannerCampaign) return
    const code = scanInput.trim().toUpperCase()
    const asset = allAssets.find(a => a.id === code || a.barcode === code || a.serialNumber.toUpperCase() === code)

    const newScan: ScannedAsset = asset ? {
      assetId: asset.id, assetName: asset.name,
      expectedLocation: asset.location, actualLocation: asset.location,
      result: "مطابق", scannedAt: new Date().toLocaleString("ar-SA"),
      scannedBy: "المستخدم الحالي", condition: asset.condition, notes: "",
      custodian: asset.user, custodyVerified: true
    } : {
      assetId: code, assetName: "أصل غير معرّف",
      expectedLocation: "—", actualLocation: "—",
      result: "غير معرّف", scannedAt: new Date().toLocaleString("ar-SA"),
      scannedBy: "المستخدم الحالي", condition: "—", notes: "لم يتم العثور على الأصل في السجلات"
    }

    if (scanResults.find(s => s.assetId === newScan.assetId)) {
      toast.warning("تم مسح هذا الأصل مسبقاً"); setScanInput(""); return
    }

    setScanResults(prev => [newScan, ...prev])
    setScanInput("")
    toast.success(asset ? `✅ مطابق: ${asset.name}` : `⚠️ غير معرّف: ${code}`)
  }

  const handleSaveScan = () => {
    if (!scannerCampaign) return
    const matched = scanResults.filter(s => s.result === "مطابق").length
    const moved = scanResults.filter(s => s.result === "منقول").length
    const missing = scanResults.filter(s => s.result === "مفقود").length
    const unidentified = scanResults.filter(s => s.result === "غير معرّف").length
    setCampaigns(prev => prev.map(c => c.id === scannerCampaign.id ? {
      ...c, scanned: scanResults.length, matched, moved, missing, unidentified,
      progress: c.totalAssets > 0 ? Math.round((scanResults.length / c.totalAssets) * 100) : 0,
      scannedAssets: scanResults
    } : c))
    setShowScanner(false)
    toast.success("تم حفظ نتائج المسح بنجاح")
  }

  const updateScanResult = (idx: number, result: ScanResult) => {
    setScanResults(prev => prev.map((s, i) => i === idx ? { ...s, result } : s))
  }

  // Transition Actions
  const handleVerifyTransitionItem = (item: TransitionItem) => {
    setTransitionItems(prev => prev.map(t => t.id === item.id ? { ...t, verified: true, verifiedDate: new Date().toISOString().slice(0, 10) } : t))
    toast.success(`تم تأكيد حصر: ${item.assetName}`)
  }

  const handleUnverifyTransitionItem = (item: TransitionItem) => {
    setTransitionItems(prev => prev.map(t => t.id === item.id ? { ...t, verified: false, verifiedDate: undefined } : t))
    toast.info(`تم إلغاء تأكيد: ${item.assetName}`)
  }

  const handleUpdateTransitionAction = (id: string, action: TransitionItem["custodyAction"], newCustodian?: string) => {
    setTransitionItems(prev => prev.map(t => t.id === id ? { ...t, custodyAction: action, newCustodian: newCustodian || t.newCustodian } : t))
    toast.success("تم تحديث الإجراء")
  }

  const handleUpdatePhysicalStatus = (id: string, status: PhysicalStatus) => {
    setTransitionItems(prev => prev.map(t => t.id === id ? { ...t, physicalStatus: status } : t))
    toast.success("تم تحديث الحالة الفعلية")
  }

  const handleUpdateTransitionNotes = (id: string, notes: string) => {
    setTransitionItems(prev => prev.map(t => t.id === id ? { ...t, notes } : t))
  }

  const handleUpdateTransitionCustodian = (id: string, newCustodian: string) => {
    setTransitionItems(prev => prev.map(t => t.id === id ? { ...t, newCustodian } : t))
  }

  const handleDeleteTransitionItem = (item: TransitionItem) => {
    setTransitionItems(prev => prev.filter(t => t.id !== item.id))
    toast.success(`تم حذف: ${item.assetName}`)
  }

  const handleAddTransitionItem = () => {
    if (addTransMode === "registered") {
      if (!addTransAssetId) { toast.error("يرجى اختيار أصل"); return }
      const asset = allAssets.find(a => a.id === addTransAssetId)
      if (!asset) { toast.error("الأصل غير موجود"); return }
      if (transitionItems.find(t => t.assetId === asset.id)) { toast.warning("الأصل مضاف مسبقاً"); return }
      const newItem: TransitionItem = {
        id: `TRN-${String(transitionItems.length + 1).padStart(3, "0")}`,
        assetId: asset.id, assetName: asset.name, category: asset.category,
        currentHolder: addTransHolder || asset.user, department: asset.department,
        location: asset.location,
        physicalStatus: addTransStatus as PhysicalStatus,
        custodyAction: "تثبيت عهدة",
        notes: addTransNotes,
        verified: false,
      }
      setTransitionItems(prev => [...prev, newItem])
      toast.success(`تم إضافة: ${asset.name}`)
    } else {
      if (!addTransManualName) { toast.error("يرجى إدخال اسم الصنف"); return }
      if (!addTransHolder) { toast.error("يرجى إدخال اسم الحائز الحالي"); return }
      const manualId = `MAN-${String(Date.now()).slice(-6)}`
      const newItem: TransitionItem = {
        id: `TRN-${String(transitionItems.length + 1).padStart(3, "0")}`,
        assetId: manualId, assetName: addTransManualName,
        category: addTransManualCategory || "غير مصنف",
        currentHolder: addTransHolder,
        department: addTransManualDept || "—",
        location: addTransManualLocation || "—",
        physicalStatus: addTransStatus as PhysicalStatus,
        custodyAction: "تثبيت عهدة",
        notes: addTransNotes,
        verified: false,
        isManual: true,
        serialNumber: addTransManualSerial || undefined,
        quantity: parseInt(addTransManualQty) || 1,
      }
      setTransitionItems(prev => [...prev, newItem])
      toast.success(`تم إضافة صنف يدوي: ${addTransManualName}`)
    }
    resetAddTransForm()
    setShowAddTransition(false)
  }

  const resetAddTransForm = () => {
    setAddTransAssetId(""); setAddTransHolder(""); setAddTransStatus("موجود"); setAddTransNotes("")
    setAddTransMode("registered"); setAddTransManualName(""); setAddTransManualCategory("")
    setAddTransManualSerial(""); setAddTransManualDept(""); setAddTransManualLocation(""); setAddTransManualQty("1")
  }

  const handleRegisterManualItem = (item: TransitionItem) => {
    setTransitionItems(prev => prev.map(t => t.id === item.id ? { ...t, registeredInSystem: true } : t))
    toast.success(`تم تسجيل "${item.assetName}" في النظام — يمكن الآن إنشاء سجل أصل رسمي من إدارة الأصول`)
  }

  const handleBulkVerify = () => {
    const unverified = transitionItems.filter(t => !t.verified && t.physicalStatus === "موجود")
    if (unverified.length === 0) { toast.info("لا توجد عناصر للتأكيد الجماعي"); return }
    setTransitionItems(prev => prev.map(t => !t.verified && t.physicalStatus === "موجود" ? { ...t, verified: true, verifiedDate: new Date().toISOString().slice(0, 10) } : t))
    toast.success(`تم تأكيد ${unverified.length} عنصر بنجاح`)
  }

  const handleBulkAssignCustody = () => {
    const verified = transitionItems.filter(t => t.verified && t.custodyAction === "تثبيت عهدة" && !t.custodyAssigned)
    if (verified.length === 0) { toast.info("لا توجد عناصر مؤكدة لتثبيت العُهدة"); return }
    setTransitionItems(prev => prev.map(t =>
      t.verified && t.custodyAction === "تثبيت عهدة" && !t.custodyAssigned
        ? { ...t, custodyAssigned: true }
        : t
    ))
    toast.success(`تم تثبيت عُهدة ${verified.length} أصل — تم إنشاء محاضر تسليم تلقائياً`)
  }

  const handleEditCampaign = () => {
    if (!editingCampaign || !editName) return
    setCampaigns(prev => prev.map(c => c.id === editingCampaign.id ? {
      ...c, name: editName, scope: editScope, branch: editBranch, endDate: editEnd || c.endDate,
      assignedTo: editTeam ? editTeam.split(",").map(t => t.trim()) : c.assignedTo,
    } : c))
    setEditingCampaign(null)
    toast.success("تم تحديث بيانات الحملة")
  }

  const handleSuspendCampaign = (c: CampaignFull) => {
    setCampaigns(prev => prev.map(x => x.id === c.id ? { ...x, status: "معلقة" as const } : x))
    toast.info(`تم تعليق حملة: ${c.name}`)
  }

  const handleResumeCampaign = (c: CampaignFull) => {
    setCampaigns(prev => prev.map(x => x.id === c.id ? { ...x, status: "قيد التنفيذ" as const } : x))
    toast.success(`تم استئناف حملة: ${c.name}`)
  }

  const handleDuplicateCampaign = (c: CampaignFull) => {
    const dup: CampaignFull = {
      ...c,
      id: `INV-2025-${String(campaigns.length + 1).padStart(3, "0")}`,
      name: `نسخة من: ${c.name}`,
      status: "مخططة",
      progress: 0, scanned: 0, matched: 0, moved: 0, missing: 0, unidentified: 0,
      scannedAssets: [],
      startDate: new Date().toISOString().slice(0, 10),
      endDate: "",
    }
    setCampaigns(prev => [...prev, dup])
    toast.success(`تم نسخ الحملة — يمكنك تعديلها قبل البدء`)
  }

  const exportCampaignCsv = (c: CampaignFull) => {
    const BOM = "\uFEFF"
    if (c.scannedAssets.length === 0) { toast.info("لا توجد أصول ممسوحة للتصدير"); return }
    const headers = ["كود الأصل", "الأصل", "الموقع المتوقع", "الموقع الفعلي", "النتيجة", "العهدة", "تحقق العهدة", "وقت المسح", "الماسح"]
    const csv = [headers.join(","), ...c.scannedAssets.map(s =>
      [s.assetId, s.assetName, s.expectedLocation, s.actualLocation, s.result, s.custodian || "—", s.custodyVerified ? "نعم" : "لا", s.scannedAt, s.scannedBy].join(",")
    )].join("\n")
    const blob = new Blob([BOM + csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url; link.download = `campaign_${c.id}_${new Date().toISOString().slice(0, 10)}.csv`; link.click()
    URL.revokeObjectURL(url)
    toast.success("تم تصدير بيانات الحملة")
  }

  const printCampaignReport = (c: CampaignFull) => {
    const win = window.open("", "_blank")
    if (!win) return
    const rows = c.scannedAssets.map(s => `<tr><td>${s.assetId}</td><td>${s.assetName}</td><td>${s.expectedLocation}</td><td>${s.actualLocation}</td><td>${s.result}</td><td>${s.custodian || "—"}</td><td>${s.custodyVerified ? "✓" : "—"}</td></tr>`).join("")
    win.document.write(`<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>تقرير حملة ${c.name}</title>
      <style>* { margin:0; padding:0; box-sizing:border-box; } body { font-family:'Segoe UI',Tahoma,sans-serif; padding:24px; font-size:11px; direction:rtl; }
      .header { text-align:center; margin-bottom:16px; border-bottom:2px solid #1B6B3A; padding-bottom:12px; }
      .header h1 { font-size:18px; color:#1B6B3A; } .header p { font-size:11px; color:#666; margin-top:4px; }
      .info { display:grid; grid-template-columns:repeat(4,1fr); gap:8px; margin-bottom:16px; }
      .info-item { border:1px solid #e0e0e0; border-radius:6px; padding:8px; text-align:center; }
      .info-item .val { font-size:16px; font-weight:bold; color:#1B6B3A; } .info-item .lbl { font-size:9px; color:#888; }
      table { width:100%; border-collapse:collapse; } th { background:#f0f7f0; font-weight:600; padding:6px 8px; border:1px solid #d0d0d0; font-size:10px; }
      td { padding:5px 8px; border:1px solid #e0e0e0; font-size:10px; } tr:nth-child(even) { background:#fafafa; }
      .footer { text-align:center; margin-top:16px; font-size:9px; color:#999; }</style></head><body>
      <div class="header"><h1>جمعية أبناء - تقرير حملة جرد</h1><p>${c.name} — ${c.id}</p><p>النوع: ${c.type} | الحالة: ${c.status} | الفترة: ${c.startDate} ← ${c.endDate}</p></div>
      <div class="info">
        <div class="info-item"><div class="val">${c.totalAssets}</div><div class="lbl">إجمالي الأصول</div></div>
        <div class="info-item"><div class="val">${c.scanned}</div><div class="lbl">تم مسحها</div></div>
        <div class="info-item"><div class="val">${c.matched}</div><div class="lbl">مطابقة</div></div>
        <div class="info-item"><div class="val">${c.missing}</div><div class="lbl">مفقودة</div></div>
      </div>
      ${c.scannedAssets.length > 0 ? `<table><thead><tr><th>كود</th><th>الأصل</th><th>الموقع المتوقع</th><th>الموقع الفعلي</th><th>النتيجة</th><th>العهدة</th><th>تحقق</th></tr></thead><tbody>${rows}</tbody></table>` : '<p style="text-align:center;padding:20px;color:#999;">لا توجد أصول ممسوحة</p>'}
      <div class="footer">نظام إدارة الأصول - ${new Date().toLocaleString("ar-SA")}</div></body></html>`)
    win.document.close()
    setTimeout(() => { win.print(); win.close() }, 400)
  }

  const exportTransitionCsv = () => {
    const BOM = "\uFEFF"
    if (transitionItems.length === 0) { toast.info("لا توجد بيانات للتصدير"); return }
    const headers = ["الرقم", "كود الأصل", "الأصل", "التصنيف", "الحائز", "القسم", "الموقع", "الحالة", "الإجراء", "التحقق", "تاريخ التحقق", "ملاحظات"]
    const csv = [headers.join(","), ...transitionItems.map(t =>
      [t.id, t.assetId, t.assetName, t.category, t.currentHolder, t.department, t.location, t.physicalStatus, t.custodyAction, t.verified ? "نعم" : "لا", t.verifiedDate || "—", t.notes].join(",")
    )].join("\n")
    const blob = new Blob([BOM + csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url; link.download = `transition_inventory_${new Date().toISOString().slice(0, 10)}.csv`; link.click()
    URL.revokeObjectURL(url)
  }

  const printTransition = () => {
    const win = window.open("", "_blank")
    if (!win) return
    const rows = transitionItems.map(t => `<tr><td>${t.assetId}</td><td>${t.assetName}</td><td>${t.category}</td><td>${t.currentHolder}</td><td>${t.location}</td><td>${t.physicalStatus}</td><td>${t.custodyAction}</td><td>${t.verified ? "✓" : "—"}</td></tr>`).join("")
    win.document.write(`<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>تقرير الجرد الانتقالي</title>
      <style>* { margin:0; padding:0; box-sizing:border-box; } body { font-family:'Segoe UI',Tahoma,sans-serif; padding:24px; font-size:11px; direction:rtl; }
      .header { text-align:center; margin-bottom:16px; border-bottom:2px solid #1B6B3A; padding-bottom:12px; }
      .header h1 { font-size:18px; color:#1B6B3A; }
      .stats { display:grid; grid-template-columns:repeat(4,1fr); gap:8px; margin-bottom:16px; }
      .stat { border:1px solid #e0e0e0; border-radius:6px; padding:8px; text-align:center; }
      .stat .val { font-size:14px; font-weight:bold; color:#1B6B3A; } .stat .lbl { font-size:9px; color:#888; }
      table { width:100%; border-collapse:collapse; } th { background:#f0f7f0; font-weight:600; padding:6px 8px; border:1px solid #d0d0d0; font-size:10px; }
      td { padding:5px 8px; border:1px solid #e0e0e0; font-size:10px; } tr:nth-child(even) { background:#fafafa; }
      .footer { text-align:center; margin-top:16px; font-size:9px; color:#999; }</style></head><body>
      <div class="header"><h1>جمعية أبناء - تقرير الجرد الانتقالي</h1><p>حصر الأصناف الحالية — ${new Date().toLocaleDateString("ar-SA")}</p></div>
      <div class="stats">
        <div class="stat"><div class="val">${transitionStats.total}</div><div class="lbl">إجمالي</div></div>
        <div class="stat"><div class="val">${transitionStats.verified}</div><div class="lbl">تم التحقق</div></div>
        <div class="stat"><div class="val">${transitionStats.custody}</div><div class="lbl">تثبيت عهدة</div></div>
        <div class="stat"><div class="val">${transitionStats.missing}</div><div class="lbl">مفقود</div></div>
      </div>
      <table><thead><tr><th>كود</th><th>الأصل</th><th>التصنيف</th><th>الحائز</th><th>الموقع</th><th>الحالة</th><th>الإجراء</th><th>تحقق</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="footer">نظام إدارة الأصول - ${new Date().toLocaleString("ar-SA")}</div></body></html>`)
    win.document.close()
    setTimeout(() => { win.print(); win.close() }, 400)
  }

  // Export
  const exportCsv = () => {
    const BOM = "\uFEFF"
    const allScanned = campaigns.flatMap(c => c.scannedAssets.map(s => ({ ...s, campaign: c.name })))
    if (allScanned.length === 0) { toast.info("لا توجد بيانات للتصدير"); return }
    const headers = ["الحملة", "كود الأصل", "الأصل", "الموقع المتوقع", "الموقع الفعلي", "النتيجة", "العهدة", "وقت المسح"]
    const csv = [headers.join(","), ...allScanned.map(s =>
      [s.campaign, s.assetId, s.assetName, s.expectedLocation, s.actualLocation, s.result, s.custodian || "—", s.scannedAt].join(",")
    )].join("\n")
    const blob = new Blob([BOM + csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url; link.download = `inventory_${new Date().toISOString().slice(0, 10)}.csv`; link.click()
    URL.revokeObjectURL(url)
  }

  const handlePrint = () => {
    const win = window.open("", "_blank")
    if (!win) return
    const rows = campaigns.map(c => `<tr><td>${c.id}</td><td>${c.name}</td><td>${c.type}</td><td>${c.status}</td><td>${c.totalAssets}</td><td>${c.scanned}</td><td>${c.matched}</td><td>${c.missing}</td><td>${c.progress}%</td></tr>`).join("")
    win.document.write(`<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>تقرير الجرد</title>
      <style>* { margin:0; padding:0; box-sizing:border-box; } body { font-family:'Segoe UI',Tahoma,sans-serif; padding:24px; font-size:11px; direction:rtl; }
      .header { text-align:center; margin-bottom:16px; border-bottom:2px solid #1B6B3A; padding-bottom:12px; }
      .header h1 { font-size:18px; color:#1B6B3A; }
      table { width:100%; border-collapse:collapse; } th { background:#f0f7f0; font-weight:600; padding:6px 8px; border:1px solid #d0d0d0; font-size:10px; }
      td { padding:5px 8px; border:1px solid #e0e0e0; font-size:10px; } tr:nth-child(even) { background:#fafafa; }
      .footer { text-align:center; margin-top:16px; font-size:9px; color:#999; }</style></head><body>
      <div class="header"><h1>جمعية أبناء - تقرير الجرد</h1><p>${new Date().toLocaleDateString("ar-SA")}</p></div>
      <table><thead><tr><th>الرقم</th><th>الحملة</th><th>النوع</th><th>الحالة</th><th>الأصول</th><th>ممسوح</th><th>مطابق</th><th>مفقود</th><th>التقدم</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="footer">نظام إدارة الأصول - ${new Date().toLocaleString("ar-SA")}</div></body></html>`)
    win.document.close()
    setTimeout(() => { win.print(); win.close() }, 400)
  }

  const buildAIContext = useCallback(() => {
    return JSON.stringify({
      totalCampaigns: campaigns.length, accuracy: stats.accuracy + "%",
      totalScanned: stats.totalScanned, totalMissing: stats.totalMissing,
      transitionInventory: { total: transitionStats.total, verified: transitionStats.verified, pending: transitionStats.pending, custodyAssignment: transitionStats.custody },
      campaigns: campaigns.map(c => ({ name: c.name, type: c.type, status: c.status, totalAssets: c.totalAssets, scanned: c.scanned, matched: c.matched, missing: c.missing })),
    }, null, 2)
  }, [campaigns, stats, transitionStats])

  const hasFilters = filterStatus || filterType || searchTerm

  const physicalStatusColor: Record<string, string> = {
    "موجود": "bg-success/15 text-success",
    "مفقود": "bg-destructive/15 text-destructive",
    "تالف": "bg-warning/15 text-warning",
    "منقول": "bg-info/15 text-info",
  }

  const actionColor: Record<string, string> = {
    "تثبيت عهدة": "bg-primary/15 text-primary",
    "نقل عهدة": "bg-info/15 text-info",
    "استرجاع": "bg-warning/15 text-warning",
    "شطب": "bg-destructive/15 text-destructive",
    "بدون إجراء": "bg-muted text-muted-foreground",
  }

  return (
    <Layout title="الجرد والتحقق" subtitle="حملات الجرد الدوري والمفاجئ وآلية حصر الأصناف الحالية وتسليم العُهد">
      <div className="space-y-6">

        {/* ===== KPIs ===== */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
          <StatCard title="حملات الجرد" value={stats.total} icon={ShieldCheck} variant="blue" />
          <StatCard title="قيد التنفيذ" value={stats.active} icon={Play} variant="yellow" />
          <StatCard title="مكتملة" value={stats.completed} icon={CheckCircle} variant="green" />
          <StatCard title="مخططة" value={stats.planned} icon={Clock} variant="primary" />
          <StatCard title="تم مسحها" value={stats.totalScanned} icon={ScanLine} variant="peach" />
          <StatCard title="مطابقة" value={stats.totalMatched} icon={CheckCircle} variant="green" />
          <StatCard title="مفقودة" value={stats.totalMissing} icon={AlertTriangle} variant="warning" />
          <StatCard title="دقة المطابقة" value={`${stats.accuracy}%`} icon={TrendingUp} variant="blue" />
        </div>

        {/* ===== MAIN TABS ===== */}
        <Tabs value={mainTab} onValueChange={setMainTab} className="w-full">
          <TabsList className="grid grid-cols-4 w-full max-w-2xl">
            <TabsTrigger value="campaigns" className="gap-1.5">
              <ShieldCheck className="h-4 w-4" /> حملات الجرد
            </TabsTrigger>
            <TabsTrigger value="transition" className="gap-1.5">
              <ArrowLeftRight className="h-4 w-4" /> الجرد الانتقالي
            </TabsTrigger>
            <TabsTrigger value="analytics" className="gap-1.5">
              <BarChart3 className="h-4 w-4" /> التحليلات
            </TabsTrigger>
            <TabsTrigger value="process" className="gap-1.5">
              <Settings className="h-4 w-4" /> آلية العمل
            </TabsTrigger>
          </TabsList>

          {/* ──── TAB: Campaigns ──── */}
          <TabsContent value="campaigns" className="space-y-4 mt-4">
            {/* Filters */}
            <Card className="shadow-elegant">
              <CardContent className="p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <Filter className="h-4 w-4" /> فلترة:
                  </div>
                  <div className="relative">
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="بحث..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-[180px] pr-9" />
                  </div>
                  <Select value={filterStatus || "all"} onValueChange={v => setFilterStatus(v === "all" ? "" : v)}>
                    <SelectTrigger className="w-[140px]"><SelectValue placeholder="الحالة" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">كل الحالات</SelectItem>
                      {["مخططة", "قيد التنفيذ", "مكتملة", "معلقة", "ملغاة"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Select value={filterType || "all"} onValueChange={v => setFilterType(v === "all" ? "" : v)}>
                    <SelectTrigger className="w-[130px]"><SelectValue placeholder="النوع" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">كل الأنواع</SelectItem>
                      {(["دوري", "مفاجئ", "مستمر", "انتقالي"] as CampaignType[]).map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  {hasFilters && <Badge variant="secondary" className="cursor-pointer" onClick={() => { setFilterStatus(""); setFilterType(""); setSearchTerm("") }}>مسح ✕</Badge>}
                  <div className="mr-auto flex items-center gap-2">
                    <Button size="sm" variant="outline" onClick={exportCsv}><Download className="h-4 w-4 ml-1" /> تصدير</Button>
                    <Button size="sm" variant="outline" onClick={handlePrint}><Printer className="h-4 w-4 ml-1" /> طباعة</Button>
                    <Button size="sm" onClick={() => { setShowCreate(true); setCreateStep(0) }}><Plus className="h-4 w-4 ml-1" /> حملة جديدة</Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Campaign Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map(campaign => {
                const progress = campaign.totalAssets > 0 ? (campaign.scanned / campaign.totalAssets) * 100 : 0
                return (
                  <Card key={campaign.id} className="shadow-elegant hover:shadow-lg transition-shadow">
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <Badge className={getCampaignStatusColor(campaign.status)}>{campaign.status}</Badge>
                          {campaign.type === "انتقالي" && <Badge variant="outline" className="text-[10px] border-warning/50 text-warning">انتقالي</Badge>}
                        </div>
                        <div className="flex items-center gap-1">
                          <Badge variant="outline" className="text-[10px]">{campaign.type}</Badge>
                          <span className="font-mono text-[10px] text-muted-foreground">{campaign.id}</span>
                        </div>
                      </div>
                      <h4 className="text-sm font-bold">{campaign.name}</h4>
                      <p className="text-xs text-muted-foreground">{campaign.scope}</p>
                      {campaign.branch && <div className="flex items-center gap-1 text-xs text-muted-foreground"><Building2 className="h-3 w-3" /> {campaign.branch}</div>}
                      {campaign.custodyScope && <div className="flex items-center gap-1 text-xs text-primary"><UserCheck className="h-3 w-3" /> يشمل تحقق العُهد</div>}
                      <div className="flex justify-between text-[10px] text-muted-foreground">
                        <span>🗓 {campaign.startDate}</span><span>← {campaign.endDate}</span>
                      </div>
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span>التقدم</span><span className="font-bold">{campaign.scanned}/{campaign.totalAssets}</span>
                        </div>
                        <Progress value={progress} className="h-2" />
                      </div>
                      <div className="grid grid-cols-4 gap-1.5 text-center">
                        <div className="p-1.5 rounded bg-success/10"><p className="text-base font-bold text-success">{campaign.matched}</p><p className="text-[9px] text-muted-foreground">مطابق</p></div>
                        <div className="p-1.5 rounded bg-warning/10"><p className="text-base font-bold text-warning">{campaign.moved}</p><p className="text-[9px] text-muted-foreground">منقول</p></div>
                        <div className="p-1.5 rounded bg-destructive/10"><p className="text-base font-bold text-destructive">{campaign.missing}</p><p className="text-[9px] text-muted-foreground">مفقود</p></div>
                        <div className="p-1.5 rounded bg-muted"><p className="text-base font-bold">{campaign.unidentified}</p><p className="text-[9px] text-muted-foreground">غير معرّف</p></div>
                      </div>
                      <div className="flex gap-1 pt-2 border-t border-border/30">
                        <Button size="sm" variant="ghost" className="flex-1 text-xs" onClick={() => setSelected(campaign)}><Eye className="h-3.5 w-3.5 ml-1" /> تفاصيل</Button>
                        {campaign.status === "قيد التنفيذ" && (
                          <Button size="sm" variant="outline" className="flex-1 text-xs" onClick={() => openScanner(campaign)}><QrCode className="h-3.5 w-3.5 ml-1" /> مسح</Button>
                        )}
                        {campaign.status === "مخططة" && (
                          <Button size="sm" className="flex-1 text-xs" onClick={() => handleStartCampaign(campaign)}><Play className="h-3.5 w-3.5 ml-1" /> بدء</Button>
                        )}
                        {campaign.status === "قيد التنفيذ" && (
                          <Button size="sm" variant="default" className="flex-1 text-xs" onClick={() => handleCompleteCampaign(campaign)}><CheckCircle className="h-3.5 w-3.5 ml-1" /> إتمام</Button>
                        )}
                        {campaign.status === "قيد التنفيذ" && (
                          <Button size="sm" variant="outline" className="flex-1 text-xs" onClick={() => handleSuspendCampaign(campaign)}><Clock className="h-3.5 w-3.5 ml-1" /> تعليق</Button>
                        )}
                        {campaign.status === "معلقة" && (
                          <Button size="sm" className="flex-1 text-xs" onClick={() => handleResumeCampaign(campaign)}><Play className="h-3.5 w-3.5 ml-1" /> استئناف</Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </TabsContent>

          {/* ──── TAB: Transition Inventory ──── */}
          <TabsContent value="transition" className="space-y-4 mt-4">
            {/* Transition Info Banner */}
            <Card className="border-warning/30 bg-warning/5">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-warning/20">
                    <ArrowLeftRight className="h-5 w-5 text-warning" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm">آلية جرد الأصناف الحالية وتسليم العُهد</h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      هذه الآلية مصممة لحصر جميع الأصناف الموجودة حالياً قبل أو بعد أتمتة العمليات، والتحقق من حالتها الفعلية، ثم تثبيتها كعُهد رسمية للموظفين الحاليين أو نقلها أو استرجاعها حسب الحاجة.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Transition Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
              <div className="p-3 rounded-xl border bg-card text-center">
                <Boxes className="h-5 w-5 text-primary mx-auto mb-1" />
                <p className="text-lg font-bold">{transitionStats.total}</p>
                <p className="text-[10px] text-muted-foreground">إجمالي الأصناف</p>
              </div>
              <div className="p-3 rounded-xl border bg-success/5 text-center">
                <CircleCheck className="h-5 w-5 text-success mx-auto mb-1" />
                <p className="text-lg font-bold text-success">{transitionStats.verified}</p>
                <p className="text-[10px] text-muted-foreground">تم التحقق</p>
              </div>
              <div className="p-3 rounded-xl border bg-warning/5 text-center">
                <Clock className="h-5 w-5 text-warning mx-auto mb-1" />
                <p className="text-lg font-bold text-warning">{transitionStats.pending}</p>
                <p className="text-[10px] text-muted-foreground">بانتظار التحقق</p>
              </div>
              <div className="p-3 rounded-xl border bg-primary/5 text-center">
                <Handshake className="h-5 w-5 text-primary mx-auto mb-1" />
                <p className="text-lg font-bold text-primary">{transitionStats.custody}</p>
                <p className="text-[10px] text-muted-foreground">تثبيت عهدة</p>
              </div>
              <div className="p-3 rounded-xl border bg-info/5 text-center">
                <ArrowLeftRight className="h-5 w-5 text-info mx-auto mb-1" />
                <p className="text-lg font-bold text-info">{transitionStats.transfer}</p>
                <p className="text-[10px] text-muted-foreground">نقل عهدة</p>
              </div>
              <div className="p-3 rounded-xl border bg-warning/5 text-center">
                <RefreshCw className="h-5 w-5 text-warning mx-auto mb-1" />
                <p className="text-lg font-bold text-warning">{transitionStats.retrieve}</p>
                <p className="text-[10px] text-muted-foreground">استرجاع</p>
              </div>
              <div className="p-3 rounded-xl border bg-destructive/5 text-center">
                <CircleX className="h-5 w-5 text-destructive mx-auto mb-1" />
                <p className="text-lg font-bold text-destructive">{transitionStats.dispose}</p>
                <p className="text-[10px] text-muted-foreground">شطب</p>
              </div>
              <div className="p-3 rounded-xl border bg-muted text-center">
                <TrendingUp className="h-5 w-5 text-foreground mx-auto mb-1" />
                <p className="text-lg font-bold">{transitionStats.progress}%</p>
                <p className="text-[10px] text-muted-foreground">نسبة الإنجاز</p>
              </div>
            </div>

            {/* Progress */}
            <Card>
              <CardContent className="p-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium">تقدم الحصر والتوثيق</span>
                  <span className="text-sm font-bold text-primary">{transitionStats.verified} / {transitionStats.total}</span>
                </div>
                <Progress value={transitionStats.progress} className="h-3" />
              </CardContent>
            </Card>

            {/* Filters & Actions */}
            <Card>
              <CardContent className="p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative">
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="بحث بالاسم أو الكود أو الموظف..." value={transitionSearch} onChange={e => setTransitionSearch(e.target.value)} className="w-[250px] pr-9" />
                  </div>
                  <Select value={transitionFilter} onValueChange={setTransitionFilter}>
                    <SelectTrigger className="w-[150px]"><SelectValue placeholder="الكل" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">كل العناصر</SelectItem>
                      <SelectItem value="verified">تم التحقق</SelectItem>
                      <SelectItem value="pending">بانتظار التحقق</SelectItem>
                      <SelectItem value="missing">مفقود</SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="mr-auto flex gap-2">
                    <Button size="sm" variant="outline" onClick={exportTransitionCsv}><Download className="h-4 w-4 ml-1" /> تصدير</Button>
                    <Button size="sm" variant="outline" onClick={printTransition}><Printer className="h-4 w-4 ml-1" /> طباعة</Button>
                    <Button size="sm" variant="outline" onClick={handleBulkVerify}>
                      <CheckCircle2 className="h-4 w-4 ml-1" /> تأكيد جماعي
                    </Button>
                    <Button size="sm" variant="outline" onClick={handleBulkAssignCustody}>
                      <Handshake className="h-4 w-4 ml-1" /> تثبيت العُهد
                    </Button>
                    <Button size="sm" onClick={() => setShowAddTransition(true)}>
                      <Plus className="h-4 w-4 ml-1" /> إضافة عنصر
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Transition Items Table */}
            <Card className="shadow-elegant">
              <CardContent className="p-0">
                <div className="rounded-lg border border-border overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead className="text-right w-10">#</TableHead>
                        <TableHead className="text-right">كود الأصل</TableHead>
                        <TableHead className="text-right">اسم الأصل</TableHead>
                        <TableHead className="text-right">التصنيف</TableHead>
                        <TableHead className="text-right">الحائز الحالي</TableHead>
                        <TableHead className="text-right">الموقع</TableHead>
                        <TableHead className="text-right">الحالة الفعلية</TableHead>
                        <TableHead className="text-right">الإجراء</TableHead>
                        <TableHead className="text-right">التحقق</TableHead>
                        <TableHead className="text-right w-10"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredTransition.length === 0 ? (
                        <TableRow><TableCell colSpan={10} className="text-center py-12 text-muted-foreground">لا توجد عناصر</TableCell></TableRow>
                      ) : filteredTransition.map((item, idx) => (
                        <TableRow key={item.id} className={item.verified ? "bg-success/5" : ""}>
                          <TableCell className="text-xs text-muted-foreground">{idx + 1}</TableCell>
                          <TableCell className="font-mono text-xs text-primary font-medium">{item.assetId}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-medium">{item.assetName}</span>
                              {item.isManual && !item.registeredInSystem && (
                                <Badge variant="outline" className="text-[9px] border-warning text-warning px-1.5 py-0">غير مسجل</Badge>
                              )}
                              {item.isManual && item.registeredInSystem && (
                                <Badge variant="outline" className="text-[9px] border-success text-success px-1.5 py-0">تم التسجيل</Badge>
                              )}
                            </div>
                            {item.serialNumber && <p className="text-[10px] text-muted-foreground">S/N: {item.serialNumber}</p>}
                          </TableCell>
                          <TableCell className="text-xs">{item.category}</TableCell>
                          <TableCell>
                            <div>
                              <p className="text-sm">{item.currentHolder}</p>
                              <p className="text-[10px] text-muted-foreground">{item.department}</p>
                            </div>
                          </TableCell>
                          <TableCell className="text-xs">{item.location}</TableCell>
                          <TableCell>
                            <Select value={item.physicalStatus} onValueChange={v => handleUpdatePhysicalStatus(item.id, v as PhysicalStatus)}>
                              <SelectTrigger className="h-7 w-[90px] text-[10px]"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="موجود">✅ موجود</SelectItem>
                                <SelectItem value="مفقود">❌ مفقود</SelectItem>
                                <SelectItem value="تالف">⚠️ تالف</SelectItem>
                                <SelectItem value="منقول">🔄 منقول</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell>
                            <Select value={item.custodyAction} onValueChange={v => handleUpdateTransitionAction(item.id, v as CustodyAction)}>
                              <SelectTrigger className="h-7 w-[110px] text-[10px]"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="تثبيت عهدة">تثبيت عهدة</SelectItem>
                                <SelectItem value="نقل عهدة">نقل عهدة</SelectItem>
                                <SelectItem value="استرجاع">استرجاع</SelectItem>
                                <SelectItem value="شطب">شطب</SelectItem>
                                <SelectItem value="بدون إجراء">بدون إجراء</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell>
                            {item.verified ? (
                              <Badge className="bg-success/15 text-success text-[10px] cursor-pointer" onClick={() => handleUnverifyTransitionItem(item)}><CircleCheck className="h-3 w-3 ml-1" /> تم</Badge>
                            ) : (
                              <Button size="sm" variant="outline" className="h-7 text-[10px]" onClick={() => handleVerifyTransitionItem(item)}>
                                <ClipboardCheck className="h-3.5 w-3.5 ml-1" /> تأكيد
                              </Button>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                              <RowActionsMenu
                                onView={() => setEditingTransition(item)}
                                onDelete={() => handleDeleteTransitionItem(item)}
                                hide={["edit", "attachments", "print"]}
                                extraActions={[
                                  ...(!item.verified ? [{ label: "تأكيد التحقق", icon: <ClipboardCheck className="h-3.5 w-3.5" />, onClick: () => handleVerifyTransitionItem(item) }] : []),
                                  ...(item.verified ? [{ label: "إلغاء التأكيد", icon: <RefreshCw className="h-3.5 w-3.5" />, onClick: () => handleUnverifyTransitionItem(item) }] : []),
                                  ...(item.isManual && !item.registeredInSystem ? [{ label: "تسجيل في النظام", icon: <Archive className="h-3.5 w-3.5" />, onClick: () => handleRegisterManualItem(item) }] : []),
                                ]}
                              />
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ──── TAB: Analytics ──── */}
          <TabsContent value="analytics" className="space-y-4 mt-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="shadow-elegant">
                <CardContent className="p-4">
                  <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-primary" /> توزيع حالات الحملات
                  </h3>
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie data={statusChart} cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={3} dataKey="value" strokeWidth={2} stroke="hsl(var(--background))">
                        {statusChart.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: 12, direction: "rtl", fontSize: 11 }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="flex flex-wrap justify-center gap-3 mt-2">
                    {statusChart.map((s, i) => (
                      <div key={s.name} className="flex items-center gap-1.5 text-xs">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                        <span>{s.name}: <strong>{s.value}</strong></span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-elegant">
                <CardContent className="p-4">
                  <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                    <Activity className="h-4 w-4 text-primary" /> نتائج المسح والمطابقة
                  </h3>
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={resultChart} barSize={32}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
                      <XAxis dataKey="name" fontSize={10} tickLine={false} axisLine={false} />
                      <YAxis fontSize={10} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={{ borderRadius: 12, direction: "rtl", fontSize: 11 }} />
                      <Bar dataKey="value" name="العدد" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* AI Analysis */}
            <PageAIAnalysisPanel title="تحليلات الجرد الذكية" actions={inventoryAIActions} buildContext={buildAIContext} />
          </TabsContent>

          {/* ──── TAB: Process ──── */}
          <TabsContent value="process" className="space-y-4 mt-4">
            {/* Standard Process */}
            <Card className="shadow-elegant">
              <CardContent className="p-4">
                <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                  <ArrowRight className="h-4 w-4 text-primary" /> مراحل عملية الجرد القياسية
                </h3>
                <div className="flex items-center justify-between gap-2 overflow-x-auto pb-2">
                  {[
                    { label: "إنشاء حملة", desc: "تحديد النطاق والفرق", icon: Plus },
                    { label: "توزيع المهام", desc: "تعيين لجان ومواقع", icon: User },
                    { label: "مسح QR/Barcode", desc: "فحص فعلي وتسجيل", icon: QrCode },
                    { label: "مطابقة السجلات", desc: "مقارنة مع قاعدة البيانات", icon: ShieldCheck },
                    { label: "تحقق العُهد", desc: "التأكد من صحة الحيازة", icon: UserCheck },
                    { label: "معالجة الفروقات", desc: "تحقيق ومحاضر", icon: AlertTriangle },
                    { label: "اعتماد وتحديث", desc: "تحديث السجلات", icon: CheckCircle },
                  ].map((item, i, arr) => (
                    <div key={i} className="flex items-center gap-2">
                      <div className="min-w-[120px] text-center p-3 rounded-xl border bg-muted/20 hover:bg-muted/40 transition-colors">
                        <div className="w-9 h-9 mx-auto rounded-xl bg-primary text-primary-foreground flex items-center justify-center mb-2">
                          <item.icon className="h-4 w-4" />
                        </div>
                        <p className="text-[11px] font-bold">{item.label}</p>
                        <p className="text-[9px] text-muted-foreground mt-0.5">{item.desc}</p>
                      </div>
                      {i < arr.length - 1 && <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Transition Process */}
            <Card className="shadow-elegant border-warning/20">
              <CardContent className="p-4">
                <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                  <ArrowLeftRight className="h-4 w-4 text-warning" /> آلية الجرد الانتقالي (حصر الأصناف الحالية)
                </h3>
                <div className="flex items-center justify-between gap-2 overflow-x-auto pb-2">
                  {[
                    { label: "حصر مبدئي", desc: "جمع بيانات الأصناف من السجلات الورقية/القديمة", icon: Clipboard },
                    { label: "فحص ميداني", desc: "زيارة المواقع والتحقق الفعلي من وجود الأصناف", icon: PackageSearch },
                    { label: "توثيق الحالة", desc: "تسجيل الحالة الفعلية وتصوير الأصناف", icon: Scan },
                    { label: "تحديد الإجراء", desc: "تثبيت/نقل/استرجاع العُهدة حسب الوضع", icon: Settings },
                    { label: "تسليم العُهد", desc: "إنشاء محاضر تسليم رسمية للموظفين", icon: Handshake },
                    { label: "إدخال النظام", desc: "تسجيل الأصناف في النظام الآلي الجديد", icon: Archive },
                  ].map((item, i, arr) => (
                    <div key={i} className="flex items-center gap-2">
                      <div className="min-w-[120px] text-center p-3 rounded-xl border border-warning/20 bg-warning/5 hover:bg-warning/10 transition-colors">
                        <div className="w-9 h-9 mx-auto rounded-xl bg-warning text-warning-foreground flex items-center justify-center mb-2">
                          <item.icon className="h-4 w-4" />
                        </div>
                        <p className="text-[11px] font-bold">{item.label}</p>
                        <p className="text-[9px] text-muted-foreground mt-0.5">{item.desc}</p>
                      </div>
                      {i < arr.length - 1 && <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Best Practices */}
            <Card className="shadow-elegant">
              <CardContent className="p-4 space-y-4">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" /> أفضل الممارسات (ISO 55001 / ITAM)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {[
                    { title: "الجرد الدوري المنتظم", desc: "تنفيذ جرد شامل سنوياً وجرد ربعي للأصناف عالية القيمة مع فرق مستقلة لضمان الحياد" },
                    { title: "الجرد المفاجئ", desc: "تنفيذ عمليات جرد عشوائية دون إشعار مسبق لكشف أي تلاعب أو فقدان مبكر" },
                    { title: "تحقق العُهد المزدوج", desc: "التأكد من مطابقة الأصل المادي مع سجل العهدة والتوقيع الفعلي للمستلم" },
                    { title: "التوثيق الفوتوغرافي", desc: "تصوير الأصناف أثناء الجرد لتوثيق حالتها الفعلية وربطها بسجل الأصل" },
                    { title: "معالجة الفروقات", desc: "تشكيل لجنة تحقيق للأصول المفقودة أو المنقولة بدون إذن خلال 48 ساعة" },
                    { title: "الجرد الانتقالي", desc: "عند الأتمتة: حصر الأصناف الحالية أولاً، ثم تثبيت العُهد، ثم إدخالها في النظام الجديد" },
                  ].map((item, i) => (
                    <div key={i} className="p-3 rounded-lg border bg-muted/10">
                      <h4 className="text-xs font-bold mb-1">{item.title}</h4>
                      <p className="text-[10px] text-muted-foreground leading-relaxed">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* ===== DETAIL SHEET ===== */}
        <Sheet open={!!selected} onOpenChange={() => setSelected(null)}>
          <SheetContent side="left" className="w-full sm:max-w-2xl overflow-y-auto">
            {selected && (
              <>
                <SheetHeader>
                  <SheetTitle className="flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-primary" /> {selected.name}
                  </SheetTitle>
                </SheetHeader>
                <Tabs defaultValue="overview" className="mt-4">
                  <TabsList className="grid grid-cols-3 w-full">
                    <TabsTrigger value="overview">نظرة عامة</TabsTrigger>
                    <TabsTrigger value="assets">الأصول ({selected.scannedAssets.length})</TabsTrigger>
                    <TabsTrigger value="actions">الإجراءات</TabsTrigger>
                  </TabsList>
                  <TabsContent value="overview" className="space-y-4 mt-4">
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        ["رقم الحملة", selected.id], ["النوع", selected.type], ["الحالة", selected.status],
                        ["الفرع", selected.branch || "الكل"], ["النطاق", selected.scope],
                        ["البداية", selected.startDate], ["النهاية", selected.endDate],
                        ["الفرق", selected.assignedTo.join("، ")],
                      ].map(([l, v]) => (
                        <div key={l} className="bg-muted/20 rounded-lg p-2.5">
                          <p className="text-[10px] text-muted-foreground">{l}</p>
                          <p className="text-sm font-medium mt-0.5">{v}</p>
                        </div>
                      ))}
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1"><span>التقدم</span><span className="font-bold">{selected.progress}%</span></div>
                      <Progress value={selected.progress} className="h-3" />
                    </div>
                    <div className="grid grid-cols-5 gap-2 text-center">
                      <div className="p-3 rounded-lg border"><p className="text-xl font-bold">{selected.totalAssets}</p><p className="text-[10px] text-muted-foreground">إجمالي</p></div>
                      <div className="p-3 rounded-lg border bg-primary/5"><p className="text-xl font-bold text-primary">{selected.scanned}</p><p className="text-[10px] text-muted-foreground">ممسوح</p></div>
                      <div className="p-3 rounded-lg border bg-success/5"><p className="text-xl font-bold text-success">{selected.matched}</p><p className="text-[10px] text-muted-foreground">مطابق</p></div>
                      <div className="p-3 rounded-lg border bg-warning/5"><p className="text-xl font-bold text-warning">{selected.moved}</p><p className="text-[10px] text-muted-foreground">منقول</p></div>
                      <div className="p-3 rounded-lg border bg-destructive/5"><p className="text-xl font-bold text-destructive">{selected.missing}</p><p className="text-[10px] text-muted-foreground">مفقود</p></div>
                    </div>
                  </TabsContent>
                  <TabsContent value="assets" className="mt-4">
                    {selected.scannedAssets.length === 0 ? (
                      <p className="text-center text-muted-foreground py-8">لم يتم مسح أي أصول بعد</p>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-muted/30">
                            <TableHead className="text-right font-semibold">الكود</TableHead>
                            <TableHead className="text-right font-semibold">الأصل</TableHead>
                            <TableHead className="text-right font-semibold">الموقع</TableHead>
                            <TableHead className="text-right font-semibold">النتيجة</TableHead>
                            <TableHead className="text-right font-semibold">العهدة</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {selected.scannedAssets.map((s, i) => (
                            <TableRow key={i}>
                              <TableCell className="font-mono text-primary text-xs">{s.assetId}</TableCell>
                              <TableCell className="text-xs">{s.assetName}</TableCell>
                              <TableCell className="text-xs">{s.expectedLocation}</TableCell>
                              <TableCell>
                                <Badge variant={s.result === "مطابق" ? "default" : s.result === "مفقود" ? "destructive" : "secondary"} className="text-[10px]">{s.result}</Badge>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-1">
                                  <span className="text-xs">{s.custodian || "—"}</span>
                                  {s.custodyVerified && <CircleCheck className="h-3 w-3 text-success" />}
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    )}
                  </TabsContent>
                  <TabsContent value="actions" className="space-y-3 mt-4">
                    <div className="flex flex-wrap gap-2">
                      {selected.status === "مخططة" && <Button size="sm" onClick={() => { handleStartCampaign(selected); setSelected(null) }}><Play className="h-4 w-4 ml-1" /> بدء الحملة</Button>}
                      {selected.status === "قيد التنفيذ" && <Button size="sm" onClick={() => { openScanner(selected); setSelected(null) }}><QrCode className="h-4 w-4 ml-1" /> فتح الماسح</Button>}
                      {selected.status === "قيد التنفيذ" && <Button size="sm" variant="default" onClick={() => { handleCompleteCampaign(selected); setSelected(null) }}><CheckCircle className="h-4 w-4 ml-1" /> إتمام</Button>}
                      {selected.status === "قيد التنفيذ" && <Button size="sm" variant="outline" onClick={() => { handleSuspendCampaign(selected); setSelected(null) }}><Clock className="h-4 w-4 ml-1" /> تعليق</Button>}
                      {selected.status === "معلقة" && <Button size="sm" onClick={() => { handleResumeCampaign(selected); setSelected(null) }}><Play className="h-4 w-4 ml-1" /> استئناف</Button>}
                      {(selected.status === "مخططة" || selected.status === "قيد التنفيذ") && (
                        <Button size="sm" variant="outline" onClick={() => {
                          setEditingCampaign(selected)
                          setEditName(selected.name); setEditScope(selected.scope); setEditBranch(selected.branch)
                          setEditEnd(selected.endDate); setEditTeam(selected.assignedTo.join(", "))
                          setSelected(null)
                        }}>
                          <Settings className="h-4 w-4 ml-1" /> تعديل
                        </Button>
                      )}
                      {(selected.status === "مخططة" || selected.status === "قيد التنفيذ") && <Button size="sm" variant="outline" onClick={() => { handleCancelCampaign(selected); setSelected(null) }}><XCircle className="h-4 w-4 ml-1" /> إلغاء</Button>}
                      {(selected.status === "ملغاة" || selected.status === "مكتملة") && <Button size="sm" variant="destructive" onClick={() => { handleDeleteCampaign(selected); setSelected(null) }}><Trash2 className="h-4 w-4 ml-1" /> حذف</Button>}
                    </div>
                    <Separator />
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" onClick={() => handleDuplicateCampaign(selected)}><Plus className="h-4 w-4 ml-1" /> نسخ الحملة</Button>
                      <Button size="sm" variant="outline" onClick={() => exportCampaignCsv(selected)}><Download className="h-4 w-4 ml-1" /> تصدير CSV</Button>
                      <Button size="sm" variant="outline" onClick={() => printCampaignReport(selected)}><Printer className="h-4 w-4 ml-1" /> طباعة التقرير</Button>
                    </div>
                  </TabsContent>
                </Tabs>
              </>
            )}
          </SheetContent>
        </Sheet>

        {/* ===== TRANSITION ITEM DETAIL ===== */}
        <Dialog open={!!editingTransition} onOpenChange={() => setEditingTransition(null)}>
          <DialogContent className="max-w-md">
            {editingTransition && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <PackageCheck className="h-5 w-5 text-primary" /> تفاصيل وتعديل العنصر
                    {editingTransition.isManual && !editingTransition.registeredInSystem && (
                      <Badge variant="outline" className="text-[9px] border-warning text-warning">غير مسجل</Badge>
                    )}
                    {editingTransition.isManual && editingTransition.registeredInSystem && (
                      <Badge variant="outline" className="text-[9px] border-success text-success">تم التسجيل</Badge>
                    )}
                  </DialogTitle>
                </DialogHeader>
                <ScrollArea className="max-h-[65vh]">
                  <div className="space-y-3 p-1">
                    {editingTransition.isManual ? (
                      <>
                        <div>
                          <Label className="text-xs">كود الأصل</Label>
                          <Input className="mt-1" value={editingTransition.assetId} disabled />
                        </div>
                        <div>
                          <Label className="text-xs">اسم الصنف *</Label>
                          <Input className="mt-1" value={editingTransition.assetName} onChange={e => {
                            setTransitionItems(prev => prev.map(t => t.id === editingTransition.id ? { ...t, assetName: e.target.value } : t))
                            setEditingTransition({ ...editingTransition, assetName: e.target.value })
                          }} />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <Label className="text-xs">التصنيف</Label>
                            <Select value={editingTransition.category} onValueChange={v => {
                              setTransitionItems(prev => prev.map(t => t.id === editingTransition.id ? { ...t, category: v } : t))
                              setEditingTransition({ ...editingTransition, category: v })
                            }}>
                              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                {["أجهزة إلكترونية", "أثاث مكتبي", "معدات", "مركبات", "أجهزة كهربائية", "أدوات", "أخرى", "غير مصنف"].map(c => (
                                  <SelectItem key={c} value={c}>{c}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-xs">الرقم التسلسلي</Label>
                            <Input className="mt-1" value={editingTransition.serialNumber || ""} onChange={e => {
                              setTransitionItems(prev => prev.map(t => t.id === editingTransition.id ? { ...t, serialNumber: e.target.value } : t))
                              setEditingTransition({ ...editingTransition, serialNumber: e.target.value })
                            }} placeholder="S/N" />
                          </div>
                        </div>
                        <div>
                          <Label className="text-xs">الحائز الحالي *</Label>
                          <Input className="mt-1" value={editingTransition.currentHolder} onChange={e => {
                            setTransitionItems(prev => prev.map(t => t.id === editingTransition.id ? { ...t, currentHolder: e.target.value } : t))
                            setEditingTransition({ ...editingTransition, currentHolder: e.target.value })
                          }} />
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                          <div>
                            <Label className="text-xs">القسم</Label>
                            <Input className="mt-1" value={editingTransition.department} onChange={e => {
                              setTransitionItems(prev => prev.map(t => t.id === editingTransition.id ? { ...t, department: e.target.value } : t))
                              setEditingTransition({ ...editingTransition, department: e.target.value })
                            }} />
                          </div>
                          <div>
                            <Label className="text-xs">الموقع</Label>
                            <Input className="mt-1" value={editingTransition.location} onChange={e => {
                              setTransitionItems(prev => prev.map(t => t.id === editingTransition.id ? { ...t, location: e.target.value } : t))
                              setEditingTransition({ ...editingTransition, location: e.target.value })
                            }} />
                          </div>
                          <div>
                            <Label className="text-xs">الكمية</Label>
                            <Input type="number" min="1" className="mt-1" value={editingTransition.quantity || 1} onChange={e => {
                              const q = parseInt(e.target.value) || 1
                              setTransitionItems(prev => prev.map(t => t.id === editingTransition.id ? { ...t, quantity: q } : t))
                              setEditingTransition({ ...editingTransition, quantity: q })
                            }} />
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        {[
                          ["كود الأصل", editingTransition.assetId],
                          ["اسم الأصل", editingTransition.assetName],
                          ["التصنيف", editingTransition.category],
                        ].map(([l, v]) => (
                          <div key={l} className="flex justify-between items-center border-b border-border/30 pb-2">
                            <span className="text-xs text-muted-foreground">{l}</span>
                            <span className="text-sm font-medium">{v}</span>
                          </div>
                        ))}
                        <div>
                          <Label className="text-xs">الحائز الحالي</Label>
                          <Input className="mt-1" value={editingTransition.currentHolder} onChange={e => {
                            setTransitionItems(prev => prev.map(t => t.id === editingTransition.id ? { ...t, currentHolder: e.target.value } : t))
                            setEditingTransition({ ...editingTransition, currentHolder: e.target.value })
                          }} />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <Label className="text-xs">القسم</Label>
                            <Input className="mt-1" value={editingTransition.department} onChange={e => {
                              setTransitionItems(prev => prev.map(t => t.id === editingTransition.id ? { ...t, department: e.target.value } : t))
                              setEditingTransition({ ...editingTransition, department: e.target.value })
                            }} />
                          </div>
                          <div>
                            <Label className="text-xs">الموقع</Label>
                            <Input className="mt-1" value={editingTransition.location} onChange={e => {
                              setTransitionItems(prev => prev.map(t => t.id === editingTransition.id ? { ...t, location: e.target.value } : t))
                              setEditingTransition({ ...editingTransition, location: e.target.value })
                            }} />
                          </div>
                        </div>
                      </>
                    )}
                    <div>
                      <Label className="text-xs">الحالة الفعلية</Label>
                      <Select value={editingTransition.physicalStatus} onValueChange={v => {
                        handleUpdatePhysicalStatus(editingTransition.id, v as PhysicalStatus)
                        setEditingTransition({ ...editingTransition, physicalStatus: v as PhysicalStatus })
                      }}>
                        <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="موجود">✅ موجود</SelectItem>
                          <SelectItem value="مفقود">❌ مفقود</SelectItem>
                          <SelectItem value="تالف">⚠️ تالف</SelectItem>
                          <SelectItem value="منقول">🔄 منقول</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-xs">الإجراء</Label>
                      <Select value={editingTransition.custodyAction} onValueChange={v => {
                        handleUpdateTransitionAction(editingTransition.id, v as CustodyAction)
                        setEditingTransition({ ...editingTransition, custodyAction: v as CustodyAction })
                      }}>
                        <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="تثبيت عهدة">تثبيت عهدة</SelectItem>
                          <SelectItem value="نقل عهدة">نقل عهدة</SelectItem>
                          <SelectItem value="استرجاع">استرجاع</SelectItem>
                          <SelectItem value="شطب">شطب</SelectItem>
                          <SelectItem value="بدون إجراء">بدون إجراء</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {(editingTransition.custodyAction === "نقل عهدة") && (
                      <div>
                        <Label className="text-xs">المستلم الجديد</Label>
                        <Input className="mt-1" value={editingTransition.newCustodian || ""} onChange={e => {
                          handleUpdateTransitionCustodian(editingTransition.id, e.target.value)
                          setEditingTransition({ ...editingTransition, newCustodian: e.target.value })
                        }} placeholder="اسم المستلم الجديد" />
                      </div>
                    )}
                    <div>
                      <Label className="text-xs">ملاحظات</Label>
                      <Textarea className="mt-1" rows={2} value={editingTransition.notes} onChange={e => {
                        handleUpdateTransitionNotes(editingTransition.id, e.target.value)
                        setEditingTransition({ ...editingTransition, notes: e.target.value })
                      }} placeholder="ملاحظات إضافية..." />
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t">
                      <span className="text-xs text-muted-foreground">التحقق</span>
                      {editingTransition.verified ?
                        <Badge className="bg-success/15 text-success">تم - {editingTransition.verifiedDate}</Badge> :
                        <Badge variant="outline">لم يتم بعد</Badge>
                      }
                    </div>
                    {editingTransition.custodyAssigned && (
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-muted-foreground">تثبيت العهدة</span>
                        <Badge className="bg-primary/15 text-primary">تم تثبيت العهدة</Badge>
                      </div>
                    )}
                  </div>
                </ScrollArea>
                <DialogFooter className="flex gap-2">
                  <Button size="sm" variant="destructive" onClick={() => { handleDeleteTransitionItem(editingTransition); setEditingTransition(null) }}>
                    <Trash2 className="h-4 w-4 ml-1" /> حذف
                  </Button>
                  {editingTransition.isManual && !editingTransition.registeredInSystem && (
                    <Button size="sm" variant="outline" onClick={() => {
                      handleRegisterManualItem(editingTransition)
                      setEditingTransition({ ...editingTransition, registeredInSystem: true })
                    }}>
                      <Archive className="h-4 w-4 ml-1" /> تسجيل في النظام
                    </Button>
                  )}
                  {!editingTransition.verified ? (
                    <Button size="sm" onClick={() => { handleVerifyTransitionItem(editingTransition); setEditingTransition(null) }}>
                      <ClipboardCheck className="h-4 w-4 ml-1" /> تأكيد التحقق
                    </Button>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => { handleUnverifyTransitionItem(editingTransition); setEditingTransition(null) }}>
                      <RefreshCw className="h-4 w-4 ml-1" /> إلغاء التأكيد
                    </Button>
                  )}
                </DialogFooter>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* ===== CREATE CAMPAIGN DIALOG ===== */}
        <Dialog open={showCreate} onOpenChange={v => { setShowCreate(v); if (!v) resetCreateForm() }}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2"><Plus className="h-5 w-5 text-primary" /> إنشاء حملة جرد جديدة</DialogTitle>
              <div className="flex items-center gap-2 pt-3">
                {["معلومات الحملة", "النطاق والفرق"].map((s, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${i === createStep ? "bg-primary text-primary-foreground" : i < createStep ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"}`}>{i + 1}</div>
                    <span className={`text-xs ${i === createStep ? "text-foreground font-medium" : "text-muted-foreground"}`}>{s}</span>
                    {i < 1 && <div className="w-6 h-px bg-border" />}
                  </div>
                ))}
              </div>
            </DialogHeader>

            {createStep === 0 && (
              <div className="space-y-4">
                <div>
                  <Label className="text-sm">اسم الحملة *</Label>
                  <Input value={newName} onChange={e => setNewName(e.target.value)} placeholder="مثال: جرد سنوي شامل" className="mt-1" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-sm">نوع الجرد</Label>
                    <Select value={newType} onValueChange={v => setNewType(v as CampaignType)}>
                      <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="دوري">دوري</SelectItem>
                        <SelectItem value="مفاجئ">مفاجئ</SelectItem>
                        <SelectItem value="مستمر">مستمر</SelectItem>
                        <SelectItem value="انتقالي">انتقالي (حصر الأصناف الحالية)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-sm">الفرع</Label>
                    <Select value={newBranch || "all"} onValueChange={v => setNewBranch(v === "all" ? "" : v)}>
                      <SelectTrigger className="mt-1"><SelectValue placeholder="الكل" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">جميع الفروع</SelectItem>
                        {branches.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="text-sm">تاريخ البداية *</Label><Input type="date" value={newStart} onChange={e => setNewStart(e.target.value)} className="mt-1" /></div>
                  <div><Label className="text-sm">تاريخ النهاية</Label><Input type="date" value={newEnd} onChange={e => setNewEnd(e.target.value)} className="mt-1" /></div>
                </div>
                <div className="flex items-center gap-2 p-3 rounded-lg border bg-muted/20">
                  <input type="checkbox" checked={newCustodyScope} onChange={e => setNewCustodyScope(e.target.checked)} className="rounded" />
                  <div>
                    <p className="text-sm font-medium">يشمل تحقق العُهد</p>
                    <p className="text-[10px] text-muted-foreground">التحقق من صحة حيازة الأصول وتطابق العُهد أثناء الجرد</p>
                  </div>
                </div>
              </div>
            )}

            {createStep === 1 && (
              <div className="space-y-4">
                <div>
                  <Label className="text-sm">النطاق والوصف</Label>
                  <Textarea value={newScope} onChange={e => setNewScope(e.target.value)} placeholder="وصف نطاق الجرد..." rows={2} className="mt-1" />
                </div>
                <div>
                  <Label className="text-sm">مركز التكلفة</Label>
                  <Select value={newCC || "all"} onValueChange={v => setNewCC(v === "all" ? "" : v)}>
                    <SelectTrigger className="mt-1"><SelectValue placeholder="الكل" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">جميع المراكز</SelectItem>
                      {costCenters.map(c => <SelectItem key={c.code} value={c.code}>{c.code} - {c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-sm">فرق الجرد (مفصولة بفاصلة)</Label>
                  <Input value={newTeam} onChange={e => setNewTeam(e.target.value)} placeholder="فريق الجرد الأول, فريق الجرد الثاني" className="mt-1" />
                </div>
              </div>
            )}

            <DialogFooter className="flex gap-2 pt-2">
              {createStep > 0 && <Button variant="outline" onClick={() => setCreateStep(s => s - 1)}>السابق</Button>}
              {createStep < 1 ? (
                <Button onClick={() => setCreateStep(1)}>التالي</Button>
              ) : (
                <Button onClick={handleCreateCampaign}><Plus className="h-4 w-4 ml-1" /> إنشاء الحملة</Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ===== QR SCANNER DIALOG ===== */}
        <Dialog open={showScanner} onOpenChange={setShowScanner}>
          <DialogContent className="max-w-3xl max-h-[90vh]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <QrCode className="h-5 w-5 text-primary" /> ماسح الأصول — {scannerCampaign?.name}
              </DialogTitle>
            </DialogHeader>
            <ScrollArea className="max-h-[72vh]">
              <div className="space-y-4 p-1">
                {/* Scan Input */}
                <Card className="border-2 border-dashed border-primary/30 bg-primary/5">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <ScanLine className="h-5 w-5 text-primary animate-pulse" />
                      <span className="text-sm font-bold">مسح أصل جديد</span>
                      {scannerCampaign?.custodyScope && (
                        <Badge variant="outline" className="text-[10px]"><UserCheck className="h-3 w-3 ml-1" /> تحقق العُهد مفعّل</Badge>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Input
                        value={scanInput}
                        onChange={e => setScanInput(e.target.value)}
                        onKeyDown={e => e.key === "Enter" && handleScan()}
                        placeholder="أدخل كود الأصل أو الباركود أو الرقم التسلسلي..."
                        className="flex-1"
                        autoFocus
                      />
                      <Button onClick={handleScan} disabled={!scanInput.trim()}>
                        <QrCode className="h-4 w-4 ml-1" /> مسح
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Scan Stats */}
                <div className="grid grid-cols-5 gap-2 text-center">
                  <div className="p-2 rounded-lg border bg-primary/5"><p className="text-lg font-bold text-primary">{scanResults.length}</p><p className="text-[9px]">ممسوح</p></div>
                  <div className="p-2 rounded-lg border bg-success/5"><p className="text-lg font-bold text-success">{scanResults.filter(s => s.result === "مطابق").length}</p><p className="text-[9px]">مطابق</p></div>
                  <div className="p-2 rounded-lg border bg-warning/5"><p className="text-lg font-bold text-warning">{scanResults.filter(s => s.result === "منقول").length}</p><p className="text-[9px]">منقول</p></div>
                  <div className="p-2 rounded-lg border bg-destructive/5"><p className="text-lg font-bold text-destructive">{scanResults.filter(s => s.result === "غير معرّف").length}</p><p className="text-[9px]">غير معرّف</p></div>
                  <div className="p-2 rounded-lg border bg-accent"><p className="text-lg font-bold text-accent-foreground">{scanResults.filter(s => s.custodyVerified).length}</p><p className="text-[9px]">عهدة مؤكدة</p></div>
                </div>

                {/* Table */}
                {scanResults.length > 0 && (
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/30">
                        <TableHead className="text-right font-semibold">الكود</TableHead>
                        <TableHead className="text-right font-semibold">الأصل</TableHead>
                        <TableHead className="text-right font-semibold">الموقع</TableHead>
                        <TableHead className="text-right font-semibold">العهدة</TableHead>
                        <TableHead className="text-right font-semibold">النتيجة</TableHead>
                        <TableHead className="text-right font-semibold w-10"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {scanResults.map((s, i) => (
                        <TableRow key={i} className={s.result === "مفقود" ? "bg-destructive/5" : s.result === "غير معرّف" ? "bg-warning/5" : ""}>
                          <TableCell className="font-mono text-primary text-xs">{s.assetId}</TableCell>
                          <TableCell className="text-xs">{s.assetName}</TableCell>
                          <TableCell className="text-xs">{s.expectedLocation}</TableCell>
                          <TableCell className="text-xs">
                            {s.custodian ? (
                              <div className="flex items-center gap-1">
                                <span>{s.custodian}</span>
                                {s.custodyVerified && <CircleCheck className="h-3 w-3 text-success" />}
                              </div>
                            ) : "—"}
                          </TableCell>
                          <TableCell>
                            <Select value={s.result} onValueChange={v => updateScanResult(i, v as ScanResult)}>
                              <SelectTrigger className="h-7 w-[100px] text-[10px]"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="مطابق">✅ مطابق</SelectItem>
                                <SelectItem value="منقول">🔄 منقول</SelectItem>
                                <SelectItem value="مفقود">❌ مفقود</SelectItem>
                                <SelectItem value="غير معرّف">⚠️ غير معرّف</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell>
                            <button className="action-icon delete" title="حذف" onClick={() => setScanResults(prev => prev.filter((_, idx) => idx !== i))}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}

                <div className="flex gap-2 justify-end pt-2">
                  <Button variant="outline" onClick={() => setShowScanner(false)}>إغلاق</Button>
                  <Button onClick={handleSaveScan} disabled={scanResults.length === 0}>
                    <CheckCircle className="h-4 w-4 ml-1" /> حفظ نتائج المسح ({scanResults.length})
                  </Button>
                </div>
              </div>
            </ScrollArea>
          </DialogContent>
        </Dialog>

        {/* ===== ADD TRANSITION ITEM DIALOG ===== */}
        <Dialog open={showAddTransition} onOpenChange={v => { setShowAddTransition(v); if (!v) resetAddTransForm() }}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5 text-primary" /> إضافة عنصر للجرد الانتقالي
              </DialogTitle>
            </DialogHeader>
            <Tabs value={addTransMode} onValueChange={v => setAddTransMode(v as "registered" | "manual")} className="mt-1">
              <TabsList className="grid grid-cols-2 w-full">
                <TabsTrigger value="registered">أصل مسجل بالنظام</TabsTrigger>
                <TabsTrigger value="manual">إدخال يدوي (غير مسجل)</TabsTrigger>
              </TabsList>

              <TabsContent value="registered" className="space-y-4 mt-3">
                <div>
                  <Label className="text-sm">اختر الأصل *</Label>
                  <Select value={addTransAssetId} onValueChange={setAddTransAssetId}>
                    <SelectTrigger className="mt-1"><SelectValue placeholder="اختر أصلاً..." /></SelectTrigger>
                    <SelectContent>
                      {allAssets.filter(a => !transitionItems.find(t => t.assetId === a.id)).map(a => (
                        <SelectItem key={a.id} value={a.id}>{a.id} — {a.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-sm">الحائز الحالي (اختياري — سيتم تعبئته تلقائياً)</Label>
                  <Input value={addTransHolder} onChange={e => setAddTransHolder(e.target.value)} placeholder="اسم الحائز" className="mt-1" />
                </div>
              </TabsContent>

              <TabsContent value="manual" className="space-y-4 mt-3">
                <div className="p-3 rounded-lg border border-warning/30 bg-warning/5">
                  <p className="text-xs text-warning flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    هذا الصنف غير مسجل في النظام — سيتم تمييزه بشارة "غير مسجل" ويمكن تسجيله لاحقاً
                  </p>
                </div>
                <div>
                  <Label className="text-sm">اسم الصنف *</Label>
                  <Input value={addTransManualName} onChange={e => setAddTransManualName(e.target.value)} placeholder="مثال: طابعة HP LaserJet" className="mt-1" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-sm">التصنيف / الفئة</Label>
                    <Select value={addTransManualCategory} onValueChange={setAddTransManualCategory}>
                      <SelectTrigger className="mt-1"><SelectValue placeholder="اختر الفئة..." /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="أجهزة إلكترونية">أجهزة إلكترونية</SelectItem>
                        <SelectItem value="أثاث مكتبي">أثاث مكتبي</SelectItem>
                        <SelectItem value="معدات">معدات</SelectItem>
                        <SelectItem value="مركبات">مركبات</SelectItem>
                        <SelectItem value="أجهزة كهربائية">أجهزة كهربائية</SelectItem>
                        <SelectItem value="أدوات">أدوات</SelectItem>
                        <SelectItem value="أخرى">أخرى</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-sm">الرقم التسلسلي (اختياري)</Label>
                    <Input value={addTransManualSerial} onChange={e => setAddTransManualSerial(e.target.value)} placeholder="S/N" className="mt-1" />
                  </div>
                </div>
                <div>
                  <Label className="text-sm">الحائز الحالي *</Label>
                  <Input value={addTransHolder} onChange={e => setAddTransHolder(e.target.value)} placeholder="اسم الموظف الحائز" className="mt-1" />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <Label className="text-sm">القسم</Label>
                    <Input value={addTransManualDept} onChange={e => setAddTransManualDept(e.target.value)} placeholder="القسم" className="mt-1" />
                  </div>
                  <div>
                    <Label className="text-sm">الموقع</Label>
                    <Input value={addTransManualLocation} onChange={e => setAddTransManualLocation(e.target.value)} placeholder="الموقع" className="mt-1" />
                  </div>
                  <div>
                    <Label className="text-sm">الكمية</Label>
                    <Input type="number" min="1" value={addTransManualQty} onChange={e => setAddTransManualQty(e.target.value)} className="mt-1" />
                  </div>
                </div>
              </TabsContent>
            </Tabs>

            {/* Common fields */}
            <div className="space-y-4 pt-2 border-t">
              <div>
                <Label className="text-sm">الحالة الفعلية</Label>
                <Select value={addTransStatus} onValueChange={setAddTransStatus}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="موجود">✅ موجود</SelectItem>
                    <SelectItem value="مفقود">❌ مفقود</SelectItem>
                    <SelectItem value="تالف">⚠️ تالف</SelectItem>
                    <SelectItem value="منقول">🔄 منقول</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm">ملاحظات</Label>
                <Textarea value={addTransNotes} onChange={e => setAddTransNotes(e.target.value)} placeholder="ملاحظات..." rows={2} className="mt-1" />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setShowAddTransition(false); resetAddTransForm() }}>إلغاء</Button>
              <Button onClick={handleAddTransitionItem}><Plus className="h-4 w-4 ml-1" /> إضافة</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ===== EDIT CAMPAIGN DIALOG ===== */}
        <Dialog open={!!editingCampaign} onOpenChange={() => setEditingCampaign(null)}>
          <DialogContent className="max-w-md">
            {editingCampaign && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Settings className="h-5 w-5 text-primary" /> تعديل حملة: {editingCampaign.id}
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label className="text-sm">اسم الحملة</Label>
                    <Input value={editName} onChange={e => setEditName(e.target.value)} className="mt-1" />
                  </div>
                  <div>
                    <Label className="text-sm">النطاق</Label>
                    <Textarea value={editScope} onChange={e => setEditScope(e.target.value)} rows={2} className="mt-1" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-sm">الفرع</Label>
                      <Select value={editBranch || "all"} onValueChange={v => setEditBranch(v === "all" ? "" : v)}>
                        <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">جميع الفروع</SelectItem>
                          {branches.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-sm">تاريخ النهاية</Label>
                      <Input type="date" value={editEnd} onChange={e => setEditEnd(e.target.value)} className="mt-1" />
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm">فرق الجرد</Label>
                    <Input value={editTeam} onChange={e => setEditTeam(e.target.value)} className="mt-1" />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setEditingCampaign(null)}>إلغاء</Button>
                  <Button onClick={handleEditCampaign}>حفظ التعديلات</Button>
                </DialogFooter>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  )
}
