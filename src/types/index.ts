export type ViewMode =
  | 'chat'
  | 'knowledge'
  | 'compound_detail'
  | 'protocols'
  | 'protocol_detail'
  | 'classroom'
  | 'course_viewer'
  | 'calculator'
  | 'compare'
  | 'research'
  | 'content_writer';

export type KbTabType =
  | 'core'
  | 'vault_peptide'
  | 'vault_supplement'
  | 'vault_cosmetic'
  | 'vault_goal'
  | 'guides'
  | 'glp_info'
  | 'extra_info';

export interface ResearchPaperRef {
  title: string;
  journal?: string;
  year?: string | number;
  summary: string;
  url?: string;
  topic?: string;
  [key: string]: any;
}

export interface ReconstitutionTableItem {
  vialSize?: string;
  bacWater?: string;
  concentration?: string;
  doseRef?: string;
  [key: string]: any;
}

export interface ReconstitutionGuide {
  vialSize?: string;
  waterVolume?: string;
  concentration?: string;
  typicalVialSize?: string;
  typicalWaterVolume?: string;
  typicalConcentration?: string;
  instructions?: string;
  table?: ReconstitutionTableItem[];
  note?: string;
  [key: string]: any;
}

export interface StorageGuidelines {
  before?: string;
  after?: string;
  beforeReconstitution?: string;
  afterReconstitution?: string;
  halfLife?: string;
  stability?: string;
  [key: string]: any;
}

export interface ResearchProfileSource {
  title: string;
  url: string;
}

export interface ResearchProfileSection {
  heading: string;
  body: string;
  sources?: ResearchProfileSource[];
}

export interface ResearchProfileReference {
  title: string;
  citation?: string;
  url?: string;
}

export interface Compound {
  id?: string;
  name: string;
  fullName?: string;
  aka?: string;
  kind?: string;
  category: string;
  tagline?: string;
  overview?: string;
  researchProfileSummary?: string;
  evidenceNote?: string;
  updatedAt?: string;
  reconstitutionMathNote?: string;
  researchSections?: ResearchProfileSection[];
  researchReferences?: ResearchProfileReference[];
  body?: string;
  mechanism?: string;
  mechanismOfAction?: string;
  contexts?: string[];
  researchContexts?: string[];
  dosing?: string;
  dosageRanges?: string;
  reconstitution?: ReconstitutionGuide | string | any;
  storage?: StorageGuidelines | any;
  halfLife?: string;
  stability?: string;
  papers?: ResearchPaperRef[];
  publishedPapers?: ResearchPaperRef[];
  confidence?: number;
  evidence?: string;
  source?: string;
  [key: string]: any;
}

export interface Protocol {
  id: string;
  slug?: string;
  name: string;
  subtitle?: string;
  tagline?: string;
  corePrinciple?: string;
  cycleInfo?: string;
  instructions?: string;
  dosingSchedule?: string;
  tableRows?: ReconstitutionTableItem[];
  note?: string;
  pdfUrl?: string;
  whatIsIt?: string;
  whatDoesItDo?: string;
  summary?: string;
  bulletPoints?: string[];
  [key: string]: any;
}

export interface Lesson {
  title: string;
  clean_title?: string;
  status?: string;
  characters?: number;
  images?: number;
  source?: string;
  [key: string]: any;
}

export interface Course {
  id: string;
  title: string;
  clean_title?: string;
  topic: string;
  category: string;
  local_file: string;
  lesson_count: number;
  lessons: Lesson[];
  [key: string]: any;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  sources?: string[];
  thoughts?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
}

export interface CalculatorState {
  mg: number;
  ml: number;
  dose: number;
  unit: 'mcg' | 'mg';
  unitsDisplay: string;
  concDisplay: string;
}
