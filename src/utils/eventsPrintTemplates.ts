import { buildPrintHTML, buildInfoGridHTML, buildTableHTML, buildApprovalsHTML, buildWorkflowHTML, buildSignaturesHTML } from "@/components/PrintFormView"
import type { EventRequest, EventPlan, EventOperation, EventEvaluation, EventBooking, EventCorrespondence, EventPurchase } from "@/hooks/useEventsData"

const openPrint = (html: string) => {
  const w = window.open("", "_blank", "width=900,height=700")
  if (!w) return
  w.document.write(html)
  w.document.close()
  setTimeout(() => w.print(), 500)
}

/* ========== طلب فعالية ========== */
export function printEventRequest(r: EventRequest) {
  const workflowSteps = [
    { label: "إعداد الطلب", status: r.status === "مسودة" ? "current" as const : "done" as const },
    { label: "تقديم للاعتماد", status: r.approval_status === "بانتظار" ? "current" as const : (r.status === "مسودة" ? "pending" as const : "done" as const) },
    { label: "المراجعة", status: r.approval_status === "بانتظار" ? "current" as const : (r.approval_status === "معتمد" || r.approval_status === "مرفوض" ? "done" as const : "pending" as const) },
    { label: "القرار النهائي", status: r.approval_status === "معتمد" || r.approval_status === "مرفوض" ? "done" as const : "pending" as const },
  ]

  const content = `
    ${buildWorkflowHTML(workflowSteps)}
    <div class="section">
      <h3 class="section-title">بيانات مقدم الطلب</h3>
      ${buildTableHTML(["الاسم", "القسم"], [[r.requested_by, r.department || "—"]])}
    </div>
    <div class="section">
      <h3 class="section-title">بيانات الفعالية</h3>
      ${buildTableHTML(
        ["البيان", "القيمة", "البيان", "القيمة"],
        [
          ["العنوان", r.title, "", ""],
          ["النوع", r.event_type, "الأولوية", r.priority],
          ["التاريخ", r.event_date, "المدة", `${r.duration_days} يوم`],
          ["الوقت", `${r.start_time || "—"} - ${r.end_time || "—"}`, "الحضور", String(r.expected_attendees)],
          ["نوع المكان", r.venue_type, "المكان", r.preferred_venue || "—"],
          ["الميزانية", `${r.estimated_budget?.toLocaleString()} ر.س`, "", ""],
        ]
      )}
    </div>
    <div class="section">
      <h3 class="section-title">المتطلبات اللوجستية</h3>
      ${buildTableHTML(
        ["ضيافة", "نقل", "إقامة", "معدات"],
        [[
          r.requires_hospitality ? "نعم" : "لا",
          r.requires_transportation ? "نعم" : "لا",
          r.requires_accommodation ? "نعم" : "لا",
          r.requires_equipment ? "نعم" : "لا",
        ]]
      )}
      ${r.special_requirements ? `<p style="margin-top:8px;font-size:11.5px"><strong>متطلبات خاصة:</strong> ${r.special_requirements}</p>` : ""}
    </div>
    ${r.objective ? `<div class="section"><h3 class="section-title">الهدف</h3><p style="font-size:11.5px">${r.objective}</p></div>` : ""}
    ${r.description ? `<div class="section"><h3 class="section-title">الوصف</h3><p style="font-size:11.5px">${r.description}</p></div>` : ""}
    ${buildApprovalsHTML([
      { stage: "إعداد الطلب", name: r.requested_by, role: r.department || "مقدم الطلب", date: r.created_at?.split("T")[0] || "—", status: "معتمد" },
      { stage: "مراجعة الإدارة", name: "—", role: "مدير الإدارة", date: "—", status: r.approval_status === "بانتظار" ? "بانتظار" : r.approval_status === "معتمد" ? "معتمد" : r.approval_status === "مرفوض" ? "مرفوض" : "بانتظار" },
      { stage: "الاعتماد النهائي", name: "—", role: "المدير العام", date: "—", status: r.approval_status === "معتمد" ? "معتمد" : "بانتظار" },
    ])}
    ${r.rejection_reason ? `<div class="section" style="border-right-color:#dc2626"><h3 class="section-title" style="color:#dc2626">سبب الرفض</h3><p style="font-size:11.5px">${r.rejection_reason}</p></div>` : ""}
    ${buildSignaturesHTML(["مقدم الطلب", "مدير الإدارة", "مدير الفعاليات", "المدير العام"])}
  `
  openPrint(buildPrintHTML(`طلب فعالية`, r.request_number, content))
}

/* ========== خطة تشغيل ========== */
export function printEventPlan(p: EventPlan) {
  const workflowSteps = [
    { label: "إعداد الخطة", status: p.approval_status === "مسودة" ? "current" as const : "done" as const },
    { label: "تقديم للاعتماد", status: p.approval_status === "بانتظار" ? "current" as const : (p.approval_status === "مسودة" ? "pending" as const : "done" as const) },
    { label: "الاعتماد", status: p.approval_status === "معتمد" ? "done" as const : (p.approval_status === "بانتظار" ? "current" as const : "pending" as const) },
    { label: "التنفيذ", status: p.approval_status === "معتمد" ? "current" as const : "pending" as const },
  ]

  const content = `
    ${buildWorkflowHTML(workflowSteps)}
    <div class="section">
      <h3 class="section-title">بيانات الخطة التشغيلية</h3>
      ${buildTableHTML(
        ["البيان", "القيمة", "البيان", "القيمة"],
        [
          ["العنوان", p.title, "رقم الخطة", p.plan_number],
          ["التاريخ", p.event_date, "المكان", p.venue || "—"],
          ["المنسق", p.coordinator_name || "—", "الهاتف", p.coordinator_phone || "—"],
          ["الميزانية التقديرية", `${p.estimated_total?.toLocaleString()} ر.س`, "الميزانية المعتمدة", `${p.approved_budget?.toLocaleString() || "—"} ر.س`],
          ["الحالة", p.approval_status, "", ""],
        ]
      )}
    </div>
    ${p.contingency_plans ? `<div class="section"><h3 class="section-title">خطط الطوارئ</h3><p style="font-size:11.5px">${p.contingency_plans}</p></div>` : ""}
    ${p.notes ? `<div class="section"><h3 class="section-title">ملاحظات</h3><p style="font-size:11.5px">${p.notes}</p></div>` : ""}
    ${buildApprovalsHTML([
      { stage: "إعداد الخطة", name: p.coordinator_name || "—", role: "منسق الفعالية", date: p.created_at?.split("T")[0] || "—", status: "معتمد" },
      { stage: "مراجعة الميزانية", name: "—", role: "المدير المالي", date: "—", status: p.approval_status === "معتمد" ? "معتمد" : "بانتظار" },
      { stage: "الاعتماد النهائي", name: "—", role: "المدير العام", date: "—", status: p.approval_status === "معتمد" ? "معتمد" : "بانتظار" },
    ])}
    ${buildSignaturesHTML(["منسق الفعالية", "مدير الفعاليات", "المدير المالي", "المدير العام"])}
  `
  openPrint(buildPrintHTML(`خطة تشغيل فعالية`, p.plan_number, content))
}

/* ========== عملية ميدانية ========== */
export function printEventOperation(o: EventOperation) {
  const workflowSteps = [
    { label: "مجدولة", status: o.status === "مجدولة" ? "current" as const : "done" as const },
    { label: "قيد التنفيذ", status: o.status === "قيد التنفيذ" ? "current" as const : (o.status === "مكتملة" ? "done" as const : "pending" as const) },
    { label: "مكتملة", status: o.status === "مكتملة" ? "done" as const : "pending" as const },
  ]

  const content = `
    ${buildWorkflowHTML(workflowSteps)}
    <div class="section">
      <h3 class="section-title">بيانات العملية الميدانية</h3>
      ${buildTableHTML(
        ["البيان", "القيمة", "البيان", "القيمة"],
        [
          ["العنوان", o.title, "رقم العملية", o.operation_number],
          ["النوع", o.operation_type, "التاريخ", o.scheduled_date],
          ["الموقع", o.location || "—", "المسؤول", o.assigned_to || "—"],
          ["نسبة الإنجاز", `${o.progress_percentage}%`, "الحالة", o.status],
        ]
      )}
    </div>
    ${o.description ? `<div class="section"><h3 class="section-title">وصف المهمة</h3><p style="font-size:11.5px">${o.description}</p></div>` : ""}
    ${(o as any).completion_notes ? `<div class="section"><h3 class="section-title">ملاحظات الإنجاز</h3><p style="font-size:11.5px">${(o as any).completion_notes}</p></div>` : ""}
    <div class="section">
      <h3 class="section-title">شريط التقدم</h3>
      <div class="progress-bar" style="height:10px;margin-top:8px"><div class="fill" style="width:${o.progress_percentage}%"></div></div>
      <p style="text-align:center;font-size:11px;margin-top:4px;color:#64748b">${o.progress_percentage}% مكتمل</p>
    </div>
    ${buildApprovalsHTML([
      { stage: "تعيين المهمة", name: "—", role: "منسق الفعالية", date: o.created_at?.split("T")[0] || "—", status: "معتمد" },
      { stage: "بدء التنفيذ", name: o.assigned_to || "—", role: "المنفذ", date: o.scheduled_date, status: o.status !== "مجدولة" ? "معتمد" : "بانتظار" },
      { stage: "تأكيد الإنجاز", name: "—", role: "المشرف", date: "—", status: o.status === "مكتملة" ? "معتمد" : "بانتظار" },
    ])}
    ${buildSignaturesHTML(["المنفذ", "منسق الفعالية", "المشرف الميداني", "مدير الفعاليات"])}
  `
  openPrint(buildPrintHTML(`عملية ميدانية`, o.operation_number, content))
}

/* ========== تقييم فعالية ========== */
export function printEventEvaluation(e: EventEvaluation, eventTitle?: string) {
  const content = `
    <div class="section">
      <h3 class="section-title">بيانات التقييم</h3>
      ${buildTableHTML(
        ["البيان", "القيمة", "البيان", "القيمة"],
        [
          ["الفعالية", eventTitle || "—", "رقم التقييم", e.evaluation_number],
          ["التكلفة الفعلية", `${e.total_actual_cost?.toLocaleString()} ر.س`, "نسبة الانحراف", `${e.variance_percentage?.toFixed(1) || "—"}%`],
          ["عدد الحضور", String(e.actual_attendees || "—"), "التقييم العام", `${e.overall_rating || "—"}/5`],
          ["تحقق الهدف", e.objective_achieved ? "✓ محقق" : "✗ غير محقق", "الحالة", e.status],
        ]
      )}
    </div>
    ${e.feedback_summary ? `<div class="section"><h3 class="section-title">التغذية الراجعة</h3><p style="font-size:11.5px">${e.feedback_summary}</p></div>` : ""}
    ${e.recommendations ? `<div class="section"><h3 class="section-title">التوصيات</h3><p style="font-size:11.5px">${e.recommendations}</p></div>` : ""}
    ${e.variance_reasons ? `<div class="section"><h3 class="section-title">أسباب الانحراف</h3><p style="font-size:11.5px">${e.variance_reasons}</p></div>` : ""}
    ${buildApprovalsHTML([
      { stage: "إعداد التقييم", name: "—", role: "منسق الفعالية", date: e.submitted_at?.split("T")[0] || "—", status: e.status !== "مسودة" ? "معتمد" : "بانتظار" },
      { stage: "مراجعة التقييم", name: e.reviewed_by || "—", role: "مدير الفعاليات", date: e.reviewed_at?.split("T")[0] || "—", status: e.status === "معتمد" ? "معتمد" : "بانتظار" },
      { stage: "الاعتماد النهائي", name: "—", role: "المدير العام", date: "—", status: e.status === "معتمد" ? "معتمد" : "بانتظار" },
    ])}
    ${buildSignaturesHTML(["منسق الفعالية", "مدير الفعاليات", "المدير المالي", "المدير العام"])}
  `
  openPrint(buildPrintHTML(`تقرير تقييم فعالية`, e.evaluation_number, content))
}

/* ========== حجز فعالية ========== */
export function printEventBooking(b: EventBooking, eventTitle?: string) {
  const content = `
    <div class="section">
      <h3 class="section-title">بيانات الحجز</h3>
      ${buildTableHTML(
        ["البيان", "القيمة", "البيان", "القيمة"],
        [
          ["رقم الحجز", b.booking_number, "النوع", b.booking_type],
          ["العنصر", b.item_name, "المورد", b.provider_vendor || "—"],
          ["التاريخ", b.booking_date, "الكمية", String(b.quantity || 1)],
          ["تكلفة الوحدة", `${b.unit_cost?.toLocaleString() || "—"} ر.س`, "الإجمالي", `${b.total_cost?.toLocaleString() || "—"} ر.س`],
          ["حالة الدفع", b.payment_status || "—", "طريقة الدفع", b.payment_method || "—"],
          ["رقم التأكيد", b.confirmation_number || "—", "الحالة", b.status],
        ]
      )}
    </div>
    ${eventTitle ? `<div class="section"><h3 class="section-title">الفعالية المرتبطة</h3><p style="font-size:11.5px">${eventTitle}</p></div>` : ""}
    ${b.notes ? `<div class="section"><h3 class="section-title">ملاحظات</h3><p style="font-size:11.5px">${b.notes}</p></div>` : ""}
    ${buildApprovalsHTML([
      { stage: "طلب الحجز", name: "—", role: "منسق الفعالية", date: b.created_at?.split("T")[0] || "—", status: "معتمد" },
      { stage: "اعتماد الحجز", name: "—", role: "مدير المشتريات", date: "—", status: b.status === "مؤكد" ? "معتمد" : "بانتظار" },
      { stage: "تأكيد المورد", name: b.provider_vendor || "—", role: "المورد", date: "—", status: b.status === "مؤكد" ? "معتمد" : "بانتظار" },
    ])}
    ${buildSignaturesHTML(["طالب الحجز", "مدير المشتريات", "المدير المالي", "المدير العام"])}
  `
  openPrint(buildPrintHTML(`حجز فعالية`, b.booking_number, content))
}

/* ========== مراسلة تنسيق ========== */
export function printEventCorrespondence(c: EventCorrespondence) {
  const content = `
    <div class="section">
      <h3 class="section-title">بيانات المراسلة</h3>
      ${buildTableHTML(
        ["البيان", "القيمة", "البيان", "القيمة"],
        [
          ["المرجع", c.reference_number, "النوع", c.correspondence_type.replace(/_/g, " ")],
          ["الموضوع", c.subject, "", ""],
          ["المستلم", c.recipient_name || "—", "الجهة", c.recipient_organization || "—"],
          ["البريد", c.recipient_email || "—", "الهاتف", c.recipient_phone || "—"],
          ["تاريخ الإرسال", c.sent_date?.split("T")[0] || "—", "الحالة", c.status],
          ["تحتاج رد", c.requires_response ? "نعم" : "لا", "تم الرد", c.response_received ? "نعم" : "لا"],
        ]
      )}
    </div>
    ${c.content ? `<div class="section"><h3 class="section-title">المحتوى</h3><p style="font-size:11.5px;white-space:pre-wrap">${c.content}</p></div>` : ""}
    ${buildApprovalsHTML([
      { stage: "إعداد المراسلة", name: c.sent_by || "—", role: "المُعد", date: c.created_at?.split("T")[0] || "—", status: "معتمد" },
      { stage: "الإرسال", name: "—", role: "منسق التواصل", date: c.sent_date?.split("T")[0] || "—", status: c.status === "مرسلة" ? "معتمد" : "بانتظار" },
      { stage: "الرد", name: "—", role: c.recipient_organization || "الجهة المستقبلة", date: c.response_date?.split("T")[0] || "—", status: c.response_received ? "معتمد" : "بانتظار" },
    ])}
    ${buildSignaturesHTML(["مُعد المراسلة", "مدير الفعاليات", "المستلم", "المدير العام"])}
  `
  openPrint(buildPrintHTML(`مراسلة تنسيق`, c.reference_number, content))
}

/* ========== مشتريات فعالية ========== */
export function printEventPurchase(p: EventPurchase, eventTitle?: string) {
  const content = `
    <div class="section">
      <h3 class="section-title">بيانات المشتريات</h3>
      ${buildTableHTML(
        ["البيان", "القيمة", "البيان", "القيمة"],
        [
          ["رقم الطلب", p.purchase_number, "التصنيف", p.category || "—"],
          ["الوصف", p.description || "—", "", ""],
          ["المبلغ", `${p.amount?.toLocaleString()} ر.س`, "المورد", p.vendor || "—"],
          ["مقدم الطلب", p.requested_by || "—", "التاريخ", p.created_at?.split("T")[0] || "—"],
          ["رقم الفاتورة", p.invoice_number || "—", "الحالة", p.status],
        ]
      )}
    </div>
    ${eventTitle ? `<div class="section"><h3 class="section-title">الفعالية المرتبطة</h3><p style="font-size:11.5px">${eventTitle}</p></div>` : ""}
    ${p.notes ? `<div class="section"><h3 class="section-title">ملاحظات</h3><p style="font-size:11.5px">${p.notes}</p></div>` : ""}
    ${buildApprovalsHTML([
      { stage: "طلب الصرف", name: p.requested_by || "—", role: "مقدم الطلب", date: p.created_at?.split("T")[0] || "—", status: "معتمد" },
      { stage: "مراجعة مالية", name: "—", role: "المدير المالي", date: "—", status: p.status === "معتمد" || p.status === "مصروف" ? "معتمد" : "بانتظار" },
      { stage: "الاعتماد", name: p.approved_by || "—", role: "المدير العام", date: "—", status: p.status === "معتمد" || p.status === "مصروف" ? "معتمد" : "بانتظار" },
      { stage: "الصرف", name: "—", role: "أمين الصندوق", date: "—", status: p.status === "مصروف" ? "معتمد" : "بانتظار" },
    ])}
    ${buildSignaturesHTML(["مقدم الطلب", "المدير المالي", "المدير العام", "أمين الصندوق"])}
  `
  openPrint(buildPrintHTML(`طلب صرف مشتريات فعالية`, p.purchase_number, content))
}
