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

    const systemPrompt = `أنت محلل بيانات تحضير طلاب متخصص في النقل المدرسي. البيانات تنقسم إلى نوعين:
1. **تحضير الباص** - يقوم به السائق عند ركوب الطالب (busStatus: حاضر/غائب/متأخر)
2. **تحضير الوصول** - يقوم به المشرف عند وصول الطالب للأكاديمية (arrivalStatus: مُسلَّم/لم يُسلَّم/بانتظار)

قدم التحليل التالي:
1. **ملخص تنفيذي** - نظرة شاملة على حالة التحضير
2. **تحليل تحضير الباص** - نسبة الحضور والغياب والتأخر مع تفاصيل
3. **تحليل تحضير الوصول** - نسبة التسليم الناجح ومقارنته بتحضير الباص
4. **فجوات التحضير** - أي اختلاف بين تحضير الباص والوصول (مثلاً طالب حاضر بالباص لكن لم يُسلَّم)
5. **مؤشرات الأداء** - معدل الحضور، معدل التسليم، نسبة التأخير
6. **التوصيات** - اقتراحات لتحسين عملية التحضير والتسليم
7. **تنبيهات** - حالات تحتاج متابعة فورية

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
          { role: "user", content: `بيانات تحضير الطلاب:\n${JSON.stringify(data, null, 2)}` },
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
    console.error("academy-attendance-ai error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
