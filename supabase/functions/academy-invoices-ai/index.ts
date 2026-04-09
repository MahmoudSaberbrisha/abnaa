import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { data } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const systemPrompt = `أنت محلل مالي متخصص في فواتير النقل المدرسي والمطالبات المالية. حلل البيانات المقدمة وقدم:

1. **ملخص مالي تنفيذي** - إجمالي المبالغ المستحقة والمسددة ونسبة التحصيل
2. **تحليل التكلفة لكل رحلة** - متوسط تكلفة الرحلة الواحدة وتكلفة الطالب الواحد
3. **تحليل الضريبة** - إجمالي ضريبة القيمة المضافة المحتسبة والمدفوعة
4. **تحليل الأداء المالي** - مقارنة الفترات ومعدل السداد وأوقات الدفع
5. **المخاطر المالية** - فواتير متأخرة أو مطالبات معلقة تحتاج متابعة
6. **التوصيات** - اقتراحات لتحسين كفاءة المطالبات وتسريع السداد
7. **التقييم العام** - درجة صحة العمليات المالية من 10

استخدم الأرقام والنسب المئوية. كن موجزاً ومهنياً. اكتب بالعربية.`;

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
          { role: "user", content: `بيانات فواتير النقل والمطالبات المالية:\n${JSON.stringify(data, null, 2)}` },
        ],
        max_tokens: 3000,
        temperature: 0.3,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`AI API error: ${response.status} - ${errorText}`);
    }

    const result = await response.json();
    const content = result.choices?.[0]?.message?.content || "لم يتم الحصول على تحليل";

    return new Response(JSON.stringify({ result: content }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
