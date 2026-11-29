import fs from 'fs';
import path from 'path';

const GLP_DIR = 'C:/Peptide/KB_PDF/Youetube_videos_Transcripts/GLP';
const OUT_JSON = 'C:/Peptide/src/lib/data/glpLibrary.json';
const OUT_TS = 'C:/Peptide/src/lib/data/glpInfo.ts';

// Strictly take ONLY .md files into consideration
const mdFiles = fs
  .readdirSync(GLP_DIR)
  .filter((f) => path.extname(f).toLowerCase() === '.md')
  .sort();

if (mdFiles.length === 0) {
  throw new Error(`No .md files found in ${GLP_DIR}`);
}

console.log(`Processing ONLY .md files (${mdFiles.length} found):`, mdFiles);

function cleanMarkdown(raw) {
  let s = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  // Remove HTML picture OCR blocks unless they contain useful multi-word table prompts
  s = s.replace(/<!--\s*Start of picture text\s*-->([\s\S]*?)<!--\s*End of picture text\s*-->/gi, (_, inner) => {
    const cleanedInner = inner.replace(/<br\s*\/?>/gi, ' ').replace(/OceanofPDF\.com/gi, '').trim();
    if (cleanedInner.length > 35 && /[A-Za-z]{4,}\s+[A-Za-z]{4,}/.test(cleanedInner)) {
      return `\n> ${cleanedInner}\n`;
    }
    return '';
  });

  // Fix OCR Th-ligatures from Weightless
  s = s
    .replace(/<e\b/g, 'The')
    .replace(/<erapy\b/g, 'Therapy')
    .replace(/<at\b/g, 'That')
    .replace(/<rows\b/g, 'Throws')
    .replace(/<ere\b/g, 'There')
    .replace(/<ese\b/g, 'These')
    .replace(/<ose\b/g, 'Those');

  // Remove watermark / navigation noise lines
  s = s
    .replace(/^.*OceanofPDF\.com.*$/gim, '')
    .replace(/^.*GO TO NOTE REFERENCE IN TEXT.*$/gim, '')
    .replace(/^.*textpublishing\.com\.au.*$/gim, '')
    // Running headers/footers in For Dummies
    .replace(/^CHAPTER\s+\d+\s+\*\*[^*\n]+\*\*\s+\d+\s*$/gm, '')
    .replace(/^\d+\s+PART\s+\d+\s+\*\*[^*\n]+\*\*\s*$/gm, '');

  // Convert <dt> / <dd> / <dl> / <aside> / <hgroup>
  s = s
    .replace(/<dt[^>]*>([\s\S]*?)<\/dt>/gi, '\n**$1** — ')
    .replace(/<dd[^>]*>([\s\S]*?)<\/dd>/gi, '$1\n')
    .replace(/<\/?(?:dl|hgroup|aside)[^>]*>/gi, '\n');

  // Clean inline HTML tags line by line (handling <br> inside pipe tables safely)
  const lines = s.split('\n').map((line) => {
    let l = line;
    const isTableLine = l.trim().startsWith('|') || (l.includes('|') && l.split('|').length >= 3);
    if (isTableLine) {
      l = l.replace(/<br\s*\/?>/gi, '; ');
    } else {
      l = l.replace(/<br\s*\/?>/gi, ' ');
    }
    l = l
      .replace(/<(https?:\/\/[^>\s]+)>/gi, '$1')
      .replace(/<\/?(?:u|mark|sup|sub|span)[^>]*>/gi, '')
      .replace(/~~\s*~~/g, '');
    return l;
  });

  s = lines.join('\n');

  // Fix For Dummies drop-cap headings (e.g. "### **W**\n\nhen..." -> "When...")
  s = s.replace(/^#{1,6}\s+\*\*([A-Z])\*\*\s*\n+([a-z])/gm, '$1$2');
  s = s.replace(/^#{1,6}\s+([A-Z])\s*\n+([a-z])/gm, '$1$2');

  // Normalize excessive blank lines
  s = s.replace(/\n{3,}/g, '\n\n').trim();
  return s;
}

function classifyChapterCategory(bookId, chapterTitle, textSample) {
  const hay = `${chapterTitle} ${textSample.slice(0, 600)}`.toLowerCase();

  if (
    /recipe|menu guide|meal plan|grocery list|dining out|eating out|pyramid servings|cheat sheet|checklist|worksheet|tracker|tool kit|making meals|easy meals/.test(
      hay
    )
  ) {
    return 'Meal Plans & Clinical Tools';
  }
  if (
    /stopping|maintaining|maintenance|after the transformation|continuing the journey|regain|slipped up|for life/.test(
      hay
    )
  ) {
    return 'Stopping GLP-1s & Maintenance';
  }
  if (
    /titration|troubleshooting|side effect|navigating medication challenges|using medications safely|feeling great while losing|getting started with glp|using the anti-obesity|managing major weight loss/.test(
      hay
    )
  ) {
    return 'Dosing, Titration & Side Effects';
  }
  if (
    /candidate|candidacy|provider|prescription|covered|healthcare guidance|tests and tech|monitoring|economics and equity|healthy weight goal|what’s your healthy weight|what's your healthy weight/.test(
      hay
    )
  ) {
    return 'Candidacy, Labs & Prescribing';
  }
  if (
    /food foundations|protein|cardio|activity|lifestyle|lose it|live it|habits|calories|healthy eating|eating to support|burning even more|barriers/.test(
      hay
    )
  ) {
    return 'Nutrition, Protein & Exercise';
  }
  if (
    /mental|behavioral|tricks of the mind|populations|surgery|alternatives|gold rush|food industry|food movement/.test(
      hay
    )
  ) {
    return 'Mindset, Habits & Special Populations';
  }
  return 'GLP-1 Science & Mechanisms';
}

function extractChapterKeywords(text) {
  const headings = [];
  for (const line of text.split('\n')) {
    const m = line.trim().match(/^#{1,6}\s+(.+)$/);
    if (m) {
      const h = m[1].replace(/[*_`]/g, '').trim();
      if (h.length > 3 && h.length < 110) headings.push(h);
    }
  }
  const clinicalTerms = [
    'semaglutide', 'tirzepatide', 'retatrutide', 'liraglutide', 'dulaglutide', 'orforglipron', 'cagrilintide',
    'ozempic', 'wegovy', 'rybelsus', 'mounjaro', 'zepbound', 'saxenda', 'victoza', 'trulicity',
    'nausea', 'constipation', 'vomiting', 'diarrhea', 'reflux', 'heartburn', 'bloating', 'sulfur burps',
    'pancreatitis', 'gallbladder', 'gallstones', 'thyroid', 'medullary', 'gastroparesis', 'anesthesia', 'surgery',
    'hair loss', 'telogen', 'ozempic face', 'loose skin', 'muscle loss', 'sarcopenia', 'lean mass', 'dexa',
    'protein', 'fiber', 'hydration', 'electrolytes', 'creatine', 'collagen', 'magnesium', 'berberine', 'probiotics',
    'food noise', 'dopamine', 'cravings', 'binge', 'alcohol', 'visceral fat', 'insulin resistance', 'a1c',
    'pcos', 'menopause', 'perimenopause', 'fertility', 'pregnancy', 'breastfeeding', 'testosterone',
    'titration', 'microdosing', 'tapering', 'stopping', 'maintenance', 'regain', 'plateau', 'compounded', 'insurance'
  ];
  const lower = text.toLowerCase();
  const matchedTerms = clinicalTerms.filter((t) => lower.includes(t));
  return [...headings.slice(0, 18), ...matchedTerms].join(' · ').slice(0, 900);
}

function makeCleanExcerpt(text, maxLen = 230) {
  const paras = text
    .split(/\n\s*\n/)
    .map((p) => p.replace(/^#{1,6}\s+/, '').replace(/[*_`>#]/g, '').replace(/\s+/g, ' ').trim())
    .filter((p) => p.length > 55 && !/^in this (chapter|part)/i.test(p) && !/^chapter\s+\d+/i.test(p));
  const chosen = paras[0] || text.replace(/\s+/g, ' ').trim();
  if (chosen.length <= maxLen) return chosen;
  return chosen.slice(0, maxLen - 1).replace(/\s+\S*$/, '') + '…';
}

function sliceLines(lines, start1, end1) {
  return cleanMarkdown(lines.slice(start1 - 1, end1).join('\n'));
}

// Parse each of the 5 .md files explicitly by their verified chapter structure
function parseWeightless(raw) {
  const lines = raw.split(/\r?\n/);
  const defs = [
    { title: 'Foreword & Introduction: Why Obesity Is Medical, Not Willpower', start: 110, end: 191 },
    { title: 'Chapter 1: Rethinking Obesity — Genetics, Hormones, Environment & Aging', start: 192, end: 539 },
    { title: 'Chapter 2: Enter GLP-1s — Pharmacology, Semaglutide, Tirzepatide & Pipeline', start: 540, end: 843 },
    { title: 'Chapter 3: Are GLP-1s Right for You? — Candidacy, Contraindications & Risks', start: 844, end: 1117 },
    { title: 'Chapter 4: Finding the Right Provider, Baseline Labs & Getting Your Prescription', start: 1118, end: 1426 },
    { title: 'Chapter 5: Your GLP-1 Journey — First Dose, Injection Technique & Early Weeks', start: 1427, end: 1768 },
    { title: 'Chapter 6: Staying on Course — Protein, Muscle Preservation & Strength Training', start: 1769, end: 2240 },
    { title: 'Chapter 7: Titration & Troubleshooting — Dose Adjustments and GI Side Effects', start: 2241, end: 2517 },
    { title: 'Chapter 8: Maintaining Your Weight — Tapering, Microdosing & Long-Term Success', start: 2518, end: 2793 },
    { title: 'Chapter 9: After the Transformation — Body Image, Relationships & Loose Skin', start: 2794, end: 3078 },
    { title: 'Clinical Checklists & Protein Cheat Sheet (100g+ Protein Rules, First & Follow-Up Visits)', start: 3081, end: 3300 },
  ];
  return defs.map((d) => ({ title: d.title, text: sliceLines(lines, d.start, d.end) }));
}

function parseOzempicRevolution(raw) {
  const lines = raw.split(/\r?\n/);
  const defs = [
    { title: 'Introduction: Why Traditional Weight-Loss Advice Failed & The SoWell Method', start: 87, end: 182 },
    { title: 'Chapter 1: Why "Try Harder" Is Terrible Medical Advice — Set Point & Metabolic Adaptation', start: 183, end: 412 },
    { title: 'Chapter 2: How GLP-1s Reverse Obesity, End Yo-Yo Dieting & Protect Organs', start: 413, end: 562 },
    { title: 'Chapter 3: What the GLP-1 Experience Really Feels Like — Clinical Patient FAQ', start: 563, end: 753 },
    { title: 'Chapter 4: Are You a Candidate for a GLP-1? — BMI, Metabolic Markers & Screening', start: 754, end: 1032 },
    { title: 'Chapter 5: The Habit Foundations — Weighing, Tracking, Hydration & Sleep', start: 1033, end: 1349 },
    { title: 'Chapter 6: The Food Foundations — Protein-First, Fiber, Hydration & Smart Plate', start: 1350, end: 1677 },
    { title: 'Chapter 7: The Mental Foundations — Food Noise, Emotional Eating & Mindset Shifts', start: 1678, end: 1893 },
    { title: 'Chapter 8: Complete Guide to Feeling Great on GLP-1s — Side-Effect Mitigation', start: 1894, end: 2274 },
    { title: 'Chapter 9: Getting a Prescription, Insurance Coverage & Compounded GLP-1 Nuances', start: 2275, end: 2425 },
    { title: 'Chapter 10: Why Hard Cardio Can Hurt on GLP-1s — Strength & Muscle Protection', start: 2426, end: 2700 },
    { title: 'Chapter 11: Maintaining for Life — Long-Term Dosing, Plateaus & Preventing Regain', start: 2701, end: 2842 },
    { title: 'Chapter 12: High-Protein, Low-Appetite GLP-1 Meals & Recipes', start: 2843, end: 3435 },
    { title: 'Chapter 13: Guide to Dining Out, Alcohol, Travel & Holidays on GLP-1s', start: 3436, end: 3520 },
    { title: 'Appendices A–C: Hunger/Fullness Scale Tracker, 24-Hour Meal Audit & CBT Tool Kit', start: 3545, end: 3625 },
  ];
  return defs.map((d) => ({ title: d.title, text: sliceLines(lines, d.start, d.end) }));
}

function parseDummies(raw) {
  const lines = raw.split(/\r?\n/);
  const defs = [
    { title: 'Introduction: Navigating Modern Weight-Loss Pharmacology Safely', start: 314, end: 416 },
    { title: 'Chapter 1: Tracing the Path of Weight-Loss Medications — From Early Stimulants to GLP-1s', start: 435, end: 702 },
    { title: 'Chapter 2: Exploring the Formulations — Semaglutide, Tirzepatide, Liraglutide, Orals & Pipeline', start: 703, end: 1101 },
    { title: 'Chapter 3: Getting Started with GLP-RA Medications — Dosing, Pens, Storage & First Weeks', start: 1102, end: 1421 },
    { title: 'Chapter 4: Seeking Healthcare Guidance — Obesity Specialists, Telehealth & Red Flags', start: 1444, end: 1816 },
    { title: 'Chapter 5: Integrating Medications with Lifestyle — Macronutrients, Hydration, Strength & Cardio', start: 1817, end: 2334 },
    { title: 'Chapter 6: Monitoring & Maintaining Success — Bloodwork, DEXA, Wearables & AI Tools', start: 2335, end: 2795 },
    { title: 'Chapter 7: Unique Populations — Fertility, Pregnancy, PCOS, Menopause, Pediatrics & Seniors', start: 2816, end: 3129 },
    { title: 'Chapter 8: Navigating Medication Challenges — Non-Responders, Plateaus, Shortages & GI/Systemic Side Effects', start: 3130, end: 3535 },
    { title: 'Chapter 9: Alternative Strategies When GLP-1s Stall or Are Contraindicated', start: 3536, end: 3745 },
    { title: 'Chapter 10: Exploring Bariatric & Endoscopic Procedures Alongside GLP-1s', start: 3746, end: 4093 },
    { title: 'Chapter 11: Top Ten Weight-Loss Medications Ranked by Clinical Effectiveness', start: 4094, end: 4203 },
    { title: 'Chapter 12: Top Ten Landmark Clinical Trials (STEP, SURMOUNT, SELECT & Guidelines)', start: 4204, end: 4387 },
    { title: 'Chapter 13: Top Ten Evidence-Based Adjuncts & Supplements (Protein, Fiber, EGCG, Berberine, Probiotics)', start: 4388, end: 4506 },
  ];
  return defs.map((d) => ({ title: d.title, text: sliceLines(lines, d.start, d.end) }));
}

function parseKessler(raw) {
  const lines = raw.split(/\r?\n/);
  // Automatically split on major chapter markers between L90 and L2601
  const defs = [
    { title: 'Introduction: Reclaiming Health from Visceral ("Toxic") Fat & GLP-1 Breakthroughs', start: 90, end: 130 },
    { title: 'Chapter 1: Environment Is Destiny — Ultraformulated Foods & Reward Hijacking', start: 137, end: 198 },
    { title: 'Chapter 2: The Addictive Power of Food — Cravings, Cue Reactivity & Food Noise', start: 199, end: 294 },
    { title: 'Chapter 3: Betrayed by Our Own Biology — Dopamine, Mesolimbic Circuits & Sugar/Fat', start: 295, end: 444 },
    { title: 'Chapter 4: Sensitivity and Susceptibility — Individual Neurobiological Vulnerability', start: 445, end: 498 },
    { title: 'Chapter 5: The Legacy of Obesity — Cardiometabolic Cascade & Organ Risk', start: 499, end: 524 },
    { title: 'Chapter 6: Regain as Relapse — Why Weight Cycling Happens Through an Addiction Lens', start: 525, end: 560 },
    { title: 'Chapter 7: Body Positivity, Health Positivity — Distinguishing Subcutaneous vs Sick Fat', start: 561, end: 699 },
    { title: 'Chapter 8: The Journey — Energy Balance & Real-World Weight Dynamics', start: 710, end: 814 },
    { title: 'Chapter 9: The Biological Forces That Oppose Weight Loss — Metabolic Adaptation & Gut Hormones', start: 815, end: 850 },
    { title: 'Chapter 10: How to Determine Your Healthy Weight Goal — Waist, Visceral Fat & Biomarkers', start: 851, end: 912 },
    { title: 'Chapter 11: Toxic Fat — Ectopic Liver, Pancreatic & Perivascular Fat Pathophysiology', start: 913, end: 1010 },
    { title: 'Chapter 12: Resetting Body Weight — Lowering Defended Adiposity', start: 1011, end: 1060 },
    { title: 'Chapter 13: A New Era — Discovery & Mechanisms of GLP-1, GIP and Glucagon Agonists', start: 1067, end: 1234 },
    { title: 'Chapter 14: Using the Anti-Obesity Drugs — Clinical Dosing, Gastric Emptying, Risks & Adherence', start: 1235, end: 1396 },
    { title: 'Chapter 15: Managing Major Weight Loss — Lean Mass Loss, Malnutrition & Gallbladder/GI Monitoring', start: 1397, end: 1490 },
    { title: 'Chapter 16: The Path Toward Healthy Eating — Rebuilding Food Structure on GLP-1s', start: 1491, end: 1656 },
    { title: 'Chapter 17: The Role of Insulin Resistance — Hyperinsulinemia & Glycemic Repair', start: 1657, end: 1746 },
    { title: 'Chapter 18: Eating to Support Health — Protein, Intact Fiber & Metabolic Nutrition', start: 1747, end: 1952 },
    { title: 'Chapter 19: A New Way of Viewing Behavioral Therapy — Quieting Reward Circuits', start: 1953, end: 2049 },
    { title: 'Chapter 20: Tricks of the Mind — Cognitive Conditioning & Relapse Prevention', start: 2050, end: 2175 },
    { title: 'Chapter 21: Continuing the Journey — Transitioning Off or Sustaining Therapy', start: 2176, end: 2211 },
    { title: 'Chapters 22–26 & Epilogue: Public Health, Compounding Gold Rush, Insurance Equity & Food Reform', start: 2218, end: 2601 },
  ];
  return defs.map((d) => ({ title: d.title, text: sliceLines(lines, d.start, d.end) }));
}

function parseMayoClinic(raw) {
  const lines = raw.split(/\r?\n/);
  const defs = [
    { title: 'Introduction: The Mayo Clinic Diet + Prescription Weight-Loss Medications Framework', start: 46, end: 130 },
    { title: 'Part 1 (Chapters 1–5): Lose It! — 15 Evidence-Based Habits for Safe Jump-Start Weight Loss', start: 131, end: 1130 },
    { title: 'Part 2 (Chapters 6–8): Live It! — Setting Weight, Calorie & Serving Targets', start: 1131, end: 1595 },
    { title: 'Part 2 (Chapters 9–12): Live It! — Meal Planning, Physical Activity, Tracking & Support', start: 1596, end: 2378 },
    { title: 'Chapter 13: Understanding Weight-Loss Medications — Semaglutide, Tirzepatide, Liraglutide & Phentermine/Topiramate', start: 2379, end: 2635 },
    { title: 'Chapter 14: Using Weight-Loss Medications Safely — GI Side Effects, Protein/Muscle Protection & Drug Warnings', start: 2636, end: 2941 },
    { title: 'Chapter 15: Stopping Weight-Loss Medication — Why Regain Occurs, Tapering & Maintenance Habits', start: 2942, end: 3136 },
    { title: 'Chapters 16–18: Healthy Weight Assessment, Energy Density & Mayo Clinic Healthy Weight Pyramid', start: 3137, end: 3713 },
    { title: 'Chapters 19–23: Meal Prep, Dining Out, Behavior Change, Exercise & Slip-Up Recovery', start: 3714, end: 4943 },
    { title: 'Action Guide to Weight-Loss Barriers & Pyramid Calorie Servings Reference', start: 4944, end: 5622 },
    { title: 'Mayo Clinic GLP-1 & Weight-Loss Recipes', start: 5623, end: 6123 },
    { title: '7-Day Meal Plans & Grocery Lists (Higher-Protein Medication Plan, Mediterranean, Original & Keto)', start: 6124, end: 7850 },
  ];
  return defs.map((d) => ({ title: d.title, text: sliceLines(lines, d.start, d.end) }));
}

const booksConfig = [
  {
    match: 'Weightless',
    id: 'glp-book-weightless',
    title: "Weightless: A Doctor's Guide to GLP-1 Medications, Sustainable Weight Loss, and the Health You Deserve",
    shortTitle: 'Weightless (Dr. Rocio Salas-Whalen)',
    author: 'Rocio Salas-Whalen, MD (Endocrinologist & Obesity Medicine Specialist)',
    overview:
      'Endocrinologist-authored clinical guide to GLP-1 therapy covering obesity pathophysiology, semaglutide & tirzepatide mechanisms, patient candidacy & baseline labs, dose titration, GI side-effect troubleshooting, the 100g+ daily / 30g per-meal protein muscle-preservation protocol, tapering/maintenance, and appointment checklists.',
    parser: parseWeightless,
  },
  {
    match: 'The Ozempic Revolution',
    id: 'glp-book-ozempic-revolution',
    title: "The Ozempic Revolution: A Doctor's Proven Plan for Success to Help You Reverse Obesity, End Yo-Yo Dieting, and Protect Yourself from Disease",
    shortTitle: 'The Ozempic Revolution (Dr. Alexandra Sowa)',
    author: 'Alexandra Sowa, MD (Dual Board-Certified Internist & Obesity Medicine Specialist)',
    overview:
      'Comprehensive physician blueprint (the SoWell Method) for GLP-1 medications: metabolic set-point biology, clinical trial outcomes, patient FAQs, candidacy & insurance/compounding navigation, habit/food/mental foundations, side-effect remedies, why excessive hard cardio can accelerate muscle loss vs resistance training, low-appetite high-protein recipes, and dining/alcohol rules.',
    parser: parseOzempicRevolution,
  },
  {
    match: 'Weight-Loss Medications For Dummies',
    id: 'glp-book-weight-loss-meds-dummies',
    title: 'Weight-Loss Medications For Dummies',
    shortTitle: 'Weight-Loss Medications For Dummies (Drs. Reeves & Elliott)',
    author: 'Patrick Reeves, MD, DABOM & Tania Elliott, MD',
    overview:
      'Practical clinical reference across all anti-obesity medications and GLP-1 receptor agonists: injectable & oral formulations, next-gen dual/triple agonists, lab & DEXA body-composition monitoring, fertility/pregnancy/PCOS/menopause/pediatric/geriatric considerations, plateaus & non-responders, bariatric surgery comparisons, landmark STEP/SURMOUNT/SELECT trials, and evidence-graded adjunct supplements.',
    parser: parseDummies,
  },
  {
    match: 'Diet, Drugs, and Dopamine',
    id: 'glp-book-diet-drugs-dopamine',
    title: 'Diet, Drugs, and Dopamine: The New Science of Achieving a Healthy Weight',
    shortTitle: 'Diet, Drugs, and Dopamine (Dr. David A. Kessler)',
    author: 'David A. Kessler, MD (Former FDA Commissioner)',
    overview:
      'Deep neurobiological and clinical examination of GLP-1/GIP agonists, ultraformulated food addiction, mesolimbic dopamine ("food noise" and cue-induced wanting), ectopic visceral ("toxic") fat, biological forces opposing weight loss, lean-mass & nutritional risks of rapid weight loss, insulin resistance reversal, and long-term relapse prevention.',
    parser: parseKessler,
  },
  {
    match: 'Mayo_Clinic_Diet_Hensrud',
    id: 'glp-book-mayo-clinic-diet',
    title: 'The Mayo Clinic Diet: Weight-Loss Medications Edition',
    shortTitle: 'The Mayo Clinic Diet: Weight-Loss Medications Edition (Dr. Hensrud & Acosta)',
    author: 'Donald D. Hensrud, MD, MPH, Andres J. Acosta, MD, PhD & Tara M. Schmidt, RDN (Mayo Clinic)',
    overview:
      'Mayo Clinic clinical lifestyle and pharmacology program pairing GLP-1 & prescription anti-obesity medications with the Lose It! and Live It! phases: medication comparisons, safe use & GI symptom management, muscle preservation, stopping medication without rebound regain, energy-density nutrition, and 7-day Higher-Protein GLP-1 meal plans.',
    parser: parseMayoClinic,
  },
];

const books = [];
const glpInfoItems = [];

for (const cfg of booksConfig) {
  const fileName = mdFiles.find((f) => f.startsWith(cfg.match));
  if (!fileName) {
    throw new Error(`Could not find .md file matching prefix "${cfg.match}" in ${GLP_DIR}`);
  }
  const raw = fs.readFileSync(path.join(GLP_DIR, fileName), 'utf8');
  const rawChapters = cfg.parser(raw);

  const chapters = rawChapters.map((ch, idx) => {
    const category = classifyChapterCategory(cfg.id, ch.title, ch.text);
    const keywords = extractChapterKeywords(ch.text);
    return {
      index: idx,
      title: ch.title,
      category,
      chars: ch.text.length,
      excerpt: makeCleanExcerpt(ch.text, 240),
      keywords,
      text: ch.text,
    };
  });

  const totalChars = chapters.reduce((acc, c) => acc + c.chars, 0);

  books.push({
    id: cfg.id,
    title: cfg.title,
    shortTitle: cfg.shortTitle,
    author: cfg.author,
    sourceFile: fileName,
    overview: cfg.overview,
    chars: totalChars,
    chapters,
  });

  // 1. Add the Complete Book entry to glpInfoItems
  glpInfoItems.push({
    id: cfg.id,
    kind: 'glp_book',
    name: cfg.title,
    fullName: `${cfg.author} · ${chapters.length} Chapters`,
    aka: `GLP-1 Semaglutide Tirzepatide Ozempic Wegovy Mounjaro Zepbound ${chapters.map((c) => c.title).join(' ')}`,
    category: 'Complete Clinical Books',
    overview: cfg.overview,
    bookId: cfg.id,
    chapterIndex: 0,
    chapterCount: chapters.length,
    source: `KB_PDF/Youetube_videos_Transcripts/GLP/${fileName}`,
  });
}

// 2. Add every individual Chapter card to glpInfoItems so users can browse & search by topic
for (const book of books) {
  for (const ch of book.chapters) {
    glpInfoItems.push({
      id: `${book.id}__ch-${ch.index}`,
      kind: 'glp_book',
      name: ch.title,
      fullName: `${book.shortTitle} · ${book.author.split('(')[0].trim()}`,
      aka: `${book.title} ${book.author} GLP-1 ${ch.keywords}`,
      category: ch.category,
      overview: ch.excerpt,
      bookId: book.id,
      chapterIndex: ch.index,
      chapterCount: book.chapters.length,
      source: `KB_PDF/Youetube_videos_Transcripts/GLP/${book.sourceFile}`,
    });
  }
}

fs.writeFileSync(OUT_JSON, JSON.stringify({ books }, null, 0), 'utf8');

const tsContent = `import { Compound } from '@/types';

/**
 * Generated strictly from the 5 .md files in C:\\Peptide\\KB_PDF\\Youetube_videos_Transcripts\\GLP
 * (ignoring .pdf and .epub files). Full chapter bodies are served on-demand via /api/glp-library
 * and indexed in ragService.ts so client bundle size stays minimal.
 */
export const glpInfoItems: Compound[] = ${JSON.stringify(glpInfoItems, null, 2)};
`;

fs.writeFileSync(OUT_TS, tsContent, 'utf8');

console.log(`\nSuccessfully built GLP-1 library!`);
for (const b of books) {
  console.log(` - ${b.shortTitle}: ${b.chapters.length} chapters, ${b.chars.toLocaleString()} cleaned chars`);
}
console.log(`Total glpLibrary.json size: ${(fs.statSync(OUT_JSON).size / 1024).toFixed(1)} KB`);
console.log(`Total glpInfo.ts size: ${(fs.statSync(OUT_TS).size / 1024).toFixed(1)} KB (${glpInfoItems.length} KB cards)`);
