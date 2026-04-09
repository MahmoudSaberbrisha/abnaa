import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { type, context } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const typePrompts: Record<string, string> = {
      transport_analysis: `حلل بيانات النقل التالية وقدم:
1. تقييم الأداء التشغيلي (On-Time Performance)
2. تحليل أسباب التأخير وتوصيات التحسين
3. تقييم كفاءة المسارات وتوزيع الطلاب
4. مقترحات لتحسين الالتزام بالمواعيد
5. مؤشرات المخاطر وخطة الطوارئ`,
      meal_analysis: `حلل بيانات الوجبات والتغذية وقدم:
1. تقييم جودة وسلامة الغذاء وفق معايير HACCP
2. تحليل مطابقة الكميات والتوريد
3. تقييم أداء المورد (الالتزام بالمواعيد والجودة)
4. توصيات لتحسين سلسلة التوريد الغذائي
5. نقاط تحكم حرجة (CCPs) مقترحة`,
      ticket_analysis: `حلل البلاغات اليومية وقدم:
1. تصنيف البلاغات حسب النوع والأولوية
2. تحليل أسباب التكرار (Root Cause Analysis)
3. تقييم الالتزام بـ SLA لكل مستوى أولوية
4. مقترحات لتقليل البلاغات المتكررة
5. خطة تصعيد محسّنة`,
      exception_analysis: `حلل الاستثناءات وقدم:
1. تصنيف الاستثناءات حسب النوع والتكرار
2. تقييم فعالية مصفوفة الاعتماد
3. مقترحات لتقليل الاستثناءات
4. تحليل المخاطر المرتبطة بالاستثناءات
5. توصيات لتحسين السياسات`,
      audit_analysis: `حلل بيانات التدقيق والاكتمال وقدم:
1. تقييم نسبة اكتمال السجلات
2. تحديد الفجوات في التوثيق
3. مقترحات لتحسين الامتثال
4. خطة تدقيق أسبوعية مقترحة
5. مؤشرات أداء التوثيق (KPIs)`,
      comprehensive_ai: `قدم تحليلاً شاملاً لعمليات لوجستيات الأكاديميات يشمل:
1. ملخص تنفيذي للأداء التشغيلي
2. تحليل SWOT للعمليات
3. مؤشرات الأداء الرئيسية (KPIs) مع التوصيات
4. خطة تحسين مستمر (Kaizen)
5. مقارنة مع أفضل الممارسات العالمية (ISO 39001 لسلامة النقل)
6. تقرير المخاطر والتوصيات الاستراتيجية`,
      daily_report: `أنشئ تقريراً يومياً شاملاً يتضمن: ملخص النقل، الوجبات، البلاغات، الاستثناءات، ونسب الإنجاز.`,
      weekly_report: `أنشئ تقريراً أسبوعياً يتضمن: اتجاهات الأداء، مقارنة الأسابيع، تحليل الأسباب الجذرية، وخطة التحسين.`,
    };

    const systemPrompt = `أنت خبير في إدارة العمليات اللوجستية للمؤسسات التعليمية وفقاً لأفضل الممارسات العالمية (ISO 39001, HACCP, ITIL, Lean Operations).
مهمتك تحليل بيانات تشغيل الأكاديميات (النقل، التغذية، البلاغات، الاستثناءات) وتقديم رؤى استراتيجية وتوصيات عملية.
قدم الرد بتنسيق واضح مع عناوين وقوائم مرقمة. استخدم اللغة العربية.`;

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
          { role: "user", content: `${typePrompts[type] || typePrompts.comprehensive_ai}\n\nالبيانات:\n${JSON.stringify(context, null, 2)}` },
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "تم تجاوز حد الطلبات" }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "يرجى إضافة رصيد" }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "لا توجد نتائج";

    return new Response(JSON.stringify({ analysis: content }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("academy-logistics-ai error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
