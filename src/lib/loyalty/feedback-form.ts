import type { FeedbackField, FeedbackFieldType } from "@/api/model/loyalty.ts";

export const FEEDBACK_FIELD_TYPES: FeedbackFieldType[] = [
  "stars",
  "nps",
  "single",
  "multi",
  "text",
  "textarea",
  "yesno",
];

export const newFeedbackField = (type: FeedbackFieldType = "stars"): FeedbackField => ({
  id: `f_${Math.random().toString(36).slice(2, 9)}`,
  type,
  label: "",
  required: type === "stars",
  options: type === "single" || type === "multi" ? ["", ""] : undefined,
});

export const normalizeFeedbackFields = (raw: unknown): FeedbackField[] => {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((row: any, index) => {
      const type = FEEDBACK_FIELD_TYPES.includes(row?.type) ? row.type : "text";
      return {
        id: String(row?.id || `f_${index}`),
        type,
        label: String(row?.label || "").trim(),
        required: Boolean(row?.required),
        options: Array.isArray(row?.options) ? row.options.map((item: unknown) => String(item)) : undefined,
      } as FeedbackField;
    })
    .filter((row) => row.label);
};

export const feedbackLink = (baseUrl: string, token: string) =>
  `${(baseUrl || window.location.origin).replace(/\/+$/, "")}/feedback.html?t=${encodeURIComponent(token)}`;

export const newFeedbackToken = () => {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
};

export const formatFeedbackAnswer = (
  field: FeedbackField | undefined,
  value: unknown,
  labels: { yes: string; no: string; empty?: string } = { yes: "Yes", no: "No" },
) => {
  const empty = labels.empty ?? "—";
  if (value == null || value === "") return empty;
  if (Array.isArray(value)) {
    const parts = value.map((item) => String(item).trim()).filter(Boolean);
    return parts.length ? parts.join(", ") : empty;
  }
  if (field?.type === "yesno" || typeof value === "boolean") {
    if (value === true || value === "yes" || value === "true" || value === "Yes") return labels.yes;
    if (value === false || value === "no" || value === "false" || value === "No") return labels.no;
  }
  return String(value);
};

export type FeedbackAnswerRow = {
  id: string;
  label: string;
  field?: FeedbackField;
  value: unknown;
};

export const feedbackAnswerRows = (
  form: { fields?: unknown } | string | null | undefined,
  answers: Record<string, unknown> | null | undefined,
): FeedbackAnswerRow[] => {
  const fields = form && typeof form === "object" ? normalizeFeedbackFields(form.fields) : [];
  const source = answers && typeof answers === "object" ? answers : {};
  const used = new Set(fields.map((field) => field.id));
  const rows: FeedbackAnswerRow[] = fields.map((field) => ({
    id: field.id,
    label: field.label,
    field,
    value: source[field.id],
  }));
  for (const [id, value] of Object.entries(source)) {
    if (!used.has(id)) rows.push({ id, label: id, value });
  }
  return rows;
};

export const ratingFromAnswers = (fields: FeedbackField[], answers: Record<string, unknown>) => {
  for (const field of fields) {
    if (field.type === "stars" || field.type === "nps") {
      const value = Number(answers[field.id]);
      if (Number.isFinite(value)) return value;
    }
  }
  return null;
};
