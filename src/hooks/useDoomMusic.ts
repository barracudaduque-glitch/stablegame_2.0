import { useCallback, useRef, useEffect } from 'react';

interface DoomMusic {
  playMenuMusic: () => void;
  playGameMusic: () => void;
  playBossMusic: () => void;
  stopAllMusic: () => void;
  setVolume: (volume: number) => void;
}

export const useDoomMusic = (): DoomMusic => {
  const audioContextRef = useRef<AudioContext | null>(null);
  const currentMusicRef = useRef<{ stop: () => void } | null>(null);
  const volumeRef = useRef<number>(0.3);

  const getAudioContext = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return audioContextRef.current;
  }, []);

  const createOscillator = useCallback((frequency: number, type: OscillatorType = 'sawtooth') => {
    const audioContext = getAudioContext();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    return { oscillator, gainNode };
  }, [getAudioContext]);

  const createDistortedOscillator = useCallback((frequency: number, distortion: number = 20) => {
    const audioContext = getAudioContext();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    const waveShaperNode = audioContext.createWaveShaper();
    const filterNode = audioContext.createBiquadFilter();

    // Create BRUTAL distortion curve for DOOM Eternal sound
    const samples = 44100;
    const curve = new Float32Array(samples);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      // More aggressive distortion algorithm for heavier sound
      curve[i] = ((5 + distortion) * x * 30 * Math.PI / 180) / (Math.PI + distortion * Math.abs(x));
      // Add extra saturation for DOOM Eternal brutality
      curve[i] = Math.tanh(curve[i] * 2.5);
    }
    waveShaperNode.curve = curve;
    waveShaperNode.oversample = '4x';

    // Multi-stage filtering for DOOM Eternal tone
    filterNode.type = 'bandpass'; // Changed to bandpass for more focused aggression
    filterNode.frequency.setValueAtTime(1500, audioContext.currentTime); // Focused mid-range brutality
    filterNode.Q.setValueAtTime(15, audioContext.currentTime); // Higher Q for more resonance

    oscillator.type = 'sawtooth';
    oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
    
    oscillator.connect(waveShaperNode);
    waveShaperNode.connect(filterNode);
    filterNode.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    return { oscillator, gainNode };
  }, [getAudioContext]);

  const playDoomRiff = useCallback((notes: number[], duration: number, distortion: number = 25) => {
    const audioContext = getAudioContext();
    const oscillators: { oscillator: OscillatorNode; gainNode: GainNode }[] = [];
    
    notes.forEach((note, index) => {
      setTimeout(() => {
        const { oscillator, gainNode } = createDistortedOscillator(note, distortion);
        
        gainNode.gain.setValueAtTime(0, audioContext.currentTime);
        gainNode.gain.linearRampToValueAtTime(volumeRef.current, audioContext.currentTime + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + duration);
        
        oscillators.push({ oscillator, gainNode });
      }, index * (duration * 1000 * 0.8));
    });
    
    return oscillators;
  }, [createDistortedOscillator, getAudioContext]);

  const playPowerChord = useCallback((rootNote: number, duration: number) => {
    const audioContext = getAudioContext();
    const notes = [rootNote, rootNote * 1.5, rootNote * 2]; // Root, fifth, octave
    
    const oscillators = notes.map(note => {
      const { oscillator, gainNode } = createDistortedOscillator(note, 30);
      
      gainNode.gain.setValueAtTime(0, audioContext.currentTime);
      gainNode.gain.linearRampToValueAtTime(volumeRef.current * 0.7, audioContext.currentTime + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + duration);
      
      return { oscillator, gainNode };
    });
    
    return oscillators;
  }, [createDistortedOscillator, getAudioContext]);

  const playMenuMusic = useCallback(() => {
    if (currentMusicRef.current) {
      currentMusicRef.current.stop();
    }

    const playMenuLoop = () => {
      // DOOM Eternal style - Ultra heavy menu theme in Drop D tuning
      const doomRiff = [58.3, 61.7, 65.4, 58.3, 55.0, 58.3, 65.4, 73.4]; // Drop D brutal riff
      const ultraBass = [29.1, 30.9, 32.7, 29.1]; // Sub-bass frequencies
      const harmonyLine = [116.5, 123.5, 130.8, 116.5]; // Octave harmony
      
      // Main brutal riff with ultra distortion
      playDoomRiff(doomRiff, 0.3, 45);
      
      // Sub-bass destruction
      setTimeout(() => {
        playDoomRiff(ultraBass, 0.6, 60);
      }, 200);
      
      // Harmony brutality
      setTimeout(() => {
        playDoomRiff(harmonyLine, 0.25, 35);
      }, 400);
      
      // Crushing power chords
      setTimeout(() => {
        playPowerChord(58.3, 0.8); // Drop D power chord
      }, 800);
      
      setTimeout(() => {
        playPowerChord(55.0, 0.8); // A power chord
      }, 1200);
      
      setTimeout(() => {
        playPowerChord(65.4, 1.0); // F power chord - final crush
      }, 1600);
      
      // Add tremolo picking chaos
      for (let i = 0; i < 12; i++) {
        setTimeout(() => {
          playPowerChord(58.3, 0.08); // Ultra fast tremolo
        }, 2000 + (i * 50));
      }
    };
    
    playMenuLoop();
    const interval = setInterval(playMenuLoop, 3200); // Faster, more intense
    
    currentMusicRef.current = {
      stop: () => clearInterval(interval)
    };
  }, [playDoomRiff, playPowerChord]);

  const playGameMusic = useCallback(() => {
    if (currentMusicRef.current) {
      currentMusicRef.current.stop();
    }

    const playBattleLoop = () => {
      // DOOM Eternal battle - Djent-style polyrhythmic brutality
      const djentRiff = [73.4, 77.8, 82.4, 87.3, 73.4, 69.3, 77.8, 92.5]; // Djent progression
      const polyRhythm = [146.8, 155.6, 164.8, 174.6, 146.8, 138.6, 155.6, 185.0]; // Polyrhythmic chaos
      const crushingBass = [36.7, 38.9, 41.2, 43.7, 36.7, 34.6, 38.9, 46.2]; // Crushing low end
      
      // Main djent assault
      playDoomRiff(djentRiff, 0.12, 50);
      
      // Polyrhythmic madness
      setTimeout(() => {
        playDoomRiff(polyRhythm, 0.1, 40);
      }, 80);
      
      // Crushing bass destruction
      setTimeout(() => {
        playDoomRiff(crushingBass, 0.2, 55);
      }, 160);
      
      // Syncopated power chord chaos
      setTimeout(() => {
        playPowerChord(36.7, 0.25); // Ultra low destruction
      }, 240);
      
      setTimeout(() => {
        playPowerChord(41.2, 0.25); // Mid destruction
      }, 480);
      
      setTimeout(() => {
        playPowerChord(46.2, 0.3); // High destruction
      }, 720);
      
      // Machine gun tremolo assault
      for (let i = 0; i < 16; i++) {
        setTimeout(() => {
          playPowerChord(73.4, 0.06); // Machine gun speed
        }, 960 + (i * 30));
      }
      
      // Final breakdown
      setTimeout(() => {
        playPowerChord(29.1, 0.4); // Sub-sonic destruction
      }, 1440);
    };
    
    playBattleLoop();
    const interval = setInterval(playBattleLoop, 1600); // Faster, more chaotic
    
    currentMusicRef.current = {
      stop: () => clearInterval(interval)
    };
  }, [playDoomRiff, playPowerChord]);

  const playBossMusic = useCallback(() => {
    if (currentMusicRef.current) {
      currentMusicRef.current.stop();
    }

    const playBossLoop = () => {
      // DOOM Eternal boss - Apocalyptic 8-string brutality
      const apocalypseRiff = [51.9, 55.0, 58.3, 61.7, 51.9, 49.0, 55.0, 65.4]; // 8-string tuning
      const chaosHarmony = [103.8, 110.0, 116.5, 123.5, 103.8, 98.0, 110.0, 130.8]; // Chaotic harmony
      const subsonicBass = [25.9, 27.5, 29.1, 30.9, 25.9, 24.5, 27.5, 32.7]; // Subsonic frequencies
      const dissonantChords = [69.3, 73.4, 77.8, 82.4]; // Dissonant intervals
      
      // Apocalyptic main riff
      playDoomRiff(apocalypseRiff, 0.2, 65);
      
      // Chaotic harmony layer
      setTimeout(() => {
        playDoomRiff(chaosHarmony, 0.15, 45);
      }, 150);
      
      // Subsonic destruction
      setTimeout(() => {
        playDoomRiff(subsonicBass, 0.5, 70);
      }, 300);
      
      // Dissonant chord stabs
      setTimeout(() => {
        playDoomRiff(dissonantChords, 0.3, 55);
      }, 450);
      
      // Hyper-speed tremolo chaos
      for (let i = 0; i < 20; i++) {
        setTimeout(() => {
          playPowerChord(51.9, 0.05); // Hyper-speed tremolo
        }, 600 + (i * 40));
      }
      
      // Breakdown section
      for (let i = 0; i < 4; i++) {
        setTimeout(() => {
          playPowerChord(25.9, 0.6); // Crushing breakdown
        }, 1400 + (i * 200));
      }
      
      // Final apocalyptic chord
      setTimeout(() => {
        playPowerChord(20.6, 1.2); // Sub-bass apocalypse
      }, 2200);
      
      // Chaos fills
      for (let i = 0; i < 8; i++) {
        setTimeout(() => {
          const randomFreq = 51.9 + (Math.random() * 30);
          playPowerChord(randomFreq, 0.08);
        }, 2400 + (i * 60));
      }
    };
    
    playBossLoop();
    const interval = setInterval(playBossLoop, 2800); // More intense timing
    
    currentMusicRef.current = {
      stop: () => clearInterval(interval)
    };
  }, [playDoomRiff, playPowerChord]);

  const stopAllMusic = useCallback(() => {
    if (currentMusicRef.current) {
      currentMusicRef.current.stop();
      currentMusicRef.current = null;
    }
  }, []);

  const setVolume = useCallback((volume: number) => {
    volumeRef.current = Math.max(0, Math.min(1, volume));
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopAllMusic();
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, [stopAllMusic]);

  return {
    playMenuMusic,
    playGameMusic,
    playBossMusic,
    stopAllMusic,
    setVolume,
  };
};