import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";
import type { User } from "@supabase/supabase-js";

type Task = {
  id: string;
  title: string;
  status: string;
  due_date: string | null;
  priority: string | null;
  created_at: string;
};

export default function KanbanApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [status, setStatus] = useState("todo");
  const [search, setSearch] = useState("");
  const [view, setView] = useState("all");
  const [activity, setActivity] = useState<string[]>([
    "Added task",
    "Moved task",
    "Completed task",
  ]);
  const [showActivity, setShowActivity] = useState(false);

  const [authMode, setAuthMode] = useState("login");
  const [isRecovery, setIsRecovery] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [taskError, setTaskError] = useState("");

  
 
  // AUTH SESSION
  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;

      if (error) setAuthError(error.message);
      setUser(data.session?.user ?? null);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } =supabase.auth.onAuthStateChange((event, session) => {
  setUser(session?.user ?? null);

  if (!session?.user) {
    setTasks([]);
  }

  if (event === "PASSWORD_RECOVERY") {
        setIsRecovery(true);
        setAuthMode("recovery");
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);
  // FETCH ONLY LOGGED-IN USER TASKS
  useEffect(() => {
    if (user) {
      fetchTasks();
    } else {
      setTasks([]);
    }
  }, [user?.id]);

  const fetchTasks = async () => {
    if (!supabase || !user) return;

    setTaskError("");

    const { data, error } = await supabase
      .from("tasks")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      setTaskError(error.message);
      return;
    }

    setTasks((data ?? []) as Task[]);
  };

  // SIGN UP
  const handleSignup = async () => {
    if (!supabase) return;

    setAuthError("");
    setAuthMessage("");

    if (!email.trim() || !password) {
      setAuthError("Please enter your email and password.");
      return;
    }

    setAuthBusy(true);

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: window.location.origin,
      },
    });

    setAuthBusy(false);

    if (error) {
      setAuthError(error.message);
      return;
    }

    if (data.session) {
      setAuthMessage("Account created successfully!");
    } else {
      setAuthMessage(
        "Account created! Please check your email and verify your account before logging in."
      );
    }
  };

  // LOGIN
  const handleLogin = async () => {
    if (!supabase) return;

    setAuthError("");
    setAuthMessage("");

    if (!email.trim() || !password) {
      setAuthError("Please enter your email and password.");
      return;
    }

    setAuthBusy(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    setAuthBusy(false);

    if (error) {
      setAuthError(error.message);
    }
  };

  // FORGOT PASSWORD
  const handleForgotPassword = async () => {
    if (!supabase) return;

    setAuthError("");
    setAuthMessage("");

    if (!email.trim()) {
      setAuthError("Please enter your email address first.");
      return;
    }

    setAuthBusy(true);

    const { error } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      {
        redirectTo: window.location.origin,
      }
    );

    setAuthBusy(false);

    if (error) {
      setAuthError(error.message);
    } else {
      setAuthMessage("Password reset link sent! Please check your email.");
    }
  };
// UPDATE PASSWORD
const handleUpdatePassword = async () => {
  if (!supabase) return;

  setAuthError("");
  setAuthMessage("");

  if (password.length < 6) {
    setAuthError("Password must be at least 6 characters.");
    return;
  }

  if (password !== confirmPassword) {
    setAuthError("Passwords do not match.");
    return;
  }

  setAuthBusy(true);

  const { error } = await supabase.auth.updateUser({
    password: password,
  });

  setAuthBusy(false);

  if (error) {
    setAuthError(error.message);
  } else {
    setAuthMessage("Password updated successfully!");
    setIsRecovery(false);
    setAuthMode("login");
    setPassword("");
    setConfirmPassword("");
    await supabase.auth.signOut();
  }
};
  // LOGOUT
  const handleLogout = async () => {
    if (!supabase) return;

    const { error } = await supabase.auth.signOut();

    if (error) {
      setAuthError(error.message);
    }
  };

  // ADD TASK
  const addTask = async () => {
    if (!supabase || !user || !title.trim()) return;

    const { data, error } = await supabase
      .from("tasks")
      .insert([
        {
          title: title.trim(),
          status,
          due_date: dueDate || null,
          priority: "medium",
          user_id: user.id,
        },
      ])
      .select()
      .single();

    if (error) {
      setTaskError(error.message);
      return;
    }

    if (data) {
      setTasks((prev) => [data as Task, ...prev]);
      setActivity((prev) => [
        `Added "${title}" • ${new Date().toLocaleTimeString()}`,
        ...prev,
      ]);
      setTitle("");
      setDueDate("");
      setTaskError("");
    }
  };

  // MOVE TASK
  const moveTask = async (t: Task, dir: number) => {
    if (!supabase || !user) return;

    const order = ["todo", "in_progress", "done"];
    const idx = order.indexOf(t.status);
    const next = order[Math.min(2, Math.max(0, idx + dir))];

    if (next === t.status) return;

    const { error } = await supabase
      .from("tasks")
      .update({ status: next })
      .eq("id", t.id)
      .eq("user_id", user.id);

    if (error) {
      setTaskError(error.message);
      return;
    }

    setTasks((prev) =>
      prev.map((x) =>
        x.id === t.id ? { ...x, status: next } : x
      )
    );

    setActivity((prev) => [
      `Moved "${t.title}" to ${next} • ${new Date().toLocaleTimeString()}`,
      ...prev,
    ]);
  };

  // DELETE TASK
  const deleteTask = async (t: Task) => {
    if (!supabase || !user) return;

    const { error } = await supabase
      .from("tasks")
      .delete()
      .eq("id", t.id)
      .eq("user_id", user.id);

    if (error) {
      setTaskError(error.message);
      return;
    }

    setTasks((prev) => prev.filter((x) => x.id !== t.id));

    setActivity((prev) => [
      `Deleted "${t.title}" • ${new Date().toLocaleTimeString()}`,
      ...prev,
    ]);
  };

  // LOADING
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF1E0] text-[#2B0620]">
        Loading your workspace...
      </div>
    );
  }

  // SUPABASE NOT CONFIGURED
  if (!supabase) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF1E0] p-5">
        Supabase is not configured. Please check your environment variables.
      </div>
    );
  }
// PASSWORD RECOVERY PAGE
if (isRecovery) {
  return (
    <div className="min-h-screen bg-[#FFF1E0] flex items-center justify-center p-5">
      <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-md">
        <h1 className="text-2xl font-extrabold text-[#2B0620] mb-2">
          Set New Password
        </h1>

        <p className="text-sm text-gray-500 mb-6">
          Enter your new password below.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleUpdatePassword();
          }}
          className="space-y-4"
        >
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="New Password"
            className="w-full bg-[#FFF7EC] rounded-xl px-4 py-3 border"
          />

          <input
            type="password"
            required
            minLength={6}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm New Password"
            className="w-full bg-[#FFF7EC] rounded-xl px-4 py-3 border"
          />

          {authError && (
            <p className="text-sm text-red-600">{authError}</p>
          )}

          <button
            type="submit"
            disabled={authBusy}
            className="w-full bg-[#E83A5F] text-white py-3 rounded-xl font-bold"
          >
            {authBusy ? "Please wait..." : "Update Password"}
          </button>
        </form>
      </div>
    </div>
  );
}
  // LOGIN / SIGNUP / FORGOT PASSWORD
  if (!user) {
    return (
      <div className="min-h-screen bg-[#FFF1E0] flex items-center justify-center p-5 font-sans">
        <div className="bg-white rounded-2xl shadow-lg border border-orange-100 p-8 w-full max-w-md">
          <div className="text-center mb-7">
            <div className="w-12 h-12 mx-auto bg-[#FF6B6B] rounded-xl flex items-center justify-center text-2xl">
              📋
            </div>

            <h1 className="text-2xl font-extrabold text-[#2B0620] mt-4">
              Kanban App
            </h1>

            <p className="text-sm text-gray-500 mt-2">
              Manage your work, your way.
            </p>
          </div>

          <div className="flex gap-2 mb-6">
            <button
              onClick={() => {
                setAuthMode("login");
                setAuthError("");
                setAuthMessage("");
              }}
              className={`flex-1 py-2.5 rounded-xl text-sm font-bold ${
                authMode === "login"
                  ? "bg-[#4A0E2E] text-white"
                  : "bg-[#FFF1E0] text-gray-600"
              }`}
            >
              Login
            </button>

            <button
              onClick={() => {
                setAuthMode("signup");
                setAuthError("");
                setAuthMessage("");
              }}
              className={`flex-1 py-2.5 rounded-xl text-sm font-bold ${
                authMode === "signup"
                  ? "bg-[#4A0E2E] text-white"
                  : "bg-[#FFF1E0] text-gray-600"
              }`}
            >
              Sign Up
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();

              if (authMode === "login") handleLogin();
              else if (authMode === "signup") handleSignup();
              else handleForgotPassword();
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>

              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="w-full bg-[#FFF7EC] rounded-xl px-4 py-3 text-sm outline-none border border-orange-100 focus:border-[#E83A5F]"
              />
            </div>

            {authMode !== "forgot" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Password
                </label>

                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full bg-[#FFF7EC] rounded-xl px-4 py-3 text-sm outline-none border border-orange-100 focus:border-[#E83A5F]"
                />
              </div>
            )}

            {authError && (
              <p className="text-sm text-red-600 bg-red-50 rounded-lg p-3">
                {authError}
              </p>
            )}

            {authMessage && (
              <p className="text-sm text-green-700 bg-green-50 rounded-lg p-3">
                {authMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="w-full bg-[#E83A5F] hover:bg-[#D12E52] disabled:opacity-60 text-white py-3 rounded-xl text-sm font-bold"
            >
              {authBusy
                ? "Please wait..."
                : authMode === "login"
                  ? "Login"
                  : authMode === "signup"
                    ? "Create Account"
                    : "Send Reset Link"}
            </button>
          </form>

          {authMode === "login" && (
            <button
              onClick={() => {
                setAuthMode("forgot");
                setAuthError("");
                setAuthMessage("");
              }}
              className="text-sm text-[#E83A5F] font-medium mt-5 w-full"
            >
              Forgot Password?
            </button>
          )}

          {authMode === "forgot" && (
            <button
              onClick={() => {
                setAuthMode("login");
                setAuthError("");
                setAuthMessage("");
              }}
              className="text-sm text-[#E83A5F] font-medium mt-5 w-full"
            >
              Back to Login
            </button>
          )}
        </div>
      </div>
    );
  }

  // DASHBOARD DATA
   const filtered = tasks.filter((t) =>
  t.title.toLowerCase().includes(search.toLowerCase())
);

console.log("SEARCH:", search, "FILTERED:", filtered);
  const todo = filtered.filter((t) => t.status === "todo");
  const inProgress = filtered.filter((t) => t.status === "in_progress");
  const done = filtered.filter((t) => t.status === "done");

  const percent = tasks.length
    ? Math.round(
        (tasks.filter((t) => t.status === "done").length / tasks.length) * 100
      )
    : 0;

  const showTodo = view === "all" || view === "todo";
  const showInProgress = view === "all" || view === "in_progress";
  const showDone = view === "all" || view === "done";

  const Card = ({
    t,
    badge,
    badgeClass,
  }: {
    t: Task;
    badge: string;
    badgeClass: string;
  }) => (
    <div className="bg-white rounded-xl p-3 shadow-sm border border-orange-100">
      <p className="font-medium text-[14px] text-gray-800">{t.title}</p>
      <p className="text-[11px] text-gray-400 mt-1">
        {t.due_date ? `📅 ${t.due_date}` : "No date"}
      </p>

      <div className="flex items-center justify-between mt-3">
        <span className={`text-[11px] px-2 py-1 rounded-full font-medium ${badgeClass}`}>
          {badge}
        </span>

        <div className="flex gap-1">
          <button onClick={() => moveTask(t, -1)} className="w-6 h-6 rounded-full bg-gray-100 text-xs">‹</button>
          <button onClick={() => moveTask(t, 1)} className="w-6 h-6 rounded-full bg-gray-100 text-xs">›</button>
          <button onClick={() => deleteTask(t)} className="w-6 h-6 rounded-full bg-gray-100 text-xs">🗑️</button>
        </div>
      </div>
    </div>
  );

  const Column = ({
    title,
    list,
    dot,
    badge,
    badgeClass,
  }: {
    title: string;
    list: Task[];
    dot: string;
    badge: string;
    badgeClass: string;
  }) => (
    <div className="bg-[#FFF7EC] rounded-2xl p-4 flex-1 border border-orange-100 shadow-sm min-h-[320px]">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-bold text-[15px] flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${dot}`}></span>
          {title}
        </h3>
        <span className="bg-amber-100 text-amber-700 text-xs w-6 h-6 flex items-center justify-center rounded-full font-bold">
          {list.length}
        </span>
      </div>

      <div className="space-y-3">
        {list.map((t) => (
          <Card key={t.id} t={t} badge={badge} badgeClass={badgeClass} />
        ))}

        {list.length === 0 && (
          <p className="text-xs text-gray-400 text-center py-8">No tasks</p>
        )}
      </div>
    </div>
  );

  // EXISTING DASHBOARD — DESIGN PRESERVED
  return (
    <div className="flex min-h-screen bg-[#FFF1E0] font-sans">
      <div className="w-[250px] shrink-0 bg-gradient-to-b from-[#4A0E2E] to-[#2B0620] text-white p-5 flex flex-col">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-[#FF6B6B] rounded-lg flex items-center justify-center text-sm">📋</div>
          <div>
            <h1 className="font-bold leading-none">Kanban App</h1>
            <p className="text-[11px] text-white/60">Workspace</p>
          </div>
        </div>

        <p className="text-[11px] tracking-widest text-white/50 mt-7 mb-2">VIEWS</p>

        <div className="space-y-1">
          <button onClick={() => setView("all")} className={`w-full flex justify-between items-center px-3 py-2.5 rounded-xl text-sm ${view === "all" ? "bg-[#FF5A5A]/30 border border-[#FF5A5A]/50" : "hover:bg-white/10"}`}>
            <span>📄 All Columns</span>
            <span className="bg-amber-200 text-black text-xs w-5 h-5 flex items-center justify-center rounded-full font-bold">{tasks.length}</span>
          </button>

          <button onClick={() => setView("todo")} className={`w-full flex justify-between items-center px-3 py-2.5 rounded-xl text-sm ${view === "todo" ? "bg-white/15" : "hover:bg-white/10"}`}>
            <span>🕐 To Do</span>
            <span className="bg-white/20 text-xs w-5 h-5 flex items-center justify-center rounded-full">{todo.length}</span>
          </button>

          <button onClick={() => setView("in_progress")} className={`w-full flex justify-between items-center px-3 py-2.5 rounded-xl text-sm ${view === "in_progress" ? "bg-white/15" : "hover:bg-white/10"}`}>
            <span>⚡ In Progress</span>
            <span className="bg-white/20 text-xs w-5 h-5 flex items-center justify-center rounded-full">{inProgress.length}</span>
          </button>

          <button onClick={() => setView("done")} className={`w-full flex justify-between items-center px-3 py-2.5 rounded-xl text-sm ${view === "done" ? "bg-white/15" : "hover:bg-white/10"}`}>
            <span>✅ Completed</span>
            <span className="bg-white/20 text-xs w-5 h-5 flex items-center justify-center rounded-full">{done.length}</span>
          </button>
        </div>

        <p className="text-[11px] tracking-widest text-white/50 mt-6 mb-2">INSIGHTS</p>

        <button onClick={() => setShowActivity(!showActivity)} className="w-full flex justify-between items-center px-3 py-2.5 rounded-xl text-sm hover:bg-white/10">
          <span>🕐 Activity History</span>
          <span className="bg-white/20 text-xs w-5 h-5 flex items-center justify-center rounded-full">{activity.length}</span>
        </button>

        {showActivity && (
          <div className="bg-black/20 rounded-xl p-3 mt-2 text-[11px] space-y-2 max-h-[120px] overflow-auto">
            {activity.map((a, i) => (
              <p key={i} className="text-white/80">• {a}</p>
            ))}
          </div>
        )}

        <div className="mt-6 bg-black/20 rounded-xl p-3">
          <div className="flex justify-between text-xs">
            <span>Completion</span>
            <span className="font-bold">{percent}%</span>
          </div>
          <div className="bg-white/20 h-2 rounded-full mt-2 overflow-hidden">
            <div className="bg-gradient-to-r from-orange-400 to-pink-500 h-full transition-all" style={{ width: `${percent}%` }} />
          </div>
          <p className="text-[11px] text-white/60 mt-2">
            {done.length} of {tasks.length} tasks completed
          </p>
        </div>

        <div className="mt-auto bg-white/5 rounded-xl p-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-[#FF6B6B] rounded-full flex items-center justify-center font-bold">
              {(user.email?.[0] || "U").toUpperCase()}
            </div>
            <div className="overflow-hidden">
              <p className="text-[11px] text-white/60">Signed in</p>
              <p className="text-xs truncate">{user.email}</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full mt-3 bg-white/10 hover:bg-white/20 rounded-lg py-2 text-xs font-semibold"
          >
            Log Out
          </button>
        </div>
      </div>

      <div className="flex-1 p-6 md:p-8">
        <div className="flex justify-between items-start flex-wrap gap-4">
          <div>
            <h2 className="text-[28px] font-extrabold text-[#2B0620] leading-none">My Kanban Board</h2>
            <p className="text-sm text-gray-500 mt-2">
              Drag and drop cards or use quick arrows to keep everything moving.
            </p>
          </div>

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="🔍 Search tasks..."
            className="bg-white border border-orange-100 rounded-xl px-4 py-2.5 text-sm w-[260px] outline-none shadow-sm"
          />
        </div>

        {taskError && (
          <p className="mt-4 bg-red-50 text-red-700 rounded-xl p-3 text-sm">
            {taskError}
          </p>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-orange-100 flex gap-3 items-center">
            <span className="bg-purple-100 w-9 h-9 rounded-lg flex items-center justify-center">✅</span>
            <div><p className="font-extrabold text-lg leading-none">{tasks.length}</p><p className="text-xs text-gray-500 mt-1">Total Tasks</p></div>
          </div>

          <div className="bg-white rounded-2xl p-4 shadow-sm border border-orange-100 flex gap-3 items-center">
            <span className="bg-orange-100 w-9 h-9 rounded-lg flex items-center justify-center">🕐</span>
            <div><p className="font-extrabold text-lg leading-none">{todo.length}</p><p className="text-xs text-gray-500 mt-1">To Do</p></div>
          </div>

          <div className="bg-white rounded-2xl p-4 shadow-sm border border-orange-100 flex gap-3 items-center">
            <span className="bg-amber-100 w-9 h-9 rounded-lg flex items-center justify-center">⚡</span>
            <div><p className="font-extrabold text-lg leading-none">{inProgress.length}</p><p className="text-xs text-gray-500 mt-1">In Progress</p></div>
          </div>

          <div className="bg-white rounded-2xl p-4 shadow-sm border border-orange-100 flex gap-3 items-center">
            <span className="bg-pink-100 w-9 h-9 rounded-lg flex items-center justify-center">✅</span>
            <div><p className="font-extrabold text-lg leading-none">{done.length}</p><p className="text-xs text-gray-500 mt-1">Completed</p></div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-3 mt-5 shadow-sm border border-orange-100 flex gap-2 flex-wrap">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Write a new task..."
            className="flex-1 min-w-[180px] bg-[#FFF7EC] rounded-xl px-4 py-2.5 text-sm outline-none"
          />

          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="bg-[#FFF7EC] rounded-xl px-3 py-2.5 text-sm"
          />

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="bg-[#FFF7EC] rounded-xl px-3 py-2.5 text-sm"
          >
            <option value="todo">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="done">Completed</option>
          </select>

          <button
            onClick={addTask}
            className="bg-[#E83A5F] hover:bg-[#D12E52] text-white px-5 py-2.5 rounded-xl text-sm font-bold"
          >
            + Add Task
          </button>
        </div>

        <div className="flex gap-4 mt-5 flex-col lg:flex-row">
          {showTodo && <Column title="To Do" list={todo} dot="bg-orange-400" badge="Up Next" badgeClass="bg-orange-100 text-orange-700" />}
          {showInProgress && <Column title="In Progress" list={inProgress} dot="bg-amber-400" badge="Active" badgeClass="bg-amber-100 text-amber-700" />}
          {showDone && <Column title="Completed" list={done} dot="bg-purple-100 text-purple-700" badge="Completed" badgeClass="bg-purple-100 text-purple-700" />}
        </div>
      </div>
    </div>
  );
}