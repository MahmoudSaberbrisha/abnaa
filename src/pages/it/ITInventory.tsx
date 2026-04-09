import { useState, useMemo, useEffect, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { WorkflowMapButton, type WorkflowStage } from "@/components/WorkflowMapButton"
import { StatCard } from "@/components/StatCard"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import { FormTabs } from "@/components/ui/form-tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { Progress } from "@/components/ui/progress"
import { Checkbox } from "@/components/ui/checkbox"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { AIResultSheet } from "@/components/events/AIResultSheet"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import {
  ClipboardCheck, Plus, Search, Trash2, Edit, Bot, CheckCircle, Filter,
  AlertTriangle, XCircle, FileText, User, PackageCheck,
  Printer, Play, CircleDot, ClipboardList, Sparkles, Loader2,
  ScanBarcode, ShieldCheck, Target, ArrowLeftRight, Download, Monitor, Building2
} from "lucide-react"
import {
  useITInventoryCampaigns, useITInventoryItems,
  useCreateITInventoryCampaign, useUpdateITInventoryCampaign, useDeleteITInventoryCampaign,
  useCreateITInventoryItem, useUpdateITInventoryItem, useDeleteITInventoryItem,
  type ITInventoryCampaign, type ITInventoryItem
} from "@/hooks/useITInventoryData"
import { supabase } from "@/integrations/supabase/client"
import { useQueryClient } from "@tanstack/react-query"

const workflowStages: WorkflowStage[] = [
  { key: "plan", label: "التخطيط", responsible: "مسؤول الجرد", icon: ClipboardList, desc: "تحديد نطاق وجدول الجرد" },
  { key: "prepare", label: "التجهيز", responsible: "فريق الجرد", icon: PackageCheck, desc: "تجهيز القوائم والأدوات" },
  { key: "execute", label: "التنفيذ الميداني", responsible: "فريق الجرد", icon: ScanBarcode, desc: "فحص الأجهزة ومطابقتها" },
  { key: "verify", label: "التحقق والمراجعة", responsible: "المشرف", icon: ShieldCheck, desc: "التحقق من نتائج الجرد" },
  { key: "reconcile", label: "التسوية", responsible: "مسؤول الأصول", icon: ArrowLeftRight, desc: "معالجة الفروقات والتسويات" },
  { key: "close", label: "الإغلاق والتقرير", responsible: "النظام", icon: FileText, desc: "إصدار التقرير النهائي وأرشفته" },
]

const statusConfig: Record<string, { label: string; color: string }> = {
  "مسودة": { label: "مسودة", color: "bg-muted text-muted-foreground" },
  "قيد التنفيذ": { label: "قيد التنفيذ", color: "bg-warning/15 text-warning" },
  "مكتملة": { label: "مكتملة", color: "bg-success/15 text-success" },
  "معلقة": { label: "معلقة", color: "bg-info/15 text-info" },
  "ملغاة": { label: "ملغاة", color: "bg-destructive/15 text-destructive" },
}

const matchConfig: Record<string, { label: string; color: string; icon: any }> = {
  "مطابق": { label: "مطابق", color: "bg-success/15 text-success", icon: CheckCircle },
  "غير مطابق": { label: "غير مطابق", color: "bg-destructive/15 text-destructive", icon: XCircle },
  "غير محدد": { label: "غير محدد", color: "bg-muted text-muted-foreground", icon: CircleDot },
  "مفقود": { label: "مفقود", color: "bg-warning/15 text-warning", icon: AlertTriangle },
  "فائض": { label: "فائض", color: "bg-info/15 text-info", icon: Plus },
}

const scopeOptions = ["شامل", "جزئي", "عشوائي"]
const campaignStatusOptions = ["مسودة", "قيد التنفيذ", "مكتملة", "معلقة", "ملغاة"]
const matchOptions = ["مطابق", "غير مطابق", "مفقود", "فائض", "غير محدد"]
const conditionOptions = ["ممتازة", "جيدة", "مقبولة", "تحتاج صيانة", "تالفة"]
const categoryOptions = ["كمبيوتر محمول", "كمبيوتر مكتبي", "طابعات", "شاشات", "خوادم", "معدات شبكات", "أجهزة عرض", "أخرى"]
const departmentOptions = ["تقنية المعلومات", "الموارد البشرية", "المالية", "الإدارة العامة", "خدمات الطلاب", "المشتريات", "المرافق", "الأكاديميات"]
const EMPTY = "__none__"

interface DeviceFromDB {
  id: string; name: string; category: string; serial_number: string | null
  asset_number: string; location: string | null; department: string | null
  custodian: string | null; status: string
}

const emptyCampaignForm = {
  name: "", description: "", campaignDate: new Date().toISOString().split("T")[0],
  startDate: new Date().toISOString().split("T")[0], endDate: "",
  scope: "شامل", department: "", location: "", assignedTo: "", status: "مسودة", notes: "",
}

const emptyItemForm = {
  deviceName: "", deviceCategory: "كمبيوتر محمول", serialNumber: "", assetNumber: "", barcode: "",
  expectedLocation: "", actualLocation: "", expectedStatus: "نشط", actualStatus: "",
  expectedCustodian: "", actualCustodian: "", condition: "جيدة", matchStatus: "غير محدد",
  discrepancyType: "", discrepancyNotes: "", verifiedBy: "", notes: "",
}

export default function ITInventory() {
  const queryClient = useQueryClient()
  const { data: campaigns = [], isLoading } = useITInventoryCampaigns()
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null)
  const selectedCampaign = useMemo(() => campaigns.find(c => c.id === selectedCampaignId) || null, [campaigns, selectedCampaignId])
  const { data: items = [] } = useITInventoryItems(selectedCampaignId || undefined)

  const createCampaign = useCreateITInventoryCampaign()
  const updateCampaign = useUpdateITInventoryCampaign()
  const deleteCampaign = useDeleteITInventoryCampaign()
  const createItem = useCreateITInventoryItem()
  const updateItem = useUpdateITInventoryItem()
  const deleteItem = useDeleteITInventoryItem()

  const invalidateAll = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["it-inventory-campaigns"] })
    queryClient.invalidateQueries({ queryKey: ["it-inventory-items"] })
  }, [queryClient])

  const [showCampaignDialog, setShowCampaignDialog] = useState(false)
  const [showItemDialog, setShowItemDialog] = useState(false)
  const [showDetail, setShowDetail] = useState(false)
  const [editingCampaign, setEditingCampaign] = useState<ITInventoryCampaign | null>(null)
  const [editingItem, setEditingItem] = useState<ITInventoryItem | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<{ type: "campaign" | "item"; id: string } | null>(null)
  const [campaignForm, setCampaignForm] = useState(emptyCampaignForm)
  const [itemForm, setItemForm] = useState(emptyItemForm)
  const [searchTerm, setSearchTerm] = useState("")
  const [campaignFormTab, setCampaignFormTab] = useState("basic")
  const [itemFormTab, setItemFormTab] = useState("device")
  const [filterStatus, setFilterStatus] = useState("")
  const [filterScope, setFilterScope] = useState("")
  const [showAI, setShowAI] = useState(false)
  const [aiResult, setAIResult] = useState("")
  const [aiLoading, setAILoading] = useState(false)
  const [itemSearch, setItemSearch] = useState("")
  const [filterMatch, setFilterMatch] = useState("")

  // Device loading from assets table
  const [dbDevices, setDbDevices] = useState<DeviceFromDB[]>([])
  const [selectedDeviceIds, setSelectedDeviceIds] = useState<Set<string>>(new Set())
  const [loadingDevices, setLoadingDevices] = useState(false)
  const [deviceFilter, setDeviceFilter] = useState("")
  const [smartFillLoading, setSmartFillLoading] = useState(false)

  // Load devices when department changes
  useEffect(() => {
    if (!showCampaignDialog) return
    loadDevices()
  }, [showCampaignDialog, campaignForm.department, campaignForm.location])

  const loadDevices = async () => {
    setLoadingDevices(true)
    try {
      let query = supabase.from("assets").select("id, name, category, serial_number, asset_number, location, department, custodian, status")
        .in("category", ["كمبيوتر محمول", "كمبيوتر مكتبي", "طابعات", "شاشات", "خوادم", "معدات شبكات", "أجهزة عرض", "إلكترونيات", "أجهزة تقنية"])
        .eq("is_active", true)
        .order("name")

      if (campaignForm.department) {
        query = query.eq("department", campaignForm.department)
      }
      if (campaignForm.location) {
        query = query.ilike("location", `%${campaignForm.location}%`)
      }

      const { data } = await query.limit(200)
      setDbDevices((data || []) as DeviceFromDB[])
    } catch { /* ignore */ }
    setLoadingDevices(false)
  }

  const filteredDevices = useMemo(() => {
    if (!deviceFilter) return dbDevices
    return dbDevices.filter(d =>
      d.name.includes(deviceFilter) || (d.serial_number || "").includes(deviceFilter) ||
      d.asset_number.includes(deviceFilter) || (d.location || "").includes(deviceFilter)
    )
  }, [dbDevices, deviceFilter])

  const toggleDevice = (id: string) => {
    setSelectedDeviceIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }

  const selectAllDevices = () => {
    if (selectedDeviceIds.size === filteredDevices.length) {
      setSelectedDeviceIds(new Set())
    } else {
      setSelectedDeviceIds(new Set(filteredDevices.map(d => d.id)))
    }
  }

  // KPIs
  const totalCampaigns = campaigns.length
  const activeCampaigns = campaigns.filter(c => c.status === "قيد التنفيذ").length
  const completedCampaigns = campaigns.filter(c => c.status === "مكتملة").length
  const avgMatch = campaigns.length ? Math.round(campaigns.reduce((s, c) => s + c.matchPercentage, 0) / campaigns.length) : 0

  const filtered = useMemo(() => {
    return campaigns.filter(c => {
      if (searchTerm && !c.name.includes(searchTerm) && !c.campaignNumber.includes(searchTerm) && !(c.location || "").includes(searchTerm)) return false
      if (filterStatus && c.status !== filterStatus) return false
      if (filterScope && c.scope !== filterScope) return false
      return true
    })
  }, [campaigns, searchTerm, filterStatus, filterScope])

  const filteredItems = useMemo(() => {
    return items.filter(i => {
      if (itemSearch && !i.deviceName.includes(itemSearch) && !(i.serialNumber || "").includes(itemSearch) && !(i.assetNumber || "").includes(itemSearch)) return false
      if (filterMatch && i.matchStatus !== filterMatch) return false
      return true
    })
  }, [items, itemSearch, filterMatch])

  // === CAMPAIGN CRUD ===
  const openNewCampaign = () => {
    setEditingCampaign(null)
    setCampaignForm(emptyCampaignForm)
    setSelectedDeviceIds(new Set())
    setShowCampaignDialog(true)
  }
  const openEditCampaign = (c: ITInventoryCampaign) => {
    setEditingCampaign(c)
    setCampaignForm({
      name: c.name, description: c.description || "", campaignDate: c.campaignDate,
      startDate: c.startDate || "", endDate: c.endDate || "", scope: c.scope,
      department: c.department || "", location: c.location || "", assignedTo: c.assignedTo || "",
      status: c.status, notes: c.notes || "",
    })
    setSelectedDeviceIds(new Set())
    setShowCampaignDialog(true)
  }

  const handleSaveCampaign = async () => {
    if (!campaignForm.name.trim()) { toast.error("يرجى إدخال اسم الحملة"); return }

    if (editingCampaign) {
      updateCampaign.mutate({ id: editingCampaign.id, ...campaignForm })
    } else {
      // Create campaign first
      const { data: newCampaign, error } = await supabase.from("it_inventory_campaigns").insert({
        name: campaignForm.name,
        description: campaignForm.description || null,
        campaign_date: campaignForm.campaignDate,
        start_date: campaignForm.startDate || null,
        end_date: campaignForm.endDate || null,
        scope: campaignForm.scope,
        department: campaignForm.department || null,
        location: campaignForm.location || null,
        assigned_to: campaignForm.assignedTo || null,
        status: campaignForm.status,
        notes: campaignForm.notes || null,
      }).select("id").single()

      if (error || !newCampaign) {
        toast.error("حدث خطأ أثناء إنشاء الحملة")
        return
      }

      // Add selected devices as inventory items
      if (selectedDeviceIds.size > 0) {
        const selectedDevs = dbDevices.filter(d => selectedDeviceIds.has(d.id))
        const itemsToInsert = selectedDevs.map(d => ({
          campaign_id: newCampaign.id,
          device_name: d.name,
          device_category: d.category,
          serial_number: d.serial_number,
          asset_number: d.asset_number,
          expected_location: d.location,
          expected_status: d.status,
          expected_custodian: d.custodian,
          condition: "جيدة",
          match_status: "غير محدد",
        }))
        await supabase.from("it_inventory_items").insert(itemsToInsert)

        // Update campaign stats
        await supabase.from("it_inventory_campaigns").update({
          total_items: selectedDevs.length,
        }).eq("id", newCampaign.id)
      }

      toast.success("تم إنشاء حملة الجرد بنجاح مع " + selectedDeviceIds.size + " جهاز")
      invalidateAll()
    }
    setShowCampaignDialog(false)
  }

  const handleStatusChange = async (c: ITInventoryCampaign, newStatus: string) => {
    // Validate workflow transitions
    if (newStatus === "قيد التنفيذ" && c.status !== "مسودة" && c.status !== "معلقة") {
      toast.error("لا يمكن بدء التنفيذ إلا من حالة مسودة أو معلقة"); return
    }
    if (newStatus === "مكتملة" && c.status !== "قيد التنفيذ") {
      toast.error("لا يمكن إكمال الحملة إلا من حالة قيد التنفيذ"); return
    }

    // When starting execution, validate campaign has items
    if (newStatus === "قيد التنفيذ" && c.totalItems === 0) {
      toast.error("لا يمكن بدء التنفيذ بدون عناصر جرد — أضف أجهزة أولاً"); return
    }

    // When completing, recalculate stats first
    if (newStatus === "مكتملة") {
      const { data: itemsData } = await supabase.from("it_inventory_items").select("*").eq("campaign_id", c.id)
      if (itemsData) {
        const unverified = itemsData.filter(i => !i.verified_by).length
        if (unverified > 0) {
          toast.error(`يوجد ${unverified} عنصر لم يتم التحقق منه بعد — تحقق من جميع العناصر أولاً`); return
        }
        const total = itemsData.length
        const matched = itemsData.filter(i => i.match_status === "مطابق").length
        const mismatched = itemsData.filter(i => i.match_status === "غير مطابق").length
        const missing = itemsData.filter(i => i.match_status === "مفقود").length
        const surplus = itemsData.filter(i => i.match_status === "فائض").length
        const pct = total > 0 ? Math.round((matched / total) * 100) : 0
        await supabase.from("it_inventory_campaigns").update({
          total_items: total, matched_items: matched, mismatched_items: mismatched,
          missing_items: missing, surplus_items: surplus, match_percentage: pct, status: "مكتملة",
        }).eq("id", c.id)

        // ─── Sync inventory results back to equipment registry ───
        let equipmentUpdated = 0
        for (const item of itemsData) {
          if (!item.serial_number && !item.asset_number) continue
          // Find matching equipment
          let query = supabase.from("it_equipment").select("id").limit(1)
          if (item.serial_number) query = query.eq("serial_number", item.serial_number)
          else if (item.asset_number) query = query.eq("equipment_number", item.asset_number)
          const { data: eqData } = await query
          if (eqData && eqData.length > 0) {
            const updates: Record<string, unknown> = {}
            if (item.match_status === "مفقود") {
              updates.status = "مفقود"
              updates.condition = "غير متاح"
            } else if (item.match_status === "غير مطابق") {
              if (item.actual_location) updates.location = item.actual_location
              if (item.actual_custodian) updates.assignee = item.actual_custodian
              if (item.condition) updates.condition = item.condition
            } else if (item.match_status === "مطابق") {
              if (item.condition) updates.condition = item.condition
            }
            if (Object.keys(updates).length > 0) {
              await supabase.from("it_equipment").update(updates).eq("id", eqData[0].id)
              equipmentUpdated++
            }
          }
        }

        toast.success(`تم إكمال الحملة — نسبة المطابقة: ${pct}%${equipmentUpdated > 0 ? ` | تم تحديث ${equipmentUpdated} جهاز في السجل` : ""}`)
        invalidateAll()
        queryClient.invalidateQueries({ queryKey: ["it-equipment"] })
        return
      }
    }

    updateCampaign.mutate({ id: c.id, status: newStatus })
    toast.success(`تم تحويل حالة الحملة إلى: ${newStatus}`)
  }

  const handleVerifyAllItems = async () => {
    if (!selectedCampaign) return
    const unverifiedItems = items.filter(i => !i.verifiedBy)
    if (unverifiedItems.length === 0) { toast.info("جميع العناصر محققة بالفعل"); return }
    const undetermined = unverifiedItems.filter(i => i.matchStatus === "غير محدد")
    if (undetermined.length > 0) {
      toast.error(`يوجد ${undetermined.length} عنصر بحالة "غير محدد" — حدد حالة المطابقة أولاً`); return
    }
    for (const item of unverifiedItems) {
      await supabase.from("it_inventory_items").update({
        verified_by: "المشرف", verified_at: new Date().toISOString(),
      }).eq("id", item.id)
    }
    toast.success(`تم التحقق من ${unverifiedItems.length} عنصر`)
    await recalcCampaignStats()
    invalidateAll()
  }

  const handleReconcile = async () => {
    if (!selectedCampaign) return
    const mismatched = items.filter(i => i.matchStatus === "غير مطابق" || i.matchStatus === "مفقود")
    if (mismatched.length === 0) { toast.info("لا توجد فروقات تحتاج تسوية"); return }
    // Mark discrepancy notes for items without them
    let updated = 0
    for (const item of mismatched) {
      if (!item.discrepancyNotes) {
        await supabase.from("it_inventory_items").update({
          discrepancy_type: item.matchStatus === "مفقود" ? "جهاز مفقود" : "اختلاف في البيانات",
          discrepancy_notes: `تسوية تلقائية — ${item.matchStatus} — ${new Date().toLocaleDateString("ar-SA")}`,
        }).eq("id", item.id)
        updated++
      }
    }
    toast.success(`تمت معالجة ${updated} فرق من أصل ${mismatched.length} — راجع ملاحظات الفروقات`)
    invalidateAll()
  }

  // === ITEM CRUD ===
  const openNewItem = () => { setEditingItem(null); setItemForm(emptyItemForm); setShowItemDialog(true) }
  const openEditItem = (item: ITInventoryItem) => {
    setEditingItem(item)
    setItemForm({
      deviceName: item.deviceName, deviceCategory: item.deviceCategory || "كمبيوتر محمول",
      serialNumber: item.serialNumber || "", assetNumber: item.assetNumber || "", barcode: item.barcode || "",
      expectedLocation: item.expectedLocation || "", actualLocation: item.actualLocation || "",
      expectedStatus: item.expectedStatus || "نشط", actualStatus: item.actualStatus || "",
      expectedCustodian: item.expectedCustodian || "", actualCustodian: item.actualCustodian || "",
      condition: item.condition || "جيدة", matchStatus: item.matchStatus,
      discrepancyType: item.discrepancyType || "", discrepancyNotes: item.discrepancyNotes || "",
      verifiedBy: item.verifiedBy || "", notes: item.notes || "",
    })
    setShowItemDialog(true)
  }

  const handleSaveItem = () => {
    if (!itemForm.deviceName.trim()) { toast.error("يرجى إدخال اسم الجهاز"); return }
    if (!selectedCampaign) return
    let matchStatus = itemForm.matchStatus
    if (itemForm.actualLocation && itemForm.expectedLocation && itemForm.actualLocation !== itemForm.expectedLocation) matchStatus = "غير مطابق"
    else if (itemForm.actualCustodian && itemForm.expectedCustodian && itemForm.actualCustodian !== itemForm.expectedCustodian) matchStatus = "غير مطابق"
    else if (itemForm.actualLocation && itemForm.actualLocation === itemForm.expectedLocation && itemForm.actualCustodian === itemForm.expectedCustodian) matchStatus = "مطابق"

    if (editingItem) {
      updateItem.mutate({ id: editingItem.id, ...itemForm, matchStatus, campaignId: selectedCampaign.id })
    } else {
      createItem.mutate({ ...itemForm, matchStatus, campaignId: selectedCampaign.id })
    }
    setShowItemDialog(false)
    setTimeout(() => recalcCampaignStats().then(() => invalidateAll()), 1000)
  }

  const recalcCampaignStats = async () => {
    if (!selectedCampaign) return
    const { data } = await supabase.from("it_inventory_items").select("match_status").eq("campaign_id", selectedCampaign.id)
    if (!data) return
    const total = data.length
    const matched = data.filter(i => i.match_status === "مطابق").length
    const mismatched = data.filter(i => i.match_status === "غير مطابق").length
    const missing = data.filter(i => i.match_status === "مفقود").length
    const surplus = data.filter(i => i.match_status === "فائض").length
    const pct = total > 0 ? Math.round((matched / total) * 100) : 0
    updateCampaign.mutate({
      id: selectedCampaign.id, totalItems: total, matchedItems: matched,
      mismatchedItems: mismatched, missingItems: missing, surplusItems: surplus, matchPercentage: pct,
    })
  }

  const handleVerifyItem = (item: ITInventoryItem) => {
    updateItem.mutate({ id: item.id, verifiedBy: "المشرف", verifiedAt: new Date().toISOString(), matchStatus: item.matchStatus === "غير محدد" ? "مطابق" : item.matchStatus })
    toast.success("تم التحقق من العنصر")
  }

  // === AI Smart Fill ===
  const handleSmartFill = async () => {
    setSmartFillLoading(true)
    try {
      const context = `الإدارة: ${campaignForm.department || "جميع الإدارات"}\nالموقع: ${campaignForm.location || "جميع المواقع"}\nالنطاق: ${campaignForm.scope}\nالأجهزة المسجلة في النظام: ${dbDevices.length} جهاز\nالتاريخ: ${campaignForm.campaignDate}`
      const { data, error } = await supabase.functions.invoke("it-maintenance-ai", {
        body: { type: "inventory-smart-fill", context },
      })
      if (error) throw error
      const result = data?.result
      if (result) {
        setCampaignForm(p => ({
          ...p,
          name: result.name || p.name,
          description: result.description || p.description,
          assignedTo: result.assignedTo || p.assignedTo,
          notes: result.notes || p.notes,
        }))
        // Auto-select matching devices if AI suggested devices
        if (result.devices?.length && dbDevices.length) {
          const matchedIds = new Set<string>()
          for (const aiDev of result.devices) {
            const found = dbDevices.find(d =>
              d.name.includes(aiDev.deviceName) || aiDev.deviceName.includes(d.name) ||
              d.category === aiDev.deviceCategory
            )
            if (found) matchedIds.add(found.id)
          }
          if (matchedIds.size > 0) setSelectedDeviceIds(matchedIds)
        }
        toast.success("تم الملء الذكي بنجاح")
      }
    } catch {
      toast.error("حدث خطأ في الملء الذكي")
    }
    setSmartFillLoading(false)
  }

  // === AI Analysis ===
  const handleAIAnalysis = async () => {
    setShowAI(true); setAILoading(true); setAIResult("")
    try {
      const context = JSON.stringify({
        campaigns: campaigns.slice(0, 5).map(c => ({ name: c.name, status: c.status, matchPct: c.matchPercentage, total: c.totalItems, matched: c.matchedItems, mismatched: c.mismatchedItems, missing: c.missingItems })),
        items: items.slice(0, 20).map(i => ({ device: i.deviceName, category: i.deviceCategory, match: i.matchStatus, condition: i.condition, discrepancy: i.discrepancyType })),
      })
      const { data, error } = await supabase.functions.invoke("it-maintenance-ai", {
        body: { type: "inventory-analysis", context },
      })
      if (error) throw error
      setAIResult(data?.result || "لا توجد نتائج")
    } catch {
      setAIResult("**ملخص تحليل الجرد التقني:**\n\n- إجمالي الحملات: " + totalCampaigns + "\n- نسبة المطابقة: " + avgMatch + "%\n- حملات نشطة: " + activeCampaigns + " | مكتملة: " + completedCampaigns + "\n\n**توصيات:**\n1. مراجعة العناصر غير المطابقة وتسوية الفروقات\n2. تفعيل الباركود لتسريع عمليات الجرد\n3. ربط نتائج الجرد بنظام العهد التقنية")
    }
    setAILoading(false)
  }

  // === Print ===
  const handlePrint = () => {
    const target = selectedCampaign
    if (!target) { toast.error("يرجى اختيار حملة"); return }
    const w = window.open("", "_blank")
    if (!w) return
    w.document.write(`<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>تقرير جرد - ${target.name}</title>
    <style>body{font-family:Arial,sans-serif;padding:30px;font-size:12px}h1{font-size:18px;color:#1a5c2e}
    table{width:100%;border-collapse:collapse;margin-top:15px}th,td{border:1px solid #ddd;padding:6px 8px;text-align:right}
    th{background:#f0f9f0;font-weight:bold}.badge{display:inline-block;padding:2px 8px;border-radius:4px;font-size:11px}
    .match{background:#dcfce7;color:#166534}.mismatch{background:#fef2f2;color:#991b1b}.header{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #1a5c2e;padding-bottom:10px;margin-bottom:20px}
    .stats{display:flex;gap:20px;margin-bottom:15px}.stat-box{background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px 15px;text-align:center;flex:1}
    .stat-val{font-size:20px;font-weight:bold;color:#1a5c2e}.stat-label{font-size:11px;color:#64748b}
    @media print{body{padding:15px}}</style></head><body>
    <div class="header"><div><h1>🏢 جمعية أبناء - تقرير الجرد التقني</h1><p>${target.name} | ${target.campaignDate}</p></div></div>
    <div class="stats">
      <div class="stat-box"><div class="stat-val">${target.totalItems}</div><div class="stat-label">إجمالي العناصر</div></div>
      <div class="stat-box"><div class="stat-val">${target.matchedItems}</div><div class="stat-label">مطابقة</div></div>
      <div class="stat-box"><div class="stat-val">${target.mismatchedItems}</div><div class="stat-label">غير مطابقة</div></div>
      <div class="stat-box"><div class="stat-val">${target.matchPercentage}%</div><div class="stat-label">نسبة المطابقة</div></div>
    </div>
    <table><thead><tr><th>الجهاز</th><th>الفئة</th><th>الرقم التسلسلي</th><th>الموقع المتوقع</th><th>الموقع الفعلي</th><th>الحالة</th><th>المطابقة</th></tr></thead>
    <tbody>${items.map(i => `<tr><td>${i.deviceName}</td><td>${i.deviceCategory || "-"}</td><td>${i.serialNumber || "-"}</td>
    <td>${i.expectedLocation || "-"}</td><td>${i.actualLocation || "-"}</td><td>${i.condition || "-"}</td>
    <td><span class="badge ${i.matchStatus === "مطابق" ? "match" : "mismatch"}">${i.matchStatus}</span></td></tr>`).join("")}</tbody></table>
    <p style="margin-top:20px;color:#64748b;font-size:11px">تاريخ الطباعة: ${new Date().toLocaleDateString("ar-SA")} | النظام: FixetTrack</p>
    </body></html>`)
    w.document.close(); w.print()
  }

  // === CSV Export ===
  const handleExport = () => {
    const rows = [["اسم الحملة", "التاريخ", "النطاق", "الحالة", "إجمالي", "مطابقة", "غير مطابقة", "نسبة المطابقة"]]
    filtered.forEach(c => rows.push([c.name, c.campaignDate, c.scope, c.status, String(c.totalItems), String(c.matchedItems), String(c.mismatchedItems), c.matchPercentage + "%"]))
    const csv = rows.map(r => r.join(",")).join("\n")
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a"); a.href = url; a.download = "it-inventory-report.csv"; a.click()
    toast.success("تم تصدير التقرير")
  }

  return (
    <Layout title="الجرد التقني">
      <div className="p-6 space-y-6" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-success/10">
              <ClipboardCheck className="h-6 w-6 text-success" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">الجرد التقني</h1>
              <p className="text-sm text-muted-foreground">جرد الأجهزة والمعدات التقنية ومطابقتها</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleExport}><Download className="h-4 w-4 ml-1" />تصدير</Button>
            <Button variant="outline" size="sm" onClick={handleAIAnalysis}><Bot className="h-4 w-4 ml-1" />تحليل ذكي</Button>
            <Button size="sm" onClick={openNewCampaign}><Plus className="h-4 w-4 ml-1" />حملة جرد جديدة</Button>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StatCard title="إجمالي الحملات" value={totalCampaigns} icon={ClipboardCheck} variant="primary" />
          <StatCard title="حملات نشطة" value={activeCampaigns} icon={Play} variant="warning" />
          <StatCard title="حملات مكتملة" value={completedCampaigns} icon={CheckCircle} variant="success" />
          <StatCard title="متوسط المطابقة" value={avgMatch + "%"} icon={Target} variant="info" />
        </div>

        {/* Filters */}
        <Card className="border-border/50">
          <CardContent className="p-4">
            <div className="flex flex-wrap gap-3 items-center">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث بالاسم أو الرقم أو الموقع..." className="pr-9" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
              </div>
              <Select value={filterStatus || EMPTY} onValueChange={v => setFilterStatus(v === EMPTY ? "" : v)}>
                <SelectTrigger className="w-[150px]"><Filter className="h-4 w-4 ml-1" /><SelectValue placeholder="الحالة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={EMPTY}>جميع الحالات</SelectItem>
                  {campaignStatusOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={filterScope || EMPTY} onValueChange={v => setFilterScope(v === EMPTY ? "" : v)}>
                <SelectTrigger className="w-[140px]"><SelectValue placeholder="النطاق" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={EMPTY}>جميع الأنواع</SelectItem>
                  {scopeOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Campaigns Table */}
        <Card className="border-border/50">
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
            ) : filtered.length === 0 ? (
              <div className="p-12 text-center"><ClipboardCheck className="h-12 w-12 mx-auto mb-3 text-muted-foreground/30" /><p className="text-muted-foreground">لا توجد حملات جرد</p></div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right">رقم الحملة</TableHead>
                    <TableHead className="text-right">اسم الحملة</TableHead>
                    <TableHead className="text-right">التاريخ</TableHead>
                    <TableHead className="text-right">النطاق</TableHead>
                    <TableHead className="text-right">الإدارة</TableHead>
                    <TableHead className="text-center">العناصر</TableHead>
                    <TableHead className="text-center">المطابقة</TableHead>
                    <TableHead className="text-right">الحالة</TableHead>
                    <TableHead className="text-center w-[60px]">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map(c => {
                    const st = statusConfig[c.status] || statusConfig["مسودة"]
                    return (
                      <TableRow key={c.id} className="cursor-pointer hover:bg-muted/50" onClick={() => { setSelectedCampaignId(c.id); setShowDetail(true) }}>
                        <TableCell className="font-mono text-xs">{c.campaignNumber}</TableCell>
                        <TableCell className="font-medium">{c.name}</TableCell>
                        <TableCell>{c.campaignDate}</TableCell>
                        <TableCell><Badge variant="outline">{c.scope}</Badge></TableCell>
                        <TableCell>{c.department || c.location || "-"}</TableCell>
                        <TableCell className="text-center">{c.totalItems}</TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center gap-2 justify-center">
                            <Progress value={c.matchPercentage} className="w-16 h-2" />
                            <span className="text-xs font-medium">{c.matchPercentage}%</span>
                          </div>
                        </TableCell>
                        <TableCell><Badge className={cn("text-xs", st.color)}>{st.label}</Badge></TableCell>
                        <TableCell className="text-center" onClick={e => e.stopPropagation()}>
                          <RowActionsMenu
                            onView={() => { setSelectedCampaignId(c.id); setShowDetail(true) }}
                            onEdit={() => openEditCampaign(c)}
                            onDelete={() => setDeleteTarget({ type: "campaign", id: c.id })}
                            extraActions={[
                              ...(c.status === "مسودة" ? [{ label: "بدء التنفيذ", icon: <Play className="h-4 w-4" />, onClick: () => handleStatusChange(c, "قيد التنفيذ") }] : []),
                              ...(c.status === "قيد التنفيذ" ? [{ label: "إكمال", icon: <CheckCircle className="h-4 w-4" />, onClick: () => handleStatusChange(c, "مكتملة") }] : []),
                              { label: "طباعة التقرير", icon: <Printer className="h-4 w-4" />, onClick: () => { setSelectedCampaignId(c.id); setTimeout(handlePrint, 300) } },
                            ]}
                          />
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Campaign Detail Sheet */}
        <Sheet open={showDetail} onOpenChange={setShowDetail}>
          <SheetContent side="left" className="w-full sm:max-w-2xl overflow-y-auto">
            {selectedCampaign && (
              <>
                <SheetHeader>
                  <SheetTitle className="flex items-center gap-2">
                    <ClipboardCheck className="h-5 w-5 text-success" />
                    {selectedCampaign.name}
                    <Badge className={cn("text-xs mr-2", (statusConfig[selectedCampaign.status] || statusConfig["مسودة"]).color)}>
                      {selectedCampaign.status}
                    </Badge>
                  </SheetTitle>
                </SheetHeader>
                <div className="mt-4 space-y-4">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div><span className="text-muted-foreground">رقم الحملة:</span> <span className="font-mono">{selectedCampaign.campaignNumber}</span></div>
                    <div><span className="text-muted-foreground">التاريخ:</span> {selectedCampaign.campaignDate}</div>
                    <div><span className="text-muted-foreground">النطاق:</span> {selectedCampaign.scope}</div>
                    <div><span className="text-muted-foreground">الإدارة:</span> {selectedCampaign.department || "-"}</div>
                    <div><span className="text-muted-foreground">الموقع:</span> {selectedCampaign.location || "-"}</div>
                    <div><span className="text-muted-foreground">المسؤول:</span> {selectedCampaign.assignedTo || "-"}</div>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    <div className="bg-muted/30 rounded-lg p-3 text-center">
                      <div className="text-lg font-bold text-foreground">{selectedCampaign.totalItems}</div>
                      <div className="text-xs text-muted-foreground">إجمالي</div>
                    </div>
                    <div className="bg-success/10 rounded-lg p-3 text-center">
                      <div className="text-lg font-bold text-success">{selectedCampaign.matchedItems}</div>
                      <div className="text-xs text-muted-foreground">مطابقة</div>
                    </div>
                    <div className="bg-destructive/10 rounded-lg p-3 text-center">
                      <div className="text-lg font-bold text-destructive">{selectedCampaign.mismatchedItems}</div>
                      <div className="text-xs text-muted-foreground">غير مطابقة</div>
                    </div>
                    <div className="bg-warning/10 rounded-lg p-3 text-center">
                      <div className="text-lg font-bold text-warning">{selectedCampaign.missingItems}</div>
                      <div className="text-xs text-muted-foreground">مفقودة</div>
                    </div>
                  </div>

                  <Progress value={selectedCampaign.matchPercentage} className="h-3" />
                  <p className="text-center text-sm text-muted-foreground">نسبة المطابقة: <span className="font-bold text-foreground">{selectedCampaign.matchPercentage}%</span></p>

                  {/* Workflow Actions */}
                  {selectedCampaign.status !== "مكتملة" && selectedCampaign.status !== "ملغاة" && (
                    <div className="bg-muted/20 border border-border/50 rounded-xl p-3 space-y-2">
                      <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                        <Play className="h-3.5 w-3.5 text-primary" /> خطوات سير العمل
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {selectedCampaign.status === "مسودة" && (
                          <Button size="sm" className="gap-1.5" onClick={() => handleStatusChange(selectedCampaign, "قيد التنفيذ")}>
                            <Play className="h-3.5 w-3.5" /> بدء التنفيذ الميداني
                          </Button>
                        )}
                        {selectedCampaign.status === "قيد التنفيذ" && (
                          <>
                            <Button size="sm" variant="outline" className="gap-1.5" onClick={handleVerifyAllItems}>
                              <ShieldCheck className="h-3.5 w-3.5" /> التحقق الجماعي
                            </Button>
                            <Button size="sm" variant="outline" className="gap-1.5" onClick={handleReconcile}>
                              <ArrowLeftRight className="h-3.5 w-3.5" /> تسوية الفروقات
                            </Button>
                            <Button size="sm" variant="outline" className="gap-1.5" onClick={() => recalcCampaignStats().then(() => { toast.success("تم تحديث الإحصائيات"); invalidateAll() })}>
                              <Target className="h-3.5 w-3.5" /> تحديث الإحصائيات
                            </Button>
                            <Button size="sm" className="gap-1.5 bg-success hover:bg-success/90" onClick={() => handleStatusChange(selectedCampaign, "مكتملة")}>
                              <CheckCircle className="h-3.5 w-3.5" /> إغلاق وإكمال
                            </Button>
                          </>
                        )}
                        {selectedCampaign.status === "معلقة" && (
                          <Button size="sm" className="gap-1.5" onClick={() => handleStatusChange(selectedCampaign, "قيد التنفيذ")}>
                            <Play className="h-3.5 w-3.5" /> استئناف التنفيذ
                          </Button>
                        )}
                        {selectedCampaign.status !== "ملغاة" && selectedCampaign.status !== "مكتملة" && (
                          <Button size="sm" variant="ghost" className="gap-1.5 text-destructive hover:text-destructive" onClick={() => handleStatusChange(selectedCampaign, selectedCampaign.status === "قيد التنفيذ" ? "معلقة" : "ملغاة")}>
                            <XCircle className="h-3.5 w-3.5" /> {selectedCampaign.status === "قيد التنفيذ" ? "تعليق" : "إلغاء"}
                          </Button>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-foreground">عناصر الجرد</h3>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={handlePrint}><Printer className="h-3.5 w-3.5 ml-1" />طباعة</Button>
                      <Button size="sm" onClick={openNewItem}><Plus className="h-3.5 w-3.5 ml-1" />إضافة عنصر</Button>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                      <Input placeholder="بحث..." className="pr-8 h-8 text-sm" value={itemSearch} onChange={e => setItemSearch(e.target.value)} />
                    </div>
                    <Select value={filterMatch || EMPTY} onValueChange={v => setFilterMatch(v === EMPTY ? "" : v)}>
                      <SelectTrigger className="w-[120px] h-8 text-sm"><SelectValue placeholder="المطابقة" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value={EMPTY}>الكل</SelectItem>
                        {matchOptions.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>

                  {filteredItems.length === 0 ? (
                    <div className="p-8 text-center bg-muted/20 rounded-lg">
                      <ScanBarcode className="h-10 w-10 mx-auto mb-2 text-muted-foreground/30" />
                      <p className="text-sm text-muted-foreground">لا توجد عناصر جرد</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {filteredItems.map(item => {
                        const mc = matchConfig[item.matchStatus] || matchConfig["غير محدد"]
                        const McIcon = mc.icon
                        return (
                          <div key={item.id} className="border border-border/50 rounded-lg p-3 hover:bg-muted/30 transition-colors">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="font-medium text-sm">{item.deviceName}</span>
                                  <Badge className={cn("text-[10px]", mc.color)}><McIcon className="h-3 w-3 ml-0.5" />{mc.label}</Badge>
                                  {item.verifiedBy && <Badge variant="outline" className="text-[10px]"><ShieldCheck className="h-3 w-3 ml-0.5" />محقق</Badge>}
                                </div>
                                <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-xs text-muted-foreground">
                                  <span>الفئة: {item.deviceCategory || "-"}</span>
                                  <span>الرقم: {item.serialNumber || "-"}</span>
                                  <span>الموقع المتوقع: {item.expectedLocation || "-"}</span>
                                  <span>الموقع الفعلي: {item.actualLocation || "-"}</span>
                                  {item.discrepancyType && <span className="text-destructive col-span-2">فرق: {item.discrepancyType}</span>}
                                </div>
                              </div>
                              <RowActionsMenu
                                onEdit={() => openEditItem(item)}
                                onDelete={() => setDeleteTarget({ type: "item", id: item.id })}
                                hide={["view", "print"]}
                                extraActions={[
                                  ...(!item.verifiedBy ? [{ label: "تحقق", icon: <ShieldCheck className="h-4 w-4" />, onClick: () => handleVerifyItem(item) }] : []),
                                ]}
                              />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {selectedCampaign.notes && (
                    <div className="bg-muted/20 rounded-lg p-3">
                      <p className="text-xs text-muted-foreground font-medium mb-1">ملاحظات:</p>
                      <p className="text-sm">{selectedCampaign.notes}</p>
                    </div>
                  )}
                </div>
              </>
            )}
          </SheetContent>
        </Sheet>

        {/* Campaign Dialog - Enhanced */}
        <Dialog open={showCampaignDialog} onOpenChange={setShowCampaignDialog}>
          <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
            <DialogHeader>
              <div className="flex items-center justify-between">
                <DialogTitle className="dialog-header-brand flex items-center gap-2">
                  <ClipboardCheck className="h-5 w-5" />
                  {editingCampaign ? "تعديل حملة الجرد" : "حملة جرد جديدة"}
                </DialogTitle>
                {!editingCampaign && (
                  <Button variant="outline" size="sm" onClick={handleSmartFill} disabled={smartFillLoading} className="gap-1.5">
                    {smartFillLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 text-amber-500" />}
                    ملء ذكي AI
                  </Button>
                )}
              </div>
            </DialogHeader>
            <Tabs value={campaignFormTab} onValueChange={setCampaignFormTab} className="flex-1 overflow-hidden flex flex-col">
              <FormTabs
                tabs={[
                  { id: "basic", label: "البيانات الأساسية", icon: ClipboardList },
                  { id: "devices", label: "الأجهزة", icon: Monitor, badge: selectedDeviceIds.size > 0 ? selectedDeviceIds.size : undefined },
                  { id: "details", label: "التفاصيل", icon: FileText },
                ]}
                activeTab={campaignFormTab}
                onTabChange={setCampaignFormTab}
                className="mb-3"
              />

              <TabsContent value="basic" className="flex-1 overflow-y-auto space-y-3 px-1">
                <div><Label>اسم الحملة *</Label><Input value={campaignForm.name} onChange={e => setCampaignForm(p => ({ ...p, name: e.target.value }))} placeholder="مثال: جرد الربع الأول 2026" /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>تاريخ الحملة</Label><Input type="date" value={campaignForm.campaignDate} onChange={e => setCampaignForm(p => ({ ...p, campaignDate: e.target.value }))} /></div>
                  <div><Label>النطاق</Label>
                    <Select value={campaignForm.scope} onValueChange={v => setCampaignForm(p => ({ ...p, scope: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{scopeOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>تاريخ الانتهاء</Label><Input type="date" value={campaignForm.endDate} onChange={e => setCampaignForm(p => ({ ...p, endDate: e.target.value }))} /></div>
                  <div><Label>تاريخ البدء</Label><Input type="date" value={campaignForm.startDate} onChange={e => setCampaignForm(p => ({ ...p, startDate: e.target.value }))} /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>الإدارة</Label>
                    <Select value={campaignForm.department || EMPTY} onValueChange={v => setCampaignForm(p => ({ ...p, department: v === EMPTY ? "" : v }))}>
                      <SelectTrigger><Building2 className="h-4 w-4 ml-1" /><SelectValue placeholder="اختر الإدارة" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value={EMPTY}>جميع الإدارات</SelectItem>
                        {departmentOptions.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div><Label>الموقع</Label><Input value={campaignForm.location} onChange={e => setCampaignForm(p => ({ ...p, location: e.target.value }))} placeholder="المقر الرئيسي" /></div>
                </div>
                <div><Label>الوصف</Label><Textarea value={campaignForm.description} onChange={e => setCampaignForm(p => ({ ...p, description: e.target.value }))} rows={2} /></div>
              </TabsContent>

              <TabsContent value="devices" className="flex-1 overflow-hidden flex flex-col space-y-3 px-1">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">
                    <Monitor className="h-4 w-4 inline ml-1" />
                    اختر الأجهزة المراد جردها ({dbDevices.length} متاحة | {selectedDeviceIds.size} محددة)
                  </p>
                  <Button variant="ghost" size="sm" onClick={selectAllDevices}>
                    {selectedDeviceIds.size === filteredDevices.length && filteredDevices.length > 0 ? "إلغاء الكل" : "تحديد الكل"}
                  </Button>
                </div>

                <div className="relative">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input placeholder="بحث بالاسم أو الرقم التسلسلي..." className="pr-8 h-8 text-sm" value={deviceFilter} onChange={e => setDeviceFilter(e.target.value)} />
                </div>

                <ScrollArea className="flex-1 max-h-[340px] border rounded-lg">
                  {loadingDevices ? (
                    <div className="p-6 text-center"><Loader2 className="h-6 w-6 animate-spin mx-auto mb-2 text-muted-foreground" /><p className="text-sm text-muted-foreground">جاري تحميل الأجهزة...</p></div>
                  ) : filteredDevices.length === 0 ? (
                    <div className="p-8 text-center">
                      <Monitor className="h-10 w-10 mx-auto mb-2 text-muted-foreground/30" />
                      <p className="text-sm text-muted-foreground">لا توجد أجهزة مسجلة في سجل الأصول{campaignForm.department ? ` لإدارة ${campaignForm.department}` : ""}</p>
                      <p className="text-xs text-muted-foreground mt-1">يمكنك إضافة العناصر يدوياً بعد إنشاء الحملة</p>
                    </div>
                  ) : (
                    <div className="divide-y" dir="rtl">
                      {filteredDevices.map(d => (
                        <label key={d.id} className={cn(
                          "grid grid-cols-[auto_1fr] items-center gap-3 p-3 cursor-pointer hover:bg-muted/40 transition-colors",
                          selectedDeviceIds.has(d.id) && "bg-primary/5"
                        )}>
                          <Checkbox
                            checked={selectedDeviceIds.has(d.id)}
                            onCheckedChange={() => toggleDevice(d.id)}
                          />
                          <div className="min-w-0">
                            <div className="grid grid-cols-[1fr_auto] items-center gap-2">
                              <span className="font-medium text-sm truncate">{d.name}</span>
                              <Badge variant="outline" className="text-[10px] shrink-0">{d.category}</Badge>
                            </div>
                            <div className="grid grid-flow-col auto-cols-max gap-3 text-xs text-muted-foreground mt-0.5">
                              <span className="font-mono">{d.asset_number}</span>
                              {d.serial_number && <span>SN: {d.serial_number}</span>}
                              {d.location && <span>📍 {d.location}</span>}
                              {d.custodian && <span>👤 {d.custodian}</span>}
                            </div>
                          </div>
                        </label>
                      ))}
                    </div>
                  )}
                </ScrollArea>

                {selectedDeviceIds.size > 0 && (
                  <div className="bg-success/10 rounded-lg p-2.5 text-center">
                    <p className="text-sm text-success font-medium">✓ تم تحديد {selectedDeviceIds.size} جهاز للجرد</p>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="details" className="flex-1 overflow-y-auto space-y-3 px-1">
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>المسؤول</Label><Input value={campaignForm.assignedTo} onChange={e => setCampaignForm(p => ({ ...p, assignedTo: e.target.value }))} /></div>
                  <div><Label>الحالة</Label>
                    <Select value={campaignForm.status} onValueChange={v => setCampaignForm(p => ({ ...p, status: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{campaignStatusOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div><Label>ملاحظات</Label><Textarea value={campaignForm.notes} onChange={e => setCampaignForm(p => ({ ...p, notes: e.target.value }))} rows={3} /></div>
              </TabsContent>
            </Tabs>
            <DialogFooter className="mt-3 border-t pt-3">
              <div className="flex items-center justify-between w-full">
                <p className="text-xs text-muted-foreground">
                  {selectedDeviceIds.size > 0 ? `سيتم إضافة ${selectedDeviceIds.size} جهاز تلقائياً` : "لم يتم تحديد أجهزة"}
                </p>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setShowCampaignDialog(false)}>إلغاء</Button>
                  <Button onClick={handleSaveCampaign} disabled={createCampaign.isPending || updateCampaign.isPending}>
                    {editingCampaign ? "تحديث" : "إنشاء الحملة"}
                  </Button>
                </div>
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Item Dialog */}
        <Dialog open={showItemDialog} onOpenChange={setShowItemDialog}>
          <DialogContent className="max-w-lg max-h-[85vh] flex flex-col">
            <DialogHeader>
              <DialogTitle className="dialog-header-brand">{editingItem ? "تعديل عنصر الجرد" : "إضافة عنصر جرد"}</DialogTitle>
            </DialogHeader>
            <Tabs value={itemFormTab} onValueChange={setItemFormTab} className="flex-1 overflow-hidden flex flex-col">
              <FormTabs
                tabs={[
                  { id: "device", label: "بيانات الجهاز", icon: Monitor },
                  { id: "verify", label: "المطابقة والتحقق", icon: ShieldCheck },
                ]}
                activeTab={itemFormTab}
                onTabChange={setItemFormTab}
                className="mb-3"
              />
              <TabsContent value="device" className="flex-1 overflow-y-auto space-y-3 px-1">
                <div><Label>اسم الجهاز *</Label><Input value={itemForm.deviceName} onChange={e => setItemForm(p => ({ ...p, deviceName: e.target.value }))} /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>الفئة</Label>
                    <Select value={itemForm.deviceCategory} onValueChange={v => setItemForm(p => ({ ...p, deviceCategory: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{categoryOptions.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div><Label>الحالة الفنية</Label>
                    <Select value={itemForm.condition} onValueChange={v => setItemForm(p => ({ ...p, condition: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{conditionOptions.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>الرقم التسلسلي</Label><Input value={itemForm.serialNumber} onChange={e => setItemForm(p => ({ ...p, serialNumber: e.target.value }))} /></div>
                  <div><Label>رقم الأصل</Label><Input value={itemForm.assetNumber} onChange={e => setItemForm(p => ({ ...p, assetNumber: e.target.value }))} /></div>
                </div>
                <div><Label>الباركود</Label><Input value={itemForm.barcode} onChange={e => setItemForm(p => ({ ...p, barcode: e.target.value }))} /></div>
              </TabsContent>
              <TabsContent value="verify" className="flex-1 overflow-y-auto space-y-3 px-1">
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>الموقع المتوقع</Label><Input value={itemForm.expectedLocation} onChange={e => setItemForm(p => ({ ...p, expectedLocation: e.target.value }))} /></div>
                  <div><Label>الموقع الفعلي</Label><Input value={itemForm.actualLocation} onChange={e => setItemForm(p => ({ ...p, actualLocation: e.target.value }))} /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>المستلم المتوقع</Label><Input value={itemForm.expectedCustodian} onChange={e => setItemForm(p => ({ ...p, expectedCustodian: e.target.value }))} /></div>
                  <div><Label>المستلم الفعلي</Label><Input value={itemForm.actualCustodian} onChange={e => setItemForm(p => ({ ...p, actualCustodian: e.target.value }))} /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>حالة المطابقة</Label>
                    <Select value={itemForm.matchStatus} onValueChange={v => setItemForm(p => ({ ...p, matchStatus: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{matchOptions.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div><Label>المحقق</Label><Input value={itemForm.verifiedBy} onChange={e => setItemForm(p => ({ ...p, verifiedBy: e.target.value }))} /></div>
                </div>
                <div><Label>نوع الفرق</Label><Input value={itemForm.discrepancyType} onChange={e => setItemForm(p => ({ ...p, discrepancyType: e.target.value }))} placeholder="مثال: اختلاف الموقع" /></div>
                <div><Label>ملاحظات الفرق</Label><Textarea value={itemForm.discrepancyNotes} onChange={e => setItemForm(p => ({ ...p, discrepancyNotes: e.target.value }))} rows={2} /></div>
                <div><Label>ملاحظات عامة</Label><Textarea value={itemForm.notes} onChange={e => setItemForm(p => ({ ...p, notes: e.target.value }))} rows={2} /></div>
              </TabsContent>
            </Tabs>
            <DialogFooter className="mt-3">
              <Button variant="outline" onClick={() => setShowItemDialog(false)}>إلغاء</Button>
              <Button onClick={handleSaveItem} disabled={createItem.isPending || updateItem.isPending}>
                {editingItem ? "تحديث" : "إضافة العنصر"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirm */}
        <ConfirmDialog
          open={!!deleteTarget}
          onOpenChange={() => setDeleteTarget(null)}
          title={deleteTarget?.type === "campaign" ? "حذف حملة الجرد" : "حذف عنصر الجرد"}
          description="هل أنت متأكد من الحذف؟ لا يمكن التراجع عن هذا الإجراء."
          onConfirm={() => {
            if (deleteTarget?.type === "campaign") deleteCampaign.mutate(deleteTarget.id)
            else if (deleteTarget?.type === "item") deleteItem.mutate(deleteTarget.id)
            setDeleteTarget(null)
          }}
        />

        {/* AI Sheet */}
        <AIResultSheet open={showAI} onOpenChange={setShowAI} title="التحليل الذكي للجرد التقني" result={aiResult} loading={aiLoading} />

        {/* Workflow */}
        <WorkflowMapButton stages={workflowStages} title="خريطة تدفق الجرد التقني" />
      </div>
    </Layout>
  )
}
