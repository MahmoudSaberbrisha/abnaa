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
    const { readings, initiatives, targets, question } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const systemPrompt = `أنت خبير في ترشيد استهلاك الموارد وكفاءة الإنفاق التشغيلي للمباني والمرافق.

مهامك:
1. تحليل بيانات استهلاك الكهرباء والمياه والوقود وتحديد الأنماط والانحرافات
2. مقارنة الاستهلاك الفعلي بخطوط الأساس والأهداف المحددة
3. اقتراح مبادرات تحسين مبنية على أفضل الممارسات العالمية (ASHRAE, ISO 50001, LEED)
4. تقديم تقديرات للوفر المتوقع من كل مبادرة مقترحة
5. تحديد المخاطر والفرص في أنماط الاستهلاك
6. اقتراح مؤشرات أداء (KPI) مناسبة لمتابعة التحسين
7. تقديم توصيات عملية قابلة للتنفيذ مع جدول زمني تقديري

القواعد:
- أجب باللغة العربية دائماً
- استخدم أرقاماً ونسباً محددة في تحليلك
- نظم إجابتك بعناوين فرعية ونقاط واضحة
- قدم أولوية التنفيذ (عالية/متوسطة/منخفضة) لكل توصية
- اذكر المعايير الدولية المرجعية عند الاقتضاء`;

    const userContent = `البيانات المتاحة:

${readings ? `قراءات الاستهلاك:\n${JSON.stringify(readings, null, 2)}` : ""}

${initiatives ? `مبادرات التحسين الحالية:\n${JSON.stringify(initiatives, null, 2)}` : ""}

${targets ? `الأهداف المحددة:\n${JSON.stringify(targets, null, 2)}` : ""}

سؤال المستخدم: ${question}`;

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
    console.error("energy-ai error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "خطأ غير معروف" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
