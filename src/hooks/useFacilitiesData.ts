import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";

// ==================== Facilities ====================
export function useFacilities() {
  return useQuery({
    queryKey: ["facilities"],
    queryFn: async () => {
      const { data, error } = await supabase.from("facilities").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

// ==================== Tickets ====================
export function useFacilityTickets() {
  return useQuery({
    queryKey: ["facility_tickets"],
    queryFn: async () => {
      const { data, error } = await supabase.from("facility_tickets").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useAddFacilityTicket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ticket: any) => {
      const { data, error } = await supabase.from("facility_tickets").insert(ticket).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["facility_tickets"] }); toast.success("تم إضافة البلاغ"); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

export function useUpdateFacilityTicket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: any) => {
      const { data, error } = await supabase.from("facility_tickets").update(updates).eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["facility_tickets"] }); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

export function useDeleteFacilityTicket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("facility_tickets").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["facility_tickets"] }); toast.success("تم الحذف"); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

// ==================== Work Orders ====================
export function useFacilityWorkOrders() {
  return useQuery({
    queryKey: ["facility_work_orders"],
    queryFn: async () => {
      const { data, error } = await supabase.from("facility_work_orders").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useAddFacilityWorkOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (wo: any) => {
      const { data, error } = await supabase.from("facility_work_orders").insert(wo).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["facility_work_orders"] }); toast.success("تم إضافة أمر العمل"); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

export function useUpdateFacilityWorkOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: any) => {
      const { data, error } = await supabase.from("facility_work_orders").update(updates).eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["facility_work_orders"] }); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

// ==================== Preventive Maintenance ====================
export function usePreventiveMaintenance() {
  return useQuery({
    queryKey: ["preventive_maintenance"],
    queryFn: async () => {
      const { data, error } = await supabase.from("preventive_maintenance").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useAddPreventiveMaintenance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (pm: any) => {
      const { data, error } = await supabase.from("preventive_maintenance").insert(pm).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["preventive_maintenance"] }); toast.success("تم إضافة خطة الصيانة"); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

export function useUpdatePreventiveMaintenance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: any) => {
      const { data, error } = await supabase.from("preventive_maintenance").update(updates).eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["preventive_maintenance"] }); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

// ==================== Facility Vendors ====================
export function useFacilityVendors() {
  return useQuery({
    queryKey: ["facility_vendors"],
    queryFn: async () => {
      const { data, error } = await supabase.from("facility_vendors").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useAddFacilityVendor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vendor: any) => {
      const { data, error } = await supabase.from("facility_vendors").insert(vendor).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["facility_vendors"] }); toast.success("تم إضافة المقاول"); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

export function useUpdateFacilityVendor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: any) => {
      const { data, error } = await supabase.from("facility_vendors").update(updates).eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["facility_vendors"] }); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

export function useDeleteFacilityVendor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("facility_vendors").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["facility_vendors"] }); toast.success("تم الحذف"); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

// ==================== Cleaning Records ====================
export function useCleaningRecords() {
  return useQuery({
    queryKey: ["cleaning_records"],
    queryFn: async () => {
      const { data, error } = await supabase.from("cleaning_records").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useAddCleaningRecord() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (record: any) => {
      const { data, error } = await supabase.from("cleaning_records").insert(record).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["cleaning_records"] }); toast.success("تم إضافة السجل"); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

export function useUpdateCleaningRecord() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: any) => {
      const { data, error } = await supabase.from("cleaning_records").update(updates).eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["cleaning_records"] }); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

export function useDeleteCleaningRecord() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("cleaning_records").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["cleaning_records"] }); toast.success("تم الحذف"); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

// ==================== Safety Inspections ====================
export function useSafetyInspections() {
  return useQuery({
    queryKey: ["safety_inspections"],
    queryFn: async () => {
      const { data, error } = await supabase.from("safety_inspections").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useAddSafetyInspection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (inspection: any) => {
      const { data, error } = await supabase.from("safety_inspections").insert(inspection).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["safety_inspections"] }); toast.success("تم إضافة الفحص"); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

export function useUpdateSafetyInspection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: any) => {
      const { data, error } = await supabase.from("safety_inspections").update(updates).eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["safety_inspections"] }); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

export function useDeleteSafetyInspection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("safety_inspections").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["safety_inspections"] }); toast.success("تم الحذف"); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

// ==================== Evacuation Drills ====================
export function useEvacuationDrills() {
  return useQuery({
    queryKey: ["evacuation_drills"],
    queryFn: async () => {
      const { data, error } = await supabase.from("evacuation_drills").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useAddEvacuationDrill() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (drill: any) => {
      const { data, error } = await supabase.from("evacuation_drills").insert(drill).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["evacuation_drills"] }); toast.success("تم إضافة التدريب"); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

export function useUpdateEvacuationDrill() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: any) => {
      const { data, error } = await supabase.from("evacuation_drills").update(updates).eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["evacuation_drills"] }); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

export function useDeleteEvacuationDrill() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("evacuation_drills").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["evacuation_drills"] }); toast.success("تم الحذف"); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

// ==================== Incident Reports ====================
export function useIncidentReports() {
  return useQuery({
    queryKey: ["incident_reports"],
    queryFn: async () => {
      const { data, error } = await supabase.from("incident_reports").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useAddIncidentReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (report: any) => {
      const { data, error } = await supabase.from("incident_reports").insert(report).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["incident_reports"] }); toast.success("تم إضافة التقرير"); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

export function useUpdateIncidentReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: any) => {
      const { data, error } = await supabase.from("incident_reports").update(updates).eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["incident_reports"] }); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

export function useDeleteIncidentReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("incident_reports").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["incident_reports"] }); toast.success("تم الحذف"); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

// ==================== Security Rounds ====================
export function useSecurityRounds() {
  return useQuery({
    queryKey: ["security_rounds"],
    queryFn: async () => {
      const { data, error } = await supabase.from("security_rounds").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useAddSecurityRound() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (round: any) => {
      const { data, error } = await supabase.from("security_rounds").insert(round).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["security_rounds"] }); toast.success("تم إضافة الجولة"); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

export function useUpdateSecurityRound() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: any) => {
      const { data, error } = await supabase.from("security_rounds").update(updates).eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["security_rounds"] }); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

export function useDeleteSecurityRound() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("security_rounds").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["security_rounds"] }); toast.success("تم الحذف"); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

// ==================== Lease Contracts ====================
export function useLeaseContracts() {
  return useQuery({
    queryKey: ["lease_contracts"],
    queryFn: async () => {
      const { data, error } = await supabase.from("lease_contracts").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useAddLeaseContract() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (contract: any) => {
      const { data, error } = await supabase.from("lease_contracts").insert(contract).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["lease_contracts"] }); toast.success("تم إضافة العقد"); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

export function useUpdateLeaseContract() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: any) => {
      const { data, error } = await supabase.from("lease_contracts").update(updates).eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["lease_contracts"] }); toast.success("تم التحديث"); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

export function useDeleteLeaseContract() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("lease_contracts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["lease_contracts"] }); toast.success("تم الحذف"); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

// ==================== MEP Systems ====================
export function useMEPSystems() {
  return useQuery({
    queryKey: ["mep_systems"],
    queryFn: async () => {
      const { data, error } = await supabase.from("mep_systems").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useAddMEPSystem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (system: any) => {
      const { data, error } = await supabase.from("mep_systems").insert(system).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["mep_systems"] }); toast.success("تم إضافة النظام"); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

export function useUpdateMEPSystem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: any) => {
      const { data, error } = await supabase.from("mep_systems").update(updates).eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["mep_systems"] }); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

export function useDeleteMEPSystem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("mep_systems").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["mep_systems"] }); toast.success("تم الحذف"); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

// ==================== After Hours Access ====================
export function useAfterHoursAccess() {
  return useQuery({
    queryKey: ["after_hours_access"],
    queryFn: async () => {
      const { data, error } = await supabase.from("after_hours_access").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useAddAfterHoursAccess() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (access: any) => {
      const { data, error } = await supabase.from("after_hours_access").insert(access).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["after_hours_access"] }); toast.success("تم إضافة الطلب"); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

export function useUpdateAfterHoursAccess() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: any) => {
      const { data, error } = await supabase.from("after_hours_access").update(updates).eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["after_hours_access"] }); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

// ==================== AI Analysis Helper ====================
export async function analyzeFacilitiesData(type: string, prompt: string, context: any) {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  
  const response = await fetch(`${supabaseUrl}/functions/v1/facilities-ai`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${supabaseKey}`,
    },
    body: JSON.stringify({ type, prompt, context }),
  });

  if (!response.ok) throw new Error("فشل في تحليل البيانات");
  return response;
}

// ==================== Energy Readings ====================
export function useEnergyReadings() {
  return useQuery({
    queryKey: ["energy_readings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("energy_readings").select("*").order("reading_date", { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });
}

export function useAddEnergyReading() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (reading: any) => {
      const { data, error } = await supabase.from("energy_readings").insert(reading).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["energy_readings"] }); toast.success("تم إضافة القراءة"); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

export function useUpdateEnergyReading() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: any) => {
      const { error } = await supabase.from("energy_readings").update(updates).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["energy_readings"] }); toast.success("تم التحديث"); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

export function useDeleteEnergyReading() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("energy_readings").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["energy_readings"] }); toast.success("تم الحذف"); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

// ==================== Energy Initiatives ====================
export function useEnergyInitiatives() {
  return useQuery({
    queryKey: ["energy_initiatives"],
    queryFn: async () => {
      const { data, error } = await supabase.from("energy_initiatives").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });
}

export function useAddEnergyInitiative() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (initiative: any) => {
      const { data, error } = await supabase.from("energy_initiatives").insert(initiative).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["energy_initiatives"] }); toast.success("تم إضافة المبادرة"); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

export function useUpdateEnergyInitiative() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: any) => {
      const { error } = await supabase.from("energy_initiatives").update(updates).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["energy_initiatives"] }); toast.success("تم التحديث"); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

export function useDeleteEnergyInitiative() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("energy_initiatives").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["energy_initiatives"] }); toast.success("تم الحذف"); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

// ==================== Satisfaction Surveys ====================
export function useSatisfactionSurveys() {
  return useQuery({
    queryKey: ["satisfaction_surveys"],
    queryFn: async () => {
      const { data, error } = await supabase.from("satisfaction_surveys").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });
}

export function useAddSatisfactionSurvey() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (survey: any) => {
      const { data, error } = await supabase.from("satisfaction_surveys").insert(survey).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["satisfaction_surveys"] }); toast.success("تم إنشاء الاستبيان"); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

export function useUpdateSatisfactionSurvey() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: any) => {
      const { error } = await supabase.from("satisfaction_surveys").update(updates).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["satisfaction_surveys"] }); toast.success("تم التحديث"); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

export function useDeleteSatisfactionSurvey() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("satisfaction_surveys").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["satisfaction_surveys"] }); toast.success("تم الحذف"); },
    onError: (e: any) => toast.error("خطأ: " + e.message),
  });
}

// ==================== Fire Equipment ====================
function crudHooks(table: string, key: string[], _successMsg: string) {
  const t = table as any;
  return {
    useList: () => useQuery({ queryKey: key, queryFn: async () => { const { data, error } = await supabase.from(t).select("*").order("created_at", { ascending: false }); if (error) throw error; return data || []; } }),
    useAdd: () => { const qc = useQueryClient(); return useMutation({ mutationFn: async (row: any) => { const { data, error } = await supabase.from(t).insert(row).select().single(); if (error) throw error; return data; }, onSuccess: () => { qc.invalidateQueries({ queryKey: key }); toast.success("تم الإضافة"); }, onError: (e: any) => toast.error("خطأ: " + e.message) }); },
    useUpdate: () => { const qc = useQueryClient(); return useMutation({ mutationFn: async ({ id, ...u }: any) => { const { error } = await supabase.from(t).update(u).eq("id", id); if (error) throw error; }, onSuccess: () => { qc.invalidateQueries({ queryKey: key }); toast.success("تم التحديث"); }, onError: (e: any) => toast.error("خطأ: " + e.message) }); },
    useDelete: () => { const qc = useQueryClient(); return useMutation({ mutationFn: async (id: string) => { const { error } = await supabase.from(t).delete().eq("id", id); if (error) throw error; }, onSuccess: () => { qc.invalidateQueries({ queryKey: key }); toast.success("تم الحذف"); }, onError: (e: any) => toast.error("خطأ: " + e.message) }); },
  };
}

const fireEquipmentCrud = crudHooks("fire_equipment", ["fire_equipment"], "معدات الحريق");
export const useFireEquipment = fireEquipmentCrud.useList;
export const useAddFireEquipment = fireEquipmentCrud.useAdd;
export const useUpdateFireEquipment = fireEquipmentCrud.useUpdate;
export const useDeleteFireEquipment = fireEquipmentCrud.useDelete;

const dailyInspCrud = crudHooks("daily_inspections", ["daily_inspections"], "التفتيش اليومي");
export const useDailyInspections = dailyInspCrud.useList;
export const useAddDailyInspection = dailyInspCrud.useAdd;
export const useUpdateDailyInspection = dailyInspCrud.useUpdate;
export const useDeleteDailyInspection = dailyInspCrud.useDelete;

const d3Crud = crudHooks("d3_inspections", ["d3_inspections"], "فحص الطفايات");
export const useD3Inspections = d3Crud.useList;
export const useAddD3Inspection = d3Crud.useAdd;
export const useUpdateD3Inspection = d3Crud.useUpdate;
export const useDeleteD3Inspection = d3Crud.useDelete;

const vendorSlaCrud = crudHooks("vendor_sla_contracts", ["vendor_sla_contracts"], "عقود SLA");
export const useVendorSLAContracts = vendorSlaCrud.useList;
export const useAddVendorSLAContract = vendorSlaCrud.useAdd;
export const useUpdateVendorSLAContract = vendorSlaCrud.useUpdate;
export const useDeleteVendorSLAContract = vendorSlaCrud.useDelete;

const vendorEvalCrud = crudHooks("vendor_evaluations", ["vendor_evaluations"], "تقييمات المقاولين");
export const useVendorEvaluations = vendorEvalCrud.useList;
export const useAddVendorEvaluation = vendorEvalCrud.useAdd;
export const useUpdateVendorEvaluation = vendorEvalCrud.useUpdate;
export const useDeleteVendorEvaluation = vendorEvalCrud.useDelete;

const vendorEscCrud = crudHooks("vendor_escalations", ["vendor_escalations"], "تصعيدات المقاولين");
export const useVendorEscalations = vendorEscCrud.useList;
export const useAddVendorEscalation = vendorEscCrud.useAdd;
export const useUpdateVendorEscalation = vendorEscCrud.useUpdate;
export const useDeleteVendorEscalation = vendorEscCrud.useDelete;

const workPermitCrud = crudHooks("vendor_work_permits", ["vendor_work_permits"], "تصاريح العمل");
export const useVendorWorkPermits = workPermitCrud.useList;
export const useAddVendorWorkPermit = workPermitCrud.useAdd;
export const useUpdateVendorWorkPermit = workPermitCrud.useUpdate;
export const useDeleteVendorWorkPermit = workPermitCrud.useDelete;

const vendorSafetyCrud = crudHooks("vendor_safety_checklists", ["vendor_safety_checklists"], "قوائم فحص السلامة");
export const useVendorSafetyChecklists = vendorSafetyCrud.useList;
export const useAddVendorSafetyChecklist = vendorSafetyCrud.useAdd;
export const useUpdateVendorSafetyChecklist = vendorSafetyCrud.useUpdate;
export const useDeleteVendorSafetyChecklist = vendorSafetyCrud.useDelete;

const vendorContractCrud = crudHooks("vendor_contracts", ["vendor_contracts"], "عقود المقاولين");
export const useVendorContracts = vendorContractCrud.useList;
export const useAddVendorContract = vendorContractCrud.useAdd;
export const useUpdateVendorContract = vendorContractCrud.useUpdate;
export const useDeleteVendorContract = vendorContractCrud.useDelete;

const vendorInvoiceCrud = crudHooks("vendor_invoices", ["vendor_invoices"], "فواتير المقاولين");
export const useVendorInvoices = vendorInvoiceCrud.useList;
export const useAddVendorInvoice = vendorInvoiceCrud.useAdd;
export const useUpdateVendorInvoice = vendorInvoiceCrud.useUpdate;
export const useDeleteVendorInvoice = vendorInvoiceCrud.useDelete;

const eventFormCrud = crudHooks("event_form_records", ["event_form_records"], "سجلات الفعاليات");
export const useEventFormRecords = eventFormCrud.useList;
export const useAddEventFormRecord = eventFormCrud.useAdd;
export const useUpdateEventFormRecord = eventFormCrud.useUpdate;
export const useDeleteEventFormRecord = eventFormCrud.useDelete;

const facilityAuditCrud = crudHooks("facility_audit_trail", ["facility_audit_trail"], "سجل التدقيق");
export const useFacilityAuditTrail = facilityAuditCrud.useList;
export const useAddFacilityAuditEntry = facilityAuditCrud.useAdd;

const complaintsCrud = crudHooks("cleaning_complaints", ["cleaning_complaints"], "شكاوى النظافة");
export const useCleaningComplaints = complaintsCrud.useList;
export const useAddCleaningComplaint = complaintsCrud.useAdd;
export const useUpdateCleaningComplaint = complaintsCrud.useUpdate;
export const useDeleteCleaningComplaint = complaintsCrud.useDelete;

const wasteCrud = crudHooks("waste_records", ["waste_records"], "سجلات النفايات");
export const useWasteRecords = wasteCrud.useList;
export const useAddWasteRecord = wasteCrud.useAdd;
export const useUpdateWasteRecord = wasteCrud.useUpdate;
export const useDeleteWasteRecord = wasteCrud.useDelete;

const dailyCleanCrud = crudHooks("daily_cleaning_records", ["daily_cleaning_records"], "سجلات النظافة اليومية");
export const useDailyCleaningRecords = dailyCleanCrud.useList;
export const useAddDailyCleaningRecord = dailyCleanCrud.useAdd;
export const useUpdateDailyCleaningRecord = dailyCleanCrud.useUpdate;
export const useDeleteDailyCleaningRecord = dailyCleanCrud.useDelete;

const hospitalityCrud = crudHooks("hospitality_checks", ["hospitality_checks"], "فحوصات الضيافة");
export const useHospitalityChecks = hospitalityCrud.useList;
export const useAddHospitalityCheck = hospitalityCrud.useAdd;
export const useUpdateHospitalityCheck = hospitalityCrud.useUpdate;
export const useDeleteHospitalityCheck = hospitalityCrud.useDelete;
