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

    const systemPrompt = `أنت محلل ذكاء اصطناعي متخصص في إدارة التغذية والوجبات في الأكاديميات التعليمية.
تقوم بتحليل بيانات استلام الوجبات، فحص الجودة HACCP، الفواتير، والبلاغات.
قدم تحليلك بالعربية بشكل منظم مع:
1. ملخص تنفيذي
2. النتائج الرئيسية (إيجابيات وسلبيات)
3. مؤشرات الأداء الحرجة
4. المخاطر المحتملة
5. التوصيات العملية
استخدم أرقام ونسب مئوية من البيانات المقدمة.`;

    const typeLabels: Record<string, string> = {
      delivery_analysis: "تحليل عمليات استلام الوجبات",
      quality_analysis: "تحليل جودة الوجبات HACCP",
      financial_analysis: "تحليل مالي لفواتير الوجبات",
      ticket_analysis: "تحليل بلاغات التغذية وأنماط الشكاوى ومعدلات الاستجابة SLA",
      overview_analysis: "تحليل شامل لأداء التغذية",
      quality_report: "تقرير جودة مفصل",
      supplier_analysis: "تحليل أداء الموردين",
      dispensing_analysis: "تحليل صرف وتوزيع الوجبات على الطلاب",
    };

    const userPrompt = `نوع التحليل: ${typeLabels[type] || type}

البيانات:
${JSON.stringify(context, null, 2)}

قدم تحليلاً شاملاً ومفصلاً.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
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
        return new Response(JSON.stringify({ error: "يرجى إضافة رصيد للمتابعة" }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errText = await response.text();
      console.error("AI gateway error:", response.status, errText);
      return new Response(JSON.stringify({ analysis: "فشل في الحصول على التحليل" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const aiData = await response.json();
    const analysis = aiData?.choices?.[0]?.message?.content || "لا توجد نتائج";

    return new Response(JSON.stringify({ analysis }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
