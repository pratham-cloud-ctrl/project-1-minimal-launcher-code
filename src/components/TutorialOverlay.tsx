import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  ChevronRight,
  Smartphone,
  Calculator,
  Maximize2,
  Palette,
  Check
} from 'lucide-react';

interface TutorialOverlayProps {
  onComplete: () => void;
}

const slides = [
  {
    title: "Minimal Launcher",
    description: "Welcome to your new digital sanctuary. Let's briefly explore the tools designed to reclaim your focus.",
    icon: Sparkles,
    color: "text-white"
  },
  {
    title: "Pin Text Shortcuts",
    description: "Break the visual habit. Pin text-only shortcuts to your home screen. No colorful icons, no dopamine triggers.",
    icon: Smartphone,
    color: "text-blue-400"
  },
  {
    title: "Mental Math Friction",
    description: "Verify your intentionality. Solve a quick mental math puzzle before opening distracting apps to break the 'reflex tap'.",
    icon: Calculator,
    color: "text-emerald-400"
  },
  {
    title: "Monochrome Protocol",
    description: "Neutralize vibrant distractions. Toggle system-wide grayscale to make your phone feel like a tool, not a toy.",
    icon: Palette,
    color: "text-neutral-400"
  },
  {
    title: "Interface Scaling",
    description: "Perfectly fitted to your device. Our smart scaling automatically adjusts to your screen size for a premium look.",
    icon: Maximize2,
    color: "text-purple-400"
  }
];

export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({ onComplete }) => {
  const [currentSlide, setCurrentSlide] = useState(0);

  const nextSlide = () => {
    if (currentSlide < slides.length - 1) {
      setCurrentSlide(currentSlide + 1);
    } else {
      onComplete();
    }
  };

  const skip = () => onComplete();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-black flex flex-col justify-between p-8"
    >
      {/* Skip Button */}
      <div className="flex justify-end pt-4">
        <button
          onClick={skip}
          className="text-[10px] font-mono uppercase tracking-[0.2em] opacity-40 hover:opacity-100 transition-opacity"
        >
          Skip Intro
        </button>
      </div>

      {/* Slide Content */}
      <div className="flex-1 flex flex-col items-center justify-center text-center space-y-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide}
            initial={{ opacity: 0, x: 20, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -20, scale: 0.95 }}
            transition={{ type: 'spring', damping: 20, stiffness: 120 }}
            className="space-y-8 flex flex-col items-center"
          >
            <div className={`p-6 rounded-full bg-white/[0.03] border border-white/10 ${slides[currentSlide].color}`}>
              {React.createElement(slides[currentSlide].icon, { size: 48, strokeWidth: 1.5 })}
            </div>

            <div className="space-y-4 max-w-[280px]">
              <h2 className="text-2xl font-serif italic font-medium tracking-wide">
                {slides[currentSlide].title}
              </h2>
              <p className="text-sm font-sans leading-relaxed opacity-60 font-light">
                {slides[currentSlide].description}
              </p>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Progress Indicators */}
        <div className="flex gap-2">
          {slides.map((_, idx) => (
            <motion.div
              key={idx}
              animate={{
                width: idx === currentSlide ? 24 : 6,
                backgroundColor: idx === currentSlide ? "rgba(255,255,255,0.8)" : "rgba(255,255,255,0.1)"
              }}
              className="h-1 rounded-full transition-all duration-300"
            />
          ))}
        </div>
      </div>

      {/* Navigation Button */}
      <div className="pb-8 flex flex-col items-center">
        <button
          onClick={nextSlide}
          className="w-full max-w-[240px] py-4 bg-white text-black rounded-2xl flex items-center justify-center gap-2 group hover:scale-[1.02] active:scale-95 transition-all cursor-pointer"
        >
          <span className="font-mono text-xs uppercase font-bold tracking-widest">
            {currentSlide === slides.length - 1 ? "Start Journey" : "Continue"}
          </span>
          {currentSlide === slides.length - 1 ? (
            <Check size={16} />
          ) : (
            <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform" />
          )}
        </button>
      </div>
    </motion.div>
  );
};
