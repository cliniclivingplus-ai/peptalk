import glpLibraryData from './data/glpLibrary.json';

export interface GlpChapter {
  index: number;
  title: string;
  category: string;
  chars: number;
  excerpt: string;
  keywords?: string;
  text: string;
}

export interface GlpBook {
  id: string;
  title: string;
  shortTitle: string;
  author: string;
  sourceFile: string;
  overview: string;
  chars: number;
  chapters: GlpChapter[];
}

export interface GlpPassage {
  bookId: string;
  bookTitle: string;
  shortTitle: string;
  author: string;
  chapterIndex: number;
  chapter: string;
  category: string;
  text: string;
  lower: string;
  chapterLower: string;
}

const library: GlpBook[] = (glpLibraryData as { books: GlpBook[] }).books;

let passageCache: GlpPassage[] | null = null;

/** Server-only: full GLP-1 reference library built strictly from the 5 .md files */
export function getGlpBooks(): GlpBook[] {
  return library;
}

export function getGlpBook(id: string): GlpBook | null {
  return library.find((b) => b.id === id) || null;
}

/** Splits every chapter into ~1,650 character retrieval passages (cached per server instance) */
export function getGlpPassages(): GlpPassage[] {
  if (passageCache) return passageCache;
  const passages: GlpPassage[] = [];

  for (const book of library) {
    for (const ch of book.chapters) {
      const paras = ch.text
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean);

      let buf = '';
      const flush = () => {
        const text = buf.trim();
        if (text.length > 120) {
          passages.push({
            bookId: book.id,
            bookTitle: book.title,
            shortTitle: book.shortTitle || book.title,
            author: book.author,
            chapterIndex: ch.index,
            chapter: ch.title,
            category: ch.category,
            text,
            lower: text.toLowerCase(),
            chapterLower: `${ch.title} ${ch.category}`.toLowerCase(),
          });
        }
        buf = '';
      };

      for (const p of paras) {
        if (buf.length + p.length > 1650 && buf) {
          flush();
        }
        buf = buf ? `${buf}\n\n${p}` : p;
      }
      flush();
    }
  }

  passageCache = passages;
  return passages;
}

const GENERIC_GLP_TOKENS = new Set([
  'glp',
  'glp-1',
  'glp1',
  'glp-ra',
  'glpra',
  'incretin',
  'incretins',
  'weight',
  'loss',
  'obesity',
  'medication',
  'medications',
  'drug',
  'drugs',
  'peptide',
  'peptides',
]);

/**
 * Searches all passages across the 5 GLP-1 clinical .md books with distinct-token
 * specificity scoring and per-chapter / per-book diversification.
 */
export function searchGlpPassages(
  cleanQuery: string,
  rawSpecificTokens: string[],
  expandedTokens: string[],
  isGlpQuery: boolean,
  maxResults: number = 5
): Array<{ title: string; score: number; text: string; bookId: string }> {
  const passages = getGlpPassages();
  const specificTokens = rawSpecificTokens.filter((t) => !GENERIC_GLP_TOKENS.has(t));
  const scored: Array<{ passage: GlpPassage; score: number }> = [];

  for (const p of passages) {
    let score = 0;
    let distinctSpecificHits = 0;

    // Exact multi-word query phrase match
    if (cleanQuery.length > 5 && p.chapterLower.includes(cleanQuery)) {
      score += 55;
    } else if (cleanQuery.length > 5 && p.lower.includes(cleanQuery)) {
      score += 40;
    }

    // Score specific user tokens heavily so topic-specific questions (e.g. muscle loss, protein, constipation, stopping, menopause) hit exact chapters
    for (const tok of specificTokens) {
      let matched = false;
      if (p.chapterLower.includes(tok)) {
        score += 26;
        matched = true;
      }
      if (p.lower.includes(tok)) {
        score += 14;
        matched = true;
      }
      if (matched) distinctSpecificHits++;
    }

    // Distinct specific token synergy bonus
    if (distinctSpecificHits >= 2) {
      score += distinctSpecificHits * 16;
    }

    // Score expanded / alias tokens
    for (const tok of expandedTokens) {
      if (GENERIC_GLP_TOKENS.has(tok)) {
        if (p.chapterLower.includes(tok)) score += 6;
        else if (p.lower.includes(tok)) score += 3;
      } else if (!specificTokens.includes(tok)) {
        if (p.chapterLower.includes(tok)) score += 12;
        else if (p.lower.includes(tok)) score += 6;
      }
    }

    // If user asks a broad overview query like "tell me about glp-1" with no extra specific tokens, prioritize foundational pharmacology/FAQ chapters
    if (isGlpQuery && specificTokens.length === 0) {
      if (
        p.chapterLower.includes('enter glp-1') ||
        p.chapterLower.includes('how glp-1s reverse') ||
        p.chapterLower.includes('exploring the formulations') ||
        p.chapterLower.includes('understanding weight-loss medications') ||
        p.chapterLower.includes('discovery & mechanisms')
      ) {
        score += 35;
      }
    }

    if (score > 0) {
      scored.push({ passage: p, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);

  // Diversify across chapters and books so PepTalk synthesizes multiple medical perspectives
  const selected: Array<{ title: string; score: number; text: string; bookId: string }> = [];
  const chapterCounts = new Map<string, number>();
  const bookCounts = new Map<string, number>();

  for (const item of scored) {
    const chKey = `${item.passage.bookId}::${item.passage.chapterIndex}`;
    const chUsed = chapterCounts.get(chKey) || 0;
    const bkUsed = bookCounts.get(item.passage.bookId) || 0;

    if (chUsed >= 2) continue; // Max 2 passages from the exact same chapter
    if (bkUsed >= 3 && scored.length > maxResults * 3) continue; // Encourage multi-book synthesis when available

    chapterCounts.set(chKey, chUsed + 1);
    bookCounts.set(item.passage.bookId, bkUsed + 1);

    const partSuffix = chUsed > 0 ? ` (Part ${chUsed + 1})` : '';
    selected.push({
      title: `GLP-1 Library: ${item.passage.shortTitle} — ${item.passage.chapter}${partSuffix}`,
      score: item.score,
      bookId: item.passage.bookId,
      text: [
        `GLP-1 Clinical Book Reference: "${item.passage.bookTitle}"`,
        `Author: ${item.passage.author}`,
        `Chapter: ${item.passage.chapter} [${item.passage.category}]`,
        `Clinical Excerpt:\n${item.passage.text}`,
      ].join('\n'),
    });

    if (selected.length >= maxResults) break;
  }

  return selected;
}
