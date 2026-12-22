import { useEffect, useState } from "react";
import "./ActivityHistory.css";

export type ActivityType = "created" | "completed" | "moved" | "deleted";

export type ActivityEntry = {
  id: number;
  type: ActivityType;
  prefix: string;
  taskText: string;
  suffix: string;
  timestamp: number;
};

type ActivityFilter = "all" | ActivityType;

interface ActivityHistoryProps {
  activities: ActivityEntry[];
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  searchQuery: string;
  onClearHistory: () => void;
}

const FILTER_OPTIONS: { key: ActivityFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "created", label: "Created" },
  { key: "completed", label: "Completed" },
  { key: "moved", label: "Moved" },
  { key: "deleted", label: "Deleted" },
];

function formatActivityTime(timestamp: number, now: number): string {
  const diffSec = Math.max(0, Math.floor((now - timestamp) / 1000));
  const clock = new Date(timestamp).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });

  if (diffSec < 60) return `Just now · ${clock}`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago · ${clock}`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago · ${clock}`;
  const dateStr = new Date(timestamp).toLocaleDateString([], {
    month: "short",
    day: "numeric",
  });
  return `${dateStr} · ${clock}`;
}

export default function ActivityHistory({
  activities,
  totalTasks,
  completedTasks,
  pendingTasks,
  overdueTasks,
  searchQuery,
  onClearHistory,
}: ActivityHistoryProps) {
  const [filter, setFilter] = useState<ActivityFilter>("all");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredActivities = activities.filter((entry) => {
    if (filter !== "all" && entry.type !== filter) return false;
    if (!normalizedQuery) return true;
    const fullText = `${entry.prefix} ${entry.taskText} ${entry.suffix}`.toLowerCase();
    return fullText.includes(normalizedQuery);
  });

  const renderIcon = (type: ActivityType) => {
    switch (type) {
      case "created":
        return (
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        );
      case "completed":
        return (
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        );
      case "moved":
        return (
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12h14" />
            <path d="m13 6 6 6-6 6" />
          </svg>
        );
      case "deleted":
        return (
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 6h18" />
            <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
          </svg>
        );
    }
  };

  return (
    <>
      {/* 4 Summary Cards */}
      <section className="act-stats" aria-label="Activity summary">
        <div className="act-stat-card">
          <div className="act-stat-icon total" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 11l3 3L22 4" />
              <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
            </svg>
          </div>
          <div>
            <div className="act-stat-value">{totalTasks}</div>
            <div className="act-stat-label">Total Tasks</div>
          </div>
        </div>

        <div className="act-stat-card">
          <div className="act-stat-icon completed" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <path d="m9 11 3 3L22 4" />
            </svg>
          </div>
          <div>
            <div className="act-stat-value">{completedTasks}</div>
            <div className="act-stat-label">Completed</div>
          </div>
        </div>

        <div className="act-stat-card">
          <div className="act-stat-icon pending" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v4l2.5 2.5" />
            </svg>
          </div>
          <div>
            <div className="act-stat-value">{pendingTasks}</div>
            <div className="act-stat-label">Pending</div>
          </div>
        </div>

        <div className={`act-stat-card overdue ${overdueTasks > 0 ? "has-overdue" : ""}`}>
          <div className="act-stat-icon overdue" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          </div>
          <div>
            <div className="act-stat-value">{overdueTasks}</div>
            <div className="act-stat-label">Overdue</div>
          </div>
        </div>
      </section>

      {/* Activity Feed Panel */}
      <section className="act-panel" aria-label="Activity history list">
        <div className="act-panel-head">
          <div className="act-panel-title-wrap">
            <h2 className="act-panel-title">Recent Activity</h2>
            <span className="act-panel-count">{filteredActivities.length}</span>
          </div>

          {activities.length > 0 && (
            <button
              type="button"
              className="act-clear-btn"
              onClick={onClearHistory}
            >
              Clear History
            </button>
          )}
        </div>

        <div className="act-filters" role="group" aria-label="Filter activities">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              className={`act-filter-pill ${filter === opt.key ? "active" : ""}`}
              onClick={() => setFilter(opt.key)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {filteredActivities.length === 0 ? (
          <div className="act-empty">
            <div className="act-empty-icon" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                <path d="M3 3v5h5" />
                <path d="M12 7v5l3 2" />
              </svg>
            </div>
            <p className="act-empty-title">
              {activities.length === 0
                ? "No activity recorded yet"
                : "No matching activities"}
            </p>
            <p className="act-empty-sub">
              {activities.length === 0
                ? "Create, move, complete, or delete a task and it will automatically show up here."
                : "Try selecting a different filter or clearing your search."}
            </p>
          </div>
        ) : (
          <ul className="act-list">
            {filteredActivities.map((entry) => (
              <li key={entry.id} className="act-item">
                <div className={`act-item-icon ${entry.type}`} aria-hidden="true">
                  {renderIcon(entry.type)}
                </div>

                <div className="act-item-body">
                  <p className="act-item-message">
                    {entry.prefix}{" "}
                    <span className="act-item-task">{entry.taskText}</span>
                    {entry.suffix ? ` ${entry.suffix}` : ""}
                  </p>
                  <div className="act-item-meta">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="9" />
                      <path d="M12 7v5l3 2" />
                    </svg>
                    <time dateTime={new Date(entry.timestamp).toISOString()}>
                      {formatActivityTime(entry.timestamp, now)}
                    </time>
                  </div>
                </div>

                <span className={`act-item-badge ${entry.type}`}>
                  {entry.type}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
