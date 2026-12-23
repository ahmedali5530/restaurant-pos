'use strict';

let markedPromise = null;

function loadMarked() {
  if (!markedPromise) {
    markedPromise = import('marked');
  }
  return markedPromise;
}

function normalizeAiMarkdown(content) {
  let text = String(content ?? '').replace(/\r\n/g, '\n').trim();
  if (!text) return text;

  const wholeFence = text.match(/^```(?:markdown|md|text)?\n([\s\S]*?)\n```$/);
  if (wholeFence) {
    text = wholeFence[1].trim();
  }

  text = text.replace(
    /([^\n|])\n(\|[^\n]+\|\n\|[-:\s|]+\|)/g,
    '$1\n\n$2',
  );
  text = text.replace(
    /(^#{1,6}[^\n]+)\n(\|[^\n]+\|\n\|[-:\s|]+\|)/gm,
    '$1\n\n$2',
  );
  return text;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function parseKpiWidgets(raw) {
  const text = String(raw ?? '').trim();
  if (!text) return [];
  const fromObject = (row) => {
    if (!row || typeof row !== 'object') return null;
    const label = String(row.label ?? row.name ?? row.title ?? '').trim();
    const value = String(row.value ?? row.metric ?? row.amount ?? '').trim();
    if (!label || !value) return null;
    const hint = String(row.hint ?? row.note ?? row.delta ?? row.subtitle ?? '').trim();
    return { label, value, hint };
  };
  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) return parsed.map(fromObject).filter(Boolean);
    if (parsed && typeof parsed === 'object') {
      if (Array.isArray(parsed.widgets)) return parsed.widgets.map(fromObject).filter(Boolean);
      const single = fromObject(parsed);
      return single ? [single] : [];
    }
  } catch {
    // fall through to pipe rows
  }
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#') && !line.startsWith('```'))
    .map((line) => {
      const cells = line.split('|').map((part) => part.trim());
      if (cells.length < 2 || !cells[0] || !cells[1]) return null;
      return { label: cells[0], value: cells[1], hint: cells.slice(3).join(' | ').trim() };
    })
    .filter(Boolean);
}

function kpiWidgetsToMarkdown(raw) {
  const widgets = parseKpiWidgets(raw);
  if (!widgets.length) return `\`\`\`\n${String(raw ?? '').trim()}\n\`\`\``;
  const hasHint = widgets.some((row) => row.hint);
  const header = hasHint ? '| Metric | Value | Note |' : '| Metric | Value |';
  const divider = hasHint ? '| --- | --- | --- |' : '| --- | --- |';
  const rows = widgets.map((row) => (
    hasHint
      ? `| ${row.label.replace(/\|/g, '/')} | ${row.value.replace(/\|/g, '/')} | ${(row.hint || '').replace(/\|/g, '/')} |`
      : `| ${row.label.replace(/\|/g, '/')} | ${row.value.replace(/\|/g, '/')} |`
  ));
  return [header, divider, ...rows].join('\n');
}

function expandKpiFences(markdown) {
  return String(markdown || '').replace(
    /```(?:kpi|widgets)\s*\n([\s\S]*?)```/gi,
    (_, body) => `\n${kpiWidgetsToMarkdown(body)}\n`,
  );
}

function cellAlignStyle(attrs) {
  const match = String(attrs || '').match(/\balign=["']?(left|right|center)["']?/i);
  return match ? `text-align:${match[1].toLowerCase()};` : '';
}

function applyEmailStyles(html) {
  return String(html || '')
    .replace(/<h1(\s[^>]*)?>/g, '<h1 style="font-size:20px;margin:16px 0 8px;font-weight:700">')
    .replace(/<h2(\s[^>]*)?>/g, '<h2 style="font-size:18px;margin:14px 0 8px;font-weight:700">')
    .replace(/<h3(\s[^>]*)?>/g, '<h3 style="font-size:16px;margin:12px 0 6px;font-weight:700">')
    .replace(/<p(\s[^>]*)?>/g, '<p style="margin:0 0 10px;line-height:1.5">')
    .replace(/<ul(\s[^>]*)?>/g, '<ul style="margin:0 0 10px;padding-left:20px">')
    .replace(/<ol(\s[^>]*)?>/g, '<ol style="margin:0 0 10px;padding-left:20px">')
    .replace(/<li(\s[^>]*)?>/g, '<li style="margin:0 0 4px">')
    .replace(/<table(\s[^>]*)?>/g, '<table style="border-collapse:collapse;width:100%;margin:8px 0;font-size:13px">')
    .replace(/<th(\s[^>]*)?>/g, (_, attrs) => `<th style="border:1px solid #d4d4d4;padding:6px 8px;${cellAlignStyle(attrs) || 'text-align:left;'}background:#f5f5f5">`)
    .replace(/<td(\s[^>]*)?>/g, (_, attrs) => `<td style="border:1px solid #d4d4d4;padding:6px 8px;vertical-align:top;${cellAlignStyle(attrs)}">`)
    .replace(/<blockquote(\s[^>]*)?>/g, '<blockquote style="margin:0 0 10px;padding-left:12px;border-left:3px solid #d4d4d4;color:#555">')
    .replace(/<pre(\s[^>]*)?>/g, '<pre style="margin:0 0 10px;padding:8px;background:#f5f5f5;overflow:auto">')
    .replace(/<code(\s[^>]*)?>/g, '<code style="font-family:Consolas,Menlo,monospace;font-size:12px">')
    .replace(/<hr(\s[^>]*)?>/g, '<hr style="border:none;border-top:1px solid #d4d4d4;margin:12px 0">')
    .replace(/<a /g, '<a style="color:#1d4ed8" ');
}

function stripDangerousHtml(html) {
  let out = String(html || '');
  let prev;
  do {
    prev = out;
    out = out
      .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '')
      .replace(/<\/?script\b[^>]*>/gi, '')
      .replace(/<\/?(?:iframe|object|embed|form|input|button)\b[^>]*>/gi, '');
  } while (out !== prev);
  return out;
}

async function markdownToEmailHtml(markdown) {
  const { marked, Renderer } = await loadMarked();
  const source = expandKpiFences(normalizeAiMarkdown(markdown));
  const renderer = new Renderer();
  renderer.html = ({ text }) => escapeHtml(text);
  renderer.link = function link({ href, title, tokens }) {
    const label = this.parser.parseInline(tokens);
    const safeHref = /^(https?:|mailto:)/i.test(String(href || '')) ? href : '';
    if (!safeHref) return label;
    const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
    return `<a href="${escapeHtml(safeHref)}"${titleAttr}>${label}</a>`;
  };
  const parsed = marked.parse(source, {
    gfm: true,
    breaks: true,
    async: false,
    renderer,
  });
  const body = stripDangerousHtml(applyEmailStyles(parsed));
  return [
    '<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#222222">',
    body,
    '</div>',
  ].join('');
}

module.exports = {
  markdownToEmailHtml,
  normalizeAiMarkdown,
  escapeHtml,
};
