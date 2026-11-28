import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronLeft,
  Smartphone,
  Calculator,
  Maximize2,
  Palette,
  Wind,
  Clock,
  ExternalLink,
  ChevronRight
} from 'lucide-react';

interface TutorialGuideProps {
  onBack: () => void;
}

const guides = [
  {
    id: 'shortcuts',
    title: "Pin Text Shortcuts",
    icon: Smartphone,
    color: "text-blue-400",
    content: "Minimal Launcher eliminates dopamine-triggering icons by replacing them with high-contrast text. This forces your brain to engage linguistically rather than reflexively.",
    steps: [
      "Open the App Drawer by swiping left twice or clicking 'Drawer'.",
      "Find the application you use most frequently.",
      "Tap the 'dot' (config) icon next to the app name.",
      "Toggle 'Pin text Shortcut to Home Screen'.",
      "The app will now appear on your home screen for intentional access."
    ]
  },
  {
    id: 'math',
    title: "Mental Math Friction",
    icon: Calculator,
    color: "text-emerald-400",
    content: "The 'reflex tap' is when you open a distracting app without thinking. This feature creates a 'speed bump' for your brain.",
    steps: [
      "Go to Settings > Mental Math Friction.",
      "Toggle 'Activate Math Blockade'.",
      "Choose your difficulty (4-digit or 5-digit addition).",
      "Select 'Shielded Applications' to choose which apps require a calculation.",
      "Next time you open that app, you'll need to solve a puzzle to enter."
    ]
  },
  {
    id: 'monochrome',
    title: "Monochrome Protocol",
    icon: Palette,
    color: "text-neutral-400",
    content: "Vibrant colors on screen keep your brain in a state of high arousal. Grayscale makes the device feel like a functional tool rather than a toy.",
    steps: [
      "Go to Settings > Visual Profile.",
      "Tap 'Monochrome Protocol'.",
      "Xiaomi Users: Ensure 'USB Debugging (Security settings)' is enabled in Developer Options.",
      "Once enabled, your entire system will turn grayscale.",
      "Toggle it off anytime from the same menu when you need color for photos."
    ]
  },
  {
    id: 'breathing',
    title: "Mindful Breath Delay",
    icon: Wind,
    color: "text-white",
    content: "When you open a 'Distracting' app, the launcher guides you through an 8-second breathing exercise to break the habit loop.",
    steps: [
      "In the App Drawer, tap the 'dot' (config) icon next to an app.",
      "Toggle 'Categorize as Distraction'.",
      "When you launch this app, follow the breathing ring (Inhale... Hold... Exhale).",
      "After the breath, you'll be asked to set a time limit for your usage.",
      "If you change your mind during the breath, tap 'Go Back' to save your focus."
    ]
  },
  {
    id: 'scaling',
    title: "Interface Scaling",
    icon: Maximize2,
    color: "text-purple-400",
    content: "Every phone screen is different. Our scaling system ensures the typography is always crisp and proportional.",
    steps: [
      "Go to Settings > Visual Profile.",
      "Use the slider to manually adjust the font size (8px to 24px).",
      "Tap 'Auto-Detect' to let the app scan your hardware pixels.",
      "The entire UI, including the clock and lists, will resize instantly.",
      "Settings are saved locally and persist through reboots."
    ]
  }
];

export const TutorialGuide: React.FC<TutorialGuideProps> = ({ onBack }) => {
  const [selectedGuideId, setSelectedGuideId] = useState<string | null>(null);

  const activeGuide = guides.find(g => g.id === selectedGuideId);

  return (
    <div className="flex-1 flex flex-col bg-black text-white h-full overflow-hidden">
      {/* Header */}
      <div className="shrink-0 px-6 pt-12 pb-4 border-b border-white/10 flex items-center justify-between">
        <button
          onClick={activeGuide ? () => setSelectedGuideId(null) : onBack}
          className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest opacity-60 hover:opacity-100 transition-opacity"
        >
          <ChevronLeft size={14} />
          <span>{activeGuide ? "All Guides" : "Settings"}</span>
        </button>
        <span className="font-serif italic text-sm">Learning Center</span>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar p-6">
        <AnimatePresence mode="wait">
          {!selectedGuideId ? (
            <motion.div
              key="list"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              <div className="mb-8">
                <h2 className="text-2xl font-serif italic mb-2">Knowledge Base</h2>
                <p className="text-xs opacity-50 font-light leading-relaxed">Select a feature below to learn the science behind it and how to master its configuration.</p>
              </div>

              {guides.map((guide) => (
                <button
                  key={guide.id}
                  onClick={() => setSelectedGuideId(guide.id)}
                  className="w-full p-5 bg-white/[0.03] border border-white/10 rounded-2xl flex items-center justify-between group hover:bg-white/[0.05] hover:border-white/20 transition-all"
                >
                  <div className="flex items-center gap-4">
                    <div className={`p-2.5 rounded-xl bg-white/[0.02] ${guide.color}`}>
                      <guide.icon size={20} />
                    </div>
                    <span className="font-serif italic text-base">{guide.title}</span>
                  </div>
                  <ChevronRight size={16} className="opacity-20 group-hover:opacity-100 transition-opacity" />
                </button>
              ))}
            </motion.div>
          ) : (
            <motion.div
              key="detail"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8 pb-20"
            >
              {/* Feature Header */}
              <div className="space-y-4">
                <div className={`w-14 h-14 rounded-2xl bg-white/[0.03] flex items-center justify-center ${activeGuide?.color}`}>
                  {activeGuide && <activeGuide.icon size={32} />}
                </div>
                <h2 className="text-3xl font-serif italic">{activeGuide?.title}</h2>
                <p className="text-sm font-sans leading-relaxed opacity-70">
                  {activeGuide?.content}
                </p>
              </div>

              {/* Steps */}
              <div className="space-y-4">
                <span className="text-[10px] font-mono uppercase tracking-[0.2em] opacity-40">Configuration Steps</span>
                <div className="space-y-3">
                  {activeGuide?.steps.map((step, index) => (
                    <div key={index} className="flex gap-4 p-4 bg-white/[0.02] border border-white/5 rounded-xl">
                      <span className="font-mono text-xs opacity-30 mt-0.5">0{index + 1}</span>
                      <p className="text-xs leading-relaxed opacity-80">{step}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 p-4 rounded-xl border border-dashed border-white/10 bg-white/[0.01]">
                <p className="text-[10px] italic opacity-40 text-center leading-relaxed">
                  "This feature is stored locally on your hardware. No data ever leaves your device."
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
