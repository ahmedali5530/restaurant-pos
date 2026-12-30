import { callOpenAIChat } from "@/lib/openai.service.ts";
import { normalizeFeedbackFields } from "@/lib/loyalty/feedback-form.ts";
import type { FeedbackField } from "@/api/model/loyalty.ts";

export async function draftFeedbackFormWithAi(prompt: string): Promise<{
  name: string;
  thank_you: string;
  fields: FeedbackField[];
}> {
  const response = await callOpenAIChat({
    task: "analysis",
    responseFormat: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "You design short restaurant guest feedback forms. Return JSON only: {\"name\": string, \"thank_you\": string, \"fields\": [{\"id\": string, \"type\": \"stars\"|\"nps\"|\"single\"|\"multi\"|\"text\"|\"textarea\"|\"yesno\", \"label\": string, \"required\": boolean, \"options\": string[]}]}. Use 3 to 7 fields. Prefer a star rating first.",
      },
      { role: "user", content: prompt },
    ],
  });
  const content = response.choices?.[0]?.message?.content;
  const text = typeof content === "string" ? content : "{}";
  const parsed = JSON.parse(text);
  return {
    name: String(parsed.name || "Guest feedback"),
    thank_you: String(parsed.thank_you || "Thank you for your feedback."),
    fields: normalizeFeedbackFields(parsed.fields),
  };
}
