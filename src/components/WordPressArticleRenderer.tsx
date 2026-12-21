import type { ReactNode } from 'react';

export interface ArticleHeading {
  id: string;
  level: 2 | 3;
  text: string;
}

export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'section';
}

export function extractArticleHeadings(content: string): ArticleHeading[] {
  const headings: ArticleHeading[] = [];
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.startsWith('### ')) {
      const text = line.slice(4).trim();
      if (text) headings.push({ id: slugifyHeading(text), level: 3, text });
    } else if (line.startsWith('## ')) {
      const text = line.slice(3).trim();
      if (text) headings.push({ id: slugifyHeading(text), level: 2, text });
    }
  }
  return headings;
}

function renderInlineFormatting(text: string, keyPrefix: string): ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return tokens.map((tok, idx) => {
    const key = `${keyPrefix}_${idx}`;
    if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
      return (
        <strong key={key} className="font-bold text-[#101641]">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (tok.startsWith('*') && tok.endsWith('*') && tok.length > 2) {
      return (
        <em key={key} className="italic">
          {tok.slice(1, -1)}
        </em>
      );
    }
    if (tok.startsWith('`') && tok.endsWith('`') && tok.length > 2) {
      return (
        <code key={key} className="px-1.5 py-0.5 rounded bg-slate-100 text-[#086A9D] font-mono text-[0.9em]">
          {tok.slice(1, -1)}
        </code>
      );
    }
    return <span key={key}>{tok}</span>;
  });
}

export function WordPressArticleRenderer({ content }: { content: string }) {
  const lines = content.split(/\r?\n/);
  const blocks: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const line = raw.trim();

    if (!line) {
      i += 1;
      continue;
    }

    if (line.startsWith('```')) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      blocks.push(
        <pre
          key={`code_${i}`}
          className="my-5 p-4 rounded-2xl bg-[#101641] text-[#ECFEFF] font-mono text-xs sm:text-sm overflow-x-auto border border-slate-800"
        >
          <code>{codeLines.join('\n')}</code>
        </pre>,
      );
      continue;
    }

    if (line === '---' || line === '***') {
      blocks.push(<hr key={`hr_${i}`} className="my-7 border-slate-200" />);
      i += 1;
      continue;
    }

    if (line.startsWith('## ')) {
      const text = line.slice(3).trim();
      blocks.push(
        <h2
          key={`h2_${i}`}
          id={slugifyHeading(text)}
          className="text-xl sm:text-2xl font-bold text-[#101641] font-['Fredoka',sans-serif] mt-8 mb-3 scroll-mt-24"
        >
          {text}
        </h2>,
      );
      i += 1;
      continue;
    }

    if (line.startsWith('### ')) {
      const text = line.slice(4).trim();
      blocks.push(
        <h3
          key={`h3_${i}`}
          id={slugifyHeading(text)}
          className="text-lg sm:text-xl font-bold text-[#086A9D] mt-6 mb-2.5 scroll-mt-24"
        >
          {text}
        </h3>,
      );
      i += 1;
      continue;
    }

    if (line.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quoteLines.push(lines[i].trim().slice(2).trim());
        i += 1;
      }
      blocks.push(
        <blockquote
          key={`quote_${i}`}
          className="my-6 pl-5 pr-4 py-4 rounded-r-2xl border-l-4 border-[#F47B20] bg-[#FFF7ED] text-[#101641] italic text-base leading-relaxed"
        >
          {renderInlineFormatting(quoteLines.join(' '), `qt_${i}`)}
        </blockquote>,
      );
      continue;
    }

    if (line.startsWith('- ') || line.startsWith('* ')) {
      const items: string[] = [];
      while (i < lines.length && (lines[i].trim().startsWith('- ') || lines[i].trim().startsWith('* '))) {
        items.push(lines[i].trim().slice(2).trim());
        i += 1;
      }
      blocks.push(
        <ul key={`ul_${i}`} className="my-4 space-y-2.5 pl-6 list-disc marker:text-[#086A9D] text-slate-700">
          {items.map((item, idx) => (
            <li key={`li_${i}_${idx}`} className="leading-relaxed">
              {renderInlineFormatting(item, `li_${i}_${idx}`)}
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ol key={`ol_${i}`} className="my-4 space-y-2.5 pl-6 list-decimal marker:font-bold marker:text-[#086A9D] text-slate-700">
          {items.map((item, idx) => (
            <li key={`oli_${i}_${idx}`} className="leading-relaxed">
              {renderInlineFormatting(item, `oli_${i}_${idx}`)}
            </li>
          ))}
        </ol>,
      );
      continue;
    }

    // Standard paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('## ') &&
      !lines[i].trim().startsWith('### ') &&
      !lines[i].trim().startsWith('> ') &&
      !lines[i].trim().startsWith('- ') &&
      !lines[i].trim().startsWith('* ') &&
      !lines[i].trim().startsWith('```') &&
      lines[i].trim() !== '---' &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    blocks.push(
      <p key={`p_${i}`} className="text-slate-700 leading-relaxed text-base my-4">
        {renderInlineFormatting(paraLines.join(' '), `p_${i}`)}
      </p>,
    );
  }

  return <div className="wordpress-article-content">{blocks}</div>;
}
