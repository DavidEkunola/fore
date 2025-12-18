
export interface PredictionData {
  homeTeam: string;
  awayTeam: string;
  league: string;
  date: string; // YYYY-MM-DD
  time: string;
  winDrawWin: string;
  htFt: string;
  correctScore: string;
  totalCorners: string;
  gg2Plus: string;
  over45: string;
  bothHalvesO15: string;
  multipleCorrectScores: string[];
  actual?: {
    winDrawWin?: string;
    htFt?: string;
    correctScore?: string;
    totalCorners?: string;
    gg2Plus?: string;
    over45?: string;
    bothHalvesO15?: string;
  };
}

export interface MatchGroup {
  leagueName: string;
  matches: PredictionData[];
}

export enum FetchStatus {
  IDLE = 'IDLE',
  LOADING = 'LOADING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}
