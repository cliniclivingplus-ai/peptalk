import fs from 'fs';
import path from 'path';

const GLP_DIR = 'C:/Peptide/KB_PDF/Youetube_videos_Transcripts/GLP';
const TRANSCRIPTS_DIR = path.join(GLP_DIR, 'transcripts');
const OUT_JSON = 'C:/Peptide/src/lib/data/glpLibrary.json';
const OUT_TS = 'C:/Peptide/src/lib/data/glpInfo.ts';

// Strictly take ONLY .md files into consideration for the books directory
const mdFiles = fs
  .readdirSync(GLP_DIR)
  .filter((f) => path.extname(f).toLowerCase() === '.md')
  .sort();

if (mdFiles.length === 0) {
  throw new Error(`No .md files found in ${GLP_DIR}`);
}

console.log(`Processing ONLY .md book files (${mdFiles.length} found):`, mdFiles);

function cleanMarkdown(raw, chapterTitleToStrip = '') {
  let s = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  s = s.replace(/<!--\s*Start of picture text\s*-->([\s\S]*?)<!--\s*End of picture text\s*-->/gi, (_, inner) => {
    const cleanedInner = inner.replace(/<br\s*\/?>/gi, ' ').replace(/OceanofPDF\.com/gi, '').trim();
    if (cleanedInner.length > 40 && /[A-Za-z]{4,}\s+[A-Za-z]{4,}/.test(cleanedInner)) {
      return `\n> ${cleanedInner}\n`;
    }
    return '';
  });

  s = s
    .replace(/<e\b/g, 'The')
    .replace(/<erapy\b/g, 'Therapy')
    .replace(/<at\b/g, 'That')
    .replace(/<rows\b/g, 'Throws')
    .replace(/<ere\b/g, 'There')
    .replace(/<ese\b/g, 'These')
    .replace(/<ose\b/g, 'Those');

  s = s
    .replace(/^.*OceanofPDF\.com.*$/gim, '')
    .replace(/^.*GO TO NOTE REFERENCE IN TEXT.*$/gim, '')
    .replace(/^.*textpublishing\.com\.au.*$/gim, '')
    .replace(/^CHAPTER\s+\d+\s+\*\*[^*\n]+\*\*\s+\d+\s*$/gm, '')
    .replace(/^\d+\s+PART\s+\d+\s+\*\*[^*\n]+\*\*\s*$/gm, '');

  s = s
    .replace(/<dt[^>]*>([\s\S]*?)<\/dt>/gi, '\n**$1**: ')
    .replace(/<dd[^>]*>([\s\S]*?)<\/dd>/gi, '$1\n')
    .replace(/<\/?(?:dl|hgroup|aside)[^>]*>/gi, '\n');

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

  const mergedLines = [];
  for (let i = 0; i < rawLines.length; i++) {
    const cur = rawLines[i];
    const trimmed = cur.trim();
    const hMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);

    if (hMatch) {
      const innerPlain = hMatch[2].replace(/\*\*/g, '').replace(/_/g, '').trim();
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

      let cleanH = hMatch[2]
        .replace(/^\*\*(.+)\*\*$/, '$1')
        .replace(/\s*—\s*/g, ': ')
        .replace(/\s{2,}/g, ' ')
        .trim();

      const level = Math.min(hMatch[1].length, 4);
      mergedLines.push(`${'#'.repeat(level)} ${cleanH}`);
      continue;
    }

    const stepBoldMatch = trimmed.match(/^\*\*(Step\s+(?:One|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten|\d+):?)\*\*\s*(.+)$/i);
    if (stepBoldMatch && stepBoldMatch[2].length < 85 && !/[.!?]$/.test(stepBoldMatch[2].trim())) {
      const label = stepBoldMatch[1].endsWith(':') ? stepBoldMatch[1] : `${stepBoldMatch[1]}:`;
      mergedLines.push(`#### ${label} ${stepBoldMatch[2].trim()}`);
      continue;
    }

    mergedLines.push(cur);
  }

  s = mergedLines.join('\n');
  s = s.replace(/^#{1,6}\s+\*?\*?([A-Z])\*?\*?\s*\n+([a-z])/gm, '$1$2');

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

const CLINICAL_TERMS = [
  'semaglutide', 'tirzepatide', 'retatrutide', 'liraglutide', 'dulaglutide', 'orforglipron', 'cagrilintide',
  'ozempic', 'wegovy', 'rybelsus', 'mounjaro', 'zepbound', 'saxenda', 'victoza', 'trulicity', 'phentermine',
  'nausea', 'constipation', 'vomiting', 'diarrhea', 'reflux', 'heartburn', 'bloating', 'sulfur burps',
  'pancreatitis', 'gallbladder', 'gallstones', 'cholelithiasis', 'thyroid', 'medullary', 'gastroparesis', 'anesthesia', 'surgery',
  'hair loss', 'telogen', 'ozempic face', 'loose skin', 'muscle loss', 'sarcopenia', 'lean mass', 'dexa',
  'protein', 'fiber', 'hydration', 'electrolytes', 'creatine', 'collagen', 'magnesium', 'berberine', 'probiotics',
  'food noise', 'dopamine', 'cravings', 'binge', 'alcohol', 'visceral fat', 'fatty liver', 'masld', 'mash', 'insulin resistance', 'a1c',
  'pcos', 'menopause', 'perimenopause', 'psoriatic arthritis', 'taltz', 'fertility', 'pregnancy', 'breastfeeding', 'testosterone',
  'titration', 'microdosing', 'tapering', 'stopping', 'maintenance', 'regain', 'plateau', 'compounded', 'insurance',
];

function extractChapterKeywords(text) {
  const headings = [];
  for (const line of text.split('\n')) {
    const m = line.trim().match(/^#{1,6}\s+(.+)$/);
    if (m) {
      const h = m[1].replace(/[*_`]/g, '').trim();
      if (h.length > 3 && h.length < 110) headings.push(h);
    }
  }
  const lower = text.toLowerCase();
  const matchedTerms = CLINICAL_TERMS.filter((t) => lower.includes(t));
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
    { label: 'Chapters 1-5', title: 'Phase 1 (Lose It!): 15 Core Habits', subtitle: 'Two-week behavioral jump-start habits to add, break, and bonus habits', start: 131, end: 1130 },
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

// Curated clinical metadata for all 29 GLP-1 Video & Podcast Transcripts
const TRANSCRIPT_METADATA = {
  '1yoXuUCTIm0': {
    title: 'When to Escalate or Reduce Your GLP-1 Dose',
    speaker: 'Spencer Nadolsky, DO (Obesity Medicine & Lipidology)',
    category: 'Dosing & Side Effects',
    overview:
      'Clinical decision framework contrasting rigid clinical-trial escalation schedules against individualized real-world titration based on GI tolerability (0-5 symptom scoring) and weekly rate of weight loss.',
  },
  'uPKv-KgeTck': {
    title: 'Common Clinical Mistakes on Wegovy & Zepbound and What Works',
    speaker: 'Spencer Nadolsky, DO (Obesity Medicine & Lipidology)',
    category: 'Dosing & Side Effects',
    overview:
      'Practical breakdown of preventable errors on semaglutide and tirzepatide, including premature dose escalation, inadequate protein and hydration intake, skipping strength training, and mismanaging constipation.',
  },
  'oHORLChYKww': {
    title: 'Ten Drug, Supplement & Dietary Interactions to Avoid on Semaglutide or Tirzepatide',
    speaker: 'Clinical Pharmacology Safety Briefing',
    category: 'Dosing & Side Effects',
    overview:
      'Safety review of medications, hypoglycemic agents, oral narrow-therapeutic-index drugs affected by delayed gastric emptying, alcohol, and high-grease meals that compound adverse events on Ozempic or Mounjaro.',
  },
  'BBY0-1RVvMk': {
    title: 'Department of Medicine Grand Rounds: Anti-Obesity Medications Beyond the Scale',
    speaker: 'Department of Medicine Grand Rounds',
    category: 'Pharmacology & Mechanisms',
    overview:
      'Academic Grand Rounds lecture examining incretin pharmacology, cardiovascular (SELECT), renal, hepatic (MASH), heart failure (HFpEF), and sleep apnea outcomes of modern anti-obesity pharmacotherapy.',
  },
  'yGdGe6REwXI': {
    title: 'Obesity Medicine & GLP-1 Agonists in Clinical Practice',
    speaker: 'The Curbsiders Internal Medicine Podcast',
    category: 'Candidacy, Labs & Prescribing',
    overview:
      'Physician-to-physician internal medicine review covering obesity staging, patient counseling, selecting between semaglutide and tirzepatide, insurance navigation, side-effect mitigation, and perioperative management.',
  },
  'G1VzJfwvaS4': {
    title: 'Skeletal Muscle Physiology, Protein & Resistance Training on GLP-1 Drugs',
    speaker: 'Stuart Phillips, PhD (McMaster University)',
    category: 'Nutrition, Protein & Exercise',
    overview:
      'In-depth muscle physiology discussion analyzing fat-free mass vs. true skeletal muscle changes during GLP-1 weight loss, optimal leucine/protein dosing thresholds, and why progressive resistance exercise is non-negotiable.',
  },
  'd2Q8njvAxEk': {
    title: 'Clinical Prescribing of Semaglutide, Tirzepatide & Wegovy in Metabolic Syndrome',
    speaker: 'Ambrish Mithal, MD, DM (Endocrinology)',
    category: 'Candidacy, Labs & Prescribing',
    overview:
      'Endocrinology perspective on central craving suppression, visceral adiposity in South Asian and high-risk metabolic phenotypes, medical supervision vs. unmonitored cosmetic use, and baseline screening.',
  },
  'fFJ6ZooTUkI': {
    title: 'Preventing Weight Regain & Designing Long-Term GLP-1 Maintenance',
    speaker: 'Angela Fitch, MD (Obesity Medicine Association)',
    category: 'Stopping & Maintenance',
    overview:
      'Obesity medicine specialist analysis of why abrupt discontinuation triggers neurohormonal weight regain, alongside structured maintenance dosing, spacing, nutrition, and metabolic monitoring strategies.',
  },
  'eQciB4RLX20': {
    title: 'Retatrutide Clinical Trial Data & Triple-Agonist Pharmacology Explained',
    speaker: 'Ania Jastreboff, MD, PhD (Yale School of Medicine) & Ted Kyle, RPh',
    category: 'Pharmacology & Mechanisms',
    overview:
      'Lead investigator Dr. Ania Jastreboff breaks down Retatrutide (GLP-1/GIP/glucagon triple agonist) clinical trial efficacy, hepatic steatosis resolution, glucagon-mediated energy expenditure, and tolerability.',
  },
  'xotqOMm7tjc': {
    title: 'Polycystic Ovary Syndrome (PCOS), Insulin Resistance & Tirzepatide',
    speaker: 'Metabolic & Reproductive Medicine Review',
    category: 'Mindset & Special Populations',
    overview:
      'Clinical examination of hyperinsulinemia and androgen excess in PCOS, emerging evidence for tirzepatide and GLP-1 agonists in ovulatory and metabolic restoration, fertility precautions, and coverage pathways.',
  },
  'HiWETOFethU': {
    title: 'Concomitant Tirzepatide (Zepbound) & Ixekizumab (Taltz) in Psoriatic Arthritis',
    speaker: 'Rheumatology & Metabolic Clinical Review',
    category: 'Mindset & Special Populations',
    overview:
      'Overview of dual inflammatory and metabolic targeting combining IL-17A inhibition with GIP/GLP-1 therapy in patients presenting with comorbid psoriatic arthritis and obesity.',
  },
  '-bQRZZuy2lo': {
    title: 'Evaluating & Breaking Weight-Loss Plateaus on Maximum-Dose GLP-1s',
    speaker: 'Spencer Nadolsky, DO (Obesity Medicine & Lipidology)',
    category: 'Dosing & Side Effects',
    overview:
      'Stepwise diagnostic protocol when weight loss stalls on semaglutide or tirzepatide: reassessing body composition, hidden caloric creep, switching single-to-dual agonists, or layering adjunct pharmacotherapy.',
  },
  'fXKHtChl0M0': {
    title: 'Defended Fat Mass Set Points, Individualized GLP-1 Dosing & Plateaus',
    speaker: 'Ania Jastreboff, MD, PhD (Yale School of Medicine)',
    category: 'Dosing & Side Effects',
    overview:
      'Yale obesity researcher Dr. Ania Jastreboff explains hypothalamic defended fat mass regulation, why biological plateaus represent a new equilibrium rather than drug failure, and how clinicians tailor titration.',
  },
  'CUNeqUYYaL8': {
    title: 'Evidence-Based Nausea Relief & GI Management on GLP-1 Agonists',
    speaker: 'Tamara Quattlebaum, MD (Obesity Medicine Podcast)',
    category: 'Dosing & Side Effects',
    overview:
      'Targeted clinical strategies to prevent and treat GLP-1-induced nausea, early satiety, reflux, and emesis through meal volume pacing, dietary fat moderation, hydration timing, dose holds, and antiemetics.',
  },
  '9s53IETVps8': {
    title: 'Preventing & Reversing Hair Shedding (Telogen Effluvium) on GLP-1 Therapy',
    speaker: 'Spencer Nadolsky, DO (Obesity Medicine & Lipidology)',
    category: 'Dosing & Side Effects',
    overview:
      'Clinical explanation of rapid-weight-loss telogen effluvium vs. androgenetic alopecia on GLP-1s, covering ferritin/iron/zinc/thyroid labs, protein thresholds, rate-of-loss moderation, and topical/oral minoxidil.',
  },
  'UairbGF56NE': {
    title: 'GLP-1 One-Year Clinical Update: Side Effects, Neuropsychiatric Safety & Access',
    speaker: 'Mayo Clinic Health Matters Podcast',
    category: 'Dosing & Side Effects',
    overview:
      'Mayo Clinic review of real-world one-year persistence, gastrointestinal and biliary adverse effects, mood/neuropsychiatric safety monitoring, cost barriers, and patient expectations.',
  },
  'L9nhfr-VtP0': {
    title: 'Cholelithiasis & Gallbladder Risk Management in the GLP-1 Era',
    speaker: 'Shashank Joshi, MD, DM (Endocrinology, JPEF 2026)',
    category: 'Dosing & Side Effects',
    overview:
      'Medical conference lecture detailing biliary stasis, gallstone formation, and acute cholecystitis mechanisms during rapid GLP-1-induced weight loss, plus screening and ursodeoxycholic acid considerations.',
  },
  'EmFslXf_-1U': {
    title: 'How to Lose Fat on GLP-1 Medications Without Losing Skeletal Muscle',
    speaker: 'Rocio Salas-Whalen, MD (Endocrinology & Obesity Medicine)',
    category: 'Nutrition, Protein & Exercise',
    overview:
      'Endocrinologist Dr. Rocio Salas-Whalen details body-composition monitoring (DEXA/InBody), hitting 100g+ daily protein, strength training, and avoiding over-suppression of appetite during titration.',
  },
  'GlhLp0DaJSw': {
    title: 'Separating Clinical Evidence from Myths on Semaglutide & Weight-Loss Drugs',
    speaker: 'Garth Davis, MD (Bariatric & Metabolic Surgery)',
    category: 'Pharmacology & Mechanisms',
    overview:
      'Bariatric surgeon Dr. Garth Davis evaluates trial outcomes, muscle-loss controversies, dietary quality, cardiovascular protection, and how modern incretins compare with surgical and lifestyle interventions.',
  },
  'SPbZmFMpEqs': {
    title: 'Stopping GLP-1 Medications: Nutritional & Behavioral Strategies Against Regain',
    speaker: 'Mayo Clinic On Nutrition Podcast',
    category: 'Stopping & Maintenance',
    overview:
      'Mayo Clinic dietitian and clinical discussion on what happens physiologically when stopping GLP-1 therapy, building high-satiety nutrition and resistance habits beforehand, and structured tapering.',
  },
  'gCChyYySL74': {
    title: 'Nutrient-Stimulated Hormone Biology, Appetite Regulation & Coming Off GLP-1s',
    speaker: 'Robert Kushner, MD (Northwestern University Feinberg School of Medicine)',
    category: 'Stopping & Maintenance',
    overview:
      'STEP-trial investigator Dr. Robert Kushner discusses gut-brain appetite signaling, patient heterogeneity in response, managing GI adverse events, and clinical realities of long-term maintenance vs. discontinuation.',
  },
  'UF3tse9TG3k': {
    title: 'Reversing Metabolic Syndrome, Visceral Adiposity & Cardiometabolic Risk',
    speaker: 'Mauricio Gonzalez, MD (Internal & Obesity Medicine)',
    category: 'Pharmacology & Mechanisms',
    overview:
      'Comprehensive clinical conversation on early aggressive management of ApoB/lipids, insulin resistance, hypertension, visceral fat, exercise physiology, and integrating GLP-1 pharmacotherapy safely.',
  },
  'ZW7wCl66tWs': {
    title: 'Abdominal Adiposity, Fatty Liver (MASLD/MASH) & GLP-1 Therapy in Diabetes',
    speaker: 'Anoop Misra, MD (Endocrinology & Diabetes)',
    category: 'Pharmacology & Mechanisms',
    overview:
      'Detailed analysis of ectopic hepatic and pancreatic fat, thin-outside-fat-inside metabolic phenotypes, and how GLP-1 and dual GIP/GLP-1 agonists resolve liver steatosis and glycemic dysregulation.',
  },
  'g2gCpBmqJxY': {
    title: 'Menopause Weight Gain, Estrogen Decline & GLP-1 Combination Care',
    speaker: 'Angela Fitch, MD (Obesity Medicine)',
    category: 'Mindset & Special Populations',
    overview:
      'Clinical deep dive into perimenopausal visceral fat redistribution, insulin resistance, and sarcopenia, including how GLP-1 medications pair synergistically with menopause hormone therapy (MHT) and strength work.',
  },
  'XPKMlacEO_0': {
    title: 'Combination Obesity Pharmacotherapy: Pairing Tirzepatide with Phentermine',
    speaker: 'Board-Certified Obesity Medicine Clinical Guide',
    category: 'Candidacy, Labs & Prescribing',
    overview:
      'Specialist walkthrough on rationale, cardiovascular screening, blood-pressure/heart-rate monitoring, and clinical scenarios for combining low-dose sympathomimetic therapy with Zepbound.',
  },
  'OnwqcV5ffgI': {
    title: 'Food Noise, Willpower Myths & Retatrutide Mechanisms',
    speaker: 'Ania Jastreboff, MD, PhD (Yale School of Medicine)',
    category: 'Pharmacology & Mechanisms',
    overview:
      'Yale investigator Dr. Ania Jastreboff explains the neurobiology of intrusive food noise, why obesity is neurometabolic rather than a willpower deficit, and how multi-receptor incretins quiet central food cue reactivity.',
  },
  'a9BMq1LeYr0': {
    title: 'How Semaglutide & Tirzepatide Act on Brain Reward & Satiety Circuits',
    speaker: 'Endocrinology Clinical Interview',
    category: 'Pharmacology & Mechanisms',
    overview:
      'Clinical discussion on hypothalamic and mesolimbic GLP-1/GIP signaling, cardiovascular and renal risk reduction, muscle preservation caveats, and safe physician-guided prescribing.',
  },
  'getpodcast.com_managing-adverse-effects-of-obesity-medications_949aadbda6': {
    title: 'Managing Adverse Effects of Anti-Obesity Medications',
    speaker: 'Robert Kushner, MD & Mary McDermott, MD (JAMA Clinical Reviews)',
    category: 'Dosing & Side Effects',
    overview:
      'JAMA clinical review synthesizing evidence-based prevention, counseling, dietary modification, and dose-adjustment protocols for gastrointestinal, biliary, and nutritional adverse events on GLP-1 therapy.',
  },
  'pocketcasts.com_9b2e8114-40c2-43f7-8228-d0d5c34b4038': {
    title: 'GLP-1 Receptor Agonists: Side Effects, Dose Titration & Dietary Strategy',
    speaker: 'Spencer Nadolsky, DO (Sigma Nutrition Radio)',
    category: 'Nutrition, Protein & Exercise',
    overview:
      'In-depth clinical nutrition and medical podcast examining trial vs. real-world titration, lean body mass preservation, protein and fiber targets, GI side-effect mitigation, and maintenance strategies.',
  },
  'www.globalplayer.com_7Drrbh8': {
    title: 'Obesity Isn’t a Willpower Problem: Neurobiology & Role of GLP-1s',
    speaker: 'Spencer Nadolsky, DO & Tyna Moore, ND, DC (The Dr. Tyna Show)',
    category: 'Pharmacology & Mechanisms',
    overview:
      'Clinical conversation examining why obesity is driven by neurohormonal regulation rather than willpower, alongside real-world GLP-1 prescribing, microdosing debates, lean mass preservation, and metabolic resilience.',
  },
  'www.hcplive.com_diabetes-dialogue-nutrition-medication-and-treatment-in-obesity-': {
    title: 'Diabetes Dialogue: Nutrition, Medication & Complication-Centric Obesity Care',
    speaker: 'Elizabeth Bauer, MD, Diana Isaacs, PharmD & Natalie Bellini, DNP (HCPLive)',
    category: 'Candidacy, Labs & Prescribing',
    overview:
      'AACE clinical review of the updated adiposity-based chronic disease algorithm, complication-targeted pharmacotherapy (MASLD/MASH, OSA, diabetes), emerging dual/combination incretins (mazdutide, CagriSema), GI tolerability, and post-bariatric GLP-1 use.',
  },
  'pocketcasts.com_4d7b0d68-4557-4774-868e-43857cf3337b': {
    title: 'GLP-1 Side Effects Aren’t Inevitable: Clinical Prevention & Troubleshooting',
    speaker: 'Matthea Rentea, MD & Elizabeth McGann (The Holistic GLP-1 Podcast)',
    category: 'Dosing & Side Effects',
    overview:
      'Board-certified obesity medicine physician Dr. Matthea Rentea details proactive prevention and clinical management of nausea, constipation, reflux, fatigue, and food aversions through individualized titration, meal timing, and hydration.',
  },
  'pocketcasts.com_f830b9f6-c6e0-45eb-a229-c867e710052a': {
    title: 'Nutrition for Endogenous Satiety, Gut Hormones & Weight Loss',
    speaker: 'Federica Amati, PhD, MPH, RNutr & Simon Hill (The Proof Podcast)',
    category: 'Nutrition, Protein & Exercise',
    overview:
      'Deep dive into dietary satiety signaling, intact cellular fiber, protein distribution, polyphenol-rich whole foods, ultra-processed food engineering, and nutritional foundations supporting sustainable weight management alongside or beyond GLP-1 therapy.',
  },
  'obesity-a-disease.castos.com_episode-51-clinical-conversations-better-together-e': {
    title: 'Better Together: Combination Pharmacotherapy for Obesity Management',
    speaker: 'Angela Fitch, MD & Nicholas Pennings, DO (Obesity Medicine Association)',
    category: 'Candidacy, Labs & Prescribing',
    overview:
      'Obesity Medicine Association leaders Dr. Angela Fitch and Dr. Nicholas Pennings explore multi-pathway combination anti-obesity therapies, pairing GLP-1 agonists with complementary agents to overcome plateaus and address heterogeneous pathophysiology.',
  },
  'podcasts.apple.com_id1823944404_ep01': {
    title: 'GLP-1 Receptor Agonists, Brain Appetite Pathways & Weight Regain (Ep. 01)',
    speaker: 'Michael Schwartz, MD (University of Washington · The GLP-1 Podcast Show)',
    category: 'Pharmacology & Mechanisms',
    overview:
      'Neuroendocrinologist Dr. Michael Schwartz explains central hypothalamic appetite regulation, continuous receptor activation by long-acting GLP-1 agonists, adaptive metabolic defense during weight loss, and strategies to prevent post-treatment regain.',
  },
  'podcasts.apple.com_id1823944404_ep02': {
    title: 'Origins of the Incretin Effect, GLP-1 Discovery & Multi-Agonists (Ep. 02)',
    speaker: 'Michael Nauck, MD (Ruhr-University Bochum · The GLP-1 Podcast Show)',
    category: 'Pharmacology & Mechanisms',
    overview:
      'Incretin pioneer Dr. Michael Nauck traces the scientific foundation of the incretin effect, DPP-4 vs. GLP-1 receptor pharmacology, cardiovascular protection, and the transition toward next-generation dual and triple agonists.',
  },
  'podcasts.apple.com_id1823944404_ep03': {
    title: 'Discovery of GLP-1 & Molecular Mechanisms in Modern Medicine (Ep. 03)',
    speaker: 'Jens Juul Holst, MD, DMSc (University of Copenhagen · The GLP-1 Podcast Show)',
    category: 'Pharmacology & Mechanisms',
    overview:
      'GLP-1 co-discoverer Dr. Jens Juul Holst details the discovery of glucagon-like peptide-1, postprandial insulin and glucagon regulation, gut-brain satiety signaling, cardiovascular outcomes, and broader systemic effects.',
  },
  'podcasts.apple.com_id1823944404_ep04': {
    title: 'Next-Generation Dual/Triple Agonists, Oral GLP-1s & Titration (Ep. 04)',
    speaker: 'Ken Fujioka, MD (Scripps Clinic · The GLP-1 Podcast Show)',
    category: 'Dosing & Side Effects',
    overview:
      'Clinical trialist Dr. Ken Fujioka examines multi-hormone satiety combinations, glucagon receptor integration, oral GLP-1 alternatives, practical dose-titration pacing for nausea mitigation, and long-term weight maintenance.',
  },
  'podcasts.apple.com_id1823944404_ep05': {
    title: 'Clinical Nutrition, Meal Timing & Muscle Preservation on GLP-1s (Ep. 05)',
    speaker: 'Melissa Mitri, MS, RD (The GLP-1 Podcast Show)',
    category: 'Nutrition, Protein & Exercise',
    overview:
      'Registered dietitian Melissa Mitri outlines practical nutrition counseling for reduced-appetite GLP-1 patients: prioritizing nutrient density over calorie counting, meal timing for GI relief, protein targets, and sustainable habit formation.',
  },
  'podcasts.apple.com_id1823944404_ep06': {
    title: 'GLP-1 Game Changers: Chronic Disease Care, Surgery & Stigma (Ep. 06)',
    speaker: 'Caroline Apovian, MD (Harvard Medical School · The GLP-1 Podcast Show)',
    category: 'Candidacy, Labs & Prescribing',
    overview:
      'Harvard obesity medicine leader Dr. Caroline Apovian discusses adipose tissue inflammation, comparing modern incretins with metabolic surgery, cardiovascular outcome evidence, access barriers, and risks of unsupervised cosmetic use.',
  },
  'podcasts.apple.com_id1823944404_ep07': {
    title: 'Personalized GLP-1 Dosing Strategy & Metabolic Signaling (Ep. 07)',
    speaker: 'Catherine Toomer, MD (Total Weight Care Institute · The GLP-1 Podcast Show)',
    category: 'Dosing & Side Effects',
    overview:
      'Drawing on 15+ years of GLP-1 clinical prescribing, Dr. Catherine Toomer covers individualized dosing schedules, insulin resistance reversal, central hunger signaling, and proactive gastrointestinal side-effect management.',
  },
  'podcasts.apple.com_id1823944404_ep08': {
    title: 'GLP-1 Microdosing Strategy, Biomarkers & Cardiometabolic Health (Ep. 08)',
    speaker: 'Jason Itri, MD, PhD (Longevity Health Clinic · The GLP-1 Podcast Show)',
    category: 'Dosing & Side Effects',
    overview:
      'Dr. Jason Itri evaluates lower-dose precision GLP-1 prescribing for cardiometabolic optimization, systemic inflammation, insulin sensitivity, impulsive eating control, biomarker tracking, and lean mass protection.',
  },
  'podcasts.apple.com_id1823944404_ep09': {
    title: 'Preserving Skeletal Muscle & Bone Mass During GLP-1 Treatment (Ep. 09)',
    speaker: 'Sandra Christensen, MSN, ARNP, FOMA (The GLP-1 Podcast Show)',
    category: 'Nutrition, Protein & Exercise',
    overview:
      'OMA trustee Sandra Christensen distinguishes fat mass from fat-free mass loss on GLP-1 therapy, detailing sarcopenia and bone-density safeguards, protein distribution, progressive resistance training, and body-composition monitoring.',
  },
  'podcasts.apple.com_id1823944404_ep10': {
    title: 'Evolution of GLP-1 Science, Glucagon & Multi-Agonist Design (Ep. 10)',
    speaker: 'Richard DiMarchi, PhD (Indiana University · The GLP-1 Podcast Show)',
    category: 'Pharmacology & Mechanisms',
    overview:
      'Peptide therapeutics pioneer Dr. Richard DiMarchi explores molecular engineering of single, dual, and triple agonists, explaining how balanced glucagon and GIP co-agonism enhances hepatic lipid clearance and energy expenditure.',
  },
  'podcasts.apple.com_id1823944404_ep11': {
    title: 'Tirzepatide, HFpEF Heart Failure Outcomes & Cardiac Remodeling (Ep. 11)',
    speaker: 'Christopher Kramer, MD (UVA Cardiology · The GLP-1 Podcast Show)',
    category: 'Pharmacology & Mechanisms',
    overview:
      'UVA Cardiology Chief Dr. Christopher Kramer reviews tirzepatide cardiovascular and HFpEF trial data (~50% reduction in heart-failure events), epicardial adipose reduction, left-ventricular remodeling, and exercise tolerance.',
  },
  'podcasts.apple.com_id1823944404_ep12': {
    title: 'Adiposity-Based Chronic Disease (ABCD) & Complication-Centric Care (Ep. 12)',
    speaker: 'W. Timothy Garvey, MD (UAB Endocrinology · The GLP-1 Podcast Show)',
    category: 'Candidacy, Labs & Prescribing',
    overview:
      'Guideline author Dr. Timothy Garvey explains the Adiposity-Based Chronic Disease diagnostic framework, staging obesity by organ complications rather than BMI alone, and matching second-generation GLP-1s to patient comorbidities.',
  },
  'podcasts.apple.com_id1823944404_ep13': {
    title: 'Weight Health, Body Composition & Personalized Nutrition on GLP-1s (Ep. 13)',
    speaker: 'Ashley Koff, RD (The Better Nutrition Program · The GLP-1 Podcast Show)',
    category: 'Nutrition, Protein & Exercise',
    overview:
      'Dietitian Ashley Koff breaks down weight health vs. scale weight, optimizing digestive function and hydration on incretins, individualized protein pacing, and tracking functional body-composition markers.',
  },
  'podcasts.apple.com_id1823944404_ep14': {
    title: 'Understanding GIP & Glucagon Signaling in Multi-Receptor Agonism (Ep. 14)',
    speaker: 'Jon Campbell, PhD (Duke University · The GLP-1 Podcast Show)',
    category: 'Pharmacology & Mechanisms',
    overview:
      'Duke islet biologist Dr. Jon Campbell examines pancreatic and central GIP biology, weight-independent glycemic actions, hepatic glucagon signaling, and why multi-receptor incretin agonists outperform mono-agonists.',
  },
  'podcasts.apple.com_id1823944404_ep15': {
    title: 'GLP-1 Care, Menopause Metabolism & Muscle Health in Midlife Women (Ep. 15)',
    speaker: 'Michelle Gordon, MD (Thrive Span Medical · The GLP-1 Podcast Show)',
    category: 'Mindset & Special Populations',
    overview:
      'Board-certified obesity physician Dr. Michelle Gordon discusses perimenopausal and menopausal visceral adiposity, estrogen shifts, pairing hormone therapy with GLP-1s, slower weight-loss pacing, protein, fiber, and resistance training.',
  },
  'podcasts.apple.com_id1823944404_ep16': {
    title: 'GLP-1 Receptor Agonists & Semaglutide in Alcohol Use Disorder (Ep. 16)',
    speaker: 'Anders Fink-Jensen, MD, DMSc (University of Copenhagen · The GLP-1 Podcast Show)',
    category: 'Mindset & Special Populations',
    overview:
      'Psychopharmacology professor Dr. Anders Fink-Jensen reviews randomized clinical trial findings showing semaglutide reduces alcohol craving, total alcohol intake, and heavy drinking days via central reward modulation.',
  },
  'podcasts.apple.com_id1823944404_ep17': {
    title: 'Personalizing GLP-1 Dosing: Pharmacokinetics & Titration Models (Ep. 17)',
    speaker: 'Ian Justl Ellis, MD (Voafit · The GLP-1 Podcast Show)',
    category: 'Dosing & Side Effects',
    overview:
      'Dr. Ian Justl Ellis explains weekly GLP-1 half-life accumulation, pharmacokinetic steady states, inter-individual response variability, and guiding dose adjustments using appetite, GI tolerability, and objective body-composition trends.',
  },
  'podcasts.apple.com_id1823944404_ep18': {
    title: 'Obesity Care Beyond Weight Loss: Health-First Goals & Long-Term Therapy (Ep. 18)',
    speaker: 'Michael Crotty, MD (My Best Weight · The GLP-1 Podcast Show)',
    category: 'Stopping & Maintenance',
    overview:
      'Irish obesity clinical lead Dr. Michael Crotty outlines health-centered chronic obesity management, setting realistic expectations, preventing side effects through flexible dosing, movement for lean mass, and long-term maintenance.',
  },
  'podcasts.apple.com_id1823944404_ep19': {
    title: 'Precision GLP-1 Prescribing & Predictors of Treatment Response (Ep. 19)',
    speaker: 'Paul Franks, PhD (Queen Mary University of London · The GLP-1 Podcast Show)',
    category: 'Candidacy, Labs & Prescribing',
    overview:
      'Precision medicine professor Dr. Paul Franks examines biological, genetic, and behavioral heterogeneity in GLP-1 receptor agonist outcomes, limits of polygenic prediction, and equitable precision prescribing frameworks.',
  },
};

function cleanTranscriptText(raw) {
  return raw
    .replace(/\[(?:music|applause|laughter)\]/gi, ' ')
    .replace(/>>/g, ' ')
    // Fix common YouTube ASR pharmaceutical misspellings so search & reading are clean
    .replace(/\b(?:tzepide|tepati|zepatide|terzepatide)\b/gi, 'tirzepatide')
    .replace(/\bzeppbound\b/gi, 'Zepbound')
    .replace(/\b(?:wiggoi|weigovi|wegovi)\b/gi, 'Wegovy')
    .replace(/\b(?:mangaro|bongjaro|monjaro)\b/gi, 'Mounjaro')
    .replace(/\b(?:ozic|obsempic)\b/gi, 'Ozempic')
    .replace(/\b(?:semi-?glutide|semagletide|some\s+agglotide)\b/gi, 'semaglutide')
    .replace(/\bmazda\s+tide\b/gi, 'mazdutide')
    .replace(/\bkangaroo-?linitide\b/gi, 'cagrilintide')
    .replace(/\bmeritide\b/gi, 'MariTide')
    .replace(/\bmatt\s+foreman\b/gi, 'metformin')
    .replace(/\bodansetron\b/gi, 'ondansetron')
    .replace(/\bcomposane\b/gi, 'Compazine')
    .replace(/\bfenergan\b/gi, 'Phenergan')
    .replace(/\bfentamine\s+to\s+a\s+pyramid\b/gi, 'phentermine-topiramate')
    .replace(/\b(?:if\s+you're\s+)?appropriate\s+on\s+natrexone\b/gi, 'bupropion-naltrexone')
    .replace(/\banti-abstee\b/gi, 'anti-obesity')
    .replace(/\bseroriatic\b/gi, 'psoriatic')
    .replace(/\bfenine\b/gi, 'phentermine')
    .replace(/\bYastasterball\b/gi, 'Jastreboff')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function formatSeconds(sec) {
  const total = Math.max(0, Math.floor(sec));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatDurationBadge(sec) {
  const mins = Math.max(1, Math.round(sec / 60));
  if (mins >= 60) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  }
  return `${mins} min`;
}

// ---------------------------------------------------------------------------
// 1. Build Books
// ---------------------------------------------------------------------------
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

  glpInfoItems.push({
    id: cfg.id,
    kind: 'glp_book',
    glpFormat: 'book',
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

// ---------------------------------------------------------------------------
// 2. Build Video & Podcast Transcripts from GLP/transcripts
// ---------------------------------------------------------------------------
const transcripts = [];

if (fs.existsSync(TRANSCRIPTS_DIR)) {
  const txtFiles = fs
    .readdirSync(TRANSCRIPTS_DIR)
    .filter((f) => f.toLowerCase().endsWith('.txt'))
    .sort();

  console.log(`Processing GLP transcripts (${txtFiles.length} found) from ${TRANSCRIPTS_DIR}...`);

  for (const txtFile of txtFiles) {
    const baseName = txtFile.slice(0, -4);
    const keyPrefix = baseName.split(' - ')[0].trim();
    const jsonPath = path.join(TRANSCRIPTS_DIR, `${baseName}.json`);
    const txtPath = path.join(TRANSCRIPTS_DIR, txtFile);

    const rawTxt = fs.readFileSync(txtPath, 'utf8');
    const txtLines = rawTxt.split(/\r?\n/);
    const fallbackTitle = (txtLines[0] || baseName).trim();
    const sourceUrl = (txtLines[1] || '').trim();

    const isYouTube = /youtube\.com|youtu\.be/i.test(sourceUrl);
    let videoId = '';
    if (isYouTube) {
      const m = sourceUrl.match(/[?&]v=([A-Za-z0-9_-]{11})/);
      videoId = m ? m[1] : keyPrefix;
    }

    const meta = TRANSCRIPT_METADATA[videoId || keyPrefix] || {
      title: fallbackTitle.replace(/\s*\|\s*/g, ': ').trim(),
      speaker: isYouTube ? 'Clinical Video Lecture' : 'Clinical Audio Podcast',
      category: 'Pharmacology & Mechanisms',
      overview: 'Clinical GLP-1 lecture and transcript covering obesity pharmacotherapy, dosing, and metabolic outcomes.',
    };

    // Build clean ~65-second timestamped blocks from JSON segments (or fallback to .txt lines)
    const blocks = [];
    let durationSeconds = 0;

    if (fs.existsSync(jsonPath)) {
      const rawSegs = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
      if (Array.isArray(rawSegs) && rawSegs.length > 0) {
        const last = rawSegs[rawSegs.length - 1];
        durationSeconds = Math.round((last.start || 0) + (last.duration || 0));

        let bucketStart = rawSegs[0].start || 0;
        let bucketTexts = [];
        let bucketCharLen = 0;

        const flushBucket = () => {
          const joined = cleanTranscriptText(bucketTexts.join(' '));
          if (joined.length > 20) {
            blocks.push({
              seconds: Math.max(0, Math.floor(bucketStart)),
              timestamp: formatSeconds(bucketStart),
              text: joined,
            });
          }
          bucketTexts = [];
          bucketCharLen = 0;
        };

        for (const seg of rawSegs) {
          const segText = (seg.text || '').trim();
          if (!segText) continue;
          if (bucketTexts.length === 0) {
            bucketStart = seg.start || 0;
          }
          bucketTexts.push(segText);
          bucketCharLen += segText.length + 1;

          const elapsed = (seg.start || 0) - bucketStart;
          const endsSentence = /[.!?]["']?$/.test(segText);
          if ((elapsed >= 55 && endsSentence) || bucketCharLen >= 680 || elapsed >= 85) {
            flushBucket();
          }
        }
        flushBucket();
      }
    }

    // Fallback to .txt parsing if JSON segments were empty
    if (blocks.length === 0) {
      let buf = [];
      let curSec = 0;
      for (const line of txtLines.slice(3)) {
        const m = line.match(/^\[(\d{2}):(\d{2}):(\d{2})\]\s*(.*)$/);
        if (m) {
          const sec = parseInt(m[1], 10) * 3600 + parseInt(m[2], 10) * 60 + parseInt(m[3], 10);
          durationSeconds = Math.max(durationSeconds, sec);
          if (buf.length === 0) curSec = sec;
          buf.push(m[4]);
          if (buf.join(' ').length >= 580) {
            const cleaned = cleanTranscriptText(buf.join(' '));
            if (cleaned) blocks.push({ seconds: curSec, timestamp: formatSeconds(curSec), text: cleaned });
            buf = [];
          }
        }
      }
      if (buf.length > 0) {
        const cleaned = cleanTranscriptText(buf.join(' '));
        if (cleaned) blocks.push({ seconds: curSec, timestamp: formatSeconds(curSec), text: cleaned });
      }
    }

    const fullPlainLower = blocks.map((b) => b.text).join(' ').toLowerCase();
    const matchedKeywords = CLINICAL_TERMS.filter((t) => fullPlainLower.includes(t)).join(' · ');
    const totalChars = blocks.reduce((acc, b) => acc + b.text.length, 0);
    const durationLabel = formatDurationBadge(durationSeconds);
    const id = `glp-video-${(videoId || keyPrefix).replace(/[^A-Za-z0-9_-]/g, '_')}`;

    transcripts.push({
      id,
      title: meta.title,
      speaker: meta.speaker,
      category: meta.category,
      overview: meta.overview,
      url: sourceUrl,
      videoId: videoId || null,
      isYouTube,
      durationSeconds,
      durationLabel,
      chars: totalChars,
      blocks,
    });

    glpInfoItems.push({
      id,
      kind: 'glp_transcript',
      glpFormat: 'video',
      name: meta.title,
      fullName: `${meta.speaker} · ${durationLabel}`,
      aka: `GLP-1 Video Lecture Podcast ${meta.speaker} ${matchedKeywords}`,
      category: meta.category,
      overview: meta.overview,
      videoUrl: sourceUrl,
      videoId: videoId || undefined,
      durationLabel,
      isYouTube,
      source: meta.speaker,
    });
  }
}

// ---------------------------------------------------------------------------
// 3. Append Individual Book Chapters after Books & Video Lectures
// ---------------------------------------------------------------------------
for (const book of books) {
  for (const ch of book.chapters) {
    glpInfoItems.push({
      id: `${book.id}__ch-${ch.index}`,
      kind: 'glp_book',
      glpFormat: 'chapter',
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

fs.writeFileSync(OUT_JSON, JSON.stringify({ books, transcripts }, null, 0), 'utf8');

const tsContent = `import { Compound } from '@/types';

/**
 * Generated from:
 *  - ${books.length} GLP-1 clinical .md books in C:\\Peptide\\KB_PDF\\Youetube_videos_Transcripts\\GLP
 *  - ${transcripts.length} GLP-1 video & podcast transcripts in C:\\Peptide\\KB_PDF\\Youetube_videos_Transcripts\\GLP\\transcripts
 * Full chapter and transcript bodies live server-side in glpLibrary.json (served via /api/glp-library and indexed in ragService.ts).
 */
export const glpInfoItems: Compound[] = ${JSON.stringify(glpInfoItems, null, 2)};
`;

fs.writeFileSync(OUT_TS, tsContent, 'utf8');

console.log(`\nSuccessfully built complete GLP-1 Knowledge Base!`);
console.log(` - Clinical Books: ${books.length} (${books.reduce((a, b) => a + b.chapters.length, 0)} chapters)`);
console.log(` - Video & Podcast Lectures: ${transcripts.length} (${transcripts.filter((t) => t.isYouTube).length} YouTube + ${transcripts.filter((t) => !t.isYouTube).length} Podcasts)`);
console.log(` - Total glpLibrary.json size: ${(fs.statSync(OUT_JSON).size / 1024).toFixed(1)} KB`);
console.log(` - Total glpInfo.ts size: ${(fs.statSync(OUT_TS).size / 1024).toFixed(1)} KB (${glpInfoItems.length} total KB cards)`);
