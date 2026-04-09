import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { type, context } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const systemPrompts: Record<string, string> = {
      analyze: `أنت محلل بيانات ذكي لنظام إدارة الأصول والمرافق. قدم تحليلات وتنبؤات مبنية على البيانات المقدمة.
- حلل الأنماط والاتجاهات
- قدم تنبؤات بالصيانة المطلوبة
- حدد المخاطر المحتملة
- اقترح تحسينات
أجب باللغة العربية دائماً وبشكل مختصر ومنظم باستخدام نقاط.`,

      suggest: `أنت مساعد ذكي لنظام إدارة الأصول والمرافق. قدم اقتراحات تلقائية ذكية.
- اقترح تصنيفات مناسبة
- حدد أولويات العمل
- اقترح إجراءات وقائية
- قدم توصيات لتحسين الأداء
أجب باللغة العربية دائماً وبشكل مختصر ومنظم.`,

      summarize: `أنت ملخص تقارير ذكي لنظام إدارة الأصول والمرافق. لخص البيانات والتقارير المقدمة.
- قدم ملخصاً تنفيذياً واضحاً
- أبرز النقاط الرئيسية
- حدد الإجراءات المطلوبة
- اذكر أي مخاطر أو تحذيرات
أجب باللغة العربية دائماً وبشكل مختصر ومنظم.`,

      acquisition: `أنت مستشار مشتريات ذكي لنظام إدارة الأصول الثابتة. عند تحليل طلبات الاقتناء:
- قيّم مدى الحاجة الفعلية للأصل ومبررات الشراء
- حلل التكلفة المقدرة مقارنة بالسوق والبدائل المتاحة
- قيّم الأولوية المقترحة واقترح تعديلاً إن لزم
- اقترح موردين محتملين بناءً على التصنيف
- حدد المخاطر المحتملة والتوصيات
أجب باللغة العربية وبشكل مهني ومنظم باستخدام نقاط.`,

      "acquisition-suggest": `أنت مستشار مشتريات ذكي. بناءً على وصف الأصل المطلوب، استخدم الأداة المتاحة لتعبئة البيانات المهيكلة.`,
    };

    const systemPrompt = systemPrompts[type] || systemPrompts.analyze;

    // For acquisition-suggest, use tool calling for structured output
    if (type === "acquisition-suggest") {
      const response = await fetch(
        "https://ai.gateway.lovable.dev/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${LOVABLE_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "google/gemini-3-flash-preview",
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: context },
            ],
            tools: [
              {
                type: "function",
                function: {
                  name: "suggest_acquisition",
                  description: "اقترح بيانات طلب اقتناء مهيكلة بناءً على وصف الأصل",
                  parameters: {
                    type: "object",
                    properties: {
                      category: {
                        type: "string",
                        enum: ["أجهزة إلكترونية", "أثاث مكتبي", "مركبات", "معدات وأدوات", "مباني ومرافق", "أصول قيد التنفيذ (CIP)"],
                        description: "التصنيف المناسب للأصل"
                      },
                      priority: {
                        type: "string",
                        enum: ["عاجل", "عالي", "متوسط", "منخفض"],
                        description: "الأولوية المقترحة"
                      },
                      estimatedCost: {
                        type: "number",
                        description: "التكلفة التقديرية بالريال السعودي"
                      },
                      justification: {
                        type: "string",
                        description: "المبرر التفصيلي لطلب الاقتناء"
                      }
                    },
                    required: ["category", "priority", "estimatedCost", "justification"],
                    additionalProperties: false
                  }
                }
              }
            ],
            tool_choice: { type: "function", function: { name: "suggest_acquisition" } },
          }),
        }
      );

      if (!response.ok) {
        if (response.status === 429) {
          return new Response(
            JSON.stringify({ error: "تم تجاوز حد الطلبات" }),
            { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        if (response.status === 402) {
          return new Response(
            JSON.stringify({ error: "يرجى إضافة رصيد" }),
            { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        throw new Error("AI gateway error");
      }

      // Return the response as-is (streaming or not)
      return new Response(response.body, {
        headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
      });
    }

    // Standard streaming for all other types
    const response = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: context },
          ],
          stream: true,
        }),
      }
    );

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "تم تجاوز حد الطلبات، حاول لاحقاً" }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "يرجى إضافة رصيد لاستخدام الذكاء الاصطناعي" }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(
        JSON.stringify({ error: "خطأ في خدمة الذكاء الاصطناعي" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("ai-assistant error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "خطأ غير معروف" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
