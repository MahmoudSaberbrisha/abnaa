import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";

export interface Driver {
  id: string;
  name: string;
  id_number: string;
  phone: string;
  department: string;
  job_title: string;
  employee_number: string;
  nationality: string;
  blood_type: string;
  license_number: string;
  license_type: string;
  license_issue_date: string;
  license_expiry: string;
  assigned_vehicle: string;
  status: string;
  join_date: string;
  notes: string;
  is_active: boolean;
}

export function useDriversData() {
  const queryClient = useQueryClient();

  const { data: drivers = [], isLoading } = useQuery({
    queryKey: ["drivers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("drivers")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []).map((d: any) => ({
        id: d.id,
        name: d.name || "",
        id_number: d.id_number || "",
        phone: d.phone || "",
        department: d.department || "",
        job_title: d.job_title || "",
        employee_number: d.employee_number || "",
        nationality: d.nationality || "سعودي",
        blood_type: d.blood_type || "",
        license_number: d.license_number || "",
        license_type: d.license_type || "خصوصي",
        license_issue_date: d.license_issue_date || "",
        license_expiry: d.license_expiry || "",
        assigned_vehicle: d.assigned_vehicle || "",
        status: d.status || "نشط",
        join_date: d.join_date || "",
        notes: d.notes || "",
        is_active: d.is_active ?? true,
      })) as Driver[];
    },
  });

  const addDriver = useMutation({
    mutationFn: async (form: Omit<Driver, "id">) => {
      const { error } = await supabase.from("drivers").insert({
        name: form.name,
        id_number: form.id_number,
        phone: form.phone,
        department: form.department,
        job_title: form.job_title,
        employee_number: form.employee_number,
        nationality: form.nationality,
        blood_type: form.blood_type,
        license_number: form.license_number,
        license_type: form.license_type,
        license_issue_date: form.license_issue_date,
        license_expiry: form.license_expiry,
        assigned_vehicle: form.assigned_vehicle,
        status: "نشط",
        join_date: form.join_date,
        notes: form.notes,
        is_active: true,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["drivers"] });
      toast.success("تمت إضافة السائق بنجاح");
    },
    onError: () => toast.error("حدث خطأ أثناء إضافة السائق"),
  });

  const updateDriver = useMutation({
    mutationFn: async ({ id, ...form }: Partial<Driver> & { id: string }) => {
      const { error } = await supabase.from("drivers").update(form).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["drivers"] });
      toast.success("تم تحديث بيانات السائق بنجاح");
    },
    onError: () => toast.error("حدث خطأ أثناء تحديث السائق"),
  });

  const deleteDriver = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("drivers").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["drivers"] });
      toast.success("تم حذف السائق بنجاح");
    },
    onError: () => toast.error("حدث خطأ أثناء حذف السائق"),
  });

  return { drivers, isLoading, addDriver, updateDriver, deleteDriver };
}
