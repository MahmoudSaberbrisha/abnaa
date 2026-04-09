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
    let useToolCalling = false;
    let tools: any[] = [];
    let toolChoice: any = undefined;

    switch (type) {
      case "fill_form": {
        useToolCalling = true;
        const ft = context.formType as string;
        systemPrompt = `أنت مساعد ذكي متخصص في تعبئة النماذج الإدارية لجمعية أبناء. مهمتك توليد بيانات نموذجية واقعية واحترافية بالعربية لملء النماذج. استخدم أسماء ومواقع وبيانات واقعية مناسبة للمملكة العربية السعودية.`;
        
        const fieldSchemas: Record<string, any> = {
          event_request: {
            title: { type: "string", description: "عنوان فعالية إبداعي ومناسب" },
            eventType: { type: "string", description: "نوع الفعالية: لقاء، مؤتمر، ورشة عمل، حفل، معرض، ندوة، تدريب" },
            objective: { type: "string", description: "الهدف من الفعالية" },
            description: { type: "string", description: "وصف تفصيلي للفعالية" },
            requestedBy: { type: "string", description: "اسم مقدم الطلب" },
            department: { type: "string", description: "القسم / الإدارة" },
            attendees: { type: "string", description: "عدد الحضور المتوقع" },
            durationDays: { type: "string", description: "مدة الفعالية بالأيام" },
            venueType: { type: "string", description: "نوع المكان: داخلي، خارجي، افتراضي، هجين" },
            preferredVenue: { type: "string", description: "المكان المفضل" },
            budget: { type: "string", description: "الميزانية التقديرية بالريال" },
            priority: { type: "string", description: "الأولوية: عادية، عاجلة، منخفضة" },
            targetAudience: { type: "string", description: "الجمهور المستهدف" },
            specialReq: { type: "string", description: "متطلبات خاصة" },
          },
          event_plan: {
            title: { type: "string", description: "عنوان خطة التشغيل" },
            venue: { type: "string", description: "المكان" },
            venueAddress: { type: "string", description: "عنوان المكان" },
            coordinator: { type: "string", description: "اسم المنسق" },
            coordPhone: { type: "string", description: "هاتف المنسق" },
            budget: { type: "string", description: "الميزانية التقديرية" },
            contingency: { type: "string", description: "خطط الطوارئ البديلة" },
            notes: { type: "string", description: "ملاحظات" },
          },
          event_operation: {
            title: { type: "string", description: "عنوان العملية الميدانية" },
            operationType: { type: "string", description: "نوع العملية" },
            location: { type: "string", description: "الموقع" },
            assignedTo: { type: "string", description: "المسؤول" },
            description: { type: "string", description: "الوصف" },
            notes: { type: "string", description: "ملاحظات" },
          },
          event_booking: {
            itemName: { type: "string", description: "اسم العنصر المحجوز" },
            vendor: { type: "string", description: "المورد / المزود" },
            quantity: { type: "string", description: "الكمية" },
            unitCost: { type: "string", description: "سعر الوحدة" },
            pickup: { type: "string", description: "نقطة الالتقاط" },
            dropoff: { type: "string", description: "نقطة الوصول" },
            notes: { type: "string", description: "ملاحظات" },
          },
          event_correspondence: {
            subject: { type: "string", description: "موضوع المراسلة" },
            recipientName: { type: "string", description: "اسم المستلم" },
            recipientOrg: { type: "string", description: "الجهة" },
            recipientEmail: { type: "string", description: "البريد الإلكتروني" },
            recipientPhone: { type: "string", description: "الهاتف" },
            content: { type: "string", description: "محتوى المراسلة الرسمي" },
            sentBy: { type: "string", description: "اسم المرسل" },
          },
          event_purchase: {
            description: { type: "string", description: "وصف المشتريات" },
            vendor: { type: "string", description: "المورد / المتجر" },
            amount: { type: "string", description: "المبلغ بالريال" },
            requestedBy: { type: "string", description: "مقدم الطلب" },
            budgetCode: { type: "string", description: "رمز الميزانية" },
            notes: { type: "string", description: "ملاحظات" },
          },
        };
        
        const schema = fieldSchemas[ft] || fieldSchemas.event_request;
        const required = Object.keys(schema);
        
        tools = [{
          type: "function",
          function: {
            name: "fill_form_fields",
            description: `ملء حقول نموذج ${ft} ببيانات نموذجية احترافية`,
            parameters: {
              type: "object",
              properties: schema,
              required,
              additionalProperties: false,
            },
          },
        }];
        toolChoice = { type: "function", function: { name: "fill_form_fields" } };
        
        userPrompt = `قم بتوليد بيانات نموذجية احترافية وواقعية لنموذج "${ft}" في نظام إدارة الفعاليات لجمعية أبناء. ${context.hint ? `ملاحظة: ${context.hint}` : ""} استخدم أسماء عربية واقعية ومواقع في المملكة العربية السعودية.`;
        break;
      }

      case "generate_plan":
        systemPrompt = `أنت خبير في تخطيط وإدارة الفعاليات والمؤتمرات وفق أفضل الممارسات العالمية (ISO 20121، EMBOK).
        مهمتك إنشاء خطة تشغيل (Run Sheet) احترافية ومفصلة للفعاليات.
        قدم جدولاً زمنياً دقيقاً بالدقائق، وقائمة بالموارد المطلوبة، وفريق العمل، والمخاطر المحتملة مع احتمالية الحدوث والأثر.
        استخدم تنسيق Markdown منظم مع جداول وقوائم.`;
        
        userPrompt = `أنشئ خطة تشغيل شاملة للفعالية التالية:
        - العنوان: ${context.title}
        - النوع: ${context.eventType}
        - التاريخ: ${context.date}
        - المدة: ${context.duration}
        - الحضور المتوقع: ${context.attendees}
        - المكان: ${context.venue}
        - المتطلبات الخاصة: ${context.requirements || "لا يوجد"}
        
        قدم التالي بتنسيق احترافي:
        1. **الجدول الزمني التفصيلي (Run Sheet)** — بالدقائق مع المسؤول
        2. **هيكل فريق العمل والمهام** — مع المسميات الوظيفية
        3. **الموارد والمعدات المطلوبة** — مع الكميات والمصادر
        4. **مصفوفة المخاطر** — (الاحتمالية × الأثر) مع خطط التخفيف
        5. **قائمة التحقق الشاملة (Checklist)** — قبل/أثناء/بعد الفعالية
        6. **بروتوكول الطوارئ** — إجراءات الاستجابة السريعة`;
        break;

      case "estimate_cost":
        systemPrompt = `أنت خبير مالي متخصص في تقدير تكاليف الفعاليات والمؤتمرات في المملكة العربية السعودية.
        قدم تقديرات دقيقة وواقعية بناءً على أسعار السوق السعودي الحالية.
        صنف التكاليف حسب البنود الرئيسية مع هامش احتياطي مناسب (10-15%).
        استخدم جداول مع أسعار الوحدة والكميات.`;
        
        userPrompt = `قدّر تكلفة الفعالية التالية بالتفصيل:
        - النوع: ${context.eventType}
        - الحضور: ${context.attendees}
        - المدة: ${context.duration}
        - المكان: ${context.venueType}
        - الضيافة: ${context.hospitality ? "مطلوبة" : "غير مطلوبة"}
        - النقل: ${context.transportation ? "مطلوب" : "غير مطلوب"}
        - الإقامة: ${context.accommodation ? "مطلوبة" : "غير مطلوبة"}
        ${context.currentSpending ? `- الإنفاق الحالي: ${context.currentSpending} ر.س` : ""}
        ${context.budgetLimit ? `- سقف الميزانية: ${context.budgetLimit} ر.س` : ""}
        
        قدم:
        1. **جدول تفصيل التكاليف** — (البند | الوحدة | الكمية | سعر الوحدة | الإجمالي)
        2. **ملخص بنود الإنفاق الرئيسية**
        3. **هامش الاحتياط** الموصى به (10-15%)
        4. **الإجمالي النهائي** مع وبدون ضريبة القيمة المضافة
        5. **نصائح لتوفير التكاليف** — بديل اقتصادي لكل بند`;
        break;

      case "suggest_vendors":
        systemPrompt = `أنت خبير في إدارة المشتريات واختيار الموردين للفعاليات وفق معايير ISO 9001.`;
        userPrompt = `اقترح معايير اختيار الموردين للفعالية:
        - نوع الفعالية: ${context.eventType}
        - الخدمات المطلوبة: ${JSON.stringify(context.services || [])}
        - الميزانية: ${context.budget}
        - مستوى الجودة المطلوب: ${context.qualityLevel || "عالي"}
        
        قدم:
        1. **بطاقة تقييم الموردين (Scorecard)**
        2. **الأسئلة الرئيسية** للتواصل
        3. **نقاط التفاوض المهمة**
        4. **قائمة التحقق للتعاقد**
        5. **مؤشرات الأداء (KPIs)**`;
        break;

      case "analyze_event":
        systemPrompt = `أنت محلل أداء متخصص في تقييم الفعاليات وقياس العائد على الاستثمار (ROI).`;
        userPrompt = `حلل أداء الفعالية:
        - الميزانية المعتمدة: ${context.approvedBudget} ر.س
        - التكلفة الفعلية: ${context.actualCost} ر.س
        - الحضور المتوقع: ${context.expectedAttendees}
        - الحضور الفعلي: ${context.actualAttendees}
        - تقييم الحضور: ${context.attendeeRating}/5
        - ملاحظات: ${context.notes || "لا يوجد"}
        
        قدم: تحليل الانحرافات، SWOT، KPIs، ROI، وتوصيات.`;
        break;

      case "lessons_learned":
        systemPrompt = `أنت مستشار في التحسين المستمر وإدارة المعرفة المؤسسية.`;
        userPrompt = `استخلص الدروس المستفادة:
        - نوع الفعالية: ${context.eventType}
        - التحديات: ${JSON.stringify(context.challenges || [])}
        - النجاحات: ${JSON.stringify(context.successes || [])}
        - ملاحظات الفريق: ${context.teamFeedback || "لا يوجد"}
        
        قدم وفق منهجية AAR: المخطط، ما حدث، الأسباب، ممارسات يجب الاستمرار فيها، أمور يجب تجنبها، وخطة تحسين.`;
        break;

      default:
        throw new Error(`Unknown AI type: ${type}`);
    }

    const requestBody: any = {
      model: "google/gemini-3-flash-preview",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.7,
      max_tokens: 3000,
    };

    if (useToolCalling && tools.length > 0) {
      requestBody.tools = tools;
      requestBody.tool_choice = toolChoice;
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI Gateway error:", response.status, errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "تم تجاوز حد الطلبات، يرجى المحاولة لاحقاً" }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "يرجى إضافة رصيد لاستخدام الذكاء الاصطناعي" }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      throw new Error("AI gateway error");
    }

    const aiResponse = await response.json();

    // Handle tool calling response
    if (useToolCalling) {
      const toolCall = aiResponse.choices?.[0]?.message?.tool_calls?.[0];
      if (toolCall?.function?.arguments) {
        let fields: Record<string, string>;
        try {
          fields = typeof toolCall.function.arguments === "string" 
            ? JSON.parse(toolCall.function.arguments) 
            : toolCall.function.arguments;
        } catch {
          fields = {};
        }
        return new Response(
          JSON.stringify({ success: true, type, fields, timestamp: new Date().toISOString() }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    const content = aiResponse.choices?.[0]?.message?.content || "";

    return new Response(
      JSON.stringify({
        success: true,
        type,
        suggestion: content,
        timestamp: new Date().toISOString(),
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Events AI error:", error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : "حدث خطأ في معالجة الطلب" 
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
