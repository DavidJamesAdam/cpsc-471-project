"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import ExperienceDropdown from "./components/ExperienceDropdown";
import { TypesOfExperience, ExperienceLevel } from "./types/Types";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    lvl_of_experience: TypesOfExperience[0],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    setError("");
    if (!form.email || !form.password) {
      setError("Please fill in all fields.");
      return;
    }
    if (mode === "signup" && !form.name) {
      setError("Please enter your name.");
      return;
    }
    setLoading(true);
    try {
      const formData = new FormData();
      // formData.append("username", form.email.toLowerCase());
      formData.append("username", form.email.toLowerCase());
      formData.append("password", form.password);

      const apiBase = (
        process.env.NEXT_PUBLIC_LOCAL_HOST || "http://localhost:8000/"
      ).replace(/\/?$/, "/");

      if (mode === "signup") {
        const registerRes = await fetch(`${apiBase}users/register/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            user: {
              name: form.name,
              email: form.email,
              password: form.password,
            },
            experience_level: form.lvl_of_experience,
          }),
        });

        if (!registerRes.ok) {
          let message = "Could not create account.";
          try {
            const body = await registerRes.json();
            if (body?.detail) {
              message =
                typeof body.detail === "string"
                  ? body.detail
                  : JSON.stringify(body.detail);
            }
          } catch {
            // Keep generic message if the backend response is not JSON.
          }
          setError(message);
          toast.error(message);
          return;
        }
      }

      const res = await fetch(`${apiBase}login/`, {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (res.ok) {
        toast.success(
          mode === "signup" ? "Account created!" : "Successfully logged in!",
        );
        router.push("/dashboard");
      } else {
        const message = "Invalid username or password.";
        setError(message);
        toast.error(message);
      }
    } catch (e) {
      console.log(e);
      const message =
        "Cannot reach the backend. Make sure it is running on port 8000.";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        background: "var(--bg-primary)",
      }}
    >
      {/* Left panel — decorative */}
      <div
        style={{
          flex: "0 0 48%",
          background: "var(--accent-green)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "4rem",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Decorative circles */}
        {[...Array(5)].map((_, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              width: `${120 + i * 80}px`,
              height: `${120 + i * 80}px`,
              borderRadius: "50%",
              border: "1px solid rgba(255,255,255,0.12)",
              top: `${30 - i * 15}%`,
              left: `${-10 + i * 5}%`,
              pointerEvents: "none",
            }}
          />
        ))}
        <div
          className="animate-fade-up"
          style={{ position: "relative", zIndex: 1 }}
        >
          <div
            style={{
              fontFamily: "'Playfair Display', serif",
              fontSize: "3.5rem",
              fontWeight: 700,
              lineHeight: 1.1,
              color: "#fff",
              marginBottom: "1.5rem",
            }}
          >
            Cook smarter,
            <br />
            shop easier.
          </div>
          <p
            style={{
              color: "rgba(255,255,255,0.72)",
              fontSize: "1.05rem",
              lineHeight: 1.7,
              maxWidth: "380px",
            }}
          >
            Pantry keeps your recipes and ingredients in sync, so you always
            know what to buy and what you already have.
          </p>
          <div
            style={{
              marginTop: "3rem",
              display: "flex",
              flexDirection: "column",
              gap: "1rem",
            }}
          >
            {[
              "Create & manage recipes",
              "Track your ingredient inventory",
              "Auto-generate grocery lists",
            ].map((f, i) => (
              <div
                key={i}
                className={`animate-fade-up delay-${i + 2}`}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.75rem",
                }}
              >
                <div
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: "50%",
                    background: "rgba(255,255,255,0.2)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "0.7rem",
                    color: "#fff",
                  }}
                >
                  ✓
                </div>
                <span
                  style={{
                    color: "rgba(255,255,255,0.85)",
                    fontSize: "0.95rem",
                  }}
                >
                  {f}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel — form */}
      <div
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "2rem",
        }}
      >
        <div
          className="animate-scale-in"
          style={{ width: "100%", maxWidth: "400px" }}
        >
          <div style={{ marginBottom: "2.5rem" }}>
            <div
              style={{
                fontFamily: "'Playfair Display', serif",
                fontSize: "1rem",
                fontWeight: 700,
                color: "var(--accent-green)",
                marginBottom: "1.5rem",
              }}
            >
              Pantry
            </div>
            <h1
              style={{
                fontSize: "1.9rem",
                fontWeight: 700,
                marginBottom: "0.5rem",
                lineHeight: 1.2,
              }}
            >
              {mode === "login" ? "Welcome back" : "Create account"}
            </h1>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>
              {mode === "login"
                ? "Sign in to your Pantry account"
                : "Start managing your recipes and groceries"}
            </p>
          </div>

          <div
            style={{ display: "flex", flexDirection: "column", gap: "1rem" }}
          >
            {mode === "signup" && (
              <div>
                <label
                  style={{
                    fontSize: "0.8rem",
                    fontWeight: 600,
                    color: "var(--text-secondary)",
                    display: "block",
                    marginBottom: "0.4rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  Name
                </label>
                <input
                  type="text"
                  placeholder="Your full name"
                  value={form.name}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, name: e.target.value }))
                  }
                  style={inputStyle}
                  onFocus={(e) =>
                    (e.target.style.borderColor = "var(--accent-green)")
                  }
                  onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
                />
              </div>
            )}
            <div>
              <label
                style={{
                  fontSize: "0.8rem",
                  fontWeight: 600,
                  color: "var(--text-secondary)",
                  display: "block",
                  marginBottom: "0.4rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                Email
              </label>
              <input
                type="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) =>
                  setForm((f) => ({ ...f, email: e.target.value }))
                }
                style={inputStyle}
                onFocus={(e) =>
                  (e.target.style.borderColor = "var(--accent-green)")
                }
                onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
              />
            </div>
            <div>
              <label
                style={{
                  fontSize: "0.8rem",
                  fontWeight: 600,
                  color: "var(--text-secondary)",
                  display: "block",
                  marginBottom: "0.4rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                Password
              </label>
              <input
                type="password"
                placeholder="••••••••"
                value={form.password}
                onChange={(e) =>
                  setForm((f) => ({ ...f, password: e.target.value }))
                }
                style={inputStyle}
                onFocus={(e) =>
                  (e.target.style.borderColor = "var(--accent-green)")
                }
                onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
                onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
              />
            </div>
            {mode === "signup" && (
              <div>
                <label
                  style={{
                    fontSize: "0.8rem",
                    fontWeight: 600,
                    color: "var(--text-secondary)",
                    display: "block",
                    marginBottom: "0.4rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  Level of Cooking Experience
                </label>
                <ExperienceDropdown
                  value={form.lvl_of_experience as ExperienceLevel}
                  onChange={(val) =>
                    setForm((f) => ({ ...f, lvl_of_experience: val }))
                  }
                />
              </div>
            )}

            {error && (
              <div
                style={{
                  background: "#fef2f0",
                  border: "1px solid #f4c4bc",
                  borderRadius: "8px",
                  padding: "0.75rem 1rem",
                  color: "var(--accent-red)",
                  fontSize: "0.875rem",
                }}
              >
                {error}
              </div>
            )}

            <button
              onClick={handleSubmit}
              disabled={loading}
              style={{
                marginTop: "0.5rem",
                background: loading
                  ? "var(--text-muted)"
                  : "var(--accent-green)",
                color: "#fff",
                border: "none",
                borderRadius: "10px",
                padding: "0.85rem 1.5rem",
                fontSize: "0.95rem",
                fontWeight: 600,
                cursor: loading ? "not-allowed" : "pointer",
                transition: "all 0.15s ease",
                fontFamily: "'DM Sans', sans-serif",
              }}
              onMouseEnter={(e) =>
                !loading &&
                ((e.target as HTMLButtonElement).style.background =
                  "var(--accent-green-light)")
              }
              onMouseLeave={(e) =>
                !loading &&
                ((e.target as HTMLButtonElement).style.background =
                  "var(--accent-green)")
              }
            >
              {loading
                ? "Please wait…"
                : mode === "login"
                  ? "Sign In"
                  : "Create Account"}
            </button>
          </div>

          <div
            style={{
              marginTop: "1.5rem",
              textAlign: "center",
              fontSize: "0.875rem",
              color: "var(--text-secondary)",
            }}
          >
            {mode === "login"
              ? "Don't have an account? "
              : "Already have an account? "}
            <button
              onClick={() => setMode(mode === "login" ? "signup" : "login")}
              style={{
                background: "none",
                border: "none",
                color: "var(--accent-green)",
                fontWeight: 600,
                cursor: "pointer",
                fontSize: "0.875rem",
                fontFamily: "'DM Sans', sans-serif",
              }}
            >
              {mode === "login" ? "Sign up" : "Sign in"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "0.75rem 1rem",
  border: "1.5px solid var(--border)",
  borderRadius: "10px",
  background: "var(--bg-card)",
  color: "var(--text-primary)",
  fontSize: "0.95rem",
  fontFamily: "'DM Sans', sans-serif",
  outline: "none",
  transition: "border-color 0.15s ease",
};
