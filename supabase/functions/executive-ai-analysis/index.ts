import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { stats, analysisType = "comprehensive" } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const prompts: Record<string, string> = {
      comprehensive: `أنت محلل أعمال تنفيذي خبير في إدارة المرافق والأصول والتشغيل لمنظمة خيرية كبيرة. قدم تحليلاً شاملاً بالعربية يتضمن:

## 📊 الملخص التنفيذي
ملخص شامل عن الأداء التشغيلي (4-5 أسطر)

## ✅ نقاط القوة
- حدد 3-4 نقاط قوة مع بيانات داعمة

## ⚠️ مخاطر تحتاج انتباه
- حدد 3-4 مخاطر مرتبة حسب الأولوية مع تأثيرها المتوقع

## 📈 مؤشرات الأداء الرئيسية
قيّم أداء كل إدارة (ممتاز / جيد / يحتاج تحسين)

## 💡 توصيات استراتيجية
- 4-5 توصيات عملية مع أولوية التنفيذ (فوري / قريب / متوسط المدى)

## 🎯 خطة العمل المقترحة
- 3 إجراءات فورية يجب اتخاذها خلال أسبوع

استخدم رموز تعبيرية مناسبة وكن دقيقاً في التحليل.`,

      risk: `أنت خبير في تحليل المخاطر التشغيلية لمنظمات القطاع الثالث. حلل المخاطر التالية:

## 🔴 مخاطر حرجة (تحتاج تدخل فوري)
## 🟡 مخاطر متوسطة (خلال أسبوع)
## 🟢 مخاطر منخفضة (للمتابعة)

لكل خطر حدد: الوصف، التأثير المتوقع، احتمالية الحدوث، خطة التخفيف.
ركز على: الأصول غير المؤمنة، البلاغات الحرجة، نقص المخزون، تأخر الصيانة، وأداء الموردين.`,

      performance: `أنت خبير في قياس الأداء المؤسسي (KPIs). قيّم أداء كل إدارة بمقياس من 100:

## 📊 بطاقة الأداء المتوازن (Balanced Scorecard)

لكل إدارة قدم:
- الدرجة من 100
- المؤشرات المحققة والمتأخرة
- مقارنة بالمستهدفات
- اتجاه الأداء (تحسن / ثبات / تراجع)

## 🏆 ترتيب الإدارات حسب الأداء
## 📋 خطة تحسين مستهدفة لأضعف إدارتين`,

      forecast: `أنت خبير في التحليل التنبؤي والتخطيط الاستراتيجي. بناءً على البيانات الحالية:

## 🔮 التوقعات للربع القادم
- توقعات الميزانية والإنفاق
- توقعات حجم البلاغات والتذاكر
- توقعات حالة الأصول

## 📊 تحليل الاتجاهات
- اتجاهات الإنفاق
- اتجاهات جودة الخدمة
- اتجاهات الامتثال

## 💰 تقديرات الميزانية المطلوبة
## 🎯 أهداف مقترحة للربع القادم`,
    };

    const systemPrompt = prompts[analysisType] || prompts.comprehensive;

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
          { role: "user", content: `حلل البيانات التالية لمنصة إدارة تشغيل منظمة خيرية كبيرة:\n${JSON.stringify(stats, null, 2)}` },
        ],
      }),
    });

    if (!response.ok) {
      const status = response.status;
      if (status === 429) return new Response(JSON.stringify({ error: "تم تجاوز حد الطلبات، يرجى المحاولة لاحقاً" }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (status === 402) return new Response(JSON.stringify({ error: "يرجى إضافة رصيد للاستمرار في استخدام التحليل الذكي" }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      throw new Error(`AI gateway error: ${status}`);
    }

    const data = await response.json();
    const analysis = data.choices?.[0]?.message?.content || "لم يتم الحصول على تحليل";

    return new Response(JSON.stringify({ analysis }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("executive-ai-analysis error:", e);
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
