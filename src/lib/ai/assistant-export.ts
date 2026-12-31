import type {AssistantDisplayEntry} from "@/lib/ai/assistant-conversation.storage.ts";

export type AssistantMarkdownTable = {
  headers: string[];
  rows: string[][];
};

const isTableRow = (line: string): boolean => {
  const trimmed = line.trim();
  return trimmed.startsWith("|") && trimmed.endsWith("|") && trimmed.length > 2;
};

const isSeparatorRow = (line: string): boolean => {
  const cells = splitTableCells(line);
  return cells.length > 0 && cells.every(cell => /^:?-{3,}:?$/.test(cell.replace(/\s/g, "")));
};

export const splitTableCells = (line: string): string[] =>
  line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map(cell => cell.trim());

/** Pull GFM pipe tables out of assistant markdown. */
export const extractGfmTables = (markdown: string): AssistantMarkdownTable[] => {
  const lines = markdown.split(/\r?\n/);
  const tables: AssistantMarkdownTable[] = [];
  let i = 0;

  while (i < lines.length) {
    if (!isTableRow(lines[i] ?? "") || i + 1 >= lines.length || !isSeparatorRow(lines[i + 1] ?? "")) {
      i += 1;
      continue;
    }

    const headers = splitTableCells(lines[i] ?? "");
    i += 2;
    const rows: string[][] = [];
    while (i < lines.length && isTableRow(lines[i] ?? "") && !isSeparatorRow(lines[i] ?? "")) {
      const cells = splitTableCells(lines[i] ?? "");
      rows.push(headers.map((_, index) => cells[index] ?? ""));
      i += 1;
    }
    tables.push({headers, rows});
  }

  return tables;
};

export const conversationSheetRows = (
  entries: AssistantDisplayEntry[],
): string[][] => [
  ["Role", "Message"],
  ...entries.map(entry => [entry.role, entry.content]),
];

export const collectConversationTables = (
  entries: AssistantDisplayEntry[],
): AssistantMarkdownTable[] =>
  entries
    .filter(entry => entry.role === "assistant")
    .flatMap(entry => extractGfmTables(entry.content));

const cloneForCapture = (element: HTMLElement): HTMLElement => {
  const clone = element.cloneNode(true) as HTMLElement;
  clone.querySelectorAll("[data-export-hide]").forEach(node => node.remove());
  clone.style.position = "fixed";
  clone.style.left = "0";
  clone.style.top = "0";
  clone.style.zIndex = "-1";
  clone.style.width = `${Math.max(element.scrollWidth, element.clientWidth, 320)}px`;
  clone.style.height = "auto";
  clone.style.maxHeight = "none";
  clone.style.overflow = "visible";
  clone.style.background = getComputedStyle(element).backgroundColor || "#ffffff";
  document.body.appendChild(clone);
  return clone;
};

export const copyAssistantText = async (text: string): Promise<void> => {
  await navigator.clipboard.writeText(text);
};

export const exportAssistantElementAsImage = async (
  element: HTMLElement | null,
  filename: string,
): Promise<void> => {
  if (!element) return;
  const {exportElementAsImage} = await import("@/lib/export.document.ts");
  const clone = cloneForCapture(element);
  try {
    await exportElementAsImage(clone, filename);
  } finally {
    clone.remove();
  }
};

export const exportAssistantElementAsPdf = async (
  element: HTMLElement | null,
  filename: string,
): Promise<void> => {
  if (!element) return;
  const {exportElementAsPdf} = await import("@/lib/export.document.ts");
  const clone = cloneForCapture(element);
  try {
    await exportElementAsPdf(clone, filename);
  } finally {
    clone.remove();
  }
};

export const downloadConversationExcel = async (
  entries: AssistantDisplayEntry[],
  filename: string,
): Promise<void> => {
  const XLSX = await import("xlsx");
  const workbook = XLSX.utils.book_new();
  const conversationSheet = XLSX.utils.aoa_to_sheet(conversationSheetRows(entries));
  XLSX.utils.book_append_sheet(workbook, conversationSheet, "Conversation");

  collectConversationTables(entries).forEach((table, index) => {
    const sheet = XLSX.utils.aoa_to_sheet([table.headers, ...table.rows]);
    XLSX.utils.book_append_sheet(workbook, sheet, `Table ${index + 1}`.slice(0, 31));
  });

  XLSX.writeFile(workbook, filename);
};
