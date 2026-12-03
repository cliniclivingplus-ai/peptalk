import { allCompounds } from './data/compounds';
import { protocols } from './data/protocols';
import { researchPapers } from './data/research';
import { extraInfoItems } from './data/extraInfo';
import lessonsData from './data/lessons.json';
import { searchGlpPassages, searchGlpTranscriptPassages } from './glpLibrary';

export interface RAGDocument {
  title: string;
  category:
    | 'Knowledge Base'
    | 'Vetted Protocol'
    | 'Classroom Masterclass'
    | 'Published Study'
    | 'GLP-1 Clinical Library'
    | 'GLP-1 Video Lecture'
    | 'Extra Clinical Info';
  score: number;
  text: string;
  url?: string;
}

const COMMON_ALIASES: Record<string, string[]> = {
  glp: ['glp-1', 'semaglutide', 'tirzepatide', 'retatrutide', 'ozempic', 'wegovy', 'mounjaro', 'zepbound', 'incretin'],
  'glp-1': ['glp', 'semaglutide', 'tirzepatide', 'retatrutide', 'ozempic', 'wegovy', 'mounjaro', 'zepbound', 'liraglutide', 'incretin'],
  glp1: ['glp-1', 'glp', 'semaglutide', 'tirzepatide', 'retatrutide', 'ozempic', 'wegovy', 'mounjaro', 'zepbound'],
  'glp-ra': ['glp-1', 'semaglutide', 'tirzepatide', 'liraglutide', 'incretin'],
  glpra: ['glp-1', 'semaglutide', 'tirzepatide', 'liraglutide', 'incretin'],
  incretin: ['glp-1', 'gip', 'semaglutide', 'tirzepatide', 'retatrutide'],
  incretins: ['glp-1', 'gip', 'semaglutide', 'tirzepatide', 'retatrutide'],
  ozempic: ['semaglutide', 'glp-1', 'wegovy', 'rybelsus'],
  wegovy: ['semaglutide', 'glp-1', 'ozempic', 'rybelsus'],
  rybelsus: ['semaglutide', 'glp-1', 'oral semaglutide', 'ozempic'],
  semaglutide: ['ozempic', 'wegovy', 'rybelsus', 'glp-1'],
  mounjaro: ['tirzepatide', 'gip', 'glp-1', 'zepbound'],
  zepbound: ['tirzepatide', 'gip', 'glp-1', 'mounjaro'],
  tirzepatide: ['mounjaro', 'zepbound', 'glp-1', 'gip'],
  retatrutide: ['glp-3rt', 'ggg', 'triple agonist', 'glucagon', 'glp-1', 'gip'],
  'glp-3rt': ['retatrutide', 'triple agonist', 'glp-1'],
  liraglutide: ['saxenda', 'victoza', 'glp-1'],
  saxenda: ['liraglutide', 'glp-1'],
  victoza: ['liraglutide', 'glp-1'],
  dulaglutide: ['trulicity', 'glp-1'],
  trulicity: ['dulaglutide', 'glp-1'],
  exenatide: ['byetta', 'bydureon', 'glp-1'],
  byetta: ['exenatide', 'glp-1'],
  cagrilintide: ['cagrisema', 'amylin', 'semaglutide', 'glp-1'],
  cagrisema: ['cagrilintide', 'semaglutide', 'amylin', 'glp-1'],
  orforglipron: ['oral glp-1', 'glp-1'],
  survodutide: ['glucagon', 'glp-1'],
  mazdutide: ['glucagon', 'glp-1'],
  amycretin: ['amylin', 'glp-1'],
  maritide: ['monthly glp-1', 'gip', 'glp-1'],
  danuglipron: ['oral glp-1', 'glp-1'],
  pemvidutide: ['glucagon', 'glp-1', 'mash'],
  microdosing: ['microdose', 'low dose', 'titration', 'personalized dosing', 'glp-1'],
  microdose: ['microdosing', 'low dose', 'titration', 'personalized dosing', 'glp-1'],
  sarcopenia: ['muscle loss', 'lean mass', 'fat-free mass', 'protein', 'resistance training'],
  hfpef: ['heart failure', 'cardiovascular', 'tirzepatide', 'ventricular remodeling'],
  abcd: ['adiposity-based chronic disease', 'complication-centric', 'obesity'],
  'bpc-157': ['bpc', 'body protection compound', 'wolverine stack', 'gut healing', 'bpc157', 'ibc-156', 'ibc156', 'bpc156', 'bpc-156', 'ibc-157', 'ibc157'],
  bpc: ['bpc-157', 'wolverine stack', 'bpc157'],
  'ibc-156': ['bpc-157', 'bpc', 'wolverine stack', 'body protection compound'],
  ibc156: ['bpc-157', 'bpc', 'wolverine stack', 'body protection compound'],
  'bpc-156': ['bpc-157', 'bpc', 'wolverine stack'],
  bpc156: ['bpc-157', 'bpc', 'wolverine stack'],
  'ibc-157': ['bpc-157', 'bpc', 'wolverine stack'],
  ibc157: ['bpc-157', 'bpc', 'wolverine stack'],
  bpc157: ['bpc-157', 'bpc', 'wolverine stack'],
  'tb-500': ['thymosin beta 4', 'tb500', 'wolverine stack'],
  tb500: ['tb-500', 'thymosin beta 4'],
  'ghk-cu': ['copper peptide', 'ghk', 'cosmetic', 'collagen'],
  cjc: ['cjc-1295', 'dac', 'growth hormone', 'ipamorelin'],
  'cjc-1295': ['cjc', 'dac', 'ipamorelin'],
  ipa: ['ipamorelin', 'ghrp', 'growth hormone'],
  ipamorelin: ['ghrp', 'growth hormone', 'cjc-1295', 'ipa'],
  sermorelin: ['growth hormone', 'ghrh'],
  tesamorelin: ['egrifta', 'visceral fat', 'growth hormone'],
  aod: ['aod-9604', 'fat loss'],
  'aod-9604': ['aod', 'frag 176-191', 'growth hormone fragment'],
  epithalon: ['epitalon', 'telomere', 'pineal'],
  epitalon: ['epithalon', 'telomere'],
  nad: ['nad+', 'nicotinamide', 'cellular energy'],
  'nad+': ['nad', 'mitochondrial'],
  motsc: ['mots-c', 'mitochondrial'],
  'mots-c': ['motsc', 'mitochondrial peptide', 'exercise mimetic'],
  selank: ['anxiolytic', 'nootropic', 'semax'],
  semax: ['nootropic', 'bdnf', 'neuroprotection'],
  pylori: ['h pylori', 'helicobacter pylori', 'll-37', 'thymosin alpha-1', 'bpc-157'],
  'h pylori': ['helicobacter pylori', 'll-37', 'thymosin alpha-1', 'bpc-157'],
  'll-37': ['cathelicidin', 'll37', 'antimicrobial'],
  ll37: ['ll-37', 'cathelicidin'],
  ta1: ['thymosin alpha-1', 'thymosin alpha 1', 'tα1'],
  tests: ['bloodwork', 'labs', 'testing', 'biomarkers', 'panel', 'igf-1'],
  test: ['bloodwork', 'labs', 'testing', 'biomarkers', 'panel', 'igf-1'],
  testing: ['bloodwork', 'labs', 'tests', 'baseline', 'biomarkers', 'panel'],
  bloodwork: ['labs', 'tests', 'baseline', 'biomarkers', 'panel', 'blood panel'],
  labs: ['bloodwork', 'tests', 'baseline', 'biomarkers', 'panel'],
  protocol: ['dosing', 'cycle', 'titration', 'schedule', 'reconstitution'],
  protocols: ['dosing', 'cycle', 'titration', 'schedule', 'reconstitution'],
  class: ['course', 'lesson', 'masterclass', 'classroom', 'video', 'module'],
  classes: ['course', 'courses', 'lesson', 'lessons', 'masterclass', 'classroom', 'video'],
  course: ['class', 'masterclass', 'classroom', 'lesson'],
  courses: ['classes', 'masterclasses', 'lessons', 'classroom'],
  lesson: ['class', 'course', 'masterclass', 'video'],
  lessons: ['classes', 'courses', 'masterclasses', 'videos'],
  video: ['class', 'lesson', 'masterclass', 'classroom'],
  videos: ['classes', 'lessons', 'masterclasses', 'classroom'],
  dosing: ['dose', 'dosage', 'titration', 'protocol', 'schedule', 'reconstitution', 'units'],
  dose: ['dosing', 'dosage', 'titration', 'protocol'],
  reconstitution: ['mixing', 'diluent', 'bac water', 'math', 'calculator'],
};

const STOP_WORDS = new Set([
  'what', 'will', 'the', 'for', 'with', 'and', 'how', 'much',
  'about', 'from', 'this', 'that', 'yrs', 'old', 'tell', 'give', 'can', 'you',
  'should', 'use', 'take', 'need', 'when', 'which', 'where', 'does', 'have',
  'into', 'even', 'these', 'someone', 'also', 'more', 'best', 'good',
]);

const CANONICAL_PEPTIDES = [
  'bpc-157', 'tb-500', 'retatrutide', 'tirzepatide', 'semaglutide', 'liraglutide', 'dulaglutide',
  'ozempic', 'wegovy', 'mounjaro', 'zepbound', 'rybelsus', 'saxenda', 'orforglipron',
  'cjc-1295', 'ipamorelin', 'sermorelin', 'tesamorelin', 'aod-9604', 'epithalon', 'mots-c',
  'selank', 'semax', 'kpv', 'll-37', 'ghk-cu', 'nad+', 'pt-141', 'melanotan-2',
  'cagrilintide', 'amycretin', 'mazdutide', 'survodutide', 'maritide', 'danuglipron', 'pemvidutide',
];

const GLP_TRIGGER_REGEX =
  /\b(glp|glp-?1|glp-?ra|glp-?3rt|incretin|semaglutide|ozempic|wegovy|rybelsus|tirzepatide|mounjaro|zepbound|retatrutide|liraglutide|saxenda|victoza|dulaglutide|trulicity|exenatide|byetta|cagrilintide|cagrisema|orforglipron|survodutide|mazdutide|amycretin|maritide|danuglipron|pemvidutide|food\s+noise|sulfur\s+burps|ozempic\s+face|adiposity-?based|anti-?obesity|(?:weight-?loss|obesity)\s+(?:drug|drugs|med|meds|medication|medications|therapy|therapies|pharmacotherapy)|sowell)\b/i;

function normalizeGlpVariants(input: string): string {
  return input
    .toLowerCase()
    .replace(/\bglp\s*[-]?\s*1s?\b/g, 'glp-1')
    .replace(/\bglp\s*[-]?\s*3\s*rt\b/g, 'glp-3rt')
    .replace(/\bglp\s*[-]?\s*ras?\b/g, 'glp-ra')
    .trim();
}

function getLevenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const matrix: number[][] = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  return matrix[b.length][a.length];
}

export function searchInternalKnowledge(
  query: string,
  maxResults: number = 15,
  conversationContext: string = ''
): RAGDocument[] {
  const cleanQuery = normalizeGlpVariants(query);
  const normalizedContext = conversationContext ? normalizeGlpVariants(conversationContext) : '';

  const rawTokens = cleanQuery
    .replace(/[^\w\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 2);

  const tokens = rawTokens.filter((t) => !STOP_WORDS.has(t));
  const expandedTokens = new Set<string>(tokens);

  tokens.forEach((t) => {
    if (COMMON_ALIASES[t]) {
      COMMON_ALIASES[t].forEach((alias) => expandedTokens.add(alias));
    }

    // Fuzzy matching for peptide/GLP typos (e.g. semiglutide, terzepatide, ozempik, ibc-156)
    for (const canonical of CANONICAL_PEPTIDES) {
      const cleanCanonical = canonical.replace(/[^a-z0-9]/g, '');
      const cleanToken = t.replace(/[^a-z0-9]/g, '');
      const dist = getLevenshteinDistance(cleanToken, cleanCanonical);
      if ((dist <= 2 && cleanToken.length >= 4) || (dist <= 3 && cleanToken.length >= 6)) {
        expandedTokens.add(canonical);
        if (COMMON_ALIASES[canonical]) {
          COMMON_ALIASES[canonical].forEach((a) => expandedTokens.add(a));
        }
      }
    }
  });

  // Detect whether this query (or active conversation thread) involves GLP-1 / incretin therapy
  const isDirectGlpQuery =
    GLP_TRIGGER_REGEX.test(query) ||
    GLP_TRIGGER_REGEX.test(cleanQuery) ||
    expandedTokens.has('glp-1') ||
    expandedTokens.has('glp');

  const isContextualGlpFollowUp =
    !isDirectGlpQuery &&
    normalizedContext.length > 0 &&
    GLP_TRIGGER_REGEX.test(normalizedContext);

  const isGlpQuery = isDirectGlpQuery || isContextualGlpFollowUp;

  if (isContextualGlpFollowUp) {
    expandedTokens.add('glp-1');
    expandedTokens.add('semaglutide');
    expandedTokens.add('tirzepatide');
  }

  const tokenList = Array.from(expandedTokens);
  const coreMatchedDocs: RAGDocument[] = [];

  // Check if user specifically asks about legal/FDA/compounding
  const isRegulatoryQuery =
    cleanQuery.includes('fda') ||
    cleanQuery.includes('503b') ||
    cleanQuery.includes('compound') ||
    cleanQuery.includes('legal') ||
    cleanQuery.includes('shortage') ||
    cleanQuery.includes('ban') ||
    cleanQuery.includes('law');

  // Check if user specifically asks about a classroom course or lesson
  const isCourseQuery =
    cleanQuery.includes('class') ||
    cleanQuery.includes('classes') ||
    cleanQuery.includes('course') ||
    cleanQuery.includes('courses') ||
    cleanQuery.includes('lesson') ||
    cleanQuery.includes('lessons') ||
    cleanQuery.includes('video') ||
    cleanQuery.includes('videos') ||
    cleanQuery.includes('masterclass') ||
    cleanQuery.includes('lecture') ||
    cleanQuery.includes('classroom') ||
    cleanQuery.includes('curriculum');

  // 1. Search Compounds (Monographs & Guides) - High Priority
  for (const c of allCompounds) {
    let score = 0;
    const cName = c.name.toLowerCase();
    const cFull = (c.fullName || '').toLowerCase();
    const cCat = (c.category || '').toLowerCase();
    const cOverview = (c.overview || '').toLowerCase();
    const cMech = (c.mechanismOfAction || c.mechanism || '').toLowerCase();
    const cDose = (c.dosageRanges || c.dosing || '').toLowerCase();
    const cBody = (c.body || '').toLowerCase();
    const cRecon = (typeof c.reconstitution === 'string' ? c.reconstitution : c.reconstitution?.instructions || '').toLowerCase();
    const cStorage = (typeof c.storage === 'string' ? c.storage : `${c.storage?.beforeReconstitution || ''} ${c.storage?.afterReconstitution || ''}`).toLowerCase();
    const cSafety = (c.safetyWarnings || c.contraindications || '').toLowerCase();
    const cResearch = (Array.isArray(c.researchContexts) ? c.researchContexts.join(' ') : '').toLowerCase();
    const cProfileText = [
      c.researchProfileSummary || '',
      c.evidenceNote || '',
      ...(Array.isArray(c.researchSections) ? c.researchSections.map((s: any) => `${s.heading}: ${s.body}`) : []),
    ]
      .filter(Boolean)
      .join('\n');
    const cProfileLower = cProfileText.toLowerCase();

    if (cName === cleanQuery) score += 100;
    else if (cleanQuery.length > 2 && cName.includes(cleanQuery)) score += 60;
    else if (cleanQuery.length > 2 && cFull.includes(cleanQuery)) score += 40;

    for (const token of tokenList) {
      if (cName === token) score += 50;
      else if (cName.includes(token)) score += 30;
      else if (cFull.includes(token)) score += 20;
      else if (cCat.includes(token)) score += 12;
      else if (cDose.includes(token)) score += 10;
      else if (cMech.includes(token)) score += 8;
      else if (cBody.includes(token)) score += 6;
      else if (cProfileLower.includes(token)) score += 6;
      else if (cRecon.includes(token)) score += 5;
      else if (cResearch.includes(token)) score += 4;
      else if (cOverview.includes(token)) score += 3;
    }

    // Avoid surfacing FDA ban regulatory guide unless regulatory query
    if (!isRegulatoryQuery && c.id === 'fda-peptide-ban') {
      score = Math.max(0, score - 45);
    }

    if (score > 0) {
      const monographParts = [
        `Compound: ${c.name} [Category: ${c.category}]`,
        c.fullName ? `Full Name: ${c.fullName}` : '',
        c.overview ? `Overview: ${c.overview}` : '',
        cProfileText ? `Updated Research Profile (${c.updatedAt || 'Evidence Summary'}):\n${cProfileText}` : '',
        cMech ? `Mechanism of Action: ${c.mechanismOfAction || c.mechanism}` : '',
        cDose ? `Dosage & Titration: ${c.dosageRanges || c.dosing}` : '',
        cBody ? `Clinical Masterclass Monograph Body:\n${c.body.slice(0, 2200)}` : '',
        cRecon ? `Reconstitution: ${cRecon}` : '',
        cStorage ? `Storage & Stability: ${cStorage}` : '',
        cSafety ? `Safety & Contraindications: ${cSafety}` : '',
        cResearch ? `Research Contexts: ${cResearch}` : '',
      ].filter(Boolean);

      coreMatchedDocs.push({
        title: `${c.name}${c.fullName ? ` (${c.fullName})` : ''}`,
        category: 'Knowledge Base',
        score,
        text: monographParts.join('\n\n'),
      });
    }
  }

  // 2. Search Vetted Protocols - High Priority
  for (const p of protocols) {
    let score = 0;
    const pName = p.name.toLowerCase();
    const pSub = (p.subtitle || p.tagline || '').toLowerCase();
    const pPrinciple = (p.corePrinciple || '').toLowerCase();
    const pInst = (p.instructions || '').toLowerCase();
    const pCycle = (p.cycleInfo || '').toLowerCase();
    const pDoseSteps = (p.doseSteps || []).map((s: any) => `${s.step}: ${s.dose} (${s.notes || ''})`).join(' ').toLowerCase();

    if (cleanQuery.length > 2 && pName.includes(cleanQuery)) score += 50;

    for (const token of tokenList) {
      if (pName.includes(token)) score += 35;
      else if (pSub.includes(token)) score += 18;
      else if (pDoseSteps.includes(token)) score += 14;
      else if (pPrinciple.includes(token)) score += 10;
      else if (pCycle.includes(token)) score += 8;
      else if (pInst.includes(token)) score += 6;
    }

    if (score > 0) {
      const stepsFormatted = (p.doseSteps || [])
        .map((s: any) => `• Step ${s.step}: ${s.dose} — ${s.notes || ''}`)
        .join('\n');

      const reconFormatted = p.reconstitution?.table
        ? p.reconstitution.table.map((r: any) => `  - Vial ${r.vial}: ${r.water} -> ${r.concentration} (${r.reference})`).join('\n')
        : p.reconstitution?.instructions || '';

      coreMatchedDocs.push({
        title: `Protocol: ${p.name}`,
        category: 'Vetted Protocol',
        score,
        text: [
          `Protocol: ${p.name}`,
          p.tagline ? `Tagline: ${p.tagline}` : '',
          p.corePrinciple ? `Core Principle: ${p.corePrinciple}` : '',
          p.cycleInfo ? `Cycle Info: ${p.cycleInfo}` : '',
          stepsFormatted ? `Titration Steps:\n${stepsFormatted}` : '',
          reconFormatted ? `Reconstitution Matrix:\n${reconFormatted}` : '',
          p.pdfUrl ? `Source Document: ${p.pdfUrl}` : '',
        ].filter(Boolean).join('\n'),
      });
    }
  }

  // 3. Search Classroom Lessons (Masterclasses)
  const lessons = lessonsData as Array<{ id: string; title: string; course: string; text: string; url: string }>;
  for (const l of lessons) {
    let score = 0;
    const lTitle = l.title.toLowerCase();
    const lCourse = l.course.toLowerCase();
    const lText = l.text.toLowerCase();

    if (cleanQuery.length > 2 && lTitle.includes(cleanQuery)) score += 60;

    for (const token of tokenList) {
      if (lTitle === token) score += 45;
      else if (lTitle.includes(token)) score += 30;
      else if (lCourse.includes(token)) score += 15;
      else if (lText.includes(token)) score += 6;
    }

    if (isCourseQuery && score > 0) {
      score += 45;
    }

    if (score > 0) {
      coreMatchedDocs.push({
        title: `Masterclass: ${l.course} - ${l.title}`,
        category: 'Classroom Masterclass',
        score,
        url: l.url,
        text: `Classroom Lesson: "${l.title}"\nCourse / Module: ${l.course}\nCurriculum Content:\n${l.text.slice(0, 1400)}`,
      });
    }
  }

  // 4. Search Published Research & Regulatory Papers
  for (const r of researchPapers) {
    let score = 0;
    const rTitle = (r.title || '').toLowerCase();
    const rSummary = (r.summary || '').toLowerCase();
    const rSource = (r.source || '').toLowerCase();
    const rPeptides = (Array.isArray(r.peptides) ? r.peptides.join(' ') : '').toLowerCase();

    if (isRegulatoryQuery && (rTitle.includes('fda') || rTitle.includes('503b') || rSummary.includes('503b'))) {
      score += 25;
    }

    if (cleanQuery.length > 2 && rTitle.includes(cleanQuery)) score += 35;

    for (const token of tokenList) {
      if (rTitle.includes(token)) score += 20;
      else if (rPeptides.includes(token)) score += 25;
      else if (rSource.includes(token)) score += 8;
      else if (rSummary.includes(token)) score += 5;
    }

    if (
      !isRegulatoryQuery &&
      (rTitle.includes('fda') || rTitle.includes('503b') || rTitle.includes('compound pharmacy') || rTitle.includes('restrict compounding'))
    ) {
      score = Math.max(0, score - 70);
    }

    if (score > 0) {
      coreMatchedDocs.push({
        title: `Study/Paper: ${r.title} (${r.year || 'Ref'})`,
        category: 'Published Study',
        score,
        url: r.url || '',
        text: `Published Paper: "${r.title}"\nSource: ${r.source} (${r.year || 'N/A'})\nTarget Peptides: ${(r.peptides || []).join(', ')}\nCategory: ${r.category || 'Clinical'}\nSummary: ${(r.summary || '').slice(0, 800)}`,
      });
    }
  }

  // 5. Search Extra Information Clinical Transcripts (e.g. Semaglutide MASH liver disease, autoimmune/gut lectures)
  for (const ex of extraInfoItems) {
    let score = 0;
    const exName = ex.name.toLowerCase();
    const exBody = (ex.body || '').toLowerCase();

    if (cleanQuery.length > 3 && exName.includes(cleanQuery)) score += 45;
    for (const token of tokenList) {
      if (exName.includes(token)) score += 24;
      else if (exBody.includes(token)) score += 4;
    }

    if (score >= 20) {
      // Extract best matching snippet around first hit token
      let excerpt = (ex.body || '').slice(0, 1400);
      for (const tok of tokens) {
        const idx = exBody.indexOf(tok);
        if (idx > 200) {
          excerpt = (ex.body || '').slice(Math.max(0, idx - 250), idx + 1150);
          break;
        }
      }
      coreMatchedDocs.push({
        title: `Clinical Lecture: ${ex.name}`,
        category: 'Extra Clinical Info',
        score,
        url: ex.videoUrl || ex.pdfUrl,
        text: `Clinical Lecture / Transcript: "${ex.name}"\nExcerpt:\n${excerpt}`,
      });
    }
  }

  // 6. Search GLP-1 Clinical Library (5 .md books) AND GLP-1 Video & Podcast Lectures (53 transcripts)
  const glpBookPassages = searchGlpPassages(
    cleanQuery,
    tokens,
    tokenList,
    isGlpQuery,
    isGlpQuery ? 6 : 3
  );

  const glpBookDocs: RAGDocument[] = glpBookPassages.map((gp) => ({
    title: gp.title,
    category: 'GLP-1 Clinical Library',
    score: gp.score,
    text: gp.text,
  }));

  const glpVideoPassages = searchGlpTranscriptPassages(
    cleanQuery,
    tokens,
    tokenList,
    isGlpQuery,
    isGlpQuery ? 7 : 4
  );

  const glpVideoDocs: RAGDocument[] = glpVideoPassages.map((vp) => ({
    title: vp.title,
    category: 'GLP-1 Video Lecture',
    score: vp.score,
    url: vp.url,
    text: vp.text,
  }));

  // Deduplicate core matched docs first
  coreMatchedDocs.sort((a, b) => b.score - a.score);
  const dedupedCore: RAGDocument[] = [];
  const seenTitles = new Set<string>();
  for (const doc of coreMatchedDocs) {
    if (!seenTitles.has(doc.title)) {
      seenTitles.add(doc.title);
      dedupedCore.push(doc);
    }
  }

  // When query involves GLP / GLP-1 / incretins, guarantee balanced retrieval across ALL THREE pillars:
  // (1) PepTalk Core Monographs/Protocols/Masterclasses, (2) 5 GLP-1 Clinical Books, and (3) 53 GLP-1 Video & Podcast Lectures
  if (isGlpQuery && (glpBookDocs.length > 0 || glpVideoDocs.length > 0)) {
    const meaningfulCore = dedupedCore.filter((d) => d.score >= 24);
    const targetVideoSlots = Math.min(glpVideoDocs.length, Math.max(4, Math.ceil(maxResults * 0.4)));
    const targetBookSlots = Math.min(glpBookDocs.length, Math.max(3, Math.floor(maxResults * 0.33)));
    const targetCoreSlots = Math.max(0, maxResults - targetBookSlots - targetVideoSlots);

    const combined: RAGDocument[] = [
      ...meaningfulCore.slice(0, targetCoreSlots),
      ...glpBookDocs.slice(0, targetBookSlots),
      ...glpVideoDocs.slice(0, targetVideoSlots),
    ];

    // Backfill remaining capacity from highest-scoring remaining GLP book/video/core hits
    if (combined.length < maxResults) {
      const leftovers = [
        ...glpVideoDocs.slice(targetVideoSlots),
        ...glpBookDocs.slice(targetBookSlots),
        ...meaningfulCore.slice(targetCoreSlots),
      ].sort((a, b) => b.score - a.score);

      for (const extra of leftovers) {
        if (!combined.some((c) => c.title === extra.title)) {
          combined.push(extra);
          if (combined.length >= maxResults) break;
        }
      }
    }

    combined.sort((a, b) => b.score - a.score);
    return combined;
  }

  // Non-GLP query: allow high-confidence GLP-1 book & video lecture hits to compete naturally
  const strongNonGlpHits = [...glpBookDocs, ...glpVideoDocs].filter((d) => d.score >= 42);
  const merged = [...dedupedCore, ...strongNonGlpHits].sort((a, b) => b.score - a.score);

  const finalDocs: RAGDocument[] = [];
  const finalSeen = new Set<string>();
  for (const doc of merged) {
    if (!finalSeen.has(doc.title)) {
      finalSeen.add(doc.title);
      finalDocs.push(doc);
      if (finalDocs.length >= maxResults) break;
    }
  }

  return finalDocs;
}

/**
 * Dedicated RAG search across the 349 internal Supplement Vault entries so every
 * clinical chat query can recommend relevant supplements from the Knowledge Base.
 */
export function searchSupplementVault(query: string, maxResults: number = 5): RAGDocument[] {
  const cleanQuery = normalizeGlpVariants(query);
  const rawTokens = cleanQuery
    .replace(/[^\w\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 2 && !STOP_WORDS.has(t));

  const expandedTokens = new Set<string>(rawTokens);
  rawTokens.forEach((t) => {
    if (COMMON_ALIASES[t]) {
      COMMON_ALIASES[t].forEach((a) => expandedTokens.add(a));
    }
  });

  // For GLP-1 queries, also surface muscle/GI/metabolic support supplement terms
  if (GLP_TRIGGER_REGEX.test(cleanQuery) || expandedTokens.has('glp-1')) {
    ['protein', 'collagen', 'creatine', 'magnesium', 'fiber', 'electrolyte', 'berberine', 'probiotic', 'vitamin b12'].forEach(
      (s) => expandedTokens.add(s)
    );
  }

  const tokenList = Array.from(expandedTokens);

  const supplements = allCompounds.filter((c) => c.kind === 'supplement');
  const scored: RAGDocument[] = [];

  for (const s of supplements) {
    const nameLower = (s.name || '').toLowerCase();
    const akaLower = (s.aka || s.fullName || '').toLowerCase();
    const catLower = (s.category || '').toLowerCase();
    const bodyLower = `${s.overview || ''} ${s.body || ''}`.toLowerCase();

    let score = 0;
    if (cleanQuery.includes(nameLower) && nameLower.length > 3) score += 60;

    for (const token of tokenList) {
      if (nameLower.includes(token)) score += 25;
      if (akaLower.includes(token)) score += 15;
      if (catLower.includes(token)) score += 12;
      if (bodyLower.includes(token)) score += 5;
    }

    if (score > 0) {
      scored.push({
        title: `Supplement Vault: ${s.name} (${s.category})`,
        category: 'Knowledge Base',
        score,
        text: `Supplement: ${s.name}${s.aka ? ` (Also known as: ${s.aka})` : ''}\nCategory: ${s.category}\n${(s.body || s.overview || '').slice(0, 1200)}`,
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, maxResults);
}
