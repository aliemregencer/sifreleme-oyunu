import React, { useEffect, useState, useRef } from 'react';
import { generateSpeech } from '../services/geminiService';
import { TTS_PROMPTS } from '../constants';

interface MascotProps {
  isPlayingAudio: boolean;
  onSpeak: (buffer: AudioBuffer) => void;
  gameState: string;
  triggerIdleHint: boolean; // Parent controls when to hint
}

export const Mascot: React.FC<MascotProps> = ({ 
  isPlayingAudio, 
  onSpeak, 
  gameState,
  triggerIdleHint 
}) => {
  const [loadingAudio, setLoadingAudio] = useState(false);
  
  // Effect to handle idle hints
  useEffect(() => {
    if (triggerIdleHint && !isPlayingAudio && !loadingAudio) {
      handleSpeak(TTS_PROMPTS.IDLE);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [triggerIdleHint]);

  const handleSpeak = async (text: string) => {
    if (loadingAudio) return;
    setLoadingAudio(true);
    const buffer = await generateSpeech(text);
    if (buffer) {
      onSpeak(buffer);
    }
    setLoadingAudio(false);
  };

  return (
    <div className="fixed bottom-4 left-4 z-50 flex flex-col items-center pointer-events-none">
      <div 
        className={`relative w-24 h-24 md:w-32 md:h-32 transition-transform duration-300 ${
          isPlayingAudio ? 'scale-110 animate-bounce-slow' : 'scale-100'
        }`}
      >
         {/* Simple Emoji Mascot */}
         <div className="w-full h-full bg-yellow-400 rounded-full flex items-center justify-center text-5xl border-4 border-white shadow-xl">
           🤖
         </div>
         
         {/* Speech Bubble Visual */}
         {isPlayingAudio && (
           <div className="absolute -top-12 -right-12 bg-white px-4 py-2 rounded-2xl rounded-bl-none shadow-lg border-2 border-blue-200 animate-pulse">
             <span className="text-2xl">🔊</span>
           </div>
         )}
      </div>
    </div>
  );
};