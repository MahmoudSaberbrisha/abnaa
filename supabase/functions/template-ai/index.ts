import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { prompt, context, type } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const systemPrompt = `أنت مساعد متخصص في تصميم نماذج ومحاضر إدارة الأصول الثابتة. عند طلب تصميم نموذج:
1. اقترح اسماً ورمزاً مناسباً (F-AST-XX)
2. اذكر وصفاً مختصراً
3. اقترح الحقول المطلوبة مع أنواعها (text/number/date/select/textarea/checkbox/file)
4. اقترح مسار التوقيعات المناسب
5. اقترح إعدادات الطباعة

أجب باللغة العربية. في النهاية أضف JSON مهيكل بالتنسيق التالي:
---JSON---
{"name":"...","code":"...","description":"...","fields":[{"label":"...","type":"text","required":true}],"signatories":["..."]}
---END---`;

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
          { role: "user", content: `السياق: ${context}\n\nالطلب: ${prompt}` },
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "تجاوز حد الطلبات، حاول لاحقاً" }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "يرجى إضافة رصيد" }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content || "";

    // Parse structured JSON from response
    let structured = null;
    const jsonMatch = text.match(/---JSON---([\s\S]*?)---END---/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[1].trim());
        structured = {
          ...parsed,
          fields: (parsed.fields || []).map((f: any, i: number) => ({
            id: crypto.randomUUID(),
            label: f.label || "",
            type: f.type || "text",
            required: f.required ?? false,
            placeholder: f.placeholder || "",
            width: f.width || "half",
            options: f.options || undefined,
          })),
        };
      } catch {}
    }

    const cleanText = text.replace(/---JSON---[\s\S]*?---END---/, "").trim();

    return new Response(JSON.stringify({ result: cleanText, structured }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("template-ai error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
