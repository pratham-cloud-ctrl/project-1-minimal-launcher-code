import React, { useState, useEffect } from 'react';
import { registerPlugin, Capacitor } from '@capacitor/core';
import { AppItem, NotificationItem, FocusSessionState, AppCategory } from './types';
import { INITIAL_APPS, MOCK_NOTIFICATIONS_POOL } from './mockApps';
import { PhoneShell } from './components/PhoneShell';
import { NotificationFolder } from './components/NotificationFolder';
import { ScreentimeAnalytics } from './components/ScreentimeAnalytics';
import { DetoxFocusTimer } from './components/DetoxFocusTimer';
import { AppSimulator } from './components/AppSimulator';
import { OnboardingGuide } from './components/OnboardingGuide';
import { TutorialGuide } from './components/TutorialGuide';
import { motion, AnimatePresence } from 'motion/react';
import {
  Bell,
  BarChart2,
  Timer,
  Search,
  X,
  CornerDownRight,
  Smartphone,
  Sparkles,
  TrendingDown,
  Calendar,
  AlertTriangle,
  Settings,
  Wifi,
  WifiOff,
  Battery,
  BatteryLow,
  BatteryMedium,
  BatteryFull,
  Clock,
  Wind,
  Maximize2,
  Palette,
  Calculator,
  ShieldCheck,
  ExternalLink
} from 'lucide-react';

interface LauncherPlugin {
  getApps(): Promise<{ apps: any[] }>;
  launchApp(options: { packageName: string }): Promise<void>;
  getBatteryLevel(): Promise<{ level: number, isCharging: boolean }>;
  getWifiStatus(): Promise<{ status: string, level: number }>;
  setSystemMonochrome(options: { enabled: boolean }): Promise<void>;
  openColorCorrectionSettings(): Promise<void>;
  openDefaultLauncherSettings(): Promise<void>;
  isDefaultLauncher(): Promise<{ isDefault: boolean }>;
  getAppUsageStats(): Promise<{ weeklyUsage: { [date: string]: { [pkg: string]: number } } }>;
  requestUsageStatsPermission(): Promise<void>;
  checkUsagePermission(): Promise<{ granted: boolean }>;
}

const Launcher = registerPlugin<LauncherPlugin>('Launcher');

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? '100%' : '-100%',
    opacity: 0,
    scale: 0.98
  }),
  center: {
    zIndex: 1,
    x: 0,
    opacity: 1,
    scale: 1
  },
  exit: (direction: number) => ({
    zIndex: 0,
    x: direction < 0 ? '100%' : '-100%',
    opacity: 0,
    scale: 0.98
  })
};

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('min_theme');
    return (saved as 'light' | 'dark') || 'dark';
  });

  const [isLockedScreen, setIsLockedScreen] = useState(false);
  const [showTutorial, setShowTutorial] = useState<boolean>(() => {
    return localStorage.getItem('min_tutorial_complete') !== 'true';
  });
  const [isMonochrome, setIsMonochrome] = useState<boolean>(() => {
    return localStorage.getItem('min_monochrome') === 'true';
  });

  const [showDefaultPrompt, setShowDefaultPrompt] = useState<boolean>(false);
  const [showUsagePrompt, setShowUsagePrompt] = useState<boolean>(false);
  const [neverAskDefault, setNeverAskDefault] = useState<boolean>(() => {
    return localStorage.getItem('min_never_ask_default') === 'true';
  });
  const [neverAskUsage, setNeverAskUsage] = useState<boolean>(() => {
    return localStorage.getItem('min_never_ask_usage') === 'true';
  });

  useEffect(() => {
    const checkPermissions = async () => {
      if (showTutorial) return;
      if (!Capacitor.isNativePlatform()) return;

      try {
        // 1. Check Default Launcher Status
        const { isDefault } = await Launcher.isDefaultLauncher();
        if (!isDefault && !neverAskDefault) {
          setShowDefaultPrompt(true);
          setShowUsagePrompt(false);
          return;
        } else {
          setShowDefaultPrompt(false);
        }

        // 2. Check Usage Access Status (Only if Default is handled)
        const { granted } = await Launcher.checkUsagePermission();
        if (!granted && !neverAskUsage) {
          setShowUsagePrompt(true);
        } else {
          setShowUsagePrompt(false);
        }
      } catch (e) {
        console.error("Permission check failed", e);
      }
    };

    const initialCheck = setTimeout(checkPermissions, 1000);
    const handleVisibility = () => { if (document.visibilityState === 'visible') checkPermissions(); };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      clearTimeout(initialCheck);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [showTutorial, neverAskDefault, neverAskUsage]);

  const handleNeverAskUsage = () => {
    setNeverAskUsage(true);
    localStorage.setItem('min_never_ask_usage', 'true');
    setShowUsagePrompt(false);
  };

  const [showMonochromePrompt, setShowMonochromePrompt] = useState<boolean>(false);

  const toggleMonochrome = async () => {
    const newState = !isMonochrome;
    if (Capacitor.isNativePlatform()) {
      try {
        await Launcher.setSystemMonochrome({ enabled: newState });
        setIsMonochrome(newState);
      } catch (e: any) {
        console.error("Failed to set system monochrome", e);
        // If it's a permission error, show the instruction prompt
        if (e.message && e.message.includes("Permission denied")) {
          setShowMonochromePrompt(true);
        } else {
          // Fallback to settings if it's some other error
          await Launcher.openColorCorrectionSettings();
        }
      }
    } else {
      setIsMonochrome(newState);
    }
  };

  const handleSetDefaultLauncher = async () => {
    if (Capacitor.isNativePlatform()) {
      try {
        await Launcher.openDefaultLauncherSettings();
        setShowDefaultPrompt(false);
      } catch (e) {
        console.error("Failed to open launcher settings", e);
      }
    } else {
      alert("System navigation is only available on Android hardware.");
      setShowDefaultPrompt(false);
    }
  };

  const handleNeverAskDefault = () => {
    setNeverAskDefault(true);
    localStorage.setItem('min_never_ask_default', 'true');
    setShowDefaultPrompt(false);
  };

  useEffect(() => {
    localStorage.setItem('min_monochrome', isMonochrome.toString());
  }, [isMonochrome]);

  useEffect(() => {
    localStorage.setItem('min_theme', theme);
  }, [theme]);

  const [currentTime, setCurrentTime] = useState(new Date());
  const [batteryLevel, setBatteryLevel] = useState<number | null>(null);
  const [batteryIsCharging, setBatteryIsCharging] = useState<boolean>(false);
  const [wifiStatus, setWifiStatus] = useState<string>('Disconnected');
  const [wifiLevel, setWifiLevel] = useState<number>(-1);

  const [globalFontSize, setGlobalFontSize] = useState<number>(() => {
    const saved = localStorage.getItem('min_font_size_val');
    if (saved) return parseInt(saved, 10);
    const width = window.innerWidth;
    if (width < 360) return 14;
    if (width > 500) return 18;
    return 16;
  });

  useEffect(() => {
    localStorage.setItem('min_font_size_val', globalFontSize.toString());
    const root = document.documentElement;
    root.style.fontSize = `${globalFontSize}px`;
  }, [globalFontSize]);

  const [appsList, setAppsList] = useState<AppItem[]>(() => {
    const stored = localStorage.getItem('min_apps');
    let baseApps = stored ? JSON.parse(stored) : INITIAL_APPS;
    return baseApps.map((a: any) => ({
      ...a,
      isHidden: a.isHidden ?? false,
      holdDelaySeconds: a.holdDelaySeconds ?? null,
      dailyUsage: a.dailyUsage || { Monday: 0, Tuesday: 0, Wednesday: 0, Thursday: 0, Friday: 0, Saturday: 0, Sunday: 0 }
    }));
  });

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    const fetchSystemStatus = async () => {
      if (Capacitor.isNativePlatform()) {
        try {
          const battery = await Launcher.getBatteryLevel();
          setBatteryLevel(battery.level);
          setBatteryIsCharging(battery.isCharging);
          const wifi = await Launcher.getWifiStatus();
          setWifiStatus(wifi.status);
          setWifiLevel(wifi.level);
        } catch (e) {
          console.error("Failed to get system status", e);
        }
      }
    };
    fetchSystemStatus();
    const statusTimer = setInterval(fetchSystemStatus, 15000);

    const syncUsageStats = async () => {
      if (!Capacitor.isNativePlatform()) return;
      try {
        const { weeklyUsage } = await Launcher.getAppUsageStats();
        const dates = Object.keys(weeklyUsage);

        setAppsList(prev => {
          const updated = prev.map(app => {
            const newDaily = { ...app.dailyUsage };
            let totalSec = app.totalScreenTime;

            // Update stats for all 7 days returned by OS
            dates.forEach(date => {
              const dayStats = weeklyUsage[date];
              if (dayStats && dayStats[app.id] !== undefined) {
                newDaily[date] = dayStats[app.id];
              } else if (newDaily[date] !== undefined) {
                // If it's one of the last 7 days and OS says 0, set to 0
                newDaily[date] = 0;
              }
            });

            // Prune data older than 10 days to keep state clean
            const tenDaysAgo = new Date();
            tenDaysAgo.setDate(tenDaysAgo.getDate() - 10);
            const tenDaysAgoStr = tenDaysAgo.toISOString().split('T')[0];

            Object.keys(newDaily).forEach(k => {
              if (k.length > 8 && k < tenDaysAgoStr) {
                delete newDaily[k];
              }
            });

            return { ...app, dailyUsage: newDaily };
          });
          localStorage.setItem('min_apps', JSON.stringify(updated));
          return updated;
        });
      } catch (e) {
        console.warn("Usage stats sync failed.");
      }
    };

    const usageSyncTimer = setInterval(syncUsageStats, 45000);
    syncUsageStats();

    return () => {
      clearInterval(timer);
      clearInterval(statusTimer);
      clearInterval(usageSyncTimer);
    };
  }, []);

  useEffect(() => {
    const syncApps = async () => {
      if (Capacitor.getPlatform() !== 'android') return;
      try {
        const { apps } = await Launcher.getApps();
        setAppsList(prev => {
          const merged = apps.map((app: any) => {
            const existing = prev.find(p => p.id === app.id);
            if (existing) return { ...existing, name: app.name, isSystem: app.isSystem };
            return {
              id: app.id,
              name: app.name,
              category: 'System' as AppCategory,
              isSystem: app.isSystem,
              isDistracting: false,
              blockUntil: null,
              isShortcut: false,
              isBlockedByFocusSession: false,
              isHidden: false,
              holdDelaySeconds: null,
              totalScreenTime: 0,
              dailyUsage: { Monday: 0, Tuesday: 0, Wednesday: 0, Thursday: 0, Friday: 0, Saturday: 0, Sunday: 0 },
              openCount: 0,
              savedCount: 0
            };
          });
          const stillInstalled = merged.filter(m => apps.some((a: any) => a.id === m.id));
          localStorage.setItem('min_apps', JSON.stringify(stillInstalled));
          return stillInstalled;
        });
      } catch (err) {
        console.error('Failed to sync apps:', err);
      }
    };
    syncApps();
  }, []);

  const saveAppsState = (updated: AppItem[]) => {
    setAppsList(updated);
    localStorage.setItem('min_apps', JSON.stringify(updated));
  };

  const [notifications, setNotifications] = useState<NotificationItem[]>(() => {
    const stored = localStorage.getItem('min_notifications');
    return stored ? JSON.parse(stored) : [];
  });

  const saveNotificationsState = (updated: NotificationItem[]) => {
    setNotifications(updated);
    localStorage.setItem('min_notifications', JSON.stringify(updated));
  };

  const [totalMindfulAborts, setTotalMindfulAborts] = useState<number>(() => {
    const stored = localStorage.getItem('min_mindful_aborts');
    return stored ? parseInt(stored, 10) : 0;
  });

  const [totalFocusedMinutes, setTotalFocusedMinutes] = useState<number>(() => {
    const stored = localStorage.getItem('min_focus_minutes');
    return stored ? parseInt(stored, 10) : 0;
  });

  useEffect(() => {
    localStorage.setItem('min_mindful_aborts', totalMindfulAborts.toString());
  }, [totalMindfulAborts]);

  useEffect(() => {
    localStorage.setItem('min_focus_minutes', totalFocusedMinutes.toString());
  }, [totalFocusedMinutes]);

  const [currentScreen, setCurrentScreen] = useState<'home' | 'appDrawer' | 'notifications' | 'analytics' | 'focusTimer' | 'appSimulation' | 'settings' | 'tutorialGuide'>('home');
  const [prevScreen, setPrevScreen] = useState<'home' | 'appDrawer' | 'notifications' | 'analytics' | 'focusTimer' | 'appSimulation' | 'settings' | 'tutorialGuide'>('home');
  const [activeAppId, setActiveAppId] = useState<string | null>(null);

  const getDirection = () => {
    const order = { home: 0, appDrawer: 1, settings: 2, notifications: 3, analytics: 3, focusTimer: 3, tutorialGuide: 3, appSimulation: 4 };
    const cur = order[currentScreen as keyof typeof order] ?? 0;
    const prev = order[prevScreen as keyof typeof order] ?? 0;
    return cur > prev ? 1 : -1;
  };

  const navigateTo = (screen: typeof currentScreen) => {
    setPrevScreen(currentScreen);
    setCurrentScreen(screen);
  };

  const [expandedSettingsSection, setExpandedSettingsSection] = useState<'onboarding' | 'launcher' | 'visual' | 'math' | 'friction' | 'screentime' | 'scaling' | 'hideApps' | null>(null);
  const [drawerSearch, setDrawerSearch] = useState('');
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };
  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };
  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    if (Math.abs(distance) > 75) {
      if (distance > 0) { // Left swipe
        if (currentScreen === 'home') navigateTo('appDrawer');
        else if (currentScreen === 'appDrawer') navigateTo('settings');
      } else { // Right swipe
        if (currentScreen === 'settings') navigateTo('appDrawer');
        else if (currentScreen === 'appDrawer') { navigateTo('home'); setDrawerSearch(''); }
      }
    }
  };

  const [focusSession, setFocusSession] = useState<FocusSessionState>(() => {
    const stored = localStorage.getItem('min_focus_session');
    if (stored) {
      const parsed = JSON.parse(stored);
      if (parsed.isActive && parsed.endTime && parsed.endTime > Date.now()) {
        const remaining = Math.round((parsed.endTime - Date.now()) / 1000);
        return { isActive: true, endTime: parsed.endTime, totalDurationSeconds: parsed.totalDurationSeconds, timeLeftSeconds: remaining };
      }
    }
    return { isActive: false, endTime: null, totalDurationSeconds: 0, timeLeftSeconds: 0 };
  });

  useEffect(() => {
    localStorage.setItem('min_focus_session', JSON.stringify(focusSession));
  }, [focusSession]);

  useEffect(() => {
    if (!focusSession.isActive) return;
    const interval = setInterval(() => {
      setFocusSession((prev) => {
        if (!prev.isActive || prev.timeLeftSeconds <= 1) {
          clearInterval(interval);
          const completedMins = Math.round(prev.totalDurationSeconds / 60);
          setTotalFocusedMinutes((prevMinutes) => prevMinutes + completedMins);
          return { isActive: false, endTime: null, totalDurationSeconds: 0, timeLeftSeconds: 0 };
        }
        return { ...prev, timeLeftSeconds: prev.timeLeftSeconds - 1 };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [focusSession.isActive]);

  const handleFocusModeStart = (seconds: number) => {
    setFocusSession({ isActive: true, endTime: Date.now() + seconds * 1000, totalDurationSeconds: seconds, timeLeftSeconds: seconds });
  };
  const handleFocusModeCancel = () => {
    setFocusSession({ isActive: false, endTime: null, totalDurationSeconds: 0, timeLeftSeconds: 0 });
    alert('Focus muted. Emergency override accepted.');
  };

  const [mathLockActive, setMathLockActive] = useState<boolean>(() => {
    return localStorage.getItem('min_math_lock_active') === 'true';
  });
  const [mathLockApps, setMathLockApps] = useState<string[]>(() => {
    const stored = localStorage.getItem('min_math_lock_apps');
    return stored ? JSON.parse(stored) : [];
  });
  const [mathLockDigits, setMathLockDigits] = useState<number>(() => {
    const stored = localStorage.getItem('min_math_lock_digits');
    return stored ? parseInt(stored, 10) : 4;
  });

  useEffect(() => {
    localStorage.setItem('min_math_lock_active', mathLockActive.toString());
  }, [mathLockActive]);
  useEffect(() => {
    localStorage.setItem('min_math_lock_apps', JSON.stringify(mathLockApps));
  }, [mathLockApps]);
  useEffect(() => {
    localStorage.setItem('min_math_lock_digits', mathLockDigits.toString());
  }, [mathLockDigits]);

  const [holdLaunchState, setHoldLaunchState] = useState<{
    isActive: boolean;
    appId: string | null;
    duration: number;
    isHolding: boolean;
    progress: number;
    startTime: number | null;
  }>({ isActive: false, appId: null, duration: 0, isHolding: false, progress: 0, startTime: null });

  useEffect(() => {
    if (!holdLaunchState.isHolding || !holdLaunchState.startTime) {
      if (holdLaunchState.progress !== 0) setHoldLaunchState(prev => ({ ...prev, progress: 0 }));
      return;
    }

    let frame: number;
    const startTime = holdLaunchState.startTime;
    const durationMs = holdLaunchState.duration * 1000;
    const targetAppId = holdLaunchState.appId;

    const tick = () => {
      const now = Date.now();
      const elapsed = now - startTime;
      const newProgress = Math.min(elapsed / durationMs, 1);

      if (newProgress >= 1) {
        setHoldLaunchState({ isActive: false, appId: null, duration: 0, isHolding: false, progress: 0, startTime: null });
        if (targetAppId) continueLaunchAfterFriction(targetAppId);
      } else {
        setHoldLaunchState(prev => ({ ...prev, progress: newProgress }));
        frame = requestAnimationFrame(tick);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [holdLaunchState.isHolding, holdLaunchState.startTime, holdLaunchState.duration, holdLaunchState.appId]);

  const continueLaunchAfterFriction = (appId: string) => {
    const targetApp = appsList.find(a => a.id === appId);
    if (!targetApp) return;
    if (targetApp.blockUntil && targetApp.blockUntil > Date.now()) {
      alert(`DETOX ALERT: ${targetApp.name} is strictly locked out.`);
      return;
    }
    if (mathLockActive && mathLockApps.includes(appId)) {
      const minVal = mathLockDigits === 5 ? 10000 : 1000;
      const maxVal = mathLockDigits === 5 ? 99999 : 9999;
      const n1 = Math.floor(Math.random() * (maxVal - minVal + 1)) + minVal;
      const n2 = Math.floor(Math.random() * (maxVal - minVal + 1)) + minVal;
      setMathChallenge({ isActive: true, appId: appId, num1: n1, num2: n2, userAnswer: '', errorMessage: '' });
      return;
    }
    if (targetApp.isDistracting) {
      setDelayState({ isActive: true, appId: targetApp.id, timeLeft: 8, breathingPrompt: 'Inhale...' });
    } else {
      setAppActiveInSimulator(targetApp.id);
    }
  };

  const [mathChallenge, setMathChallenge] = useState<{
    isActive: boolean;
    appId: string | null;
    num1: number;
    num2: number;
    userAnswer: string;
    errorMessage: string;
  }>({ isActive: false, appId: null, num1: 0, num2: 0, userAnswer: '', errorMessage: '' });

  const completeMathChallengeAndLaunch = () => {
    const appId = mathChallenge.appId;
    if (!appId) return;
    const expected = mathChallenge.num1 + mathChallenge.num2;
    if (parseInt(mathChallenge.userAnswer, 10) === expected) {
      setMathChallenge({ isActive: false, appId: null, num1: 0, num2: 0, userAnswer: '', errorMessage: '' });
      const targetApp = appsList.find((a) => a.id === appId);
      if (targetApp && targetApp.isDistracting) {
        setDelayState({ isActive: true, appId: targetApp.id, timeLeft: 8, breathingPrompt: 'Inhale...' });
      } else if (targetApp) {
        setAppActiveInSimulator(targetApp.id);
      }
    } else {
      setMathChallenge(prev => ({ ...prev, errorMessage: 'Calibration failed.' }));
    }
  };

  const [delayState, setDelayState] = useState<{
    isActive: boolean;
    appId: string | null;
    timeLeft: number;
    breathingPrompt: 'Inhale...' | 'Hold...' | 'Exhale...';
  }>({ isActive: false, appId: null, timeLeft: 8, breathingPrompt: 'Inhale...' });

  useEffect(() => {
    if (!delayState.isActive) return;
    const interval = setInterval(() => {
      setDelayState((prev) => {
        if (prev.timeLeft <= 1) {
          clearInterval(interval);
          setUsagePromptState({ isActive: true, appId: prev.appId });
          return { ...prev, isActive: false };
        }
        const nextTime = prev.timeLeft - 1;
        let nextPrompt: 'Inhale...' | 'Hold...' | 'Exhale...' = 'Inhale...';
        if (nextTime > 5) nextPrompt = 'Inhale...';
        else if (nextTime > 2) nextPrompt = 'Hold...';
        else nextPrompt = 'Exhale...';
        return { ...prev, timeLeft: nextTime, breathingPrompt: nextPrompt };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [delayState.isActive]);

  const [usagePromptState, setUsagePromptState] = useState<{ isActive: boolean, appId: string | null }>({ isActive: false, appId: null });
  const [activeUsageGuard, setActiveUsageGuard] = useState<{ appId: string, allottedSeconds: number, timeLeftSeconds: number } | null>(null);

  useEffect(() => {
    if (!activeUsageGuard || currentScreen !== 'appSimulation') return;
    const interval = setInterval(() => {
      setActiveUsageGuard((prev) => {
        if (!prev || prev.timeLeftSeconds <= 1) {
          clearInterval(interval);
          alert(`DETOX LOCKOUT: Time limit reached!`);
          navigateTo('home');
          setActiveAppId(null);
          return null;
        }
        return { ...prev, timeLeftSeconds: prev.timeLeftSeconds - 1 };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [activeUsageGuard, currentScreen]);

  const [configDrawerApp, setConfigDrawerApp] = useState<AppItem | null>(null);
  const [activeToast, setActiveToast] = useState<{ id: string, title: string, content: string, appName: string } | null>(null);

  const handleLaunchApp = (appId: string) => {
    const targetApp = appsList.find((app) => app.id === appId);
    if (!targetApp) return;
    if (focusSession.isActive && !targetApp.isSystem) {
      alert(`FOCUS BLOCK: Focus session active.`);
      return;
    }
    if (targetApp.holdDelaySeconds) {
      setHoldLaunchState({ isActive: true, appId: targetApp.id, duration: targetApp.holdDelaySeconds, isHolding: false, progress: 0, startTime: null });
      return;
    }
    continueLaunchAfterFriction(appId);
  };

  const setAppActiveInSimulator = (appId: string, durationMinutes: number | null = null) => {
    const updated = appsList.map((app) => app.id === appId ? { ...app, openCount: app.openCount + 1 } : app);
    saveAppsState(updated);
    if (durationMinutes) setActiveUsageGuard({ appId, allottedSeconds: durationMinutes * 60, timeLeftSeconds: durationMinutes * 60 });
    else setActiveUsageGuard(null);

    if (Capacitor.isNativePlatform()) {
      localStorage.setItem('min_last_launch', JSON.stringify({ appId, timestamp: Date.now() }));
      Launcher.launchApp({ packageName: appId });
      navigateTo('home');
    } else {
      setActiveAppId(appId);
      navigateTo('appSimulation');
    }
  };

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        const lastLaunchStr = localStorage.getItem('min_last_launch');
        if (lastLaunchStr) {
          try {
            const { appId, timestamp } = JSON.parse(lastLaunchStr);
            const now = Date.now();
            let elapsedSeconds = Math.round((now - timestamp) / 1000);
            if (elapsedSeconds > 43200) elapsedSeconds = 43200;
            const dayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });
            if (elapsedSeconds > 1) {
              setAppsList(prev => {
                const updated = prev.map(app => {
                  if (app.id === appId) {
                    const newDaily = { ...app.dailyUsage };
                    newDaily[dayName] = (newDaily[dayName] || 0) + elapsedSeconds;
                    return { ...app, totalScreenTime: app.totalScreenTime + elapsedSeconds, dailyUsage: newDaily };
                  }
                  return app;
                });
                localStorage.setItem('min_apps', JSON.stringify(updated));
                return updated;
              });
            }
          } catch (e) { console.error(e); } finally { localStorage.removeItem('min_last_launch'); }
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  const handleAbortedLaunch = () => {
    if (!delayState.appId) return;
    setTotalMindfulAborts(p => p + 1);
    setDelayState({ isActive: false, appId: null, timeLeft: 8, breathingPrompt: 'Inhale...' });
    alert('Focus reclaimed.');
  };

  const handleAcceptAppLaunch = (minutes: number) => {
    if (!usagePromptState.appId) return;
    const appId = usagePromptState.appId;
    setUsagePromptState({ isActive: false, appId: null });
    setAppActiveInSimulator(appId, minutes);
  };

  const handleBlockAppDirectly = (appId: string, hours: number) => {
    const targetApp = appsList.find(a => a.id === appId);
    if (!targetApp) return;
    const newEnd = Date.now() + hours * 3600 * 1000;
    if (targetApp.blockUntil && targetApp.blockUntil > Date.now() && newEnd < targetApp.blockUntil) {
      alert("Cannot reduce existing block.");
      return;
    }
    const updated = appsList.map(app => app.id === appId ? { ...app, blockUntil: newEnd } : app);
    saveAppsState(updated);
    setConfigDrawerApp(null);
  };

  const handleToggleShortcut = (appId: string) => {
    const updated = appsList.map(app => app.id === appId ? { ...app, isShortcut: !app.isShortcut } : app);
    saveAppsState(updated);
    if (configDrawerApp && configDrawerApp.id === appId) {
      setConfigDrawerApp({ ...configDrawerApp, isShortcut: !configDrawerApp.isShortcut });
    }
  };

  const handleToggleDistractorState = (appId: string) => {
    const updated = appsList.map(app => app.id === appId ? { ...app, isDistracting: !app.isDistracting } : app);
    saveAppsState(updated);
    if (configDrawerApp && configDrawerApp.id === appId) {
      setConfigDrawerApp({ ...configDrawerApp, isDistracting: !configDrawerApp.isDistracting });
    }
  };

  const handleTutorialComplete = () => { setShowTutorial(false); localStorage.setItem('min_tutorial_complete', 'true'); };

  const alphabetSortedApps = [...appsList]
    .filter((a) => !a.isHidden)
    .filter((a) => a.name.toLowerCase().includes(drawerSearch.toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name));
  const homeShortcutApps = appsList.filter((a) => a.isShortcut);

  return (
    <PhoneShell theme={theme} setTheme={setTheme} isLockedScreen={isLockedScreen} setIsLockedScreen={setIsLockedScreen}>
      <div className={`fixed inset-0 flex flex-col ${isMonochrome ? 'grayscale' : ''} bg-black overflow-hidden text-white`}>
        <AnimatePresence>
          {showTutorial && <OnboardingGuide onComplete={handleTutorialComplete} />}
        </AnimatePresence>

        <AnimatePresence>
          {showDefaultPrompt && (
            <motion.div initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 50 }} className="fixed inset-x-6 bottom-10 z-[80] bg-neutral-900 border border-white/20 rounded-[32px] p-8 shadow-2xl flex flex-col items-center text-center space-y-6">
              <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center text-emerald-400"><ShieldCheck size={36} /></div>
              <div className="space-y-2">
                <h3 className="text-xl font-serif italic text-white">Secure Sanctuary</h3>
                <p className="text-sm font-sans opacity-60 leading-relaxed">Set Minimal Launcher as your default home to unlock all focus protocols.</p>
              </div>
              <div className="w-full space-y-3">
                <button onClick={handleSetDefaultLauncher} className="w-full py-4 bg-white text-black rounded-2xl font-mono text-xs font-bold uppercase tracking-widest">Set as Default</button>
                <button onClick={handleNeverAskDefault} className="w-full py-3 text-[10px] font-mono opacity-30 hover:opacity-100 uppercase tracking-widest transition-opacity underline">Never ask again</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showMonochromePrompt && (
            <motion.div initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 50 }} className="fixed inset-x-6 bottom-10 z-[80] bg-neutral-900 border border-white/20 rounded-[32px] p-8 shadow-2xl flex flex-col items-center text-center space-y-6">
              <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center text-emerald-400"><Palette size={36} /></div>
              <div className="space-y-2">
                <h3 className="text-xl font-serif italic text-white">Visual Detox</h3>
                <p className="text-xs font-sans opacity-60 leading-relaxed">System-wide monochrome requires advanced permission. You can enable it manually in settings or use the ADB protocol for one-tap control.</p>
              </div>
              <div className="w-full space-y-3">
                <button
                  onClick={async () => {
                    await Launcher.openColorCorrectionSettings();
                    setShowMonochromePrompt(false);
                  }}
                  className="w-full py-4 bg-white text-black rounded-2xl font-mono text-xs font-bold uppercase tracking-widest"
                >
                  Go to Settings
                </button>
                <div className="p-3 bg-black/40 rounded-xl border border-white/10">
                  <p className="text-[8px] font-mono opacity-40 uppercase mb-2">ADB Protocol (One-Tap Control)</p>
                  <code className="text-[9px] font-mono text-emerald-400/80 break-all block">adb shell pm grant com.pratham.launcher.minimal android.permission.WRITE_SECURE_SETTINGS</code>
                </div>
                <button onClick={() => setShowMonochromePrompt(false)} className="w-full py-2 text-[10px] font-mono opacity-30 hover:opacity-100 uppercase tracking-widest transition-opacity">Close</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showUsagePrompt && !showDefaultPrompt && !showMonochromePrompt && (
            <motion.div initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 50 }} className="fixed inset-x-6 bottom-10 z-[80] bg-neutral-900 border border-white/20 rounded-[32px] p-8 shadow-2xl flex flex-col items-center text-center space-y-6">
              <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center text-emerald-400"><BarChart2 size={36} /></div>
              <div className="space-y-2">
                <h3 className="text-xl font-serif italic text-white">Precision Insights</h3>
                <p className="text-sm font-sans opacity-60 leading-relaxed">Enable 'Usage Access' to allow Minimal Launcher to track your screen time with 100% accuracy.</p>
              </div>
              <div className="w-full space-y-3">
                <button
                  onClick={async () => {
                    await Launcher.requestUsageStatsPermission();
                    setShowUsagePrompt(false);
                  }}
                  className="w-full py-4 bg-white text-black rounded-2xl font-mono text-xs font-bold uppercase tracking-widest"
                >
                  Grant Usage Access
                </button>
                <button onClick={handleNeverAskUsage} className="w-full py-3 text-[10px] font-mono opacity-30 hover:opacity-100 uppercase tracking-widest transition-opacity underline">Never ask again</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 1. IMMERSIVE TOP BAR */}
        <div className="absolute top-0 left-0 right-0 z-[60] px-6 pt-8 flex justify-center pointer-events-none">
          <div className="font-mono text-[10px] tracking-[0.25em] uppercase opacity-50 flex items-center gap-2.5">
            <span>{currentTime.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span>
            <span className="opacity-30">•</span>
            <div className="flex items-center gap-1.5">
              {wifiLevel === -1 ? <WifiOff className="w-3 h-3 opacity-40" /> : (
                <div className="relative flex items-end gap-[1px] h-3 w-3">
                  {[0.25, 0.5, 0.75, 1].map((h, i) => (<div key={i} className={`w-[2.5px] rounded-t-[1px] bg-current ${wifiLevel >= i ? 'opacity-100' : 'opacity-20'}`} style={{ height: `${h * 100}%` }} />))}
                </div>
              )}
              <span>{wifiStatus === 'Disconnected' ? 'No Wifi' : wifiStatus}</span>
            </div>
            <span className="opacity-30">•</span>
            <div className="flex items-center gap-1.5">
              {batteryLevel !== null ? (
                <>
                  <div className="relative w-4.5 h-2.5 border border-white/40 rounded-[2px] p-[0.5px] flex items-center overflow-hidden">
                    <motion.div className="h-full rounded-[0.5px] bg-white transition-all duration-500" initial={{ width: `${batteryLevel}%` }} animate={batteryIsCharging ? { width: [`${batteryLevel}%`, '100%', `${batteryLevel}%`], opacity: [0.7, 1, 0.7] } : { width: `${batteryLevel}%`, opacity: 1 }} transition={batteryIsCharging ? { duration: 3, repeat: Infinity, ease: "easeInOut" } : { duration: 0.5 }} />
                  </div>
                  <div className="flex items-center"><span className="text-white font-medium">{batteryLevel}</span><span className={`ml-[1px] font-bold ${batteryIsCharging ? 'text-green-500' : 'text-white'}`}>%</span></div>
                </>
              ) : <span>--%</span>}
            </div>
          </div>
        </div>

        <AnimatePresence mode="wait" custom={getDirection()}>
          <motion.div
            key={currentScreen}
            custom={getDirection()}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{
              x: { type: "tween", duration: 0.1, ease: [0.33, 1, 0.68, 1] },
              opacity: { duration: 0.08 }
            }}
            className="flex-1 flex flex-col h-full"
          >

            {currentScreen === 'home' && (
              <div className="flex-1 flex flex-col p-5 select-none h-full overflow-hidden" onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd}>
                <div className="h-12 shrink-0" />
                <div className="shrink-0 space-y-6 mb-4">
                  <div className="text-center">
                    <h1 className="text-6xl font-extralight tracking-tighter leading-none mb-1 font-sans">{currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}</h1>
                    <p className="text-[9.5px] uppercase tracking-[0.35em] opacity-50 font-sans">{currentTime.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })}</p>
                  </div>
                  <div className="py-4 border-y border-white/10 text-center"><p className="text-base italic font-serif opacity-80 leading-snug px-3">"Simplicity is the ultimate sophistication."</p></div>
                </div>
                <div className="flex-1 flex flex-col justify-center min-h-0 overflow-y-auto">
                  {homeShortcutApps.length === 0 ? (
                    <div className="text-left opacity-40 border border-dashed border-white/10 py-5 px-6 rounded-2xl"><p className="text-xs font-mono">No shortcuts</p><button onClick={() => navigateTo('appDrawer')} className="text-[10px] underline font-mono mt-1 uppercase">Manage</button></div>
                  ) : (
                    <nav className="w-full px-4 py-2"><ul className="space-y-5">{homeShortcutApps.map((app) => (<li key={app.id} className="group flex items-center justify-start"><span className="text-[10px] opacity-0 group-hover:opacity-100 transition-opacity mr-3.5 leading-none">•</span><button onClick={() => handleLaunchApp(app.id)} className="text-2xl font-light tracking-wide hover:italic hover:translate-x-2 transition-all duration-300 text-left flex items-center gap-2"><span className={app.isDistracting ? 'opacity-90 font-medium' : 'opacity-70 font-light'}>{app.name}</span>{app.blockUntil && app.blockUntil > Date.now() && <span className="text-[8px] font-mono opacity-30 uppercase">[locked]</span>}</button></li>))}</ul></nav>
                  )}
                </div>
                <div className="shrink-0 mt-4 space-y-4">
                  <div className="border-t border-white/10 pt-5 text-left px-4">
                    <div className="flex flex-col gap-1">
                      <span className="text-[9px] font-mono uppercase tracking-[0.2em] opacity-40">Total Attention Usage</span>
                      <p className="text-2xl font-extralight font-mono leading-none tracking-tight">
                        {Math.round((appsList.reduce((sum, a) => {
                          const todayStr = new Date().toISOString().split('T')[0];
                          return sum + (a.dailyUsage[todayStr] || 0);
                        }, 0)) / 60)}
                        <span className="text-xs ml-1 opacity-50 font-sans font-normal uppercase tracking-widest">Minutes today</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex justify-between items-center border-t border-white/10 pt-4 pb-8 text-sm font-mono font-bold tracking-widest uppercase">
                    <button onClick={() => navigateTo('appDrawer')} className="flex items-center gap-2.5 opacity-60 hover:opacity-100 py-2"><div className="w-6 h-[1px] bg-white opacity-30" /><span>Drawer</span></button>
                    <button onClick={() => navigateTo('settings')} className="flex items-center gap-2.5 opacity-60 hover:opacity-100 py-2"><span>Settings</span><div className="w-6 h-[1px] bg-white opacity-30" />{notifications.length > 0 && <span className="absolute -top-1 -right-1 w-1.5 h-1.5 bg-white rounded-full animate-pulse" />}</button>
                  </div>
                </div>
              </div>
            )}

            {currentScreen === 'appDrawer' && (
              <div className="flex-1 flex flex-col justify-between p-6 select-none h-full" onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd}>
                <div className="flex-1 flex flex-col min-h-0">
                  <div className="h-10 shrink-0" />
                  <div className="flex items-center justify-between pb-3 border-b border-white/20 mb-5"><button onClick={() => { navigateTo('home'); setDrawerSearch(''); }} className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-white/70 hover:text-white transition-colors"><CornerDownRight className="rotate-180 w-4 h-4" /><span>Home</span></button><span className="font-display font-bold text-sm tracking-[0.3em] uppercase text-white">APP LIST</span></div>
                  <div className="relative mb-6 flex items-center group"><input type="text" placeholder="Search tools..." value={drawerSearch} onChange={(e) => setDrawerSearch(e.target.value)} className="w-full py-3.5 pl-11 pr-4 bg-white/10 border border-white/30 rounded-2xl font-mono text-sm placeholder:text-white/30 text-white focus:bg-white/15 focus:border-white/50 transition-all outline-none" /><Search className="w-5 h-5 text-white/60 group-focus-within:text-white absolute left-4" />{drawerSearch && <button onClick={() => setDrawerSearch('')} className="p-1 px-3 text-white/50 hover:text-white font-mono text-[10px] absolute right-2"><X className="w-4 h-4" /></button>}</div>
                  <div className="flex-1 overflow-y-auto pr-1 space-y-3.5 pb-20 no-scrollbar">
                    {alphabetSortedApps.length === 0 ? (<div className="text-center py-10"><Search className="w-5 h-5 mx-auto opacity-20 mb-2" /><p className="text-[10px] font-mono opacity-40">No matches</p></div>) : (alphabetSortedApps.map((app) => (<div key={app.id} className="flex justify-between items-center group"><button onClick={() => handleLaunchApp(app.id)} className="text-left font-display text-lg tracking-wide opacity-100 flex-1"><div className="flex items-center gap-2"><span className={app.isDistracting ? 'font-medium underline decoration-white/10' : 'font-light text-white/90'}>{app.name}</span>{app.isDistracting && <span className="text-[8px] border border-white/30 px-1 py-0.5 rounded-sm opacity-40 font-mono font-bold lowercase">detox</span>}</div></button><div className="flex items-center gap-3">{app.isShortcut && <span className="text-[8px] font-mono opacity-30 tracking-widest uppercase italic">shortcut</span>}
                              <button
                                onClick={() => setConfigDrawerApp(app)}
                                className="w-10 h-10 flex items-center justify-center border border-white/10 hover:border-white/40 hover:bg-white/10 active:scale-75 active:bg-white/20 rounded-full transition-all cursor-pointer group/dot"
                              >
                                <div className="w-1.5 h-1.5 bg-white rounded-full group-hover/dot:scale-125 transition-transform shadow-[0_0_8px_rgba(255,255,255,0.5)]" />
                              </button></div></div>)))}
                  </div>
                </div>
              </div>
            )}

            {currentScreen === 'settings' && (
              <div className="flex-1 flex flex-col p-6 select-none overflow-y-auto no-scrollbar h-full" onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd}>
                <div className="h-10 shrink-0" />
                <div className="flex items-center justify-between pb-2.5 border-b border-white/20 mb-6 shrink-0"><button onClick={() => navigateTo('home')} className="flex items-center gap-1 text-[10px] font-mono uppercase tracking-[0.16em] hover:opacity-50 transition"><CornerDownRight className="rotate-180 w-3 h-3" /><span>Home</span></button><span className="font-serif italic font-medium text-base tracking-wide">Settings</span></div>
                <div className="space-y-4">
                  <div className="border border-white/30 rounded-2xl overflow-hidden shadow-[0_4px_12px_rgba(255,255,255,0.05)] bg-white/[0.01]"><button onClick={() => navigateTo('tutorialGuide')} className="w-full py-4.5 px-5 flex justify-between items-center transition-all hover:bg-white/10"><div className="flex flex-col items-start"><span className="text-base font-serif italic font-bold text-white">Tutorials & Guides</span><span className="text-[8px] font-mono uppercase opacity-40">Master the detox protocol</span></div><Sparkles className="w-4 h-4 text-emerald-400" /></button></div>

                  {/* OVERHAULED: Separate Screen Time Tracker Block */}
                  <div className="border border-white/30 rounded-2xl overflow-hidden shadow-[0_4px_20px_rgba(255,255,255,0.1)] bg-white/[0.02]">
                    <button onClick={() => setExpandedSettingsSection(expandedSettingsSection === 'screentime' ? null : 'screentime')} className={`w-full py-5 px-5 flex justify-between items-center transition-all ${expandedSettingsSection === 'screentime' ? 'bg-white/20' : 'hover:bg-white/5'}`}><div className="flex flex-col items-start"><span className="text-lg font-serif italic font-bold text-white">Screen Time Tracker</span><span className="text-[8px] font-mono uppercase text-emerald-400 font-bold tracking-widest">OS-Level Accuracy</span></div><motion.div animate={{ rotate: expandedSettingsSection === 'screentime' ? 180 : 0 }}><CornerDownRight className="w-5 h-5 opacity-70 rotate-90" /></motion.div></button>
                    <AnimatePresence>
                      {expandedSettingsSection === 'screentime' && (<motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden bg-white/[0.03]"><div className="p-5 space-y-4"><div className="p-3 bg-emerald-500/5 border border-emerald-500/20 rounded-xl"><p className="text-[10px] font-sans opacity-70 leading-relaxed text-center italic text-emerald-100">"Tracks physical foreground usage only. Background apps are ignored."</p></div>
                        <button onClick={async () => { if (Capacitor.isNativePlatform()) await Launcher.requestUsageStatsPermission(); else alert("Android only."); }} className="w-full py-3.5 px-4 bg-white/5 border border-white/10 rounded-xl flex justify-between items-center"><div className="flex items-center gap-3"><ShieldCheck className="w-4 h-4 text-emerald-400" /><span className="text-xs font-serif italic">1. Activate Native Tracking</span></div><ExternalLink size={14} className="opacity-40" /></button>
                        <button onClick={() => navigateTo('analytics')} className="w-full py-4 px-5 bg-white text-black flex justify-between items-center rounded-xl hover:scale-[1.01]"><div className="flex flex-col"><span className="text-sm font-serif italic font-bold uppercase">2. View Mastery Statistics</span><span className="text-[8px] font-mono uppercase opacity-60">Monday to Sunday Breakdown</span></div><BarChart2 className="w-5 h-5" /></button>
                      </div></motion.div>)}
                    </AnimatePresence>
                  </div>

                  <div className="border border-white/30 rounded-2xl overflow-hidden shadow-[0_4px_12px_rgba(255,255,255,0.05)] bg-white/[0.01]"><button onClick={() => setExpandedSettingsSection(expandedSettingsSection === 'friction' ? null : 'friction')} className={`w-full py-4.5 px-5 flex justify-between items-center transition-all ${expandedSettingsSection === 'friction' ? 'bg-white/15' : 'hover:bg-white/5'}`}><span className="text-base font-serif italic font-bold text-white">Hold Friction</span><motion.div animate={{ rotate: expandedSettingsSection === 'friction' ? 180 : 0 }}><CornerDownRight className="w-4 h-4 opacity-70 rotate-90" /></motion.div></button><AnimatePresence>{expandedSettingsSection === 'friction' && (<motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden bg-white/[0.02]"><div className="p-5 space-y-6"><div className="space-y-3"><span className="text-[9px] font-mono uppercase tracking-widest opacity-40">Intentionality Hold (10s/5s)</span><div className="max-h-56 overflow-y-auto border border-white/10 p-2 space-y-3 no-scrollbar rounded-xl bg-white/[0.01]">{appsList.map((app) => (                                <div key={app.id} className="flex flex-col gap-2 p-2 border-b border-white/5 last:border-0">
                                  <span className="text-xs font-serif italic">{app.name}</span>
                                  <div className="flex gap-2">
                                    {[null, 5, 10].map((sec) => (
                                      <button
                                        key={sec === null ? 'none' : sec}
                                        onClick={() => { const updated = appsList.map(a => a.id === app.id ? { ...a, holdDelaySeconds: sec } : a); saveAppsState(updated); }}
                                        className={`flex-1 py-2 font-mono text-[9px] uppercase border rounded-lg transition-all ${app.holdDelaySeconds === sec ? 'bg-white text-black font-bold border-white shadow-[0_0_15px_rgba(255,255,255,0.4)]' : 'border-white/10 hover:bg-white/5 opacity-40'}`}
                                      >
                                        {sec ? `${sec}s` : 'None'}
                                      </button>
                                    ))}
                                  </div>
                                </div>))}</div></div></div></motion.div>)}</AnimatePresence></div>

                  {/* STANDALONE: Hide Apps Block */}
                  <div className="border border-white/30 rounded-2xl overflow-hidden shadow-[0_4px_12px_rgba(255,255,255,0.05)] bg-white/[0.01]">
                    <button onClick={() => setExpandedSettingsSection(expandedSettingsSection === 'hideApps' ? null : 'hideApps')} className={`w-full py-4.5 px-5 flex justify-between items-center transition-all ${expandedSettingsSection === 'hideApps' ? 'bg-white/15' : 'hover:bg-white/5'}`}><span className="text-base font-serif italic font-bold text-white">Privacy & Stealth (Hide Apps)</span><motion.div animate={{ rotate: expandedSettingsSection === 'hideApps' ? 180 : 0 }}><CornerDownRight className="w-4 h-4 opacity-70 rotate-90" /></motion.div></button>
                    <AnimatePresence>
                      {expandedSettingsSection === 'hideApps' && (<motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden bg-white/[0.02]"><div className="p-5 space-y-4">
                            <div className="max-h-64 overflow-y-auto border border-white/10 p-2 space-y-1.5 no-scrollbar rounded-xl bg-white/[0.01]">
                              {appsList.map((app) => (
                                <label
                                  key={app.id}
                                  className={`flex items-center justify-between py-2.5 px-4 rounded-xl cursor-pointer transition-all border ${app.isHidden ? 'bg-white/10 border-white/40 shadow-[0_0_15px_rgba(255,255,255,0.1)]' : 'hover:bg-white/5 border-transparent'}`}
                                >
                                  <span className={`text-xs font-serif italic transition-colors ${app.isHidden ? 'text-white font-bold' : 'text-white/60'}`}>{app.name}</span>
                                  <input type="checkbox" className="w-4 h-4 accent-white cursor-pointer" checked={app.isHidden} onChange={() => { const updated = appsList.map(a => a.id === app.id ? { ...a, isHidden: !a.isHidden } : a); saveAppsState(updated); }} />
                                </label>
                              ))}
                            </div>
                        <p className="text-[10px] font-sans opacity-40 leading-relaxed text-center italic">Hidden apps are removed from the main drawer but remain accessible via direct search.</p>
                      </div></motion.div>)}
                    </AnimatePresence>
                  </div>
                  <div className="border border-white/30 rounded-2xl overflow-hidden shadow-[0_4px_12px_rgba(255,255,255,0.05)] bg-white/[0.01]"><button onClick={() => setExpandedSettingsSection(expandedSettingsSection === 'onboarding' ? null : 'onboarding')} className={`w-full py-4.5 px-5 flex justify-between items-center transition-all ${expandedSettingsSection === 'onboarding' ? 'bg-white/15' : 'hover:bg-white/5'}`}><span className="text-base font-serif italic font-bold text-white">System Configuration</span><motion.div animate={{ rotate: expandedSettingsSection === 'onboarding' ? 180 : 0 }}><CornerDownRight className="w-4 h-4 opacity-70 rotate-90" /></motion.div></button><AnimatePresence>{expandedSettingsSection === 'onboarding' && (<motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden bg-white/[0.02]"><div className="p-5"><button onClick={handleSetDefaultLauncher} className="w-full text-left py-3.5 px-4 bg-white text-black flex justify-between items-center group transition cursor-pointer rounded-xl"><div className="flex flex-col"><span className="text-xs font-serif italic font-bold">Set as Default Home</span><span className="text-[8px] font-mono uppercase opacity-60">Replace system launcher</span></div><Sparkles className="w-4 h-4" /></button></div></motion.div>)}</AnimatePresence></div>
                  <div className="border border-white/30 rounded-2xl overflow-hidden shadow-[0_4px_12px_rgba(255,255,255,0.05)] bg-white/[0.01]"><button onClick={() => setExpandedSettingsSection(expandedSettingsSection === 'launcher' ? null : 'launcher')} className={`w-full py-4.5 px-5 flex justify-between items-center transition-all ${expandedSettingsSection === 'launcher' ? 'bg-white/15' : 'hover:bg-white/5'}`}><span className="text-base font-serif italic font-bold text-white">Launcher Features</span><motion.div animate={{ rotate: expandedSettingsSection === 'launcher' ? 180 : 0 }}><CornerDownRight className="w-4 h-4 opacity-70 rotate-90" /></motion.div></button><AnimatePresence>{expandedSettingsSection === 'launcher' && (<motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden bg-white/[0.02]"><div className="p-4 space-y-2"><button onClick={() => navigateTo('notifications')} className="w-full text-left py-3 px-3.5 border border-white/5 hover:bg-white/5 flex justify-between items-center group transition cursor-pointer rounded-xl"><span className="text-xs font-serif italic group-hover:pl-1 transition-all">Notification Vault</span><div className="flex items-center gap-1.5 font-mono text-[9px] opacity-50"><span>{notifications.length} held</span><span>→</span></div></button><button onClick={() => navigateTo('focusTimer')} className="w-full text-left py-3 px-3.5 border border-white/5 hover:bg-white/5 flex justify-between items-center group transition cursor-pointer rounded-xl"><span className="text-xs font-serif italic group-hover:pl-1 transition-all">Silence Session Timer</span><div className="flex items-center gap-1.5 font-mono text-[9px]"><span className={focusSession.isActive ? "text-green-500 font-bold" : "opacity-50"}>{focusSession.isActive ? "Active" : "Inactive"}</span><span className="opacity-50">→</span></div></button></div></motion.div>)}</AnimatePresence></div>
                  <div className="border border-white/30 rounded-2xl overflow-hidden shadow-[0_4px_12px_rgba(255,255,255,0.05)] bg-white/[0.01]"><button onClick={() => setExpandedSettingsSection(expandedSettingsSection === 'visual' ? null : 'visual')} className={`w-full py-4.5 px-5 flex justify-between items-center transition-all ${expandedSettingsSection === 'visual' ? 'bg-white/15' : 'hover:bg-white/5'}`}><span className="text-base font-serif italic font-bold text-white">Monochrome Mode</span><motion.div animate={{ rotate: expandedSettingsSection === 'visual' ? 180 : 0 }}><CornerDownRight className="w-4 h-4 opacity-70 rotate-90" /></motion.div></button><AnimatePresence>{expandedSettingsSection === 'visual' && (<motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden bg-white/[0.02]"><div className="p-5 space-y-4"><div className="p-3 bg-white/[0.03] border border-dashed border-white/20 rounded-xl"><p className="text-[10px] font-sans leading-relaxed opacity-60 italic text-center">"Grayscale protocols neutralize dopamine triggers."</p></div><button onClick={toggleMonochrome} className={`w-full py-3.5 px-3.5 border flex justify-between items-center rounded-xl ${isMonochrome ? 'border-white bg-white text-black font-bold' : 'border-white/10 bg-transparent text-white/70 hover:bg-white/5'}`}><span className="text-xs font-serif italic">Monochrome Protocol</span><div className="flex items-center gap-2"><span className={`w-1.5 h-1.5 rounded-full ${isMonochrome ? 'bg-green-500 animate-pulse' : 'bg-white/20'}`} /><span className="font-mono text-[9px] uppercase">{isMonochrome ? 'Active' : 'Disabled'}</span></div></button></div></motion.div>)}</AnimatePresence></div>

                  {/* STANDALONE: Interface Scaling Block */}
                  <div className="border border-white/30 rounded-2xl overflow-hidden shadow-[0_4px_12px_rgba(255,255,255,0.05)] bg-white/[0.01]">
                    <button onClick={() => setExpandedSettingsSection(expandedSettingsSection === 'scaling' ? null : 'scaling')} className={`w-full py-4.5 px-5 flex justify-between items-center transition-all ${expandedSettingsSection === 'scaling' ? 'bg-white/15' : 'hover:bg-white/5'}`}><span className="text-base font-serif italic font-bold text-white">Interface Scaling</span><motion.div animate={{ rotate: expandedSettingsSection === 'scaling' ? 180 : 0 }}><CornerDownRight className="w-4 h-4 opacity-70 rotate-90" /></motion.div></button>
                    <AnimatePresence>
                      {expandedSettingsSection === 'scaling' && (<motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden bg-white/[0.02]"><div className="p-5 space-y-4">
                        <div className="flex justify-between items-center mb-1 px-1"><span className="text-[8px] font-mono uppercase tracking-[0.2em] opacity-40">Size Calibration</span><button onClick={() => { const width = window.innerWidth; let autoSize = 16; if (width < 360) autoSize = 14; else if (width > 500) autoSize = 18; setGlobalFontSize(autoSize); }} className="text-[8px] font-mono uppercase tracking-widest px-2 py-1 border border-white/20 rounded-md hover:bg-white/5 active:scale-95 transition-all">Auto-Detect</button></div>
                        <div className="px-2"><input type="range" min="8" max="24" step="1" value={globalFontSize} onChange={(e) => setGlobalFontSize(parseInt(e.target.value, 10))} className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-white" /><div className="flex justify-between mt-3 font-mono text-[9px] opacity-40 uppercase tracking-widest"><span>Min (8px)</span><span className="text-white font-bold opacity-100">{globalFontSize}px</span><span>Max (24px)</span></div></div>
                        <p className="text-[10px] font-sans opacity-40 leading-relaxed text-center italic mt-2">Scale the UI for maximum legibility on your hardware.</p>
                      </div></motion.div>)}
                    </AnimatePresence>
                  </div>
                  <div className="border border-white/30 rounded-2xl overflow-hidden shadow-[0_4px_12px_rgba(255,255,255,0.05)] bg-white/[0.01]"><button onClick={() => setExpandedSettingsSection(expandedSettingsSection === 'math' ? null : 'math')} className={`w-full py-4.5 px-5 flex justify-between items-center transition-all ${expandedSettingsSection === 'math' ? 'bg-white/15' : 'hover:bg-white/5'}`}><span className="text-base font-serif italic font-bold text-white">Mental Math Friction</span><div className="flex items-center gap-2"><span className={`w-1.5 h-1.5 rounded-full ${mathLockActive ? "bg-white animate-pulse" : "bg-white/10"}`} /><motion.div animate={{ rotate: expandedSettingsSection === 'math' ? 180 : 0 }}><CornerDownRight className="w-4 h-4 opacity-70 rotate-90" /></motion.div></div></button><AnimatePresence>{expandedSettingsSection === 'math' && (<motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden bg-white/[0.02]"><div className="p-5 space-y-4"><button onClick={() => setMathLockActive(!mathLockActive)} className={`w-full py-3.5 text-center font-mono text-xs border uppercase tracking-wider transition-all cursor-pointer rounded-xl ${mathLockActive ? 'border-white bg-white text-black font-bold' : 'border-white/15 hover:border-white/30 text-white/70 bg-transparent'}`}>{mathLockActive ? "Deactivate" : "Activate"}</button>{mathLockActive && (<div className="space-y-5 animate-fade-in"><div><span className="text-[8.5px] font-mono uppercase tracking-wider opacity-40 block mb-2 font-bold text-center">Friction Calibration</span><div className="grid grid-cols-2 gap-2">{[4, 5].map((d) => (<button key={d} onClick={() => setMathLockDigits(d)} className={`py-2 text-center font-serif italic text-xs border rounded-lg transition-all cursor-pointer ${mathLockDigits === d ? 'border-white bg-white/10 text-white font-bold ring-1 ring-white/60' : 'border-white/10 hover:border-white/25 bg-transparent'}`}>{d}-Digit Addition</button>))}</div></div><div><span className="text-[8.5px] font-mono uppercase tracking-wider opacity-40 block mb-2 font-bold text-center">Shielded Apps</span><div className="max-h-56 overflow-y-auto border border-white/10 p-2.5 space-y-2 no-scrollbar bg-white/[0.01] rounded-xl">{appsList.map((app) => (<label key={app.id} className={`flex items-center justify-between text-xs cursor-pointer py-2.5 px-3 rounded-lg transition-colors ${mathLockApps.includes(app.id) ? 'bg-white/10 border border-white/30' : 'hover:bg-white/5 border border-transparent'}`}><div className="flex flex-col"><span className={`font-serif italic text-sm ${mathLockApps.includes(app.id) ? 'text-white font-bold' : 'opacity-70'}`}>{app.name}</span></div><input type="checkbox" className="w-4 h-4 cursor-pointer accent-white" checked={mathLockApps.includes(app.id)} onChange={() => { if (mathLockApps.includes(app.id)) setMathLockApps(mathLockApps.filter(id => id !== app.id)); else setMathLockApps([...mathLockApps, app.id]); }} /></label>))}</div></div></div>)}</div></motion.div>)}</AnimatePresence></div>
                </div>
                <div className="mt-8 pt-4 border-t border-white/10 flex justify-between items-center text-[8.5px] font-mono opacity-30 tracking-widest shrink-0"><span>launcher control protocol</span><span>v3.4</span></div>
              </div>
            )}

            {currentScreen === 'notifications' && <NotificationFolder notifications={notifications} clearNotifications={() => saveNotificationsState([])} appsList={appsList} onBack={() => navigateTo('settings')} onToggleFilter={handleToggleDistractorState} />}
            {currentScreen === 'analytics' && <ScreentimeAnalytics appsList={appsList} onBack={() => navigateTo('settings')} totalMindfulAborts={totalMindfulAborts} totalFocusedMinutes={totalFocusedMinutes} />}
            {currentScreen === 'focusTimer' && <DetoxFocusTimer onBack={() => navigateTo('settings')} onFocusStart={handleFocusModeStart} onFocusCancel={handleFocusModeCancel} isActive={focusSession.isActive} timeLeft={focusSession.timeLeftSeconds} />}
            {currentScreen === 'tutorialGuide' && <TutorialGuide onBack={() => navigateTo('settings')} />}
            {currentScreen === 'appSimulation' && activeAppId && <AppSimulator appId={activeAppId} appName={appsList.find((a) => a.id === activeAppId)?.name || 'Application'} theme={theme} onExit={(elapsedSeconds) => { navigateTo('home'); setActiveAppId(null); }} />}
          </motion.div>
        </AnimatePresence>

        <AnimatePresence>
          {activeToast && !isLockedScreen && currentScreen === 'home' && (
            <motion.div initial={{ opacity: 0, y: -45 }} animate={{ opacity: 1, y: 15 }} exit={{ opacity: 0, y: -20 }} className={`absolute top-4 left-4 right-4 z-[90] p-3.5 border rounded-2xl shadow-xl flex flex-col gap-1 transition-all ${theme === 'dark' ? 'bg-neutral-900 border-neutral-800 text-white' : 'bg-neutral-50 border-neutral-200 text-black'}`}>
              <div className="flex justify-between items-baseline"><span className="font-mono text-[8px] tracking-wider uppercase font-bold text-neutral-400">{activeToast.appName}</span><button onClick={() => setActiveToast(null)} className="opacity-50 hover:opacity-100"><X className="w-3" /></button></div>
              <h5 className="font-display font-medium text-[11px] truncate">{activeToast.title}</h5>
              <p className="text-[10.2px] opacity-75 line-clamp-1">{activeToast.content}</p>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {delayState.isActive && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-[110] bg-black text-white flex flex-col justify-between items-center text-center p-6">
              <div className="space-y-2 mt-6"><span className="text-[9px] font-mono uppercase tracking-widest text-neutral-400">Mindful Intake Delay</span><h3 className="font-display font-medium text-xs tracking-wider uppercase">BREATHING CHALLENGE</h3></div>
              <div className="relative flex items-center justify-center">
                <div className={`absolute w-32 h-32 border-2 border-white rounded-full transition-all duration-[3000ms] ease-in-out ${delayState.timeLeft > 5 ? 'scale-110 opacity-75' : delayState.timeLeft > 2 ? 'scale-115 opacity-100' : 'scale-85 opacity-30'}`} />
                <div className="w-28 h-28 rounded-full border border-white/20 flex flex-col items-center justify-center"><span className="font-display text-xs tracking-wider uppercase font-medium">{delayState.breathingPrompt}</span><span className="font-mono text-xl font-light mt-1">{delayState.timeLeft}s</span></div>
              </div>
              <div className="w-full pb-4"><button onClick={handleAbortedLaunch} className="w-full py-2.5 border border-white text-black bg-white font-mono text-[10px] uppercase font-bold tracking-widest rounded-xl transition cursor-pointer">Go Back</button></div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {usagePromptState.isActive && (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className={`absolute inset-0 z-[120] flex flex-col justify-between p-6 ${theme === 'dark' ? 'bg-black text-white' : 'bg-white text-black'}`}>
              <div className="space-y-3 mt-6"><AlertTriangle className="w-8 h-8 opacity-75 mx-auto mb-2 text-yellow-500" /><h3 className="font-display font-medium text-xs tracking-widest text-center uppercase">SET USAGE TIME LIMIT</h3><p className="text-[11px] font-sans opacity-60 leading-relaxed text-center">Select duration.</p></div>
              <div className="space-y-2 max-w-[200px] w-full mx-auto">{[2, 5, 10, 15].map((mins) => (<button key={mins} onClick={() => handleAcceptAppLaunch(mins)} className="w-full py-2 border border-current rounded-xl font-mono text-xs hover:bg-current hover:text-black transition cursor-pointer">Use for {mins} minutes</button>))}</div>
              <div className="pb-4 w-full"><button onClick={() => setUsagePromptState({ isActive: false, appId: null })} className="w-full py-2 border border-dashed border-red-500/40 text-red-500 text-[10px] font-mono uppercase tracking-wider rounded-xl transition cursor-pointer">Cancel</button></div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {holdLaunchState.isActive && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-[130] bg-black/95 text-white flex flex-col items-center justify-center p-8 text-center">
              <div className="space-y-2 mb-12"><Clock className="w-8 h-8 opacity-50 mx-auto mb-4" /><h3 className="font-serif italic text-2xl tracking-wide">Intentionality Hold</h3><p className="text-[11px] font-mono uppercase tracking-[0.2em] opacity-40">Confirm focus requirements</p></div>
              <div className="relative w-48 h-48 flex items-center justify-center mb-12">
                <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none">
                  <circle cx="96" cy="96" r="88" className="stroke-white/10 fill-none" strokeWidth="2" />
                  <motion.circle
                    cx="96"
                    cy="96"
                    r="88"
                    className="stroke-white fill-none"
                    strokeWidth="3"
                    strokeLinecap="round"
                    style={{ pathLength: holdLaunchState.progress }}
                  />
                </svg>
                <div
                  onPointerDown={(e) => {
                    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
                    setHoldLaunchState(prev => ({ ...prev, isHolding: true, startTime: Date.now() }));
                  }}
                  onPointerUp={(e) => {
                    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch (err) {}
                    setHoldLaunchState(prev => ({ ...prev, isHolding: false, startTime: null }));
                  }}
                  onPointerCancel={(e) => {
                    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch (err) {}
                    setHoldLaunchState(prev => ({ ...prev, isHolding: false, startTime: null }));
                  }}
                  onPointerLeave={(e) => {
                    setHoldLaunchState(prev => ({ ...prev, isHolding: false, startTime: null }));
                  }}
                  onTouchStart={(e) => {
                    // Prevent context menu and scrolling on long-press
                    if (e.cancelable) e.preventDefault();
                  }}
                  onContextMenu={(e) => e.preventDefault()}
                  style={{ WebkitTouchCallout: 'none', userSelect: 'none' }}
                  className={`w-48 h-48 rounded-full border border-white/20 flex flex-col items-center justify-center transition-all duration-300 select-none cursor-pointer touch-none z-[150] ${holdLaunchState.isHolding ? 'scale-90 bg-white/10 border-white/40 shadow-[0_0_30px_rgba(255,255,255,0.1)]' : 'bg-transparent'}`}
                >
                  <span className="font-mono text-sm font-bold opacity-60">{holdLaunchState.isHolding ? 'KEEP HOLDING' : 'HOLD'}</span>
                  <span className="font-serif italic text-2xl mt-1">
                    {holdLaunchState.isHolding
                      ? (holdLaunchState.duration * (1 - holdLaunchState.progress)).toFixed(1)
                      : holdLaunchState.duration.toFixed(0)}s
                  </span>
                </div>
              </div>
              <button onClick={() => setHoldLaunchState({ isActive: false, appId: null, duration: 0, isHolding: false, progress: 0, startTime: null })} className="text-[10px] font-mono uppercase tracking-widest border-b border-white/20 pb-1 opacity-40 hover:opacity-100 transition-opacity">Abort</button>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {mathChallenge.isActive && mathChallenge.appId && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className={`absolute inset-0 z-[140] flex flex-col justify-between p-6 ${theme === 'dark' ? 'bg-black text-white' : 'bg-white text-black'}`}>
              <div className="space-y-2 mt-6 text-center"><span className="text-[9px] font-mono uppercase tracking-[0.2em] text-neutral-400 font-bold">Calibration Challenge</span><h3 className="font-serif italic text-xl tracking-wide font-medium">Gatekeeper</h3></div>
              <div className="flex flex-col items-center justify-center my-4 space-y-4">
                <div className="text-center">
                  <div className="font-serif text-5xl font-light tracking-widest opacity-90 tabular-nums">{mathChallenge.num1.toLocaleString()}</div>
                  <div className="font-serif text-2xl font-light tracking-wide opacity-50 flex items-center justify-center gap-2 mt-2 tabular-nums"><span>+</span><span>{mathChallenge.num2.toLocaleString()}</span></div>
                  <div className="w-32 h-[1px] bg-white/20 my-4 mx-auto" />
                </div>
                <div className="w-full max-w-[220px] space-y-2 text-center"><input type="text" pattern="[0-9]*" inputMode="numeric" placeholder="Result" value={mathChallenge.userAnswer} onChange={(e) => { const val = e.target.value.replace(/[^0-9]/g, ''); setMathChallenge(prev => ({ ...prev, userAnswer: val, errorMessage: '' })); }} className="w-full py-3 px-4 bg-white/[0.04] border border-white/20 font-mono text-center text-lg outline-none" />{mathChallenge.errorMessage && <p className="text-xs text-amber-500 italic">{mathChallenge.errorMessage}</p>}</div>
              </div>
              <div className="max-w-[240px] w-full mx-auto grid grid-cols-3 gap-2 shrink-0">{[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (<button key={num} onClick={() => { setMathChallenge(prev => ({ ...prev, userAnswer: prev.userAnswer + num, errorMessage: '' })); }} className="py-3.5 font-mono text-xl border border-white/10 hover:bg-white/5 text-center">{num}</button>))}<button onClick={() => { setMathChallenge(prev => ({ ...prev, userAnswer: prev.userAnswer.slice(0, -1), errorMessage: '' })); }} className="py-3.5 font-mono text-xs border border-white/10 text-center">DEL</button><button onClick={() => { setMathChallenge(prev => ({ ...prev, userAnswer: prev.userAnswer + '0', errorMessage: '' })); }} className="py-3.5 font-mono text-xl border border-white/10 text-center">0</button><button onClick={() => { setMathChallenge(prev => ({ ...prev, userAnswer: '', errorMessage: '' })); }} className="py-3.5 font-mono text-xs border border-white/10 text-center">CLEAR</button></div>
              <div className="w-full max-w-[260px] mx-auto space-y-3 pb-4 shrink-0"><button onClick={completeMathChallengeAndLaunch} className="w-full py-3 border border-white bg-transparent text-white text-sm tracking-widest uppercase hover:bg-white/5 transition">Verify</button><button onClick={() => { setMathChallenge({ isActive: false, appId: null, num1: 0, num2: 0, userAnswer: '', errorMessage: '' }); }} className="w-full py-2.5 border border-dashed border-emerald-500/40 text-emerald-500 text-[11px] font-mono tracking-widest uppercase">Cancel</button></div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {configDrawerApp && (
            <>
              {/* Backdrop for focus */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setConfigDrawerApp(null)}
                className="fixed inset-0 z-[145] bg-black/60 backdrop-blur-[2px]"
              />

              <motion.div
                initial={{ opacity: 0, y: 150 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 150 }}
                transition={{ type: 'spring', damping: 28, stiffness: 240 }}
                className={`absolute bottom-0 left-0 right-0 z-[150] p-7 border-t border-white/10 rounded-t-[36px] flex flex-col gap-6 shadow-[0_-12px_40px_rgba(0,0,0,0.5)] ${theme === 'dark' ? 'bg-[#0A0A0A] text-white' : 'bg-neutral-50 border-neutral-200 text-black'}`}
              >
                {/* Handle bar for visual cue */}
                <div className="w-10 h-1 bg-white/10 rounded-full self-center -mt-2 mb-1" />

                <div className="flex justify-between items-center">
                  <div className="space-y-1">
                    <span className="font-mono text-[9px] tracking-[0.2em] uppercase opacity-40 font-bold">Manage Protocol</span>
                    <h4 className="font-serif italic text-xl tracking-wide">{configDrawerApp.name}</h4>
                  </div>
                  <button
                    onClick={() => setConfigDrawerApp(null)}
                    className="p-2 bg-white/5 hover:bg-white/10 active:scale-90 rounded-full transition-all cursor-pointer"
                  >
                    <X className="w-5 h-5 opacity-60" />
                  </button>
                </div>

                <div className="space-y-3">
                  <button
                    onClick={() => handleToggleShortcut(configDrawerApp.id)}
                    className={`w-full flex justify-between items-center p-4 bg-white/5 border active:scale-[0.98] transition-all rounded-2xl group cursor-pointer ${configDrawerApp.isShortcut ? 'border-white/40 shadow-[0_0_20px_rgba(255,255,255,0.15)] bg-white/10' : 'border-white/5 hover:bg-white/10'}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center border transition-all ${configDrawerApp.isShortcut ? 'bg-white border-white shadow-[0_0_10px_rgba(255,255,255,0.5)]' : 'border-white/10'}`}>
                        <Sparkles className={`w-4 h-4 transition-colors ${configDrawerApp.isShortcut ? 'text-black' : 'text-white/40'}`} />
                      </div>
                      <span className={`text-sm font-serif italic transition-colors ${configDrawerApp.isShortcut ? 'text-white font-bold' : 'text-white/70'}`}>Pin to Home Screen</span>
                    </div>
                    <span className={`font-mono text-[10px] uppercase font-bold transition-all ${configDrawerApp.isShortcut ? 'text-white scale-110' : 'opacity-30'}`}>
                      {configDrawerApp.isShortcut ? 'Pinned' : 'Pin'}
                    </span>
                  </button>

                  <button
                    onClick={() => handleToggleDistractorState(configDrawerApp.id)}
                    className={`w-full flex justify-between items-center p-4 bg-white/5 border active:scale-[0.98] transition-all rounded-2xl group cursor-pointer ${configDrawerApp.isDistracting ? 'border-white/40 shadow-[0_0_20px_rgba(255,255,255,0.15)] bg-white/10' : 'border-white/5 hover:bg-white/10'}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center border transition-all ${configDrawerApp.isDistracting ? 'bg-white border-white shadow-[0_0_10px_rgba(255,255,255,0.5)]' : 'border-white/10'}`}>
                        <AlertTriangle className={`w-4 h-4 transition-colors ${configDrawerApp.isDistracting ? 'text-black' : 'text-white/40'}`} />
                      </div>
                      <span className={`text-sm font-serif italic transition-colors ${configDrawerApp.isDistracting ? 'text-white font-bold' : 'text-white/70'}`}>Mark as Distraction</span>
                    </div>
                    <span className={`font-mono text-[10px] uppercase font-bold transition-all ${configDrawerApp.isDistracting ? 'text-white scale-110' : 'opacity-30'}`}>
                      {configDrawerApp.isDistracting ? 'Active' : 'Muted'}
                    </span>
                  </button>

                  <div className="pt-2 space-y-3">
                    <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-white/30 block ml-1 font-bold">Detox Sabbatical (Strict Block)</span>
                    <div className="grid grid-cols-3 gap-2.5">
                      {[1, 4, 12].map((hrs) => (
                        <button
                          key={hrs}
                          onClick={() => handleBlockAppDirectly(configDrawerApp.id, hrs)}
                          className="py-3.5 border border-white/10 hover:border-white/30 hover:bg-white/5 active:scale-95 text-[11px] font-mono uppercase font-bold rounded-xl transition-all cursor-pointer bg-white/[0.02]"
                        >
                          {hrs}H
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <p className="text-[9px] font-mono opacity-25 leading-normal text-center italic">
                  Protocols update instantly across system memory.
                </p>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </PhoneShell>
  );
}
