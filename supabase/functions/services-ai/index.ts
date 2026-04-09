import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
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
    let tools: any[] | undefined;
    let tool_choice: any | undefined;

    switch (type) {
      case "smart_fill_service":
        systemPrompt = `أنت مساعد ذكي متخصص في إدارة طلبات الخدمات المؤسسية. مهمتك توليد بيانات احترافية وواقعية لنموذج طلب خدمة بناءً على نوع الخدمة المطلوب. استخدم أسماء واقعية سعودية وبيانات منطقية.`;
        userPrompt = `قم بتعبئة نموذج طلب خدمة من نوع "${context.serviceType || "توصيل مستندات"}" للقسم "${context.department || "الإدارة العامة"}". أنشئ بيانات واقعية ومهنية.`;
        tools = [{
          type: "function",
          function: {
            name: "fill_service_request",
            description: "تعبئة نموذج طلب خدمة بشكل ذكي",
            parameters: {
              type: "object",
              properties: {
                title: { type: "string", description: "عنوان الطلب" },
                description: { type: "string", description: "وصف تفصيلي للطلب" },
                department: { type: "string", description: "الإدارة" },
                requested_by: { type: "string", description: "اسم مقدم الطلب" },
                requester_phone: { type: "string", description: "رقم الجوال" },
                priority: { type: "string", enum: ["عادية", "عالية", "عاجلة"] },
                category: { type: "string" },
                service_type: { type: "string" },
                from_location: { type: "string", description: "من (الموقع المصدر)" },
                to_location: { type: "string", description: "إلى (الموقع الوجهة)" },
                coordinator: { type: "string", description: "اسم المنسق" },
                coordinator_phone: { type: "string", description: "جوال المنسق" },
                delivery_location: { type: "string" },
                estimated_cost: { type: "number" },
                notes: { type: "string" },
              },
              required: ["title", "description", "department", "requested_by", "priority", "service_type"],
              additionalProperties: false,
            },
          },
        }];
        tool_choice = { type: "function", function: { name: "fill_service_request" } };
        break;

      case "analyze_service_requests":
        systemPrompt = `أنت محلل بيانات متخصص في تحليل طلبات الخدمات المؤسسية وتقديم رؤى استراتيجية. استخدم منهجيات Lean Service Management و ITIL لتحليل الأداء. قدم التحليل بتنسيق Markdown مع عناوين وجداول ورموز تعبيرية.`;
        userPrompt = `حلل طلبات الخدمات التالية وقدم تقريراً شاملاً:
- إجمالي الطلبات: ${context.totalRequests || 0}
- الطلبات المكتملة: ${context.completedRequests || 0}
- الطلبات المعلقة: ${context.pendingRequests || 0}
- متوسط وقت الاستجابة: ${context.avgResponseTime || "غير محدد"}
- التصنيفات: ${JSON.stringify(context.categories || {})}
- الأقسام: ${JSON.stringify(context.departments || {})}
- الأولويات: ${JSON.stringify(context.priorities || {})}

قدم:
1. ملخص تنفيذي
2. تحليل الأداء بمؤشرات KPI
3. اختناقات ونقاط ضعف
4. توصيات للتحسين
5. خطة عمل مقترحة`;
        break;

      case "suggest_hospitality":
        systemPrompt = `أنت مساعد ذكي متخصص في إدارة الضيافة والفعاليات المؤسسية. مهمتك تقديم اقتراحات احترافية للضيافة.`;
        userPrompt = `اقترح ضيافة مناسبة للاجتماع التالي:
        - نوع الاجتماع: ${context.meetingType || "اجتماع عمل"}
        - عدد الحضور: ${context.attendees || 10} شخص
        - المدة: ${context.duration || "ساعتين"}
        - الوقت: ${context.time || "صباحي"}
        - ملاحظات خاصة: ${context.notes || "لا يوجد"}`;
        break;

      case "optimize_booking":
        systemPrompt = `أنت مساعد ذكي لتحسين جدولة القاعات والاجتماعات.`;
        userPrompt = `حلل الحجز التالي واقترح أفضل الخيارات:
        - العنوان: ${context.title}
        - الحضور المتوقع: ${context.attendees}
        - التاريخ المطلوب: ${context.date}
        القاعات المتاحة: ${JSON.stringify(context.availableRooms || [])}`;
        break;

      case "predict_visitors":
        systemPrompt = `أنت محلل ذكي للتنبؤ بأعداد الزوار.`;
        userPrompt = `حلل بيانات الزوار: متوسط يومي ${context.avgDaily || 0}, أيام الذروة: ${context.peakDays?.join(", ") || "غير محدد"}`;
        break;

      case "analyze_usage":
        systemPrompt = `أنت محلل بيانات متخصص في كفاءة استخدام المرافق.`;
        userPrompt = `حلل استخدام المرافق: إشغال ${context.roomOccupancy || 0}%, تكلفة ضيافة ${context.hospitalityCost || 0} ريال`;
        break;

      case "smart_fill_subscription":
        systemPrompt = `أنت مساعد ذكي متخصص في إدارة اشتراكات الخدمات العامة (كهرباء، مياه، اتصالات، إنترنت) في المنشآت السعودية. قم بتوليد بيانات اشتراك واقعية ومهنية بناءً على نوع الخدمة المطلوب.`;
        userPrompt = `قم بتعبئة نموذج اشتراك خدمة "${context.service_type || "كهرباء"}" للمرفق "${context.facility || "المبنى الرئيسي"}". أنشئ بيانات واقعية تشمل مزود الخدمة ورقم الحساب واسم المشترك ورقم العداد ومركز التكلفة والحساب المحاسبي.`;
        tools = [{
          type: "function",
          function: {
            name: "fill_subscription",
            description: "تعبئة نموذج اشتراك خدمة بشكل ذكي",
            parameters: {
              type: "object",
              properties: {
                service_type: { type: "string", enum: ["كهرباء", "مياه", "اتصالات", "إنترنت"] },
                provider: { type: "string", description: "اسم مزود الخدمة" },
                account_number: { type: "string", description: "رقم حساب المشترك" },
                subscriber_name: { type: "string", description: "اسم المشترك" },
                meter_number: { type: "string", description: "رقم العداد" },
                facility: { type: "string", description: "اسم المرفق أو المبنى" },
                cost_center: { type: "string", description: "مركز التكلفة" },
                accounting_account_number: { type: "string", description: "رقم الحساب المحاسبي" },
                accounting_account_name: { type: "string", description: "اسم الحساب المحاسبي" },
                subscription_status: { type: "string", enum: ["نشط", "معلق", "ملغي"] },
              },
              required: ["service_type", "provider", "account_number", "subscriber_name", "facility"],
              additionalProperties: false,
            },
          },
        }];
        tool_choice = { type: "function", function: { name: "fill_subscription" } };
        break;

      case "analyze_subscriptions":
        systemPrompt = `أنت محلل بيانات متخصص في إدارة اشتراكات الخدمات العامة والمرافق. استخدم منهجيات إدارة التكاليف وتحسين الكفاءة التشغيلية. قدم التحليل بتنسيق Markdown مع عناوين وجداول ورموز تعبيرية.`;
        userPrompt = `حلل اشتراكات الخدمات التالية وقدم تقريراً شاملاً:
- إجمالي الاشتراكات: ${context.total || 0}
- اشتراكات نشطة: ${context.active || 0}
- اشتراكات معلقة: ${context.suspended || 0}
- اشتراكات ملغية: ${context.cancelled || 0}
- إجمالي التكاليف: ${context.totalAmount || 0} ريال
- توزيع حسب نوع الخدمة: ${JSON.stringify(context.byType || {})}
- توزيع حسب مراكز التكلفة: ${JSON.stringify(context.byCostCenter || {})}
- توزيع حسب المزودين: ${JSON.stringify(context.byProvider || {})}

قدم:
1. 📊 ملخص تنفيذي
2. 💡 تحليل التكاليف والاستهلاك
3. ⚠️ تنبيهات ومخاطر
4. 🎯 فرص التحسين وتخفيض التكاليف
5. 📋 توصيات وخطة عمل`;
        break;

      default:
        throw new Error(`Unknown AI type: ${type}`);
    }

    const body: any = {
      model: "google/gemini-3-flash-preview",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.7,
      max_tokens: 2000,
    };

    if (tools) {
      body.tools = tools;
      body.tool_choice = tool_choice;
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
    
    // Handle tool call response
    if (tools && aiResponse.choices?.[0]?.message?.tool_calls) {
      const toolCall = aiResponse.choices[0].message.tool_calls[0];
      const args = JSON.parse(toolCall.function.arguments);
      return new Response(
        JSON.stringify({ success: true, type, data: args, timestamp: new Date().toISOString() }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const content = aiResponse.choices?.[0]?.message?.content || "";

    return new Response(
      JSON.stringify({ success: true, type, suggestion: content, timestamp: new Date().toISOString() }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Services AI error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "حدث خطأ في معالجة الطلب" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
