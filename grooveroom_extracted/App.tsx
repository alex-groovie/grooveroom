
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { analyzeProgression, analyzeSingleChord } from './geminiService';
import { ChordAnalysis, ProgressionData, AnalysisResponse, SavedProgression, ScaleOption } from './types';
import { 
  Music, Play, Square, Loader2, Info, ChevronRight, Hash, Layers, Volume2, 
  Target, Save, Trash2, FolderOpen, Plus, Repeat, Timer, Edit3, Check, Star, Search, Clock, Sparkles, MapPin, Zap, Activity, GitCommit, ArrowRightLeft
} from 'lucide-react';
import { playProgression, stopProgression } from './chordPlayer';
import { db, getAllProgressions, saveProgression, deleteProgression, toggleFavorite } from './db';

// Helper to normalize musical notes (e.g., BB -> Bb)
const normalizeNote = (note: string): string => {
  return note.replace(/([A-G])B/g, '$1b');
};

const noteToSemitone = (note: string): number => {
  const map: Record<string, number> = {
    'c': 0, 'c#': 1, 'db': 1, 'd': 2, 'd#': 3, 'eb': 3, 'e': 4, 'f': 5, 
    'f#': 6, 'gb': 6, 'g': 7, 'g#': 8, 'ab': 8, 'a': 9, 'a#': 10, 'bb': 10, 'b': 11
  };
  const match = note.toLowerCase().match(/([a-g][b#]?)/);
  return match ? map[match[1]] : 0;
};

const ScaleStaff: React.FC<{ 
  notes: string[]; 
  guideTones: string[]; 
  colorTones: string[];
  prevGuideTones?: string[];
}> = ({ notes, guideTones, colorTones, prevGuideTones }) => {
  const isGuide = (note: string) => guideTones.some(g => note.toLowerCase().includes(g.toLowerCase()) || g.toLowerCase().includes(note.toLowerCase()));
  const isColor = (note: string) => colorTones.some(c => note.toLowerCase().includes(c.toLowerCase()) || c.toLowerCase().includes(note.toLowerCase()));

  const rootValue = useMemo(() => notes.length > 0 ? noteToSemitone(notes[0]) : 0, [notes]);

  const calculateY = (note: string) => {
    let val = noteToSemitone(note);
    while (val < rootValue) val += 12;
    const interval = val - rootValue;
    return 80 - (interval / 12) * 60;
  };

  const notePositions = useMemo(() => {
    if (notes.length === 0) return [];
    let lastRaw = rootValue;
    
    return notes.map((note, idx) => {
      let currentRaw = noteToSemitone(note);
      while (currentRaw < lastRaw) {
        currentRaw += 12;
      }
      lastRaw = currentRaw;
      const interval = currentRaw - rootValue;
      const x = (idx / (notes.length - 1)) * 80 + 10;
      const y = 80 - (interval / 12) * 60;
      return { note: normalizeNote(note), x, y };
    });
  }, [notes, rootValue]);

  const voiceLeadingLines = useMemo(() => {
    if (!prevGuideTones || prevGuideTones.length === 0 || notePositions.length === 0) return [];
    
    return guideTones.map((curr) => {
      const currY = calculateY(curr);
      const currPos = notePositions.find(p => p.note.toLowerCase().includes(normalizeNote(curr).toLowerCase()) || normalizeNote(curr).toLowerCase().includes(p.note.toLowerCase()));
      
      if (!currPos) return null;

      const prev = prevGuideTones.reduce((prevBest, p) => {
        const pY = calculateY(p);
        const bestY = calculateY(prevBest);
        return Math.abs(pY - currY) < Math.abs(bestY - currY) ? p : prevBest;
      });

      const prevY = calculateY(prev);
      return {
        prevNote: normalizeNote(prev),
        currNote: normalizeNote(curr),
        x1: -5,
        y1: prevY,
        x2: currPos.x,
        y2: currPos.y
      };
    }).filter(Boolean);
  }, [guideTones, prevGuideTones, notePositions]);

  return (
    <div className="mt-4 mb-2">
      <div className="relative h-24 w-full bg-black/30 rounded-xl border border-white/5 overflow-hidden group shadow-inner">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="absolute w-full h-[1px] bg-white/10" style={{ top: `${25 + i * 12}%` }} />
        ))}
        
        <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
          {voiceLeadingLines.map((line, i) => (
            <path
              key={i}
              d={`M ${line!.x1}% ${line!.y1}% C 5% ${line!.y1}%, 5% ${line!.y2}%, ${line!.x2}% ${line!.y2}%`}
              fill="none"
              stroke="rgba(245, 158, 11, 0.2)"
              strokeWidth="1.5"
              className="animate-dash"
            />
          ))}
        </svg>

        <div className="absolute inset-0 px-6 pb-2">
          {/* Ghost Notes for context */}
          {prevGuideTones?.map((note, idx) => (
            <div 
              key={`prev-${idx}`}
              className="absolute flex flex-col items-center opacity-10 transition-all"
              style={{ left: '0%', bottom: `${100 - calculateY(note)}%` }}
            >
              <div className="w-2.5 h-1.5 rounded-full bg-amber-500 transform rotate-[-25deg]" />
            </div>
          ))}

          {notePositions.map((pos, idx) => {
            const guide = isGuide(pos.note);
            const color = isColor(pos.note);

            return (
              <div 
                key={idx} 
                className="absolute flex flex-col items-center transition-all duration-500 ease-out"
                style={{ 
                  left: `${pos.x}%`,
                  bottom: `${100 - pos.y}%`
                }}
              >
                <div 
                  className={`w-3.5 h-2.5 rounded-full transform rotate-[-25deg] transition-all group-hover:scale-110 shadow-lg ${
                    guide ? 'bg-amber-500 ring-[3px] ring-amber-500/30' : 
                    color ? 'bg-cyan-400 ring-[2px] ring-cyan-400/30' : 
                    'bg-slate-500'
                  }`}
                />
                <span className={`text-[10px] mt-1 font-black tracking-tighter ${guide ? 'text-amber-500 drop-shadow-[0_0_5px_rgba(245,158,11,0.5)]' : color ? 'text-cyan-400' : 'text-slate-500'}`}>
                  {pos.note}
                </span>
                {guide && (
                  <div className="absolute -top-1 w-0.5 h-4 bg-amber-500/20 -z-10" />
                )}
              </div>
            );
          })}
        </div>
      </div>
      <div className="flex justify-between items-center mt-2 px-1">
        <div className="flex gap-4">
          <div className="flex items-center gap-1.5 group cursor-help" title="3rd and 7th: The core identity of the chord">
            <div className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]" />
            <span className="text-[10px] text-gray-400 uppercase font-black tracking-widest">Guide Tones</span>
          </div>
          <div className="flex items-center gap-1.5 group cursor-help" title="9ths, 11ths, 13ths: The flavor and tension">
            <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.6)]" />
            <span className="text-[10px] text-gray-400 uppercase font-black tracking-widest">Color Tones</span>
          </div>
        </div>
        {prevGuideTones && (
          <div className="flex items-center gap-1 bg-amber-500/10 px-2 py-0.5 rounded-full">
            <GitCommit className="w-3 h-3 text-amber-500" />
            <span className="text-[8px] text-amber-500 uppercase font-black tracking-tighter">Voice Leading</span>
          </div>
        )}
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeChordIndex, setActiveChordIndex] = useState<number | null>(null);
  const [savedProgressions, setSavedProgressions] = useState<SavedProgression[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [newProgName, setNewProgName] = useState("");
  
  const [tempo, setTempo] = useState(110);
  const [isLooping, setIsLooping] = useState(true);

  const initialProgression: ProgressionData = {
    progression: "| G-7 | Gb | F7 | G-7 | Gb | F7 | Eb7 | D7 Db7 | C7 | Db7 D7 Eb7 |",
    keyCenter: "Bb",
    style: "Soul / Jazz-Funk",
    tempo: "Medium"
  };

  const [formData, setFormData] = useState<ProgressionData>(initialProgression);

  useEffect(() => {
    const init = async () => {
      const data = await getAllProgressions();
      setSavedProgressions(data);
      const session = await db.settings.get('current_session');
      if (session?.lastUsedProgressionId) {
        const lastProg = await db.progressions.get(session.lastUsedProgressionId);
        if (lastProg) loadProgression(lastProg);
      }
    };
    init();
  }, []);

  const refreshLibrary = async () => {
    const data = await getAllProgressions();
    setSavedProgressions(data);
  };

  const handleAnalyze = async () => {
    stopPlayback();
    setLoading(true);
    setError(null);
    try {
      const result = await analyzeProgression({
        ...formData,
        keyCenter: normalizeNote(formData.keyCenter)
      });
      setAnalysis(result);
    } catch (err: any) {
      console.error(err);
      setError(err.message?.includes('429') ? "Rate limit exceeded. Try again in a few seconds." : "Failed to fetch jazz insights.");
    } finally {
      setLoading(false);
    }
  };

  const handleChordEdit = async (index: number, newChord: string) => {
    if (!analysis) return;
    const updatedAnalyses = [...analysis.analyses];
    updatedAnalyses[index] = { ...updatedAnalyses[index], chord: newChord };
    setAnalysis({ ...analysis, analyses: updatedAnalyses });
    const newProgressionString = updatedAnalyses.map(a => a.chord).join(' ');
    setFormData(prev => ({ ...prev, progression: newProgressionString }));
    try {
      const updatedChordAnalysis = await analyzeSingleChord(newChord, index, newProgressionString, {
        ...formData,
        keyCenter: normalizeNote(formData.keyCenter)
      });
      const finalAnalyses = [...updatedAnalyses];
      finalAnalyses[index] = updatedChordAnalysis;
      setAnalysis({ ...analysis, analyses: finalAnalyses });
    } catch (err) {
      setError("Failed to re-analyze chord.");
    }
  };

  const startPlayback = async () => {
    if (isPlaying) { stopPlayback(); return; }
    setIsPlaying(true);
    try {
      await playProgression(formData.progression, tempo, isLooping, (index) => setActiveChordIndex(index), () => {
        setIsPlaying(false);
        setActiveChordIndex(null);
      });
    } catch (err) {
      setIsPlaying(false);
    }
  };

  const stopPlayback = () => {
    stopProgression();
    setIsPlaying(false);
    setActiveChordIndex(null);
  };

  const handleSave = async () => {
    if (!newProgName.trim()) return;
    const id = crypto.randomUUID();
    const newSave: SavedProgression = {
      ...formData,
      id,
      name: newProgName.trim(),
      timestamp: Date.now(),
      bpm: tempo,
      isLooping: isLooping
    };
    await saveProgression(newSave);
    await db.settings.put({ id: 'current_session', lastUsedProgressionId: id, volume: 1 });
    setNewProgName("");
    setShowSaveDialog(false);
    await refreshLibrary();
  };

  const loadProgression = (saved: SavedProgression) => {
    setFormData({
      progression: saved.progression,
      keyCenter: saved.keyCenter,
      style: saved.style,
      tempo: saved.tempo
    });
    setTempo(saved.bpm || 110);
    setIsLooping(saved.isLooping ?? true);
    stopPlayback();
    db.settings.put({ id: 'current_session', lastUsedProgressionId: saved.id, volume: 1 });
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await deleteProgression(id);
    await refreshLibrary();
  };

  const handleToggleFavorite = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await toggleFavorite(id);
    await refreshLibrary();
  };

  const resetForm = () => {
    setFormData(initialProgression);
    setTempo(110);
    setIsLooping(true);
    stopPlayback();
  };

  const filteredLibrary = useMemo(() => {
    return savedProgressions.filter(p => 
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      p.progression.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [savedProgressions, searchTerm]);

  useEffect(() => {
    handleAnalyze();
    return () => stopPlayback();
  }, []);

  return (
    <div className="min-h-screen pb-20">
      <header className="border-b border-white/10 bg-black/40 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-amber-500/20 p-2 rounded-lg">
              <Music className="text-amber-500 w-6 h-6" />
            </div>
            <h1 className="jazz-title text-2xl font-bold italic tracking-tight text-amber-500">
              Jazzcat Improv
            </h1>
          </div>
          <div className="flex gap-2">
            <button onClick={isPlaying ? stopPlayback : startPlayback} className={`flex items-center gap-2 font-semibold py-2 px-5 rounded-full transition-all active:scale-95 ${isPlaying ? 'bg-red-600 text-white' : 'bg-white/10 text-white border border-white/10 hover:bg-white/20'}`}>
              {isPlaying ? <Square className="w-4 h-4 fill-current" /> : <Volume2 className="w-4 h-4" />}
              {isPlaying ? 'Stop' : 'Backing'}
            </button>
            <button onClick={handleAnalyze} disabled={loading} className="flex items-center gap-2 bg-amber-600 hover:bg-amber-500 disabled:bg-amber-900 text-white font-semibold py-2 px-5 rounded-full transition-all shadow-lg shadow-amber-900/20">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              {loading ? 'Wait...' : 'Analyze'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-4 space-y-6">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6 shadow-xl relative">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Layers className="w-5 h-5 text-amber-500" /> Editor
              </h2>
              <div className="flex gap-2">
                <button onClick={resetForm} className="p-1.5 hover:bg-white/10 rounded-lg text-gray-400" title="Reset"><Plus className="w-4 h-4 rotate-45" /></button>
                <button onClick={() => setShowSaveDialog(!showSaveDialog)} className="p-1.5 hover:bg-white/10 rounded-lg text-amber-500" title="Save to DB"><Save className="w-4 h-4" /></button>
              </div>
            </div>

            {showSaveDialog && (
              <div className="mb-4 p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl animate-in zoom-in-95">
                <label className="block text-[10px] uppercase font-bold text-amber-500 mb-1">Save Progression</label>
                <div className="flex gap-2">
                  <input autoFocus type="text" value={newProgName} onChange={(e) => setNewProgName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSave()} className="flex-1 bg-black/40 border border-amber-500/30 rounded-lg px-3 py-1 text-sm outline-none" placeholder="Name..." />
                  <button onClick={handleSave} className="bg-amber-600 hover:bg-amber-500 text-white px-3 py-1 rounded-lg text-xs font-bold transition-all">Save</button>
                </div>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-xs uppercase font-bold text-gray-500 mb-1">Chords</label>
                <textarea value={formData.progression} onChange={(e) => setFormData({...formData, progression: e.target.value})} className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-sm h-24 focus:ring-2 focus:ring-amber-500 outline-none font-mono" />
              </div>
              <div className="p-3 bg-black/40 rounded-xl border border-white/5 space-y-3">
                <div className="flex items-center justify-between">
                   <div className="flex items-center gap-2 text-xs font-bold text-gray-500 uppercase">
                      <Timer className="w-3.5 h-3.5" /> <span className="text-amber-500 font-mono">{tempo} BPM</span>
                   </div>
                   <button onClick={() => setIsLooping(!isLooping)} className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-[10px] font-bold uppercase ${isLooping ? 'bg-amber-500/20 text-amber-500' : 'bg-white/5 text-gray-500'}`}>
                    <Repeat className={`w-3 h-3 ${isLooping ? 'animate-pulse' : ''}`} /> {isLooping ? 'Loop' : 'Once'}
                   </button>
                </div>
                <input type="range" min="60" max="200" step="1" value={tempo} onChange={(e) => setTempo(parseInt(e.target.value))} className="w-full h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-amber-500" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-xs uppercase font-bold text-gray-500 mb-1">Key</label>
                  <input type="text" value={formData.keyCenter} onChange={(e) => setFormData({...formData, keyCenter: e.target.value})} className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-sm focus:ring-2 focus:ring-amber-500 outline-none" />
                </div>
                <div><label className="block text-xs uppercase font-bold text-gray-500 mb-1">Style</label>
                  <input type="text" value={formData.style} onChange={(e) => setFormData({...formData, style: e.target.value})} className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-sm focus:ring-2 focus:ring-amber-500 outline-none" />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl p-6 shadow-xl flex flex-col h-[400px]">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold flex items-center gap-2"><FolderOpen className="w-5 h-5 text-amber-500" /> Library</h2>
              <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded-full text-gray-400 font-bold">{savedProgressions.length} Saved</span>
            </div>
            
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
              <input type="text" placeholder="Search progressions..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full bg-black/40 border border-white/10 rounded-lg py-1.5 pl-9 pr-3 text-xs outline-none focus:border-amber-500/50" />
            </div>

            <div className="space-y-2 overflow-y-auto pr-2 custom-scrollbar flex-1">
              {filteredLibrary.length === 0 ? (
                <div className="text-center py-12 text-gray-600 flex flex-col items-center">
                  <Plus className="w-8 h-8 opacity-20 mb-2" />
                  <p className="text-xs italic">No progressions found</p>
                </div>
              ) : (
                filteredLibrary.map((saved) => (
                  <div key={saved.id} onClick={() => loadProgression(saved)} className="group bg-black/20 hover:bg-white/5 border border-white/5 rounded-xl p-3 cursor-pointer transition-all flex flex-col gap-2 relative">
                    <div className="flex justify-between items-start pr-8">
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-amber-500/90 truncate flex items-center gap-2">
                          {saved.name}
                          {saved.isFavorite && <Star className="w-3 h-3 fill-amber-500 text-amber-500" />}
                        </h4>
                        <div className="flex gap-2 mt-1">
                          <span className="text-[9px] bg-amber-900/40 text-amber-500 px-1.5 py-0.5 rounded font-bold">{normalizeNote(saved.keyCenter)}</span>
                          <span className="text-[9px] bg-blue-900/40 text-blue-400 px-1.5 py-0.5 rounded font-bold">{saved.bpm} BPM</span>
                        </div>
                      </div>
                    </div>
                    <p className="text-[10px] text-gray-600 font-mono truncate border-t border-white/5 pt-2">{saved.progression}</p>
                    <div className="absolute right-3 top-3 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={(e) => handleToggleFavorite(saved.id, e)} className={`p-1.5 rounded-lg transition-all ${saved.isFavorite ? 'text-amber-500 bg-amber-500/10' : 'text-gray-500 hover:bg-white/10'}`}><Star className={`w-3.5 h-3.5 ${saved.isFavorite ? 'fill-current' : ''}`} /></button>
                      <button onClick={(e) => handleDelete(saved.id, e)} className="p-1.5 hover:bg-red-500/20 text-gray-500 hover:text-red-400 rounded-lg transition-all"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        <section className="lg:col-span-8 space-y-6">
          {error && <div className="bg-red-500/20 border border-red-500/40 text-red-200 p-4 rounded-xl flex items-center gap-3"><span>⚠️</span>{error}</div>}
          {loading && !analysis && <div className="flex flex-col items-center justify-center py-20 text-gray-500"><Loader2 className="w-12 h-12 animate-spin mb-4 text-amber-500" /><p className="animate-pulse">Analyzing harmonies...</p></div>}

          {analysis && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold flex items-center gap-2"><ChevronRight className="w-6 h-6 text-amber-500" /> Roadmap</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {analysis.analyses.map((item, idx) => (
                  <ChordCard 
                    key={idx} 
                    data={item} 
                    isActive={activeChordIndex === idx} 
                    onEdit={(newChord) => handleChordEdit(idx, newChord)} 
                    context={formData}
                    prevData={idx > 0 ? analysis.analyses[idx - 1] : undefined}
                  />
                ))}
              </div>
              <div className="mt-8 bg-white/5 border border-white/10 rounded-2xl p-6 border-l-4 border-l-amber-600">
                <h3 className="text-lg font-bold mb-3 flex items-center gap-2"><Hash className="w-5 h-5 text-amber-500" /> Theory Notes</h3>
                <p className="text-gray-400 italic leading-relaxed text-sm">"{analysis.generalAdvice}"</p>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

const ChordCard: React.FC<{ 
  data: ChordAnalysis; 
  isActive: boolean; 
  onEdit: (newChord: string) => void;
  context: ProgressionData;
  prevData?: ChordAnalysis;
}> = ({ data, isActive, onEdit, context, prevData }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(data.chord);
  
  const [selectedScaleIndex, setSelectedScaleIndex] = useState(0);

  const scaleOptions: ScaleOption[] = useMemo(() => {
    return [
      { name: normalizeNote(data.primaryScale), notes: data.scaleNotes.map(normalizeNote) },
      ...data.alternativeScales.map(s => ({ name: normalizeNote(s.name), notes: s.notes.map(normalizeNote) }))
    ];
  }, [data.primaryScale, data.scaleNotes, data.alternativeScales]);

  const currentScale = scaleOptions[selectedScaleIndex] || scaleOptions[0];

  useEffect(() => { if (isActive && cardRef.current) cardRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [isActive]);
  useEffect(() => { setEditValue(data.chord); }, [data.chord]);

  const handleFinishEdit = () => {
    setIsEditing(false);
    if (editValue !== data.chord && editValue.trim() !== '') onEdit(editValue);
  };

  const renderChordName = (name: string) => {
    const normName = normalizeNote(name);
    if (isEditing) {
      return (
        <div className="flex items-center gap-2">
          <input ref={inputRef} type="text" value={editValue} onChange={(e) => setEditValue(e.target.value)} onBlur={handleFinishEdit} onKeyDown={(e) => e.key === 'Enter' && handleFinishEdit()} className="bg-amber-500/10 border border-amber-500/50 text-white font-black rounded px-2 py-1 outline-none w-32" />
          <Check className="w-4 h-4 text-green-500 cursor-pointer" onClick={handleFinishEdit} />
        </div>
      );
    }
    const match = normName.match(/^([A-G][b#]?)(.*)$/);
    if (!match) return <span onClick={() => { setIsEditing(true); setTimeout(() => inputRef.current?.focus(), 50); }} className="cursor-text group-hover:text-amber-500">{normName}</span>;
    return (
      <div onClick={() => { setIsEditing(true); setTimeout(() => inputRef.current?.focus(), 50); }} className="cursor-text flex items-baseline group/name">
        <span>{match[1]}</span>
        {match[2] && <span className="text-amber-500 font-black drop-shadow-[0_0_8px_rgba(245,158,11,0.5)] underline underline-offset-4 decoration-2 decoration-amber-500/40">{match[2]}</span>}
        <Edit3 className="w-3 h-3 ml-2 opacity-0 group-hover/name:opacity-100 text-gray-500 transition-opacity" />
      </div>
    );
  };

  const voiceResolutions = useMemo(() => {
    if (!prevData) return [];
    return data.guideTones.map(curr => {
      const prev = prevData.guideTones.reduce((best, p) => {
         const pVal = noteToSemitone(p);
         const cVal = noteToSemitone(curr);
         const bVal = noteToSemitone(best);
         return Math.abs(pVal - cVal) < Math.abs(bVal - cVal) ? p : best;
      });
      return { from: normalizeNote(prev), to: normalizeNote(curr) };
    });
  }, [data.guideTones, prevData]);

  return (
    <div ref={cardRef} className={`bg-white/5 hover:bg-white/[0.08] border border-white/10 rounded-2xl p-5 transition-all group ${isActive ? 'active-chord scale-[1.02]' : ''}`}>
      <div className="flex justify-between items-start mb-4">
        <div className="flex flex-col">
          <h3 className={`text-2xl font-black transition-transform origin-left group-hover:scale-105 ${isActive ? 'text-white' : 'text-gray-100'}`}>{renderChordName(data.chord)}</h3>
          <div className="flex items-center gap-1.5 mt-1">
             <Target className="w-3 h-3 text-amber-500" />
             <div className="text-[11px] text-amber-500/80 font-mono font-bold uppercase tracking-widest">Guide: {data.guideTones.map(normalizeNote).join(' • ')}</div>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
           <div className="text-[10px] uppercase font-bold tracking-widest bg-amber-900/40 text-amber-500 px-2 py-1 rounded">
             {currentScale.name.split(' ')[0]}
           </div>
           {scaleOptions.length > 1 && (
             <span className="text-[8px] text-amber-500/50 uppercase font-black tracking-tighter animate-pulse">
               <Sparkles className="w-2 h-2 inline-block mr-1" />
               Alt Available
             </span>
           )}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5 mb-2">
          {scaleOptions.map((opt, i) => (
            <button
              key={i}
              onClick={() => setSelectedScaleIndex(i)}
              className={`text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-md border transition-all ${
                selectedScaleIndex === i 
                ? 'bg-amber-500 border-amber-500 text-black shadow-[0_0_12px_rgba(245,158,11,0.3)]' 
                : 'bg-white/5 border-white/10 text-gray-500 hover:border-amber-500/50'
              }`}
            >
              {opt.name}
            </button>
          ))}
        </div>

        <ScaleStaff 
          notes={currentScale.notes} 
          guideTones={data.guideTones.map(normalizeNote)} 
          colorTones={data.colorTones.map(normalizeNote)} 
          prevGuideTones={prevData?.guideTones.map(normalizeNote)}
        />
        
        {prevData && (
          <div className="flex flex-wrap gap-2 py-1.5 px-2 bg-amber-500/5 rounded-lg border border-amber-500/10">
            <span className="text-[9px] font-black uppercase text-amber-500/60 flex items-center gap-1"><ArrowRightLeft className="w-3 h-3" /> Resolution:</span>
            {voiceResolutions.map((res, i) => (
              <span key={i} className="text-[9px] font-bold text-gray-400 bg-black/30 px-1.5 py-0.5 rounded border border-white/5">
                {res.from} → <span className="text-amber-500">{res.to}</span>
              </span>
            ))}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 mt-4">
          <div>
            <span className="text-xs font-bold text-gray-500 uppercase block mb-1">Colors</span>
            <div className="flex flex-wrap gap-1">{data.colorTones.map(normalizeNote).map((tone, i) => <span key={i} className="text-[10px] bg-white/10 px-2 py-0.5 rounded text-gray-300">{tone}</span>)}</div>
          </div>
          <div>
            <span className="text-xs font-bold text-gray-500 uppercase block mb-1 text-amber-500/80 italic">Advanced</span>
            <p className="text-[10px] text-amber-200/80 leading-tight">{normalizeNote(data.advancedOption)}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2 px-3 bg-black/40 rounded-xl border border-white/5">
           <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-tight text-gray-500">
             <MapPin className="w-3 h-3 text-amber-600" />
             <span className="text-gray-300">Key: <span className="text-amber-500">{normalizeNote(context.keyCenter)}</span></span>
           </div>
           <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-tight text-gray-500">
             <Zap className="w-3 h-3 text-amber-600" />
             <span className="text-gray-300">Style: <span className="text-amber-500">{context.style}</span></span>
           </div>
           <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-tight text-gray-500">
             <Activity className="w-3 h-3 text-amber-600" />
             <span className="text-gray-300">Feel: <span className="text-amber-500">{context.tempo}</span></span>
           </div>
        </div>

        <div className="pt-2 border-t border-white/5">
          <p className="text-sm text-gray-300 font-medium leading-snug"><span className="text-amber-500 mr-2 text-xs">TIP:</span>{normalizeNote(data.improvTip)}</p>
        </div>
      </div>
    </div>
  );
};

export default App;
