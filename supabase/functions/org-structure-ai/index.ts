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
    const { type, context } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const systemPrompts: Record<string, string> = {
      analyze: `أنت خبير في الهياكل التنظيمية وإدارة الموارد البشرية. حلل الهيكل التنظيمي المقدم وقدم:
- تقييم شامل لتوزيع المستويات الإدارية (قيادة، إدارة، إشراف، تنفيذ)
- تحليل نطاق الإشراف (Span of Control) لكل مدير
- تحديد الفجوات والاختناقات في الهيكل
- مقارنة بأفضل الممارسات العالمية في إدارة المرافق
- توصيات لتحسين الكفاءة التنظيمية
- تقييم التوازن بين الأقسام
أجب باللغة العربية وبشكل مهني ومنظم باستخدام عناوين فرعية ونقاط.`,

      suggest: `أنت خبير موارد بشرية. بناءً على الهيكل التنظيمي الحالي، اقترح:
- وظائف مطلوبة لسد الفجوات
- إعادة توزيع المهام لتحسين الأداء
- هيكلة بديلة أكثر كفاءة
- مسارات ترقية ممكنة
أجب باللغة العربية بشكل مختصر ومنظم.`,

      "smart-fill": `أنت مساعد ذكي لتعبئة بيانات الموظفين في الهيكل التنظيمي. بناءً على المعلومات المقدمة، استخدم الأداة المتاحة لإنشاء بيانات موظف مناسبة.`,
    };

    const systemPrompt = systemPrompts[type] || systemPrompts.analyze;

    if (type === "smart-fill") {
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
            { role: "user", content: context },
          ],
          tools: [
            {
              type: "function",
              function: {
                name: "fill_employee_data",
                description: "تعبئة بيانات موظف جديد في الهيكل التنظيمي",
                parameters: {
                  type: "object",
                  properties: {
                    title: { type: "string", description: "المسمى الوظيفي باللغة العربية" },
                    name: { type: "string", description: "اسم الموظف الكامل باللغة العربية" },
                    department: { type: "string", description: "القسم أو الإدارة" },
                    phone: { type: "string", description: "رقم الهاتف بصيغة 05xxxxxxxx" },
                    email: { type: "string", description: "البريد الإلكتروني" },
                    level: { type: "string", enum: ["leadership", "management", "supervision", "execution"], description: "المستوى الوظيفي" },
                  },
                  required: ["title", "name", "department", "level"],
                  additionalProperties: false,
                },
              },
            },
          ],
          tool_choice: { type: "function", function: { name: "fill_employee_data" } },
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
        const t = await response.text();
        console.error("AI error:", response.status, t);
        throw new Error("AI gateway error");
      }

      const data = await response.json();
      const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
      if (toolCall?.function?.arguments) {
        const args = JSON.parse(toolCall.function.arguments);
        return new Response(JSON.stringify({ result: args }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error("No tool call response");
    }

    // Streaming for analyze/suggest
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
          { role: "user", content: context },
        ],
        stream: true,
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
      const t = await response.text();
      console.error("AI error:", response.status, t);
      throw new Error("AI gateway error");
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("org-structure-ai error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
