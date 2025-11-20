export interface HanziData {
  character: string;
  pinyin: string;
  definition: string;
  exampleSentence: string;
  exampleSentenceEn: string;
}

export enum PracticeMode {
  VIEW = 'VIEW',
  ANIMATE = 'ANIMATE',
  QUIZ = 'QUIZ'
}

// Type definition for the global HanziWriter library loaded via CDN
export interface HanziWriterOptions {
  width: number;
  height: number;
  padding: number;
  showOutline: boolean;
  strokeAnimationSpeed: number;
  delayBetweenStrokes: number;
  radicalColor?: string;
  outlineColor?: string;
  strokeColor?: string;
  showCharacter?: boolean;
  showHintAfterMisses?: number;
  highlightOnVariation?: boolean;
}

export interface HanziWriterInstance {
  animateCharacter: (options?: any) => void;
  quiz: (options?: any) => void;
  cancelQuiz: () => void;
  showCharacter: (options?: any) => void;
  hideCharacter: (options?: any) => void;
  showOutline: (options?: any) => void;
  hideOutline: (options?: any) => void;
}

// Extending Window to include HanziWriter
declare global {
  interface Window {
    HanziWriter: {
      create: (element: HTMLElement, character: string, options: HanziWriterOptions) => HanziWriterInstance;
    };
  }
}