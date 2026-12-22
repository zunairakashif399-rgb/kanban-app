import { useRef, useState, type DragEvent } from "react";
import ActivityHistory, {
  type ActivityEntry,
  type ActivityType,
} from "./ActivityHistory";
import "./Dashboard.css";

export type Task = { id: number; text: string; dueDate?: string };
export type ColumnKey = "todo" | "doing" | "done";
type NavView = "all" | ColumnKey | "activity";

interface DashboardProps {
  userEmail: string;
  onSignOut: () => void;
}

const COLUMNS: {
  key: ColumnKey;
  title: string;
  label: string;
  tag: string;
  emptyHint: string;
}[] = [
  {
    key: "todo",
    title: "To Do",
    label: "To-Do",
    tag: "Up Next",
    emptyHint: "Add a fresh task above to get started.",
  },
  {
    key: "doing",
    title: "In Progress",
    label: "In Progress",
    tag: "Active",
    emptyHint: "Move a task here when you start working on it.",
  },
  {
    key: "done",
    title: "Completed",
    label: "Completed",
    tag: "Completed",
    emptyHint: "Completed tasks will appear here.",
  },
];

const COLUMN_LABEL: Record<ColumnKey, string> = {
  todo: "To-Do",
  doing: "In Progress",
  done: "Completed",
};

const COLUMN_ORDER: ColumnKey[] = ["todo", "doing", "done"];

function getTodayKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isTaskOverdue(task: Task, col: ColumnKey, todayKey: string): boolean {
  if (col === "done" || !task.dueDate) return false;
  return task.dueDate < todayKey;
}

function formatDueDate(dueDate: string): string {
  const [year, month, day] = dueDate.split("-").map(Number);
  if (!year || !month || !day) return dueDate;
  return new Date(year, month - 1, day).toLocaleDateString([], {
    month: "short",
    day: "numeric",
  });
}

function createInitialActivities(): ActivityEntry[] {
  const now = Date.now();
  return [
    {
      id: 3,
      type: "completed",
      prefix: "Completed task:",
      taskText: "VS Code install karna",
      suffix: "in Completed",
      timestamp: now - 5 * 60 * 1000,
    },
    {
      id: 2,
      type: "moved",
      prefix: "Moved task:",
      taskText: "Kanban App banana",
      suffix: "from To-Do to In Progress",
      timestamp: now - 14 * 60 * 1000,
    },
    {
      id: 1,
      type: "created",
      prefix: "Created task:",
      taskText: "React seekhna",
      suffix: "in To-Do",
      timestamp: now - 28 * 60 * 1000,
    },
  ];
}

export default function Dashboard({ userEmail, onSignOut }: DashboardProps) {
  const [tasks, setTasks] = useState<Record<ColumnKey, Task[]>>({
    todo: [{ id: 1, text: "React seekhna" }],
    doing: [{ id: 2, text: "Kanban App banana" }],
    done: [{ id: 3, text: "VS Code install karna" }],
  });
  const [activities, setActivities] = useState<ActivityEntry[]>(
    createInitialActivities
  );
  const nextActivityId = useRef(4);

  const [newTask, setNewTask] = useState("");
  const [newDueDate, setNewDueDate] = useState("");
  const [targetCol, setTargetCol] = useState<ColumnKey>("todo");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeView, setActiveView] = useState<NavView>("all");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [dragInfo, setDragInfo] = useState<{ id: number; from: ColumnKey } | null>(null);
  const [dragOverCol, setDragOverCol] = useState<ColumnKey | null>(null);

  const todayKey = getTodayKey();
  const totalTasks = tasks.todo.length + tasks.doing.length + tasks.done.length;
  const completedTasks = tasks.done.length;
  const pendingTasks = tasks.todo.length + tasks.doing.length;
  const overdueTasks =
    tasks.todo.filter((t) => isTaskOverdue(t, "todo", todayKey)).length +
    tasks.doing.filter((t) => isTaskOverdue(t, "doing", todayKey)).length;

  const completionPct =
    totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);
  const userInitial = (userEmail?.trim()[0] ?? "K").toUpperCase();

  const logActivity = (
    type: ActivityType,
    prefix: string,
    taskText: string,
    suffix: string
  ) => {
    const id = nextActivityId.current++;
    setActivities((prev) => [
      { id, type, prefix, taskText, suffix, timestamp: Date.now() },
      ...prev,
    ]);
  };

  const addTask = () => {
    const trimmed = newTask.trim();
    if (!trimmed) return;
    const created: Task = {
      id: Date.now(),
      text: trimmed,
      dueDate: newDueDate || undefined,
    };
    setTasks((prev) => ({
      ...prev,
      [targetCol]: [...prev[targetCol], created],
    }));
    if (targetCol === "done") {
      logActivity("completed", "Created & completed task:", trimmed, "in Completed");
    } else {
      logActivity("created", "Created task:", trimmed, `in ${COLUMN_LABEL[targetCol]}`);
    }
    setNewTask("");
    setNewDueDate("");
  };

  const moveTask = (id: number, from: ColumnKey, dir: -1 | 1) => {
    const fromIndex = COLUMN_ORDER.indexOf(from);
    const toIndex = fromIndex + dir;
    if (toIndex < 0 || toIndex >= COLUMN_ORDER.length) return;
    moveTaskToColumn(id, from, COLUMN_ORDER[toIndex]);
  };

  const moveTaskToColumn = (id: number, from: ColumnKey, to: ColumnKey) => {
    if (from === to) return;
    const task = tasks[from].find((t) => t.id === id);
    if (!task) return;

    setTasks((prev) => {
      const exists = prev[from].find((t) => t.id === id);
      if (!exists) return prev;
      return {
        ...prev,
        [from]: prev[from].filter((t) => t.id !== id),
        [to]: [...prev[to], exists],
      };
    });

    if (to === "done") {
      logActivity(
        "completed",
        "Completed task:",
        task.text,
        `(from ${COLUMN_LABEL[from]} to Completed)`
      );
    } else {
      logActivity(
        "moved",
        "Moved task:",
        task.text,
        `from ${COLUMN_LABEL[from]} to ${COLUMN_LABEL[to]}`
      );
    }
  };

  const deleteTask = (id: number, from: ColumnKey) => {
    const task = tasks[from].find((t) => t.id === id);
    if (!task) return;

    setTasks((prev) => ({
      ...prev,
      [from]: prev[from].filter((t) => t.id !== id),
    }));

    logActivity("deleted", "Deleted task:", task.text, `from ${COLUMN_LABEL[from]}`);
  };

  const clearActivities = () => {
    setActivities([]);
  };

  const handleDragStart = (e: DragEvent<HTMLDivElement>, id: number, from: ColumnKey) => {
    setDragInfo({ id, from });
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(id));
  };

  const handleDragOver = (e: DragEvent<HTMLElement>, col: ColumnKey) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverCol !== col) {
      setDragOverCol(col);
    }
  };

  const handleDrop = (e: DragEvent<HTMLElement>, to: ColumnKey) => {
    e.preventDefault();
    if (dragInfo) {
      moveTaskToColumn(dragInfo.id, dragInfo.from, to);
    }
    setDragInfo(null);
    setDragOverCol(null);
  };

  const handleDragEnd = () => {
    setDragInfo(null);
    setDragOverCol(null);
  };

  const selectView = (view: NavView) => {
    setActiveView(view);
    if (view !== "all" && view !== "activity") {
      setTargetCol(view);
    }
    setSidebarOpen(false);
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isActivityView = activeView === "activity";
  const visibleColumns =
    activeView === "all" || isActivityView
      ? COLUMNS
      : COLUMNS.filter((col) => col.key === activeView);

  const headingMap: Record<NavView, string> = {
    all: "My Kanban Board",
    todo: "To Do",
    doing: "In Progress",
    done: "Completed",
    activity: "Activity History",
  };

  const subtitleMap: Record<NavView, string> = {
    all: "Drag and drop cards or use quick arrows to keep everything moving.",
    todo: "Tasks waiting to be picked up next.",
    doing: "Focus on what is actively in motion right now.",
    done: "Celebrate everything you have completed.",
    activity: "Track every task you create, complete, move, or delete.",
  };

  return (
    <div className="dash-shell">
      {/* Mobile Drawer Backdrop */}
      <div
        className={`dash-backdrop ${sidebarOpen ? "open" : ""}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      {/* Deep Plum Sidebar (#601D49) */}
      <aside
        className={`dash-sidebar ${sidebarOpen ? "open" : ""}`}
        aria-label="Workspace navigation"
      >
        <div className="dash-sidebar-top">
          <div className="dash-brand">
            <div className="dash-brand-left">
              <div className="dash-brand-mark" aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                  <rect x="3" y="4" width="5" height="16" rx="1.8" fill="#FFEBB8" />
                  <rect x="9.5" y="4" width="5" height="11" rx="1.8" fill="#EA9D9D" />
                  <rect x="16" y="4" width="5" height="14" rx="1.8" fill="#FFFFFF" />
                </svg>
              </div>
              <div>
                <div className="dash-brand-name">Kanban App</div>
                <div className="dash-brand-sub">Workspace</div>
              </div>
            </div>
            <button
              type="button"
              className="dash-close-btn"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          </div>

          <nav aria-label="Board filters">
            <div className="dash-nav-label">Views</div>
            <div className="dash-nav">
              <button
                type="button"
                className={`dash-nav-item ${activeView === "all" ? "active" : ""}`}
                onClick={() => selectView("all")}
              >
                <span className="dash-nav-item-left">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3" y="3" width="7" height="18" rx="1.5" />
                    <rect x="14" y="3" width="7" height="11" rx="1.5" />
                  </svg>
                  All Columns
                </span>
                <span className="dash-nav-count">{totalTasks}</span>
              </button>

              <button
                type="button"
                className={`dash-nav-item ${activeView === "todo" ? "active" : ""}`}
                onClick={() => selectView("todo")}
              >
                <span className="dash-nav-item-left">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 8v4l2.5 2.5" />
                  </svg>
                  To Do
                </span>
                <span className="dash-nav-count">{tasks.todo.length}</span>
              </button>

              <button
                type="button"
                className={`dash-nav-item ${activeView === "doing" ? "active" : ""}`}
                onClick={() => selectView("doing")}
              >
                <span className="dash-nav-item-left">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z" />
                  </svg>
                  In Progress
                </span>
                <span className="dash-nav-count">{tasks.doing.length}</span>
              </button>

              <button
                type="button"
                className={`dash-nav-item ${activeView === "done" ? "active" : ""}`}
                onClick={() => selectView("done")}
              >
                <span className="dash-nav-item-left">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <path d="m9 11 3 3L22 4" />
                  </svg>
                  Completed
                </span>
                <span className="dash-nav-count">{completedTasks}</span>
              </button>
            </div>

            <div className="dash-nav-section">
              <div className="dash-nav-label">Insights</div>
              <button
                type="button"
                className={`dash-nav-item ${activeView === "activity" ? "active" : ""}`}
                onClick={() => selectView("activity")}
              >
                <span className="dash-nav-item-left">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                    <path d="M3 3v5h5" />
                    <path d="M12 7v5l3 2" />
                  </svg>
                  Activity History
                </span>
                <span className="dash-nav-count">{activities.length}</span>
              </button>
            </div>
          </nav>

          <div className="dash-progress-card">
            <div className="dash-progress-head">
              <span>Completion</span>
              <span className="dash-progress-pct">{completionPct}%</span>
            </div>
            <div className="dash-progress-track" aria-hidden="true">
              <div
                className="dash-progress-fill"
                style={{ width: `${completionPct}%` }}
              />
            </div>
            <p className="dash-progress-meta">
              {completedTasks} of {totalTasks} tasks completed
            </p>
          </div>
        </div>

        <div className="dash-sidebar-footer">
          <div className="dash-user">
            <div className="dash-avatar" aria-hidden="true">
              {userInitial}
            </div>
            <div className="dash-user-info">
              <span className="dash-user-label">Signed in</span>
              <span className="dash-user-email" title={userEmail}>
                {userEmail}
              </span>
            </div>
          </div>

          <button type="button" className="dash-signout-btn" onClick={onSignOut}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="dash-main">
        <header className="dash-header">
          <div className="dash-header-left">
            <button
              type="button"
              className="dash-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="4" y1="6" x2="20" y2="6" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="18" x2="20" y2="18" />
              </svg>
            </button>
            <div>
              <h1 className="dash-title">{headingMap[activeView]}</h1>
              <p className="dash-subtitle">{subtitleMap[activeView]}</p>
            </div>
          </div>

          <div className="dash-search-wrap">
            <span className="dash-search-icon" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
            </span>
            <input
              type="search"
              className="dash-search-input"
              placeholder={isActivityView ? "Search activity..." : "Search tasks..."}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label={isActivityView ? "Search activity" : "Search tasks"}
            />
          </div>
        </header>

        {isActivityView ? (
          <ActivityHistory
            activities={activities}
            totalTasks={totalTasks}
            completedTasks={completedTasks}
            pendingTasks={pendingTasks}
            overdueTasks={overdueTasks}
            searchQuery={searchQuery}
            onClearHistory={clearActivities}
          />
        ) : (
          <>
            {/* Summary Stats */}
            <section className="dash-stats" aria-label="Task summary">
              <div className="dash-stat-card">
                <div className="dash-stat-icon total" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 11l3 3L22 4" />
                    <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                  </svg>
                </div>
                <div>
                  <div className="dash-stat-value">{totalTasks}</div>
                  <div className="dash-stat-label">Total Tasks</div>
                </div>
              </div>

              <div className="dash-stat-card">
                <div className="dash-stat-icon todo" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 8v4l2.5 2.5" />
                  </svg>
                </div>
                <div>
                  <div className="dash-stat-value">{tasks.todo.length}</div>
                  <div className="dash-stat-label">To Do</div>
                </div>
              </div>

              <div className="dash-stat-card">
                <div className="dash-stat-icon doing" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z" />
                  </svg>
                </div>
                <div>
                  <div className="dash-stat-value">{tasks.doing.length}</div>
                  <div className="dash-stat-label">In Progress</div>
                </div>
              </div>

              <div className="dash-stat-card">
                <div className="dash-stat-icon done" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <path d="m9 11 3 3L22 4" />
                  </svg>
                </div>
                <div>
                  <div className="dash-stat-value">{completedTasks}</div>
                  <div className="dash-stat-label">Completed</div>
                </div>
              </div>
            </section>

            {/* Add Task Bar */}
            <section className="dash-composer" aria-label="Add a new task">
              <input
                type="text"
                className="dash-composer-input"
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addTask()}
                placeholder="Write a new task..."
                aria-label="New task description"
              />
              <input
                type="date"
                className="dash-composer-date"
                value={newDueDate}
                onChange={(e) => setNewDueDate(e.target.value)}
                aria-label="Optional due date"
                title="Optional due date"
              />
              <select
                className="dash-composer-select"
                value={targetCol}
                onChange={(e) => setTargetCol(e.target.value as ColumnKey)}
                aria-label="Select column"
              >
                <option value="todo">To Do</option>
                <option value="doing">In Progress</option>
                <option value="done">Completed</option>
              </select>
              <button type="button" className="dash-add-btn" onClick={addTask}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                Add Task
              </button>
            </section>

            {/* 3-Column Kanban Board */}
            <section
              className={`dash-board ${visibleColumns.length === 1 ? "single-view" : ""}`}
              aria-label="Kanban board columns"
            >
              {visibleColumns.map((col) => {
                const filteredTasks = tasks[col.key].filter((t) =>
                  t.text.toLowerCase().includes(normalizedQuery)
                );
                const colIndex = COLUMN_ORDER.indexOf(col.key);

                return (
                  <div
                    key={col.key}
                    className={`dash-column ${col.key} ${dragOverCol === col.key ? "drag-over" : ""}`}
                    onDragOver={(e) => handleDragOver(e, col.key)}
                    onDragLeave={() => {
                      if (dragOverCol === col.key) setDragOverCol(null);
                    }}
                    onDrop={(e) => handleDrop(e, col.key)}
                  >
                    <div className="dash-col-head">
                      <div className="dash-col-title-row">
                        <span className="dash-col-dot" aria-hidden="true" />
                        <h2 className="dash-col-title">{col.title}</h2>
                      </div>
                      <span
                        className="dash-col-count"
                        aria-label={`${filteredTasks.length} tasks`}
                      >
                        {filteredTasks.length}
                      </span>
                    </div>

                    <div className="dash-task-list">
                      {filteredTasks.length === 0 ? (
                        <div className="dash-empty">
                          <p className="dash-empty-title">
                            {normalizedQuery
                              ? "No matching tasks"
                              : `No tasks in ${col.title}`}
                          </p>
                          <p className="dash-empty-sub">
                            {normalizedQuery
                              ? "Try a different search keyword."
                              : col.emptyHint}
                          </p>
                        </div>
                      ) : (
                        filteredTasks.map((task) => {
                          const isDragging =
                            dragInfo?.id === task.id && dragInfo?.from === col.key;
                          const overdue = isTaskOverdue(task, col.key, todayKey);

                          return (
                            <div
                              key={task.id}
                              className={`dash-task-card ${isDragging ? "dragging" : ""}`}
                              draggable
                              onDragStart={(e) => handleDragStart(e, task.id, col.key)}
                              onDragEnd={handleDragEnd}
                            >
                              <p className="dash-task-text">{task.text}</p>
                              <div className="dash-task-footer">
                                <div className="dash-task-tags">
                                  <span className="dash-task-tag">{col.tag}</span>
                                  {task.dueDate && (
                                    <span
                                      className={`dash-due-badge ${overdue ? "overdue" : ""}`}
                                    >
                                      {overdue
                                        ? `Overdue · ${formatDueDate(task.dueDate)}`
                                        : formatDueDate(task.dueDate)}
                                    </span>
                                  )}
                                </div>
                                <div className="dash-task-actions">
                                  <button
                                    type="button"
                                    className="dash-icon-btn"
                                    disabled={colIndex === 0}
                                    onClick={() => moveTask(task.id, col.key, -1)}
                                    aria-label="Move task left"
                                    title="Move left"
                                  >
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                      <path d="m15 18-6-6 6-6" />
                                    </svg>
                                  </button>
                                  <button
                                    type="button"
                                    className="dash-icon-btn"
                                    disabled={colIndex === COLUMN_ORDER.length - 1}
                                    onClick={() => moveTask(task.id, col.key, 1)}
                                    aria-label="Move task right"
                                    title="Move right"
                                  >
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                      <path d="m9 18 6-6-6-6" />
                                    </svg>
                                  </button>
                                  <button
                                    type="button"
                                    className="dash-icon-btn delete"
                                    onClick={() => deleteTask(task.id, col.key)}
                                    aria-label="Delete task"
                                    title="Delete task"
                                  >
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                      <path d="M3 6h18" />
                                      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
                                      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                                    </svg>
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
