export type AppCategory = 'Social' | 'Entertainment' | 'Productivity' | 'Games' | 'Work' | 'Health' | 'System';

export interface AppItem {
  id: string;
  name: string;
  category: AppCategory;
  isSystem: boolean;
  isDistracting: boolean;
  blockUntil: number | null; // Timestamp (ms) or null
  isShortcut: boolean; // Shown on Home Screen
  isBlockedByFocusSession: boolean;
  isHidden: boolean; // NEW: Hide from drawer
  holdDelaySeconds: number | null; // NEW: Hold duration required (5, 10, or null)
  totalScreenTime: number; // Simulated total screen time in seconds
  dailyUsage: { [key: string]: number }; // NEW: Map of day name to seconds
  openCount: number; // Simulated opens
  savedCount: number; // Number of times user clicked "Mindfully Go Back" during delay
}

export interface NotificationItem {
  id: string;
  appId: string;
  appName: string;
  title: string;
  content: string;
  timestamp: string; // ISO date string
  isRead: boolean;
}

export interface ScreenTimeRecord {
  date: string; // YYYY-MM-DD
  appId: string;
  durationMinutes: number;
}

export interface FocusSessionState {
  isActive: boolean;
  endTime: number | null; // Timestamp
  totalDurationSeconds: number;
  timeLeftSeconds: number;
}
