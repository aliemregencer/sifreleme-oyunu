import React from 'react';
import { Animal, Shape } from '../types';
import { SHAPE_COMPONENTS } from '../constants';

interface ClueBoardProps {
  cluePairs: {
    animals: [Animal, Animal];
    shapes: [Shape, Shape];
  }[];
  scrambledShapePairs: [Shape, Shape][];
}

export const ClueBoard: React.FC<ClueBoardProps> = ({ cluePairs, scrambledShapePairs }) => {
  
  const renderAnimal = (animal: Animal) => {
    if (animal.image) {
      return (
        <div className="w-10 h-10 md:w-12 md:h-12 rounded-full overflow-hidden border-2 border-white shadow-sm bg-white">
          <img src={animal.image} alt={animal.name} className="w-full h-full object-cover" />
        </div>
      );
    }
    return (
      <span className="text-3xl md:text-4xl filter drop-shadow-sm transform hover:scale-110 transition-transform duration-200 cursor-default" title={animal.name}>
        {animal.emoji}
      </span>
    );
  };

  return (
    <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-4 shadow-xl border-4 border-blue-100 mb-6 max-w-4xl mx-auto">
      <h2 className="text-center text-xl font-bold text-blue-600 mb-4 bg-blue-100 inline-block px-6 py-1 rounded-full mx-auto block">
        İPUÇLARI (CLUES)
      </h2>
      
      <div className="flex gap-4 md:gap-8 justify-center items-start">
        {/* Left Side: Animal Clues */}
        <div className="flex-1 bg-orange-50 rounded-2xl p-3 border-2 border-orange-200">
          <div className="text-center text-orange-400 font-bold mb-2 text-sm">HAYVANLAR</div>
          <div className="flex flex-col gap-3">
            {cluePairs.map((pair, idx) => (
              <div key={`animal-row-${idx}`} className="bg-white p-2 rounded-xl shadow-sm flex items-center justify-center gap-4 h-16">
                {renderAnimal(pair.animals[0])}
                <span className="text-gray-300 font-bold">-</span>
                {renderAnimal(pair.animals[1])}
              </div>
            ))}
          </div>
        </div>

        {/* Divider Icon */}
        <div className="self-center text-blue-300">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M7 16V4M7 4L3 8M7 4L11 8" />
            <path d="M17 8v12M17 20l4-4M17 20l-4-4" />
          </svg>
        </div>

        {/* Right Side: Shape Clues (Scrambled Rows) */}
        <div className="flex-1 bg-purple-50 rounded-2xl p-3 border-2 border-purple-200">
          <div className="text-center text-purple-400 font-bold mb-2 text-sm">ŞEKİLLER</div>
          <div className="flex flex-col gap-3">
            {scrambledShapePairs.map((pair, idx) => {
              const Shape1 = SHAPE_COMPONENTS[pair[0].type];
              const Shape2 = SHAPE_COMPONENTS[pair[1].type];
              return (
                <div key={`shape-row-${idx}`} className="bg-white p-2 rounded-xl shadow-sm flex items-center justify-center gap-4 h-16">
                  <div className={`${pair[0].color} w-8 h-8 md:w-10 md:h-10 drop-shadow-md`}>
                    <Shape1 className="w-full h-full" strokeWidth={2.5} />
                  </div>
                  <span className="text-gray-300 font-bold">-</span>
                  <div className={`${pair[1].color} w-8 h-8 md:w-10 md:h-10 drop-shadow-md`}>
                    <Shape2 className="w-full h-full" strokeWidth={2.5} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};