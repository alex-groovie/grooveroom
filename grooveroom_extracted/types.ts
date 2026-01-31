
export interface ScaleOption {
  name: string;
  notes: string[];
}

export interface ChordAnalysis {
  chord: string;
  primaryScale: string;
  scaleNotes: string[];
  alternativeScales: ScaleOption[]; // Added for user selection
  colorTones: string[];
  guideTones: string[];
  advancedOption: string;
  improvTip: string;
}

export interface ProgressionData {
  progression: string;
  keyCenter: string;
  style: string;
  tempo: string;
}

export interface SavedProgression extends ProgressionData {
  id: string;
  name: string;
  timestamp: number;
  bpm: number;
  isLooping: boolean;
  isFavorite?: boolean;
}

export interface AnalysisResponse {
  analyses: ChordAnalysis[];
  generalAdvice: string;
}
