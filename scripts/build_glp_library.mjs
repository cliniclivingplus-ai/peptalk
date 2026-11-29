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

function cleanMarkdown(raw, chapterTitleToStrip = '') {
  let s = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  // Remove HTML picture OCR blocks unless they contain useful multi-word table prompts
  s = s.replace(/<!--\s*Start of picture text\s*-->([\s\S]*?)<!--\s*End of picture text\s*-->/gi, (_, inner) => {
    const cleanedInner = inner.replace(/<br\s*\/?>/gi, ' ').replace(/OceanofPDF\.com/gi, '').trim();
    if (cleanedInner.length > 40 && /[A-Za-z]{4,}\s+[A-Za-z]{4,}/.test(cleanedInner)) {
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

  // Remove watermark / navigation noise / running headers
  s = s
    .replace(/^.*OceanofPDF\.com.*$/gim, '')
    .replace(/^.*GO TO NOTE REFERENCE IN TEXT.*$/gim, '')
    .replace(/^.*textpublishing\.com\.au.*$/gim, '')
    .replace(/^CHAPTER\s+\d+\s+\*\*[^*\n]+\*\*\s+\d+\s*$/gm, '')
    .replace(/^\d+\s+PART\s+\d+\s+\*\*[^*\n]+\*\*\s*$/gm, '');

  // Convert <dt> / <dd> / <dl> / <aside> / <hgroup>
  s = s
    .replace(/<dt[^>]*>([\s\S]*?)<\/dt>/gi, '\n**$1**: ')
    .replace(/<dd[^>]*>([\s\S]*?)<\/dd>/gi, '$1\n')
    .replace(/<\/?(?:dl|hgroup|aside)[^>]*>/gi, '\n');

  // Clean inline HTML tags line by line
  const rawLines = s.split('\n').map((line) => {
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

  // Merge fake lowercase mid-sentence OCR page-break headings back into the preceding paragraph
  const mergedLines = [];
  for (let i = 0; i < rawLines.length; i++) {
    const cur = rawLines[i];
    const trimmed = cur.trim();
    const hMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);

    if (hMatch) {
      const innerPlain = hMatch[2].replace(/\*\*/g, '').replace(/_/g, '').trim();
      // If heading begins with a lowercase letter, it is a mid-sentence page-break artifact
      if (/^[a-z]/.test(innerPlain)) {
        let prevIdx = mergedLines.length - 1;
        while (prevIdx >= 0 && !mergedLines[prevIdx].trim()) prevIdx--;
        if (prevIdx >= 0 && !mergedLines[prevIdx].trim().startsWith('#')) {
          mergedLines[prevIdx] = mergedLines[prevIdx].trimEnd() + ' ' + hMatch[2].trim();
          continue;
        }
        mergedLines.push(hMatch[2].trim());
        continue;
      }

      // Clean redundant bold markers and em-dashes inside headings
      let cleanH = hMatch[2]
        .replace(/^\*\*(.+)\*\*$/, '$1')
        .replace(/\s*—\s*/g, ': ')
        .replace(/\s{2,}/g, ' ')
        .trim();

      // Map 5/6-level structural headings up to crisp H3/H4 hierarchy
      const level = Math.min(hMatch[1].length, 4);
      mergedLines.push(`${'#'.repeat(level)} ${cleanH}`);
      continue;
    }

    // Normalize standalone "**Step Three:** Look Deeper" style lines to match Step One / Step Two headings
    const stepBoldMatch = trimmed.match(/^\*\*(Step\s+(?:One|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten|\d+):?)\*\*\s*(.+)$/i);
    if (stepBoldMatch && stepBoldMatch[2].length < 85 && !/[.!?]$/.test(stepBoldMatch[2].trim())) {
      const label = stepBoldMatch[1].endsWith(':') ? stepBoldMatch[1] : `${stepBoldMatch[1]}:`;
      mergedLines.push(`#### ${label} ${stepBoldMatch[2].trim()}`);
      continue;
    }

    mergedLines.push(cur);
  }

  s = mergedLines.join('\n');

  // Fix For Dummies drop-cap headings (e.g. "### W\n\nhen..." -> "When...")
  s = s.replace(/^#{1,6}\s+\*?\*?([A-Z])\*?\*?\s*\n+([a-z])/gm, '$1$2');

  // Strip redundant leading "Part I / Chapter X / Title" lines at the very top of a chapter
  const topLines = s.split('\n');
  let startIdx = 0;
  const titleWords = chapterTitleToStrip
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 3);

  while (startIdx < Math.min(topLines.length, 14)) {
    const t = topLines[startIdx].trim();
    if (!t) {
      startIdx++;
      continue;
    }
    const plain = t.replace(/^#{1,6}\s+/, '').replace(/[*_]/g, '').trim();
    if (
      /^(?:part\s+[ivx\d]+|chapter\s+\d+|section\s+[ivx\d]+|\d+)$/i.test(plain) ||
      /^in this (?:part|chapter)\s*\.\s*\.\s*\./i.test(plain)
    ) {
      startIdx++;
      continue;
    }
    if (t.startsWith('#') && titleWords.length >= 2) {
      const lowerPlain = plain.toLowerCase();
      const matchedCount = titleWords.filter((w) => lowerPlain.includes(w)).length;
      if (matchedCount >= Math.ceil(titleWords.length * 0.65) && plain.length < 120) {
        startIdx++;
        continue;
      }
    }
    break;
  }

  s = topLines.slice(startIdx).join('\n');
  s = s.replace(/\n{3,}/g, '\n\n').trim();
  return s;
}

function classifyChapterCategory(bookId, chapterTitle, subtitle, textSample) {
  const hay = `${chapterTitle} ${subtitle} ${textSample.slice(0, 600)}`.toLowerCase();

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
    return 'Stopping & Maintenance';
  }
  if (
    /titration|troubleshooting|side effect|navigating medication challenges|using medications safely|feeling great while losing|getting started with glp|using the anti-obesity|managing major weight loss/.test(
      hay
    )
  ) {
    return 'Dosing & Side Effects';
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
    return 'Mindset & Special Populations';
  }
  return 'Pharmacology & Mechanisms';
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
    'titration', 'microdosing', 'tapering', 'stopping', 'maintenance', 'regain', 'plateau', 'compounded', 'insurance',
  ];
  const lower = text.toLowerCase();
  const matchedTerms = clinicalTerms.filter((t) => lower.includes(t));
  return [...headings.slice(0, 18), ...matchedTerms].join(' · ').slice(0, 900);
}

function makeCleanExcerpt(text, maxLen = 210) {
  const paras = text
    .split(/\n\s*\n/)
    .map((p) => p.replace(/^#{1,6}\s+/, '').replace(/[*_`>#]/g, '').replace(/\s+/g, ' ').trim())
    .filter((p) => p.length > 60 && !/^in this (chapter|part)/i.test(p) && !/^chapter\s+\d+/i.test(p));
  const chosen = paras[0] || text.replace(/\s+/g, ' ').trim();
  if (chosen.length <= maxLen) return chosen;
  return chosen.slice(0, maxLen - 1).replace(/\s+\S*$/, '') + '...';
}

function sliceChapter(lines, def) {
  return {
    label: def.label,
    title: def.title,
    subtitle: def.subtitle,
    text: cleanMarkdown(lines.slice(def.start - 1, def.end).join('\n'), def.title),
  };
}

function parseWeightless(raw) {
  const lines = raw.split(/\r?\n/);
  const defs = [
    { label: 'Introduction', title: 'Foreword & Clinical Introduction', subtitle: 'Reframing obesity as a chronic medical condition rather than willpower', start: 110, end: 191 },
    { label: 'Chapter 1', title: 'Rethinking Obesity', subtitle: 'Genetics, epigenetic imprinting, metabolic hormones, environment, and aging', start: 192, end: 539 },
    { label: 'Chapter 2', title: 'Enter GLP-1 Medications', subtitle: 'Incretin pharmacology, semaglutide, tirzepatide, and next-generation pipeline', start: 540, end: 843 },
    { label: 'Chapter 3', title: 'Evaluating Candidacy and Risks', subtitle: 'Clinical eligibility criteria, contraindications, and baseline risk screening', start: 844, end: 1117 },
    { label: 'Chapter 4', title: 'Provider Selection and Baseline Labs', subtitle: 'Pre-treatment bloodwork panels, body composition testing, and prescriptions', start: 1118, end: 1426 },
    { label: 'Chapter 5', title: 'What to Expect on GLP-1 Therapy', subtitle: 'First injection technique, early satiety shifts, and week-by-week adaptation', start: 1427, end: 1768 },
    { label: 'Chapter 6', title: 'Protein, Muscle Preservation & Training', subtitle: 'Daily protein pacing, lean mass protection, and progressive resistance training', start: 1769, end: 2240 },
    { label: 'Chapter 7', title: 'Titration and Side-Effect Management', subtitle: 'Dose escalation rules, plateau diagnostics, and GI symptom troubleshooting', start: 2241, end: 2517 },
    { label: 'Chapter 8', title: 'Long-Term Weight Maintenance', subtitle: 'Tapering strategies, maintenance dosing, and preventing metabolic rebound', start: 2518, end: 2793 },
    { label: 'Chapter 9', title: 'Life After Weight Loss', subtitle: 'Psychological adaptation, body composition changes, and skin elasticity', start: 2794, end: 3078 },
    { label: 'Clinical Tools', title: 'Protein Guide & Visit Checklists', subtitle: '100g+ daily protein portions plus first-visit and follow-up clinical checklists', start: 3081, end: 3300 },
  ];
  return defs.map((d) => sliceChapter(lines, d));
}

function parseOzempicRevolution(raw) {
  const lines = raw.split(/\r?\n/);
  const defs = [
    { label: 'Introduction', title: 'The SoWell Clinical Framework', subtitle: 'Why conventional weight advice fails and how structured GLP-1 care works', start: 87, end: 182 },
    { label: 'Chapter 1', title: 'Metabolic Adaptation & Set-Point Biology', subtitle: 'Neurohormonal defense of body weight and why restriction triggers relapse', start: 183, end: 412 },
    { label: 'Chapter 2', title: 'How GLP-1s Reverse Obesity & Organ Risk', subtitle: 'Cardiometabolic, renal, hepatic, and anti-inflammatory clinical outcomes', start: 413, end: 562 },
    { label: 'Chapter 3', title: 'The Patient Experience FAQ', subtitle: 'Evidence-backed answers from 30+ clinical trials of liraglutide, semaglutide, and tirzepatide', start: 563, end: 753 },
    { label: 'Chapter 4', title: 'Clinical Candidacy & Screening', subtitle: 'BMI thresholds, metabolic comorbidities, and medical history evaluation', start: 754, end: 1032 },
    { label: 'Chapter 5', title: 'Habit Foundations', subtitle: 'Structured self-monitoring, hydration targets, and circadian sleep hygiene', start: 1033, end: 1349 },
    { label: 'Chapter 6', title: 'Food Foundations', subtitle: 'Protein-first meal sequencing, viscous fiber, and micronutrient density', start: 1350, end: 1677 },
    { label: 'Chapter 7', title: 'Mental & Behavioral Foundations', subtitle: 'Quieting food noise, managing emotional cues, and cognitive restructuring', start: 1678, end: 1893 },
    { label: 'Chapter 8', title: 'Side-Effect Prevention & Remedies', subtitle: 'Clinical protocols for nausea, constipation, reflux, fatigue, and hair shedding', start: 1894, end: 2274 },
    { label: 'Chapter 9', title: 'Prescriptions, Coverage & Compounding', subtitle: 'Navigating insurance prior authorizations, savings programs, and pharmacy quality', start: 2275, end: 2425 },
    { label: 'Chapter 10', title: 'Strength Training vs. Excessive Cardio', subtitle: 'Protecting skeletal muscle and resting metabolic rate during rapid fat loss', start: 2426, end: 2700 },
    { label: 'Chapter 11', title: 'Maintaining Results Long Term', subtitle: 'Plateau troubleshooting, long-term dosing schedules, and relapse prevention', start: 2701, end: 2842 },
    { label: 'Chapter 12', title: 'High-Protein Low-Appetite Meals', subtitle: 'Nutrient-dense recipes tailored for reduced gastric capacity on GLP-1 therapy', start: 2843, end: 3435 },
    { label: 'Chapter 13', title: 'Dining Out, Alcohol & Travel', subtitle: 'Practical strategies for restaurants, alcohol tolerance shifts, and travel', start: 3436, end: 3520 },
    { label: 'Appendices', title: 'Hunger Scale, Meal Audit & CBT Worksheets', subtitle: 'Structured patient logs for satiety calibration, 24-hour planning, and thought reframing', start: 3545, end: 3625 },
  ];
  return defs.map((d) => sliceChapter(lines, d));
}

function parseDummies(raw) {
  const lines = raw.split(/\r?\n/);
  const defs = [
    { label: 'Introduction', title: 'Overview of Anti-Obesity Pharmacology', subtitle: 'Clinical scope, safety principles, and evidence-based medication use', start: 314, end: 416 },
    { label: 'Chapter 1', title: 'Evolution of Weight-Loss Medications', subtitle: 'Historical pharmacology from early sympathomimetics to modern incretin agonists', start: 435, end: 702 },
    { label: 'Chapter 2', title: 'Formulations, Dual/Triple Agonists & Orals', subtitle: 'Semaglutide, tirzepatide, liraglutide, oral GLP-1s, and emerging multi-agonists', start: 703, end: 1101 },
    { label: 'Chapter 3', title: 'Initiating GLP-RA Therapy', subtitle: 'Pen devices, storage rules, injection sites, and starting titration schedules', start: 1102, end: 1421 },
    { label: 'Chapter 4', title: 'Multidisciplinary Medical Guidance', subtitle: 'Working with obesity medicine physicians, dietitians, and telehealth clinics', start: 1444, end: 1816 },
    { label: 'Chapter 5', title: 'Macronutrients, Hydration & Exercise', subtitle: 'Calorie targets, protein and fiber intake, cardiovascular conditioning, and resistance work', start: 1817, end: 2334 },
    { label: 'Chapter 6', title: 'Biomarker Lab Panels, DEXA & Wearables', subtitle: 'Tracking metabolic bloodwork, lean body mass scans, and digital health metrics', start: 2335, end: 2795 },
    { label: 'Chapter 7', title: 'Special Patient Populations', subtitle: 'Fertility, pregnancy washout, PCOS, menopause, pediatrics, and older adults', start: 2816, end: 3129 },
    { label: 'Chapter 8', title: 'Non-Responders, Plateaus & Adverse Events', subtitle: 'Drug interactions, supply interruptions, GI management, and warning signs', start: 3130, end: 3535 },
    { label: 'Chapter 9', title: 'Second-Line & Non-GLP Alternatives', subtitle: 'Options when incretin therapy is contraindicated, poorly tolerated, or insufficient', start: 3536, end: 3745 },
    { label: 'Chapter 10', title: 'Bariatric & Endoscopic Procedures', subtitle: 'Comparing surgical interventions and combination pharmacotherapy', start: 3746, end: 4093 },
    { label: 'Chapter 11', title: 'Medications Ranked by Clinical Efficacy', subtitle: 'Comparative total body weight loss across approved and late-stage agents', start: 4094, end: 4203 },
    { label: 'Chapter 12', title: 'Landmark Trials (STEP, SURMOUNT & SELECT)', subtitle: 'Key outcomes from pivotal obesity, diabetes, and cardiovascular trials', start: 4204, end: 4387 },
    { label: 'Chapter 13', title: 'Evidence-Graded Adjunct Supplements', subtitle: 'Clinical data on protein, viscous fiber, green tea catechins, probiotics, and berberine', start: 4388, end: 4506 },
  ];
  return defs.map((d) => sliceChapter(lines, d));
}

function parseKessler(raw) {
  const lines = raw.split(/\r?\n/);
  const defs = [
    { label: 'Introduction', title: 'Visceral Fat & the Incretin Breakthrough', subtitle: 'Distinguishing metabolically toxic organ fat from body size', start: 90, end: 130 },
    { label: 'Chapter 1', title: 'Environment and Ultraformulated Foods', subtitle: 'How industrial food engineering overrides homeostatic satiety', start: 137, end: 198 },
    { label: 'Chapter 2', title: 'Cue Reactivity and Food Noise', subtitle: 'Conditioned cravings, intrusive food thoughts, and reward sensitization', start: 199, end: 294 },
    { label: 'Chapter 3', title: 'Dopamine & Mesolimbic Reward Biology', subtitle: 'Neurochemistry of wanting vs. liking in hyperpalatable diets', start: 295, end: 444 },
    { label: 'Chapter 4', title: 'Neurobiological Susceptibility', subtitle: 'Genetic and developmental differences in reward circuit sensitivity', start: 445, end: 498 },
    { label: 'Chapter 5', title: 'Cardiometabolic Disease Progression', subtitle: 'Downstream vascular, hepatic, and glycemic consequences of adiposity', start: 499, end: 524 },
    { label: 'Chapter 6', title: 'Weight Regain as Neurobiological Relapse', subtitle: 'Why post-diet weight cycling mirrors addiction relapse pathways', start: 525, end: 560 },
    { label: 'Chapter 7', title: 'Subcutaneous vs. Metabolically Sick Fat', subtitle: 'Adipocyte hypertrophy, ectopic lipid spillover, and systemic inflammation', start: 561, end: 699 },
    { label: 'Chapter 8', title: 'Real-World Energy Balance Dynamics', subtitle: 'Physiological regulation of intake, expenditure, and fat storage', start: 710, end: 814 },
    { label: 'Chapter 9', title: 'Biological Forces Opposing Weight Loss', subtitle: 'Adaptive thermogenesis and gut-brain counter-regulatory hormones', start: 815, end: 850 },
    { label: 'Chapter 10', title: 'Defining a Healthy Weight Target', subtitle: 'Waist circumference, visceral fat thresholds, and cardiometabolic labs', start: 851, end: 912 },
    { label: 'Chapter 11', title: 'Pathophysiology of Ectopic Organ Fat', subtitle: 'Hepatic steatosis, pancreatic beta-cell stress, and epicardial fat', start: 913, end: 1010 },
    { label: 'Chapter 12', title: 'Resetting Defended Body Weight', subtitle: 'Lowering hypothalamic adiposity set points with pharmacotherapy', start: 1011, end: 1060 },
    { label: 'Chapter 13', title: 'Discovery & Mechanisms of GLP-1 / GIP Agonists', subtitle: 'Hindbrain, hypothalamic, and vagal signaling of modern incretins', start: 1067, end: 1234 },
    { label: 'Chapter 14', title: 'Clinical Use, Gastric Motility & Adherence', subtitle: 'Practical dosing, delayed gastric emptying precautions, and real-world persistence', start: 1235, end: 1396 },
    { label: 'Chapter 15', title: 'Managing Rapid Weight Loss Safely', subtitle: 'Preventing lean mass depletion, micronutrient deficits, and biliary complications', start: 1397, end: 1490 },
    { label: 'Chapter 16', title: 'Rebuilding Whole-Food Dietary Structure', subtitle: 'Retraining palate preferences while appetite suppression is active', start: 1491, end: 1656 },
    { label: 'Chapter 17', title: 'Reversing Insulin Resistance', subtitle: 'Hyperinsulinemia, glycemic variability, and beta-cell preservation', start: 1657, end: 1746 },
    { label: 'Chapter 18', title: 'Metabolic Nutrition & Intact Cellular Fiber', subtitle: 'Protein thresholds, minimally processed carbohydrates, and gut satiety hormones', start: 1747, end: 1952 },
    { label: 'Chapter 19', title: 'Targeted Behavioral Therapy on GLP-1s', subtitle: 'Combining pharmacologic reward quieting with structured habit retraining', start: 1953, end: 2049 },
    { label: 'Chapter 20', title: 'Cognitive Conditioning & Cue Extinction', subtitle: 'Breaking environmental triggers and evening eating patterns', start: 2050, end: 2175 },
    { label: 'Chapter 21', title: 'Sustaining Therapy or Transitioning Off', subtitle: 'Long-term clinical maintenance models vs. supervised discontinuation', start: 2176, end: 2211 },
    { label: 'Chapters 22-26', title: 'Public Health, Access & Healthcare Economics', subtitle: 'Compounding oversight, insurance coverage equity, and food system reform', start: 2218, end: 2601 },
  ];
  return defs.map((d) => sliceChapter(lines, d));
}

function parseMayoClinic(raw) {
  const lines = raw.split(/\r?\n/);
  const defs = [
    { label: 'Introduction', title: 'Mayo Clinic Diet & Medication Program', subtitle: 'Integrating Lose It! and Live It! lifestyle phases with anti-obesity medications', start: 46, end: 130 },
    { label: 'Chapters 1-5', title: 'Phase 1 (Lose It!): 15 Core Habits', subtitle: 'Two-week behavioral jump-start Habits to add, break, and bonus habits', start: 131, end: 1130 },
    { label: 'Chapters 6-8', title: 'Phase 2 (Live It!): Calorie & Serving Goals', subtitle: 'Individualized weight targets and daily food-group serving allocations', start: 1131, end: 1595 },
    { label: 'Chapters 9-12', title: 'Meal Planning, Activity & Accountability', subtitle: 'Sustainable meal structure, physical activity progression, and tracking', start: 1596, end: 2378 },
    { label: 'Chapter 13', title: 'Understanding Weight-Loss Medications', subtitle: 'Mayo Clinic comparison of semaglutide, tirzepatide, liraglutide, and oral agents', start: 2379, end: 2635 },
    { label: 'Chapter 14', title: 'Using Weight-Loss Medications Safely', subtitle: 'Managing GI symptoms, hydration, protein intake, muscle retention, and safety flags', start: 2636, end: 2941 },
    { label: 'Chapter 15', title: 'Stopping Medication & Preventing Regain', subtitle: 'Physiology of discontinuation, tapering discussions, and lifestyle maintenance', start: 2942, end: 3136 },
    { label: 'Chapters 16-18', title: 'Energy Density & Healthy Weight Pyramid', subtitle: 'Satiety per calorie principles and the Mayo Clinic Pyramid framework', start: 3137, end: 3713 },
    { label: 'Chapters 19-23', title: 'Cooking, Dining Out, Exercise & Plateaus', subtitle: 'Practical meal prep, restaurant strategies, NEAT activity, and slip-up recovery', start: 3714, end: 4943 },
    { label: 'Reference Guide', title: 'Obstacle Action Guide & Serving Exchange Lists', subtitle: 'Troubleshooting nutrition/activity barriers and portion calorie equivalents', start: 4944, end: 5622 },
    { label: 'Recipes', title: 'Mayo Clinic Weight-Loss Recipes', subtitle: 'Balanced, calorie-controlled recipes for breakfast, entrees, soups, and snacks', start: 5623, end: 6123 },
    { label: 'Meal Plans', title: '7-Day Meal Plans & Grocery Lists', subtitle: 'Higher-Protein Medication Plan, Mediterranean, Original Mayo Clinic, and Keto menus', start: 6124, end: 7850 },
  ];
  return defs.map((d) => sliceChapter(lines, d));
}

const booksConfig = [
  {
    match: 'Weightless',
    id: 'glp-book-weightless',
    title: "Weightless: A Doctor's Guide to GLP-1 Medications",
    shortTitle: 'Weightless',
    author: 'Rocio Salas-Whalen, MD',
    credentials: 'Endocrinology & Obesity Medicine',
    overview:
      'Endocrinologist-authored clinical guide covering obesity pathophysiology, semaglutide and tirzepatide mechanisms, patient candidacy, baseline labs, dose titration, GI side-effect troubleshooting, the 100g+ daily protein muscle-preservation protocol, and tapering checklists.',
    parser: parseWeightless,
  },
  {
    match: 'The Ozempic Revolution',
    id: 'glp-book-ozempic-revolution',
    title: "The Ozempic Revolution: A Doctor's Proven Plan for GLP-1 Success",
    shortTitle: 'The Ozempic Revolution',
    author: 'Alexandra Sowa, MD',
    credentials: 'Internal Medicine & Obesity Medicine',
    overview:
      'Clinical blueprint (the SoWell Method) for GLP-1 therapy: set-point biology, clinical trial outcomes, patient FAQs, insurance and compounding navigation, habit/food/mental foundations, side-effect protocols, resistance training vs. excessive cardio, and low-appetite high-protein meals.',
    parser: parseOzempicRevolution,
  },
  {
    match: 'Weight-Loss Medications For Dummies',
    id: 'glp-book-weight-loss-meds-dummies',
    title: 'Weight-Loss Medications Clinical Reference',
    shortTitle: 'Weight-Loss Medications Reference',
    author: 'Patrick Reeves, MD & Tania Elliott, MD',
    credentials: 'Obesity Medicine & Internal Medicine',
    overview:
      'Comprehensive reference across injectable and oral GLP-1s, dual/triple agonists, lab and DEXA monitoring, fertility/pregnancy/PCOS/menopause/geriatric populations, plateaus, bariatric surgery comparisons, landmark STEP/SURMOUNT/SELECT trials, and adjunct supplements.',
    parser: parseDummies,
  },
  {
    match: 'Diet, Drugs, and Dopamine',
    id: 'glp-book-diet-drugs-dopamine',
    title: 'Diet, Drugs, and Dopamine: Science of Achieving a Healthy Weight',
    shortTitle: 'Diet, Drugs, and Dopamine',
    author: 'David A. Kessler, MD',
    credentials: 'Former U.S. FDA Commissioner',
    overview:
      'Neurobiological and clinical analysis of GLP-1/GIP agonists, ultraformulated food reward, mesolimbic dopamine and food noise, ectopic visceral organ fat, lean-mass and nutritional safeguards during major weight loss, insulin resistance reversal, and relapse prevention.',
    parser: parseKessler,
  },
  {
    match: 'Mayo_Clinic_Diet_Hensrud',
    id: 'glp-book-mayo-clinic-diet',
    title: 'The Mayo Clinic Diet: Weight-Loss Medications Edition',
    shortTitle: 'Mayo Clinic Medications Guide',
    author: 'Donald D. Hensrud, MD & Andres J. Acosta, MD, PhD',
    credentials: 'Mayo Clinic Press',
    overview:
      'Mayo Clinic clinical lifestyle and pharmacology program pairing GLP-1 and anti-obesity medications with the Lose It! and Live It! phases: medication comparisons, GI symptom management, muscle preservation, stopping therapy safely, and 7-day Higher-Protein meal plans.',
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
    const category = classifyChapterCategory(cfg.id, ch.title, ch.subtitle, ch.text);
    const keywords = extractChapterKeywords(ch.text);
    const wordCount = ch.text.split(/\s+/).filter(Boolean).length;
    return {
      index: idx,
      label: ch.label,
      title: ch.title,
      subtitle: ch.subtitle,
      category,
      chars: ch.text.length,
      readMinutes: Math.max(2, Math.round(wordCount / 230)),
      excerpt: makeCleanExcerpt(ch.text, 210),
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
    credentials: cfg.credentials,
    sourceFile: fileName,
    overview: cfg.overview,
    chars: totalChars,
    chapters,
  });

  // 1. Complete Book entry
  glpInfoItems.push({
    id: cfg.id,
    kind: 'glp_book',
    name: cfg.title,
    fullName: `${cfg.author} · ${chapters.length} Chapters`,
    aka: `GLP-1 Semaglutide Tirzepatide Ozempic Wegovy Mounjaro Zepbound ${chapters.map((c) => `${c.title} ${c.subtitle}`).join(' ')}`,
    category: 'Clinical Books',
    overview: cfg.overview,
    bookId: cfg.id,
    bookShortTitle: cfg.shortTitle,
    chapterIndex: 0,
    chapterCount: chapters.length,
    source: cfg.author,
  });
}

// 2. Individual Chapter entries
for (const book of books) {
  for (const ch of book.chapters) {
    glpInfoItems.push({
      id: `${book.id}__ch-${ch.index}`,
      kind: 'glp_book',
      name: ch.title,
      fullName: `${book.shortTitle} · ${ch.label} · ${book.author}`,
      aka: `${book.title} ${ch.subtitle} ${book.author} GLP-1 ${ch.keywords}`,
      category: ch.category,
      overview: `${ch.subtitle}. ${ch.excerpt}`,
      bookId: book.id,
      bookShortTitle: book.shortTitle,
      chapterLabel: ch.label,
      chapterIndex: ch.index,
      chapterCount: book.chapters.length,
      source: `${book.shortTitle} (${book.author})`,
    });
  }
}

fs.writeFileSync(OUT_JSON, JSON.stringify({ books }, null, 0), 'utf8');

const tsContent = `import { Compound } from '@/types';

/**
 * Generated strictly from the 5 .md files in C:\\Peptide\\KB_PDF\\Youetube_videos_Transcripts\\GLP
 * (ignoring .pdf and .epub files). Full chapter bodies are served via /api/glp-library
 * and indexed in ragService.ts.
 */
export const glpInfoItems: Compound[] = ${JSON.stringify(glpInfoItems, null, 2)};
`;

fs.writeFileSync(OUT_TS, tsContent, 'utf8');

console.log(`\nSuccessfully built clean GLP-1 library!`);
for (const b of books) {
  console.log(` - ${b.shortTitle}: ${b.chapters.length} chapters, ${b.chars.toLocaleString()} cleaned chars`);
}
console.log(`Total glpLibrary.json size: ${(fs.statSync(OUT_JSON).size / 1024).toFixed(1)} KB`);
console.log(`Total glpInfo.ts size: ${(fs.statSync(OUT_TS).size / 1024).toFixed(1)} KB (${glpInfoItems.length} KB cards)`);
