import { MagicWandIcon } from "@phosphor-icons/react";
import {cn} from "@/lib/utils.ts";

/** Sparkles icon used on AI Import actions. */
export function AiSparklesIcon({className}: {className?: string}) {
  return (
    <MagicWandIcon
      className={cn("w-5 h-5", className)}
      aria-hidden
    />
  );
}
