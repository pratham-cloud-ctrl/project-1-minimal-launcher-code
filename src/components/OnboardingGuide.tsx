import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronRight,
  Smartphone,
  Calculator,
  Maximize2,
  Palette,
  Wind,
  Check,
  Sparkles
} from 'lucide-react';

interface OnboardingGuideProps {
  onComplete: () => void;
}

const guides = [
  {
    id: 'intro',
    title: "Minimal Sanctuary",
    icon: Sparkles,
    color: "text-white",
    content: "Minimal Launcher is designed to reclaim your focus. We replace dopamine-triggering icons with text and intentional friction.",
    steps: [
      "Swipe Left to reach your App List.",
      "Swipe Right to reach Home or Settings.",
      "Your screen time is tracked live on the home screen."
    ]
  },
  {
    id: 'shortcuts',
    title: "Pin Text Shortcuts",
    icon: Smartphone,
    color: "text-blue-400",
    content: "Break visual habits. Pin text-only shortcuts to your home screen to treat your phone as a tool, not a toy.",
    steps: [
      "Open App List > Tap 'dot' icon next to any app.",
      "Toggle 'Pin text Shortcut to Home Screen'.",
      "Launch apps linguistically from your home."
    ]
  },
  {
    id: 'math',
    title: "Mental Math Friction",
    icon: Calculator,
    color: "text-emerald-400",
    content: "Stop the 'reflex tap'. Verify your intentionality with a calculation blockade before entering distracting apps.",
    steps: [
      "Go to Settings > Mental Math Friction.",
      "Activate the blockade and choose difficulty.",
      "Select 'Shielded Applications' to lock down."
    ]
  },
  {
    id: 'monochrome',
    title: "Monochrome Protocol",
    icon: Palette,
    color: "text-neutral-400",
    content: "Eliminate the psychological pull of vibrant colors. Turn your entire system grayscale for true focus.",
    steps: [
      "Go to Settings > Visual Profile.",
      "Tap 'Monochrome Protocol'.",
      "Xiaomi: Enable 'USB Debugging (Security settings)' first."
    ]
  },
  {
    id: 'breathing',
    title: "Mindful Breath Delay",
    icon: Wind,
    color: "text-white",
    content: "Follow an 8-second breathing sequence before launching 'Distracting' apps to break the habit loop.",
    steps: [
      "App Config > Toggle 'Categorize as Distraction'.",
      "Inhale... Hold... Exhale... before launch.",
      "Optionally set a time limit for your usage."
    ]
  },
  {
    id: 'scaling',
    title: "Interface Scaling",
    icon: Maximize2,
    color: "text-purple-400",
    content: "Premium typography perfectly fitted to your device. Adjust size for maximum clarity and aesthetics.",
    steps: [
      "Go to Settings > Visual Profile.",
      "Use the slider or tap 'Auto-Detect'.",
      "The entire UI resizes to fit your screen."
    ]
  }
];

export const OnboardingGuide: React.FC<OnboardingGuideProps> = ({ onComplete }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const activeGuide = guides[currentIndex];

  const handleNext = () => {
    if (currentIndex < guides.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      onComplete();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-black flex flex-col h-full overflow-hidden"
    >
      {/* Dynamic Header */}
      <div className="shrink-0 px-8 pt-16 pb-6 border-b border-white/10 flex items-center justify-between">
        <div className="flex flex-col">
          <span className="text-[10px] font-mono uppercase tracking-[0.3em] opacity-40">System Onboarding</span>
          <span className="font-serif italic text-lg text-white">Step {currentIndex + 1} of {guides.length}</span>
        </div>
        <button
          onClick={onComplete}
          className="text-[9px] font-mono uppercase tracking-widest opacity-30 hover:opacity-100 transition-opacity"
        >
          Skip All
        </button>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar px-8 py-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeGuide.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="space-y-10 pb-24"
          >
            {/* Feature Header */}
            <div className="space-y-6">
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className={`w-20 h-20 rounded-3xl bg-white/[0.04] border border-white/10 flex items-center justify-center ${activeGuide.color}`}
              >
                <activeGuide.icon size={44} strokeWidth={1.5} />
              </motion.div>
              <div className="space-y-3">
                <h2 className="text-4xl font-serif italic tracking-tight">{activeGuide.title}</h2>
                <p className="text-base font-sans leading-relaxed opacity-60 font-light">
                  {activeGuide.content}
                </p>
              </div>
            </div>

            {/* Instruction Steps */}
            <div className="space-y-5">
              <span className="text-[9px] font-mono uppercase tracking-[0.25em] opacity-30">Mastery Protocol</span>
              <div className="space-y-4">
                {activeGuide.steps.map((step, index) => (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 * index }}
                    key={index}
                    className="flex gap-5 p-5 bg-white/[0.03] border border-white/5 rounded-2xl"
                  >
                    <span className="font-mono text-xs opacity-20 mt-0.5">0{index + 1}</span>
                    <p className="text-sm leading-relaxed opacity-80">{step}</p>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Floating Action Button */}
      <div className="absolute bottom-10 left-0 right-0 px-8 flex justify-center">
        <button
          onClick={handleNext}
          className="w-full max-w-[320px] py-5 bg-white text-black rounded-3xl flex items-center justify-center gap-3 group hover:scale-[1.02] active:scale-95 transition-all shadow-[0_20px_40px_rgba(255,255,255,0.1)]"
        >
          <span className="font-mono text-xs uppercase font-bold tracking-[0.2em]">
            {currentIndex === guides.length - 1 ? "Initialize Launcher" : "Next Protocol"}
          </span>
          {currentIndex === guides.length - 1 ? (
            <Check size={18} />
          ) : (
            <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
          )}
        </button>
      </div>

      {/* Progress Bar Background */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/5">
        <motion.div
          className="h-full bg-white"
          initial={{ width: "0%" }}
          animate={{ width: `${((currentIndex + 1) / guides.length) * 100}%` }}
        />
      </div>
    </motion.div>
  );
};
