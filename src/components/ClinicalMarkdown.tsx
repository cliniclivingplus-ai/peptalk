import React from 'react';

interface ClinicalMarkdownProps {
  content: string;
}

function stripOuterBold(text: string): string {
  let s = text.trim();
  // Remove trailing markdown hashes if present (e.g. "### Heading ###")
  s = s.replace(/\s+#+\s*$/, '').trim();
  // Unwrap redundant outer **...** or __...__ on headings since headings are already bold
  if ((s.startsWith('**') && s.endsWith('**') && s.slice(2, -2).indexOf('**') === -1) ||
      (s.startsWith('__') && s.endsWith('__') && s.slice(2, -2).indexOf('__') === -1)) {
    s = s.slice(2, -2).trim();
  }
  return s;
}

export default function ClinicalMarkdown({ content }: ClinicalMarkdownProps) {
  if (!content) return null;

  const normalized = content.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = normalized.split('\n');
  const blocks: React.ReactNode[] = [];

  let i = 0;
  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    // 1. Empty line
    if (!trimmed) {
      i++;
      continue;
    }

    // 2. Horizontal divider rule (---, ***, ___)
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(
        <hr
          key={`hr_${i}`}
          style={{
            border: 'none',
            borderTop: '1px solid #E5E7EB',
            margin: '1.75rem 0',
          }}
        />
      );
      i++;
      continue;
    }

    // 3. Fenced Code Block
    if (trimmed.startsWith('```') || trimmed === '`') {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```') && lines[i].trim() !== '`') {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;

      blocks.push(
        <div
          key={`code_${i}`}
          style={{
            margin: '1.25rem 0',
            background: '#0F172A',
            color: '#F8FAFC',
            borderRadius: '8px',
            padding: '1rem 1.2rem',
            overflowX: 'auto',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
            fontSize: '0.83rem',
            lineHeight: 1.55,
          }}
        >
          <pre style={{ margin: 0, whiteSpace: 'pre' }}>{codeLines.join('\n')}</pre>
        </div>
      );
      continue;
    }

    // 4. Unicode / ASCII Diagram Block
    if (/[┌─┐└┘│├┤┬┴┼]|\+[-=]{3,}\+/.test(trimmed)) {
      const diagramLines: string[] = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        (/[┌─┐└┘│├┤┬┴┼]|\+[-=]{3,}\+/.test(lines[i]) ||
          lines[i].trim().startsWith('|') ||
          lines[i].trim().startsWith('│') ||
          lines[i].startsWith(' ') ||
          lines[i].startsWith('\t'))
      ) {
        diagramLines.push(lines[i]);
        i++;
      }

      blocks.push(
        <div
          key={`diagram_${i}`}
          style={{
            margin: '1.25rem 0',
            background: '#F8FAFC',
            border: '1px solid #E2E8F0',
            borderRadius: '8px',
            padding: '1rem 1.2rem',
            overflowX: 'auto',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
            fontSize: '0.81rem',
            color: '#0F172A',
            lineHeight: 1.45,
          }}
        >
          <pre style={{ margin: 0, whiteSpace: 'pre' }}>{diagramLines.join('\n')}</pre>
        </div>
      );
      continue;
    }

    // 5. Markdown Pipe Tables or Tab-Separated Tables
    const hasPipes = trimmed.includes('|');
    const nextLineHasPipes = lines[i + 1]?.includes('|');
    const nextLineHasDashes = lines[i + 1] && /[-:]{3,}/.test(lines[i + 1]);
    const isPipeTable = hasPipes && (nextLineHasDashes || (trimmed.startsWith('|') && nextLineHasPipes));
    const isTabTable = trimmed.includes('\t') && lines[i + 1]?.includes('\t');

    if (isPipeTable || isTabTable) {
      const tableLines: string[] = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        (isTabTable ? lines[i].includes('\t') : lines[i].includes('|'))
      ) {
        tableLines.push(lines[i].trim());
        i++;
      }

      if (tableLines.length >= 2) {
        let headerRow: string[] = [];
        let bodyRows: string[][] = [];

        if (isTabTable) {
          headerRow = tableLines[0].split('\t').map((c) => c.trim()).filter(Boolean);
          bodyRows = tableLines.slice(1).map((l) => l.split('\t').map((c) => c.trim()));
        } else {
          const validRows = tableLines
            .filter((l) => !/^[\|\s\-:]+$/.test(l.trim()))
            .map((l) => {
              let clean = l;
              if (clean.startsWith('|')) clean = clean.slice(1);
              if (clean.endsWith('|')) clean = clean.slice(0, -1);
              return clean.split('|').map((c) => c.trim());
            });

          headerRow = validRows[0] || [];
          bodyRows = validRows.slice(1);
        }

        if (headerRow.length > 0) {
          blocks.push(
            <div
              key={`table_${i}`}
              style={{
                overflowX: 'auto',
                margin: '1.35rem 0',
                borderRadius: '8px',
                border: '1px solid #E2E8F0',
                background: '#FFFFFF',
              }}
            >
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: '0.86rem',
                  textAlign: 'left',
                }}
              >
                <thead>
                  <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                    {headerRow.map((h, hIdx) => (
                      <th
                        key={hIdx}
                        style={{
                          padding: '0.68rem 0.95rem',
                          fontWeight: 700,
                          fontSize: '0.78rem',
                          textTransform: 'uppercase',
                          letterSpacing: '0.03em',
                          color: '#334155',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {renderInline(h)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {bodyRows.map((row, rIdx) => (
                    <tr
                      key={rIdx}
                      style={{
                        borderBottom: rIdx < bodyRows.length - 1 ? '1px solid #F1F5F9' : 'none',
                        background: rIdx % 2 === 1 ? '#FCFCFD' : '#FFFFFF',
                      }}
                    >
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          style={{
                            padding: '0.65rem 0.95rem',
                            color: '#1E293B',
                            lineHeight: 1.55,
                            verticalAlign: 'top',
                          }}
                        >
                          {renderInline(cell || '-')}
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
      }
    }

    // 6. All Markdown Heading Levels (# through ######)
    const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const cleanHeading = stripOuterBold(headingMatch[2]);

      if (level === 1) {
        blocks.push(
          <h2
            key={`h1_${i}`}
            style={{
              fontSize: '1.38rem',
              fontWeight: 800,
              color: '#0F172A',
              marginTop: blocks.length === 0 ? '0.15rem' : '1.85rem',
              marginBottom: '0.75rem',
              letterSpacing: '-0.02em',
              lineHeight: 1.3,
            }}
          >
            {renderInline(cleanHeading)}
          </h2>
        );
      } else if (level === 2) {
        blocks.push(
          <h3
            key={`h2_${i}`}
            style={{
              fontSize: '1.2rem',
              fontWeight: 700,
              color: '#0F172A',
              marginTop: blocks.length === 0 ? '0.15rem' : '1.65rem',
              marginBottom: '0.6rem',
              letterSpacing: '-0.015em',
              lineHeight: 1.35,
            }}
          >
            {renderInline(cleanHeading)}
          </h3>
        );
      } else if (level === 3) {
        blocks.push(
          <h4
            key={`h3_${i}`}
            style={{
              fontSize: '1.08rem',
              fontWeight: 700,
              color: '#0F172A',
              marginTop: blocks.length === 0 ? '0.15rem' : '1.45rem',
              marginBottom: '0.5rem',
              letterSpacing: '-0.01em',
              lineHeight: 1.38,
            }}
          >
            {renderInline(cleanHeading)}
          </h4>
        );
      } else if (level === 4) {
        blocks.push(
          <h5
            key={`h4_${i}`}
            style={{
              fontSize: '0.98rem',
              fontWeight: 700,
              color: '#1E293B',
              marginTop: blocks.length === 0 ? '0.1rem' : '1.25rem',
              marginBottom: '0.4rem',
              lineHeight: 1.4,
            }}
          >
            {renderInline(cleanHeading)}
          </h5>
        );
      } else {
        // level 5 (#####) and level 6 (######)
        blocks.push(
          <h6
            key={`h56_${i}`}
            style={{
              fontSize: '0.92rem',
              fontWeight: 700,
              color: '#334155',
              marginTop: blocks.length === 0 ? '0.1rem' : '1.15rem',
              marginBottom: '0.35rem',
              letterSpacing: '0.005em',
              lineHeight: 1.45,
            }}
          >
            {renderInline(cleanHeading)}
          </h6>
        );
      }
      i++;
      continue;
    }

    // 7. Numbered Clinical Section Headers (standalone short title line)
    if (/^\d+\.\s+[A-Z][A-Za-z0-9\s&,/–-]+$/.test(trimmed) && trimmed.length < 85 && !trimmed.endsWith('.')) {
      blocks.push(
        <h3
          key={`nh3_${i}`}
          style={{
            fontSize: '1.1rem',
            fontWeight: 700,
            color: '#0F172A',
            marginTop: '1.5rem',
            marginBottom: '0.6rem',
            paddingBottom: '0.35rem',
            borderBottom: '1px solid #E2E8F0',
            letterSpacing: '-0.01em',
          }}
        >
          {renderInline(trimmed)}
        </h3>
      );
      i++;
      continue;
    }

    // 8. Blockquote / Callout
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        const cleanedQuote = lines[i].trim().replace(/^>\s*/, '');
        if (cleanedQuote) quoteLines.push(cleanedQuote);
        i++;
      }
      if (quoteLines.length > 0) {
        blocks.push(
          <div
            key={`quote_${i}`}
            style={{
              borderLeft: '3px solid #6366F1',
              background: '#F8FAFC',
              padding: '0.8rem 1.1rem',
              borderRadius: '0 8px 8px 0',
              margin: '1rem 0',
              fontSize: '0.9rem',
              color: '#334155',
              lineHeight: 1.65,
            }}
          >
            {quoteLines.map((ql, qIdx) => (
              <p key={qIdx} style={{ margin: qIdx > 0 ? '0.45rem 0 0 0' : 0 }}>
                {renderInline(ql)}
              </p>
            ))}
          </div>
        );
      }
      continue;
    }

    // 9. Unordered List Items (*, -, •), supporting nested indentation
    if (/^[-*•]\s+/.test(trimmed)) {
      const listItems: Array<{ text: string; nested: boolean }> = [];
      while (i < lines.length) {
        const curRaw = lines[i];
        const curTrim = curRaw.trim();
        if (!curTrim) {
          // Peek ahead: if next non-empty line is still a bullet, skip single blank line inside list
          if (i + 1 < lines.length && /^[-*•]\s+/.test(lines[i + 1].trim())) {
            i++;
            continue;
          }
          break;
        }
        if (/^[-*•]\s+/.test(curTrim)) {
          const leadingSpaces = curRaw.match(/^(\s*)/)?.[1].length || 0;
          listItems.push({
            text: curTrim.replace(/^[-*•]\s+/, ''),
            nested: leadingSpaces >= 2,
          });
          i++;
        } else {
          break;
        }
      }
      blocks.push(
        <ul
          key={`ul_${i}`}
          style={{
            margin: '0.65rem 0 0.9rem 1.25rem',
            padding: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: '0.45rem',
            listStyleType: 'disc',
          }}
        >
          {listItems.map((item, itemIdx) => (
            <li
              key={itemIdx}
              style={{
                fontSize: '0.935rem',
                color: '#1E293B',
                lineHeight: 1.68,
                marginLeft: item.nested ? '1.15rem' : 0,
                listStyleType: item.nested ? 'circle' : 'disc',
              }}
            >
              {renderInline(item.text)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // 10. Ordered List Items (1. 2. etc.)
    if (/^\d+\.\s+/.test(trimmed)) {
      const numItems: string[] = [];
      while (i < lines.length) {
        const curTrim = lines[i].trim();
        if (!curTrim) {
          if (i + 1 < lines.length && /^\d+\.\s+/.test(lines[i + 1].trim())) {
            i++;
            continue;
          }
          break;
        }
        if (/^\d+\.\s+/.test(curTrim)) {
          numItems.push(curTrim.replace(/^\d+\.\s+/, ''));
          i++;
        } else {
          break;
        }
      }
      blocks.push(
        <ol
          key={`ol_${i}`}
          style={{
            margin: '0.65rem 0 0.9rem 1.35rem',
            padding: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: '0.45rem',
            listStyleType: 'decimal',
          }}
        >
          {numItems.map((item, itemIdx) => (
            <li
              key={itemIdx}
              style={{
                fontSize: '0.935rem',
                color: '#1E293B',
                lineHeight: 1.68,
              }}
            >
              {renderInline(item)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // 11. Key-Value parameter line (e.g. "Class: GLP-1 Receptor Agonist")
    const kvMatch = trimmed.match(/^([A-Za-z][A-Za-z0-9\s/()-]{1,32}):\s+(.+)$/);
    if (kvMatch && !trimmed.startsWith('http') && !/^(Note|Example|Step\s+\w+)$/i.test(kvMatch[1])) {
      blocks.push(
        <p
          key={`kv_${i}`}
          style={{
            margin: '0.4rem 0',
            fontSize: '0.935rem',
            color: '#1E293B',
            lineHeight: 1.68,
          }}
        >
          <strong style={{ color: '#0F172A', fontWeight: 700 }}>{kvMatch[1]}: </strong>
          {renderInline(kvMatch[2])}
        </p>
      );
      i++;
      continue;
    }

    // 12. Standard Paragraph
    blocks.push(
      <p
        key={`p_${i}`}
        style={{
          margin: '0.6rem 0',
          fontSize: '0.945rem',
          color: '#1F2937',
          lineHeight: 1.74,
        }}
      >
        {renderInline(trimmed)}
      </p>
    );
    i++;
  }

  return <div className="clinical-formatted-content">{blocks}</div>;
}

/**
 * Parses inline markdown cleanly:
 * - Links: [text](url)
 * - Code: `code`
 * - Bold + Italic: **_text_** or _**text**_ or ***text***
 * - Bold: **text** or __text__
 * - Italic: *text* or word-bounded _text_ (without breaking snake_case identifiers)
 */
function renderInline(rawText: string): React.ReactNode {
  if (!rawText) return null;

  // Normalize _italic_ surrounded by non-word boundaries into *italic* first so URLs and snake_case stay untouched
  const normalized = rawText
    .replace(/\*\*_([^_\n]+)_\*\*/g, '***$1***')
    .replace(/_\*\*([^*]+)\*\*_/g, '***$1***')
    .replace(/(^|[\s([“"‘'—–-])_([^_\n]+?)_(?=$|[\s.,;:!?)\]”"’'—–-])/g, '$1*$2*');

  const regex = /(\[[^\]]+\]\([^)]+\)|`[^`]+`|\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|__[^_]+__|\*[^*\n]+\*)/g;
  const parts = normalized.split(regex);

  return parts.map((part, index) => {
    if (!part) return null;

    // Link: [title](url)
    if (part.startsWith('[') && part.includes('](') && part.endsWith(')')) {
      const match = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (match) {
        return (
          <a
            key={index}
            href={match[2]}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              color: 'var(--primary)',
              textDecoration: 'underline',
              textUnderlineOffset: '2px',
              fontWeight: 600,
            }}
          >
            {match[1]}
          </a>
        );
      }
    }

    // Inline Code: `text`
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={index}
          style={{
            background: '#F1F5F9',
            border: '1px solid #E2E8F0',
            color: '#0F172A',
            padding: '0.12rem 0.38rem',
            borderRadius: '4px',
            fontSize: '0.84rem',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
          }}
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    // Bold + Italic: ***text***
    if (part.startsWith('***') && part.endsWith('***') && part.length >= 6) {
      return (
        <strong key={index} style={{ color: '#0F172A', fontWeight: 700, fontStyle: 'italic' }}>
          {part.slice(3, -3)}
        </strong>
      );
    }

    // Bold: **text** or __text__
    if (
      ((part.startsWith('**') && part.endsWith('**')) || (part.startsWith('__') && part.endsWith('__'))) &&
      part.length >= 4
    ) {
      return (
        <strong key={index} style={{ color: '#0F172A', fontWeight: 700 }}>
          {part.slice(2, -2)}
        </strong>
      );
    }

    // Italic: *text*
    if (part.startsWith('*') && part.endsWith('*') && part.length >= 2) {
      return (
        <em key={index} style={{ color: '#334155', fontStyle: 'italic' }}>
          {part.slice(1, -1)}
        </em>
      );
    }

    return part;
  });
}
