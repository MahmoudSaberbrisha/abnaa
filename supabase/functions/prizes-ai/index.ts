import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const handleRateLimit = (response: Response) => {
  if (response.status === 429) return new Response(JSON.stringify({ error: "تم تجاوز حد الطلبات" }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  if (response.status === 402) return new Response(JSON.stringify({ error: "يرجى إضافة رصيد" }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  return null;
};

// ─── Tool definitions per form type ───
const formTools: Record<string, any> = {
  fill_form: {
    name: "fill_prize_item",
    description: "تعبئة بيانات صنف جوائز/هدايا جديد",
    system: "أنت مساعد ذكي لإدارة مخزون الجوائز والهدايا. عند طلب تعبئة نموذج إضافة صنف جديد، استخدم الأداة المتاحة لتوليد بيانات واقعية واحترافية لصنف جوائز أو هدايا مناسب للبيئة التعليمية والأكاديمية.",
    parameters: {
      type: "object",
      properties: {
        item_code: { type: "string", description: "رمز الصنف مثل PRZ-003" },
        item_name: { type: "string", description: "اسم الصنف باللغة العربية" },
        category: { type: "string", enum: ["جوائز", "هدايا", "شهادات", "ميداليات", "كؤوس", "قسائم", "أخرى"] },
        description: { type: "string", description: "وصف مختصر للصنف" },
        unit: { type: "string", enum: ["قطعة", "علبة", "صندوق", "مجموعة", "كرتون"] },
        total_quantity: { type: "number", description: "الكمية المتوفرة (50-500)" },
        min_quantity: { type: "number", description: "الحد الأدنى (10-50)" },
        max_quantity: { type: "number", description: "الحد الأقصى (200-1000)" },
        unit_cost: { type: "number", description: "سعر الوحدة بالريال (5-200)" },
        supplier: { type: "string", description: "اسم المورد" },
        storage_location: { type: "string", description: "موقع التخزين" },
        notes: { type: "string", description: "ملاحظات إضافية" },
      },
      required: ["item_code", "item_name", "category", "unit", "total_quantity", "min_quantity", "max_quantity", "unit_cost", "supplier", "storage_location"],
      additionalProperties: false,
    },
  },
  fill_receipt: {
    name: "fill_receipt_form",
    description: "تعبئة بيانات عملية استلام هدايا جديدة",
    system: "أنت مساعد ذكي لإدارة استلام الجوائز والهدايا في البيئة التعليمية. أنشئ بيانات واقعية لعملية استلام شحنة هدايا مع تفاصيل الأصناف.",
    parameters: {
      type: "object",
      properties: {
        supplier: { type: "string", description: "اسم المورد أو الجهة الموردة" },
        source: { type: "string", enum: ["شراء", "تبرع", "هدية", "نقل داخلي", "أخرى"] },
        received_by: { type: "string", description: "اسم الموظف المستلم" },
        academy: { type: "string", description: "اسم الأكاديمية أو الفرع" },
        items: {
          type: "array",
          items: {
            type: "object",
            properties: {
              code: { type: "string", description: "كود الصنف" },
              name: { type: "string", description: "اسم الصنف" },
              quantity: { type: "number", description: "الكمية (10-200)" },
              unit_cost: { type: "number", description: "سعر الوحدة (5-150)" },
            },
            required: ["code", "name", "quantity", "unit_cost"],
          },
          description: "قائمة الأصناف المستلمة (2-4 أصناف)",
        },
        notes: { type: "string", description: "ملاحظات عن الشحنة" },
      },
      required: ["supplier", "source", "received_by", "academy", "items"],
      additionalProperties: false,
    },
  },
  fill_dispensing: {
    name: "fill_dispensing_form",
    description: "تعبئة بيانات طلب صرف هدايا جديد",
    system: "أنت مساعد ذكي لإدارة صرف الجوائز والهدايا في البيئة التعليمية. أنشئ بيانات واقعية لطلب صرف هدايا مع تحديد المناسبة والمستفيدين.",
    parameters: {
      type: "object",
      properties: {
        academy: { type: "string", description: "الجهة الطالبة (أكاديمية)" },
        requested_by: { type: "string", description: "مقدم الطلب" },
        occasion: { type: "string", enum: ["تفوق دراسي", "مسابقة", "تخرج", "مناسبة دينية", "يوم وطني", "نشاط رياضي", "تكريم", "أخرى"] },
        beneficiaries_count: { type: "number", description: "عدد المستفيدين (5-50)" },
        recipient_name: { type: "string", description: "اسم المستلم" },
        items: {
          type: "array",
          items: {
            type: "object",
            properties: {
              code: { type: "string", description: "كود الصنف" },
              name: { type: "string", description: "اسم الصنف" },
              quantity: { type: "number", description: "الكمية (5-100)" },
              unit_cost: { type: "number", description: "سعر الوحدة (5-150)" },
            },
            required: ["code", "name", "quantity", "unit_cost"],
          },
          description: "قائمة الأصناف المصروفة (1-3 أصناف)",
        },
        notes: { type: "string", description: "ملاحظات عن طلب الصرف" },
      },
      required: ["academy", "requested_by", "occasion", "beneficiaries_count", "items"],
      additionalProperties: false,
    },
  },
  fill_audit: {
    name: "fill_audit_form",
    description: "تعبئة بيانات جرد جديد للهدايا والجوائز",
    system: "أنت مساعد ذكي لإدارة جرد الجوائز والهدايا في البيئة التعليمية. أنشئ بيانات واقعية لعملية جرد مع تفاصيل الأصناف والكميات النظامية والفعلية.",
    parameters: {
      type: "object",
      properties: {
        academy: { type: "string", description: "اسم الأكاديمية" },
        auditor: { type: "string", description: "اسم المدقق" },
        audit_type: { type: "string", enum: ["دوري", "مفاجئ", "سنوي"] },
        items: {
          type: "array",
          items: {
            type: "object",
            properties: {
              code: { type: "string", description: "كود الصنف" },
              name: { type: "string", description: "اسم الصنف" },
              system_qty: { type: "number", description: "الكمية النظامية (20-200)" },
              actual_qty: { type: "number", description: "الكمية الفعلية (قريبة من النظامية)" },
            },
            required: ["code", "name", "system_qty", "actual_qty"],
          },
          description: "قائمة أصناف الجرد (2-5 أصناف)",
        },
        notes: { type: "string", description: "ملاحظات وتوصيات الجرد" },
      },
      required: ["academy", "auditor", "audit_type", "items"],
      additionalProperties: false,
    },
  },
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { type, context, message } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    // Smart fill for any form type
    const toolDef = formTools[type];
    if (toolDef) {
      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: toolDef.system },
            { role: "user", content: context || "أنشئ بيانات واقعية واحترافية مناسبة للأكاديمية" },
          ],
          tools: [{
            type: "function",
            function: {
              name: toolDef.name,
              description: toolDef.description,
              parameters: toolDef.parameters,
            },
          }],
          tool_choice: { type: "function", function: { name: toolDef.name } },
        }),
      });

      const rateLimitResp = handleRateLimit(response);
      if (rateLimitResp) return rateLimitResp;
      if (!response.ok) throw new Error(`AI gateway error: ${response.status}`);

      const data = await response.json();
      const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
      if (toolCall?.function?.arguments) {
        const fields = JSON.parse(toolCall.function.arguments);
        return new Response(JSON.stringify({ fields }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ error: "لم يتم الحصول على بيانات" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Standard analysis (streaming)
    const systemPrompt = `أنت محلل مخزون جوائز وهدايا متخصص في البيئة التعليمية والأكاديمية.
تحلل بيانات المخزون والحركة وتقدم توصيات مهنية لتحسين إدارة الجوائز والهدايا.

قواعد الإجابة:
- استخدم العربية بشكل احترافي
- قدم تحليلاً كمياً مع نسب مئوية وأرقام واضحة
- استخدم Markdown مع جداول وعناوين منظمة
- قدم توصيات عملية قابلة للتنفيذ
- لا تتجاوز 800 كلمة`;

    const userContent = message || context || "";

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userContent },
        ],
        stream: true,
      }),
    });

    const rateLimitResp = handleRateLimit(response);
    if (rateLimitResp) return rateLimitResp;
    if (!response.ok) throw new Error(`AI gateway error: ${response.status}`);

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("prizes-ai error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
