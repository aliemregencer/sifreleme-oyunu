import React, { useRef, useState, useEffect } from 'react';
import { Save, Undo, Eraser, PaintBucket, Brush, X, Home, Trash2 } from 'lucide-react';

interface PaintAppProps {
  onSave: (imageData: string) => void;
  onCancel: () => void;
}

const COLORS = [
  '#000000', // Black
  '#ef4444', // Red
  '#f97316', // Orange
  '#eab308', // Yellow
  '#22c55e', // Green
  '#3b82f6', // Blue
  '#a855f7', // Purple
  '#ec4899', // Pink
  '#ffffff', // White
];

export const PaintApp: React.FC<PaintAppProps> = ({ onSave, onCancel }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [color, setColor] = useState('#000000');
  const [tool, setTool] = useState<'brush' | 'fill' | 'eraser'>('brush');
  const [isDrawing, setIsDrawing] = useState(false);
  const [lineWidth, setLineWidth] = useState(5);

  useEffect(() => {
    // Initialize canvas with white background
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
    }
  }, []);

  const getCoordinates = (e: React.MouseEvent | React.TouchEvent) => {
    if (!canvasRef.current) return { x: 0, y: 0 };
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    
    let clientX, clientY;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }

    // CRITICAL FIX: Calculate scale factors to map CSS pixels to Canvas pixels
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    if (e.cancelable) e.preventDefault(); // Prevent scrolling on start
    setIsDrawing(true);
    const { x, y } = getCoordinates(e);
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;

    if (tool === 'fill') {
      floodFill(ctx, Math.floor(x), Math.floor(y), hexToRgb(color));
      setIsDrawing(false); // Fill is a one-time action
    } else {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.strokeStyle = tool === 'eraser' ? '#ffffff' : color;
      ctx.lineWidth = tool === 'eraser' ? 20 : lineWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    }
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || tool === 'fill') return;
    if (e.cancelable) e.preventDefault(); // Prevent scrolling on touch
    
    const { x, y } = getCoordinates(e);
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) ctx.closePath();
  };

  // Helper: Hex to RGB
  const hexToRgb = (hex: string) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : { r: 0, g: 0, b: 0 };
  };

  // Flood Fill Algorithm
  const floodFill = (ctx: CanvasRenderingContext2D, startX: number, startY: number, fillColor: { r: number, g: number, b: number }) => {
    const canvas = ctx.canvas;
    const width = canvas.width;
    const height = canvas.height;
    
    // Get image data
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
    
    // Get start color
    const startPos = (startY * width + startX) * 4;
    const startR = data[startPos];
    const startG = data[startPos + 1];
    const startB = data[startPos + 2];
    const startA = data[startPos + 3];

    // Don't fill if color is same
    if (startR === fillColor.r && startG === fillColor.g && startB === fillColor.b) return;

    const matchStartColor = (pos: number) => {
      return data[pos] === startR && data[pos + 1] === startG && data[pos + 2] === startB && data[pos + 3] === startA;
    };

    const colorPixel = (pos: number) => {
      data[pos] = fillColor.r;
      data[pos + 1] = fillColor.g;
      data[pos + 2] = fillColor.b;
      data[pos + 3] = 255; // Alpha
    };

    const stack = [[startX, startY]];

    while (stack.length) {
      const [x, y] = stack.pop()!;
      const pixelPos = (y * width + x) * 4;

      if (x >= 0 && x < width && y >= 0 && y < height && matchStartColor(pixelPos)) {
        colorPixel(pixelPos);
        stack.push([x + 1, y]);
        stack.push([x - 1, y]);
        stack.push([x, y + 1]);
        stack.push([x, y - 1]);
      }
    }

    ctx.putImageData(imageData, 0, 0);
  };

  const handleSave = () => {
    if (canvasRef.current) {
      const dataUrl = canvasRef.current.toDataURL('image/png');
      onSave(dataUrl);
    }
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-100 z-50 flex flex-col items-center justify-center p-4">
      {/* Home Button (Top Left) */}
      <button 
        onClick={onCancel}
        className="absolute top-4 left-4 p-3 bg-white hover:bg-blue-50 text-blue-600 rounded-full shadow-lg transition-transform transform hover:scale-105 z-50"
      >
        <Home size={32} />
      </button>

      <div className="bg-white rounded-3xl shadow-2xl p-4 md:p-6 w-full max-w-2xl border-4 border-purple-200">
        
        {/* Header */}
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold text-purple-600">Karakterini Çiz</h2>
          <button onClick={onCancel} className="p-2 hover:bg-gray-100 rounded-full text-gray-500">
            <X size={32} />
          </button>
        </div>

        {/* Canvas Area */}
        <div className="relative w-full aspect-square md:aspect-[4/3] bg-gray-50 rounded-xl border-2 border-gray-300 overflow-hidden touch-none mb-4 shadow-inner">
          <canvas
            ref={canvasRef}
            width={600}
            height={600}
            className="w-full h-full cursor-crosshair touch-none"
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
            onTouchStart={startDrawing}
            onTouchMove={draw}
            onTouchEnd={stopDrawing}
          />
        </div>

        {/* Controls */}
        <div className="flex flex-col gap-4">
          
          {/* Tools */}
          <div className="flex justify-center gap-4">
            <button 
              onClick={() => setTool('brush')} 
              className={`p-3 rounded-xl transition ${tool === 'brush' ? 'bg-purple-100 text-purple-600 ring-2 ring-purple-400' : 'bg-gray-100 text-gray-500'}`}
              title="Fırça"
            >
              <Brush size={24} />
            </button>
            <button 
              onClick={() => setTool('fill')} 
              className={`p-3 rounded-xl transition ${tool === 'fill' ? 'bg-purple-100 text-purple-600 ring-2 ring-purple-400' : 'bg-gray-100 text-gray-500'}`}
              title="Doldur"
            >
              <PaintBucket size={24} />
            </button>
            <button 
              onClick={() => setTool('eraser')} 
              className={`p-3 rounded-xl transition ${tool === 'eraser' ? 'bg-purple-100 text-purple-600 ring-2 ring-purple-400' : 'bg-gray-100 text-gray-500'}`}
              title="Silgi"
            >
              <Eraser size={24} />
            </button>
            
            {/* Clear All Button */}
            <button 
              onClick={handleClear} 
              className="p-3 rounded-xl bg-red-100 text-red-500 hover:bg-red-200 transition active:scale-95"
              title="Temizle"
            >
              <Trash2 size={24} />
            </button>
          </div>

          {/* Palette */}
          <div className="flex justify-center gap-2 flex-wrap">
            {COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className={`w-10 h-10 rounded-full border-2 shadow-sm transition transform hover:scale-110 ${color === c ? 'scale-110 ring-2 ring-offset-2 ring-gray-400' : ''}`}
                style={{ backgroundColor: c, borderColor: c === '#ffffff' ? '#e5e7eb' : 'transparent' }}
              />
            ))}
          </div>

          {/* Action Button */}
          <button 
            onClick={handleSave}
            className="w-full mt-2 bg-green-500 hover:bg-green-600 text-white text-xl font-bold py-4 rounded-2xl shadow-lg flex items-center justify-center gap-2 transition transform active:scale-95"
          >
            <Save size={24} />
            KAYDET VE OYNA
          </button>
        </div>

      </div>
    </div>
  );
};