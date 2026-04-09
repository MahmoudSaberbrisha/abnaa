import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { formName, formCode, department, category, existingStages } = await req.json();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const systemPrompt = `أنت خبير في هندسة العمليات وإدارة تدفق النماذج (Workflow Engineering) وفقاً لأفضل الممارسات العالمية (ISO 9001, ISO 41001, ITIL, BPMN 2.0).

مهمتك: اقتراح مسار تدفق مثالي لنموذج محدد في منظومة إدارة المرافق والأصول.

المسميات الوظيفية المتاحة في المنظمة:
- الموظف / مقدم الطلب
- مسؤول تشغيل المرافق والخدمات التشغيلية
- مشرف وحدة كفاءة الانفاق وإدارة المبنى
- مدير القسم
- مدير الإدارة
- المدير العام
- المدير المالي
- مدير الأصول
- مدير العمليات
- مدير المشروع
- مدير الصيانة
- فني الصيانة
- لجنة الفحص
- لجنة الجرد
- المُقيّم المعتمد
- مسؤول السلامة
- مسؤول الأمن
- أمين المستودع
- المحاسب

الألوان المتاحة للمراحل: sky, amber, emerald, violet, rose, indigo, teal, orange

يجب أن تستجيب باستخدام الأداة suggest_workflow فقط.`;

    const userPrompt = `اقترح مسار تدفق مثالي للنموذج التالي:
- اسم النموذج: ${formName}
- رمز النموذج: ${formCode}
- القسم: ${department}
- التصنيف: ${category}
${existingStages?.length ? `\nالمراحل الحالية (للتحسين): ${JSON.stringify(existingStages.map((s: any) => ({ name: s.name, role: s.role, slaDays: s.slaDays })))}` : "\nلا يوجد مسار حالي - اقترح مسار كامل من الصفر."}

اقترح مسار تدفق مثالي يتضمن 4-7 مراحل مع مراعاة:
1. فصل المهام (Segregation of Duties)
2. الرقابة المالية حسب الحدود
3. SLA واقعي لكل مرحلة
4. التصعيد التلقائي عند التأخير
5. الحقول الإلزامية لكل مرحلة
6. صلاحيات الرفض والتفويض والإرجاع`;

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
        tools: [
          {
            type: "function",
            function: {
              name: "suggest_workflow",
              description: "اقتراح مسار تدفق مثالي لنموذج",
              parameters: {
                type: "object",
                properties: {
                  analysis: {
                    type: "string",
                    description: "تحليل موجز للنموذج وأهم المعايير المطبقة (2-3 أسطر)"
                  },
                  standards: {
                    type: "array",
                    items: { type: "string" },
                    description: "المعايير العالمية المرجعية المطبقة"
                  },
                  stages: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        name: { type: "string" },
                        order: { type: "number" },
                        role: { type: "string" },
                        backupRole: { type: "string" },
                        slaDays: { type: "number" },
                        slaUnit: { type: "string", enum: ["ساعة", "يوم عمل", "يوم"] },
                        canReject: { type: "boolean" },
                        canDelegate: { type: "boolean" },
                        canReturn: { type: "boolean" },
                        autoEscalate: { type: "boolean" },
                        escalateAfter: { type: "number" },
                        escalateTo: { type: "string" },
                        requiredFields: { type: "array", items: { type: "string" } },
                        notes: { type: "string" },
                        color: { type: "string", enum: ["sky", "amber", "emerald", "violet", "rose", "indigo", "teal", "orange"] }
                      },
                      required: ["name", "order", "role", "slaDays", "slaUnit", "canReject", "canDelegate", "canReturn", "autoEscalate", "color"],
                      additionalProperties: false
                    }
                  },
                  improvements: {
                    type: "array",
                    items: { type: "string" },
                    description: "اقتراحات تحسين إضافية"
                  }
                },
                required: ["analysis", "standards", "stages", "improvements"],
                additionalProperties: false
              }
            }
          }
        ],
        tool_choice: { type: "function", function: { name: "suggest_workflow" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "تم تجاوز حد الطلبات، يرجى المحاولة لاحقاً" }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "يرجى إضافة رصيد للاستمرار في استخدام الذكاء الاصطناعي" }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    
    if (toolCall?.function?.arguments) {
      const result = JSON.parse(toolCall.function.arguments);
      return new Response(JSON.stringify(result), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fallback to content
    const content = data.choices?.[0]?.message?.content || "";
    return new Response(JSON.stringify({ analysis: content, standards: [], stages: [], improvements: [] }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("workflow-ai error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
