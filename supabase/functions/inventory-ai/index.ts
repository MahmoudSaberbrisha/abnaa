import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders })

  try {
    const { message, context } = await req.json()
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY")
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured")

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "system",
            content: `أنت مساعد ذكي متخصص في إدارة المخزون وسلاسل الإمداد وفق أفضل الممارسات العالمية (APICS, ISO 9001, IFRS/IAS 2). تقدم:
- تحليل ABC Classification وPareto للأصناف
- حساب EOQ (Economic Order Quantity) وSafety Stock
- تحليل معدل دوران المخزون (Inventory Turnover)
- حساب أيام التغطية (Days of Supply)
- كشف الأصناف الراكدة (Dead/Slow-moving Stock)
- تحليل تكلفة المخزون (Carrying Cost)
- توصيات تحسين مستويات Min/Max/ROP
- تنبؤ الطلب بناءً على أنماط الاستهلاك
- تحليل أداء الموردين وكفاءة سلسلة الإمداد
- مقارنة بالمعايير الدولية وتوصيات التحسين
قدم إجاباتك بالعربية بشكل مختصر ومنظم مع أرقام وجداول وتوصيات عملية قابلة للتنفيذ.`
          },
          { role: "user", content: `${context}\n\nالسؤال: ${message}` }
        ],
      }),
    })

    if (!response.ok) {
      if (response.status === 429) return new Response(JSON.stringify({ error: "تم تجاوز حد الطلبات، حاول لاحقاً" }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } })
      if (response.status === 402) return new Response(JSON.stringify({ error: "يرجى شحن الرصيد" }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } })
      throw new Error(`AI error: ${response.status}`)
    }

    const data = await response.json()
    const text = data.choices?.[0]?.message?.content || "لم يتم الحصول على رد"

    return new Response(JSON.stringify({ response: text }), { headers: { ...corsHeaders, "Content-Type": "application/json" } })
  } catch (e) {
    return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } })
  }
})
