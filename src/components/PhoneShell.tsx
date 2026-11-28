import React from 'react';
import { ToggleLeft, ToggleRight, Sun, Moon, Power, Smartphone } from 'lucide-react';
import { Capacitor } from '@capacitor/core';

interface PhoneShellProps {
  children: React.ReactNode;
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
  isLockedScreen: boolean;
  setIsLockedScreen: (locked: boolean) => void;
}

export const PhoneShell: React.FC<PhoneShellProps> = ({
  children,
  theme,
  setTheme,
  isLockedScreen,
  setIsLockedScreen,
}) => {
  const isNative = Capacitor.isNativePlatform();

  if (isNative) {
    return (
      <div className={`fixed inset-0 overflow-hidden select-none flex flex-col transition-colors duration-500 bg-black ${isLockedScreen ? 'text-neutral-800' : theme === 'dark' ? 'text-white' : 'text-white'}`}>
        {/* Locked screen state (Off mode) */}
        {isLockedScreen ? (
          <div
            id="phone-locked-screen"
            onClick={() => setIsLockedScreen(false)}
            className="w-full h-full flex flex-col items-center justify-center p-6 cursor-pointer select-none bg-black text-neutral-500 animate-fade-in"
          >
            <Power className="w-8 h-8 opacity-40 mb-4 animate-pulse" />
            <p className="font-mono text-[10px] tracking-widest uppercase opacity-40">SCREEN OFF</p>
            <p className="font-sans text-xs mt-2 opacity-30 text-center">Tap screen to wake up or unlock</p>
          </div>
        ) : (
          // Active Screen Area - Ensure it fills the whole screen and has no default padding
          <div className="relative w-full h-full flex flex-col overflow-hidden bg-black">
            {children}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`flex flex-col items-center justify-center min-h-screen py-6 px-4 transition-colors duration-500 font-sans ${theme === 'dark' ? 'bg-neutral-950 text-neutral-50' : 'bg-neutral-100 text-neutral-900'}`}>

      {/* Top Header Information Panel (Anti-AI-Slop and Premium Meta) */}
      <div className="text-center mb-8 max-w-md">
        <h1 className="font-serif italic text-2xl tracking-wide">Minimalist Launcher</h1>
        <p className="text-[10px] uppercase tracking-[0.18em] opacity-45 font-mono mt-1">Conscious digital detox interface</p>
      </div>

      {/* Main Hardware Phone Container */}
      <div className="relative flex items-center justify-center">
        {/* Left Side: Volume Controls */}
        <div className="absolute -left-1.5 top-28 w-1.5 h-12 bg-neutral-400 dark:bg-neutral-600 rounded-l" />
        <div className="absolute -left-1.5 top-44 w-1.5 h-12 bg-neutral-400 dark:bg-neutral-600 rounded-l" />

        {/* Right Side: Power Button */}
        <button
          id="power-button"
          onClick={() => setIsLockedScreen(!isLockedScreen)}
          title="Toggle Screen On/Off"
          className="absolute -right-1.5 top-36 w-1.5 h-14 bg-neutral-500 dark:bg-neutral-500 rounded-r hover:bg-black dark:hover:bg-white active:scale-95 transition-all cursor-pointer z-50"
        />

        {/* Physical Curved Bezels Frame */}
        <div className={`relative w-[360px] h-[720px] rounded-[48px] p-3.5 border-[8px] transition-colors duration-500 ${theme === 'dark' ? 'bg-neutral-900 border-neutral-800 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.8)]' : 'bg-neutral-200 border-neutral-300 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.15)]'}`} style={{ fontFamily: 'var(--font-sans)', fontVariationSettings: '"wght" 400' }}>

          {/* Top Notch Area */}
          <div className="absolute top-3.5 left-1/2 transform -translate-x-1/2 w-32 h-6 bg-neutral-900 dark:bg-neutral-900 rounded-b-2xl z-30 flex items-center justify-center space-x-2">
            <div className="w-1.5 h-1.5 bg-neutral-800 rounded-full" /> {/* Camera Lens */}
            <div className="w-12 h-1 bg-neutral-800 rounded-full" /> {/* Speaker Ear Piece */}
          </div>

          {/* Screen Display Area */}
          <div className={`relative w-full h-full rounded-[36px] overflow-hidden select-none flex flex-col transition-colors duration-500 ${isLockedScreen ? 'bg-black text-neutral-800' : theme === 'dark' ? 'bg-black text-white' : 'bg-white text-black'}`}>

            {/* Locked screen state (Off mode) */}
            {isLockedScreen ? (
              <div
                id="phone-locked-screen"
                onClick={() => setIsLockedScreen(false)}
                className="w-full h-full flex flex-col items-center justify-center p-6 cursor-pointer select-none bg-black text-neutral-500 animate-fade-in"
              >
                <Power className="w-8 h-8 opacity-40 mb-4 animate-pulse" />
                <p className="font-mono text-[10px] tracking-widest uppercase opacity-40">SCREEN OFF</p>
                <p className="font-sans text-xs mt-2 opacity-30 text-center">Click Power button or Tap screen to wake up</p>
              </div>
            ) : (
              // Active Screen Area
              <div className="relative w-full h-full flex flex-col justify-between overflow-y-auto">
                {children}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Under-phone Control Console */}
      <div className={`mt-6 flex flex-wrap gap-4 items-center justify-center max-w-sm px-5 py-2.5 rounded-none border transition-colors ${theme === 'dark' ? 'border-neutral-850 bg-neutral-950/40 text-neutral-300' : 'border-neutral-300 bg-[#FAF9F6] text-neutral-800'}`}>

        {/* Theme Toggle Button */}
        <button
          id="toggle-theme-mode"
          onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          className="flex items-center gap-2 text-xs font-mono tracking-widest hover:opacity-80 transition cursor-pointer"
        >
          {theme === 'light' ? (
            <>
              <Moon className="w-3.5 h-3.5" />
              <span>DARK DETOX</span>
            </>
          ) : (
            <>
              <Sun className="w-3.5 h-3.5" />
              <span>LIGHT MODE</span>
            </>
          )}
        </button>

        <span className="opacity-30 font-mono">|</span>

        {/* Virtual Lock Screen Button */}
        <button
          id="toggle-hardware-screen"
          onClick={() => setIsLockedScreen(!isLockedScreen)}
          className="flex items-center gap-2 text-xs font-mono tracking-widest hover:opacity-80 transition cursor-pointer"
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>POWER SWITCH</span>
        </button>
      </div>

      <div className="mt-4 max-w-sm text-center">
        <p className="text-[10px] font-mono opacity-40">Designed to reduce daily screen reliance. Use the power button to shut the screen entirely during heavy distraction episodes.</p>
      </div>
    </div>
  );
};
