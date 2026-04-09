import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";

export interface Vehicle {
  id: string;
  plate_number: string;
  brand: string;
  model: string;
  year: number;
  color: string;
  type: string;
  vin: string;
  registration_expiry: string;
  insurance_expiry: string;
  insurance_company: string;
  insurance_type: string;
  status: string;
  assigned_driver: string;
  driver_phone: string;
  mileage: number;
  fuel_type: string;
  location: string;
  department: string;
  classification: string;
  purchase_date: string;
  purchase_cost: number;
  notes: string;
  is_active: boolean;
}

export function useVehiclesData() {
  const queryClient = useQueryClient();

  const { data: vehicles = [], isLoading } = useQuery({
    queryKey: ["vehicles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vehicles")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []).map((v: any) => ({
        id: v.id,
        plate_number: v.plate_number || "",
        brand: v.brand || "",
        model: v.model || "",
        year: v.year || new Date().getFullYear(),
        color: v.color || "",
        type: v.type || "",
        vin: v.vin || "",
        registration_expiry: v.registration_expiry || "",
        insurance_expiry: v.insurance_expiry || "",
        insurance_company: v.insurance_company || "",
        insurance_type: v.insurance_type || "",
        status: v.status || "جاهزة",
        assigned_driver: v.assigned_driver || "",
        driver_phone: v.driver_phone || "",
        mileage: v.mileage || 0,
        fuel_type: v.fuel_type || "",
        location: v.location || "",
        department: v.department || "",
        classification: v.classification || "",
        purchase_date: v.purchase_date || "",
        purchase_cost: Number(v.purchase_cost) || 0,
        notes: v.notes || "",
        is_active: v.is_active ?? true,
      })) as Vehicle[];
    },
  });

  const addVehicle = useMutation({
    mutationFn: async (form: Omit<Vehicle, "id">) => {
      const { error } = await supabase.from("vehicles").insert({
        plate_number: form.plate_number,
        brand: form.brand,
        model: form.model,
        year: form.year,
        color: form.color,
        type: form.type,
        vin: form.vin,
        registration_expiry: form.registration_expiry,
        insurance_expiry: form.insurance_expiry,
        insurance_company: form.insurance_company,
        insurance_type: form.insurance_type,
        status: "جاهزة",
        assigned_driver: form.assigned_driver,
        driver_phone: form.driver_phone,
        mileage: form.mileage,
        fuel_type: form.fuel_type,
        location: form.location,
        department: form.department,
        classification: form.classification,
        purchase_date: form.purchase_date,
        purchase_cost: form.purchase_cost,
        notes: form.notes,
        is_active: true,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vehicles"] });
      toast.success("تمت إضافة المركبة بنجاح");
    },
    onError: () => toast.error("حدث خطأ أثناء إضافة المركبة"),
  });

  const updateVehicle = useMutation({
    mutationFn: async ({ id, ...form }: Partial<Vehicle> & { id: string }) => {
      const { error } = await supabase.from("vehicles").update(form).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vehicles"] });
      toast.success("تم تحديث بيانات المركبة بنجاح");
    },
    onError: () => toast.error("حدث خطأ أثناء تحديث المركبة"),
  });

  const deleteVehicle = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("vehicles").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vehicles"] });
      toast.success("تم حذف المركبة بنجاح");
    },
    onError: () => toast.error("حدث خطأ أثناء حذف المركبة"),
  });

  return { vehicles, isLoading, addVehicle, updateVehicle, deleteVehicle };
}
