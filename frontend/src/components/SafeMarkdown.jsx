import React from 'react';

function isSafeHref(url) {
  if (!url) return false;
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.startsWith('/\\')) return true;
  return false;
}

// Pure React-element inline parser (zero dangerouslySetInnerHTML, zero raw HTML)
function renderInline(text, keyPrefix) {
  if (!text) return null;
  const tokens = [];
  // Matches: [label](url), `code`, **bold**, __bold__, *italic*, or _italic_ (word-bounded for _)
  const pattern = /(\[[^\]\n]+\]\([^)\n]+\)|`[^`\n]+`|\*\*[^*\n]+\*\*|__[^_\n]+__|(?<!\*)\*[^*\s][^*\n]*?(?<!\s)\*(?!\*)|(?<![\p{L}\p{N}])_[^_\s][^_\n]*?(?<!\s)_(?![\p{L}\p{N}]))/gu;

  let lastIndex = 0;
  let match;
  let idx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const raw = match[0];
    const key = `${keyPrefix}-${idx++}`;

    if (raw.startsWith('[')) {
      const linkMatch = raw.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch && isSafeHref(linkMatch[2])) {
        const external = /^https?:\/\//i.test(linkMatch[2].trim());
        tokens.push(
          <a
            key={key}
            href={linkMatch[2].trim()}
            target={external ? '_blank' : undefined}
            rel={external ? 'noopener noreferrer' : undefined}
            className="underline decoration-brand-600/60 underline-offset-2 font-medium text-brand-700 hover:text-brand-900"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        // Unsafe link protocol or malformed link — render as inert plain text
        tokens.push(linkMatch ? linkMatch[1] : raw);
      }
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push(
        <code key={key} className="rounded bg-black/5 px-1.5 py-0.5 font-mono text-[0.85em]">
          {raw.slice(1, -1)}
        </code>
      );
    } else if (
      (raw.startsWith('**') && raw.endsWith('**')) ||
      (raw.startsWith('__') && raw.endsWith('__'))
    ) {
      tokens.push(
        <strong key={key} className="font-bold">
          {renderInline(raw.slice(2, -2), `${key}-b`)}
        </strong>
      );
    } else if (
      (raw.startsWith('*') && raw.endsWith('*')) ||
      (raw.startsWith('_') && raw.endsWith('_'))
    ) {
      tokens.push(
        <em key={key} className="italic">
          {renderInline(raw.slice(1, -1), `${key}-i`)}
        </em>
      );
    } else {
      tokens.push(raw);
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

function isTableSeparator(line) {
  return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);
}

function parseTableRow(line) {
  const cleaned = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return cleaned.split('|').map((cell) => cell.trim());
}

/**
 * SafeMarkdown renders LLM responses (English & Devanagari Hindi) using pure React elements.
 * Supports headings, bold/italic, inline code, fenced code blocks, bullet/numbered lists,
 * pipe tables, horizontal rules, paragraphs, and strictly validated http/https/relative links.
 * Never injects raw HTML or executes untrusted markup.
 */
export default function SafeMarkdown({ content }) {
  if (!content) return null;
  const lines = String(content).replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let i = 0;
  let bKey = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push(
        <pre key={`b-${bKey++}`} className="overflow-x-auto rounded-xl bg-slate-900 text-slate-100 p-3 text-xs font-mono leading-relaxed">
          <code>{codeLines.join('\n')}</code>
        </pre>
      );
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(<hr key={`b-${bKey++}`} className="border-slate-300/70 my-2" />);
      i++;
      continue;
    }

    // Heading (# to ####)
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.*)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const cls = level <= 2
        ? 'text-sm font-bold tracking-tight mt-1'
        : 'text-[13px] font-bold mt-1';
      blocks.push(
        <p key={`b-${bKey++}`} className={cls} role="heading" aria-level={Math.min(level + 2, 6)}>
          {renderInline(headingMatch[2], `h-${bKey}`)}
        </p>
      );
      i++;
      continue;
    }

    // Markdown pipe table (header row + separator row)
    if (line.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = parseTableRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
        rows.push(parseTableRow(lines[i]));
        i++;
      }
      blocks.push(
        <div key={`b-${bKey++}`} className="overflow-x-auto rounded-xl border border-slate-300/70 bg-white/80 my-1">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-200/60 border-b border-slate-300/70">
              <tr>
                {headers.map((h, ci) => (
                  <th key={ci} className="px-3 py-2 font-bold text-slate-800 whitespace-nowrap">
                    {renderInline(h, `th-${bKey}-${ci}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70">
              {rows.map((row, ri) => (
                <tr key={ri}>
                  {headers.map((_, ci) => (
                    <td key={ci} className="px-3 py-2 text-slate-700 align-top">
                      {renderInline(row[ci] ?? '', `td-${bKey}-${ri}-${ci}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Unordered list (-, *, •)
    if (/^\s*[-*•]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*•]\s+/, ''));
        i++;
      }
      blocks.push(
        <ul key={`b-${bKey++}`} className="list-disc pl-5 space-y-1">
          {items.map((item, li) => (
            <li key={li} className="leading-relaxed">
              {renderInline(item, `ul-${bKey}-${li}`)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list (1. , 2. )
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+[.)]\s+/, ''));
        i++;
      }
      blocks.push(
        <ol key={`b-${bKey++}`} className="list-decimal pl-5 space-y-1">
          {items.map((item, li) => (
            <li key={li} className="leading-relaxed">
              {renderInline(item, `ol-${bKey}-${li}`)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Regular paragraph (combine consecutive non-block lines)
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('```') &&
      !/^(#{1,4})\s+/.test(lines[i].trim()) &&
      !/^\s*[-*•]\s+/.test(lines[i]) &&
      !/^\s*\d+[.)]\s+/.test(lines[i]) &&
      !/^(-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim()) &&
      !(lines[i].includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    blocks.push(
      <p key={`b-${bKey++}`} className="leading-relaxed">
        {paraLines.map((pl, pi) => (
          <React.Fragment key={pi}>
            {pi > 0 && <br />}
            {renderInline(pl, `p-${bKey}-${pi}`)}
          </React.Fragment>
        ))}
      </p>
    );
  }

  return <div className="space-y-2.5 text-sm break-words">{blocks}</div>;
}
