export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export interface GlossaryTerm {
  term: string;
  definition: string;
}

export interface WhiteboardPoint {
  index: string;
  label?: string;
  text: string;
}

export interface NamedPoint {
  title: string;
  detail: string;
}

export interface HldStep {
  stepNumber: number;
  title: string;
  intro: string;
  bullets: NamedPoint[];
  diagramId: string;
  figureNumber: string;
  figureTitle: string;
  figureCaption: string;
  walkthroughSteps: string[];
  transitionLine: string;
}

export interface DeepDiveComparisonRow {
  option: string;
  howItWorks: string;
  pros: string;
  cons: string;
  verdict: string;
}

export interface DeepDiveSection {
  id: string;
  number: string;
  title: string;
  coreQuestion: string;
  keyTakeaway: string;
  paragraphs: string[];
  bullets?: NamedPoint[];
  comparisonHeaders?: string[];
  comparisonRows?: DeepDiveComparisonRow[];
  diagramId?: string;
  figureNumber?: string;
  figureTitle?: string;
  figureCaption?: string;
  simulatorId?:
    | 'kafka-capacity'
    | 'kafka-isr'
    | 'kafka-zerocopy'
    | 'kafka-rebalance'
    | 'rate-limiter-bucket'
    | 'cache-ring'
    | 'kv-quorum'
    | 'lock-fencing'
    | 'snowflake-bits';
  watchOut?: string;
}

export interface SystemStackLayer {
  layer: string;
  component: string;
  responsibility: string;
  failureModeHandling: string;
}

export interface LevelExpectation {
  level: string;
  roleTag: string;
  focus: string;
  mustCover: string[];
  differentiator: string;
}

export interface FollowUpQA {
  question: string;
  whyAsked: string;
  answer: string;
  keyTradeOff: string;
}

export interface TimeSegment {
  window: string;
  phase: string;
  whatToSay: string;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: { label: string; text: string }[];
  correctIndex: number;
  explanation: string;
}

export interface Lesson {
  id: string;
  slug: string;
  number: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  difficulty: Difficulty;
  readTime: string;
  levelRange: string;
  category: string;
  heroDiagramId: string;
  heroCaption: string;
  glossary: GlossaryTerm[];
  thirtySecondAnswer: string;
  interviewRadar: {
    whatTheyProbe: string[];
    whereCandidatesSlip: string[];
  };
  section1: {
    introQuestion: string;
    introParagraph: string;
    contextParagraph: string;
    whatYouWillLearn: string[];
    overviewDiagramId: string;
    overviewFigureTitle: string;
    overviewCaption: string;
    overviewWalkthrough: string;
    frIntro: string;
    functionalReqs: NamedPoint[];
    belowLineFR: string[];
    clarifyingQuestions: string[];
    tryItPrompt: string;
    tryItHint: string;
    nfrIntro: string;
    nonFunctionalReqs: NamedPoint[];
    belowLineNFR: string[];
    tensionTipTitle: string;
    tensionTipBody: string;
    whiteboardPoints: WhiteboardPoint[];
  };
  section2: {
    planApproach: string[];
    coreEntitiesIntro: string;
    coreEntities: NamedPoint[];
    entityInsight: string;
    entityDiagramId: string;
    entityFigureTitle: string;
    entityCaption: string;
    apiTitle: string;
    apiIntro: string;
    apiCode: string;
    apiChoices: string;
    securityWatchOut: string;
    whiteboardPoints: WhiteboardPoint[];
    boeIntro: string;
    boeBullets: NamedPoint[];
    boeDiagramId: string;
    boeFigureTitle: string;
    boeCaption: string;
    boeInsight: string;
    boeSimulatorId?: 'kafka-capacity';
  };
  section3: {
    intro: string;
    steps: HldStep[];
  };
  section4: {
    intro: string;
    deepDives: DeepDiveSection[];
  };
  section5: {
    intro: string;
    diagramId: string;
    figureTitle: string;
    figureCaption: string;
    stackLayers: SystemStackLayer[];
    finalChecklist: string[];
  };
  section6: {
    intro: string;
    levels: LevelExpectation[];
  };
  section7: {
    intro: string;
    followUps: FollowUpQA[];
  };
  section8: {
    intro: string;
    timePlan: TimeSegment[];
    whiteboardChecklist: WhiteboardPoint[];
  };
  section9: {
    intro: string;
    questions: QuizQuestion[];
  };
  conceptsUsed: string[];
}
