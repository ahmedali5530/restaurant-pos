'use strict';

const { expandKpiFences, loadMarked, normalizeAiMarkdown } = require('./markdown-email');

function collapseBlankLines(text) {
  return String(text || '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function padCell(value, width, align) {
  const text = String(value ?? '');
  const extra = Math.max(0, width - text.length);
  if (align === 'right') return `${' '.repeat(extra)}${text}`;
  if (align === 'center') {
    const left = Math.floor(extra / 2);
    return `${' '.repeat(left)}${text}${' '.repeat(extra - left)}`;
  }
  return `${text}${' '.repeat(extra)}`;
}

function renderInline(tokens = []) {
  return tokens.map((token) => {
    switch (token.type) {
      case 'strong':
        return `*${renderInline(token.tokens)}*`;
      case 'em':
        return `_${renderInline(token.tokens)}_`;
      case 'del':
        return `~${renderInline(token.tokens)}~`;
      case 'codespan':
        return `\`\`\`${token.text}\`\`\``;
      case 'br':
        return '\n';
      case 'link': {
        const label = renderInline(token.tokens) || token.text || '';
        const href = String(token.href || '').trim();
        if (!href || label === href) return href || label;
        return `${label} (${href})`;
      }
      case 'image':
        return token.text || token.href || '';
      case 'escape':
      case 'html':
      case 'text':
        return token.tokens ? renderInline(token.tokens) : String(token.text ?? '');
      default:
        return token.tokens ? renderInline(token.tokens) : String(token.text ?? '');
    }
  }).join('');
}

function renderTable(token) {
  const header = (token.header || []).map((cell) => renderInline(cell.tokens).replace(/\n/g, ' '));
  const rows = (token.rows || []).map((row) => row.map((cell) => renderInline(cell.tokens).replace(/\n/g, ' ')));
  const aligns = token.align || [];
  const widths = header.map((cell, index) => Math.max(
    cell.length,
    ...rows.map((row) => String(row[index] || '').length),
  ));
  const formatRow = (cells) => cells
    .map((cell, index) => padCell(cell, widths[index] || 0, aligns[index]))
    .join('  ')
    .trimEnd();
  const divider = widths.map((width) => '-'.repeat(Math.max(3, width))).join('  ');
  return ['```', formatRow(header), divider, ...rows.map(formatRow), '```'].join('\n');
}

function renderList(token, depth = 0) {
  const indent = '  '.repeat(depth);
  return (token.items || []).map((item, index) => {
    const marker = token.ordered ? `${(token.start || 1) + index}.` : '-';
    const body = renderBlocks(item.tokens || [], depth + 1).trim();
    const lines = body.split('\n');
    const first = `${indent}${marker} ${lines[0] || ''}`.trimEnd();
    const rest = lines.slice(1).map((line) => (line ? `${indent}  ${line}` : ''));
    return [first, ...rest].join('\n');
  }).join('\n');
}

function renderBlocks(tokens = [], depth = 0) {
  return tokens.map((token) => {
    switch (token.type) {
      case 'space':
        return '';
      case 'heading':
        return `*${renderInline(token.tokens)}*`;
      case 'paragraph':
      case 'text':
        return token.tokens ? renderInline(token.tokens) : String(token.text ?? '');
      case 'blockquote':
        return renderBlocks(token.tokens || [], depth)
          .split('\n')
          .map((line) => (line ? `> ${line}` : '>'))
          .join('\n');
      case 'list':
        return renderList(token, depth);
      case 'table':
        return renderTable(token);
      case 'code':
        return `\`\`\`\n${String(token.text || '').replace(/\n$/, '')}\n\`\`\``;
      case 'hr':
        return '----------';
      case 'html':
        return String(token.text || '').replace(/<[^>]+>/g, '');
      default:
        return token.tokens ? renderBlocks(token.tokens, depth) : String(token.text ?? '');
    }
  }).filter((block, index, all) => block || all[index - 1]).join('\n\n');
}

async function markdownToWhatsappText(markdown, { title } = {}) {
  const { marked } = await loadMarked();
  const source = expandKpiFences(normalizeAiMarkdown(markdown));
  const tokens = marked.lexer(source, { gfm: true, breaks: true });
  const body = collapseBlankLines(renderBlocks(tokens));
  const heading = String(title || '').replace(/\*/g, '').trim();
  if (!heading) return body;
  if (!body) return `*${heading}*`;
  if (body.startsWith(`*${heading}*`)) return body;
  return `*${heading}*\n\n${body}`;
}

module.exports = {
  markdownToWhatsappText,
};
