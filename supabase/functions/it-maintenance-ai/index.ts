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

    const prompts: Record<string, string> = {
      "plan-analysis": `أنت خبير معتمد في صيانة تقنية المعلومات وفق معايير ITIL v4 وISO 20000. حلل خطط الصيانة الوقائية التالية بدقة واحترافية وقدم تقريراً مفصلاً يشمل:

📊 **التقييم الشامل:**
- نسبة تغطية الصيانة الوقائية مقابل إجمالي الأجهزة
- مدى ملاءمة الدورية المختارة لكل تصنيف أجهزة

🔍 **تحليل الفجوات:**
- تصنيفات أجهزة غير مشمولة بالخطط
- إدارات أو مواقع تفتقر لخطط وقائية
- أشهر ذروة وأشهر فراغ في الجدولة

📋 **التوصيات التشغيلية:**
- بنود فحص إضافية حسب نوع الجهاز (حسب أفضل الممارسات العالمية)
- تحسينات مقترحة للدورية والتوقيت
- توزيع العبء التقني على الفنيين

💰 **التحليل الاقتصادي:**
- تقدير وفورات الصيانة الوقائية مقابل التصحيحية
- تقدير تكلفة التوقف المحتمل بدون صيانة وقائية

⚠️ **المخاطر والتنبيهات:**
- أجهزة عالية الأهمية تحتاج دورية أقصر
- نقاط ضعف محتملة في الخطة الحالية

البيانات:
${context}`,

      "operations-analysis": `أنت خبير في تحليل عمليات الصيانة التقنية وفق معايير ITIL. حلل العمليات التالية وقدم تقريراً شاملاً:

📊 **مؤشرات الأداء:**
- MTTR (متوسط وقت الإصلاح)
- معدل الإنجاز في الوقت المحدد
- نسبة الصيانة الوقائية مقابل الطارئة

🔍 **تحليل الأنماط:**
- أكثر الأعطال تكراراً وأسبابها الجذرية
- تصنيفات الأجهزة الأكثر عرضة للأعطال
- أوقات الذروة للأعطال الطارئة

📋 **التوصيات:**
- تحسينات لتقليل الأعطال الطارئة
- تعديلات مقترحة على خطط الصيانة الوقائية
- تحسين توزيع الموارد البشرية

💰 **التحليل المالي:**
- تكلفة الصيانة الفعلية مقابل التقديرية
- توقعات التكلفة للفترة القادمة

البيانات:
${context}`,

      "inventory-analysis": `أنت خبير في إدارة الأصول التقنية والجرد المؤسسي وفق معايير ISO 55001. حلل بيانات الجرد التقني وقدم تقريراً مفصلاً:

📊 **ملخص حالة الجرد:**
- نسبة المطابقة الإجمالية وتوزيعها
- عدد الأجهزة المفقودة أو الفائضة
- تصنيفات الأجهزة الأكثر عرضة للفروقات

🔍 **تحليل الفروقات:**
- أنماط الفروقات المتكررة (اختلاف موقع، مستلم، حالة)
- الإدارات أو المواقع ذات أعلى نسبة فروقات
- أسباب جذرية محتملة للفروقات

📋 **التوصيات التشغيلية:**
- إجراءات تسوية مقترحة للفروقات المكتشفة
- تحسينات لرفع دقة الجرد في الحملات القادمة
- جدول زمني مقترح لحملات الجرد الدورية

⚠️ **المخاطر والتنبيهات:**
- أجهزة حرجة تحتاج تتبع فوري
- نقاط ضعف في نظام تتبع الأصول الحالي

البيانات:
${context}`,

      "inventory-smart-fill": `أنت مساعد ذكي لإنشاء حملات الجرد التقني. بناءً على السياق المقدم (الإدارة، الموقع، النطاق)، أنشئ حملة جرد مكتملة البيانات مع اقتراح قائمة أجهزة متوقعة.

السياق:
${context}`,

      "smart-fill": `أنت مساعد ذكي لإنشاء خطط الصيانة الوقائية. بناءً على السياق المقدم، أنشئ خطة صيانة مكتملة البيانات.

أجب بصيغة JSON فقط بالضبط كالتالي:
{
  "title": "عنوان الخطة",
  "description": "وصف تفصيلي للخطة",
  "checklist": ["بند فحص 1", "بند فحص 2", "بند فحص 3", "بند فحص 4", "بند فحص 5"],
  "notes": "ملاحظات تشغيلية"
}

السياق:
${context}`,
    };

    const systemPrompt = prompts[type] || prompts["plan-analysis"];

    // For smart-fill, use tool calling for structured output
    const body: Record<string, unknown> = {
      model: "google/gemini-3-flash-preview",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: context || "لا توجد بيانات متاحة حالياً" },
      ],
    };

    if (type === "smart-fill") {
      body.tools = [
        {
          type: "function",
          function: {
            name: "fill_maintenance_plan",
            description: "Fill maintenance plan with suggested data",
            parameters: {
              type: "object",
              properties: {
                title: { type: "string", description: "عنوان الخطة" },
                description: { type: "string", description: "وصف تفصيلي" },
                checklist: { type: "array", items: { type: "string" }, description: "بنود الفحص" },
                notes: { type: "string", description: "ملاحظات" },
              },
              required: ["title", "description", "checklist", "notes"],
              additionalProperties: false,
            },
          },
        },
      ];
      body.tool_choice = { type: "function", function: { name: "fill_maintenance_plan" } };
    }

    if (type === "inventory-smart-fill") {
      body.tools = [
        {
          type: "function",
          function: {
            name: "fill_inventory_campaign",
            description: "Fill inventory campaign with suggested data and devices",
            parameters: {
              type: "object",
              properties: {
                name: { type: "string", description: "اسم الحملة" },
                description: { type: "string", description: "وصف الحملة" },
                assignedTo: { type: "string", description: "المسؤول عن تنفيذ الجرد" },
                devices: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      deviceName: { type: "string" },
                      deviceCategory: { type: "string" },
                      expectedLocation: { type: "string" },
                      expectedCustodian: { type: "string" },
                    },
                    required: ["deviceName", "deviceCategory", "expectedLocation"],
                  },
                  description: "قائمة الأجهزة المتوقعة في هذا النطاق",
                },
                notes: { type: "string", description: "ملاحظات تشغيلية" },
              },
              required: ["name", "description", "devices", "notes"],
              additionalProperties: false,
            },
          },
        },
      ];
      body.tool_choice = { type: "function", function: { name: "fill_inventory_campaign" } };
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "تم تجاوز حد الطلبات، حاول لاحقاً" }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "يرجى إضافة رصيد للاستمرار" }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();

    if (type === "smart-fill" || type === "inventory-smart-fill") {
      const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
      if (toolCall?.function?.arguments) {
        try {
          const parsed = JSON.parse(toolCall.function.arguments);
          return new Response(JSON.stringify({ result: parsed }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        } catch {
          // fallback
        }
      }
    }

    const result = data.choices?.[0]?.message?.content || "لا توجد نتائج";
    return new Response(JSON.stringify({ result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("it-maintenance-ai error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
