export const ASSISTANT_DOCK_ATTR = "data-assistant-dock";
export const ASSISTANT_DOCK_WIDTH_PX = 480;
export const ASSISTANT_DOCK_EXPANDED_WIDTH_PX = 700;
export const ASSISTANT_DOCK_FULLSCREEN_MAX_WIDTH = 1024;

export type AssistantDockMode = "docked" | "expanded" | "full";

export const assistantDockMode = (
  pinned: boolean,
  open: boolean,
  expanded: boolean,
  fullscreen: boolean,
): AssistantDockMode | null => {
  if (!pinned || !open) return null;
  if (fullscreen) return "full";
  return expanded ? "expanded" : "docked";
};

export const applyAssistantDock = (mode: AssistantDockMode | null): void => {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (!mode) {
    root.removeAttribute(ASSISTANT_DOCK_ATTR);
    return;
  }
  root.setAttribute(ASSISTANT_DOCK_ATTR, mode);
};
