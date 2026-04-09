import { buildPrintHTML, buildInfoGridHTML, buildTableHTML, buildSignaturesHTML, buildApprovalsHTML } from "@/components/PrintFormView"
import { formatCurrency, formatDate, type Requisition, type PurchaseOrder, type VendorContract, type GoodsReceipt } from "@/utils/procurementHelpers"

export function buildRequisitionPrintHTML(req: Requisition): string {
  const content = `
    ${buildInfoGridHTML([
      { label: "رقم الطلب", value: req.id },
      { label: "القسم", value: req.department },
      { label: "مقدم الطلب", value: req.requester },
      { label: "الأولوية", value: req.priority },
      { label: "الفئة", value: req.category },
      { label: "الحالة", value: req.status },
      { label: "مرحلة الاعتماد", value: req.approvalStage },
      { label: "التاريخ", value: formatDate(req.createdAt) },
    ])}
    <div class="section">
      <h3 class="section-title">المبرر</h3>
      <p style="font-size:11.5px;padding:4px 0">${req.justification}</p>
    </div>
    ${req.specifications ? `<div class="section"><h3 class="section-title">المواصفات الفنية</h3><p style="font-size:11.5px;padding:4px 0;background:#f8fafc;padding:6px 10px;border-radius:4px">${req.specifications}</p></div>` : ""}
    <div class="section">
      <h3 class="section-title">الأصناف المطلوبة</h3>
      ${buildTableHTML(
        ["#", "الصنف", "الكمية", "الوحدة", "السعر التقديري", "الإجمالي"],
        req.items.map((it, i) => [
          String(i + 1), it.name, String(it.quantity), it.unit,
          formatCurrency(it.estimatedPrice), formatCurrency(it.quantity * it.estimatedPrice)
        ])
      )}
      <div style="text-align:left;font-weight:700;font-size:13px;color:#5a8a32;margin-top:4px">الإجمالي التقديري: ${formatCurrency(req.totalEstimate)}</div>
    </div>
    ${buildApprovalsHTML([
      { stage: "إعداد الطلب", name: req.requester, role: req.department, status: "معتمد", date: formatDate(req.createdAt) },
      { stage: "مراجعة المشتريات", name: "قسم المشتريات", status: req.approvalStage === "معد" ? "بانتظار" : "معتمد" },
      { stage: "الاعتماد المالي", name: "المدير المالي", status: ["معتمد", "معتمد نهائي"].includes(req.approvalStage) ? "معتمد" : "بانتظار" },
      { stage: "الاعتماد النهائي", name: "المدير العام", status: req.approvalStage === "معتمد نهائي" ? "معتمد" : "بانتظار" },
    ])}
    ${buildSignaturesHTML(["معد الطلب", "مراجع المشتريات", "المدير المالي", "المدير العام"])}
  `
  return buildPrintHTML("طلب احتياج", req.id, content)
}

export function buildPurchaseOrderPrintHTML(po: PurchaseOrder): string {
  const content = `
    ${buildInfoGridHTML([
      { label: "رقم أمر الشراء", value: po.id },
      { label: "رقم طلب الاحتياج", value: po.requisitionId },
      { label: "المورد", value: po.vendor },
      { label: "الفئة", value: po.category },
      { label: "الحالة", value: po.status },
      { label: "التسليم المتوقع", value: formatDate(po.expectedDelivery) },
      { label: "شروط الدفع", value: po.paymentTerms },
      { label: "المعتمد", value: po.approvedBy || "—" },
    ])}
    ${po.deliveryTerms ? `<div class="section"><h3 class="section-title">شروط التوريد</h3><p style="font-size:11.5px;padding:4px 0">${po.deliveryTerms}</p></div>` : ""}
    <div class="section">
      <h3 class="section-title">الأصناف</h3>
      ${buildTableHTML(
        ["#", "الصنف", "الكمية", "الوحدة", "سعر الوحدة", "الإجمالي"],
        po.items.map((it, i) => [
          String(i + 1), it.name, String(it.quantity), it.unit,
          formatCurrency(it.unitPrice), formatCurrency(it.total)
        ])
      )}
      <div style="text-align:left;font-weight:700;font-size:14px;color:#5a8a32;margin-top:6px">الإجمالي: ${formatCurrency(po.totalAmount)}</div>
    </div>
    ${buildApprovalsHTML([
      { stage: "إعداد الأمر", name: "قسم المشتريات", status: "معتمد", date: formatDate(po.createdAt) },
      { stage: "الاعتماد", name: po.approvedBy || "—", status: po.approvedBy ? "معتمد" : "بانتظار" },
    ])}
    ${buildSignaturesHTML(["معد الأمر", "مدير المشتريات", "المدير المالي", "المورد"])}
  `
  return buildPrintHTML("أمر شراء", po.id, content)
}

export function buildContractPrintHTML(contract: VendorContract): string {
  const durationMonths = Math.round((new Date(contract.endDate).getTime() - new Date(contract.startDate).getTime()) / (1000 * 60 * 60 * 24 * 30))
  const totalPaid = contract.paymentSchedule.filter(m => m.status === "مدفوع").reduce((s, m) => s + m.amount, 0)
  const totalAppliedPenalties = contract.penalties.filter(p => p.applied).reduce((s, p) => s + (p.appliedAmount || 0), 0)

  const content = `
    ${buildInfoGridHTML([
      { label: "رقم العقد", value: contract.id },
      { label: "المورد", value: contract.vendor },
      { label: "نوع العقد", value: contract.type },
      { label: "الحالة", value: contract.status },
      { label: "تاريخ البداية", value: contract.startDate },
      { label: "تاريخ النهاية", value: contract.endDate },
      { label: "المدة", value: `${durationMonths} شهر` },
      { label: "القيمة", value: formatCurrency(contract.value) },
    ])}
    <div class="section">
      <h3 class="section-title">بيانات التواصل</h3>
      ${buildInfoGridHTML([
        { label: "جهة الاتصال", value: contract.contactPerson },
        { label: "الهاتف", value: contract.phone },
        { label: "البريد الإلكتروني", value: contract.email || "—" },
        { label: "التقييم", value: `${contract.rating}/5 ⭐` },
      ])}
    </div>
    <div class="section">
      <h3 class="section-title">الضمانات</h3>
      ${buildInfoGridHTML([
        { label: "قيمة الضمان", value: formatCurrency(contract.guaranteeAmount) },
        { label: "نوع الضمان", value: contract.guaranteeType },
        { label: "انتهاء الضمان", value: contract.guaranteeExpiry || "—" },
        { label: "تجديد تلقائي", value: contract.autoRenew ? "نعم" : "لا" },
      ])}
    </div>
    <div class="section">
      <h3 class="section-title">نطاق العمل</h3>
      <p style="font-size:11.5px;padding:6px 0;line-height:1.8">${contract.scope}</p>
    </div>
    ${contract.paymentSchedule.length > 0 ? `
    <div class="section">
      <h3 class="section-title">جدول الدفعات</h3>
      ${buildTableHTML(
        ["#", "الوصف", "النسبة", "المبلغ", "تاريخ الاستحقاق", "الحالة", "تاريخ الدفع", "رقم الفاتورة"],
        contract.paymentSchedule.map((m, i) => [
          String(i + 1), m.description, `${m.percentage}%`, formatCurrency(m.amount), m.dueDate,
          `<span class="badge ${m.status === "مدفوع" ? "badge-green" : m.status === "متأخر" ? "badge-red" : m.status === "مستحق" ? "badge-yellow" : ""}">${m.status}</span>`,
          m.paidDate || "—", m.invoiceNumber || "—"
        ])
      )}
      <div style="display:flex;justify-content:space-between;margin-top:6px;font-size:12px;font-weight:700">
        <span>المدفوع: <span style="color:#16a34a">${formatCurrency(totalPaid)}</span></span>
        <span>المتبقي: <span style="color:#dc2626">${formatCurrency(contract.value - totalPaid)}</span></span>
      </div>
    </div>` : ""}
    ${contract.penalties.length > 0 ? `
    <div class="section">
      <h3 class="section-title">بنود الغرامات والجزاءات</h3>
      ${buildTableHTML(
        ["#", "الشرط", "النوع", "القيمة", "الحد الأقصى", "مطبقة", "المبلغ المطبق"],
        contract.penalties.map((p, i) => [
          String(i + 1), p.condition,
          p.penaltyType === "نسبة" ? "نسبة" : "مبلغ ثابت",
          p.penaltyType === "نسبة" ? `${p.value}%` : formatCurrency(p.value),
          p.maxCap ? `${p.maxCap}%` : "—",
          p.applied ? '<span class="badge badge-red">نعم</span>' : '<span class="badge">لا</span>',
          p.appliedAmount ? formatCurrency(p.appliedAmount) : "—"
        ])
      )}
      ${totalAppliedPenalties > 0 ? `<div style="text-align:left;font-weight:700;font-size:12px;color:#dc2626;margin-top:4px">إجمالي الغرامات المطبقة: ${formatCurrency(totalAppliedPenalties)}</div>` : ""}
    </div>` : ""}
    ${contract.terminationClause ? `
    <div class="section">
      <h3 class="section-title">شرط الإنهاء</h3>
      <p style="font-size:11.5px;padding:4px 0">${contract.terminationClause}</p>
    </div>` : ""}
    ${contract.renewalHistory.length > 0 ? `
    <div class="section">
      <h3 class="section-title">سجل التجديد</h3>
      ${buildTableHTML(
        ["#", "تاريخ التجديد", "النهاية السابقة", "النهاية الجديدة", "القيمة السابقة", "القيمة الجديدة", "المعتمد"],
        contract.renewalHistory.map((r, i) => [
          String(i + 1), r.renewalDate, r.previousEndDate, r.newEndDate,
          formatCurrency(r.previousValue), formatCurrency(r.newValue), r.approvedBy
        ])
      )}
    </div>` : ""}
    ${buildSignaturesHTML(["الطرف الأول (الجمعية)", "الطرف الثاني (المورد)", "الشاهد الأول", "الشاهد الثاني"])}
  `
  return buildPrintHTML("عقد مورد", contract.id, content)
}

export function buildGRNPrintHTML(grn: GoodsReceipt): string {
  const content = `
    ${buildInfoGridHTML([
      { label: "رقم الاستلام", value: grn.id },
      { label: "رقم أمر الشراء", value: grn.poId },
      { label: "المورد", value: grn.vendor },
      { label: "تاريخ الاستلام", value: formatDate(grn.receivedDate) },
      { label: "المستلم", value: grn.receivedBy || "—" },
      { label: "رقم الفاتورة", value: grn.invoiceNumber || "—" },
      { label: "حالة المطابقة", value: grn.matchStatus },
      { label: "الحالة", value: grn.status },
    ])}
    <div class="section">
      <h3 class="section-title">الأصناف المستلمة</h3>
      ${buildTableHTML(
        ["#", "الصنف", "المطلوب", "المستلم", "الوحدة", "الحالة", "سعر PO", "سعر الفاتورة"],
        grn.items.map((it, i) => [
          String(i + 1), it.name, String(it.orderedQty), String(it.receivedQty), it.unit,
          `<span class="badge ${it.condition === "جيد" ? "badge-green" : it.condition === "تالف" ? "badge-red" : "badge-yellow"}">${it.condition}</span>`,
          it.unitPrice ? formatCurrency(it.unitPrice) : "—",
          it.invoiceUnitPrice ? formatCurrency(it.invoiceUnitPrice) : "—"
        ])
      )}
    </div>
    ${grn.qualityChecklist && grn.qualityChecklist.length > 0 ? `
    <div class="section">
      <h3 class="section-title">قائمة فحص الجودة</h3>
      ${grn.qualityChecklist.map((qc, i) => `
        <div class="checklist-item">
          <span class="num">${i + 1}</span>
          <span class="check ${qc.passed ? "done" : ""}"></span>
          <span class="label">${qc.item}</span>
          <span class="meta">${qc.passed ? "✓ ناجح" : "✗ فشل"}</span>
        </div>
      `).join("")}
    </div>` : ""}
    ${grn.notes ? `<div class="section"><h3 class="section-title">ملاحظات</h3><p style="font-size:11.5px;padding:4px 0">${grn.notes}</p></div>` : ""}
    ${buildSignaturesHTML(["أمين المستودع", "المستلم", "مسؤول الجودة", "مدير المشتريات"])}
  `
  return buildPrintHTML("محضر استلام مواد", grn.id, content)
}
