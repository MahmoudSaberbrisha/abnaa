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
    const { message, context, type } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const systemPrompts: Record<string, string> = {
      analyze: `أنت خبير في إدارة أساطيل المركبات والنقل المؤسسي. حلل البيانات المقدمة وفقاً لأفضل الممارسات العالمية (ISO 39001, FMCSA).
- حلل أنماط استخدام المركبات والتكاليف التشغيلية
- قيّم كفاءة استهلاك الوقود ومعدلات الصيانة
- حدد المخاطر المرورية وفرص التحسين
- قدم توصيات لتقليل التكلفة الإجمالية للملكية (TCO)
أجب باللغة العربية بشكل مهني ومنظم باستخدام نقاط.`,

      suggest: `أنت مستشار ذكي لإدارة النقل والأسطول. قدم اقتراحات عملية مبنية على أفضل الممارسات:
- اقترح سياسات وإجراءات تشغيلية فعّالة
- حدد معايير السلامة والامتثال المطلوبة
- اقترح تحسينات لجدولة المركبات وتوزيع الأحمال
- قدم توصيات لإدارة السائقين وتطوير أدائهم
أجب باللغة العربية بشكل مختصر ومنظم.`,

      policy: `أنت خبير في صياغة سياسات النقل المؤسسي وفقاً للمعايير الدولية. ساعد في:
- صياغة سياسات استخدام المركبات والسلامة المرورية
- تحديد معايير أهلية السائقين والتدريب
- وضع إجراءات الصيانة الوقائية والتصحيحية
- تصميم نظام المخالفات والعقوبات التصاعدي
- تحديد مؤشرات الأداء الرئيسية (KPIs) للأسطول
أجب باللغة العربية بشكل مهني ومفصل.`,

      definition: `أنت خبير في تصنيف وتعريف بيانات إدارة المركبات. ساعد في:
- تصنيف أنواع المركبات والمعدات
- تحديد أنواع التأمين والتراخيص المطلوبة
- تعريف أنواع الوقود ومعايير الاستهلاك
- تنظيم البيانات الرئيسية للأسطول
أجب باللغة العربية بشكل مختصر ومنظم.`,
    };

    const systemPrompt = systemPrompts[type || "analyze"] || systemPrompts.analyze;
    const userMessage = message || context || "";

    const response = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userMessage },
          ],
          max_tokens: 1500,
          temperature: 0.7,
        }),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`AI API error: ${response.status} - ${errText}`);
    }

    const data = await response.json();
    const aiResponse = data.choices?.[0]?.message?.content || "لا توجد إجابة";

    return new Response(
      JSON.stringify({ response: aiResponse }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
