import glpLibraryData from './data/glpLibrary.json';

export interface GlpChapter {
  index: number;
  label: string;
  title: string;
  subtitle: string;
  category: string;
  chars: number;
  readMinutes: number;
  excerpt: string;
  keywords?: string;
  text: string;
}

export interface GlpBook {
  id: string;
  title: string;
  shortTitle: string;
  author: string;
  credentials?: string;
  sourceFile: string;
  overview: string;
  chars: number;
  chapters: GlpChapter[];
}

export interface GlpTranscriptBlock {
  seconds: number;
  timestamp: string;
  text: string;
}

export interface GlpTranscript {
  id: string;
  title: string;
  speaker: string;
  category: string;
  overview: string;
  url: string;
  videoId: string | null;
  isYouTube: boolean;
  durationSeconds: number;
  durationLabel: string;
  chars: number;
  blocks: GlpTranscriptBlock[];
}

export interface GlpPassage {
  bookId: string;
  bookTitle: string;
  shortTitle: string;
  author: string;
  chapterIndex: number;
  chapterLabel: string;
  chapter: string;
  category: string;
  text: string;
  lower: string;
  chapterLower: string;
}

export interface GlpTranscriptPassage {
  transcriptId: string;
  title: string;
  speaker: string;
  category: string;
  url: string;
  timestampRange: string;
  text: string;
  lower: string;
  metaLower: string;
}

const parsedData = glpLibraryData as {
  books: GlpBook[];
  transcripts?: GlpTranscript[];
};

const libraryBooks: GlpBook[] = parsedData.books || [];
const libraryTranscripts: GlpTranscript[] = parsedData.transcripts || [];

let bookPassageCache: GlpPassage[] | null = null;
let transcriptPassageCache: GlpTranscriptPassage[] | null = null;

/** Server-only: full GLP-1 clinical books */
export function getGlpBooks(): GlpBook[] {
  return libraryBooks;
}

export function getGlpBook(id: string): GlpBook | null {
  return libraryBooks.find((b) => b.id === id) || null;
}

/** Server-only: full GLP-1 video & podcast transcripts */
export function getGlpTranscripts(): GlpTranscript[] {
  return libraryTranscripts;
}

export function getGlpTranscript(id: string): GlpTranscript | null {
  return libraryTranscripts.find((t) => t.id === id) || null;
}

/** Splits every book chapter into ~1,650 character retrieval passages */
export function getGlpPassages(): GlpPassage[] {
  if (bookPassageCache) return bookPassageCache;
  const passages: GlpPassage[] = [];

  for (const book of libraryBooks) {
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
            chapterLabel: ch.label || `Chapter ${ch.index + 1}`,
            chapter: ch.title,
            category: ch.category,
            text,
            lower: text.toLowerCase(),
            chapterLower: `${ch.label || ''} ${ch.title} ${ch.subtitle || ''} ${ch.category}`.toLowerCase(),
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

  bookPassageCache = passages;
  return passages;
}

/** Splits every GLP-1 video/podcast transcript into ~1,550 character timestamped retrieval passages */
export function getGlpTranscriptPassages(): GlpTranscriptPassage[] {
  if (transcriptPassageCache) return transcriptPassageCache;
  const passages: GlpTranscriptPassage[] = [];

  for (const tr of libraryTranscripts) {
    let buf = '';
    let firstTs = '';
    let lastTs = '';

    const flush = () => {
      const text = buf.trim();
      if (text.length > 100) {
        const range = firstTs && lastTs && firstTs !== lastTs ? `${firstTs}-${lastTs}` : firstTs || '00:00';
        passages.push({
          transcriptId: tr.id,
          title: tr.title,
          speaker: tr.speaker,
          category: tr.category,
          url: tr.url,
          timestampRange: range,
          text,
          lower: text.toLowerCase(),
          metaLower: `${tr.title} ${tr.speaker} ${tr.category} ${tr.overview}`.toLowerCase(),
        });
      }
      buf = '';
      firstTs = '';
      lastTs = '';
    };

    for (const blk of tr.blocks) {
      if (!blk.text) continue;
      if (buf && buf.length + blk.text.length > 1550) {
        flush();
      }
      if (!firstTs) firstTs = blk.timestamp;
      lastTs = blk.timestamp;
      buf = buf ? `${buf}\n\n[${blk.timestamp}] ${blk.text}` : `[${blk.timestamp}] ${blk.text}`;
    }
    flush();
  }

  transcriptPassageCache = passages;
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
 * Searches all passages across the 5 GLP-1 clinical .md books
 */
export function searchGlpPassages(
  cleanQuery: string,
  rawSpecificTokens: string[],
  expandedTokens: string[],
  isGlpQuery: boolean,
  maxResults: number = 4
): Array<{ title: string; score: number; text: string; bookId: string }> {
  const passages = getGlpPassages();
  const specificTokens = rawSpecificTokens.filter((t) => !GENERIC_GLP_TOKENS.has(t));
  const scored: Array<{ passage: GlpPassage; score: number }> = [];

  for (const p of passages) {
    let score = 0;
    let distinctSpecificHits = 0;

    if (cleanQuery.length > 5 && p.chapterLower.includes(cleanQuery)) {
      score += 55;
    } else if (cleanQuery.length > 5 && p.lower.includes(cleanQuery)) {
      score += 40;
    }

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

    if (distinctSpecificHits >= 2) {
      score += distinctSpecificHits * 16;
    }

    for (const tok of expandedTokens) {
      if (GENERIC_GLP_TOKENS.has(tok)) {
        if (p.chapterLower.includes(tok)) score += 6;
        else if (p.lower.includes(tok)) score += 3;
      } else if (!specificTokens.includes(tok)) {
        if (p.chapterLower.includes(tok)) score += 12;
        else if (p.lower.includes(tok)) score += 6;
      }
    }

    if (isGlpQuery && specificTokens.length === 0) {
      if (
        p.chapterLower.includes('enter glp-1') ||
        p.chapterLower.includes('how glp-1s reverse') ||
        p.chapterLower.includes('formulations') ||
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

  const selected: Array<{ title: string; score: number; text: string; bookId: string }> = [];
  const chapterCounts = new Map<string, number>();
  const bookCounts = new Map<string, number>();

  for (const item of scored) {
    const chKey = `${item.passage.bookId}::${item.passage.chapterIndex}`;
    const chUsed = chapterCounts.get(chKey) || 0;
    const bkUsed = bookCounts.get(item.passage.bookId) || 0;

    if (chUsed >= 2) continue;
    if (bkUsed >= 2 && scored.length > maxResults * 3) continue;

    chapterCounts.set(chKey, chUsed + 1);
    bookCounts.set(item.passage.bookId, bkUsed + 1);

    const partSuffix = chUsed > 0 ? ` (Section ${chUsed + 1})` : '';
    selected.push({
      title: `${item.passage.shortTitle} · ${item.passage.chapterLabel}: ${item.passage.chapter}${partSuffix}`,
      score: item.score,
      bookId: item.passage.bookId,
      text: [
        `GLP-1 Clinical Book Reference: "${item.passage.bookTitle}"`,
        `Author: ${item.passage.author}`,
        `Chapter: ${item.passage.chapterLabel} (${item.passage.chapter}) [${item.passage.category}]`,
        `Clinical Excerpt:\n${item.passage.text}`,
      ].join('\n'),
    });

    if (selected.length >= maxResults) break;
  }

  return selected;
}

/**
 * Searches all passages across the GLP-1 clinical video & podcast transcripts
 */
export function searchGlpTranscriptPassages(
  cleanQuery: string,
  rawSpecificTokens: string[],
  expandedTokens: string[],
  isGlpQuery: boolean,
  maxResults: number = 4
): Array<{ title: string; score: number; text: string; url: string; transcriptId: string }> {
  const passages = getGlpTranscriptPassages();
  const specificTokens = rawSpecificTokens.filter((t) => !GENERIC_GLP_TOKENS.has(t));
  const scored: Array<{ passage: GlpTranscriptPassage; score: number }> = [];

  for (const p of passages) {
    let score = 0;
    let distinctSpecificHits = 0;

    if (cleanQuery.length > 5 && p.metaLower.includes(cleanQuery)) {
      score += 55;
    } else if (cleanQuery.length > 5 && p.lower.includes(cleanQuery)) {
      score += 40;
    }

    for (const tok of specificTokens) {
      let matched = false;
      if (p.metaLower.includes(tok)) {
        score += 28;
        matched = true;
      }
      if (p.lower.includes(tok)) {
        score += 14;
        matched = true;
      }
      if (matched) distinctSpecificHits++;
    }

    if (distinctSpecificHits >= 2) {
      score += distinctSpecificHits * 16;
    }

    for (const tok of expandedTokens) {
      if (GENERIC_GLP_TOKENS.has(tok)) {
        if (p.metaLower.includes(tok)) score += 6;
        else if (p.lower.includes(tok)) score += 3;
      } else if (!specificTokens.includes(tok)) {
        if (p.metaLower.includes(tok)) score += 12;
        else if (p.lower.includes(tok)) score += 6;
      }
    }

    // For broad "tell me about glp" overview queries, surface flagship Grand Rounds & clinical podcast lectures
    if (isGlpQuery && specificTokens.length === 0) {
      if (
        p.metaLower.includes('grand rounds') ||
        p.metaLower.includes('curbsiders') ||
        p.metaLower.includes('discovery of glp-1') ||
        p.metaLower.includes('origins of the incretin') ||
        p.metaLower.includes('managing adverse effects') ||
        p.metaLower.includes('adiposity-based chronic disease') ||
        p.metaLower.includes('brain reward') ||
        p.metaLower.includes('common clinical mistakes')
      ) {
        score += 35;
      }
    }

    if (score > 0) {
      scored.push({ passage: p, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);

  const selected: Array<{ title: string; score: number; text: string; url: string; transcriptId: string }> = [];
  const videoCounts = new Map<string, number>();

  for (const item of scored) {
    const used = videoCounts.get(item.passage.transcriptId) || 0;
    if (used >= 2) continue;
    if (used >= 1 && scored.length > maxResults * 3) continue; // Maximize distinct physician lectures

    videoCounts.set(item.passage.transcriptId, used + 1);

    const isYt = /youtube\.com|youtu\.be/i.test(item.passage.url);
    const kindPrefix = isYt ? 'GLP-1 Lecture' : 'GLP-1 Podcast';
    const headerLabel = isYt ? 'GLP-1 Clinical Video Lecture' : 'GLP-1 Clinical Podcast';

    selected.push({
      title: `${kindPrefix}: ${item.passage.title} (${item.passage.speaker.split('(')[0].trim()}, ${item.passage.timestampRange})`,
      score: item.score,
      url: item.passage.url,
      transcriptId: item.passage.transcriptId,
      text: [
        `${headerLabel}: "${item.passage.title}"`,
        `Speaker / Source: ${item.passage.speaker}`,
        `Timestamp Segment: ${item.passage.timestampRange} [${item.passage.category}]`,
        `URL: ${item.passage.url}`,
        `Transcript Excerpt:\n${item.passage.text}`,
      ].join('\n'),
    });

    if (selected.length >= maxResults) break;
  }

  return selected;
}
