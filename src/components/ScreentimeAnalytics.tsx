import React from 'react';
import { AppItem } from '../types';
import { ArrowLeft, BarChart2, ShieldCheck, Target } from 'lucide-react';

interface ScreentimeAnalyticsProps {
  appsList: AppItem[];
  onBack: () => void;
  totalMindfulAborts: number;
  totalFocusedMinutes: number;
}

export const ScreentimeAnalytics: React.FC<ScreentimeAnalyticsProps> = ({
  appsList,
  onBack,
  totalMindfulAborts,
  totalFocusedMinutes,
}) => {
  // Generate last 7 days strings in YYYY-MM-DD format
  const getLast7Days = () => {
    const dates = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dates.push(d.toISOString().split('T')[0]);
    }
    return dates;
  };

  const last7Dates = getLast7Days();
  const todayStr = last7Dates[6];

  // Calculate Today's Stats
  const todayUsageSeconds = appsList.reduce((sum, app) => sum + (app.dailyUsage?.[todayStr] || 0), 0);
  const distractingTodaySeconds = appsList
    .filter((a) => a.isDistracting)
    .reduce((sum, app) => sum + (app.dailyUsage?.[todayStr] || 0), 0);

  // Sort apps by TODAY'S screen time
  const sortedApps = [...appsList]
    .filter(app => (app.dailyUsage?.[todayStr] || 0) > 0)
    .sort((a, b) => (b.dailyUsage?.[todayStr] || 0) - (a.dailyUsage?.[todayStr] || 0));

  const formatScreentimeInDetailed = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.round((totalSeconds % 3600) / 60);
    if (hrs > 0) return `${hrs}h ${mins}m`;
    return `${mins} min`;
  };

  const dailyUsageMinutes = last7Dates.map(date => {
    return Math.round(appsList.reduce((sum, app) => sum + (app.dailyUsage?.[date] || 0), 0) / 60);
  });

  const weekdayShortLabels = last7Dates.map(date => {
    const d = new Date(date);
    return d.toLocaleDateString('en-US', { weekday: 'short' });
  });

  const savedHoursEst = (totalMindfulAborts * 15) / 60;
  const chartHeight = 84;
  const chartWidth = 260;
  const maxVal = Math.max(...dailyUsageMinutes, 60);

  return (
    <div className="flex flex-col h-full bg-black p-6 text-white select-none overflow-y-auto no-scrollbar">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 pb-2.5 border-b border-white/10">
        <button onClick={onBack} className="flex items-center gap-1 text-[10px] font-mono uppercase tracking-[0.16em] hover:opacity-50 transition cursor-pointer">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Home</span>
        </button>
        <span className="font-serif italic font-medium text-base tracking-wide">Weekly Insights</span>
      </div>

      {/* Hero Header */}
      <div className="mb-6 border-b border-white/10 pb-5">
        <p className="text-[9px] font-mono uppercase opacity-40 tracking-[0.2em]">ACTUAL TIME SPENT TODAY</p>
        <h2 className="font-serif text-4xl font-light tracking-tight mt-1">
          {formatScreentimeInDetailed(todayUsageSeconds)}
        </h2>
        <div className="mt-2.5 flex items-center justify-between text-[11px] opacity-75">
          <span>Focus Score: {Math.max(10, Math.min(100, 100 - Math.round((distractingTodaySeconds / (todayUsageSeconds || 1)) * 100)))}%</span>
          <span className="font-light text-emerald-400 font-mono">-{Math.round(savedHoursEst * 60)}m typing avoided</span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="border border-white/10 p-4 bg-white/[0.01]">
          <div className="flex items-center gap-1.5 opacity-50 mb-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span className="text-[9px] font-mono uppercase tracking-[0.15em]">Detox Stops</span>
          </div>
          <p className="font-serif text-3xl font-light italic leading-tight">{totalMindfulAborts}</p>
        </div>
        <div className="border border-white/10 p-4 bg-white/[0.01]">
          <div className="flex items-center gap-1.5 opacity-50 mb-1">
            <Target className="w-3.5 h-3.5" />
            <span className="text-[9px] font-mono uppercase tracking-[0.15em]">Focus Time</span>
          </div>
          <p className="font-serif text-3xl font-light italic leading-tight">{totalFocusedMinutes}m</p>
        </div>
      </div>

      {/* SVG Chart */}
      <div className="border border-white/10 p-4 mb-6 rounded-2xl">
        <h3 className="font-serif text-xs italic font-medium tracking-wide mb-4 flex items-center gap-1.5">
          <BarChart2 className="w-3.5 h-3.5" />
          <span>7-Day Log (min)</span>
        </h3>
        <div className="flex justify-center">
          <svg width={chartWidth} height={chartHeight} className="overflow-visible font-mono">
            {dailyUsageMinutes.map((minutes, idx) => {
              const xRatio = chartWidth / (dailyUsageMinutes.length - 1 + 1.2);
              const barWidth = 14;
              const barHeight = maxVal > 0 ? (minutes / maxVal) * (chartHeight - 15) : 1;
              const x = idx * xRatio + 8;
              const y = chartHeight - barHeight;
              const isToday = last7Dates[idx] === todayStr;

              return (
                <g key={idx} className="group">
                  <rect x={x} y={y} width={barWidth} height={barHeight} fill="white" className={`${isToday ? 'opacity-100' : 'opacity-20'} group-hover:opacity-100 transition-all`} />
                  <text x={x + barWidth / 2} y={chartHeight + 12} textAnchor="middle" className={`text-[8px] fill-white ${isToday ? 'opacity-100 font-bold' : 'opacity-40'} font-mono`}>
                    {isToday ? 'Now' : weekdayShortLabels[idx]}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* App Breakdown */}
      <div className="flex-1 min-h-0 flex flex-col pb-4">
        <h3 className="font-serif text-xs italic font-medium tracking-wide mb-3">Today's Consumption</h3>
        <div className="flex-1 overflow-y-auto space-y-3.5 pr-1 no-scrollbar">
          {sortedApps.length === 0 ? (
            <p className="text-[10px] font-mono opacity-30 text-center py-10">No foreground usage recorded yet today.</p>
          ) : sortedApps.map((app) => {
            const usageSec = app.dailyUsage?.[todayStr] || 0;
            const timePct = todayUsageSeconds > 0 ? Math.round((usageSec / todayUsageSeconds) * 100) : 0;
            return (
              <div key={app.id} className="flex flex-col gap-1.5 text-xs border-b border-white/5 pb-3">
                <div className="flex justify-between items-baseline">
                  <span className={app.isDistracting ? 'font-medium font-serif italic text-sm text-emerald-400' : 'opacity-80'}>{app.name}</span>
                  <span className="font-mono text-[11px] font-bold">{formatScreentimeInDetailed(usageSec)}</span>
                </div>
                <div className="w-full h-[1px] bg-white/10 overflow-hidden">
                  <div className="h-full bg-white opacity-60" style={{ width: `${timePct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
