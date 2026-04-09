import { useState, useEffect, useCallback } from "react"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "sonner"
import type { 
  Warehouse, WarehouseZone, InventoryItem, StockMovement, 
  DispensingRequest, ReturnRequest, Stocktaking, StocktakingItem 
} from "@/utils/inventoryHelpers"

// ====== Warehouse Types Mapping ======
interface DbWarehouse {
  id: string
  name: string
  location: string | null
  manager: string | null
  manager_phone: string | null
  status: string
  type: string
  capacity: number
  utilization: number | null
  item_count: number | null
  shelves: number | null
  area: number | null
  operating_hours: string | null
  last_inspection: string | null
  notes: string | null
}

interface DbZone {
  id: string
  warehouse_id: string
  name: string
  type: string
  aisles: number | null
  shelves_per_aisle: number | null
  capacity: number
  current_load: number | null
  temperature: string | null
}

interface DbItem {
  id: string
  name: string
  sku: string
  category: string
  unit: string
  current_stock: number
  min_level: number
  max_level: number
  reorder_point: number
  warehouse_id: string | null
  unit_cost: number | null
  last_received: string | null
  last_dispensed: string | null
  status: string
  condition: string
  expiry_date: string | null
  is_critical: boolean | null
  last_stocktake_qty: number | null
}

interface DbMovement {
  id: string
  type: string
  item_id: string
  quantity: number
  from_warehouse_id: string | null
  to_warehouse_id: string | null
  date: string
  performed_by: string | null
  reference: string | null
  department: string | null
  notes: string | null
  approved_by: string | null
  balance_before: number | null
  balance_after: number | null
}

interface DbDispensingRequest {
  id: string
  item_id: string
  quantity: number
  department: string | null
  requester: string
  approved_by: string | null
  status: string
  date: string
  notes: string | null
  warehouse_id: string | null
}

interface DbReturnRequest {
  id: string
  item_id: string
  quantity: number
  department: string | null
  returned_by: string
  reason: string | null
  condition: string
  date: string
  warehouse_id: string | null
  status: string
}

interface DbStocktaking {
  id: string
  title: string
  warehouse_id: string | null
  type: string
  scheduled_date: string
  completed_date: string | null
  status: string
  supervisor: string | null
  team: string[] | null
  items_count: number | null
  discrepancies: number | null
  adjustment_value: number | null
}

// ====== Warehouses Hook ======
export function useWarehouses() {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([])
  const [loading, setLoading] = useState(true)

  const warehouseNameMap = useCallback((whs: Warehouse[]) => {
    const map: Record<string, string> = {}
    whs.forEach(w => { map[w.id] = w.name })
    return map
  }, [])

  const fetchWarehouses = useCallback(async () => {
    setLoading(true)
    const { data: whData, error: whError } = await supabase
      .from("warehouses")
      .select("*")
      .order("name")
    
    if (whError) {
      toast.error("خطأ في تحميل المستودعات")
      setLoading(false)
      return
    }

    const { data: zoneData, error: zoneError } = await supabase
      .from("warehouse_zones")
      .select("*")

    if (zoneError) {
      toast.error("خطأ في تحميل المناطق")
    }

    const zones = (zoneData || []) as DbZone[]
    const mapped: Warehouse[] = (whData as DbWarehouse[]).map(w => ({
      id: w.id,
      name: w.name,
      location: w.location || "",
      manager: w.manager || "",
      managerPhone: w.manager_phone || undefined,
      status: w.status as Warehouse["status"],
      type: w.type as Warehouse["type"],
      capacity: w.capacity,
      utilization: Number(w.utilization) || 0,
      itemCount: w.item_count || 0,
      shelves: w.shelves || 0,
      area: w.area ? Number(w.area) : undefined,
      operatingHours: w.operating_hours || undefined,
      lastInspection: w.last_inspection || undefined,
      notes: w.notes || undefined,
      zones: zones
        .filter(z => z.warehouse_id === w.id)
        .map(z => ({
          id: z.id,
          name: z.name,
          type: z.type as WarehouseZone["type"],
          aisles: z.aisles || 0,
          shelvesPerAisle: z.shelves_per_aisle || 0,
          capacity: z.capacity,
          currentLoad: z.current_load || 0,
          temperature: z.temperature || undefined,
        })),
    }))

    setWarehouses(mapped)
    setLoading(false)
  }, [])

  useEffect(() => { fetchWarehouses() }, [fetchWarehouses])

  const addWarehouse = useCallback(async (wh: Omit<Warehouse, "id" | "zones">) => {
    const { data, error } = await supabase.from("warehouses").insert({
      name: wh.name,
      location: wh.location,
      manager: wh.manager,
      manager_phone: wh.managerPhone,
      status: wh.status,
      type: wh.type,
      capacity: wh.capacity,
      utilization: wh.utilization,
      item_count: wh.itemCount,
      shelves: wh.shelves,
      area: wh.area,
      operating_hours: wh.operatingHours,
      last_inspection: wh.lastInspection,
      notes: wh.notes,
    }).select().single()
    if (error) { toast.error("خطأ في إضافة المستودع"); return null }
    await fetchWarehouses()
    return data
  }, [fetchWarehouses])

  const updateWarehouse = useCallback(async (id: string, updates: Partial<Warehouse>) => {
    const { error } = await supabase.from("warehouses").update({
      name: updates.name,
      location: updates.location,
      manager: updates.manager,
      manager_phone: updates.managerPhone,
      status: updates.status,
      type: updates.type,
      capacity: updates.capacity,
      utilization: updates.utilization,
      item_count: updates.itemCount,
      shelves: updates.shelves,
      area: updates.area,
      operating_hours: updates.operatingHours,
      last_inspection: updates.lastInspection,
      notes: updates.notes,
    }).eq("id", id)
    if (error) { toast.error("خطأ في تحديث المستودع"); return false }
    await fetchWarehouses()
    return true
  }, [fetchWarehouses])

  const deleteWarehouse = useCallback(async (id: string) => {
    const { error } = await supabase.from("warehouses").delete().eq("id", id)
    if (error) { toast.error("خطأ في حذف المستودع"); return false }
    await fetchWarehouses()
    return true
  }, [fetchWarehouses])

  const addZone = useCallback(async (warehouseId: string, zone: Omit<WarehouseZone, "id">) => {
    const { error } = await supabase.from("warehouse_zones").insert({
      warehouse_id: warehouseId,
      name: zone.name,
      type: zone.type,
      aisles: zone.aisles,
      shelves_per_aisle: zone.shelvesPerAisle,
      capacity: zone.capacity,
      current_load: zone.currentLoad,
      temperature: zone.temperature,
    })
    if (error) { toast.error("خطأ في إضافة المنطقة"); return false }
    await fetchWarehouses()
    return true
  }, [fetchWarehouses])

  const updateZone = useCallback(async (zoneId: string, zone: Partial<WarehouseZone>) => {
    const { error } = await supabase.from("warehouse_zones").update({
      name: zone.name,
      type: zone.type,
      aisles: zone.aisles,
      shelves_per_aisle: zone.shelvesPerAisle,
      capacity: zone.capacity,
      current_load: zone.currentLoad,
      temperature: zone.temperature,
    }).eq("id", zoneId)
    if (error) { toast.error("خطأ في تحديث المنطقة"); return false }
    await fetchWarehouses()
    return true
  }, [fetchWarehouses])

  const deleteZone = useCallback(async (zoneId: string) => {
    const { error } = await supabase.from("warehouse_zones").delete().eq("id", zoneId)
    if (error) { toast.error("خطأ في حذف المنطقة"); return false }
    await fetchWarehouses()
    return true
  }, [fetchWarehouses])

  return { warehouses, loading, fetchWarehouses, addWarehouse, updateWarehouse, deleteWarehouse, addZone, updateZone, deleteZone, warehouseNameMap }
}

// ====== Inventory Items Hook ======
export function useInventoryItems() {
  const [items, setItems] = useState<InventoryItem[]>([])
  const [loading, setLoading] = useState(true)

  const fetchItems = useCallback(async () => {
    setLoading(true)
    // Get warehouse names for mapping
    const { data: whData } = await supabase.from("warehouses").select("id, name")
    const whMap: Record<string, string> = {}
    ;(whData || []).forEach((w: any) => { whMap[w.id] = w.name })

    const { data, error } = await supabase
      .from("inventory_items")
      .select("*")
      .order("name")
    
    if (error) {
      toast.error("خطأ في تحميل الأصناف")
      setLoading(false)
      return
    }

    const mapped: InventoryItem[] = (data as DbItem[]).map(item => ({
      id: item.id,
      name: item.name,
      sku: item.sku,
      category: item.category as InventoryItem["category"],
      unit: item.unit,
      currentStock: item.current_stock,
      minLevel: item.min_level,
      maxLevel: item.max_level,
      reorderPoint: item.reorder_point,
      warehouseId: item.warehouse_id || "",
      warehouse: item.warehouse_id ? (whMap[item.warehouse_id] || "") : "",
      unitCost: Number(item.unit_cost) || 0,
      lastReceived: item.last_received || "",
      lastDispensed: item.last_dispensed || "",
      status: item.status as InventoryItem["status"],
      condition: item.condition as InventoryItem["condition"],
      expiryDate: item.expiry_date || undefined,
      isCritical: item.is_critical || false,
      lastStocktakeQty: item.last_stocktake_qty ?? undefined,
    }))

    setItems(mapped)
    setLoading(false)
  }, [])

  useEffect(() => { fetchItems() }, [fetchItems])

  const addItem = useCallback(async (item: Omit<InventoryItem, "id">) => {
    const { error } = await supabase.from("inventory_items").insert({
      name: item.name,
      sku: item.sku,
      category: item.category,
      unit: item.unit,
      current_stock: item.currentStock,
      min_level: item.minLevel,
      max_level: item.maxLevel,
      reorder_point: item.reorderPoint,
      warehouse_id: item.warehouseId || null,
      unit_cost: item.unitCost,
      last_received: item.lastReceived || null,
      last_dispensed: item.lastDispensed || null,
      status: item.status,
      condition: item.condition,
      expiry_date: item.expiryDate || null,
      is_critical: item.isCritical,
    })
    if (error) { toast.error("خطأ في إضافة الصنف"); return false }
    await fetchItems()
    return true
  }, [fetchItems])

  const updateItem = useCallback(async (id: string, updates: Partial<InventoryItem>) => {
    const dbUpdates: any = {}
    if (updates.name !== undefined) dbUpdates.name = updates.name
    if (updates.sku !== undefined) dbUpdates.sku = updates.sku
    if (updates.category !== undefined) dbUpdates.category = updates.category
    if (updates.unit !== undefined) dbUpdates.unit = updates.unit
    if (updates.currentStock !== undefined) dbUpdates.current_stock = updates.currentStock
    if (updates.minLevel !== undefined) dbUpdates.min_level = updates.minLevel
    if (updates.maxLevel !== undefined) dbUpdates.max_level = updates.maxLevel
    if (updates.reorderPoint !== undefined) dbUpdates.reorder_point = updates.reorderPoint
    if (updates.warehouseId !== undefined) dbUpdates.warehouse_id = updates.warehouseId || null
    if (updates.unitCost !== undefined) dbUpdates.unit_cost = updates.unitCost
    if (updates.status !== undefined) dbUpdates.status = updates.status
    if (updates.condition !== undefined) dbUpdates.condition = updates.condition
    if (updates.isCritical !== undefined) dbUpdates.is_critical = updates.isCritical
    if (updates.expiryDate !== undefined) dbUpdates.expiry_date = updates.expiryDate || null

    const { error } = await supabase.from("inventory_items").update(dbUpdates).eq("id", id)
    if (error) { toast.error("خطأ في تحديث الصنف"); return false }
    await fetchItems()
    return true
  }, [fetchItems])

  const deleteItem = useCallback(async (id: string) => {
    const { error } = await supabase.from("inventory_items").delete().eq("id", id)
    if (error) { toast.error("خطأ في حذف الصنف"); return false }
    await fetchItems()
    return true
  }, [fetchItems])

  return { items, loading, fetchItems, addItem, updateItem, deleteItem }
}

// ====== Stock Movements Hook ======
export function useStockMovements() {
  const [movements, setMovements] = useState<StockMovement[]>([])
  const [loading, setLoading] = useState(true)

  const fetchMovements = useCallback(async () => {
    setLoading(true)
    const { data: whData } = await supabase.from("warehouses").select("id, name")
    const whMap: Record<string, string> = {}
    ;(whData || []).forEach((w: any) => { whMap[w.id] = w.name })

    const { data: itemData } = await supabase.from("inventory_items").select("id, name")
    const itemMap: Record<string, string> = {}
    ;(itemData || []).forEach((i: any) => { itemMap[i.id] = i.name })

    const { data, error } = await supabase
      .from("stock_movements")
      .select("*")
      .order("date", { ascending: false })
    
    if (error) {
      toast.error("خطأ في تحميل الحركات")
      setLoading(false)
      return
    }

    const mapped: StockMovement[] = (data as DbMovement[]).map(m => ({
      id: m.id,
      type: m.type as StockMovement["type"],
      itemId: m.item_id,
      itemName: itemMap[m.item_id] || "",
      quantity: m.quantity,
      fromWarehouse: m.from_warehouse_id ? whMap[m.from_warehouse_id] : undefined,
      toWarehouse: m.to_warehouse_id ? whMap[m.to_warehouse_id] : undefined,
      date: m.date,
      performedBy: m.performed_by || "",
      reference: m.reference || "",
      department: m.department || undefined,
      notes: m.notes || undefined,
      approvedBy: m.approved_by || undefined,
      balanceBefore: m.balance_before ?? undefined,
      balanceAfter: m.balance_after ?? undefined,
    }))

    setMovements(mapped)
    setLoading(false)
  }, [])

  useEffect(() => { fetchMovements() }, [fetchMovements])

  const addMovement = useCallback(async (mov: Omit<StockMovement, "id">, fromWhId?: string, toWhId?: string) => {
    const { error } = await supabase.from("stock_movements").insert({
      type: mov.type,
      item_id: mov.itemId,
      quantity: mov.quantity,
      from_warehouse_id: fromWhId || null,
      to_warehouse_id: toWhId || null,
      date: mov.date || new Date().toISOString(),
      performed_by: mov.performedBy,
      reference: mov.reference,
      department: mov.department,
      notes: mov.notes,
      approved_by: mov.approvedBy,
      balance_before: mov.balanceBefore,
      balance_after: mov.balanceAfter,
    })
    if (error) { toast.error("خطأ في تسجيل الحركة"); return false }
    await fetchMovements()
    return true
  }, [fetchMovements])

  return { movements, loading, fetchMovements, addMovement }
}

// ====== Dispensing Requests Hook ======
export function useDispensingRequests() {
  const [requests, setRequests] = useState<DispensingRequest[]>([])
  const [loading, setLoading] = useState(true)

  const fetchRequests = useCallback(async () => {
    setLoading(true)
    const { data: whData } = await supabase.from("warehouses").select("id, name")
    const whMap: Record<string, string> = {}
    ;(whData || []).forEach((w: any) => { whMap[w.id] = w.name })

    const { data: itemData } = await supabase.from("inventory_items").select("id, name")
    const itemMap: Record<string, string> = {}
    ;(itemData || []).forEach((i: any) => { itemMap[i.id] = i.name })

    const { data, error } = await supabase
      .from("dispensing_requests")
      .select("*")
      .order("date", { ascending: false })

    if (error) { toast.error("خطأ في تحميل طلبات الصرف"); setLoading(false); return }

    const mapped: DispensingRequest[] = (data as DbDispensingRequest[]).map(r => ({
      id: r.id,
      itemId: r.item_id,
      itemName: itemMap[r.item_id] || "",
      quantity: r.quantity,
      department: r.department || "",
      requester: r.requester,
      approvedBy: r.approved_by || undefined,
      status: r.status as DispensingRequest["status"],
      date: r.date,
      notes: r.notes || undefined,
      warehouse: r.warehouse_id ? whMap[r.warehouse_id] || "" : "",
    }))

    setRequests(mapped)
    setLoading(false)
  }, [])

  useEffect(() => { fetchRequests() }, [fetchRequests])

  const addRequest = useCallback(async (req: Omit<DispensingRequest, "id">, warehouseId?: string) => {
    const { error } = await supabase.from("dispensing_requests").insert({
      item_id: req.itemId,
      quantity: req.quantity,
      department: req.department,
      requester: req.requester,
      approved_by: req.approvedBy,
      status: req.status || "بانتظار",
      notes: req.notes,
      warehouse_id: warehouseId || null,
    })
    if (error) { toast.error("خطأ في إضافة طلب الصرف"); return false }
    await fetchRequests()
    return true
  }, [fetchRequests])

  const updateRequestStatus = useCallback(async (id: string, status: string, approvedBy?: string) => {
    const updates: any = { status }
    if (approvedBy) updates.approved_by = approvedBy
    const { error } = await supabase.from("dispensing_requests").update(updates).eq("id", id)
    if (error) { toast.error("خطأ في تحديث طلب الصرف"); return false }
    await fetchRequests()
    return true
  }, [fetchRequests])

  return { requests, loading, fetchRequests, addRequest, updateRequestStatus }
}

// ====== Return Requests Hook ======
export function useReturnRequests() {
  const [returns, setReturns] = useState<ReturnRequest[]>([])
  const [loading, setLoading] = useState(true)

  const fetchReturns = useCallback(async () => {
    setLoading(true)
    const { data: whData } = await supabase.from("warehouses").select("id, name")
    const whMap: Record<string, string> = {}
    ;(whData || []).forEach((w: any) => { whMap[w.id] = w.name })

    const { data: itemData } = await supabase.from("inventory_items").select("id, name")
    const itemMap: Record<string, string> = {}
    ;(itemData || []).forEach((i: any) => { itemMap[i.id] = i.name })

    const { data, error } = await supabase
      .from("return_requests")
      .select("*")
      .order("date", { ascending: false })

    if (error) { toast.error("خطأ في تحميل طلبات الإرجاع"); setLoading(false); return }

    const mapped: ReturnRequest[] = (data as DbReturnRequest[]).map(r => ({
      id: r.id,
      itemId: r.item_id,
      itemName: itemMap[r.item_id] || "",
      quantity: r.quantity,
      department: r.department || "",
      returnedBy: r.returned_by,
      reason: r.reason || "",
      condition: r.condition as ReturnRequest["condition"],
      date: r.date,
      warehouse: r.warehouse_id ? whMap[r.warehouse_id] || "" : "",
      status: r.status as ReturnRequest["status"],
    }))

    setReturns(mapped)
    setLoading(false)
  }, [])

  useEffect(() => { fetchReturns() }, [fetchReturns])

  const addReturn = useCallback(async (ret: Omit<ReturnRequest, "id">, warehouseId?: string) => {
    const { error } = await supabase.from("return_requests").insert({
      item_id: ret.itemId,
      quantity: ret.quantity,
      department: ret.department,
      returned_by: ret.returnedBy,
      reason: ret.reason,
      condition: ret.condition,
      warehouse_id: warehouseId || null,
      status: ret.status || "بانتظار",
    })
    if (error) { toast.error("خطأ في إضافة طلب الإرجاع"); return false }
    await fetchReturns()
    return true
  }, [fetchReturns])

  const updateReturnStatus = useCallback(async (id: string, status: string) => {
    const { error } = await supabase.from("return_requests").update({ status }).eq("id", id)
    if (error) { toast.error("خطأ في تحديث طلب الإرجاع"); return false }
    await fetchReturns()
    return true
  }, [fetchReturns])

  return { returns, loading, fetchReturns, addReturn, updateReturnStatus }
}

// ====== Stocktakings Hook ======
export function useStocktakings() {
  const [stocktakings, setStocktakings] = useState<Stocktaking[]>([])
  const [loading, setLoading] = useState(true)

  const fetchStocktakings = useCallback(async () => {
    setLoading(true)
    const { data: whData } = await supabase.from("warehouses").select("id, name")
    const whMap: Record<string, string> = {}
    ;(whData || []).forEach((w: any) => { whMap[w.id] = w.name })

    const { data, error } = await supabase
      .from("stocktakings")
      .select("*")
      .order("scheduled_date", { ascending: false })

    if (error) { toast.error("خطأ في تحميل حملات الجرد"); setLoading(false); return }

    // Fetch stocktaking items for all
    const stIds = (data || []).map((s: any) => s.id)
    let stItemsData: any[] = []
    if (stIds.length > 0) {
      const { data: itemData } = await supabase.from("inventory_items").select("id, name, sku")
      const itemMap: Record<string, { name: string; sku: string }> = {}
      ;(itemData || []).forEach((i: any) => { itemMap[i.id] = { name: i.name, sku: i.sku } })

      const { data: siData } = await supabase
        .from("stocktaking_items")
        .select("*")
        .in("stocktaking_id", stIds)
      stItemsData = (siData || []).map((si: any) => ({
        ...si,
        itemName: itemMap[si.item_id]?.name || "",
        itemSku: itemMap[si.item_id]?.sku || "",
      }))
    }

    const mapped: Stocktaking[] = (data as DbStocktaking[]).map(s => {
      const sItems = stItemsData.filter((si: any) => si.stocktaking_id === s.id)
      return {
        id: s.id,
        title: s.title,
        warehouse: s.warehouse_id ? whMap[s.warehouse_id] || "" : "",
        type: s.type as Stocktaking["type"],
        scheduledDate: s.scheduled_date,
        completedDate: s.completed_date || undefined,
        status: s.status as Stocktaking["status"],
        supervisor: s.supervisor || "",
        team: s.team || [],
        itemsCount: s.items_count || 0,
        discrepancies: s.discrepancies || 0,
        adjustmentValue: Number(s.adjustment_value) || 0,
        items: sItems.length > 0 ? sItems.map((si: any) => ({
          itemId: si.item_id,
          itemName: si.itemName,
          sku: si.itemSku,
          systemQty: si.system_qty,
          actualQty: si.actual_qty,
          difference: si.difference,
          rootCause: si.root_cause || undefined,
          notes: si.notes || undefined,
          adjusted: si.adjusted || false,
        })) : undefined,
      }
    })

    setStocktakings(mapped)
    setLoading(false)
  }, [])

  useEffect(() => { fetchStocktakings() }, [fetchStocktakings])

  const addStocktaking = useCallback(async (st: Omit<Stocktaking, "id" | "items">, warehouseId?: string) => {
    const { error } = await supabase.from("stocktakings").insert({
      title: st.title,
      warehouse_id: warehouseId || null,
      type: st.type,
      scheduled_date: st.scheduledDate,
      completed_date: st.completedDate || null,
      status: st.status || "مخطط",
      supervisor: st.supervisor,
      team: st.team,
      items_count: st.itemsCount,
      discrepancies: st.discrepancies,
      adjustment_value: st.adjustmentValue,
    })
    if (error) { toast.error("خطأ في إنشاء حملة الجرد"); return false }
    await fetchStocktakings()
    return true
  }, [fetchStocktakings])

  const updateStocktaking = useCallback(async (id: string, updates: Partial<Stocktaking>) => {
    const dbUpdates: any = {}
    if (updates.title !== undefined) dbUpdates.title = updates.title
    if (updates.type !== undefined) dbUpdates.type = updates.type
    if (updates.status !== undefined) dbUpdates.status = updates.status
    if (updates.completedDate !== undefined) dbUpdates.completed_date = updates.completedDate
    if (updates.supervisor !== undefined) dbUpdates.supervisor = updates.supervisor
    if (updates.team !== undefined) dbUpdates.team = updates.team
    if (updates.itemsCount !== undefined) dbUpdates.items_count = updates.itemsCount
    if (updates.discrepancies !== undefined) dbUpdates.discrepancies = updates.discrepancies
    if (updates.adjustmentValue !== undefined) dbUpdates.adjustment_value = updates.adjustmentValue

    const { error } = await supabase.from("stocktakings").update(dbUpdates).eq("id", id)
    if (error) { toast.error("خطأ في تحديث حملة الجرد"); return false }
    await fetchStocktakings()
    return true
  }, [fetchStocktakings])

  return { stocktakings, loading, fetchStocktakings, addStocktaking, updateStocktaking }
}
