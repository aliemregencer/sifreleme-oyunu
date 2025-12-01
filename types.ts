export interface Animal {
  id: string;
  emoji: string;
  name: string;
  image?: string; // Data URL for custom drawn characters
}

export interface Shape {
  id: string;
  color: string;
  type: 'square' | 'triangle' | 'circle' | 'star' | 'heart' | 'diamond' | 'hexagon' | 'octagon';
}

export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD' | 'CHALLENGE';

export interface StageConfig {
  pairCount: number;
  questionLength: number;
  timeLimit?: number; // In seconds, optional (for challenge mode)
}

export interface StageData {
  animalShapeMap: Record<string, string>; // animalId -> shapeId
  activeAnimals: Animal[];
  activeShapes: Shape[];
  cluePairs: {
    animals: [Animal, Animal];
    shapes: [Shape, Shape];
  }[];
  scrambledShapePairs: [Shape, Shape][];
  questionSequence: Animal[];
  options: Shape[][]; // Array of shape sequences
  correctOptionIndex: number;
}

export type GameState = 'INTRO' | 'CHARACTER_CREATOR' | 'SELECT_DIFFICULTY' | 'LOADING_STAGE' | 'PLAYING' | 'SUCCESS' | 'COMPLETED' | 'GAME_OVER';

export interface TTSRequest {
  text: string;
  priority?: boolean;
}