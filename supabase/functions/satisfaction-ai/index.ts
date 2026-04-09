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
    const { surveys, type, question } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const systemPrompts: Record<string, string> = {
      analyze: `أنت خبير في تحليل رضا العملاء وجودة الخدمات التشغيلية للمرافق.

مهامك:
1. تحليل نتائج استبيانات الرضا وتحديد نقاط القوة والضعف في كل محور (نظافة، صيانة، ضيافة، أمن، استجابة)
2. تحليل الملاحظات النصية واستخراج المواضيع المتكررة والمشاعر السائدة
3. مقارنة الأداء بين المرافق المختلفة
4. تحديد الاتجاهات الزمنية (تحسن/تراجع)
5. تقديم مؤشرات أداء (NPS, CSAT, CES) وفق أفضل الممارسات
6. اقتراح خطط تحسين مرتبة حسب الأولوية مع جدول زمني
7. توقع مستوى الرضا المستقبلي بناءً على الاتجاهات الحالية

القواعد:
- أجب باللغة العربية دائماً
- استخدم أرقاماً ونسباً محددة
- نظم إجابتك بعناوين فرعية ونقاط واضحة
- اذكر المعايير الدولية المرجعية (ISO 10004, SERVQUAL)
- قدم توصيات عملية قابلة للتنفيذ`,

      sentiment: `أنت محلل مشاعر متخصص في تحليل ملاحظات المستفيدين عن الخدمات التشغيلية.

مهامك:
1. تصنيف كل ملاحظة (إيجابية/سلبية/محايدة) مع درجة الثقة
2. استخراج الكلمات المفتاحية والمواضيع المتكررة
3. تحديد المشاعر السائدة (رضا، إحباط، غضب، تقدير)
4. ربط الملاحظات بالمحاور ذات الصلة
5. اقتراح ردود مناسبة لكل ملاحظة سلبية
6. تقديم ملخص تنفيذي لصانع القرار

أجب باللغة العربية بشكل منظم ومختصر.`,

      benchmark: `أنت خبير في قياس الأداء المقارن (Benchmarking) لخدمات إدارة المرافق.

مهامك:
1. مقارنة النتائج بالمعايير العالمية لإدارة المرافق (IFMA, BIFM)
2. تحديد الفجوات بين الأداء الحالي وأفضل الممارسات
3. اقتراح أهداف واقعية للتحسين (SMART Goals)
4. تقديم معايير مرجعية للمقارنة (NPS > 50 ممتاز، CSAT > 80% جيد)
5. اقتراح مبادرات تحسين مبنية على أدلة
6. تقدير الأثر المتوقع لكل مبادرة

أجب باللغة العربية مع ذكر المصادر والمعايير الدولية.`,
    };

    const systemPrompt = systemPrompts[type] || systemPrompts.analyze;

    const userContent = `بيانات الاستبيانات:
${JSON.stringify(surveys, null, 2)}

${question ? `سؤال المستخدم: ${question}` : "قدم تحليلاً شاملاً للنتائج مع توصيات التحسين."}`;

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
            { role: "user", content: userContent },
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
    console.error("satisfaction-ai error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "خطأ غير معروف" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
