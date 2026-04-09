import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const { mode, assetName, currentTree, sectorDescription } = await req.json();

    let systemPrompt = "";
    let userPrompt = "";

    switch (mode) {
      case "suggest_classification":
        systemPrompt = `أنت خبير في تصنيف الأصول الثابتة وفق المعايير المحاسبية الدولية (IAS 16, IFRS).
عند إعطائك اسم أصل، اقترح التصنيف المناسب في 3 مستويات (فئة رئيسية ← فرعية ← نوع) مع سياسة الإهلاك المناسبة.`;
        userPrompt = `اقترح تصنيفاً مناسباً للأصل التالي: "${assetName}"

هيكل التصنيفات الحالي (للمرجعية):
${currentTree}

أجب بتنسيق JSON فقط:
{
  "mainCategory": { "name": "...", "code": "..." },
  "subCategory": { "name": "...", "code": "..." },
  "assetType": { "name": "...", "code": "..." },
  "depMethod": "straight-line|declining-balance|sum-of-years|units-of-production",
  "usefulLife": number,
  "residualValue": number,
  "reasoning": "شرح مختصر لسبب الاختيار"
}`;
        break;

      case "analyze_structure":
        systemPrompt = `أنت مستشار في إدارة الأصول الثابتة والمحاسبة. حلّل هيكل تصنيفات الأصول المقدم واكتشف المشاكل والفرص.`;
        userPrompt = `حلّل هيكل التصنيفات التالي وقدم تقريراً شاملاً:

${currentTree}

قدم تحليلك في الأقسام التالية:
1. **ملخص الهيكل**: نظرة عامة على التصنيفات
2. **نقاط القوة**: ما هو جيد في الهيكل الحالي
3. **التكرارات المحتملة**: تصنيفات قد تكون مكررة أو متداخلة
4. **الفجوات**: تصنيفات مفقودة يُنصح بإضافتها
5. **سياسات الإهلاك**: مراجعة مدى ملاءمة سياسات الإهلاك المطبقة
6. **توصيات التحسين**: خطوات عملية لتحسين الهيكل`;
        break;

      case "suggest_accounts":
        systemPrompt = `أنت محاسب مالي خبير في دليل الحسابات وربط الأصول الثابتة بالحسابات المالية وفق المعايير الدولية.`;
        userPrompt = `اقترح الحسابات المالية المناسبة للتصنيف التالي: "${assetName}"

اقترح 3 حسابات:
1. حساب الأصل (في الميزانية)
2. حساب مصروف الإهلاك (في قائمة الدخل)
3. مجمع الإهلاك (حساب مقابل في الميزانية)

أجب بتنسيق JSON:
{
  "assetAccount": { "code": "...", "name": "..." },
  "depExpenseAccount": { "code": "...", "name": "..." },
  "accumDepAccount": { "code": "...", "name": "..." },
  "reasoning": "شرح مختصر"
}`;
        break;

      case "generate_tree":
        systemPrompt = `أنت خبير في تصنيف الأصول الثابتة. أنشئ شجرة تصنيفات كاملة ومتوافقة مع المعايير المحاسبية الدولية بناءً على وصف طبيعة النشاط.`;
        userPrompt = `أنشئ شجرة تصنيفات أصول ثابتة كاملة لمنظمة تعمل في: "${sectorDescription}"

أنشئ 4-6 فئات رئيسية، كل منها تحتوي 2-4 فرعية، مع سياسات إهلاك مناسبة.

أجب بتنسيق JSON:
{
  "classifications": [
    {
      "name": "...",
      "code": "...",
      "depMethod": "straight-line",
      "usefulLife": 10,
      "residualValue": 5,
      "glAccountCode": "...",
      "depAccountCode": "...",
      "accumDepAccountCode": "...",
      "children": [
        {
          "name": "...",
          "code": "...",
          "depMethod": "straight-line",
          "usefulLife": 5,
          "residualValue": 5,
          "children": [
            { "name": "...", "code": "...", "depMethod": "straight-line", "usefulLife": 4, "residualValue": 5 }
          ]
        }
      ]
    }
  ],
  "summary": "ملخص الشجرة المقترحة"
}`;
        break;

      default:
        throw new Error("Invalid mode");
    }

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
          { role: "user", content: userPrompt },
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "تم تجاوز حد الاستخدام، يرجى المحاولة لاحقاً." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "يرجى إضافة رصيد لاستخدام خدمات الذكاء الاصطناعي." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "خطأ في خدمة الذكاء الاصطناعي" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("classification-ai error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
