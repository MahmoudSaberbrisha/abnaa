import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { prompt, context, type } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    // Smart fill for equipment form
    if (type === "fill_equipment_form") {
      const category = context?.category || "حاسب مكتبي";
      const fillPrompt = `أنت مساعد ذكي لإدارة الأجهزة التقنية. قم بتوليد بيانات واقعية واحترافية لجهاز تقني من نوع "${category}" في مؤسسة تعليمية/إدارية سعودية.
يجب أن تكون البيانات متسقة ومنطقية (مثلاً: إذا كان حاسب Dell فالنظام Windows، إذا كان Mac فالنظام macOS).
استخدم أسماء ماركات حقيقية وموديلات واقعية وأرقام تسلسلية بصيغ صحيحة.`;

      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: fillPrompt },
            { role: "user", content: `أنشئ بيانات جهاز تقني من نوع: ${category}` },
          ],
          tools: [{
            type: "function",
            function: {
              name: "fill_equipment",
              description: "ملء بيانات جهاز تقني جديد",
              parameters: {
                type: "object",
                properties: {
                  name: { type: "string", description: "اسم الجهاز بالعربية مثل: جهاز حاسب مكتبي ديل" },
                  name_en: { type: "string", description: "اسم الجهاز بالإنجليزية مثل: Dell OptiPlex 7090" },
                  brand: { type: "string", description: "العلامة التجارية مثل Dell, HP, Lenovo" },
                  model: { type: "string", description: "رقم الموديل مثل OptiPlex 7090" },
                  serial_number: { type: "string", description: "رقم تسلسلي واقعي" },
                  condition: { type: "string", enum: ["ممتاز", "جيد جداً", "جيد", "مقبول"] },
                  department: { type: "string", enum: ["تقنية المعلومات", "المالية", "الموارد البشرية", "الإدارة العامة", "التشغيل", "التسويق", "الأكاديمية", "المشتريات"] },
                  assignee: { type: "string", description: "اسم الموظف المستخدم (اسم عربي واقعي)" },
                  building: { type: "string", description: "اسم المبنى" },
                  floor: { type: "string", description: "رقم الطابق" },
                  room: { type: "string", description: "رقم الغرفة/المكتب" },
                  location: { type: "string", description: "الموقع الكامل مثل: المبنى الرئيسي - الطابق 2 - مكتب 205" },
                  purchase_cost: { type: "string", description: "سعر الشراء بالريال (رقم فقط بدون عملة)" },
                  supplier: { type: "string", description: "اسم المورد" },
                  ip_address: { type: "string", description: "عنوان IP مثل 192.168.1.50" },
                  mac_address: { type: "string", description: "عنوان MAC مثل A4:5E:60:B2:3C:D1" },
                  os: { type: "string", description: "نظام التشغيل مثل Windows 11 Pro" },
                  notes: { type: "string", description: "ملاحظات مختصرة عن الجهاز" },
                },
                required: ["name", "brand", "model", "serial_number", "department", "assignee"],
                additionalProperties: false,
              },
            },
          }],
          tool_choice: { type: "function", function: { name: "fill_equipment" } },
        }),
      });

      if (!response.ok) {
        const status = response.status;
        if (status === 429) return new Response(JSON.stringify({ error: "rate_limit" }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        if (status === 402) return new Response(JSON.stringify({ error: "payment_required" }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        throw new Error("AI gateway error");
      }

      const data = await response.json();
      const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
      if (toolCall?.function?.arguments) {
        const fields = JSON.parse(toolCall.function.arguments);
        return new Response(JSON.stringify({ fields }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error("No tool call response");
    }

    // Reply suggestion
    let systemPrompt: string;
    if (type === "reply_suggest") {
      systemPrompt = `أنت فني دعم فني محترف في مؤسسة. مهمتك كتابة رد مهني ومفيد على تذكرة دعم فني.
الرد يجب أن يتضمن:
- تحية مهنية مختصرة
- تشخيص أولي للمشكلة
- خطوات الحل المقترحة بشكل مرقم
- طلب معلومات إضافية إن لزم الأمر
- ختام مهني
اكتب بلغة عربية مباشرة وعملية بدون markdown.`;
    } else {
      systemPrompt = `أنت خبير دعم فني ومحلل ITIL متقدم. تعمل كمستشار لفريق الدعم الفني في مؤسسة.
مهامك:
- تحليل أنماط التذاكر والمشاكل المتكررة
- اقتراح حلول تقنية عملية بناءً على أفضل الممارسات (ITIL v4)
- تقييم أداء فريق الدعم ومؤشرات SLA
- اقتراح تحسينات وقائية لتقليل البلاغات
- تصنيف المشاكل وتحديد الأولويات

أجب باللغة العربية بشكل مهني ومنظم مع استخدام النقاط والعناوين.`;
    }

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
          { role: "user", content: `${prompt}\n\nبيانات التذاكر الحالية:\n${context || "لا توجد بيانات"}` },
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "تم تجاوز حد الطلبات، يرجى المحاولة لاحقاً" }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "يرجى إضافة رصيد للاستمرار" }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    const result = data.choices?.[0]?.message?.content || "";

    return new Response(JSON.stringify({ result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("it-support-ai error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
