import type { ReactNode } from 'react';

type Block =
  | { kind: 'heading'; level: 1 | 2 | 3; text: string }
  | { kind: 'hr' }
  | { kind: 'code'; code: string }
  | { kind: 'ul'; items: string[] }
  | { kind: 'ol'; items: string[] }
  | { kind: 'paragraph'; text: string };

function isSafeHref(url: string): boolean {
  return (
    url.startsWith('https://') ||
    url.startsWith('http://') ||
    url.startsWith('/')
  );
}

function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const tokenRe =
    /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\)|https?:\/\/[^\s<>)]+)/g;
  let lastIndex = 0;
  let key = 0;

  for (const match of text.matchAll(tokenRe)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      nodes.push(text.slice(lastIndex, start));
    }
    const raw = match[0];

    if (raw.startsWith('`') && raw.endsWith('`')) {
      nodes.push(<code key={key++}>{raw.slice(1, -1)}</code>);
    } else if (raw.startsWith('**') && raw.endsWith('**')) {
      nodes.push(<strong key={key++}>{raw.slice(2, -2)}</strong>);
    } else if (raw.startsWith('[')) {
      const m = raw.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (m && isSafeHref(m[2])) {
        const external = m[2].startsWith('http');
        nodes.push(
          <a
            key={key++}
            href={m[2]}
            target={external ? '_blank' : undefined}
            rel={external ? 'noopener noreferrer' : undefined}
          >
            {m[1]}
          </a>,
        );
      } else {
        nodes.push(raw);
      }
    } else if (raw.startsWith('http://') || raw.startsWith('https://')) {
      const cleaned = raw.replace(/[.,;:!?]+$/, '');
      const trailing = raw.slice(cleaned.length);
      nodes.push(
        <a key={key++} href={cleaned} target="_blank" rel="noopener noreferrer">
          {cleaned}
        </a>,
      );
      if (trailing) nodes.push(trailing);
    } else {
      nodes.push(raw);
    }

    lastIndex = start + raw.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

function parseBlocks(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i += 1;
      continue;
    }

    // Fenced code block
    if (line.trimStart().startsWith('```')) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trimStart().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push({ kind: 'code', code: codeLines.join('\n') });
      continue;
    }

    // Headings (#, ##, ###)
    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      blocks.push({
        kind: 'heading',
        level: headingMatch[1].length as 1 | 2 | 3,
        text: headingMatch[2].trim(),
      });
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())) {
      blocks.push({ kind: 'hr' });
      i += 1;
      continue;
    }

    // Indented command/code block (2+ leading spaces not starting a list)
    if (/^ {2,}\S/.test(line) && !/^ {2,}[-*]\s/.test(line)) {
      const codeLines: string[] = [];
      while (
        i < lines.length &&
        (/^ {2,}\S/.test(lines[i]) ||
          (!lines[i].trim() &&
            codeLines.length > 0 &&
            i + 1 < lines.length &&
            /^ {2,}\S/.test(lines[i + 1])))
      ) {
        codeLines.push(lines[i].replace(/^ {2}/, ''));
        i += 1;
      }
      blocks.push({ kind: 'code', code: codeLines.join('\n') });
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
        let item = lines[i].replace(/^[-*]\s+/, '').trim();
        i += 1;
        while (
          i < lines.length &&
          /^ {2,}\S/.test(lines[i]) &&
          !/^[-*]\s+/.test(lines[i].trimStart())
        ) {
          item += ` ${lines[i].trim()}`;
          i += 1;
        }
        items.push(item);
      }
      blocks.push({ kind: 'ul', items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
        let item = lines[i].replace(/^\d+\.\s+/, '').trim();
        i += 1;
        while (
          i < lines.length &&
          /^ {2,}\S/.test(lines[i]) &&
          !/^\d+\.\s+/.test(lines[i].trimStart())
        ) {
          item += ` ${lines[i].trim()}`;
          i += 1;
        }
        items.push(item);
      }
      blocks.push({ kind: 'ol', items });
      continue;
    }

    // Paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trimStart().startsWith('```') &&
      !/^#{1,3}\s+/.test(lines[i]) &&
      !/^(-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim()) &&
      !/^[-*]\s+/.test(lines[i]) &&
      !/^\d+\.\s+/.test(lines[i]) &&
      !/^ {2,}\S/.test(lines[i])
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    if (paraLines.length > 0) {
      blocks.push({ kind: 'paragraph', text: paraLines.join(' ') });
    }
  }

  return blocks;
}

export function MarkdownView({ content }: { content: string }) {
  const blocks = parseBlocks(content);

  return (
    <article className="md-preview">
      {blocks.map((block, idx) => {
        switch (block.kind) {
          case 'heading':
            if (block.level === 1) {
              return <h1 key={idx}>{renderInline(block.text)}</h1>;
            }
            if (block.level === 2) {
              return <h2 key={idx}>{renderInline(block.text)}</h2>;
            }
            return <h3 key={idx}>{renderInline(block.text)}</h3>;
          case 'hr':
            return <hr key={idx} />;
          case 'code':
            return (
              <pre key={idx}>
                <code>{block.code}</code>
              </pre>
            );
          case 'ul':
            return (
              <ul key={idx}>
                {block.items.map((item, j) => (
                  <li key={j}>{renderInline(item)}</li>
                ))}
              </ul>
            );
          case 'ol':
            return (
              <ol key={idx}>
                {block.items.map((item, j) => (
                  <li key={j}>{renderInline(item)}</li>
                ))}
              </ol>
            );
          case 'paragraph':
            return <p key={idx}>{renderInline(block.text)}</p>;
        }
      })}
    </article>
  );
}
