import { useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "../lib/supabase";
import "./LoginPage.css";

type AuthMode = "login" | "signup";

interface LoginPageProps {
  onAuthSuccess: (session: Session) => void;
}

export default function LoginPage({ onAuthSuccess }: LoginPageProps) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const isLogin = mode === "login";

  const selectMode = (nextMode: AuthMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setError(null);
    setMessage(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError("Please enter both your email address and password.");
      return;
    }

    if (!isLogin && password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    if (!supabase) {
      setError(
        "Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file and restart the dev server."
      );
      return;
    }

    setLoading(true);
    try {
      if (isLogin) {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (signInError) {
          setError(signInError.message);
          return;
        }
        if (data.session) {
          onAuthSuccess(data.session);
        } else {
          setError("Could not start a session. Please try logging in again.");
        }
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
        });
        if (signUpError) {
          setError(signUpError.message);
          return;
        }

        if (data.session) {
          onAuthSuccess(data.session);
          return;
        }

        if (data.user && data.user.identities && data.user.identities.length === 0) {
          setError("An account with this email already exists. Please log in instead.");
          setMode("login");
          return;
        }

        // Try immediate sign-in in case Supabase allows it without email verification
        const { data: signInData, error: signInError } =
          await supabase.auth.signInWithPassword({
            email: trimmedEmail,
            password,
          });

        if (signInData?.session) {
          onAuthSuccess(signInData.session);
          return;
        }

        if (signInError && /confirm/i.test(signInError.message)) {
          setMessage(
            "Account created! Supabase requires email confirmation before signing in. Confirm the link in your inbox, or turn off 'Confirm email' in Supabase Dashboard → Authentication → Providers → Email for instant redirect after Sign Up."
          );
        } else {
          setMessage(
            "Account created! Please check your email inbox to confirm your account, then log in to open your Dashboard."
          );
        }
        setPassword("");
        setMode("login");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-card">
        {/* Left Deep Plum Gradient Panel */}
        <section className="auth-brand-panel" aria-label="Kanban App branding">
          <div className="auth-brand-grid" aria-hidden="true" />
          <div className="auth-orb auth-orb-1" aria-hidden="true" />
          <div className="auth-orb auth-orb-2" aria-hidden="true" />

          <div className="auth-logo-row">
            <div className="auth-logo-mark" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <rect x="3" y="4" width="5" height="16" rx="1.8" fill="#FFEBB8" />
                <rect x="9.5" y="4" width="5" height="11" rx="1.8" fill="#EA9D9D" />
                <rect x="16" y="4" width="5" height="14" rx="1.8" fill="#FFFFFF" />
              </svg>
            </div>
            <span className="auth-logo-text">Kanban App</span>
          </div>

          <div className="auth-brand-copy">
            <div className="auth-brand-badge">
              <span className="auth-badge-dot" aria-hidden="true" />
              Calm &amp; Focused Workflow
            </div>
            <h1 className="auth-hero-title">Your Next Big Idea Starts Here</h1>
            <p className="auth-hero-subtitle">
              Organize tasks effortlessly across To Do, In Progress, and
              Completed in a workspace designed to keep your momentum flowing.
            </p>
          </div>

          <div className="auth-preview" aria-hidden="true">
            <div className="auth-preview-col">
              <div className="auth-preview-col-head">
                <span className="auth-preview-dot todo" />
                To Do
              </div>
              <div className="auth-preview-task">
                <div className="auth-preview-line strong" />
                <div className="auth-preview-line short" />
              </div>
              <div className="auth-preview-task">
                <div className="auth-preview-line mid" />
                <div className="auth-preview-line" />
              </div>
            </div>

            <div className="auth-preview-col">
              <div className="auth-preview-col-head">
                <span className="auth-preview-dot doing" />
                Doing
              </div>
              <div className="auth-preview-task">
                <div className="auth-preview-line strong" />
                <div className="auth-preview-line mid" />
              </div>
            </div>

            <div className="auth-preview-col">
              <div className="auth-preview-col-head">
                <span className="auth-preview-dot done" />
                Done
              </div>
              <div className="auth-preview-task">
                <div className="auth-preview-line strong" />
                <div className="auth-preview-line short" />
              </div>
              <div className="auth-preview-task">
                <div className="auth-preview-line mid" />
              </div>
            </div>
          </div>
        </section>

        {/* Right Crisp White Form Panel */}
        <section
          className="auth-form-panel"
          aria-label={isLogin ? "Login form" : "Sign up form"}
        >
          <div className="auth-form-inner">
            <div className="auth-mode-tabs" role="tablist" aria-label="Authentication mode">
              <span
                className={`auth-mode-indicator ${isLogin ? "login" : "signup"}`}
                aria-hidden="true"
              />
              <button
                type="button"
                role="tab"
                aria-selected={isLogin}
                className={`auth-mode-tab ${isLogin ? "active" : ""}`}
                onClick={() => selectMode("login")}
              >
                Login
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={!isLogin}
                className={`auth-mode-tab ${!isLogin ? "active" : ""}`}
                onClick={() => selectMode("signup")}
              >
                Sign Up
              </button>
            </div>

            <div key={mode} className="auth-form-stage">
              <header className="auth-form-header">
                <h2 className="auth-form-title">
                  {isLogin ? "Welcome Back" : "Create Account"}
                </h2>
                <p className="auth-form-subtitle">
                  {isLogin
                    ? "Sign in to pick up right where you left off."
                    : "Start organizing your goals in just a few seconds."}
                </p>
              </header>

              {!isSupabaseConfigured && (
                <div className="auth-alert auth-alert-info" role="status">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <path d="M12 16v-4" />
                    <path d="M12 8h.01" />
                  </svg>
                  <span>
                    Connect Supabase by adding <code>VITE_SUPABASE_URL</code> and{" "}
                    <code>VITE_SUPABASE_ANON_KEY</code> to your <code>.env</code>{" "}
                    file.
                  </span>
                </div>
              )}

              {error && (
                <div className="auth-alert auth-alert-error" role="alert">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <path d="M12 8v4" />
                    <path d="M12 16h.01" />
                  </svg>
                  <span>{error}</span>
                </div>
              )}

              {message && (
                <div className="auth-alert auth-alert-success" role="status">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <path d="m9 11 3 3L22 4" />
                  </svg>
                  <span>{message}</span>
                </div>
              )}

              <form className="auth-form" onSubmit={handleSubmit} noValidate>
                <div className="auth-field">
                  <label className="auth-label" htmlFor="auth-email">
                    Email
                  </label>
                  <div className="auth-input-wrap">
                    <span className="auth-input-icon" aria-hidden="true">
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <rect x="2" y="4" width="20" height="16" rx="2" />
                        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                      </svg>
                    </span>
                    <input
                      id="auth-email"
                      className="auth-input"
                      type="email"
                      name="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="auth-field">
                  <label className="auth-label" htmlFor="auth-password">
                    Password
                  </label>
                  <div className="auth-input-wrap">
                    <span className="auth-input-icon" aria-hidden="true">
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <rect x="3" y="11" width="18" height="11" rx="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                      </svg>
                    </span>
                    <input
                      id="auth-password"
                      className="auth-input has-toggle"
                      type={showPassword ? "text" : "password"}
                      name="password"
                      autoComplete={isLogin ? "current-password" : "new-password"}
                      placeholder={
                        isLogin
                          ? "Enter your password"
                          : "Create a password (min 6 chars)"
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className="auth-password-toggle"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? (
                        <svg
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                          <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                          <path d="m1 1 22 22" />
                        </svg>
                      ) : (
                        <svg
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="auth-submit-btn"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className="auth-spinner" aria-hidden="true" />
                      {isLogin ? "Signing in..." : "Creating account..."}
                    </>
                  ) : (
                    <>
                      {isLogin ? "Login" : "Sign Up"}
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M5 12h14" />
                        <path d="m12 5 7 7-7 7" />
                      </svg>
                    </>
                  )}
                </button>
              </form>

              <p className="auth-switch-row">
                {isLogin
                  ? "Don't have an account?"
                  : "Already have an account?"}
                <button
                  type="button"
                  className="auth-switch-btn"
                  onClick={() => selectMode(isLogin ? "signup" : "login")}
                >
                  {isLogin ? "Sign Up" : "Login"}
                </button>
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
