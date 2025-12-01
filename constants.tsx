import React from 'react';
import { Animal, Shape, StageConfig, Difficulty } from './types';
import { Square, Triangle, Circle, Star, Heart, Diamond, Hexagon, Octagon } from 'lucide-react';

export const ANIMALS: Animal[] = [
  { id: 'lion', emoji: '🦁', name: 'Aslan' },
  { id: 'zebra', emoji: '🦓', name: 'Zebra' },
  { id: 'dolphin', emoji: '🐬', name: 'Yunus' },
  { id: 'elephant', emoji: '🐘', name: 'Fil' },
  { id: 'monkey', emoji: '🐵', name: 'Maymun' },
  { id: 'giraffe', emoji: '🦒', name: 'Zürafa' },
  { id: 'cat', emoji: '🐱', name: 'Kedi' },
  { id: 'dog', emoji: '🐶', name: 'Köpek' },
];

export const SHAPES: Shape[] = [
  { id: 'square', color: 'text-red-500', type: 'square' },
  { id: 'triangle', color: 'text-green-500', type: 'triangle' },
  { id: 'circle', color: 'text-blue-500', type: 'circle' },
  { id: 'star', color: 'text-yellow-500', type: 'star' },
  { id: 'heart', color: 'text-pink-500', type: 'heart' },
  { id: 'diamond', color: 'text-purple-500', type: 'diamond' },
  { id: 'hexagon', color: 'text-indigo-500', type: 'hexagon' },
  { id: 'octagon', color: 'text-teal-500', type: 'octagon' },
];

export const SHAPE_COMPONENTS: Record<string, React.FC<any>> = {
  square: (props) => <Square fill="currentColor" {...props} />,
  triangle: (props) => <Triangle fill="currentColor" {...props} />,
  circle: (props) => <Circle fill="currentColor" {...props} />,
  star: (props) => <Star fill="currentColor" {...props} />,
  heart: (props) => <Heart fill="currentColor" {...props} />,
  diamond: (props) => <Diamond fill="currentColor" {...props} />,
  hexagon: (props) => <Hexagon fill="currentColor" {...props} />,
  octagon: (props) => <Octagon fill="currentColor" {...props} />,
};

// Default configs replaced by Difficulty Configs
export const DIFFICULTY_CONFIGS: Record<Difficulty, { label: string, color: string, stages: StageConfig[] }> = {
  EASY: {
    label: "KOLAY",
    color: "bg-green-500",
    stages: [
      { pairCount: 3, questionLength: 2 },
      { pairCount: 3, questionLength: 3 },
      { pairCount: 3, questionLength: 3 },
    ]
  },
  MEDIUM: {
    label: "ORTA",
    color: "bg-yellow-400",
    stages: [
      { pairCount: 3, questionLength: 3 },
      { pairCount: 4, questionLength: 3 },
      { pairCount: 4, questionLength: 4 },
      { pairCount: 5, questionLength: 4 },
    ]
  },
  HARD: {
    label: "ZOR",
    color: "bg-red-500",
    stages: [
      { pairCount: 4, questionLength: 4 },
      { pairCount: 5, questionLength: 5 },
      { pairCount: 5, questionLength: 5 },
      { pairCount: 6, questionLength: 6 },
      { pairCount: 6, questionLength: 6 },
    ]
  },
  CHALLENGE: {
    label: "MEYDAN OKUMA",
    color: "bg-black",
    stages: [
      { pairCount: 4, questionLength: 4, timeLimit: 45 },
      { pairCount: 5, questionLength: 5, timeLimit: 40 },
      { pairCount: 5, questionLength: 5, timeLimit: 35 },
      { pairCount: 6, questionLength: 6, timeLimit: 30 },
      { pairCount: 6, questionLength: 6, timeLimit: 25 },
      { pairCount: 6, questionLength: 6, timeLimit: 20 },
    ]
  }
};

export const TTS_PROMPTS = {
  INTRO: "Merhaba! Benim adım Robo. Hadi birlikte şifreleri çözelim! Başlamak için yeşil butona bas, veya kendi karakterini oyuna eklemek için mor butona bas.",
  GAME_EXPLAIN: "Harika! Şimdi dikkatli bak. Üstteki hayvanlar ve şekiller birer ipucu. Onları kullanarak şifreyi çöz ve aşağıdan doğru cevabı seç.",
  LEVEL_NEW: "Hadi bakalım, bu şifreyi çözebilecek misin?",
  IDLE: "Hadi, ipuçlarına bak. Hangi hayvan hangi şekil olabilir? Düşün bakalım.",
  SUCCESS: "Aferin! Çok iyi gidiyorsun.",
  WRONG: "Tekrar dene bakalım, bulabileceğine inanıyorum.",
  COMPLETED: "İnanılmazsın! Bütün şifreleri çözdün, tebrikler!",
  TIMEOUT: "Süre doldu! Ama üzülme, tekrar deneyebilirsin.",
  SELECT_DIFFICULTY: "Oyun zorluğunu seç bakalım. Kolay mı, zor mu, yoksa meydan okuma mı istersin?",
  CHALLENGE_RULES: "Meydan okuma modunda zamanla yarışıyorsun! Her soru için süren var. Dikkat et, eğer yanlış cevabı seçersen toplam sürenin yarısı silinir. Hızlı ve dikkatli ol!",
  CREATOR_INTRO: "Kendi karakterini yaratmaya hazır mısın? Çizimini yap, renkleri kullan ve kaydet butonuna bas. Senin karakterin de oyunda yer alsın!"
};