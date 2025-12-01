import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { ANIMALS, SHAPES, DIFFICULTY_CONFIGS, SHAPE_COMPONENTS, TTS_PROMPTS } from './constants';
import { Animal, Shape, StageData, GameState, Difficulty } from './types';
import { generateSpeech } from './services/geminiService';
import { audioService } from './services/audioService';
import { ClueBoard } from './components/ClueBoard';
import { Mascot } from './components/Mascot';
import { PaintApp } from './components/PaintApp';
import { Volume2, VolumeX, Home, Clock, CircleHelp, Palette } from 'lucide-react';

// Utilities
const shuffle = <T,>(array: T[]): T[] => {
  return [...array].sort(() => Math.random() - 0.5);
};

const getRandomItems = <T,>(array: T[], count: number, forceInclude: T[] = []): T[] => {
  // If we have required items (e.g. custom characters), we try to include them
  let available = [...array];
  const result: T[] = [];
  
  // Add required items first (if they exist in the array)
  forceInclude.forEach(item => {
    if (available.includes(item)) {
       result.push(item);
       available = available.filter(a => a !== item);
    }
  });

  // Fill the rest with random items
  const remainingCount = count - result.length;
  if (remainingCount > 0) {
    const randomSelection = shuffle(available).slice(0, remainingCount);
    result.push(...randomSelection);
  }

  // Shuffle final result so forced items aren't always first
  return shuffle(result);
};

const App: React.FC = () => {
  // Game State
  const [gameState, setGameState] = useState<GameState>('INTRO');
  const [stageIndex, setStageIndex] = useState(0);
  const [stageData, setStageData] = useState<StageData | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>('EASY');
  
  // Custom Animals State
  const [customAnimals, setCustomAnimals] = useState<Animal[]>([]);

  // Timer State (Challenge Mode)
  const [timeLeft, setTimeLeft] = useState(0);
  const [totalTime, setTotalTime] = useState(0);
  
  // Asset State
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isMusicMuted, setIsMusicMuted] = useState(false);
  
  // Logic State
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const idleTimerRef = useRef<number | null>(null);
  const [triggerIdleHint, setTriggerIdleHint] = useState(false);
  const timerIntervalRef = useRef<number | null>(null);

  // Audio Control Refs
  const activeSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const lastSpeechRequestId = useRef(0);

  // --- Audio Engine ---

  const stopAudio = useCallback(() => {
    if (activeSourceRef.current) {
      try {
        activeSourceRef.current.stop();
      } catch (e) {
        // Ignore errors if already stopped
      }
      activeSourceRef.current.disconnect();
      activeSourceRef.current = null;
    }
    setIsPlayingAudio(false);
  }, []);

  const playAudioBuffer = useCallback((buffer: AudioBuffer) => {
    stopAudio(); // Ensure previous audio is stopped

    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    const ctx = audioContextRef.current;
    
    // Resume if suspended (browser policy)
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {
        console.warn("AudioContext suspended. User interaction needed.");
      });
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    
    activeSourceRef.current = source;
    setIsPlayingAudio(true);
    
    source.onended = () => {
      // CRITICAL FIX: Only clear state if this source is still the active one.
      if (activeSourceRef.current === source) {
        setIsPlayingAudio(false);
        activeSourceRef.current = null;
      }
    };
    
    source.start(0);
  }, [stopAudio]);

  const speak = useCallback(async (text: string) => {
    const requestId = ++lastSpeechRequestId.current;
    stopAudio(); // Stop immediately so we don't have overlapping voice while loading
    
    const buffer = await generateSpeech(text);
    
    // Check if a new request has been made while we were generating
    if (requestId !== lastSpeechRequestId.current) return;
    
    if (buffer) {
      playAudioBuffer(buffer);
    }
  }, [stopAudio, playAudioBuffer]);

  const toggleMusic = () => {
    const newState = !isMusicMuted;
    setIsMusicMuted(newState);
    audioService.toggleMusicMute(newState);
  };

  // --- Idle Timer ---
  const resetIdleTimer = useCallback(() => {
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    setTriggerIdleHint(false);
    
    if (gameState === 'PLAYING') {
      idleTimerRef.current = window.setTimeout(() => {
        setTriggerIdleHint(true);
      }, 15000); // 15 seconds idle
    }
  }, [gameState]);

  // Handle Global Interactions for Audio
  useEffect(() => {
    const handleInteraction = () => {
      resetIdleTimer();
      if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
        audioContextRef.current.resume();
      }
      audioService.resume();
    };

    window.addEventListener('click', handleInteraction);
    window.addEventListener('touchstart', handleInteraction);
    return () => {
      window.removeEventListener('click', handleInteraction);
      window.removeEventListener('touchstart', handleInteraction);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [resetIdleTimer]);

  // --- Initialization ---
  useEffect(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    audioService.init();
    audioService.startMusic(); 
  }, []);

  // Play intro
  useEffect(() => {
    // We add a small delay for INTRO to ensure AudioContext is ready and UI is mounted
    if (gameState === 'INTRO') {
      speak(TTS_PROMPTS.INTRO);
    }
    if (gameState === 'SELECT_DIFFICULTY') {
      speak(TTS_PROMPTS.SELECT_DIFFICULTY);
    }
    if (gameState === 'CHARACTER_CREATOR') {
      speak(TTS_PROMPTS.CREATOR_INTRO);
    }
  }, [gameState, speak]);

  // --- Game Logic ---
  const generateStage = useCallback((index: number, diff: Difficulty) => {
    setGameState('LOADING_STAGE');
    
    const configList = DIFFICULTY_CONFIGS[diff].stages;
    const config = configList[index];
    
    // Combine defaults with custom animals
    const allAnimals = [...customAnimals, ...ANIMALS];

    // 1. Select Animals and Shapes
    // Ensure we don't try to select more items than exist
    const maxItems = Math.min(allAnimals.length, SHAPES.length);
    const countNeeded = Math.min(maxItems, config.pairCount + 2); // Add buffer for variety

    // Prioritize showing custom animals if they exist
    const activeAnimals = getRandomItems(allAnimals, countNeeded, customAnimals); 
    const activeShapes = getRandomItems(SHAPES, countNeeded);

    // 2. Create Mapping
    const mapping: Record<string, string> = {}; 
    activeAnimals.forEach((animal, i) => {
      if (activeShapes[i]) {
        mapping[animal.id] = activeShapes[i].id;
      }
    });

    // 3. Generate Clue Pairs
    const cluePairs: StageData['cluePairs'] = [];
    const actualPairCount = Math.min(config.pairCount, activeAnimals.length);

    // Ensure we use activeAnimals for clues
    for (let i = 0; i < actualPairCount; i++) {
      const pairAnimals = getRandomItems(activeAnimals, 2) as [Animal, Animal];
      const shape1 = activeShapes.find(s => s.id === mapping[pairAnimals[0].id])!;
      const shape2 = activeShapes.find(s => s.id === mapping[pairAnimals[1].id])!;
      
      cluePairs.push({
        animals: pairAnimals,
        shapes: [shape1, shape2]
      });
    }

    // 4. Scramble Right Side (Shapes)
    const shapePairsOnly = cluePairs.map(c => c.shapes);
    const scrambledShapePairs = shuffle(shapePairsOnly);

    // 5. Generate Question
    // FIX: Filter animals to ensure we only ask about animals present in the clues
    const animalsInClues = new Set<string>();
    cluePairs.forEach(pair => {
      animalsInClues.add(pair.animals[0].id);
      animalsInClues.add(pair.animals[1].id);
    });

    // Only pick animals that the user has seen in the clues
    const solvableAnimals = activeAnimals.filter(a => animalsInClues.has(a.id));
    // Fallback to activeAnimals only if something goes wrong (shouldn't happen with correct pairCount)
    const questionSourcePool = solvableAnimals.length > 0 ? solvableAnimals : activeAnimals;

    const questionSequence = [];
    for (let i=0; i<config.questionLength; i++) {
        questionSequence.push(questionSourcePool[Math.floor(Math.random() * questionSourcePool.length)]);
    }

    // 6. Generate Options
    const correctOption = questionSequence.map(anim => activeShapes.find(s => s.id === mapping[anim.id])!);
    
    const options = [correctOption];
    while (options.length < 3) {
      const wrongSeq = questionSequence.map(() => activeShapes[Math.floor(Math.random() * activeShapes.length)]);
      const isDuplicate = options.some(opt => JSON.stringify(opt) === JSON.stringify(wrongSeq));
      if (!isDuplicate) options.push(wrongSeq);
    }

    const shuffledOptions = shuffle(options);
    const correctOptionIndex = shuffledOptions.findIndex(opt => JSON.stringify(opt) === JSON.stringify(correctOption));

    setStageData({
      activeAnimals,
      activeShapes,
      animalShapeMap: mapping,
      cluePairs,
      scrambledShapePairs,
      questionSequence,
      options: shuffledOptions,
      correctOptionIndex
    });

    // Challenge Mode Timer
    if (diff === 'CHALLENGE' && config.timeLimit) {
      setTimeLeft(config.timeLimit);
      setTotalTime(config.timeLimit);
    } else {
      setTimeLeft(0);
      setTotalTime(0);
    }

    setGameState('PLAYING');
    setSelectedOption(null);
    resetIdleTimer();

  }, [resetIdleTimer, customAnimals]);

  // Timer Effect
  useEffect(() => {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);

    if (gameState === 'PLAYING' && difficulty === 'CHALLENGE' && timeLeft > 0) {
      timerIntervalRef.current = window.setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
             clearInterval(timerIntervalRef.current!);
             handleTimeout();
             return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
  }, [gameState, difficulty, timeLeft]);

  const handleTimeout = () => {
    audioService.playTimeoutSound();
    speak(TTS_PROMPTS.TIMEOUT);
    setGameState('GAME_OVER');
  };

  const handleStartClick = () => {
    stopAudio(); 
    setGameState('SELECT_DIFFICULTY');
  };

  const handleCreatorClick = () => {
    stopAudio();
    setGameState('CHARACTER_CREATOR');
  };

  const handleDifficultySelect = (diff: Difficulty) => {
    stopAudio(); 
    setDifficulty(diff);
    audioService.setDifficulty(diff); 
    setStageIndex(0);
    generateStage(0, diff);
    speak(TTS_PROMPTS.GAME_EXPLAIN);
  };

  const handleGoHome = () => {
    stopAudio();
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    audioService.setDifficulty('EASY'); 
    setGameState('INTRO');
  };

  // --- Character Creator Handlers ---
  const handleSaveCharacter = (imageData: string) => {
    const newAnimal: Animal = {
      id: `custom_${Date.now()}`,
      emoji: '🎨', // Fallback
      name: 'Benim Karakterim',
      image: imageData
    };
    setCustomAnimals(prev => [...prev, newAnimal]);
    setGameState('INTRO');
  };

  const handleCancelCreator = () => {
    setGameState('INTRO');
  };

  // --- Question Helpers ---
  const handleChallengeHelp = (e: React.MouseEvent) => {
    e.stopPropagation(); 
    const currentDiffConfig = DIFFICULTY_CONFIGS[difficulty];
    const currentTimeLimit = currentDiffConfig.stages[stageIndex]?.timeLimit || 20;
    const dynamicPrompt = `Meydan okuma modunda zamanla yarışıyorsun! Bu soru için ${currentTimeLimit} saniyen var. Dikkat et, eğer yanlış cevabı seçersen toplam sürenin yarısı silinir. Hızlı ve dikkatli ol!`;
    speak(dynamicPrompt);
  };

  const handleOptionSelect = (index: number) => {
    if (selectedOption !== null) return; 
    
    stopAudio(); 
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    
    setSelectedOption(index);

    if (index === stageData?.correctOptionIndex) {
      // Correct
      audioService.playWinSound();
      speak(TTS_PROMPTS.SUCCESS);
      setTimeout(() => {
        const configList = DIFFICULTY_CONFIGS[difficulty].stages;
        if (stageIndex < configList.length - 1) {
          setStageIndex(prev => prev + 1);
          generateStage(stageIndex + 1, difficulty);
          speak(TTS_PROMPTS.LEVEL_NEW);
        } else {
          setGameState('COMPLETED');
          speak(TTS_PROMPTS.COMPLETED);
        }
      }, 3000);
    } else {
      // Wrong
      audioService.playWrongSound();
      speak(TTS_PROMPTS.WRONG);
      
      if (difficulty === 'CHALLENGE') {
        const penalty = Math.ceil(totalTime * 0.5);
        const newTime = Math.max(0, timeLeft - penalty);
        setTimeLeft(newTime);
        if (newTime <= 0) {
           setTimeout(() => { handleTimeout(); }, 1000);
           return;
        }
      }

      setTimeout(() => {
        setSelectedOption(null); 
        if (difficulty === 'CHALLENGE' && timeLeft > 0) {
           // Timer picks up
        }
      }, 2000);
    }
  };

  // --- Render Helpers ---
  const MuteButton = ({ className }: { className?: string }) => (
    <button 
      onClick={toggleMusic}
      className={className || "absolute top-4 right-4 z-50 bg-white/80 p-2 rounded-full shadow-md hover:bg-white transition"}
    >
      {isMusicMuted ? <VolumeX className="text-gray-500 w-6 h-6" /> : <Volume2 className="text-green-600 w-6 h-6" />}
    </button>
  );

  const IntroScreen = () => (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-blue-50 relative overflow-hidden">
      <MuteButton />
      <div className="absolute top-0 left-0 w-64 h-64 bg-yellow-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-pulse"></div>
      <div className="absolute top-0 right-0 w-64 h-64 bg-pink-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-pulse animation-delay-2000"></div>
      
      <div className="z-10 text-center max-w-lg w-full flex flex-col items-center gap-6">
        <h1 className="text-6xl font-black text-blue-600 mb-8 drop-shadow-lg tracking-wider">
          HAYVAN<br/>ŞİFRELERİ
        </h1>
        
        <div className="flex flex-col md:flex-row gap-4 w-full justify-center">
          <button 
            onClick={handleStartClick}
            className="bg-green-500 hover:bg-green-600 text-white text-3xl font-bold py-6 px-12 rounded-full shadow-2xl transform transition hover:scale-105 active:scale-95 border-b-8 border-green-700 flex-1 md:flex-none"
          >
            BAŞLA
          </button>
          
          <button 
            onClick={handleCreatorClick}
            className="bg-purple-500 hover:bg-purple-600 text-white text-xl font-bold py-6 px-8 rounded-full shadow-2xl transform transition hover:scale-105 active:scale-95 border-b-8 border-purple-700 flex flex-col items-center justify-center gap-2 flex-1 md:flex-none"
          >
            <Palette size={28} />
            <span className="text-sm">KARAKTER EKLE</span>
          </button>
        </div>
      </div>
    </div>
  );

  const DifficultyScreen = () => (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-slate-100 relative">
       <button onClick={handleGoHome} className="absolute top-4 left-4 p-2 bg-white rounded-full shadow-md text-blue-600">
         <Home size={32} />
       </button>
       <MuteButton />

       <h2 className="text-4xl font-bold text-slate-700 mb-10">ZORLUK SEÇ</h2>

       <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full max-w-4xl">
         {(['EASY', 'MEDIUM', 'HARD', 'CHALLENGE'] as Difficulty[]).map((diff) => (
           <button
             key={diff}
             onClick={() => handleDifficultySelect(diff)}
             className={`${DIFFICULTY_CONFIGS[diff].color} text-white text-2xl font-bold py-8 rounded-3xl shadow-xl transform transition hover:scale-105 active:scale-95 border-b-8 border-black/20 flex flex-col items-center justify-center gap-2`}
           >
             <span>{DIFFICULTY_CONFIGS[diff].label}</span>
             {diff === 'CHALLENGE' && <Clock size={24} className="animate-pulse" />}
           </button>
         ))}
       </div>
    </div>
  );

  if (gameState === 'INTRO') return <IntroScreen />;
  if (gameState === 'CHARACTER_CREATOR') return <PaintApp onSave={handleSaveCharacter} onCancel={handleCancelCreator} />;
  if (gameState === 'SELECT_DIFFICULTY') return <DifficultyScreen />;

  if (gameState === 'GAME_OVER') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-red-50 relative">
        <MuteButton />
        <h1 className="text-5xl font-bold text-red-600 mb-8 text-center">SÜRE BİTTİ! ⏳</h1>
        <button 
          onClick={() => handleDifficultySelect('CHALLENGE')}
          className="bg-blue-500 text-white text-2xl font-bold py-4 px-8 rounded-full shadow-lg hover:bg-blue-600 mb-4"
        >
          TEKRAR DENE
        </button>
        <button 
          onClick={handleGoHome}
          className="text-gray-500 underline"
        >
          Ana Menüye Dön
        </button>
      </div>
    );
  }

  if (gameState === 'COMPLETED') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-yellow-50 relative">
        <MuteButton />
        <h1 className="text-5xl font-bold text-yellow-600 mb-8 text-center">TEBRİKLER! 🎉</h1>
        <div className="text-8xl mb-8 animate-bounce">🏆</div>
        <button 
          onClick={() => setGameState('INTRO')}
          className="bg-blue-500 text-white text-2xl font-bold py-4 px-8 rounded-full shadow-lg hover:bg-blue-600"
        >
          ANA MENÜ
        </button>
        <Mascot 
          isPlayingAudio={isPlayingAudio} 
          onSpeak={playAudioBuffer} 
          gameState={gameState}
          triggerIdleHint={false} 
        />
      </div>
    );
  }

  const currentDiffConfig = DIFFICULTY_CONFIGS[difficulty];
  const timerPercentage = totalTime > 0 ? (timeLeft / totalTime) * 100 : 100;
  
  let timerColor = 'bg-green-500';
  if (timerPercentage < 50) timerColor = 'bg-yellow-500';
  if (timerPercentage < 20) timerColor = 'bg-red-600 animate-pulse';

  const isChallenge = difficulty === 'CHALLENGE';
  const contentPadding = isChallenge ? 'pt-28' : 'pt-24';

  return (
    <div className="min-h-screen bg-slate-50 pb-32 relative overflow-x-hidden">
       {/* Top Bar - Fixed */}
       <header className="fixed top-0 left-0 w-full z-40 bg-white shadow-md px-4 py-3 flex items-center justify-between h-20 transition-all">
         <button 
            onClick={handleGoHome}
            className="p-3 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-full transition-colors duration-200 shadow-sm z-10"
         >
           <Home size={28} />
         </button>

         <div className="absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2 text-2xl md:text-3xl font-bold text-gray-400 whitespace-nowrap">
           Aşama {stageIndex + 1} / {currentDiffConfig.stages.length}
         </div>

         <div className="flex items-center gap-3 z-10">
           {difficulty === 'CHALLENGE' && (
             <button 
               onClick={handleChallengeHelp}
               className="bg-yellow-100 hover:bg-yellow-200 text-yellow-600 p-2.5 rounded-full shadow-sm transition animate-bounce-slow"
               title="Kurallar"
             >
               <CircleHelp size={24} />
             </button>
           )}

           <div className="hidden md:flex gap-1.5 mr-2">
             {Array.from({length: currentDiffConfig.stages.length}).map((_, i) => (
               <div key={i} className={`h-3 w-3 rounded-full transition-colors duration-300 ${i <= stageIndex ? 'bg-green-500 scale-110' : 'bg-gray-200'}`} />
             ))}
           </div>
           
           <MuteButton className="bg-gray-100 hover:bg-gray-200 p-2.5 rounded-full shadow-sm text-gray-700 transition" />
         </div>
       </header>

       {/* Challenge Timer Bar - Fixed */}
       {isChallenge && (
         <div className="fixed top-20 left-0 w-full h-4 bg-gray-200 z-30 shadow-sm">
           <div 
             className={`h-full transition-all duration-1000 linear ${timerColor}`} 
             style={{ width: `${timerPercentage}%` }}
           />
         </div>
       )}

       <div className={`max-w-5xl mx-auto p-4 md:p-8 ${contentPadding}`}>
         {stageData && (
           <div key={stageIndex} className="animate-slide-in">
             {/* Clue Section */}
             <ClueBoard 
               cluePairs={stageData.cluePairs} 
               scrambledShapePairs={stageData.scrambledShapePairs} 
             />

             {/* Question Section */}
             <div className="mt-8 bg-white rounded-3xl p-6 shadow-xl border-4 border-indigo-100 text-center">
               <h3 className="text-2xl font-bold text-indigo-600 mb-6 bg-indigo-50 inline-block px-6 py-2 rounded-full">
                 BU HAYVANLAR HANGİ ŞEKİLLER?
               </h3>
               
               {/* Question Sequence */}
               <div className="flex justify-center gap-2 md:gap-4 mb-10 flex-wrap">
                 {stageData.questionSequence.map((animal, idx) => (
                   <div key={idx} className="bg-orange-100 p-3 md:p-4 rounded-2xl shadow-inner border-2 border-orange-200 w-16 h-16 md:w-24 md:h-24 flex items-center justify-center">
                     {animal.image ? (
                        <div className="w-full h-full rounded-xl overflow-hidden bg-white">
                           <img src={animal.image} alt="custom" className="w-full h-full object-cover" />
                        </div>
                     ) : (
                        <span className="text-4xl md:text-5xl">{animal.emoji}</span>
                     )}
                   </div>
                 ))}
               </div>

               {/* Options Grid */}
               <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                 {stageData.options.map((option, idx) => {
                    const isSelected = selectedOption === idx;
                    const isCorrect = idx === stageData.correctOptionIndex;
                    
                    let bgClass = "bg-gray-50 hover:bg-blue-50 border-gray-200";
                    if (isSelected) {
                      bgClass = isCorrect 
                        ? "bg-green-100 border-green-500 ring-4 ring-green-200" 
                        : "bg-red-100 border-red-500 ring-4 ring-red-200";
                    }

                    return (
                      <button
                        key={idx}
                        onClick={() => handleOptionSelect(idx)}
                        disabled={selectedOption !== null}
                        className={`
                          p-6 rounded-2xl border-4 transition-all duration-200 
                          flex justify-center items-center gap-2 flex-wrap min-h-[100px]
                          ${bgClass} shadow-md
                        `}
                      >
                        {option.map((shape, sIdx) => {
                           const ShapeIcon = SHAPE_COMPONENTS[shape.type];
                           return (
                             <div key={sIdx} className={`${shape.color} w-8 h-8 md:w-10 md:h-10`}>
                               <ShapeIcon className="w-full h-full" strokeWidth={3} />
                             </div>
                           );
                        })}
                      </button>
                    );
                 })}
               </div>
             </div>
           </div>
         )}
       </div>

       <Mascot 
         isPlayingAudio={isPlayingAudio} 
         onSpeak={playAudioBuffer} 
         gameState={gameState}
         triggerIdleHint={triggerIdleHint} 
       />
    </div>
  );
};

export default App;