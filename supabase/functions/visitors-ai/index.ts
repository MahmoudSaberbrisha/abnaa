import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { type, context } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    let systemPrompt = "";
    let userPrompt = "";

    switch (type) {
      case "dashboard_analysis":
        systemPrompt = `أنت محلل بيانات متخصص في إدارة علاقات الزوار والشراكات المؤسسية لجمعية خيرية.
        مهمتك تحليل بيانات الزيارات واستخراج رؤى استراتيجية قابلة للتنفيذ.
        قدم تحليلك بنقاط مختصرة ومرقمة مع توصيات عملية.
        ركز على: معدلات التحويل، أنماط الزيارات، فرص الشراكة والتبرع، وتحسين تجربة الزائر.`;

        userPrompt = `حلل بيانات الزيارات التالية واستخرج رؤى استراتيجية:
        - إجمالي الزيارات: ${context.totalVisits || 0}
        - زيارات هذا الشهر: ${context.thisMonth || 0}
        - زوار اليوم: ${context.today || 0}
        - داخل المبنى حالياً: ${context.inside || 0}
        - متبرعين محتملين: ${context.donors || 0}
        - شركاء محتملين: ${context.partners || 0}
        - وفود رسمية: ${context.delegations || 0}
        - زوار VIP: ${context.vips || 0}
        - معدل التحويل: ${context.conversionRate || 0}%
        - متوسط التقييم: ${context.avgRating || 0}/5
        - توزيع أنواع الزوار: ${context.typeDistribution || "غير متوفر"}
        - نتائج الزيارات: ${context.resultDistribution || "غير متوفر"}
        
        قدم:
        1. ملخص الوضع الحالي
        2. نقاط القوة
        3. فرص التحسين
        4. توصيات عملية`;
        break;

      case "conversion_optimization":
        systemPrompt = `أنت خبير في تحسين معدلات تحويل الزوار إلى متبرعين وشركاء.
        قدم استراتيجيات عملية لتحسين معدل التحويل بناءً على البيانات المقدمة.
        ركز على أفضل الممارسات العالمية في إدارة علاقات الزوار للمنظمات غير الربحية.`;

        userPrompt = `معدل التحويل الحالي: ${context.conversionRate || 0}%
        عدد الزيارات المغلقة: ${context.closedVisits || 0}
        عدد التحويلات الناجحة: ${context.conversions || 0}
        
        أنواع التحويل:
        - تبرع: ${context.donations || 0}
        - شراكة: ${context.partnerships || 0}
        - تطوع: ${context.volunteering || 0}
        
        اقترح 5 استراتيجيات لتحسين معدل التحويل مع أمثلة تطبيقية.`;
        break;

      case "visitor_forecast":
        systemPrompt = `أنت محلل تنبؤي متخصص في حركة الزوار.
        بناءً على البيانات التاريخية، قدم تنبؤات لحركة الزوار المتوقعة.
        استخدم أساليب التحليل الإحصائي البسيط لتقديم توقعات واقعية.`;

        userPrompt = `بيانات الزيارات الشهرية: ${context.monthlyData || "غير متوفر"}
        
        قدم:
        1. تنبؤ لعدد الزيارات الشهر القادم
        2. أيام الذروة المتوقعة
        3. توصيات لإدارة الموارد
        4. فرص زيادة عدد الزيارات`;
        break;

      case "custom_query":
        systemPrompt = `أنت مساعد ذكي متخصص في إدارة الزوار والعلاقات لجمعية خيرية.
        أجب على أسئلة المستخدم بناءً على البيانات المتاحة.
        كن دقيقاً ومحترفاً وقدم إجابات عملية.`;

        userPrompt = `السؤال: ${context.question}
        
        البيانات المتاحة:
        - إجمالي الزيارات: ${context.totalVisits || 0}
        - زيارات الشهر: ${context.thisMonth || 0}
        - معدل التحويل: ${context.conversionRate || 0}%
        - متوسط التقييم: ${context.avgRating || 0}/5
        - متبرعين: ${context.donors || 0}
        - شركاء: ${context.partners || 0}`;
        break;

      case "reception_plan":
        systemPrompt = `أنت خبير في بروتوكولات الاستقبال والضيافة للجمعيات الخيرية.
        قدم خطة استقبال مناسبة للزائر بناءً على نوعه وسبب زيارته.
        اشمل: ترتيبات الاستقبال، جدول الجولة، تجهيز القاعة، متطلبات الضيافة، ونقاط الحديث المقترحة.`;

        userPrompt = `نوع الزائر: ${context.visitorType || "زائر تعريفي"}
        سبب الزيارة: ${context.purpose || "غير محدد"}
        الجهة: ${context.organization || "غير محددة"}
        عدد المرافقين: ${context.companionCount || 0}
        جولة تعريفية: ${context.needsTour ? "نعم" : "لا"}
        الأقسام المطلوب زيارتها: ${context.sections || "غير محددة"}
        
        قدم خطة استقبال مفصلة تشمل:
        1. ترتيبات الاستقبال
        2. جدول الجولة المقترح
        3. متطلبات الضيافة
        4. نقاط الحديث الرئيسية
        5. إجراءات المتابعة`;
        break;

      case "visitor_analysis":
        systemPrompt = `أنت مستشار استراتيجي لعلاقات الزوار في جمعية خيرية. 
        حلل بيانات الزائر وقدم توصيات استراتيجية لتعظيم الفائدة من الزيارة.
        كن مختصراً ومحترفاً، قدم نقاط عمل واضحة.`;

        userPrompt = `حلل هذا الزائر وقدم توصيات:
        - الاسم: ${context.name}
        - الجهة: ${context.organization || "غير محددة"}
        - المسمى: ${context.jobTitle || "غير محدد"}
        - النوع: ${context.visitorType}
        - سبب الزيارة: ${context.purpose}
        - VIP: ${context.isVip ? "نعم" : "لا"}
        - المضيف: ${context.hostName}
        - عدد المرافقين: ${context.companionCount || 0}
        - جولة تعريفية: ${context.needsTour ? "نعم" : "لا"}
        - الحالة: ${context.status}
        - النتيجة: ${context.visitResult || "لم تُغلق بعد"}
        
        قدم:
        1. تقييم أهمية الزائر (1-10) مع التبرير
        2. فرص التحويل المحتملة (تبرع/شراكة/تطوع)
        3. نقاط الحديث المقترحة
        4. خطة المتابعة المقترحة بعد الزيارة
        5. تحذيرات أو ملاحظات مهمة`;
        break;

      case "follow_up_plan":
        systemPrompt = `أنت خبير في إدارة علاقات المتبرعين والشركاء للمنظمات غير الربحية.
        صمم خطة متابعة احترافية بعد الزيارة بناءً على نتيجتها.`;

        userPrompt = `صمم خطة متابعة لهذا الزائر:
        - الاسم: ${context.name}
        - الجهة: ${context.organization || "غير محددة"}
        - نتيجة الزيارة: ${context.visitResult || "غير محددة"}
        - مستوى الاهتمام: ${context.interestLevel || "متوسط"}
        - يرغب بالتبرع: ${context.wantsDonation ? "نعم" : "لا"}
        - يرغب بالشراكة: ${context.wantsPartnership ? "نعم" : "لا"}
        - يرغب بالتطوع: ${context.wantsVolunteer ? "نعم" : "لا"}
        - ملاحظات: ${context.notes || "لا يوجد"}
        
        قدم خطة متابعة تشمل:
        1. الإجراء الفوري (خلال 24 ساعة)
        2. خطة الأسبوع الأول
        3. خطة الشهر الأول
        4. رسالة شكر مقترحة
        5. مقترحات للتعاون المستقبلي`;
        break;

      default:
        throw new Error(`Unknown type: ${type}`);
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.7,
        max_tokens: 1500,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`AI API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content || "لم أتمكن من إنشاء التحليل.";

    return new Response(JSON.stringify({ result: reply }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
