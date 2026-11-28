import React from 'react';
import { NotificationItem, AppItem } from '../types';
import { BellOff, Trash2, ArrowLeft, ShieldAlert } from 'lucide-react';

interface NotificationFolderProps {
  notifications: NotificationItem[];
  clearNotifications: () => void;
  appsList: AppItem[];
  onBack: () => void;
  onToggleFilter: (appId: string) => void;
}

export const NotificationFolder: React.FC<NotificationFolderProps> = ({
  notifications,
  clearNotifications,
  appsList,
  onBack,
  onToggleFilter,
}) => {
  const distractingApps = appsList.filter((app) => app.isDistracting);
  const friendlyApps = appsList.filter((app) => !app.isDistracting && !app.isSystem);

  return (
    <div className="flex flex-col h-full bg-inherit p-6 text-inherit select-none overflow-y-auto no-scrollbar">
      {/* Header */}
      <div className="flex items-center justify-between mb-5 pb-2.5 border-b border-current/10">
        <button
          id="back-to-home-from-notif"
          onClick={onBack}
          className="flex items-center gap-1 text-[10px] font-mono uppercase tracking-[0.16em] hover:opacity-50 transition cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Home</span>
        </button>
        <span className="font-serif italic font-medium text-base tracking-wide">Notifications</span>
      </div>

      {/* Main tab selections */}
      <p className="text-[11px] font-sans opacity-60 leading-relaxed mb-4">
        Minimalist protocols intercept incoming notifications to guard attention. Allowed apps bypass filters, while social items are retained silently.
      </p>

      {/* Notification Filter Rules Setup */}
      <details className="mb-6 border border-current/10 rounded-none overflow-hidden transition-all duration-300">
        <summary className="px-3.5 py-2.5 text-[10px] font-mono uppercase tracking-widest cursor-pointer bg-current/5 hover:bg-current/10 flex items-center justify-between">
          <span>Filter Rules Configuration</span>
          <span className="text-[9px] opacity-50">(Click to view)</span>
        </summary>
        <div className="p-3 bg-current/[0.02] space-y-3 max-h-40 overflow-y-auto border-t border-current/10">
          <div>
            <p className="text-[9px] font-mono text-neutral-500 uppercase tracking-wider mb-2 flex items-center gap-1">
              <ShieldAlert className="w-3 h-3" />
              <span>Block Notifications (Silent Intake)</span>
            </p>
            <div className="space-y-1.5">
              {appsList.map((app) => (
                <label key={app.id} className="flex items-center justify-between text-xs cursor-pointer py-1">
                  <span className={app.isDistracting ? 'font-serif italic text-sm' : 'opacity-80'}>
                    {app.name} {app.isDistracting && '(distracting)'}
                  </span>
                  <input
                    type="checkbox"
                    checked={!app.isDistracting}
                    onChange={() => onToggleFilter(app.id)}
                    className="w-3.5 h-3.5 accent-black border border-current rounded-none"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      </details>

      {/* Notifications List */}
      <div className="flex-1 flex flex-col min-h-0">
        <div className="flex items-center justify-between mb-3 shrink-0">
          <h3 className="font-serif text-sm italic font-medium flex items-center gap-1.5 opacity-80">
            <BellOff className="w-3.5 h-3.5" />
            <span>Held Notifications ({notifications.length})</span>
          </h3>
          {notifications.length > 0 && (
            <button
              id="clear-all-notif-btn"
              onClick={clearNotifications}
              className="flex items-center gap-1 text-[10px] uppercase font-mono opacity-60 hover:opacity-100 text-red-500/80 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>Clear</span>
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center border border-dashed border-current/10 p-8 py-12 text-center my-auto">
            <BellOff className="w-6 h-6 opacity-30 mb-2" />
            <p className="font-mono text-[9px] tracking-widest uppercase opacity-40 font-bold">No alerts filtered</p>
            <p className="font-serif text-xs italic opacity-55 max-w-[200px] mt-1.5">
              Enjoy your absolute digital sanctuary. Rest in the absence of alerts.
            </p>
          </div>
        ) : (
          <div className="flex-1 space-y-0.5 overflow-y-auto pr-1 no-scrollbar-y">
            {notifications.map((notif) => (
              <div
                key={notif.id}
                className="py-3.5 border-b border-current/10 hover:bg-current/[0.01] transition-all flex flex-col gap-1"
              >
                <div className="flex justify-between items-baseline mb-1">
                  <span className="font-mono text-[8px] tracking-wider uppercase bg-current/10 px-1.5 py-0.5 rounded">
                    {notif.appName}
                  </span>
                  <span className="text-[8px] font-mono opacity-45">
                    {new Date(notif.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <h4 className="text-xs font-semibold tracking-tight truncate">{notif.title}</h4>
                <p className="text-[11px] opacity-75 mt-0.5 leading-snug">{notif.content}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
