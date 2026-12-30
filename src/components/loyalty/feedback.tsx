import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import QRCode from "react-qr-code";
import { createColumnHelper } from "@tanstack/react-table";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCopy, faEye, faPlus, faPrint, faRobot } from "@fortawesome/free-solid-svg-icons";
import { Tables } from "@/api/db/tables.ts";
import { useDB } from "@/api/db/db.ts";
import useApi, { SettingsData, UseApiResult } from "@/api/db/use.api.ts";
import type { FeedbackField, FeedbackForm, FeedbackResponse } from "@/api/model/loyalty.ts";
import { TableComponent } from "@/components/common/table/table.tsx";
import { Button } from "@/components/common/input/button.tsx";
import { IconTooltipButton } from "@/components/common/input/icon.tooltip.button.tsx";
import { Input } from "@/components/common/input/input.tsx";
import { Switch } from "@/components/common/input/switch.tsx";
import { ReactSelect } from "@/components/common/input/custom.react.select.tsx";
import { Textarea } from "@/components/common/input/textarea.tsx";
import { Modal } from "@/components/common/react-aria/modal.tsx";
import { toRecordId } from "@/lib/utils.ts";
import { formatDateTime } from "@/lib/datetime.ts";
import { escapePrintHtml, openPrintDocument } from "@/lib/print-window.ts";
import {
  FEEDBACK_FIELD_TYPES,
  feedbackAnswerRows,
  feedbackLink,
  formatFeedbackAnswer,
  newFeedbackField,
  newFeedbackToken,
  normalizeFeedbackFields,
} from "@/lib/loyalty/feedback-form.ts";
import { draftFeedbackFormWithAi } from "@/lib/loyalty/feedback-ai.ts";
import { useSecurity } from "@/hooks/useSecurity.ts";
import { getAccessRuleChildLabel } from "@/lib/access.rules.i18n.ts";

type AnswerRow = { id: string; label: string; answer: string };

const noop = () => undefined;

const useMemoryTable = (rows: AnswerRow[]): UseApiResult<SettingsData<AnswerRow>> => ({
  data: { data: rows, total: rows.length },
  isLoading: false,
  isFetching: false,
  isError: false,
  error: null,
  filters: [],
  handleFilterChange: noop,
  addFilter: noop,
  resetFilters: noop,
  sorts: [],
  handleSortChange: noop,
  page: 0,
  handlePageChange: noop,
  pageSize: Math.max(rows.length, 10),
  handlePageSizeChange: noop,
  selects: [],
  handleSelectsChange: noop,
  splits: [],
  handleSplitsChange: noop,
  fetches: [],
  handleFetchesChange: noop,
  groups: [],
  handleGroupsChange: noop,
  parameters: {},
  handleParameterChange: noop,
  fetchData: noop,
  fetch: noop,
});

export const LoyaltyFeedbackPanel = () => {
  const { t } = useTranslation(["loyalty", "common"]);
  const db = useDB();
  const { protectAction } = useSecurity();
  const responsesHook = useApi<SettingsData<FeedbackResponse>>(Tables.feedback_responses, [], ["created_at desc"], 0, 10, ["form"]);
  const [forms, setForms] = useState<FeedbackForm[]>([]);
  const [editing, setEditing] = useState<FeedbackForm | null>(null);
  const [open, setOpen] = useState(false);
  const [viewing, setViewing] = useState<FeedbackResponse | null>(null);
  const [average, setAverage] = useState<number | null>(null);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const qrRefs = useRef(new Map<string, HTMLDivElement>());
  const responseColumns = createColumnHelper<FeedbackResponse>();
  const answerColumns = createColumnHelper<AnswerRow>();

  const load = async () => {
    const [formRows] = await db.query(`SELECT * FROM ${Tables.feedback_forms} ORDER BY name`);
    const [ratingRows] = await db.query(`SELECT rating FROM ${Tables.feedback_responses}`);
    setForms((Array.isArray(formRows) ? formRows : []).map((row: any) => ({ ...row, fields: normalizeFeedbackFields(row.fields) })));
    const ratings = (Array.isArray(ratingRows) ? ratingRows : []).map((row: any) => Number(row.rating)).filter((value) => Number.isFinite(value));
    setAverage(ratings.length ? Math.round((ratings.reduce((sum, value) => sum + value, 0) / ratings.length) * 10) / 10 : null);
  };

  useEffect(() => {
    void load().catch((error) => toast.error(error instanceof Error ? error.message : String(error)));
  }, []);

  const startCreate = () => {
    protectAction(() => {
      setEditing({
        id: "",
        name: "",
        token: newFeedbackToken(),
        enabled: true,
        fields: [newFeedbackField("stars")],
        thank_you: "",
        google_review_url: "",
        ask_table: true,
        print_on_receipt: false,
      });
      setOpen(true);
    }, { module: "loyalty.feedback.create", description: getAccessRuleChildLabel("loyalty.feedback.create") });
  };

  const save = async () => {
    if (!editing?.name.trim()) {
      toast.error(t("feedback.nameRequired"));
      return;
    }
    const payload = {
      name: editing.name.trim(),
      token: editing.token || newFeedbackToken(),
      enabled: editing.enabled !== false,
      fields: normalizeFeedbackFields(editing.fields),
      thank_you: editing.thank_you || null,
      google_review_url: editing.google_review_url || null,
      ask_table: Boolean(editing.ask_table),
      print_on_receipt: Boolean(editing.print_on_receipt),
    };
    try {
      if (editing.id) {
        await db.merge(toRecordId(editing.id), payload);
      } else {
        await db.create(Tables.feedback_forms, payload);
      }
      toast.success(t("feedback.saved"));
      setOpen(false);
      await load();
      responsesHook.fetchData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    }
  };

  const runAi = async () => {
    if (!aiPrompt.trim() || !editing) return;
    setAiBusy(true);
    try {
      const draft = await draftFeedbackFormWithAi(aiPrompt.trim());
      setEditing({
        ...editing,
        name: draft.name || editing.name,
        thank_you: draft.thank_you || editing.thank_you,
        fields: draft.fields.length ? draft.fields : editing.fields,
      });
      toast.success(t("feedback.aiReady"));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    } finally {
      setAiBusy(false);
    }
  };

  const printForms = (rows: FeedbackForm[]) => {
    const cards = rows.map((form) => {
      const svg = qrRefs.current.get(String(form.id))?.innerHTML ?? "";
      return `<div class="card"><h2>${escapePrintHtml(form.name)}</h2>${svg}<p>${escapePrintHtml(feedbackLink(window.location.origin, form.token))}</p></div>`;
    }).join("");
    openPrintDocument(`<!doctype html><html><head><meta charset="utf-8"><title>Feedback QR</title><style>
      body{font-family:sans-serif;padding:24px} .grid{display:grid;grid-template-columns:1fr 1fr;gap:24px}
      .card{border:1px solid #ddd;border-radius:12px;padding:16px;text-align:center} svg{width:180px;height:180px}
    </style></head><body><div class="grid">${cards}</div><script>window.onload=function(){window.focus();window.print();}</script></body></html>`);
  };

  const formName = (row: FeedbackResponse) => (typeof row.form === "object" ? row.form?.name : String(row.form));
  const answerLabels = { yes: t("feedback.yes"), no: t("feedback.no") };
  const previewAnswer = (row: FeedbackResponse) => {
    const first = feedbackAnswerRows(row.form, row.answers).find((item) => {
      const text = formatFeedbackAnswer(item.field, item.value, { ...answerLabels, empty: "" });
      return Boolean(text);
    });
    if (!first) return "—";
    const text = formatFeedbackAnswer(first.field, first.value, answerLabels);
    return text.length > 80 ? `${text.slice(0, 80)}…` : text;
  };
  const viewingRows: AnswerRow[] = viewing
    ? feedbackAnswerRows(viewing.form, viewing.answers).map((item) => ({
      id: item.id,
      label: item.label,
      answer: formatFeedbackAnswer(item.field, item.value, answerLabels),
    }))
    : [];
  const answersHook = useMemoryTable(viewingRows);

  const columns: any = useMemo(() => [
    responseColumns.accessor("form", {
      header: t("feedback.form"),
      cell: (info) => formName(info.row.original),
    }),
    responseColumns.accessor("rating", {
      header: t("feedback.rating"),
      cell: (info) => info.getValue() ?? "—",
    }),
    responseColumns.accessor("table_number", {
      header: t("feedback.table"),
      cell: (info) => info.getValue() || "—",
    }),
    responseColumns.accessor("id", {
      id: "summary",
      header: t("feedback.summary"),
      enableSorting: false,
      cell: (info) => previewAnswer(info.row.original),
    }),
    responseColumns.accessor("created_at", {
      header: t("feedback.when"),
      cell: (info) => info.getValue() ? formatDateTime(info.getValue() as any) : "—",
    }),
    responseColumns.accessor("id", {
      id: "actions",
      header: t("columns.actions"),
      enableSorting: false,
      cell: (info) => (
        <IconTooltipButton
          label={t("feedback.view")}
          variant="primary"
          data-testid="loyalty-view-feedback"
          onClick={() => setViewing(info.row.original)}
        >
          <FontAwesomeIcon icon={faEye} />
        </IconTooltipButton>
      ),
    }),
  ], [t]);

  const answerTableColumns: any = useMemo(() => [
    answerColumns.accessor("label", { header: t("feedback.fieldLabel") }),
    answerColumns.accessor("answer", {
      header: t("feedback.answer"),
      cell: (info) => <span className="whitespace-pre-wrap">{info.getValue()}</span>,
    }),
  ], [t]);

  return (
    <div className="flex flex-col gap-5" data-testid="loyalty-feedback">
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" icon={faPlus} onClick={startCreate} data-testid="loyalty-add-feedback">
          {t("feedback.add")}
        </Button>
        <Button variant="secondary" icon={faPrint} disabled={!forms.length} onClick={() => printForms(forms)}>
          {t("feedback.printAll")}
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {forms.map((form) => {
          const link = feedbackLink(window.location.origin, form.token);
          return (
            <div key={String(form.id)} className="rounded-lg border border-border p-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <strong>{form.name}</strong>
                <div>
                  <Switch checked={form.enabled !== false} onChange={async (e) => {
                    await db.merge(toRecordId(form.id), { enabled: e.target.checked });
                    await load();
                    responsesHook.fetchData();
                  }} />
                </div>
              </div>
              <div
                className="mx-auto mb-3 w-fit rounded-lg bg-white p-3"
                ref={(el) => {
                  if (el) qrRefs.current.set(String(form.id), el);
                  else qrRefs.current.delete(String(form.id));
                }}
              >
                <QRCode value={link} size={140} />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" icon={faCopy} onClick={() => void navigator.clipboard?.writeText(link).then(() => toast.success(t("feedback.copied")))}>
                  {t("feedback.copy")}
                </Button>
                <Button size="sm" variant="secondary" icon={faPrint} onClick={() => printForms([form])}>{t("feedback.print")}</Button>
                <Button size="sm" variant="primary" onClick={() => {
                  protectAction(() => {
                    setEditing({ ...form, fields: normalizeFeedbackFields(form.fields) });
                    setOpen(true);
                  }, { module: "loyalty.feedback.update", description: getAccessRuleChildLabel("loyalty.feedback.update") });
                }}>{t("common:actions.edit")}</Button>
              </div>
            </div>
          );
        })}
      </div>

      <div>
        <h3 className="mb-2 font-semibold">{t("feedback.responses")} {average != null ? `· ${t("feedback.average", { value: average })}` : ""}</h3>
        <TableComponent
          columns={columns}
          loaderHook={responsesHook}
          loaderLineItems={columns.length}
        />
      </div>

      {viewing && (
        <Modal
          open={Boolean(viewing)}
          onClose={() => setViewing(null)}
          title={t("feedback.responseTitle", { name: formName(viewing) })}
          size="lg"
          testId="loyalty-feedback-detail"
        >
          <dl className="mb-4 grid grid-cols-1 gap-2 text-sm md:grid-cols-3">
            <div>
              <dt className="text-muted">{t("feedback.rating")}</dt>
              <dd className="font-medium">{viewing.rating ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-muted">{t("feedback.table")}</dt>
              <dd className="font-medium">{viewing.table_number || "—"}</dd>
            </div>
            <div>
              <dt className="text-muted">{t("feedback.when")}</dt>
              <dd className="font-medium">{viewing.created_at ? formatDateTime(viewing.created_at) : "—"}</dd>
            </div>
          </dl>
          {viewingRows.length === 0 ? (
            <p className="text-muted">{t("feedback.noAnswers")}</p>
          ) : (
            <TableComponent
              columns={answerTableColumns}
              loaderHook={answersHook}
              loaderLineItems={answerTableColumns.length}
              enableSearch={false}
              enableRefresh={false}
              enablePagination={false}
            />
          )}
        </Modal>
      )}

      {open && editing && (
        <Modal open={open} onClose={() => setOpen(false)} title={editing.id ? t("feedback.update") : t("feedback.create")}>
          <div className="mb-3 grid grid-cols-1 gap-3">
            <div>
              <Input label={t("columns.name")} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            </div>
            <div>
              <Input label={t("feedback.thankYou")} value={editing.thank_you ?? ""} onChange={(e) => setEditing({ ...editing, thank_you: e.target.value })} />
            </div>
            <div>
              <Input label={t("program.googleReview")} value={editing.google_review_url ?? ""} onChange={(e) => setEditing({ ...editing, google_review_url: e.target.value })} />
            </div>
            <div>
              <Switch checked={Boolean(editing.ask_table)} onChange={(e) => setEditing({ ...editing, ask_table: e.target.checked })}>{t("feedback.askTable")}</Switch>
            </div>
            <div>
              <Switch checked={Boolean(editing.print_on_receipt)} onChange={(e) => setEditing({ ...editing, print_on_receipt: e.target.checked })}>{t("feedback.printOnReceipt")}</Switch>
            </div>
            <div>
              <Switch checked={editing.enabled !== false} onChange={(e) => setEditing({ ...editing, enabled: e.target.checked })}>{t("feedback.enabled")}</Switch>
            </div>
          </div>

          <div className="mb-3 rounded-lg border border-border p-3">
            <Textarea label={t("feedback.aiPrompt")} value={aiPrompt} onChange={(e) => setAiPrompt(e.currentTarget.value)} />
            <div className="mt-2">
              <Button variant="secondary" icon={faRobot} isLoading={aiBusy} onClick={() => void runAi()}>{t("feedback.aiBuild")}</Button>
            </div>
          </div>

          <div className="mb-3 flex flex-col gap-3">
            {editing.fields.map((field, index) => (
              <FieldEditor
                key={field.id}
                field={field}
                onChange={(next) => {
                  const fields = [...editing.fields];
                  fields[index] = next;
                  setEditing({ ...editing, fields });
                }}
                onRemove={() => setEditing({ ...editing, fields: editing.fields.filter((row) => row.id !== field.id) })}
              />
            ))}
            <Button variant="secondary" onClick={() => setEditing({ ...editing, fields: [...editing.fields, newFeedbackField("text")] })}>
              {t("feedback.addField")}
            </Button>
          </div>
          <Button variant="primary" filled onClick={() => void save()}>{t("common:actions.save")}</Button>
        </Modal>
      )}
    </div>
  );
};

function FieldEditor({
  field,
  onChange,
  onRemove,
}: {
  field: FeedbackField;
  onChange: (field: FeedbackField) => void;
  onRemove: () => void;
}) {
  const { t } = useTranslation("loyalty");
  return (
    <div className="rounded-lg border border-border p-3">
      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
        <div>
          <Input label={t("feedback.fieldLabel")} value={field.label} onChange={(e) => onChange({ ...field, label: e.target.value })} />
        </div>
        <div>
          <label className="form-label">{t("feedback.fieldType")}</label>
          <ReactSelect
            value={{ label: t(`feedback.types.${field.type}`), value: field.type }}
            onChange={(option) => onChange({ ...field, type: option.value, options: option.value === "single" || option.value === "multi" ? (field.options ?? ["", ""]) : undefined })}
            options={FEEDBACK_FIELD_TYPES.map((value) => ({ label: t(`feedback.types.${value}`), value }))}
          />
        </div>
      </div>
      {(field.type === "single" || field.type === "multi") && (
        <div className="mt-2">
          <Input
            label={t("feedback.options")}
            value={(field.options ?? []).join(", ")}
            onChange={(e) => onChange({ ...field, options: e.target.value.split(",").map((item) => item.trim()) })}
          />
        </div>
      )}
      <div className="mt-2 flex items-center justify-between">
        <div>
          <Switch checked={Boolean(field.required)} onChange={(e) => onChange({ ...field, required: e.target.checked })}>{t("feedback.required")}</Switch>
        </div>
        <Button size="sm" variant="danger" onClick={onRemove}>{t("feedback.removeField")}</Button>
      </div>
    </div>
  );
}

