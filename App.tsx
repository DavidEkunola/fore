
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { fetchTodayPredictions } from './geminiService';
import { PredictionData, FetchStatus } from './types';
import { PredictionRow } from './PredictionRow';

const ITEMS_PER_PAGE = 30;

const App: React.FC = () => {
  const [predictions, setPredictions] = useState<PredictionData[]>([]);
  const [status, setStatus] = useState<FetchStatus>(FetchStatus.IDLE);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLeagues, setSelectedLeagues] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const loadPredictions = useCallback(async () => {
    setStatus(FetchStatus.LOADING);
    setErrorMsg(null);
    try {
      const data = await fetchTodayPredictions();
      // Sort primarily by date then time
      const sortedData = [...data].sort((a, b) => {
        const dateTimeA = new Date(`${a.date}T${a.time}`).getTime();
        const dateTimeB = new Date(`${b.date}T${b.time}`).getTime();
        return dateTimeA - dateTimeB;
      });
      setPredictions(sortedData);
      setStatus(FetchStatus.SUCCESS);
      const now = new Date();
      setLastUpdated(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      
      localStorage.setItem('goalpro_predictions', JSON.stringify({
        date: now.toDateString(),
        data: sortedData,
        lastUpdated: now.toISOString()
      }));
    } catch (error: any) {
      console.error("Aggregation Error:", error);
      setErrorMsg(error.message || "Failed to synchronize with sports data providers.");
      setStatus(FetchStatus.ERROR);
    }
  }, []);

  useEffect(() => {
    const cached = localStorage.getItem('goalpro_predictions');
    if (cached) {
      const parsed = JSON.parse(cached);
      const isToday = parsed.date === new Date().toDateString();
      if (isToday && parsed.data && parsed.data.length > 0) {
        setPredictions(parsed.data);
        setStatus(FetchStatus.SUCCESS);
        setLastUpdated("Today's Data (Cached)");
        return;
      }
    }
    
    loadPredictions();
    
    // Auto-refresh at midnight every 5 mins check
    const midnightCheck = setInterval(() => {
      const now = new Date();
      if (now.getHours() === 0 && now.getMinutes() < 6) {
        loadPredictions();
      }
    }, 300000);

    return () => clearInterval(midnightCheck);
  }, [loadPredictions]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedLeagues, selectedDate]);

  const uniqueLeagues = useMemo(() => {
    return Array.from(new Set(predictions.map(p => p.league))).sort();
  }, [predictions]);

  const uniqueDates = useMemo(() => {
    return Array.from(new Set(predictions.map(p => p.date))).sort();
  }, [predictions]);

  const toggleLeague = (league: string) => {
    setSelectedLeagues(prev => 
      prev.includes(league) ? prev.filter(l => l !== league) : [...prev, league]
    );
  };

  const filteredPredictions = useMemo(() => {
    return predictions.filter(p => {
      const q = searchQuery.toLowerCase();
      const matchesSearch = p.homeTeam.toLowerCase().includes(q) || p.awayTeam.toLowerCase().includes(q) || p.league.toLowerCase().includes(q);
      const matchesLeague = selectedLeagues.length === 0 || selectedLeagues.includes(p.league);
      const matchesDate = !selectedDate || p.date === selectedDate;
      return matchesSearch && matchesLeague && matchesDate;
    });
  }, [predictions, searchQuery, selectedLeagues, selectedDate]);

  const totalPages = Math.ceil(filteredPredictions.length / ITEMS_PER_PAGE);
  const paginated = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredPredictions.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredPredictions, currentPage]);

  const handlePrevPage = () => setCurrentPage(prev => Math.max(prev - 1, 1));
  const handleNextPage = () => setCurrentPage(prev => Math.min(prev + 1, totalPages));

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Top Banner */}
      <header className="sticky top-0 z-50 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 shadow-2xl">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer group" onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}>
            <div className="w-9 h-9 bg-emerald-500 rounded-xl flex items-center justify-center text-slate-950 shadow-lg shadow-emerald-500/20 group-hover:scale-105 transition-transform">
              <i className="fas fa-chart-line text-lg"></i>
            </div>
            <div className="flex flex-col">
              <h1 className="text-xl font-black tracking-tighter italic uppercase leading-none">GOALPRO<span className="text-emerald-400">AI</span></h1>
              <span className="text-[9px] uppercase tracking-[0.2em] text-slate-500 font-bold">The Premier Prediction Matrix</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative hidden lg:block">
              <i className="fas fa-search absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 text-[10px]"></i>
              <input 
                type="text" 
                placeholder="Search teams or leagues..."
                className="bg-slate-800 border border-slate-700 rounded-xl py-2 pl-10 pr-4 text-xs focus:ring-2 focus:ring-emerald-500/50 outline-none w-56 transition-all"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <button 
              onClick={loadPredictions}
              disabled={status === FetchStatus.LOADING}
              className="bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-700 text-slate-950 font-black py-2 px-5 rounded-xl text-xs transition-all uppercase flex items-center gap-2 shadow-xl shadow-emerald-500/10"
            >
              <i className={`fas fa-sync-alt ${status === FetchStatus.LOADING ? 'animate-spin' : ''}`}></i>
              {status === FetchStatus.LOADING ? 'Scanning Databases...' : 'Sync Now'}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Stats Section */}
      <section className="bg-slate-900/40 py-10 border-b border-slate-800/60">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="text-center md:text-left">
            <h2 className="text-4xl md:text-5xl font-black mb-3 tracking-tighter">Statarea <span className="text-emerald-500">Global Coverage</span></h2>
            <p className="text-slate-400 text-base font-medium max-w-lg leading-relaxed">
              Consolidated football intelligence from Statarea, Forebet, and Footystats. Extracting 100+ daily matches with automated result tracking.
            </p>
          </div>
          <div className="flex items-center gap-10 bg-slate-900/50 p-6 rounded-3xl border border-slate-800/50">
             <div className="flex flex-col items-center">
               <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Total Fixtures</span>
               <span className="text-3xl font-black text-emerald-400">{predictions.length}</span>
             </div>
             <div className="w-[1px] h-12 bg-slate-800"></div>
             <div className="flex flex-col items-center">
               <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Last Sync</span>
               <span className="text-sm font-black text-slate-200 uppercase">{lastUpdated || 'Initial Run'}</span>
             </div>
          </div>
        </div>
      </section>

      {/* Filters Bar */}
      {status === FetchStatus.SUCCESS && (
        <div className="bg-slate-950 sticky top-16 z-40 py-4 border-b border-slate-800/40 overflow-x-auto no-scrollbar shadow-lg">
          <div className="max-w-7xl mx-auto px-6 flex flex-col gap-4">
            <div className="flex items-center gap-3 min-w-max">
              <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest flex items-center gap-2 mr-2">
                <i className="fas fa-calendar-alt text-emerald-500"></i> Date:
              </span>
              <button
                onClick={() => setSelectedDate(null)}
                className={`px-3.5 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all border ${!selectedDate ? 'bg-emerald-500 border-emerald-500 text-slate-950' : 'bg-slate-900 border-slate-800 text-slate-500 hover:border-slate-700'}`}
              >
                All Days
              </button>
              {uniqueDates.map(date => (
                <button
                  key={date}
                  onClick={() => setSelectedDate(date)}
                  className={`px-3.5 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all border ${selectedDate === date ? 'bg-emerald-500 border-emerald-500 text-slate-950' : 'bg-slate-900 border-slate-800 text-slate-500 hover:border-slate-700'}`}
                >
                  {new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', weekday: 'short' })}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 min-w-max">
              <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest flex items-center gap-2 mr-2">
                <i className="fas fa-trophy text-emerald-500"></i> Leagues:
              </span>
              <button
                onClick={() => setSelectedLeagues([])}
                className={`px-3.5 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all border ${selectedLeagues.length === 0 ? 'bg-emerald-500 border-emerald-500 text-slate-950' : 'bg-slate-900 border-slate-800 text-slate-500 hover:border-slate-700'}`}
              >
                All Leagues
              </button>
              {uniqueLeagues.slice(0, 12).map(league => (
                <button
                  key={league}
                  onClick={() => toggleLeague(league)}
                  className={`px-3.5 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all border ${selectedLeagues.includes(league) ? 'bg-emerald-500 border-emerald-500 text-slate-950' : 'bg-slate-900 border-slate-800 text-slate-500 hover:border-slate-700'}`}
                >
                  {league}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-grow max-w-7xl mx-auto px-6 py-8 w-full">
        {status === FetchStatus.LOADING && (
          <div className="flex flex-col items-center justify-center py-32 text-slate-500">
            <div className="relative mb-8">
               <div className="w-20 h-20 border-[6px] border-slate-900 border-t-emerald-500 rounded-full animate-spin"></div>
               <div className="absolute inset-0 flex items-center justify-center">
                 <i className="fas fa-search-plus text-emerald-500 text-2xl"></i>
               </div>
            </div>
            <h3 className="text-xl font-black text-slate-100 mb-2 uppercase tracking-tighter">Scanning All Portals</h3>
            <p className="text-sm text-slate-500 font-medium italic animate-pulse">Extracting matches from Statarea and Forebet...</p>
          </div>
        )}

        {status === FetchStatus.ERROR && (
          <div className="max-w-2xl mx-auto py-24 text-center">
            <div className="bg-rose-500/5 border border-rose-500/20 rounded-[2.5rem] p-12">
              <i className="fas fa-exclamation-triangle text-rose-500 text-6xl mb-8"></i>
              <h3 className="text-2xl font-black mb-4 uppercase">Sync Failure</h3>
              <div className="bg-slate-900 rounded-xl p-4 text-left font-mono text-xs text-rose-400 mb-8 border border-rose-500/10 overflow-auto max-h-40">
                {errorMsg}
              </div>
              <p className="text-slate-400 text-sm mb-10 leading-relaxed font-medium">
                The global sync encountered an error. This usually happens if the API key is missing or invalid, or if the data providers are blocking the search.
              </p>
              <button 
                onClick={loadPredictions} 
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black py-4 px-12 rounded-2xl text-xs uppercase transition-all shadow-2xl active:scale-95"
              >
                Attempt Recovery Sync
              </button>
            </div>
          </div>
        )}

        {status === FetchStatus.SUCCESS && (
          <div className="space-y-6">
            <div className="bg-slate-900 rounded-3xl overflow-hidden border border-slate-800 shadow-2xl">
              {/* Desktop Header */}
              <div className="hidden lg:flex bg-slate-800/70 border-b border-slate-700 text-[11px] font-black uppercase text-slate-500 tracking-widest">
                <div className="w-1/4 px-6 py-4 border-r border-slate-700">Fixture Info</div>
                <div className="flex-grow flex text-center">
                   <div className="min-w-[90px] px-2 py-4 border-r border-slate-700">1X2 / RES</div>
                   <div className="min-w-[90px] px-2 py-4 border-r border-slate-700">HT-FT</div>
                   <div className="min-w-[90px] px-2 py-4 border-r border-slate-700">SCORE</div>
                   <div className="min-w-[90px] px-2 py-4 border-r border-slate-700">CORN.</div>
                   <div className="min-w-[90px] px-2 py-4 border-r border-slate-700">GG 2+</div>
                   <div className="min-w-[90px] px-2 py-4 border-r border-slate-700">O4.5</div>
                   <div className="min-w-[90px] px-2 py-4 border-r border-slate-700">BH 1.5+</div>
                   <div className="flex-grow px-2 py-4">Alternative Probability</div>
                </div>
              </div>
              
              <div className="divide-y divide-slate-800/50">
                {paginated.length > 0 ? (
                  paginated.map((match, idx) => (
                    <PredictionRow key={`${match.homeTeam}-${match.date}-${idx}`} prediction={match} />
                  ))
                ) : (
                  <div className="py-40 text-center text-slate-500 italic">No matches found for this filter.</div>
                )}
              </div>

              {/* Pagination Controls */}
              {filteredPredictions.length > ITEMS_PER_PAGE && (
                <div className="p-8 bg-slate-800/40 border-t border-slate-700/50 flex flex-col md:flex-row justify-between items-center gap-6">
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest">
                      Page {currentPage} of {totalPages}
                    </span>
                    <span className="text-[9px] text-slate-500 font-bold uppercase">
                      Displaying {((currentPage - 1) * ITEMS_PER_PAGE) + 1} - {Math.min(currentPage * ITEMS_PER_PAGE, filteredPredictions.length)} of {filteredPredictions.length} Entries
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={handlePrevPage} 
                      disabled={currentPage === 1} 
                      className="px-6 py-3 bg-slate-900 border border-slate-700 rounded-xl text-xs font-black uppercase hover:text-emerald-400 disabled:opacity-30 disabled:hover:text-slate-500 transition-all"
                    >
                      <i className="fas fa-arrow-left mr-2"></i> Previous
                    </button>
                    
                    <div className="hidden sm:flex gap-1.5">
                      {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                         const p = i + 1;
                         return (
                          <button 
                            key={p} 
                            onClick={() => setCurrentPage(p)}
                            className={`w-10 h-10 rounded-xl text-[11px] font-black transition-all border ${currentPage === p ? 'bg-emerald-500 border-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20' : 'bg-slate-900 border-slate-800 text-slate-500 hover:border-slate-600'}`}
                          >
                            {p}
                          </button>
                         )
                      })}
                      {totalPages > 5 && <span className="text-slate-700 flex items-end pb-1 px-1">...</span>}
                    </div>

                    <button 
                      onClick={handleNextPage} 
                      disabled={currentPage === totalPages} 
                      className="px-6 py-3 bg-slate-900 border border-slate-700 rounded-xl text-xs font-black uppercase hover:text-emerald-400 disabled:opacity-30 disabled:hover:text-slate-500 transition-all"
                    >
                      Next <i className="fas fa-arrow-right ml-2"></i>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 border-t border-slate-800 py-16 mt-20">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <div className="flex items-center justify-center gap-3 mb-8">
            <div className="w-9 h-9 bg-emerald-500 rounded-xl flex items-center justify-center text-slate-950 font-bold">
               <i className="fas fa-chart-line"></i>
            </div>
            <h4 className="text-2xl font-black tracking-tighter italic uppercase">GOALPRO<span className="text-emerald-400">AI</span></h4>
          </div>
          <p className="text-[11px] text-slate-500 font-black uppercase tracking-[0.4em] mb-12 max-w-xl mx-auto leading-relaxed">
            Consolidated Global Football Intelligence for High-Performance Decision Making.
          </p>
          <div className="flex flex-wrap justify-center gap-x-12 gap-y-6 text-slate-400 text-xs font-black uppercase tracking-widest border-t border-slate-800/50 pt-10">
             <a href="https://www.statarea.com" target="_blank" rel="noreferrer" className="hover:text-emerald-400 transition-colors">Statarea.com</a>
             <a href="https://www.forebet.com" target="_blank" rel="noreferrer" className="hover:text-emerald-400 transition-colors">Forebet.com</a>
             <a href="https://footystats.org" target="_blank" rel="noreferrer" className="hover:text-emerald-400 transition-colors">Footystats.org</a>
          </div>
          <p className="mt-12 text-[10px] text-slate-600 font-bold uppercase">
            &copy; {new Date().getFullYear()} GoalPro AI. Analytical purposes only.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default App;
