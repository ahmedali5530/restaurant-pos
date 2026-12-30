export const escapePrintHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]!);

/**
 * Open a printable HTML document in a new tab.
 * A blob URL is used so the page still fills when window.open returns null
 * (`noopener`, or browsers that detach the popup).
 */
export const openPrintDocument = (html: string): void => {
  const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
  window.open(url, "_blank", "noopener,noreferrer");
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
};
