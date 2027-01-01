import {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from "react";
import {createPortal} from "react-dom";
import {useTranslation} from "react-i18next";
import {useLocation} from "react-router";
import {useAtom} from "jotai";
import {useDB} from "@/api/db/db.ts";
import {appPage} from "@/store/jotai.ts";
import {useAllowedModules} from "@/hooks/useAllowedModules.ts";
import {Button} from "@/components/common/input/button.tsx";
import {DeleteConfirm} from "@/components/common/table/delete.confirm.tsx";
import {Textarea} from "@/components/common/input/textarea.tsx";
import {AiMarkdown} from "@/components/reports/ai/ai.markdown.tsx";
import type {OpenAIChatMessage} from "@/lib/openai.service.ts";
import {SessionAuthError} from "@/lib/session.ts";
import {cn} from "@/lib/utils.ts";
import {
  resumeAiAssistantAgent,
  runAiAssistantAgent,
  type AssistantAgentResult,
  type AssistantDbClient,
} from "@/lib/ai/assistant-agent.ts";
import {commitWriteProposal} from "@/lib/ai/write-executor.ts";
import type {WriteProposal} from "@/lib/ai/tools/write-tools.ts";
import {WriteProposalPreview} from "@/components/ai-assistant/write-proposal-preview.tsx";
import {AssistantExamplesPanel} from "@/components/ai-assistant/assistant-examples-panel.tsx";
import {
  AssistantCleansePanel,
  downloadCleanseCsv,
  type CleanseResultPayload,
} from "@/components/ai-assistant/assistant-cleanse-panel.tsx";
import {AssistantSettingsModal} from "@/components/ai-assistant/assistant-settings-modal.tsx";
import {
  formatAnalyzeUserMessage,
  type AssistantFilePreview,
} from "@/lib/ai/assistant-file-preview.ts";
import {AI_ASSISTANT_NAME} from "@/lib/ai/assistant-config.ts";
import type {AssistantPersonaId} from "@/lib/ai/assistant-personas.ts";
import {
  loadAssistantPreferences,
  saveAssistantPreferences,
} from "@/lib/ai/assistant-preferences.ts";
import {isAssistantWidgetPath} from "@/lib/ai/assistant-widget-visibility.ts";
import {
  applyAssistantDock,
  assistantDockMode,
  ASSISTANT_DOCK_FULLSCREEN_MAX_WIDTH,
} from "@/lib/ai/assistant-dock.ts";
import {
  downloadConversationExcel,
  exportAssistantElementAsPdf,
} from "@/lib/ai/assistant-export.ts";
import {AssistantAnswerActions} from "@/components/ai-assistant/assistant-answer-actions.tsx";
import {DropdownItem} from "@/components/common/react-aria/dropdown.tsx";
import {Button as AriaButton, Menu, MenuTrigger, Popover} from "react-aria-components";
import {useMediaQuery} from "react-responsive";
import {toast} from "sonner";
import {buildAssistantContextHistory} from "@/lib/ai/assistant-conversation-context.ts";
import {LOGIN} from "@/routes/posr.ts";
import {AiQuotaError} from "@/lib/openai.service.ts";
import {
  clearAssistantConversation,
  loadAssistantConversation,
  saveAssistantConversation,
  type AssistantDisplayEntry,
} from "@/lib/ai/assistant-conversation.storage.ts";
import {
  formatAssistantUserContext,
  resolveAssistantUserContext,
} from "@/lib/ai/assistant-user-context.ts";
import {
  collectProposalPromptChecks,
  runAutomationPrompt,
} from "@/lib/notifications/run-prompt.ts";
import type {ImportDbLike} from "@/lib/data-import/types.ts";
import {useSecurity} from "@/hooks/useSecurity.ts";
import {getAccessRuleChildLabel} from "@/lib/access.rules.i18n.ts";
import {WRITE_TOOL_PERMISSION_MODULES} from "@/lib/ai/tools/write-permissions.ts";
import {
  ArrowsInIcon,
  ArrowsOutIcon,
  DownloadSimpleIcon,
  GearIcon,
  PushPinIcon,
  PushPinSlashIcon,
  QuestionIcon,
  RobotIcon,
  SpinnerGapIcon,
  XIcon,
} from "@phosphor-icons/react";
import {AppIcon} from "@/components/common/icons/app-icon.tsx";

const EXPANDED_STORAGE_KEY = "ai-assistant-expanded";
const AUTO_EXPAND_MIN_LENGTH = 800;
const COMPLETION_PULSE_MS = 1400;
const TOOLBAR_ASSISTANT_SLOT_ID = "app-toolbar-assistant-slot";

type PendingProposal = {
  proposal: WriteProposal;
  toolCallId: string;
};

const loadExpandedPreference = (): boolean => {
  try {
    return localStorage.getItem(EXPANDED_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
};

const shouldAutoExpand = (content: string): boolean =>
  content.includes("|") || content.length > AUTO_EXPAND_MIN_LENGTH;

/**
 * Global AI assistant — mounted once in app.tsx. Trigger lives in the app
 * toolbar (between unit converter and sync indicator) when that bar is present;
 * otherwise falls back to a floating button. Same reporting persona / write
 * tools as Reports > AI Report.
 */
export function AiAssistantWidget() {
  const {t, i18n} = useTranslation(["admin", "common", "toast"]);
  const location = useLocation();
  const [{user}] = useAtom(appPage);
  const db = useDB() as unknown as AssistantDbClient;
  const {protectAction} = useSecurity();

  const visible = useMemo(() => {
    if (!user?.id) return false;
    if (location.pathname === LOGIN) return false;
    return isAssistantWidgetPath(location.pathname);
  }, [user?.id, location.pathname]);

  const [toolbarSlot, setToolbarSlot] = useState<HTMLElement | null>(null);
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [prefsReady, setPrefsReady] = useState(false);
  const [expanded, setExpanded] = useState(loadExpandedPreference);
  const [exporting, setExporting] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [entries, setEntries] = useState<AssistantDisplayEntry[]>([]);
  const [history, setHistory] = useState<OpenAIChatMessage[]>([]);
  const [pending, setPending] = useState<PendingProposal | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [completionPulse, setCompletionPulse] = useState(false);
  const [showExamples, setShowExamples] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [analyzePreview, setAnalyzePreview] = useState<AssistantFilePreview | null>(null);
  const [personaId, setPersonaId] = useState<AssistantPersonaId>("analyst");
  const [deepResearch, setDeepResearch] = useState(false);
  const [promptCheckNeeded, setPromptCheckNeeded] = useState(false);
  const [promptCheckRunning, setPromptCheckRunning] = useState(false);
  const [promptCheckPassed, setPromptCheckPassed] = useState(false);
  const [promptCheckPreview, setPromptCheckPreview] = useState("");
  const [promptCheckError, setPromptCheckError] = useState<string | null>(null);

  const assistantName = AI_ASSISTANT_NAME;

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const answerNodesRef = useRef<Record<number, HTMLDivElement | null>>({});
  const exportTriggerRef = useRef<HTMLButtonElement>(null);
  const exportPopoverRef = useRef<HTMLDivElement>(null);
  const isSmallScreen = useMediaQuery({maxWidth: ASSISTANT_DOCK_FULLSCREEN_MAX_WIDTH});
  const wasLoadingRef = useRef(false);
  const completionPulseTimerRef = useRef<number | null>(null);

  const userId = user?.id ? String(user.id) : null;
  const writeContext = user ? {userId: String(user.id), user: {id: String(user.id)}} : undefined;
  const allowedModules = useAllowedModules(user);
  const dbRef = useRef(db);
  dbRef.current = db;
  const modulesRef = useRef(allowedModules);
  modulesRef.current = allowedModules;

  useEffect(() => {
    if (!userId) {
      setEntries([]);
      setHistory([]);
      setHydrated(false);
      setPinned(false);
      setPrefsReady(false);
      return;
    }

    setPrefsReady(false);
    const prefs = loadAssistantPreferences(userId);
    setPersonaId(prefs.personaId);
    setDeepResearch(prefs.deepResearch);
    setPinned(prefs.pinned);
    if (prefs.pinned) setOpen(true);
    setPrefsReady(true);

    let cancelled = false;
    setHydrated(false);

    void loadAssistantConversation(userId).then(snapshot => {
      if (cancelled) return;
      if (snapshot) {
        setEntries(snapshot.entries);
        setHistory([]);
      } else {
        setEntries([]);
        setHistory([]);
      }
      setHydrated(true);
    });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    if (!userId || !prefsReady) return;
    saveAssistantPreferences(userId, {personaId, deepResearch, pinned});
  }, [userId, prefsReady, personaId, deepResearch, pinned]);

  useEffect(() => {
    if (!userId || !hydrated) return;

    const timer = window.setTimeout(() => {
      void saveAssistantConversation(userId, {entries, history: []});
    }, 250);

    return () => window.clearTimeout(timer);
  }, [userId, hydrated, entries]);

  useEffect(() => {
    if (!visible) {
      setOpen(false);
      return;
    }
    if (pinned) setOpen(true);
  }, [visible, pinned]);

  useEffect(() => {
    const mode = assistantDockMode(pinned, open && visible, expanded, isSmallScreen);
    applyAssistantDock(mode);
    return () => applyAssistantDock(null);
  }, [pinned, open, visible, expanded, isSmallScreen]);

  useLayoutEffect(() => {
    if (!visible) {
      setToolbarSlot(null);
      return;
    }
    const syncSlot = () => {
      setToolbarSlot(document.getElementById(TOOLBAR_ASSISTANT_SLOT_ID));
    };
    syncSlot();
    // AppToolbar toggles `data-app-toolbar` when it mounts/unmounts (e.g. report detail pages).
    const observer = new MutationObserver(syncSlot);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-app-toolbar"],
    });
    return () => observer.disconnect();
  }, [visible, location.pathname]);

  useEffect(() => {
    try {
      localStorage.setItem(EXPANDED_STORAGE_KEY, String(expanded));
    } catch {
      // ignore storage errors
    }
  }, [expanded]);

  const toggleExpanded = useCallback(() => {
    setExpanded(prev => !prev);
  }, []);

  const closePanel = useCallback(() => {
    setOpen(false);
    setPinned(false);
  }, []);

  const togglePinned = useCallback(() => {
    setPinned(prev => {
      const next = !prev;
      if (next) setOpen(true);
      return next;
    });
  }, []);

  useEffect(() => {
    if (!open) setExportMenuOpen(false);
  }, [open]);

  useEffect(() => {
    if (!exportMenuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (exportTriggerRef.current?.contains(target)) return;
      if (exportPopoverRef.current?.contains(target)) return;
      setExportMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [exportMenuOpen]);

  const scrollToLatest = useCallback((behavior: ScrollBehavior = "smooth") => {
    window.requestAnimationFrame(() => {
      const container = scrollContainerRef.current;
      const anchor = messagesEndRef.current;
      if (!container || !anchor) return;

      anchor.scrollIntoView({behavior, block: "end"});
      container.scrollTop = container.scrollHeight;
    });
  }, []);

  const signalCompletion = useCallback(() => {
    setCompletionPulse(true);
    if (completionPulseTimerRef.current !== null) {
      window.clearTimeout(completionPulseTimerRef.current);
    }
    completionPulseTimerRef.current = window.setTimeout(() => {
      setCompletionPulse(false);
      completionPulseTimerRef.current = null;
    }, COMPLETION_PULSE_MS);
    scrollToLatest("smooth");
  }, [scrollToLatest]);

  useEffect(() => {
    return () => {
      if (completionPulseTimerRef.current !== null) {
        window.clearTimeout(completionPulseTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    scrollToLatest(entries.length > 0 || loading ? "smooth" : "auto");
  }, [entries, pending, error, loading, scrollToLatest]);

  useEffect(() => {
    if (wasLoadingRef.current && !loading) {
      signalCompletion();
    }
    wasLoadingRef.current = loading;
  }, [loading, signalCompletion]);

  const handleSelectExamplePrompt = useCallback((example: string) => {
    setPrompt(example);
    setShowExamples(false);
  }, []);

  const handleClearConversation = useCallback(() => {
    if (!userId || loading) return;
    if (!entries.length && !history.length) return;

    setEntries([]);
    setHistory([]);
    setPending(null);
    setError(null);
    setAnalyzePreview(null);
    void clearAssistantConversation(userId);
  }, [entries.length, history.length, loading, userId]);

  const applyResult = useCallback((result: AssistantAgentResult) => {
    if (result.type === "answer") {
      setHistory([]);
      if (shouldAutoExpand(result.answer)) {
        setExpanded(true);
      }
      setEntries(prev => [...prev, {role: "assistant", content: result.answer}]);
      setPending(null);
    } else {
      setHistory(result.messages);
      setPending({proposal: result.proposal, toolCallId: result.toolCallId});
      setExpanded(true);
      setEntries(prev => [
        ...prev,
        {
          role: "assistant",
          content: t("common:aiAssistant.reviewPrompt", {
            count: result.proposal.records.length,
            entity: result.proposal.entityLabel.toLowerCase(),
            defaultValue: `I've prepared ${result.proposal.records.length} ${result.proposal.entityLabel.toLowerCase()} change(s) for you to review below.`,
          }),
        },
      ]);
    }
  }, [t]);

  const handleSubmit = async () => {
    const trimmed = prompt.trim();
    if (!trimmed || loading) return;

    const modelPrompt = analyzePreview
      ? formatAnalyzeUserMessage(trimmed, analyzePreview)
      : trimmed;
    const userImageUrls = analyzePreview?.imageUrls ?? [];
    const displayContent = analyzePreview
      ? t("common:aiAssistant.analyzeUserLabel", {
        file: analyzePreview.fileName,
        question: trimmed,
        defaultValue: "[File: {{file}}]\n{{question}}",
      })
      : trimmed;

    // History stores text only — never persist large vision data URLs.
    const conversationHistory = buildAssistantContextHistory([
      ...entries,
      {role: "user", content: modelPrompt},
    ]);

    setEntries(prev => [...prev, {role: "user", content: displayContent}]);
    setPrompt("");
    setAnalyzePreview(null);
    setLoading(true);
    setError(null);

    try {
      const userContext = await resolveAssistantUserContext(db, user);
      const userContextBlock = formatAssistantUserContext(userContext);
      const result = await runAiAssistantAgent(db, t, modelPrompt, {
        allowedModules,
        writeContext,
        language: i18n.language,
        pathname: location.pathname,
        conversationHistory,
        userImageUrls: userImageUrls.length ? userImageUrls : undefined,
        personaId,
        deepResearch,
        userContextBlock,
      });
      applyResult(result);
    } catch (err) {
      if (err instanceof SessionAuthError) {
        setError(t("common:aiAssistant.sessionExpired"));
      } else if (err instanceof AiQuotaError) {
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : String(err));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCleansed = useCallback((result: CleanseResultPayload) => {
    setError(null);
    setExpanded(true);
    setEntries(prev => [
      ...prev,
      {
        role: "assistant",
        content: result.summaryMarkdown,
        cleanseDownload: {
          fileName: result.downloadName,
          csv: result.csv,
        },
      },
    ]);
  }, []);

  const pendingProposalId = pending?.proposal.proposalId ?? null;

  useEffect(() => {
    if (!pendingProposalId || !pending) {
      setPromptCheckNeeded(false);
      setPromptCheckRunning(false);
      setPromptCheckPassed(false);
      setPromptCheckPreview("");
      setPromptCheckError(null);
      return;
    }

    let cancelled = false;
    setPromptCheckRunning(true);
    setPromptCheckPassed(false);
    setPromptCheckPreview("");
    setPromptCheckError(null);

    void (async () => {
      try {
        const targets = await collectProposalPromptChecks(
          dbRef.current as unknown as ImportDbLike,
          pending.proposal,
        );
        if (cancelled) return;
        if (!targets.length) {
          setPromptCheckNeeded(false);
          setPromptCheckPassed(true);
          return;
        }
        setPromptCheckNeeded(true);
        const previews: string[] = [];
        for (const target of targets) {
          const preview = await runAutomationPrompt(
            dbRef.current,
            target.prompt,
            {
              allowedModules: modulesRef.current,
              language: i18n.language,
              t,
              includeWrite: target.action === "propose_write",
            },
          );
          previews.push(targets.length > 1 ? `${target.label}\n${preview}` : preview);
        }
        if (cancelled) return;
        setPromptCheckPreview(previews.join("\n\n"));
        setPromptCheckPassed(true);
      } catch (err) {
        if (cancelled) return;
        setPromptCheckNeeded(true);
        setPromptCheckPassed(false);
        setPromptCheckError(err instanceof Error ? err.message : String(err));
      } finally {
        if (!cancelled) setPromptCheckRunning(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [pendingProposalId]);

  const applyConfirmedProposal = async () => {
    if (!pending || loading) return;
    if (promptCheckNeeded && (!promptCheckPassed || promptCheckRunning)) return;

    const {proposal, toolCallId} = pending;
    setPending(null);
    setLoading(true);
    setError(null);

    try {
      const summary = await commitWriteProposal(db, t, proposal, {
        context: writeContext,
      });
      setEntries(prev => [
        ...prev,
        {
          role: "system",
          content: t("common:aiAssistant.applied", {
            imported: summary.imported,
            failed: summary.failed,
            skipped: summary.skipped,
            defaultValue: `Applied: ${summary.imported} created/updated, ${summary.failed} failed, ${summary.skipped} skipped.`,
          }),
        },
      ]);
      const result = await resumeAiAssistantAgent(
        db, t, history, toolCallId, {confirmed: true, summary}, {
          allowedModules,
          writeContext,
          language: i18n.language,
          pathname: location.pathname,
          personaId,
          deepResearch,
        },
      );
      applyResult(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(message);
      try {
        const result = await resumeAiAssistantAgent(
          db, t, history, toolCallId, {confirmed: false, error: message}, {
            allowedModules,
            writeContext,
            language: i18n.language,
            pathname: location.pathname,
            personaId,
            deepResearch,
          },
        );
        applyResult(result);
      } catch {
        // applied message already shown if commit succeeded; ignore resume failure
      }
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!pending || loading) return;
    if (promptCheckNeeded && (!promptCheckPassed || promptCheckRunning)) return;

    const gated = pending.proposal.configId === "printers"
      || pending.proposal.configId === "automation_rules";
    const module = WRITE_TOOL_PERMISSION_MODULES[pending.proposal.toolName];
    if (gated && module) {
      await protectAction(() => {
        void applyConfirmedProposal();
      }, {
        module,
        description: getAccessRuleChildLabel(module),
      });
      return;
    }

    await applyConfirmedProposal();
  };

  const handleCancel = async () => {
    if (!pending || loading) return;

    const {toolCallId} = pending;
    setPending(null);
    setLoading(true);
    setError(null);

    try {
      const result = await resumeAiAssistantAgent(
        db, t, history, toolCallId,
        {confirmed: false, error: t("common:aiAssistant.cancelled")},
        {
          allowedModules,
          writeContext,
          language: i18n.language,
          pathname: location.pathname,
          personaId,
          deepResearch,
        },
      );
      applyResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  const confirmDisabled =
    loading
    || promptCheckRunning
    || (promptCheckNeeded && !promptCheckPassed)
    || (pending?.proposal.hasBlockingErrors
      && pending.proposal.records.every(r => r.issues.some(i => i.severity === "error")));

  const canExportConversation = hydrated && !loading && entries.length > 0 && !exporting;
  const exportSlug = assistantName.toLowerCase().replace(/\s+/g, "-");

  const handleExportConversationPdf = useCallback(async () => {
    if (!canExportConversation) return;
    setExporting(true);
    try {
      await exportAssistantElementAsPdf(
        scrollContainerRef.current,
        `${exportSlug}-conversation.pdf`,
      );
    } catch {
      toast.error(t("common:aiAssistant.exportFailed"));
    } finally {
      setExporting(false);
    }
  }, [canExportConversation, exportSlug, t]);

  const handleExportConversationExcel = useCallback(async () => {
    if (!canExportConversation) return;
    setExporting(true);
    try {
      await downloadConversationExcel(entries, `${exportSlug}-conversation.xlsx`);
    } catch {
      toast.error(t("common:aiAssistant.exportFailed"));
    } finally {
      setExporting(false);
    }
  }, [canExportConversation, entries, exportSlug, t]);

  if (!visible) {
    return null;
  }

  const openLabel = t("common:aiAssistant.open", {name: assistantName});
  const inToolbar = !!toolbarSlot;
  const docked = pinned && open;
  const dockFullscreen = docked && isSmallScreen;

  const triggerButton = (
    <button
      type="button"
      onClick={() => {
        if (open) {
          closePanel();
          return;
        }
        setOpen(true);
      }}
      title={openLabel}
      aria-label={openLabel}
      aria-expanded={open}
      data-testid="ai-assistant-toolbar-open"
      className={cn(
        inToolbar
          ? "flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-foreground hover:bg-surface"
          : "fixed bottom-[calc(1.25rem_+_var(--app-toolbar-h))] right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full border-2 border-warning bg-neutral-900 text-warning shadow-lg transition-colors hover:bg-neutral-800",
        inToolbar && open && "bg-surface text-warning-600",
        inToolbar && loading && "animate-pulse",
      )}
    >
      <AppIcon icon={loading ? SpinnerGapIcon : RobotIcon}
               className={cn(inToolbar ? "text-sm text-muted" : undefined, (loading ? "animate-spin" : undefined))}/>
      {/*{inToolbar && (*/}
      {/*  <span className="hidden sm:inline">*/}
      {/*{t("common:aiAssistant.title", {name: assistantName})}*/}
      {/*</span>*/}
      {/*)}*/}
    </button>
  );

  const panel = open ? (
    <div
      className={cn(
        "z-40 flex flex-col border border-border bg-surface-elevated transition-all duration-200",
        docked
          ? cn(
            "fixed top-0 z-40 h-[calc(100vh_-_var(--app-toolbar-h))] rounded-none border-y-0 shadow-none",
            dockFullscreen
              ? "inset-x-0 w-full border-x-0"
              : "end-0 w-[var(--assistant-dock-w)] border-s",
          )
          : cn(
            "rounded-lg shadow-2xl",
            inToolbar
              ? "absolute bottom-full right-0 mb-2"
              : "fixed bottom-[calc(1.25rem_+_var(--app-toolbar-h))] right-5",
            expanded
              ? "h-[min(42rem,85vh)] w-[min(56rem,92vw)]"
              : "h-[32rem] w-96",
          ),
      )}
      data-testid="ai-assistant-panel"
      data-assistant-docked={docked ? "true" : "false"}
    >
      <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
        <span className="min-w-0 truncate text-sm font-semibold">
          {t("common:aiAssistant.title", {name: assistantName})}
        </span>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowSettings(true)}
            aria-label={t("common:aiAssistant.settingsTitle", {defaultValue: "Assistant settings"})}
            title={t("common:aiAssistant.settingsTitle", {defaultValue: "Assistant settings"})}
            className={cn(
              "text-muted hover:text-foreground"
            )}
          >
            <GearIcon/>
          </button>
          <button
            type="button"
            onClick={() => setShowExamples(prev => !prev)}
            aria-label={t("common:aiAssistant.examplesTitle")}
            title={t("common:aiAssistant.examplesTitle")}
            className={cn(
              "text-muted hover:text-foreground",
              showExamples && "text-warning-600",
            )}
          >
            <QuestionIcon/>
          </button>
          <button
            type="button"
            onClick={togglePinned}
            aria-pressed={pinned}
            aria-label={pinned ? t("common:aiAssistant.unpin") : t("common:aiAssistant.pin")}
            title={pinned ? t("common:aiAssistant.unpin") : t("common:aiAssistant.pin")}
            data-testid="ai-assistant-pin"
            className={cn(
              "text-muted hover:text-foreground",
              pinned && "text-warning-600",
            )}
          >
            <AppIcon icon={pinned ? PushPinSlashIcon : PushPinIcon}/>
          </button>
          <MenuTrigger isOpen={exportMenuOpen} onOpenChange={setExportMenuOpen}>
            <AriaButton
              ref={exportTriggerRef}
              aria-label={t("common:aiAssistant.exportConversation")}
              data-testid="ai-assistant-export-conversation"
              isDisabled={!canExportConversation}
              className={cn(
                "text-muted hover:text-foreground outline-none",
                !canExportConversation && "cursor-not-allowed opacity-50",
              )}
            >
              <DownloadSimpleIcon/>
            </AriaButton>
            <Popover
              ref={exportPopoverRef}
              isNonModal
              className="overlay-popover z-[10000] bg-surface-elevated text-foreground p-1 shadow-xl rounded-lg border border-border"
            >
              <Menu aria-label={t("common:aiAssistant.exportConversation")}>
                <DropdownItem
                  onAction={() => void handleExportConversationPdf()}
                  isDisabled={!canExportConversation}
                >
                  {t("common:aiAssistant.exportConversationPdf")}
                </DropdownItem>
                <DropdownItem
                  onAction={() => void handleExportConversationExcel()}
                  isDisabled={!canExportConversation}
                >
                  {t("common:aiAssistant.exportConversationExcel")}
                </DropdownItem>
              </Menu>
            </Popover>
          </MenuTrigger>
          <DeleteConfirm
            title={t("common:aiAssistant.clear")}
            message={t("common:aiAssistant.clearConfirm")}
            onConfirm={handleClearConversation}
          >
            <Button
              variant="danger"
              size="sm"
              disabled={loading || !hydrated || (!entries.length && !history.length)}
              className="!min-w-0"
              flat
            >
              {t("common:aiAssistant.clear")}
            </Button>
          </DeleteConfirm>
          <button
            type="button"
            onClick={toggleExpanded}
            aria-label={expanded ? t("common:aiAssistant.collapse") : t("common:aiAssistant.expand")}
            title={expanded ? t("common:aiAssistant.collapse") : t("common:aiAssistant.expand")}
          >
            <AppIcon icon={expanded ? ArrowsInIcon : ArrowsOutIcon}/>
          </button>
          <button type="button" onClick={closePanel} aria-label={t("common:close")}>
            <XIcon/>
          </button>
        </div>
      </div>

      {showExamples && (
        <AssistantExamplesPanel
          onClose={() => setShowExamples(false)}
          onSelectPrompt={handleSelectExamplePrompt}
        />
      )}

      <div ref={scrollContainerRef} className="flex-1 space-y-2 overflow-y-auto px-3 py-2 scroll-smooth">
        {entries.map((entry, i) => {
          const isLatestCompletion =
            completionPulse
            && i === entries.length - 1
            && entry.role !== "user";

          return (
            <div
              key={i}
              className={cn("text-sm", entry.role === "user" ? "text-right" : "text-left")}
            >
              <div
                ref={el => {
                  if (entry.role === "assistant") answerNodesRef.current[i] = el;
                }}
                className={cn(
                  "rounded-md px-2 py-1 transition-shadow duration-700",
                  entry.role === "user"
                    ? "inline-block bg-primary text-surface-elevated rounded-br-none"
                    : entry.role === "system"
                      ? "inline-block border border-warning/40 bg-warning/10 text-foreground italic"
                      : "block w-full max-w-full border border-border bg-surface text-foreground",
                  isLatestCompletion && "ring-2 ring-warning-400/70 shadow-md",
                )}
              >
                {entry.role === "user" ? (
                  entry.content
                ) : entry.role === "system" ? (
                  entry.content
                ) : (
                  <div className="space-y-2">
                    <AiMarkdown compact>{entry.content}</AiMarkdown>
                    {entry.cleanseDownload?.csv && (
                      <div className="flex justify-end" data-export-hide="">
                        <Button
                          type="button"
                          size="sm"
                          flat
                          icon={DownloadSimpleIcon}
                          onClick={() =>
                            downloadCleanseCsv(
                              entry.cleanseDownload!.csv,
                              entry.cleanseDownload!.fileName,
                            )
                          }
                        >
                          {t("common:aiAssistant.cleanseDownload", {
                            defaultValue: "Download corrected CSV",
                          })}
                        </Button>
                      </div>
                    )}
                    <AssistantAnswerActions
                      content={entry.content}
                      filenameBase={`${exportSlug}-answer-${i + 1}`}
                      getElement={() => answerNodesRef.current[i] ?? null}
                    />
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {loading && (
          <div
            className="flex items-center gap-2 rounded-md border border-border bg-surface px-2 py-2 text-xs text-muted"
            aria-live="polite"
            aria-busy="true"
          >
            <SpinnerGapIcon className={cn("text-warning", "animate-spin")}/>
            <span>{t("common:aiAssistant.working", {name: assistantName})}</span>
          </div>
        )}

        {pending && (
          <div className="space-y-2 rounded-md border border-warning/40 bg-warning/10 p-2">
            <div className="text-xs font-semibold text-foreground">
              {t("common:aiAssistant.reviewTitle")}
            </div>
            <WriteProposalPreview proposal={pending.proposal}/>
            {promptCheckNeeded && (
              <div className="rounded-md border border-border bg-surface p-2 text-xs">
                <div className="mb-1 font-semibold text-foreground">
                  {t("admin:automationRules.promptPreview")}
                </div>
                {promptCheckRunning ? (
                  <div className="text-muted">{t("admin:automationRules.checkingPrompt")}</div>
                ) : promptCheckError ? (
                  <div className="text-danger-600">{promptCheckError}</div>
                ) : (
                  <AiMarkdown compact>{promptCheckPreview}</AiMarkdown>
                )}
              </div>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="secondary" size="sm" onClick={handleCancel} disabled={loading}>
                {t("common:cancel")}
              </Button>
              <Button
                variant="primary"
                filled
                size="sm"
                onClick={handleConfirm}
                disabled={confirmDisabled}
              >
                {t("common:aiAssistant.confirm")}
              </Button>
            </div>
          </div>
        )}

        {error && <div className="text-xs text-danger-600">{error}</div>}
        <div ref={messagesEndRef} className="h-1 shrink-0" aria-hidden="true"/>
      </div>

      <AssistantCleansePanel
        db={db}
        allowedModules={allowedModules}
        pathname={location.pathname}
        disabled={loading || !!pending}
        analyzePreview={analyzePreview}
        onAnalyzeReady={setAnalyzePreview}
        onCleansed={handleCleansed}
        onError={message => setError(message || null)}
      />

      <div className="flex items-end gap-2 border-t border-border p-2">
        <div className="flex-1">
          <Textarea
            value={prompt}
            onChange={(e: any) => setPrompt(e.target.value)}
            onKeyDown={(e: any) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            placeholder={t("common:aiAssistant.placeholder")}
            rows={2}
            disabled={loading || !!pending}
            className="w-full"
            enableKeyboard={false}
          />
        </div>
        <Button
          variant="primary"
          filled
          size="sm"
          onClick={handleSubmit}
          disabled={loading || !!pending || !prompt.trim()}
        >
          {loading ? <SpinnerGapIcon className="animate-spin"/> : t("common:send")}
        </Button>
      </div>

      <AssistantSettingsModal
        open={showSettings}
        onClose={() => setShowSettings(false)}
        disabled={loading || !!pending}
        personaId={personaId}
        onPersonaChange={setPersonaId}
        deepResearch={deepResearch}
        onDeepResearchChange={setDeepResearch}
      />
    </div>
  ) : null;

  const trigger = toolbarSlot ? createPortal(triggerButton, toolbarSlot) : triggerButton;
  const floatingPanel = !docked && panel
    ? (toolbarSlot ? createPortal(panel, toolbarSlot) : panel)
    : null;
  const dockedPanel = docked && panel ? createPortal(panel, document.body) : null;

  return (
    <>
      {trigger}
      {floatingPanel}
      {dockedPanel}
    </>
  );
}
