import React, { useState, useEffect } from 'react';
import { EyeOff, Play, ShieldAlert, Check, ArrowLeft } from 'lucide-react';

interface DetoxFocusTimerProps {
  onBack: () => void;
  onFocusStart: (seconds: number) => void;
  onFocusCancel: () => void;
  isActive: boolean;
  timeLeft: number;
}

const MINDFUL_INSIGHTS = [
  "Notice your posture. Relax your shoulders. Release your jaw.",
  "Your life is happening right now, outside of global notification loops.",
  "Dopamine is borrowed when scrolling. Peace is harvested in silence.",
  "No email or alert is more urgent than the quality of your breath.",
  "You are not missing anything. You are finding yourself.",
  "Notice three things you can hear right now, in this absolute space.",
  "Be where you are. Be present to the quiet around you."
];

export const DetoxFocusTimer: React.FC<DetoxFocusTimerProps> = ({
  onBack,
  onFocusStart,
  onFocusCancel,
  isActive,
  timeLeft,
}) => {
  const [selectDurationMinutes, setSelectDurationMinutes] = useState(15);
  const [breathPhase, setBreathPhase] = useState<'Inhale' | 'Hold' | 'Exhale' | 'Pause'>('Inhale');
  const [breathCount, setBreathCount] = useState(4);
  const [holdExitTime, setHoldExitTime] = useState(0);
  const [isHoldingExit, setIsHoldingExit] = useState(false);
  const [quoteIdx, setQuoteIdx] = useState(0);

  // Focus timer duration presets in minutes
  const presets = [5, 15, 25, 45, 60];

  // Rotate quotes during active meditation
  useEffect(() => {
    if (!isActive) return;
    const interval = setInterval(() => {
      setQuoteIdx((prev) => (prev + 1) % MINDFUL_INSIGHTS.length);
    }, 15000); // 15 seconds per quote
    return () => clearInterval(interval);
  }, [isActive]);

  // Breathing simulation loop (4s Inhale, 4s Hold, 4s Exhale, 4s Pause)
  useEffect(() => {
    if (!isActive) return;
    const interval = setInterval(() => {
      setBreathCount((prev) => {
        if (prev <= 1) {
          // Switch phase
          setBreathPhase((current) => {
            if (current === 'Inhale') return 'Hold';
            if (current === 'Hold') return 'Exhale';
            if (current === 'Exhale') return 'Pause';
            return 'Inhale';
          });
          return 4;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isActive, breathPhase]);

  // Handle long press on emergency cancel
  useEffect(() => {
    if (!isHoldingExit) {
      setHoldExitTime(0);
      return;
    }

    const interval = setInterval(() => {
      setHoldExitTime((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          onFocusCancel();
          return 0;
        }
        return prev + 5; // progress 5% of the slide every 100ms (takes 2 seconds to complete)
      });
    }, 100);

    return () => clearInterval(interval);
  }, [isHoldingExit, onFocusCancel]);

  const progressCircleRadius = 38;
  const progressCircumference = 2 * Math.PI * progressCircleRadius;

  const totalSelectedSeconds = selectDurationMinutes * 60;
  const timerProgressOffset =
    progressCircumference -
    (timeLeft / (totalSelectedSeconds || 1)) * progressCircumference;

  // Format MM:SS
  const formatTimeMinutesSecs = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex flex-col h-full bg-inherit p-6 text-inherit select-none overflow-y-auto no-scrollbar">
      {/* Active Meditation Focus Mode overlay */}
      {isActive ? (
        <div className="flex-1 flex flex-col justify-between items-center text-center py-6 animate-fade-in">
          {/* Header */}
          <div className="space-y-1">
            <h2 className="font-serif italic font-medium text-base tracking-wide flex items-center justify-center gap-1.5 opacity-80">
              <EyeOff className="w-4 h-4 animate-pulse text-current" />
              <span>Quietude Active</span>
            </h2>
            <p className="text-[9px] uppercase font-mono tracking-[0.15em] opacity-40">Muting external inputs</p>
          </div>

          {/* Dynamic Breathing Circle Graphics */}
          <div className="relative flex flex-col items-center justify-center my-6">
            {/* Visual breathing expanding circle ring */}
            <div
              className={`absolute w-36 h-36 border border-current rounded-full transition-all duration-[4000ms] ease-in-out ${
                breathPhase === 'Inhale'
                  ? 'scale-110 opacity-75'
                  : breathPhase === 'Hold'
                  ? 'scale-110 opacity-100'
                  : breathPhase === 'Exhale'
                  ? 'scale-85 opacity-55'
                  : 'scale-85 opacity-30'
              }`}
            />
            {/* Core textual guide */}
            <div className="z-10 flex flex-col items-center justify-center bg-transparent w-32 h-32 border border-current/10 rounded-full">
              <span className="font-serif text-sm italic tracking-wide font-medium">
                {breathPhase}
              </span>
              <span className="font-mono text-2xl font-light mt-1 text-inherit">
                {breathCount}
              </span>
              <span className="text-[9px] font-mono opacity-50 mt-1 uppercase">
                {formatTimeMinutesSecs(timeLeft)}
              </span>
            </div>
          </div>

          {/* Core Tip Card */}
          <div className="max-w-[240px] px-2 min-h-[64px] flex items-center justify-center">
            <p className="text-xs italic font-serif opacity-80 leading-relaxed font-light">
              "{MINDFUL_INSIGHTS[quoteIdx]}"
            </p>
          </div>

          {/* Exit friction slider button */}
          <div className="w-full max-w-[240px] space-y-1.5">
            <button
              id="emergency-focus-exit"
              onMouseDown={() => setIsHoldingExit(true)}
              onMouseUp={() => setIsHoldingExit(false)}
              onMouseLeave={() => setIsHoldingExit(false)}
              onTouchStart={() => setIsHoldingExit(true)}
              onTouchEnd={() => setIsHoldingExit(false)}
              className="relative w-full py-2.5 border border-red-500/30 hover:border-red-500/60 bg-red-500/[0.02] text-red-500 font-mono text-[9px] tracking-widest uppercase rounded-none transition-all select-none overflow-hidden active:scale-98 cursor-pointer"
            >
              {/* Progress visual slider */}
              <div
                className="absolute left-0 top-0 bottom-0 bg-red-500/10 pointer-events-none transition-all duration-100"
                style={{ width: `${holdExitTime}%` }}
              />
              <span className="relative z-10 font-bold">
                {isHoldingExit ? `HOLD TO ABORT (${Math.round((100 - holdExitTime) / 33) + 1}s)` : 'HOLD TO EMERGENCY EXIT'}
              </span>
            </button>
            <p className="text-[8px] font-mono opacity-40">Preventing snap-exit loops.</p>
          </div>
        </div>
      ) : (
        /* Setup Focus Session Mode */
        <div className="flex-1 flex flex-col justify-between">
          <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between pb-2.5 border-b border-current/10">
              <button
                id="back-to-home-from-timer"
                onClick={onBack}
                className="flex items-center gap-1 text-[10px] font-mono uppercase tracking-[0.16em] hover:opacity-50 transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Home</span>
              </button>
              <h2 className="font-serif italic font-medium text-base tracking-wide">Focus Timer</h2>
            </div>

            {/* Explanation card */}
            <div className="p-4 border border-current/10 rounded-none space-y-2 bg-current/[0.01]">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 opacity-75" />
                <h3 className="font-serif italic text-xs font-semibold tracking-normal">Restriction Protocol</h3>
              </div>
              <p className="text-[11px] font-sans opacity-60 leading-relaxed">
                Focus mode blocks access to external browser widgets, messaging folders, and productivity list shortcuts. Under this mode, visual notification triggers will cease. Only a pristine, custom-guided box breathing console remains.
              </p>
            </div>

            {/* Presets Grid */}
            <div className="space-y-3">
              <span className="text-[9px] font-mono uppercase tracking-widest opacity-50 block font-bold">SESSION DURATION (MINUTES)</span>
              <div className="grid grid-cols-5 gap-2">
                {presets.map((min) => (
                  <button
                    key={min}
                    id={`preset-${min}-min`}
                    onClick={() => setSelectDurationMinutes(min)}
                    className={`py-2 text-center font-mono text-xs border rounded-none transition-all cursor-pointer ${
                      selectDurationMinutes === min
                        ? 'border-current bg-current text-black dark:text-black font-bold'
                        : 'border-current/10 hover:border-current/30 bg-transparent opacity-80'
                    }`}
                  >
                    {min}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Action Footer */}
          <div className="space-y-3 pt-6">
            <button
              id="start-focus-session"
              onClick={() => onFocusStart(selectDurationMinutes * 60)}
              className="w-full py-2.5 border border-current bg-transparent text-current font-serif italic text-sm tracking-wide rounded-none flex items-center justify-center gap-2 hover:bg-current/5 active:scale-98 transition-all cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Engage Silence</span>
            </button>
            <p className="text-[9px] font-mono opacity-40 text-center uppercase tracking-[0.16em]">Your focus is your ultimate agency.</p>
          </div>
        </div>
      )}
    </div>
  );
};
