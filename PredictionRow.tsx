
import React from 'react';
import { PredictionData } from './types';

interface PredictionRowProps {
  prediction: PredictionData;
}

const TipBox: React.FC<{ 
  label: string; 
  pick: string; 
  actual?: string;
  tooltip?: string;
}> = ({ label, pick, actual, tooltip }) => {
  // Normalize strings for comparison
  const normalize = (s: any) => s?.toString().toLowerCase().trim().replace(/[^a-z0-9]/g, '') || '';
  const isCorrect = actual && normalize(actual).includes(normalize(pick));
  
  return (
    <div className="flex flex-col items-center justify-center min-w-[90px] border-r border-slate-700/50 last:border-r-0 px-2 py-3 group relative hover:bg-slate-700/20 transition-colors" title={tooltip}>
      <span className="text-[8px] uppercase text-slate-500 font-bold mb-1.5 tracking-tighter">{label}</span>
      <div className="flex flex-col items-center gap-0.5">
        <span className={`text-[11px] font-black tracking-tight ${actual ? (isCorrect ? 'text-emerald-400' : 'text-slate-400') : 'text-slate-100'}`}>
          {pick}
        </span>
        {actual && (
          <div className="mt-1 flex flex-col items-center border-t border-slate-700/40 w-full pt-1">
            <span className={`text-[9px] font-black uppercase ${isCorrect ? 'text-emerald-500' : 'text-rose-500'}`}>
              {actual}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export const PredictionRow: React.FC<PredictionRowProps> = ({ prediction }) => {
  const dateObj = new Date(prediction.date);
  const dateDisplay = dateObj.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

  return (
    <div className="flex flex-col lg:flex-row items-stretch bg-slate-800 hover:bg-slate-750/50 border-b border-slate-700/50 transition-all">
      {/* Match Meta Information */}
      <div className="flex items-center px-5 py-4 lg:w-1/4 min-w-[240px] border-b lg:border-b-0 lg:border-r border-slate-700 bg-slate-900/40">
        <div className="flex flex-col w-full">
          <div className="flex justify-between items-center mb-2">
            <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest truncate max-w-[140px]" title={prediction.league}>
              {prediction.league}
            </span>
            <div className="flex items-center gap-1.5 whitespace-nowrap">
               <span className="text-[8px] bg-slate-700 px-1.5 py-0.5 rounded text-slate-400 font-black uppercase tracking-tighter">{dateDisplay}</span>
               <span className="text-[10px] text-slate-300 font-mono font-black">{prediction.time}</span>
            </div>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-black text-slate-100 truncate leading-none py-0.5">{prediction.homeTeam}</span>
            <span className="text-sm font-black text-slate-100 truncate leading-none py-0.5">{prediction.awayTeam}</span>
          </div>
          {prediction.actual?.correctScore && (
            <div className="mt-2.5">
              <span className="inline-flex items-center px-2 py-0.5 rounded text-[9px] font-black bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 uppercase tracking-wider shadow-sm">
                Result: {prediction.actual.correctScore}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Prediction Data Grid - All in one line */}
      <div className="flex flex-nowrap overflow-x-auto no-scrollbar flex-grow bg-slate-900/5">
        <TipBox label="1X2" pick={prediction.winDrawWin} actual={prediction.actual?.winDrawWin} />
        <TipBox label="HT/FT" pick={prediction.htFt} actual={prediction.actual?.htFt} />
        <TipBox label="SCORE" pick={prediction.correctScore} actual={prediction.actual?.correctScore} />
        <TipBox label="CORNERS" pick={prediction.totalCorners} actual={prediction.actual?.totalCorners} />
        <TipBox 
          label="GG 2+" 
          pick={prediction.gg2Plus} 
          actual={prediction.actual?.gg2Plus} 
          tooltip="Both teams to score 2+ goals each" 
        />
        <TipBox label="O4.5" pick={prediction.over45} actual={prediction.actual?.over45} />
        <TipBox label="BH O1.5" pick={prediction.bothHalvesO15} actual={prediction.actual?.bothHalvesO15} tooltip="Over 1.5 goals in both halves" />
        
        {/* Probability Variations */}
        <div className="flex flex-col items-center justify-center min-w-[160px] px-4 py-3 bg-slate-950/20">
          <span className="text-[8px] uppercase text-slate-500 font-black mb-2 tracking-widest">Multi-Correct</span>
          <div className="flex flex-wrap justify-center gap-1.5">
            {prediction.multipleCorrectScores.slice(0, 3).map((score, i) => {
              const matched = prediction.actual?.correctScore === score;
              return (
                <span key={i} className={`text-[10px] px-2 py-0.5 rounded font-black border transition-all ${
                  matched ? 'bg-emerald-500 border-emerald-400 text-slate-950' : 'bg-slate-800 border-slate-700 text-slate-400'
                }`}>
                  {score}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
