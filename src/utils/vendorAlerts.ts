import { Vendor, VendorDocument } from "@/utils/facilitiesHelpers"
import { supabase } from "@/integrations/supabase/client"

export interface VendorAlert {
  id: string
  type: "overdue_invoice" | "expiring_contract" | "expiring_document" | "expired_document"
  severity: "critical" | "warning" | "info"
  title: string
  description: string
  vendorName: string
  vendorId: string
  dueDate: string
  daysRemaining: number
  icon: "receipt" | "file" | "shield" | "clock"
}

const today = new Date()
today.setHours(0, 0, 0, 0)

function daysDiff(dateStr: string): number {
  const d = new Date(dateStr)
  d.setHours(0, 0, 0, 0)
  return Math.ceil((d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
}

/** Generate alerts from vendor contracts about to expire (within 60 days) */
export function getContractAlerts(vendors: Vendor[] = []): VendorAlert[] {
  const alerts: VendorAlert[] = []
  vendors.forEach(v => {
    if (v.status === "منتهي") return
    const days = daysDiff(v.contractEnd)
    if (days < 0) {
      alerts.push({
        id: `contract-expired-${v.id}`,
        type: "expiring_contract",
        severity: "critical",
        title: `عقد منتهي: ${v.name}`,
        description: `انتهى العقد منذ ${Math.abs(days)} يوم — يتطلب تجديد فوري`,
        vendorName: v.name, vendorId: v.id,
        dueDate: v.contractEnd, daysRemaining: days,
        icon: "file"
      })
    } else if (days <= 60) {
      alerts.push({
        id: `contract-expiring-${v.id}`,
        type: "expiring_contract",
        severity: days <= 30 ? "warning" : "info",
        title: `عقد ينتهي قريباً: ${v.name}`,
        description: `ينتهي العقد خلال ${days} يوم (${v.contractEnd})`,
        vendorName: v.name, vendorId: v.id,
        dueDate: v.contractEnd, daysRemaining: days,
        icon: "file"
      })
    }
  })
  return alerts
}

/** Generate alerts from vendor documents expiring within 30 days or already expired */
export function getDocumentAlerts(vendors: Vendor[] = []): VendorAlert[] {
  const alerts: VendorAlert[] = []
  vendors.forEach(v => {
    v.documents.forEach((doc, i) => {
      if (!doc.expiryDate) return
      const days = daysDiff(doc.expiryDate)
      if (days < 0) {
        alerts.push({
          id: `doc-expired-${v.id}-${i}`,
          type: "expired_document",
          severity: "critical",
          title: `مستند منتهي: ${doc.name}`,
          description: `${v.name} — انتهت صلاحية "${doc.name}" منذ ${Math.abs(days)} يوم`,
          vendorName: v.name, vendorId: v.id,
          dueDate: doc.expiryDate, daysRemaining: days,
          icon: "shield"
        })
      } else if (days <= 30) {
        alerts.push({
          id: `doc-expiring-${v.id}-${i}`,
          type: "expiring_document",
          severity: days <= 7 ? "warning" : "info",
          title: `مستند ينتهي قريباً: ${doc.name}`,
          description: `${v.name} — تنتهي صلاحية "${doc.name}" خلال ${days} يوم`,
          vendorName: v.name, vendorId: v.id,
          dueDate: doc.expiryDate, daysRemaining: days,
          icon: "shield"
        })
      }
    })
  })
  return alerts
}

/** Interface matching VendorInvoice from VendorManagement */
interface InvoiceLike {
  id: string
  vendorName: string
  vendorId: string
  description: string
  totalAmount: number
  dueDate: string
  status: string
}

/** Generate alerts for overdue invoices */
export function getInvoiceAlerts(invoices: InvoiceLike[]): VendorAlert[] {
  const alerts: VendorAlert[] = []
  invoices.forEach(inv => {
    if (inv.status === "مدفوعة" || inv.status === "مرفوضة" || inv.status === "مسودة") return
    const days = daysDiff(inv.dueDate)
    if (days < 0) {
      alerts.push({
        id: `inv-overdue-${inv.id}`,
        type: "overdue_invoice",
        severity: Math.abs(days) > 14 ? "critical" : "warning",
        title: `فاتورة متأخرة: ${inv.vendorName}`,
        description: `${inv.description} — متأخرة ${Math.abs(days)} يوم (${inv.totalAmount.toLocaleString("ar-SA")} ريال)`,
        vendorName: inv.vendorName, vendorId: inv.vendorId,
        dueDate: inv.dueDate, daysRemaining: days,
        icon: "receipt"
      })
    } else if (days <= 7) {
      alerts.push({
        id: `inv-due-soon-${inv.id}`,
        type: "overdue_invoice",
        severity: "info",
        title: `فاتورة مستحقة قريباً: ${inv.vendorName}`,
        description: `${inv.description} — تستحق خلال ${days} يوم (${inv.totalAmount.toLocaleString("ar-SA")} ريال)`,
        vendorName: inv.vendorName, vendorId: inv.vendorId,
        dueDate: inv.dueDate, daysRemaining: days,
        icon: "receipt"
      })
    }
  })
  return alerts
}

/** Get all vendor alerts combined and sorted by severity */
export function getAllVendorAlerts(vendors: Vendor[] = [], invoices: InvoiceLike[] = []): VendorAlert[] {
  const all = [
    ...getContractAlerts(vendors),
    ...getDocumentAlerts(vendors),
    ...getInvoiceAlerts(invoices),
  ]
  const severityOrder = { critical: 0, warning: 1, info: 2 }
  return all.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity])
}
