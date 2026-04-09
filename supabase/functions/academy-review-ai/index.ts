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

    const systemPrompt = `أنت محلل متخصص في مراجعة وتقييم رحلات النقل المدرسي. حلل البيانات المقدمة وقدم:

1. **ملخص تنفيذي** - نظرة شاملة على حالة الرحلات ومستوى الأداء
2. **تحليل الالتزام بالمواعيد** - نسبة الرحلات في الوقت المحدد مقابل المتأخرة مع تفاصيل التأخير
3. **تحليل الحضور** - معدل حضور الطلاب ونسب الغياب وأنماط الغياب المتكررة
4. **تقييم السائقين** - أداء كل سائق من حيث الالتزام والسلامة وعدد الطلاب
5. **تقييم المسارات** - كفاءة كل مسار من حيث المسافة والوقت والتغطية
6. **المخاطر والتنبيهات** - حالات تحتاج متابعة فورية أو تصحيح
7. **التوصيات** - اقتراحات عملية لتحسين جودة النقل والسلامة
8. **التقييم العام** - درجة تقييم من 10 مع تبرير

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
          { role: "user", content: `بيانات الرحلات اليومية للمراجعة:\n${JSON.stringify(data, null, 2)}` },
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      const status = response.status;
      if (status === 429) {
        return new Response(JSON.stringify({ error: "تم تجاوز حد الطلبات" }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (status === 402) {
        return new Response(JSON.stringify({ error: "يرجى إضافة رصيد" }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", status, t);
      return new Response(JSON.stringify({ error: "خطأ في خدمة التحليل" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("academy-review-ai error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
