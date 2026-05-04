import React, { useState, useMemo } from 'react';
import Papa from 'papaparse';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Upload, 
  Trash2, 
  Play, 
  RotateCcw,
  Users
} from 'lucide-react';
import { cn } from './lib/utils';
import { Participant, RefundStatus, RefundSummary } from './types';

interface ParticipantRowProps {
  participant: Participant;
}

const ParticipantRowAlt: React.FC<ParticipantRowProps> = ({ participant }) => {
  return (
    <motion.div 
      layout
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      className="grid grid-cols-4 items-center p-5 border-b border-white/5 hover:bg-white/[0.02] transition-colors"
    >
      <div className="flex items-center gap-3">
        <span className="font-mono text-xs text-neon font-bold">{participant.bibNumber || '??'}</span>
        <span className="text-xs font-bold truncate pr-2 uppercase italic">{participant.name}</span>
      </div>
      <span className="text-[10px] opacity-40 font-medium truncate">{participant.email}</span>
      <span className="text-xs font-mono font-bold">{participant.currency}{participant.amount.toFixed(2)}</span>
      <div className="flex items-center justify-end gap-2 pr-2">
        <span className={cn(
          "text-[10px] font-black uppercase italic tracking-tighter",
          participant.status === RefundStatus.REFUNDED && "text-emerald-400",
          participant.status === RefundStatus.FAILED && "text-rose-400",
          participant.status === RefundStatus.PROCESSING && "text-amber-400",
          participant.status === RefundStatus.IDLE && "text-white/20"
        )}>
          {participant.status}
        </span>
        <div className={cn(
          "w-1.5 h-1.5 rounded-full",
          participant.status === RefundStatus.REFUNDED && "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.6)]",
          participant.status === RefundStatus.FAILED && "bg-rose-400 shadow-[0_0_6px_rgba(248,113,113,0.6)]",
          participant.status === RefundStatus.PROCESSING && "bg-amber-400 animate-pulse",
          participant.status === RefundStatus.IDLE && "bg-white/20"
        )} />
      </div>
    </motion.div>
  );
};

export default function App() {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const summary = useMemo<RefundSummary>(() => {
    return participants.reduce((acc, p) => ({
      totalParticipants: acc.totalParticipants + 1,
      totalAmount: acc.totalAmount + p.amount,
      refundedCount: acc.refundedCount + (p.status === RefundStatus.REFUNDED ? 1 : 0),
      failedCount: acc.failedCount + (p.status === RefundStatus.FAILED ? 1 : 0),
      recoveredAmount: acc.recoveredAmount + (p.status === RefundStatus.REFUNDED ? p.amount : 0),
    }), {
      totalParticipants: 0,
      totalAmount: 0,
      refundedCount: 0,
      failedCount: 0,
      recoveredAmount: 0,
    });
  }, [participants]);

  const handleFileUpload = (file: File) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const data = results.data as any[];
        const mapped: Participant[] = data.map((row, idx) => ({
          id: crypto.randomUUID(),
          name: row.name || row.Name || 'Unknown Runner',
          email: row.email || row.Email || 'no-email@runner.com',
          amount: parseFloat(row.amount || row.Amount || '0'),
          currency: row.currency || row.Currency || '$',
          bibNumber: row.bib || row.Bib || `#${1000 + idx}`,
          status: RefundStatus.IDLE
        }));
        setParticipants(mapped);
      }
    });
  };

  const processRefunds = async () => {
    if (isProcessing) return;
    setIsProcessing(true);

    const updated = [...participants];
    
    for (let i = 0; i < updated.length; i++) {
      updated[i] = { ...updated[i], status: RefundStatus.PROCESSING };
      setParticipants([...updated]);
      
      await new Promise(resolve => setTimeout(resolve, 300 + Math.random() * 500));

      const success = Math.random() > 0.05;
      updated[i] = { 
        ...updated[i], 
        status: success ? RefundStatus.REFUNDED : RefundStatus.FAILED,
        error: success ? undefined : "Bank server timed out" 
      };
      setParticipants([...updated]);
    }

    setIsProcessing(false);
  };

  const clearRace = () => {
    if (isProcessing) return;
    setParticipants([]);
  };

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-dark-bg text-white font-sans overflow-x-hidden">
      {/* Sidebar - Stacks on Mobile, Side panel on Desktop */}
      <aside className="w-full lg:w-[340px] p-6 lg:p-8 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-white/10 shrink-0 bg-dark-bg/80 lg:bg-dark-bg/50 backdrop-blur-md relative z-30">
        <div>
          <div className="mb-8 lg:mb-12 flex justify-between items-start lg:block">
            <div>
              <h1 className="text-2xl lg:text-3xl font-black italic tracking-tighter text-neon leading-none">
                RECLAIM<br/>RUNNER
              </h1>
              <p className="text-[10px] opacity-50 uppercase tracking-[0.2em] mt-3">Bulk Refund Protocol v1.02</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-4 lg:space-y-6 mb-8 lg:mb-0">
            <div className="bg-card-bg border-l-4 border-neon p-4 lg:p-5">
              <span className="text-[10px] uppercase opacity-50 tracking-widest block mb-1">Total Stake</span>
              <div className="text-xl lg:text-2xl font-bold font-mono">
                {participants[0]?.currency || '$'}{summary.totalAmount.toLocaleString()}
              </div>
            </div>
            
            <div className="bg-card-bg border-l-4 border-neon p-4 lg:p-5">
              <span className="text-[10px] uppercase opacity-50 tracking-widest block mb-1">Runners Identified</span>
              <div className="text-xl lg:text-2xl font-bold font-mono">{summary.totalParticipants}</div>
            </div>

            <div className="bg-card-bg border-l-4 border-neon p-4 lg:p-5">
              <span className="text-[10px] uppercase opacity-50 tracking-widest block mb-1">Recovered Funds</span>
              <div className="text-xl lg:text-2xl font-bold font-mono text-neon">
                {participants[0]?.currency || '$'}{summary.recoveredAmount.toLocaleString()}
              </div>
            </div>
          </div>
        </div>

        <div className="hidden lg:block p-4 border border-neon/30 rounded-lg text-center bg-neon/5">
          <span className="text-[10px] uppercase tracking-[0.2em] block mb-3 font-bold">Secure Link Established</span>
          <div className="flex justify-center gap-1.5 px-4">
            <div className="h-1 flex-1 bg-neon shadow-[0_0_8px_rgba(193,255,0,0.5)]"></div>
            <div className={cn("h-1 flex-1 bg-neon transition-opacity duration-300", summary.refundedCount > 0 ? "opacity-100" : "opacity-20")}></div>
            <div className={cn("h-1 flex-1 bg-neon transition-opacity duration-300", summary.refundedCount === summary.totalParticipants && summary.totalParticipants > 0 ? "opacity-100 shadow-[0_0_8px_rgba(193,255,0,0.5)]" : "opacity-10")}></div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 relative flex flex-col lg:h-screen overflow-hidden">
        {/* Background Decorative Elements */}
        <div className="absolute inset-0 pointer-events-none z-0">
          <div className="big-text text-neon opacity-[0.03] absolute top-10 left-10 -z-10 select-none hidden lg:block">
            REFUND
          </div>
          {/* Lane Lines */}
          <div className="absolute inset-0 flex flex-col justify-around py-20 opacity-50 lg:opacity-100">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="lane-line h-px w-full" />
            ))}
          </div>
        </div>

        {/* Content Overlay */}
        <div className="relative z-10 flex-1 flex flex-col p-6 lg:p-10 overflow-hidden lg:h-full">
          {/* Header Section */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-6 lg:mb-12 mb-8">
            <div className="max-w-md">
              <h2 className="text-4xl lg:text-6xl font-black uppercase italic leading-none tracking-tighter">
                The Finish Line<br/>
                <span className="text-neon">Is Just The Start</span>
              </h2>
            </div>
            
            <div className="flex items-center gap-4 bg-white/5 p-2 pr-4 rounded-full border border-white/10 shrink-0 self-end sm:self-auto">
              <span className="text-[10px] uppercase tracking-widest pl-3 font-bold opacity-70">Admin Mode: Active</span>
              <div className="w-10 h-5 bg-black/40 rounded-full flex items-center p-1 border border-white/20">
                <motion.div 
                  className="w-3 h-3 bg-neon rounded-full" 
                  animate={{ x: isProcessing ? 18 : 0 }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10 flex-1 overflow-hidden">
            {/* Left Column: Actions & Progress */}
            <div className="flex flex-col gap-6 lg:gap-8 h-full lg:overflow-y-auto no-scrollbar pb-6 lg:pb-0">
              {participants.length === 0 ? (
                <div 
                  className={cn(
                    "flex-1 min-h-[300px] border-2 border-dashed rounded-[2rem] flex flex-col items-center justify-center p-8 lg:p-10 text-center transition-all duration-300",
                    dragActive ? "border-neon bg-neon/10" : "border-white/10 bg-white/5"
                  )}
                  onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragActive(false);
                    const file = e.dataTransfer.files[0];
                    if (file) handleFileUpload(file);
                  }}
                >
                  <div className="w-16 lg:w-20 h-16 lg:h-20 bg-neon rounded-full flex items-center justify-center mb-6 lg:mb-8 shadow-[0_0_20px_rgba(193,255,0,0.3)]">
                    <Upload className="w-8 lg:w-10 h-8 lg:h-10 text-black stroke-[3]" />
                  </div>
                  <h3 className="text-xl lg:text-2xl font-black uppercase italic mb-3 tracking-tight">Upload Race Manifest</h3>
                  <p className="text-xs lg:text-sm opacity-50 px-4 lg:px-12 leading-relaxed">
                    Drop your CSV file containing runner details to initiate the bulk refund protocol.
                  </p>
                  <label className="mt-8 lg:mt-10 px-8 lg:px-10 py-3 lg:py-4 bg-neon text-black font-black uppercase text-[10px] lg:text-xs tracking-[0.2em] rounded-full hover:scale-105 active:scale-95 transition-all cursor-pointer shadow-[0_0_20px_rgba(193,255,0,0.2)]">
                    Browse Files
                    <input type="file" hidden accept=".csv" onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])} />
                  </label>
                </div>
              ) : (
                <div className="flex flex-col gap-4 lg:gap-6">
                  <div className="bg-card-bg border border-white/10 p-6 lg:p-8 rounded-[2rem] flex flex-col gap-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-neon shadow-[0_0_8px_#C1FF00]" />
                        <h3 className="text-[10px] lg:text-xs uppercase font-black tracking-widest">Protocol Status</h3>
                      </div>
                      <span className="text-[10px] font-mono opacity-50">SYNCED_TO_GATEWAY</span>
                    </div>

                    <div className="space-y-3">
                       <div className="flex justify-between items-end">
                         <span className="text-[10px] lg:text-xs uppercase font-bold opacity-40 tracking-wider">Queue Progress</span>
                         <span className="text-xs lg:text-sm font-black text-neon italic">
                           {summary.refundedCount + summary.failedCount} / {summary.totalParticipants} ATTACHED
                         </span>
                       </div>
                       <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden border border-white/10">
                         <motion.div 
                           className="h-full bg-neon shadow-[0_0_10px_#C1FF00]"
                           animate={{ width: `${((summary.refundedCount + summary.failedCount) / summary.totalParticipants) * 100}%` }}
                         />
                       </div>
                    </div>

                    <div className="flex gap-4 pt-4 border-t border-white/5">
                      <button 
                        onClick={processRefunds}
                        disabled={isProcessing || summary.totalParticipants === 0}
                        className="flex-1 py-3 lg:py-4 bg-neon text-black font-black uppercase text-[10px] lg:text-xs tracking-[0.2em] rounded-xl hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-30 disabled:scale-100 flex items-center justify-center gap-2"
                      >
                        {isProcessing ? <RotateCcw className="w-4 h-4 animate-spin stroke-[3]" /> : <Play className="w-4 h-4 stroke-[3]" />}
                        {isProcessing ? "PROCESSING..." : "INITIATE TRANSFER"}
                      </button>
                      <button 
                        onClick={clearRace}
                        disabled={isProcessing}
                        className="p-3 lg:p-4 bg-white/5 text-white/50 border border-white/10 rounded-xl hover:bg-rose-500/20 hover:text-rose-400 hover:border-rose-500/30 transition-all disabled:opacity-20"
                      >
                         <Trash2 className="w-4 lg:w-5 h-4 lg:h-5" />
                      </button>
                    </div>
                  </div>
                  
                  {/* Additional info badge */}
                  <div className="flex gap-6 lg:gap-8 p-5 lg:p-6 bg-white/5 border border-white/10 rounded-2xl">
                     <div>
                       <div className="text-[8px] lg:text-[10px] uppercase opacity-30 font-bold mb-1 tracking-widest">Gateway</div>
                       <div className="font-bold text-[10px] lg:text-xs italic underline decoration-neon underline-offset-4 decoration-2">RUN_FINISH_PRO</div>
                     </div>
                     <div>
                       <div className="text-[8px] lg:text-[10px] uppercase opacity-30 font-bold mb-1 tracking-widest">Success</div>
                       <div className="font-bold text-[10px] lg:text-xs italic">98.4% RATE</div>
                     </div>
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: List */}
            <div className="flex flex-col overflow-hidden h-[400px] lg:h-auto pb-6 lg:pb-0">
               <div className="flex items-center gap-2 mb-4 pl-2">
                 <div className="w-2 h-2 rounded-full bg-neon shadow-[0_0_8px_#C1FF00]" />
                 <h3 className="text-[10px] lg:text-xs uppercase font-black tracking-widest">Active Interceptions</h3>
               </div>
               
               <div className="flex-1 bg-black/40 border border-white/10 rounded-[2rem] overflow-hidden flex flex-col min-h-0">
                  {participants.length > 0 ? (
                    <>
                      <div className="grid grid-cols-4 p-4 lg:p-5 bg-white/5 text-[8px] lg:text-[10px] uppercase font-black tracking-widest opacity-40 border-b border-white/5 sticky top-0 z-10 backdrop-blur-md">
                        <span>Bib / Runner</span>
                        <span>Contact</span>
                        <span>Amount</span>
                        <span className="text-right pr-2">Status</span>
                      </div>
                      <div className="flex-1 overflow-y-auto no-scrollbar">
                        <AnimatePresence initial={false}>
                          {participants.map((p) => (
                            <ParticipantRowAlt key={p.id} participant={p} />
                          ))}
                        </AnimatePresence>
                      </div>
                    </>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center opacity-10 p-12">
                      <Users className="w-12 lg:w-16 h-12 lg:h-16 mb-4" />
                      <span className="text-[10px] lg:text-xs uppercase font-black italic">Manifest Empty</span>
                    </div>
                  )}
               </div>
            </div>
          </div>

          <div className="mt-8 lg:mt-10 h-10 flex items-center justify-between border-t border-white/10 pt-6">
            <div className="flex gap-4 lg:gap-8 overflow-hidden">
               <span className="text-[8px] lg:text-[10px] font-bold text-neon italic whitespace-nowrap uppercase">System_Running_Normal</span>
               <span className="text-[8px] lg:text-[10px] font-bold opacity-30 italic hidden sm:inline">LATENCY: 42MS</span>
            </div>
            <div className="flex gap-3 lg:gap-4 shrink-0">
              <span className="text-base lg:text-lg font-black text-neon italic">01</span>
              <span className="text-base lg:text-lg font-black opacity-10 italic">02</span>
              <span className="text-base lg:text-lg font-black opacity-10 italic">03</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

