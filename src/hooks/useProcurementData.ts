import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"
import type { Database } from "@/integrations/supabase/types"

type PurchaseRequisition = Database["public"]["Tables"]["purchase_requisitions"]["Row"]
type PRInsert = Database["public"]["Tables"]["purchase_requisitions"]["Insert"]
type PRUpdate = Database["public"]["Tables"]["purchase_requisitions"]["Update"]

type PurchaseOrder = Database["public"]["Tables"]["purchase_orders"]["Row"]
type POInsert = Database["public"]["Tables"]["purchase_orders"]["Insert"]
type POUpdate = Database["public"]["Tables"]["purchase_orders"]["Update"]

type GoodsReceipt = Database["public"]["Tables"]["goods_receipts"]["Row"]
type GRNInsert = Database["public"]["Tables"]["goods_receipts"]["Insert"]

type Contract = Database["public"]["Tables"]["procurement_contracts"]["Row"]
type ContractInsert = Database["public"]["Tables"]["procurement_contracts"]["Insert"]

type NCRReport = Database["public"]["Tables"]["ncr_reports"]["Row"]
type NCRInsert = Database["public"]["Tables"]["ncr_reports"]["Insert"]

type Approval = Database["public"]["Tables"]["procurement_approvals"]["Row"]
type ApprovalInsert = Database["public"]["Tables"]["procurement_approvals"]["Insert"]

// ========== PURCHASE REQUISITIONS ==========
export function usePurchaseRequisitions() {
  return useQuery({
    queryKey: ["purchase_requisitions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("purchase_requisitions")
        .select("*")
        .order("created_at", { ascending: false })
      if (error) throw error
      return data as PurchaseRequisition[]
    }
  })
}

export function useCreatePR() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (pr: PRInsert) => {
      const { data, error } = await supabase
        .from("purchase_requisitions")
        .insert([pr])
        .select()
        .single()
      if (error) throw error
      return data as PurchaseRequisition
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["purchase_requisitions"] })
      toast.success("تم إنشاء طلب الشراء بنجاح")
    },
    onError: (error: Error) => {
      toast.error("فشل إنشاء الطلب", { description: error.message })
    }
  })
}

export function useUpdatePR() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...updates }: PRUpdate & { id: string }) => {
      const { data, error } = await supabase
        .from("purchase_requisitions")
        .update(updates)
        .eq("id", id)
        .select()
        .single()
      if (error) throw error
      return data as PurchaseRequisition
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["purchase_requisitions"] })
      toast.success("تم تحديث طلب الشراء بنجاح")
    },
    onError: (error: Error) => {
      toast.error("فشل التحديث", { description: error.message })
    }
  })
}

// ========== PURCHASE ORDERS ==========
export function usePurchaseOrders() {
  return useQuery({
    queryKey: ["purchase_orders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("purchase_orders")
        .select("*")
        .order("created_at", { ascending: false })
      if (error) throw error
      return data as PurchaseOrder[]
    }
  })
}

export function useCreatePO() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (po: POInsert) => {
      const { data, error } = await supabase
        .from("purchase_orders")
        .insert([po])
        .select()
        .single()
      if (error) throw error
      return data as PurchaseOrder
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["purchase_orders"] })
      toast.success("تم إنشاء أمر الشراء بنجاح")
    },
    onError: (error: Error) => {
      toast.error("فشل إنشاء الأمر", { description: error.message })
    }
  })
}

export function useUpdatePO() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...updates }: POUpdate & { id: string }) => {
      const { data, error } = await supabase
        .from("purchase_orders")
        .update(updates)
        .eq("id", id)
        .select()
        .single()
      if (error) throw error
      return data as PurchaseOrder
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["purchase_orders"] })
      toast.success("تم تحديث أمر الشراء بنجاح")
    },
    onError: (error: Error) => {
      toast.error("فشل التحديث", { description: error.message })
    }
  })
}

// ========== GOODS RECEIPTS (GRN) ==========
export function useGoodsReceipts() {
  return useQuery({
    queryKey: ["goods_receipts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("goods_receipts")
        .select("*")
        .order("receipt_date", { ascending: false })
      if (error) throw error
      return data as GoodsReceipt[]
    }
  })
}

export function useCreateGRN() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (grn: GRNInsert) => {
      const { data, error } = await supabase
        .from("goods_receipts")
        .insert([grn])
        .select()
        .single()
      if (error) throw error
      return data as GoodsReceipt
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["goods_receipts"] })
      toast.success("تم تسجيل محضر الاستلام بنجاح")
    },
    onError: (error: Error) => {
      toast.error("فشل تسجيل الاستلام", { description: error.message })
    }
  })
}

// ========== CONTRACTS ==========
export function useContracts() {
  return useQuery({
    queryKey: ["procurement_contracts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("procurement_contracts")
        .select("*")
        .order("created_at", { ascending: false })
      if (error) throw error
      return data as Contract[]
    }
  })
}

export function useCreateContract() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (contract: ContractInsert) => {
      const { data, error } = await supabase
        .from("procurement_contracts")
        .insert([contract])
        .select()
        .single()
      if (error) throw error
      return data as Contract
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["procurement_contracts"] })
      toast.success("تم إنشاء العقد بنجاح")
    },
    onError: (error: Error) => {
      toast.error("فشل إنشاء العقد", { description: error.message })
    }
  })
}

// ========== NCR REPORTS ==========
export function useNCRReports() {
  return useQuery({
    queryKey: ["ncr_reports"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ncr_reports")
        .select("*")
        .order("reported_date", { ascending: false })
      if (error) throw error
      return data as NCRReport[]
    }
  })
}

export function useCreateNCR() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (ncr: NCRInsert) => {
      const { data, error } = await supabase
        .from("ncr_reports")
        .insert([ncr])
        .select()
        .single()
      if (error) throw error
      return data as NCRReport
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ncr_reports"] })
      toast.success("تم إنشاء تقرير عدم المطابقة بنجاح")
    },
    onError: (error: Error) => {
      toast.error("فشل إنشاء التقرير", { description: error.message })
    }
  })
}

// ========== APPROVALS ==========
export function useApprovals(entityType?: string) {
  return useQuery({
    queryKey: ["procurement_approvals", entityType],
    queryFn: async () => {
      let query = supabase
        .from("procurement_approvals")
        .select("*")
        .order("created_at", { ascending: false })
      
      if (entityType) {
        query = query.eq("entity_type", entityType)
      }
      
      const { data, error } = await query
      if (error) throw error
      return data as Approval[]
    }
  })
}

export function useCreateApproval() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (approval: ApprovalInsert) => {
      const { data, error } = await supabase
        .from("procurement_approvals")
        .insert([approval])
        .select()
        .single()
      if (error) throw error
      return data as Approval
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["procurement_approvals"] })
      toast.success("تم تسجيل الاعتماد بنجاح")
    },
    onError: (error: Error) => {
      toast.error("فشل تسجيل الاعتماد", { description: error.message })
    }
  })
}

export function useUpdateApproval() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, status, comments }: { id: string; status: string; comments?: string }) => {
      const { data, error } = await supabase
        .from("procurement_approvals")
        .update({ 
          status, 
          comments,
          decision_date: new Date().toISOString()
        })
        .eq("id", id)
        .select()
        .single()
      if (error) throw error
      return data as Approval
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["procurement_approvals"] })
      toast.success("تم تحديث الاعتماد بنجاح")
    },
    onError: (error: Error) => {
      toast.error("فشل تحديث الاعتماد", { description: error.message })
    }
  })
}
