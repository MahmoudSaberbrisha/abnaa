import { useQuery } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"

export function useExecutiveDashboard() {
  // Assets
  const { data: assets = [] } = useQuery({
    queryKey: ["exec-dash-assets"],
    queryFn: async () => {
      const { data } = await supabase.from("assets").select("id, status, acquisition_cost, current_value, category, condition, purchase_date, location, department, is_active")
      return data || []
    },
    staleTime: 60000,
  })

  // Custody handovers
  const { data: handovers = [] } = useQuery({
    queryKey: ["exec-dash-handovers"],
    queryFn: async () => {
      const { data } = await supabase.from("custody_handovers").select("id, status, estimated_value, handover_date")
      return data || []
    },
    staleTime: 60000,
  })

  // Insurance
  const { data: insurance = [] } = useQuery({
    queryKey: ["exec-dash-insurance"],
    queryFn: async () => {
      const { data } = await supabase.from("asset_insurance").select("id, status, coverage_amount, end_date")
      return data || []
    },
    staleTime: 60000,
  })

  // CapEx
  const { data: capex = [] } = useQuery({
    queryKey: ["exec-dash-capex"],
    queryFn: async () => {
      const { data } = await supabase.from("capex_budget_items").select("id, approved_amount, consumed_amount, status")
      return data || []
    },
    staleTime: 60000,
  })

  // Facilities tickets
  const { data: facilityTickets = [] } = useQuery({
    queryKey: ["exec-dash-facility-tickets"],
    queryFn: async () => {
      const { data } = await supabase.from("facility_tickets").select("id, status, priority, category, created_at")
      return data || []
    },
    staleTime: 60000,
  })

  // Work orders
  const { data: workOrders = [] } = useQuery({
    queryKey: ["exec-dash-work-orders"],
    queryFn: async () => {
      const { data } = await supabase.from("facility_work_orders").select("id, status, priority, estimated_cost, actual_cost")
      return data || []
    },
    staleTime: 60000,
  })

  // Fleet vehicles
  const { data: vehicles = [] } = useQuery({
    queryKey: ["exec-dash-vehicles"],
    queryFn: async () => {
      const { data } = await supabase.from("vehicles").select("id, status, type")
      return data || []
    },
    staleTime: 60000,
  })

  // Fleet trips
  const { data: trips = [] } = useQuery({
    queryKey: ["exec-dash-trips"],
    queryFn: async () => {
      const { data } = await supabase.from("transport_requests").select("id, status, created_at")
      return data || []
    },
    staleTime: 60000,
  })

  // IT tickets
  const { data: itTickets = [] } = useQuery({
    queryKey: ["exec-dash-it-tickets"],
    queryFn: async () => {
      const { data } = await supabase.from("it_support_tickets").select("id, status, priority, category, created_at")
      return data || []
    },
    staleTime: 60000,
  })

  // Service requests
  const { data: serviceRequests = [] } = useQuery({
    queryKey: ["exec-dash-service-requests"],
    queryFn: async () => {
      const { data } = await supabase.from("service_requests").select("id, status, request_type, created_at")
      return data || []
    },
    staleTime: 60000,
  })

  // Academy routes
  const { data: academyRoutes = [] } = useQuery({
    queryKey: ["exec-dash-academy-routes"],
    queryFn: async () => {
      const { data } = await supabase.from("academy_routes").select("id, status, total_students, is_active")
      return data || []
    },
    staleTime: 60000,
  })

  // Academy students
  const { data: academyStudents = [] } = useQuery({
    queryKey: ["exec-dash-academy-students"],
    queryFn: async () => {
      const { data } = await supabase.from("academy_student_links").select("id, status")
      return data || []
    },
    staleTime: 60000,
  })

  // Consumables
  const { data: consumables = [] } = useQuery({
    queryKey: ["exec-dash-consumables"],
    queryFn: async () => {
      const { data } = await supabase.from("consumables").select("id, current_stock, reorder_level, unit_cost")
      return data || []
    },
    staleTime: 60000,
  })

  // Purchase orders
  const { data: purchaseOrders = [] } = useQuery({
    queryKey: ["exec-dash-purchase-orders"],
    queryFn: async () => {
      const { data } = await supabase.from("purchase_orders").select("id, status, total_amount, created_at")
      return data || []
    },
    staleTime: 60000,
  })

  // Cleaning records
  const { data: cleaningRecords = [] } = useQuery({
    queryKey: ["exec-dash-cleaning"],
    queryFn: async () => {
      const { data } = await supabase.from("cleaning_records").select("id, status, overall_score")
      return data || []
    },
    staleTime: 60000,
  })

  // Room bookings
  const { data: roomBookings = [] } = useQuery({
    queryKey: ["exec-dash-room-bookings"],
    queryFn: async () => {
      const { data } = await supabase.from("room_bookings").select("id, status")
      return data || []
    },
    staleTime: 60000,
  })

  // ═══ New data sources ═══

  // Visitors
  const { data: visitors = [] } = useQuery({
    queryKey: ["exec-dash-visitors"],
    queryFn: async () => {
      const { data } = await supabase.from("academy_visitors").select("id, status, date, purpose")
      return data || []
    },
    staleTime: 60000,
  })

  // After hours access
  const { data: afterHours = [] } = useQuery({
    queryKey: ["exec-dash-after-hours"],
    queryFn: async () => {
      const { data } = await supabase.from("after_hours_access").select("id, status, access_date")
      return data || []
    },
    staleTime: 60000,
  })

  // Meal deliveries
  const { data: mealDeliveries = [] } = useQuery({
    queryKey: ["exec-dash-meals"],
    queryFn: async () => {
      const { data } = await supabase.from("academy_meal_deliveries").select("id, status, date, quality_check")
      return data || []
    },
    staleTime: 60000,
  })

  // Meal tickets (issues)
  const { data: mealTickets = [] } = useQuery({
    queryKey: ["exec-dash-meal-tickets"],
    queryFn: async () => {
      const { data } = await supabase.from("academy_meal_tickets").select("id, status, priority, created_at")
      return data || []
    },
    staleTime: 60000,
  })

  // Transport tickets
  const { data: transportTickets = [] } = useQuery({
    queryKey: ["exec-dash-transport-tickets"],
    queryFn: async () => {
      const { data } = await supabase.from("academy_transport_tickets").select("id, status, priority, created_at")
      return data || []
    },
    staleTime: 60000,
  })

  // Prizes inventory
  const { data: prizesInventory = [] } = useQuery({
    queryKey: ["exec-dash-prizes"],
    queryFn: async () => {
      const { data } = await supabase.from("academy_prizes_inventory").select("id, total_quantity, status, category")
      return data || []
    },
    staleTime: 60000,
  })

  // Asset maintenance
  const { data: maintenance = [] } = useQuery({
    queryKey: ["exec-dash-maintenance"],
    queryFn: async () => {
      const { data } = await supabase.from("asset_maintenance").select("id, status, type, priority, cost, scheduled_date")
      return data || []
    },
    staleTime: 60000,
  })

  // Asset movements
  const { data: movements = [] } = useQuery({
    queryKey: ["exec-dash-movements"],
    queryFn: async () => {
      const { data } = await supabase.from("asset_movements").select("id, status, movement_type, movement_date")
      return data || []
    },
    staleTime: 60000,
  })

  // ═══ Compute stats ═══
  const totalAssets = assets.length
  const activeAssets = assets.filter((a: any) => a.status === "نشط").length
  const totalAssetValue = assets.reduce((s: number, a: any) => s + (parseFloat(a.acquisition_cost) || 0), 0)
  const currentAssetValue = assets.reduce((s: number, a: any) => s + (parseFloat(a.current_value) || parseFloat(a.acquisition_cost) || 0), 0)
  
  const activeHandovers = handovers.filter((h: any) => h.status === "مسلّمة").length
  const pendingHandovers = handovers.filter((h: any) => h.status === "بانتظار").length
  
  const activeInsurance = insurance.filter((i: any) => i.status === "سارية").length
  const expiringInsurance = insurance.filter((i: any) => {
    if (!i.end_date) return false
    const daysLeft = (new Date(i.end_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    return daysLeft > 0 && daysLeft <= 30
  }).length
  const insuranceCoverage = totalAssets > 0 ? Math.round((activeInsurance / totalAssets) * 100) : 0

  const totalCapexApproved = capex.reduce((s: number, c: any) => s + (parseFloat(c.approved_amount) || 0), 0)
  const totalCapexConsumed = capex.reduce((s: number, c: any) => s + (parseFloat(c.consumed_amount) || 0), 0)
  const capexRate = totalCapexApproved > 0 ? Math.round((totalCapexConsumed / totalCapexApproved) * 100) : 0

  const facilityTicketsTotal = facilityTickets.length
  const openFacilityTickets = facilityTickets.filter((t: any) => t.status === "مفتوح" || t.status === "قيد التنفيذ").length
  const criticalTickets = facilityTickets.filter((t: any) => t.priority === "حرج" || t.priority === "عالي").length
  const activeWorkOrders = workOrders.filter((w: any) => w.status !== "مكتمل" && w.status !== "ملغي").length
  const workOrderCost = workOrders.reduce((s: number, w: any) => s + (parseFloat(w.actual_cost) || parseFloat(w.estimated_cost) || 0), 0)

  const totalVehicles = vehicles.length
  const activeVehicles = vehicles.filter((v: any) => v.status === "متاح" || v.status === "نشط").length
  const fleetReadiness = totalVehicles > 0 ? Math.round((activeVehicles / totalVehicles) * 100) : 0
  const totalTrips = trips.length

  const itTicketsTotal = itTickets.length
  const openITTickets = itTickets.filter((t: any) => t.status === "مفتوح" || t.status === "قيد المعالجة" || t.status === "جديد").length
  const criticalITTickets = itTickets.filter((t: any) => t.priority === "حرج" || t.priority === "عالي").length
  const itResolutionRate = itTicketsTotal > 0 ? Math.round(((itTicketsTotal - openITTickets) / itTicketsTotal) * 100) : 0

  const serviceRequestsTotal = serviceRequests.length
  const pendingServiceRequests = serviceRequests.filter((s: any) => s.status === "بانتظار" || s.status === "جديد" || s.status === "قيد المراجعة").length

  const totalStudents = academyStudents.length
  const activeRoutes = academyRoutes.filter((r: any) => r.status === "نشط" || r.is_active).length

  const lowStockConsumables = consumables.filter((c: any) => {
    const stock = parseFloat(c.current_stock) || 0
    const reorder = parseFloat(c.reorder_level) || 0
    return reorder > 0 && stock <= reorder
  }).length
  const consumablesTotal = consumables.length
  const consumablesValue = consumables.reduce((s: number, c: any) => s + ((parseFloat(c.current_stock) || 0) * (parseFloat(c.unit_cost) || 0)), 0)

  const pendingPOs = purchaseOrders.filter((p: any) => p.status === "بانتظار" || p.status === "مسودة").length
  const totalPOValue = purchaseOrders.reduce((s: number, p: any) => s + (parseFloat(p.total_amount) || 0), 0)

  const avgCleaningScore = cleaningRecords.length > 0
    ? Math.round(cleaningRecords.reduce((s: number, c: any) => s + (parseFloat(c.overall_score) || 0), 0) / cleaningRecords.length)
    : 0

  const activeBookings = roomBookings.filter((b: any) => b.status === "مؤكد" || b.status === "نشط").length

  // New stats
  const totalVisitors = visitors.length
  const activeVisitors = visitors.filter((v: any) => v.status === "داخل المبنى" || v.status === "نشط").length
  const pendingAfterHours = afterHours.filter((a: any) => a.status === "بانتظار" || a.status === "معلق").length
  const totalMealDeliveries = mealDeliveries.length
  const mealIssues = mealDeliveries.filter((m: any) => m.quality_check === "مرفوض" || m.status === "مرفوض").length
  const openMealTickets = mealTickets.filter((t: any) => t.status !== "مغلق" && t.status !== "تم الحل").length
  const openTransportTickets = transportTickets.filter((t: any) => t.status !== "مغلق" && t.status !== "تم الحل").length
  const totalPrizesItems = prizesInventory.length
  const totalPrizesQty = prizesInventory.reduce((s: number, p: any) => s + (parseInt(p.total_quantity) || 0), 0)
  const pendingMaintenance = maintenance.filter((m: any) => m.status === "مجدول" || m.status === "قيد التنفيذ").length
  const maintenanceCost = maintenance.reduce((s: number, m: any) => s + (parseFloat(m.cost) || 0), 0)
  const pendingMovements = movements.filter((m: any) => m.status === "بانتظار" || m.status === "قيد المراجعة").length

  return {
    // Assets & Custody
    totalAssets, activeAssets, totalAssetValue, currentAssetValue,
    activeHandovers, pendingHandovers,
    activeInsurance, expiringInsurance, insuranceCoverage,
    totalCapexApproved, totalCapexConsumed, capexRate,
    // Facilities
    facilityTicketsTotal, openFacilityTickets, criticalTickets,
    activeWorkOrders, workOrderCost, avgCleaningScore,
    // Fleet
    totalVehicles, activeVehicles, fleetReadiness, totalTrips,
    // IT
    itTicketsTotal, openITTickets, criticalITTickets, itResolutionRate,
    // Services
    serviceRequestsTotal, pendingServiceRequests, activeBookings,
    // Academies
    totalStudents, activeRoutes,
    // Procurement & Supply
    lowStockConsumables, consumablesTotal, consumablesValue,
    pendingPOs, totalPOValue,
    // Visitors & Access
    totalVisitors, activeVisitors, pendingAfterHours,
    // Meals
    totalMealDeliveries, mealIssues, openMealTickets,
    // Transport tickets
    openTransportTickets,
    // Prizes
    totalPrizesItems, totalPrizesQty,
    // Maintenance
    pendingMaintenance, maintenanceCost,
    // Movements
    pendingMovements,
    // Raw data for charts
    assets, facilityTickets, workOrders, itTickets, vehicles,
    purchaseOrders, serviceRequests, mealDeliveries, maintenance,
  }
}
