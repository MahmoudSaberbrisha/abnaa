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

    const systemPrompt = `أنت محلل متخصص في بلاغات واستثناءات النقل المدرسي. حلل البيانات المقدمة وقدم:

1. **ملخص تنفيذي** - نظرة شاملة على حالة البلاغات والاستثناءات
2. **تحليل SLA** - نسبة الالتزام بمستويات الخدمة وحالات التجاوز وأسبابها
3. **تحليل أنواع البلاغات** - الأنماط المتكررة والمسارات/السائقين الأكثر تأثراً
4. **تحليل الاستثناءات** - أنواعها وتكرارها والأكاديميات الأكثر طلباً
5. **المخاطر والتنبيهات** - حالات تحتاج تدخل فوري أو تصعيد
6. **الأسباب الجذرية** - تحليل الأسباب المشتركة واقتراحات وقائية
7. **التوصيات** - إجراءات عملية لتحسين الأداء وتقليل البلاغات
8. **التقييم العام** - درجة صحة العمليات من 10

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
          { role: "user", content: `بيانات بلاغات واستثناءات النقل:\n${JSON.stringify(data, null, 2)}` },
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
