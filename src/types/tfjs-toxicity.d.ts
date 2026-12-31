// src/types/tfjs-toxicity.d.ts
declare module '@tensorflow-models/toxicity' {
  export interface ClassificationResult {
    label: string;
    results: Array<{
      probabilities: number[]; // [prob(not), prob(yes)] typically
      match: boolean;
    }>;
  }
  export function load(threshold?: number, labels?: string[]): Promise<{
    classify: (inputs: string[]) => Promise<ClassificationResult[]>;
  }>;
}
