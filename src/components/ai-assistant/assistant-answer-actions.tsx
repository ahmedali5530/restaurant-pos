import {useState} from "react";
import {useTranslation} from "react-i18next";
import {toast} from "sonner";
import { CopyIcon, FilePdfIcon, ImageIcon } from "@phosphor-icons/react";
import {
  copyAssistantText,
  exportAssistantElementAsImage,
  exportAssistantElementAsPdf,
} from "@/lib/ai/assistant-export.ts";

type Props = {
  content: string;
  filenameBase: string;
  getElement: () => HTMLElement | null;
};

export function AssistantAnswerActions({content, filenameBase, getElement}: Props) {
  const {t} = useTranslation(["common"]);
  const [busy, setBusy] = useState(false);

  const run = async (work: () => Promise<void>, errorKey: string, errorDefault: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await work();
    } catch {
      toast.error(t(errorKey, {defaultValue: errorDefault}));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-1 flex items-center justify-end gap-1" data-export-hide="">
      <button
        type="button"
        disabled={busy}
        title={t("common:aiAssistant.copyAnswer")}
        aria-label={t("common:aiAssistant.copyAnswer")}
        className="flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-surface-elevated hover:text-foreground disabled:opacity-50"
        onClick={() =>
          void run(
            async () => {
              await copyAssistantText(content);
              toast.success(t("common:aiAssistant.copied"));
            },
            "common:aiAssistant.copyFailed",
            "Could not copy the answer",
          )
        }
      >
        <CopyIcon />
      </button>
      <button
        type="button"
        disabled={busy}
        title={t("common:aiAssistant.exportImage")}
        aria-label={t("common:aiAssistant.exportImage")}
        className="flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-surface-elevated hover:text-foreground disabled:opacity-50"
        onClick={() =>
          void run(
            () => exportAssistantElementAsImage(getElement(), `${filenameBase}.png`),
            "common:aiAssistant.exportFailed",
            "Could not export the answer",
          )
        }
      >
        <ImageIcon />
      </button>
      <button
        type="button"
        disabled={busy}
        title={t("common:aiAssistant.exportPdf")}
        aria-label={t("common:aiAssistant.exportPdf")}
        className="flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-surface-elevated hover:text-foreground disabled:opacity-50"
        onClick={() =>
          void run(
            () => exportAssistantElementAsPdf(getElement(), `${filenameBase}.pdf`),
            "common:aiAssistant.exportFailed",
            "Could not export the answer",
          )
        }
      >
        <FilePdfIcon />
      </button>
    </div>
  );
}
