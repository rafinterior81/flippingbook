
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { PDFPage } from '../types';

interface FlipBookViewerProps {
  pages: PDFPage[];
}

type FlipDirection = 'next' | 'prev' | null;

export const FlipBookViewer: React.FC<FlipBookViewerProps> = ({ pages }) => {
  // currentSpread 0 = Cover
  // currentSpread 1 = Halaman 1 & 2
  // dst.
  const [currentSpread, setCurrentSpread] = useState(0);
  const [flipping, setFlipping] = useState<FlipDirection>(null);
  const [zoom, setZoom] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  
  const animationTimeout = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Sound effect setup
  useEffect(() => {
    audioRef.current = new Audio('https://www.soundjay.com/misc/sounds/paper-flip-1.mp3');
    audioRef.current.volume = 0.3;
  }, []);

  const playFlipSound = () => {
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {}); 
    }
  };

  // Logika Total Spread ala Heyzine: 
  // Halaman 0 (Cover) sendiri, sisanya berpasangan.
  const totalSpreads = Math.ceil((pages.length + 1) / 2);

  const handleNext = useCallback(() => {
    if (currentSpread < totalSpreads - 1 && !flipping) {
      playFlipSound();
      setFlipping('next');
      animationTimeout.current = window.setTimeout(() => {
        setCurrentSpread(prev => Math.min(prev + 1, totalSpreads - 1));
        setFlipping(null);
      }, 700);
    }
  }, [currentSpread, totalSpreads, flipping]);

  const handlePrev = useCallback(() => {
    if (currentSpread > 0 && !flipping) {
      playFlipSound();
      setFlipping('prev');
      animationTimeout.current = window.setTimeout(() => {
        setCurrentSpread(prev => Math.max(0, prev - 1));
        setFlipping(null);
      }, 700);
    }
  }, [currentSpread, flipping]);

  // Mapping Indeks:
  // Spread 0: L = -1 (Kosong), R = 0 (Cover)
  // Spread 1: L = 1, R = 2
  // Spread 2: L = 3, R = 4
  const getLeftIdx = (spread: number) => (spread * 2) - 1;
  const getRightIdx = (spread: number) => (spread * 2);

  const leftIdx = getLeftIdx(currentSpread);
  const rightIdx = getRightIdx(currentSpread);

  // Keyboard Navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'Escape') setZoom(1);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleNext, handlePrev]);

  return (
    <div className="flex flex-col items-center w-full max-w-7xl mx-auto py-8 overflow-visible perspective-2000">
      <div 
        className={`relative w-full aspect-[4/3] md:aspect-[16/10] select-none transition-all duration-500 ${zoom > 1 ? 'cursor-grab active:cursor-grabbing' : ''}`}
        onMouseDown={(e) => {
          if (zoom > 1) {
            setIsDragging(true);
            setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
          }
        }}
        onMouseMove={(e) => {
          if (isDragging && zoom > 1) {
            setPosition({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
          }
        }}
        onMouseUp={() => setIsDragging(false)}
        onMouseLeave={() => setIsDragging(false)}
      >
        <div 
          className="w-full h-full flex items-center justify-center p-4 md:p-10 transition-transform duration-300 ease-out"
          style={{ transform: `scale(${zoom}) translate(${position.x / zoom}px, ${position.y / zoom}px)` }}
        >
          {/* BOOK CONTAINER */}
          <div className="relative w-full h-full flex rounded-lg overflow-visible">
            
            {/* LEFT STATIC PAGE (Halaman di bawah tumpukan kiri) */}
            <div className={`relative flex-1 h-full bg-white border-r border-slate-200 overflow-hidden rounded-l-md shadow-[-10px_10px_40px_rgba(0,0,0,0.15)] ${currentSpread === 0 ? 'opacity-0' : 'opacity-100'}`}>
              {leftIdx >= 0 && leftIdx < pages.length && (
                <img 
                  src={pages[flipping === 'prev' ? leftIdx - 2 : leftIdx].imageUrl} 
                  className="w-full h-full object-contain" 
                  alt="Left Static" 
                />
              )}
              <div className="absolute top-0 right-0 w-24 h-full bg-gradient-to-l from-black/20 to-transparent pointer-events-none"></div>
            </div>

            {/* RIGHT STATIC PAGE (Halaman di bawah tumpukan kanan) */}
            <div className={`relative flex-1 h-full bg-white overflow-hidden rounded-r-md shadow-[10px_10px_40px_rgba(0,0,0,0.15)] ${currentSpread === totalSpreads - 1 && rightIdx >= pages.length ? 'opacity-0' : 'opacity-100'}`}>
              {rightIdx < pages.length ? (
                <img 
                  src={pages[flipping === 'next' ? rightIdx + 2 : rightIdx].imageUrl} 
                  className="w-full h-full object-contain" 
                  alt="Right Static" 
                />
              ) : (
                <div className="w-full h-full bg-slate-50 flex items-center justify-center text-slate-300 italic">Back Cover</div>
              )}
              <div className="absolute top-0 left-0 w-24 h-full bg-gradient-to-r from-black/20 to-transparent pointer-events-none"></div>
            </div>

            {/* ANIMATED PAGE (NEXT) */}
            {flipping === 'next' && (
              <div 
                className="absolute top-0 left-1/2 w-1/2 h-full z-40 origin-left animate-flip-next"
                style={{ transformStyle: 'preserve-3d' }}
              >
                {/* Front (Halaman kanan saat ini) */}
                <div className="absolute inset-0 backface-hidden bg-white border-l border-slate-100 rounded-r-md overflow-hidden">
                   {rightIdx >= 0 && rightIdx < pages.length && (
                     <img src={pages[rightIdx].imageUrl} className="w-full h-full object-contain" alt="Flip Front" />
                   )}
                   <div className="absolute inset-0 bg-black/0 animate-page-shadow-next"></div>
                </div>
                {/* Back (Halaman kiri berikutnya) */}
                <div className="absolute inset-0 backface-hidden bg-white border-r border-slate-100 rounded-l-md overflow-hidden" style={{ transform: 'rotateY(180deg)' }}>
                  {rightIdx + 1 < pages.length && (
                    <img src={pages[rightIdx + 1].imageUrl} className="w-full h-full object-contain" alt="Flip Back" />
                  )}
                  <div className="absolute inset-0 bg-black/0 animate-page-shadow-back"></div>
                </div>
              </div>
            )}

            {/* ANIMATED PAGE (PREV) */}
            {flipping === 'prev' && (
              <div 
                className="absolute top-0 right-1/2 w-1/2 h-full z-40 origin-right animate-flip-prev"
                style={{ transformStyle: 'preserve-3d' }}
              >
                {/* Front (Halaman kiri saat ini) */}
                <div className="absolute inset-0 backface-hidden bg-white border-r border-slate-100 rounded-l-md overflow-hidden">
                   {leftIdx >= 0 && leftIdx < pages.length && (
                     <img src={pages[leftIdx].imageUrl} className="w-full h-full object-contain" alt="Flip Front" />
                   )}
                </div>
                {/* Back (Halaman kanan sebelumnya) */}
                <div className="absolute inset-0 backface-hidden bg-white border-l border-slate-100 rounded-r-md overflow-hidden" style={{ transform: 'rotateY(-180deg)' }}>
                   {leftIdx - 1 >= 0 && leftIdx - 1 < pages.length && (
                     <img src={pages[leftIdx - 1].imageUrl} className="w-full h-full object-contain" alt="Flip Back" />
                   )}
                </div>
              </div>
            )}

            {/* Center Spine Line */}
            <div className="absolute left-1/2 top-0 bottom-0 w-[1px] bg-black/10 z-50 -translate-x-1/2"></div>
          </div>
        </div>

        {/* CLICK OVERLAYS (Navigation) */}
        {!flipping && zoom === 1 && (
          <>
            <div 
              onClick={handlePrev} 
              className={`absolute left-0 top-0 w-1/2 h-full z-[60] cursor-pointer group flex items-center justify-start p-10 ${currentSpread === 0 ? 'pointer-events-none' : ''}`}
            >
              <div className="p-4 rounded-full bg-white/20 backdrop-blur-md opacity-0 group-hover:opacity-100 transition-opacity text-slate-900 shadow-2xl border border-white/40">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 19l-7-7 7-7" /></svg>
              </div>
            </div>
            <div 
              onClick={handleNext} 
              className={`absolute right-0 top-0 w-1/2 h-full z-[60] cursor-pointer group flex items-center justify-end p-10 ${currentSpread >= totalSpreads - 1 ? 'pointer-events-none' : ''}`}
            >
              <div className="p-4 rounded-full bg-white/20 backdrop-blur-md opacity-0 group-hover:opacity-100 transition-opacity text-slate-900 shadow-2xl border border-white/40">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7" /></svg>
              </div>
            </div>
          </>
        )}
      </div>

      {/* FLOATING CONTROL TOOLBAR */}
      <div className="fixed bottom-10 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-slate-900/90 backdrop-blur-2xl p-2.5 rounded-2xl shadow-2xl border border-white/10 z-[100]">
        <button 
          onClick={handlePrev} 
          disabled={currentSpread === 0 || flipping !== null} 
          className="p-3 text-white/70 hover:text-white hover:bg-white/10 rounded-xl transition-all disabled:opacity-20"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
        </button>
        
        <div className="flex items-center gap-4 px-6 border-x border-white/10">
          <div className="flex flex-col items-center min-w-[80px]">
            <span className="text-white font-bold text-sm tracking-tight">
              {currentSpread === 0 ? 'COVER' : 
               (rightIdx >= pages.length ? `PAGE ${leftIdx + 1}` : `PAGE ${leftIdx + 1} - ${rightIdx + 1}`)}
            </span>
            <span className="text-white/40 text-[9px] font-black uppercase tracking-widest leading-none mt-0.5">OF {pages.length}</span>
          </div>
          <input 
            type="range" 
            min="0" 
            max={totalSpreads - 1} 
            value={currentSpread} 
            disabled={flipping !== null}
            onChange={(e) => setCurrentSpread(parseInt(e.target.value))}
            className="w-40 h-1.5 bg-white/20 rounded-full appearance-none cursor-pointer accent-blue-500"
          />
        </div>

        <div className="flex items-center">
          <button onClick={() => setZoom(zoom > 1 ? 1 : 2.5)} className="p-3 text-white/70 hover:text-white hover:bg-white/10 rounded-xl transition-all">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
            </svg>
          </button>
          <button 
            onClick={handleNext} 
            disabled={currentSpread >= totalSpreads - 1 || flipping !== null} 
            className="p-3 text-white/70 hover:text-white hover:bg-white/10 rounded-xl transition-all disabled:opacity-20"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" /></svg>
          </button>
        </div>
      </div>

      <style>{`
        .perspective-2000 { perspective: 2500px; }
        .backface-hidden { backface-visibility: hidden; -webkit-backface-visibility: hidden; }
        
        @keyframes flip-next {
          0% { transform: rotateY(0deg); }
          100% { transform: rotateY(-180deg); }
        }
        
        @keyframes flip-prev {
          0% { transform: rotateY(0deg); }
          100% { transform: rotateY(180deg); }
        }
        
        @keyframes page-shadow-next {
          0% { background-color: rgba(0,0,0,0); }
          50% { background-color: rgba(0,0,0,0.25); }
          100% { background-color: rgba(0,0,0,0); }
        }

        @keyframes page-shadow-back {
          0% { background-color: rgba(0,0,0,0.4); }
          100% { background-color: rgba(0,0,0,0); }
        }

        .animate-flip-next {
          animation: flip-next 0.75s cubic-bezier(0.645, 0.045, 0.355, 1.000) forwards;
        }
        
        .animate-flip-prev {
          animation: flip-prev 0.75s cubic-bezier(0.645, 0.045, 0.355, 1.000) forwards;
        }

        .animate-page-shadow-next {
          animation: page-shadow-next 0.75s ease-in-out forwards;
        }

        .animate-page-shadow-back {
          animation: page-shadow-back 0.75s ease-in-out forwards;
        }

        input[type='range']::-webkit-slider-thumb {
          appearance: none;
          width: 16px;
          height: 16px;
          background: #3b82f6;
          border-radius: 50%;
          cursor: pointer;
          border: 3px solid white;
          box-shadow: 0 0 10px rgba(0,0,0,0.3);
        }
      `}</style>
    </div>
  );
};
