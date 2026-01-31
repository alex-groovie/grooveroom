
import * as Tone from 'tone';

const notesMap: Record<string, number> = {
  'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11
};

const getNoteName = (midi: number) => {
  const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const octave = Math.floor(midi / 12);
  return names[midi % 12] + octave;
};

/**
 * Generates raw MIDI intervals for a chord type.
 */
const getChordIntervals = (type: string): number[] => {
  if (type.includes('maj7')) return [4, 7, 11, 14]; // 3, 5, 7, 9
  if (type.includes('-7') || type.includes('m7')) return [3, 7, 10, 14]; // b3, 5, b7, 9
  if (type.includes('7')) return [4, 10, 14, 17]; // 3, b7, 9, 13 (typical funk/jazz shell + color)
  if (type.includes('dim7')) return [3, 6, 9];
  if (type.includes('m7b5') || type.includes('ø')) return [3, 6, 10];
  if (type.includes('m') || type.includes('-')) return [3, 7, 10];
  return [4, 7, 10]; // default dominant-ish triad
};

/**
 * Calculates the best MIDI notes for a chord using voice-leading.
 * - Root is kept in a stable bass register (Octave 2).
 * - Upper structure is shifted to be closest to the previous chord's average pitch.
 */
export const getVoiceLedMidiNotes = (chord: string, previousMidi: number[] = []): number[] => {
  const match = chord.match(/^([A-G][b#]?)(.*)$/);
  if (!match) return [];
  
  const rootStr = match[1];
  const type = match[2].toLowerCase();
  const rootBase = notesMap[rootStr];
  if (rootBase === undefined) return [];

  // 1. Root in bass register (stable foundation)
  const bassNote = rootBase + 12 * 2; // C2 range

  // 2. Upper structure intervals
  const upperIntervals = getChordIntervals(type);
  let upperMidi = upperIntervals.map(interval => rootBase + interval);

  if (previousMidi.length > 0) {
    // Calculate previous upper structure centroid (ignore the bass note)
    const prevUpper = previousMidi.slice(1);
    const prevAvg = prevUpper.reduce((a, b) => a + b, 0) / prevUpper.length;

    // Shift the entire upper structure by octaves to minimize distance to previous average
    // Start at octave 4 (standard comping range)
    upperMidi = upperMidi.map(m => m + 12 * 4);
    
    // Find best octave shift (-1, 0, or +1)
    let bestShift = 0;
    let minDiff = Infinity;

    [-1, 0, 1].forEach(shift => {
      const shifted = upperMidi.map(m => m + shift * 12);
      const avg = shifted.reduce((a, b) => a + b, 0) / shifted.length;
      const diff = Math.abs(avg - prevAvg);
      if (diff < minDiff) {
        minDiff = diff;
        bestShift = shift;
      }
    });

    upperMidi = upperMidi.map(m => m + bestShift * 12);
  } else {
    // Default starting range for first chord
    upperMidi = upperMidi.map(m => m + 12 * 4);
  }

  return [bassNote, ...upperMidi];
};

let rhodesSynth: Tone.PolySynth | null = null;

export const initSynth = () => {
  if (!rhodesSynth) {
    rhodesSynth = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 2,
      modulationIndex: 8,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.03, decay: 0.3, sustain: 0.4, release: 1.5 },
      modulation: { type: 'sine' },
      modulationEnvelope: { attack: 0.1, decay: 0.2, sustain: 0.3, release: 1.0 }
    }).toDestination();
    
    const reverb = new Tone.Reverb({ decay: 2, wet: 0.3 }).toDestination();
    rhodesSynth.connect(reverb);
    rhodesSynth.volume.value = -20;
  }
  return rhodesSynth;
};

export const playProgression = async (
  progression: string, 
  bpm: number,
  loop: boolean,
  onChordChange: (index: number) => void,
  onFinished: () => void
) => {
  await Tone.start();
  const synth = initSynth();
  
  const bars = progression.split('|').map(b => b.trim()).filter(b => b.length > 0);
  const sequence: { chord: string; time: number; duration: number; index: number }[] = [];
  
  let currentTime = 0;
  let flatIndex = 0;
  bars.forEach((bar) => {
    const chordsInBar = bar.split(/\s+/).filter(c => c.length > 0);
    const duration = 4 / chordsInBar.length; 
    chordsInBar.forEach((chord) => {
      sequence.push({ chord, time: currentTime, duration, index: flatIndex++ });
      currentTime += duration;
    });
  });

  Tone.Transport.cancel();
  Tone.Transport.loop = loop;
  Tone.Transport.loopEnd = currentTime;

  let lastMidi: number[] = [];

  sequence.forEach((item) => {
    Tone.Transport.schedule((time) => {
      const currentMidi = getVoiceLedMidiNotes(item.chord, lastMidi);
      lastMidi = currentMidi;
      const noteNames = currentMidi.map(getNoteName);
      
      synth.triggerAttackRelease(noteNames, item.duration * 0.85, time);
      onChordChange(item.index);
    }, item.time);
  });

  if (!loop) {
    Tone.Transport.schedule(() => {
      onFinished();
    }, currentTime);
  }

  Tone.Transport.bpm.value = bpm;
  Tone.Transport.start();
};

export const stopProgression = () => {
  Tone.Transport.stop();
  Tone.Transport.cancel();
  if (rhodesSynth) {
    rhodesSynth.releaseAll();
  }
};
