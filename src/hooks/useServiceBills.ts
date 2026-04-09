import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";

export interface ServiceBill {
  id: string;
  bill_number: string;
  service_type: string;
  provider: string;
  account_number: string | null;
  facility: string;
  bill_date: string;
  due_date: string | null;
  billing_period_start: string | null;
  billing_period_end: string | null;
  amount: number;
  vat_amount: number;
  total_amount: number;
  previous_reading: number | null;
  current_reading: number | null;
  consumption: number | null;
  consumption_unit: string | null;
  status: string;
  payment_date: string | null;
  payment_method: string | null;
  payment_reference: string | null;
  notes: string | null;
  attachments: any;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  subscriber_name: string | null;
  meter_number: string | null;
  cost_center: string | null;
  alert_date: string | null;
  accounting_account_number: string | null;
  accounting_account_name: string | null;
  subscription_status: string | null;
}

export interface ServicePaymentRequest {
  id: string;
  request_number: string;
  bill_id: string;
  bill?: ServiceBill | null;
  requested_by: string;
  department: string | null;
  amount: number;
  priority: string | null;
  status: string;
  approved_by: string | null;
  approval_date: string | null;
  rejection_reason: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

// ==================== Bills ====================
export function useServiceBills() {
  return useQuery({
    queryKey: ["service-bills"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("service_bills")
        .select("*")
        .order("bill_date", { ascending: false });
      if (error) throw error;
      return data as ServiceBill[];
    },
  });
}

export function useCreateServiceBill() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (bill: {
      service_type: string;
      provider: string;
      account_number?: string;
      facility: string;
      bill_date: string;
      due_date?: string;
      billing_period_start?: string;
      billing_period_end?: string;
      amount: number;
      vat_amount?: number;
      total_amount?: number;
      previous_reading?: number;
      current_reading?: number;
      consumption?: number;
      consumption_unit?: string;
      notes?: string;
      subscriber_name?: string;
      meter_number?: string;
      cost_center?: string;
      alert_date?: string;
      accounting_account_number?: string;
      accounting_account_name?: string;
      subscription_status?: string;
    }) => {
      const { count } = await supabase
        .from("service_bills")
        .select("*", { count: "exact", head: true });
      const billNumber = `فخ-${String((count || 0) + 1).padStart(5, "0")}`;
      const vatAmount = bill.vat_amount ?? bill.amount * 0.15;
      const totalAmount = bill.total_amount ?? bill.amount + vatAmount;

      const { data, error } = await supabase
        .from("service_bills")
        .insert({
          bill_number: billNumber,
          service_type: bill.service_type,
          provider: bill.provider,
          account_number: bill.account_number,
          facility: bill.facility,
          bill_date: bill.bill_date,
          due_date: bill.due_date,
          billing_period_start: bill.billing_period_start,
          billing_period_end: bill.billing_period_end,
          amount: bill.amount,
          vat_amount: vatAmount,
          total_amount: totalAmount,
          previous_reading: bill.previous_reading,
          current_reading: bill.current_reading,
          consumption: bill.consumption,
          consumption_unit: bill.consumption_unit,
          notes: bill.notes,
          status: "جديدة",
          subscriber_name: bill.subscriber_name,
          meter_number: bill.meter_number,
          cost_center: bill.cost_center,
          alert_date: bill.alert_date || null,
          accounting_account_number: bill.accounting_account_number,
          accounting_account_name: bill.accounting_account_name,
          subscription_status: bill.subscription_status || "نشط",
        } as any)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["service-bills"] });
      toast.success("تم إضافة الفاتورة بنجاح");
    },
    onError: (e) => toast.error("فشل إضافة الفاتورة", { description: e.message }),
  });
}

export function useUpdateServiceBill() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<ServiceBill>) => {
      const { data, error } = await supabase
        .from("service_bills")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["service-bills"] });
      toast.success("تم تحديث الفاتورة");
    },
    onError: (e) => toast.error("فشل تحديث الفاتورة", { description: e.message }),
  });
}

export function useDeleteServiceBill() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("service_bills").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["service-bills"] });
      toast.success("تم حذف الفاتورة");
    },
    onError: (e) => toast.error("فشل حذف الفاتورة", { description: e.message }),
  });
}

// ==================== Payment Requests ====================
export function usePaymentRequests() {
  return useQuery({
    queryKey: ["service-payment-requests"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("service_payment_requests")
        .select("*, bill:service_bills(*)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as ServicePaymentRequest[];
    },
  });
}

export function useCreatePaymentRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (req: {
      bill_id: string;
      requested_by: string;
      department?: string;
      amount: number;
      priority?: string;
      notes?: string;
    }) => {
      const { count } = await supabase
        .from("service_payment_requests")
        .select("*", { count: "exact", head: true });
      const reqNumber = `سد-${String((count || 0) + 1).padStart(4, "0")}`;

      const { data, error } = await supabase
        .from("service_payment_requests")
        .insert({
          request_number: reqNumber,
          bill_id: req.bill_id,
          requested_by: req.requested_by,
          department: req.department,
          amount: req.amount,
          priority: req.priority || "عادي",
          notes: req.notes,
          status: "معلق",
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["service-payment-requests"] });
      toast.success("تم إنشاء طلب السداد");
    },
    onError: (e) => toast.error("فشل إنشاء طلب السداد", { description: e.message }),
  });
}

export function useUpdatePaymentRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<ServicePaymentRequest>) => {
      const { data, error } = await supabase
        .from("service_payment_requests")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["service-payment-requests"] });
      qc.invalidateQueries({ queryKey: ["service-bills"] });
      toast.success("تم تحديث طلب السداد");
    },
    onError: (e) => toast.error("فشل تحديث الطلب", { description: e.message }),
  });
}

// ==================== Stats ====================
export function useServiceBillsStats() {
  const { data: bills } = useServiceBills();
  const { data: payments } = usePaymentRequests();

  const currentMonth = new Date().toISOString().slice(0, 7);

  return {
    totalBills: bills?.length || 0,
    unpaidBills: bills?.filter(b => b.status === "جديدة" || b.status === "مستحقة").length || 0,
    paidBills: bills?.filter(b => b.status === "مسددة").length || 0,
    overdueBills: bills?.filter(b => b.status === "متأخرة" || (b.due_date && new Date(b.due_date) < new Date() && b.status !== "مسددة")).length || 0,
    totalAmount: bills?.reduce((s, b) => s + (b.total_amount || 0), 0) || 0,
    paidAmount: bills?.filter(b => b.status === "مسددة").reduce((s, b) => s + (b.total_amount || 0), 0) || 0,
    pendingPayments: payments?.filter(p => p.status === "معلق").length || 0,
    monthlyBills: bills?.filter(b => b.bill_date.startsWith(currentMonth)).length || 0,
    electricityTotal: bills?.filter(b => b.service_type === "كهرباء").reduce((s, b) => s + (b.total_amount || 0), 0) || 0,
    waterTotal: bills?.filter(b => b.service_type === "مياه").reduce((s, b) => s + (b.total_amount || 0), 0) || 0,
    telecomTotal: bills?.filter(b => b.service_type === "اتصالات").reduce((s, b) => s + (b.total_amount || 0), 0) || 0,
    internetTotal: bills?.filter(b => b.service_type === "إنترنت").reduce((s, b) => s + (b.total_amount || 0), 0) || 0,
  };
}

// ==================== AI ====================
export function useServiceBillsAI() {
  return useMutation({
    mutationFn: async (params: {
      type: "analyze_consumption" | "predict_bills" | "optimization_suggestions" | "anomaly_detection";
      context: Record<string, unknown>;
    }) => {
      const { data, error } = await supabase.functions.invoke("services-ai", {
        body: { ...params, module: "service_bills" },
      });
      if (error) throw error;
      return data;
    },
    onError: (e) => toast.error("فشل تحليل الذكاء الاصطناعي", { description: e.message }),
  });
}
