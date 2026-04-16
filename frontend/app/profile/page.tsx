"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { authCheck } from "../../utils/authCheck";
import toast from "react-hot-toast";
import Nav from "../components/Nav";
import { UserData } from "../types/Types";
import EditProfileModal from "../components/modals/EditProfileModal";

export default function DashboardPage() {
  const [userInfo, setUserInfo] = useState<UserData | null>(null);
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const router = useRouter();

  const fetchUserInfo = async () => {
    try{
      const res = await fetch("http://localhost:8000/users/me", {
        credentials: "include",
      });
      const data: UserData = await res.json();
      setUserInfo(data);
    } catch (e) {
      console.log("Error: ", e);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        await authCheck();
        setAuthorized(true);
      } catch (e) {
        // Not authenticated
        console.log(e);
        router.push("/");
      }
    })();

    (async () => {
      await fetchUserInfo();
    })();
  }, [router]);

  if (!authorized) {
    return null;
  }

  async function handleLogOut(): Promise<void> {
    // close the menu
    try {
      // log out logic
      const resp = await fetch("http://localhost:8000/logout", {
        method: "POST",
        credentials: "include",
      });
      toast.promise(
        Promise.resolve(resp),
        {
          loading: "Logging out...",
          success: "Logout successful!",
          error: (err: Error) => `Logout failed: ${err.message}`,
        },
        {
          duration: 3000,
        },
      );

      console.log("logged out");
    } catch (error) {
      console.error("Error:", error);
    }
    // redirect to login page
    router.push("/");
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-primary)" }}>
      <Nav />
      <main
        style={{
          maxWidth: "720px",
          margin: "0 auto",
          padding: "80px 2rem 3rem",
        }}
      >
        {/* Header */}
        <div className="animate-fade-up" style={{ marginBottom: "2.5rem" }}>
          <p
            style={{
              color: "var(--text-muted)",
              fontSize: "0.875rem",
              marginBottom: "0.25rem",
            }}
          >
            Account
          </p>
          <h1 style={{ fontSize: "2.2rem", fontWeight: 700, lineHeight: 1.1 }}>
            {`${userInfo?.user.name}`}&apos;s Profile
          </h1>
        </div>

        {/* Details card */}
        <div
          className="animate-fade-up delay-2"
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-lg)",
            padding: "2rem",
            boxShadow: "var(--shadow-sm)",
            marginBottom: "1.5rem",
          }}
        >
          <h2
            style={{
              fontSize: "1.1rem",
              fontWeight: 700,
              marginBottom: "1.25rem",
            }}
          >
            Details
          </h2>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "1rem",
            }}
          >
            {/* Detail rows */}
            {[
              { label: "Name", value: `${userInfo?.user.name}` },
              { label: "Email", value: `${userInfo?.user.email}` },
              {
                label: "Experience Level",
                value: `${userInfo?.experience_level}`,
              },
            ].map((item) => (
              <div
                key={item.label}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "0.85rem 1rem",
                  background: "var(--bg-secondary)",
                  borderRadius: "10px",
                }}
              >
                <span
                  style={{
                    color: "var(--text-muted)",
                    fontSize: "0.85rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  {item.label}
                </span>
                <span
                  style={{
                    fontWeight: 600,
                    color: "var(--text-primary)",
                  }}
                >
                  {item.value}
                </span>
              </div>
            ))}
            <EditProfileModal onSave={fetchUserInfo}/>
          </div>
        </div>

        {/* Actions card */}
        <div
          className="animate-fade-up delay-3"
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-lg)",
            padding: "2rem",
            boxShadow: "var(--shadow-sm)",
          }}
        >
          <h2
            style={{
              fontSize: "1.1rem",
              fontWeight: 700,
              marginBottom: "1.25rem",
            }}
          >
            Actions
          </h2>
          <div style={{ display: "flex", gap: "1rem" }}>
            <button
              style={{
                padding: "0.7rem 1.5rem",
                background: "transparent",
                color: "var(--accent-red)",
                border: "1px solid var(--accent-red)",
                borderRadius: "var(--radius)",
                fontWeight: 600,
                fontSize: "0.9rem",
                cursor: "pointer",
                transition: "background 0.15s, color 0.15s",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "var(--accent-red)";
                e.currentTarget.style.color = "#fff";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "transparent";
                e.currentTarget.style.color = "var(--accent-red)";
              }}
              onClick={handleLogOut}
            >
              Log Out
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
