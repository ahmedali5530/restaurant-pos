import type {AssistantDbClient} from "@/lib/ai/assistant-agent.ts";
import {runAiAssistantAgent} from "@/lib/ai/assistant-agent.ts";
import type {TFunc, WriteProposal} from "@/lib/ai/tools/write-tools.ts";
import type {ImportDbLike} from "@/lib/data-import/types.ts";
import {Tables} from "@/api/db/tables.ts";
import {normalizeModules} from "@/lib/access.rules.ts";
import i18n from "@/lib/i18n.ts";
import {toRecordId} from "@/lib/utils.ts";

export const AUTOMATION_PROMPT_ACTION = "run_prompt";
export const AUTOMATION_WRITE_ACTION = "propose_write";

export function isAutomationPromptAction(action: string): boolean {
  const value = String(action ?? "").trim();
  return value === AUTOMATION_PROMPT_ACTION || value === AUTOMATION_WRITE_ACTION;
}

export function canUseAutomationPrompt(modules: string[]): boolean {
  const normalized = normalizeModules(modules);
  return normalized.includes("admin")
    || normalized.includes("reports")
    || normalized.includes("reports.ai")
    || normalized.some((module) => module.startsWith("reports."));
}

const defaultT: TFunc = (key, options) => String(i18n.t(key, options));

export async function runAutomationPrompt(
  db: AssistantDbClient,
  prompt: string,
  options: {
    allowedModules: string[];
    language?: string;
    t?: TFunc;
    includeWrite?: boolean;
  },
): Promise<string> {
  const trimmed = String(prompt ?? "").trim();
  const t = options.t ?? defaultT;
  if (!trimmed) {
    throw new Error(t("admin:automationRules.promptRequired", {
      defaultValue: "Prompt is required for a custom prompt action",
    }));
  }
  if (!canUseAutomationPrompt(options.allowedModules)) {
    throw new Error(t("admin:automationRules.promptAiRequired", {
      defaultValue: "Kashif access is required to check or run a custom prompt",
    }));
  }

  const includeWrite = Boolean(options.includeWrite);
  const result = await runAiAssistantAgent(
    db,
    t,
    [
      trimmed,
      "",
      includeWrite
        ? "This is a write automation check. You may propose writes. Do not claim anything was saved."
        : "This is a scheduled automation report. Answer with the report text only. Do not propose creating, updating, or deleting any records.",
    ].join("\n"),
    {
      allowedModules: options.allowedModules,
      language: options.language ?? i18n.language,
      includeWrite,
    },
  );

  if (result.type === "write_proposal") {
    if (!includeWrite) {
      throw new Error(t("admin:automationRules.promptReadOnly", {
        defaultValue: "Custom automation prompts are read-only and cannot propose changes",
      }));
    }
    return t("admin:automationRules.promptWritePreview", {
      defaultValue: "Proposed {{tool}} with {{count}} record(s). Nothing is saved until a recipient confirms.",
      tool: result.proposal.toolName,
      count: result.proposal.records.length,
    });
  }

  const answer = String(result.answer ?? "").trim();
  if (!answer) {
    throw new Error(t("admin:automationRules.promptEmptyAnswer", {
      defaultValue: "The prompt check returned an empty answer",
    }));
  }
  return answer;
}

const unwrapRows = <T>(result: unknown): T[] => {
  if (Array.isArray(result) && Array.isArray(result[0])) return result[0] as T[];
  return [];
};

export type PromptCheckTarget = {
  label: string;
  prompt: string;
  action: string;
};

export function automationPromptNeedsCheck(options: {
  action: string;
  prompt: string;
  existingAction?: string | null;
  existingPrompt?: string | null;
}): boolean {
  if (!isAutomationPromptAction(String(options.action ?? ""))) {
    return false;
  }
  const prompt = String(options.prompt ?? "").trim();
  const existingPrompt = String(options.existingPrompt ?? "").trim();
  return !(
    prompt
    && isAutomationPromptAction(String(options.existingAction ?? ""))
    && existingPrompt
    && existingPrompt === prompt
  );
}

export async function collectProposalPromptChecks(
  db: ImportDbLike,
  proposal: WriteProposal,
): Promise<PromptCheckTarget[]> {
  if (proposal.configId !== "automation_rules" || proposal.mode === "delete") {
    return [];
  }

  const targets: PromptCheckTarget[] = [];
  for (const record of proposal.records) {
    let action = String(record.values.action ?? "").trim();
    let prompt = String(record.values.prompt ?? "").trim();
    const idRaw = String(record.values.id ?? "").trim();
    const name = String(record.values.name ?? "").trim();
    let existingAction = "";
    let existingPrompt = "";

    if (idRaw || name) {
      const rows = unwrapRows<{action?: string; prompt?: string; name?: string}>(
        await db.query(
          idRaw
            ? `SELECT action, prompt, name FROM $id`
            : `SELECT action, prompt, name FROM ${Tables.automation_rules}
               WHERE deleted_at = none AND string::lowercase(name) = string::lowercase($name)
               LIMIT 1`,
          idRaw
            ? {id: toRecordId(idRaw.includes(":") ? idRaw : `automation_rule:${idRaw}`)}
            : {name},
        ),
      );
      existingAction = String(rows[0]?.action ?? "").trim();
      existingPrompt = String(rows[0]?.prompt ?? "").trim();
      action = action || existingAction;
      prompt = prompt || existingPrompt;
    }

    if (automationPromptNeedsCheck({
      action,
      prompt,
      existingAction: proposal.mode === "create" ? "" : existingAction,
      existingPrompt: proposal.mode === "create" ? "" : existingPrompt,
    })) {
      targets.push({
        label: name || idRaw || action || "run_prompt",
        prompt,
        action,
      });
    }
  }
  return targets;
}
