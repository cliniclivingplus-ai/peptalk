import { Compound } from "@/types";

export const clinicalGuides: Compound[] = [
  {
    id: "peptides-for-dummies",
    kind: "guide",
    name: "Foundations of Clinical Peptide Pharmacology",
    fullName: "Receptor Classes, Signal Cascades, Cold-Chain Handling & Stacking Principles",
    category: "Foundations & Primer",
    overview:
      "Core primer covering peptide biochemistry, major therapeutic classes (GH secretagogues, tissue repair, metabolic incretins, nootropics), receptor signaling kinetics, lyophilization, and purity verification.",
    body: `## 1. Core Biochemistry & Definitions

Peptides are short chains of amino acids linked by peptide bonds (typically 2 to 50 amino acids). Endogenous signaling molecules such as insulin, GLP-1, GHRH, and thymic factors act as targeted ligands for cell-surface receptors, regulating metabolic, endocrine, immune, and regenerative pathways with high receptor specificity.

### Key Pharmacological Classes

| Class | Primary Mechanism | Representative Compounds |
|---|---|---|
| **Incretin & Metabolic Agonists** | GLP-1, GIP, glucagon, and amylin receptor agonism for glycemic control, satiety, and visceral fat reduction | Semaglutide, Tirzepatide, Retatrutide, Cagrilintide, MOTS-c |
| **GH Axis Secretagogues** | Pituitary GHRH and GHS-R1a stimulation preserving physiological pulsatile GH secretion | CJC-1295 (No DAC), Ipamorelin, Tesamorelin, Sermorelin |
| **Tissue Repair & Cytoprotection** | Angiogenesis, fibroblast migration, nitric oxide modulation, and NF-kB downregulation | BPC-157, TB-500 (Thymosin Beta-4), KPV, GHK-Cu |
| **Cognitive & Neurotrophic** | BDNF/NGF upregulation, melanocortin and GABAergic modulation | Semax, Selank, Dihexa, Cerebrolysin |
| **Sleep & Circadian Regulation** | Pineal melatonin rhythm restoration and slow-wave sleep architecture support | Epitalon, DSIP |

## 2. Receptor Signaling & Pharmacokinetics

1. **Receptor Binding:** Engineered or endogenous peptides bind target G-protein-coupled receptors (GPCRs) or growth-factor receptors with nanomolar affinity.
2. **Intracellular Cascade:** Receptor activation triggers downstream second messengers (cAMP, PKA, PI3K/Akt, MAPK, or JAK/STAT pathways).
3. **Proteolytic Clearance:** Native peptides are rapidly cleaved by dipeptidyl peptidase-4 (DPP-4) and neutral endopeptidases. Structural modifications (such as fatty-acid acylation for albumin binding in semaglutide/tirzepatide or D-amino acid substitutions in ipamorelin) extend plasma half-life from minutes to hours or days.

## 3. Clinical Handling & Preparation Standards

- **Lyophilized Stability:** Freeze-dried peptides remain stable stored cold and protected from UV light prior to reconstitution.
- **Bacteriostatic Diluent:** Reconstitute injectable multi-dose vials using sterile bacteriostatic water (0.9% benzyl alcohol) injected gently down the glass wall without shaking or foaming.
- **Cold-Chain Storage:** Store reconstituted solutions refrigerated at 2°C to 8°C and discard after the protocol's validated stability window (typically 28 days).
- **Analytical Verification:** Pharmaceutical and research standards require third-party HPLC purity verification (≥98%) alongside mass spectrometry identity confirmation and endotoxin screening.`,
    source: "PepTalk Clinical Curriculum",
  },
  {
    id: "top-10-peptides",
    kind: "guide",
    name: "Top 10 Investigational & Clinical Peptides Overview",
    fullName: "Comparative Summary of Primary Metabolic, Regenerative, Immune & Cognitive Peptides",
    category: "Clinical Overviews",
    overview:
      "Structured reference comparing the ten most widely studied peptides in metabolic medicine, tissue repair, dermatology, mitochondrial bioenergetics, and neuroprotection.",
    body: `## Comparative Clinical Matrix

| Rank | Compound | Classification | Primary Pathway & Clinical Context |
|---|---|---|---|
| **01** | **Retatrutide (GLP-3RT)** | Metabolic Triple Agonist | Simultaneous GLP-1, GIP, and glucagon receptor agonism; ~24% mean weight reduction at 48 weeks in Phase 2 trials with hepatic fat clearance |
| **02** | **KPV** | Anti-Inflammatory Tripeptide | C-terminal alpha-MSH fragment (Lys-Pro-Val); inhibits intracellular NF-kB signaling in gut mucosal and dermal inflammation without pigmentary effects |
| **03** | **TB-500** | Regenerative Peptide | Synthetic Thymosin Beta-4 active region; regulates G-actin sequestration, endothelial cell migration, and tissue remodeling |
| **04** | **BPC-157** | Cytoprotective Pentadecapeptide | Gastric-derived stable peptide studied in preclinical models for tendon-to-bone healing, angiogenesis, and NSAID-induced mucosal injury repair |
| **05** | **Melanotan II / PT-141** | Melanocortin Agonists | MC1R/MC4R signaling; PT-141 (bremelanotide) is FDA-approved for central melanocortin-mediated sexual desire |
| **06** | **GHK-Cu** | Copper Tripeptide-1 | Remodels dermal extracellular matrix, upregulates collagen I/III and glycosaminoglycans, and accelerates wound healing |
| **07** | **NAD+** | Cellular Coenzyme | Essential redox cofactor for mitochondrial electron transport, sirtuin (SIRT1-7) deacetylases, and PARP DNA repair enzymes |
| **08** | **MOTS-c** | Mitochondrial-Derived Peptide | 16-amino-acid peptide encoded in 12S rRNA; activates AMPK, enhances skeletal muscle glucose uptake, and supports metabolic homeostasis |
| **09** | **Selank** | Tuftsin Analog Heptapeptide | Modulates GABA-A receptor allosteric sites and enkephalin degradation; studied for non-sedating anxiolytic activity |
| **10** | **Semax** | ACTH(4-10) Heptapeptide | Upregulates hippocampal and cortical BDNF/TrkB expression; studied in ischemic stroke recovery and cognitive focus |

## Synergistic Pairing Principle: CJC-1295 (No DAC) + Ipamorelin

Combining a GHRH analog (**CJC-1295 No DAC / Mod GRF 1-29**) with a selective ghrelin mimetic (**Ipamorelin**) stimulates somatotrophs via two complementary GPCR pathways while suppressing somatostatin tone. This produces an amplified, physiological GH pulse without elevating serum cortisol, aldosterone, or prolactin.`,
    source: "PepTalk Clinical Curriculum",
  },
  {
    id: "semax-intranasal-guide",
    kind: "guide",
    name: "Semax Intranasal Preparation & Administration Protocol",
    fullName: "Two-Stage Bacteriostatic Water + Isotonic Saline Nasal Spray Formulation (1 mg/mL)",
    category: "Administration & Preparation",
    overview:
      "Step-by-step compounding and administration guide for preparing a 10 mL isotonic intranasal Semax spray (100 mcg per actuation) from a 10 mg lyophilized vial.",
    body: `## Formulation Summary

Reconstitute one **10 mg Semax lyophilized vial** with **2 mL bacteriostatic water**, transfer into a sterile **10 mL metered nasal spray bottle**, and dilute with **8 mL of 0.9% sterile isotonic saline**.

| Component | Volume | Functional Role |
|---|---|---|
| **Bacteriostatic Water (0.9% Benzyl Alcohol)** | 2 mL | Antimicrobial preservative maintaining multi-week sterility |
| **0.9% Sterile Sodium Chloride (Saline)** | 8 mL | Isotonic mucosal vehicle preventing nasal stinging and ciliary irritation |
| **Final Intranasal Solution** | **10 mL** | **1.0 mg/mL concentration (~100 mcg per 0.1 mL spray actuation)** |

## Required Supplies

- 1 x Semax 10 mg lyophilized vial
- 2 mL bacteriostatic water + 8 mL sterile 0.9% normal saline
- 1 x sterile 10 mL metered nasal spray bottle (0.1 mL/spray pump)
- 2 x sterile 3 mL or 5 mL syringes with 18-21G transfer needles
- 70% isopropyl alcohol prep pads

## Step-by-Step Preparation

1. **Aseptic Setup:** Wash hands thoroughly, sanitize the work surface, and swab all vial rubber stoppers with 70% alcohol. Allow 15 seconds to air dry.
2. **Initial Reconstitution (2 mL BAC Water):** Draw 2.0 mL bacteriostatic water and inject slowly down the inner wall of the Semax vial. Gently swirl until completely clear; never shake vigorously.
3. **Transfer to Spray Bottle:** Withdraw the full 2.0 mL reconstituted Semax solution and dispense into the uncapped sterile 10 mL spray bottle.
4. **Isotonic Dilution (8 mL Saline):** Using a fresh sterile syringe, add 8.0 mL of 0.9% sterile saline to reach a total volume of 10.0 mL.
5. **Priming & Labeling:** Secure the metered pump, swirl gently, prime 3 to 4 actuations until a uniform mist forms, and label with compound, concentration (**1 mg/mL · 100 mcg/spray**), and preparation date.

## Dosing, Technique & Storage

| Regimen Tier | Total Session Dose | Spray Calibration | Schedule |
|---|---|---|---|
| **Tier 1 (Initiation)** | **500 mcg** | 5 sprays total (2-3 per nostril) | Morning and early afternoon (assess over 3-5 days) |
| **Tier 2 (Standard)** | **1,000 mcg (1 mg)** | 10 sprays total (split across sessions) | Morning and midday; avoid evening dosing to prevent sleep latency |

- **Intranasal Technique:** Tilt the head slightly **forward** (tilting backward drains peptide down the nasopharynx rather than absorbing across the olfactory/nasal mucosa). Aim nozzle slightly laterally toward the outer ear and sniff gently.
- **Cycling:** Standard Russian clinical courses run **10-14 days on / 10-14 days off**, or **4 weeks on / 2 weeks off**.
- **Storage:** Refrigerate at **2°C to 8°C** away from light; discard after **4-6 weeks** or if turbidity develops.`,
    source: "PepTalk Administration Protocols",
  },
  {
    id: "hanny-protocol",
    kind: "guide",
    name: "Multi-Pathway Body Recomposition Stack Case Study",
    fullName: "Coordinate Metabolic, Mitochondrial, GH Axis & Tissue Repair Architecture",
    category: "Performance & Stacks",
    overview:
      "Case-study breakdown examining how a metabolic incretin anchor (Retatrutide) is paired with mitochondrial AMPK support (MOTS-c), GH secretagogues, and anti-inflammatory repair peptides.",
    body: `## Architecture Overview

Aggressive caloric deficits driven by incretin therapy frequently introduce secondary clinical trade-offs: reduced cellular energy expenditure, lean tissue catabolism, and gastrointestinal stress. Multi-pathway protocols address each downstream bottleneck with receptor-distinct compounds.

| Component | Receptor / Pathway | Route & Cadence | Functional Role in Stack |
|---|---|---|---|
| **Retatrutide** | GLP-1 / GIP / Glucagon | SubQ · Once Weekly | Primary metabolic driver for appetite regulation, glycemic control, and hepatic/visceral lipolysis |
| **MOTS-c** | AMPK / Mitochondrial | SubQ · Daily (AM) | Counters caloric-deficit fatigue by upregulating mitochondrial biogenesis and glucose oxidation |
| **CJC-1295 + Ipamorelin** | GHRH-R + GHS-R1a | SubQ · 5x/week Pre-Bed (Fasted) | Preserves nocturnal GH pulsatility, slow-wave sleep recovery, and lean skeletal muscle mass |
| **KLOW Blend** | GHK-Cu + KPV + BPC-157 + TB-500 | SubQ · Daily | Supports dermal collagen remodeling, gut mucosal barrier integrity, and systemic tendon/joint recovery |
| **Melanotan II** | MC1R / MC4R | SubQ · Short Loading -> Maintenance | Optional melanocortin signaling support; requires strict monitoring for nausea and nevus darkening |

## Clinical Sequencing Rules

1. **Stabilize the Primary Agonist First:** Never initiate five compounds simultaneously. Titrate the weekly incretin agonist first so GI tolerability and hydration are predictable.
2. **Respect Fasting Windows for GH Secretagogues:** Administer CJC-1295 / Ipamorelin at least 90-120 minutes post-meal prior to sleep; elevated postprandial insulin blunts pituitary GH release (especially relevant when gastric emptying is slowed by GLP-1s).
3. **Site Rotation:** Rotate abdominal, thigh, and deltoid subcutaneous sites systematically, particularly when administering copper-containing blends (GHK-Cu), which can cause transient localized histamine erythema.`,
    source: "PepTalk Clinical Case Files",
  },
  {
    id: "skin-peptides-stack",
    kind: "guide",
    name: "Dermal Regeneration Trio: KPV, GHK-Cu & Glutathione",
    fullName: "Complementary Anti-Inflammatory, Extracellular Matrix & Redox Skin Pathways",
    category: "Aesthetics & Dermatology",
    overview:
      "Mechanistic breakdown of three distinct dermatological pathways: NF-kB cytokine calming (KPV), fibroblast collagen I/III synthesis (GHK-Cu), and tyrosinase/oxidative regulation (L-Glutathione).",
    body: `## Three Distinct Dermatological Mechanisms

Effective dermal repair separates inflammatory barrier dysfunction, structural collagen depletion, and oxidative dyschromia into targeted interventions rather than treating all skin concerns identically.

| Compound | Molecular Class | Target Mechanism | Primary Dermatological Application |
|---|---|---|---|
| **KPV** | Alpha-MSH(11-13) Tripeptide | Inhibits NF-kB nuclear translocation and pro-inflammatory IL-6/TNF-alpha signaling without MC1R tanning | Reactive erythema, rosacea, atopic barrier flares, and gut-skin axis inflammation |
| **GHK-Cu** | Copper Tripeptide-1 | Delivers bioavailable Cu2+ for lysyl oxidase crosslinking; upregulates collagen I/III, elastin, and TIMPs | Fine lines, dermal thinning, post-procedural wound healing, and scar remodeling |
| **L-Glutathione** | Endogenous Tripeptide Thiol | Neutralizes reactive oxygen species, recycles vitamins C/E, and modulates tyrosinase melanogenesis | Photoaging oxidative stress, post-inflammatory hyperpigmentation, and uneven tone |

## Clinical Implementation Notes

- **Remodeling Timeline:** Anti-inflammatory calming from KPV can appear within days to weeks, whereas true dermal collagen neosynthesis from GHK-Cu requires **8 to 12+ weeks** of consistent signaling and obligate cofactors (adequate dietary protein, vitamin C, and balanced zinc-to-copper intake).
- **Photoprotection Prerequisite:** Daily broad-spectrum UV protection remains mandatory; unprotected UV exposure activates matrix metalloproteinases (MMPs) faster than copper peptides can stimulate new procollagen.`,
    source: "PepTalk Dermatology Reference",
  },
  {
    id: "quintuple-agonist-research",
    kind: "guide",
    name: "Next-Generation Multi-Agonists: Quintuple Incretin/Amylin Signaling",
    fullName: "Combining GLP-1, GIP, Glucagon, Amylin & Calcitonin Receptors in One Molecule",
    category: "Metabolic & Obesity",
    overview:
      "Research briefing on emerging unimolecular five-receptor peptides layering amylin and calcitonin agonism onto the GLP-1/GIP/glucagon triple-agonist backbone.",
    body: `## Beyond Single and Dual Agonism

Modern metabolic pharmacology has progressed systematically by pairing complementary gut-pancreas hormone receptors inside unimolecular peptides:
- **Single Agonists (Semaglutide):** GLP-1 receptor (~15% mean weight loss in STEP-1).
- **Dual Agonists (Tirzepatide):** GLP-1 + GIP receptors (~20.9% mean weight loss in SURMOUNT-1).
- **Triple Agonists (Retatrutide):** GLP-1 + GIP + Glucagon receptors (~24.2% mean weight loss at 48 weeks in Phase 2).
- **Investigational Quintuple Agonists:** Layer **Amylin + Calcitonin** dual-amylin-calcitonin receptor agonist (DACRA) activity onto the **GLP-1 / GIP / Glucagon** backbone.

## Five-Pathway Synergy

| Receptor Target | Primary Physiological Contribution |
|---|---|
| **GLP-1R** | Glucose-dependent insulinotropism, glucagonostat in hyperglycemia, central hypothalamic satiety |
| **GIPR** | Adipose lipid buffering, enhanced beta-cell sensitivity, central anti-emetic buffering of GLP-1 nausea |
| **GCGR (Glucagon)** | Increases hepatic fatty-acid oxidation and basal resting energy expenditure |
| **AMY-R (Amylin)** | Hindbrain area postrema satiety reinforcement and physiological slowing of gastric emptying |
| **CTR (Calcitonin)** | Complementary central appetite modulation, insulin sensitivity, and bone turnover support |

## Key Clinical Questions Under Investigation

1. **Body Composition Quality:** Higher total weight loss increases the absolute risk of skeletal muscle and bone mineral density loss unless paired with high protein intake and resistance training; DEXA body-composition readouts are essential.
2. **GI Tolerability Ceiling:** Multi-receptor agonism aims to achieve greater efficacy at sub-maximal occupancy of each individual receptor, potentially moderating peak nausea/emesis during titration.
3. **Cardiovascular Outcome Validation:** Hard MACE, heart failure, and renal endpoints require multi-year Phase 3 outcome trials comparable to SELECT and SURMOUNT-MMO.`,
    source: "PepTalk Pharmacology Briefing",
  },
  {
    id: "fda-peptide-ban",
    kind: "guide",
    name: "503A / 503B GLP-1 Compounding Regulatory Landscape",
    fullName: "Overview of FDA Drug Shortage Resolution & 503B Bulks List Proposals",
    category: "Regulatory & Policy",
    overview:
      "Objective regulatory summary explaining the distinction between 503A pharmacies and 503B outsourcing facilities, drug shortage compounding pathways, and proposed bulks-list exclusions.",
    body: `## Regulatory Framework Overview

Under the U.S. Federal Food, Drug, and Cosmetic Act, human drug compounding operates under two distinct statutory sections:

| Pathway | Facility Type | Regulatory Standard & Scope |
|---|---|---|
| **Section 503A** | State-licensed compounding pharmacies | Patient-specific prescriptions only; subject to USP <795>/<797> standards; restricted from compounding "essentially a copy" of an FDA-approved drug once an official FDA shortage ends |
| **Section 503B** | FDA-registered outsourcing facilities | cGMP manufacturing standards with direct FDA inspection; permitted to compound in bulk only from the **503B Bulks List** (clinical need) or the **FDA Drug Shortage List** |

## Timeline of GLP-1 Compounding Shifts

1. **2022 to 2024 (Official Shortage Window):** High demand placed brand-name semaglutide and tirzepatide on the FDA Drug Shortage List, legally permitting both 503A and 503B facilities to prepare compounded formulations to maintain patient continuity.
2. **Shortage Resolution Determinations:** As manufacturer supply expanded, the FDA declared commercial shortages resolved, ending routine "essentially a copy" compounding after transition wind-down windows.
3. **503B Bulks List Exclusion Proposals:** In 2026, the FDA proposed formally excluding **semaglutide**, **tirzepatide**, and **liraglutide** from the 503B bulks list, citing molecule complexity, immunogenicity considerations, and commercial availability.

## Clinical Implications for Prescribers

- **Continuity of Care:** Patients transitioning off compounded vials to commercial auto-injectors or manufacturer direct-to-patient vial programs require careful dose verification so milligram-to-unit conversions are never miscalculated.
- **Quality Assurance:** Clinicians must counsel patients against unverified grey-market sources lacking sterility, endotoxin, and potency verification.`,
    source: "PepTalk Regulatory Reference",
  },
  {
    id: "fda-peptide-vote-2026",
    kind: "guide",
    name: "FDA PCAC 2026 Advisory Committee Peptide Review",
    fullName: "Summary of Pharmacy Compounding Advisory Committee 503A Bulks List Votes",
    category: "Regulatory & Policy",
    overview:
      "Regulatory briefing on the July 2026 FDA Pharmacy Compounding Advisory Committee (PCAC) review of seven non-GLP peptides for potential inclusion on the 503A Bulks List.",
    body: `## July 2026 PCAC Meeting Summary

In July 2026, the FDA's Pharmacy Compounding Advisory Committee (PCAC) convened to evaluate seven bulk peptide substances previously placed on Category 2 restrictions for Section 503A compounding pharmacies.

| Compound | PCAC Advisory Vote | Primary Clinical / Research Interest |
|---|---|---|
| **BPC-157** | Recommended (6 of 7 approved) | Cytoprotective pentadecapeptide; gastrointestinal mucosa and musculoskeletal repair |
| **KPV** | Recommended | Alpha-MSH C-terminal tripeptide; mucosal and dermal NF-kB anti-inflammatory modulation |
| **TB-500 (Thymosin Beta-4 Frag)** | Recommended | Actin-regulating regenerative peptide; wound and connective tissue remodeling |
| **MOTS-c** | Recommended | Mitochondrial-derived AMPK activator; metabolic resilience and insulin sensitivity |
| **Semax** | Recommended | ACTH(4-10) analog; neurotrophic BDNF upregulation and cognitive recovery |
| **Epitalon** | Recommended | Pineal tetrapeptide; circadian melatonin regulation |
| **Emideltide (DSIP)** | Not Recommended | Delta sleep-inducing peptide; deferred pending additional safety/characterization data |

## Important Regulatory Distinctions

- **Advisory vs. Final Rule:** PCAC votes are non-binding expert recommendations to the agency. Formal placement onto the 503A Positive Bulks List requires formal notice-and-comment rulemaking by the FDA.
- **Prescription Oversight:** Any future 503A availability still requires a valid patient-specific prescription from a licensed clinician and USP-compliant sterile compounding.`,
    source: "PepTalk Regulatory Reference",
  },
  {
    id: "reconstitution-calculator-guide",
    kind: "guide",
    name: "Peptide Reconstitution & U-100 Syringe Math Reference",
    fullName: "Formulas, Worked Examples & Standard Dilution Tables for Clinical Accuracy",
    category: "Administration & Preparation",
    overview:
      "Quick mathematical reference for converting lyophilized vial mass (mg), bacteriostatic water volume (mL), and target doses (mg/mcg) into exact U-100 insulin syringe units.",
    body: `## Core Conversion Formulas

1. **Mass Unit Conversion:** \`1 mg = 1,000 mcg\` (divide mcg by 1,000 to get mg).
2. **Stock Concentration (mg/mL):** \`Vial Mass (mg) / Diluent Volume (mL)\`.
3. **Injection Volume (mL):** \`Target Dose (mg) / Concentration (mg/mL)\`.
4. **U-100 Syringe Units:** \`Injection Volume (mL) x 100\` (on a standard U-100 syringe, \`100 units = 1.0 mL\` and \`10 units = 0.10 mL\`).

## Standard Reference Matrix

| Vial Quantity | BAC Water Added | Resulting Concentration | 250 mcg Dose | 500 mcg Dose | 1.0 mg Dose |
|---|---|---|---|---|---|
| **5 mg** | 2.0 mL | 2.5 mg/mL (2,500 mcg/mL) | **10 units** (0.10 mL) | **20 units** (0.20 mL) | **40 units** (0.40 mL) |
| **10 mg** | 2.0 mL | 5.0 mg/mL (5,000 mcg/mL) | **5 units** (0.05 mL) | **10 units** (0.10 mL) | **20 units** (0.20 mL) |
| **10 mg** | 3.0 mL | 3.33 mg/mL (3,333 mcg/mL) | **7.5 units** (0.075 mL) | **15 units** (0.15 mL) | **30 units** (0.30 mL) |
| **15 mg** | 3.0 mL | 5.0 mg/mL (5,000 mcg/mL) | **5 units** (0.05 mL) | **10 units** (0.10 mL) | **20 units** (0.20 mL) |

> Use the interactive **Calculator** under **Tools** in the left navigation to verify custom vial sizes and doses prior to administration.`,
    source: "PepTalk Administration Protocols",
  },
];
