"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import BasicMenu from "./DropdownMenu";
import { UserData } from "../types/Types";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: "⊞" },
  { href: "/recipes", label: "Recipes", icon: "✦" },
  { href: "/inventory", label: "Inventory", icon: "⊟" },
  { href: "/grocery", label: "Grocery", icon: "⊙" },
  { href: "/admin", label: "Admin", icon: "⊛" },
];

export default function Nav() {
  const pathname = usePathname();
  const [userInfo, setUserInfo] = useState<UserData | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("http://localhost:8000/users/me", {
          credentials: "include",
        });
        const data: UserData = await res.json();
        setUserInfo(data);
      } catch (e) {
        console.log(e);
      }
    })();
  }, []);

  const visibleNavItems = navItems.filter(
    (item) => item.href !== "/admin" || userInfo?.permissions === "all"
  );
  return (
    <nav
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        background: "rgba(250,247,242,0.92)",
        backdropFilter: "blur(12px)",
        borderBottom: "1px solid var(--border)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 2rem",
        height: "60px",
      }}
    >
      <Link
        href="/dashboard"
        style={{
          fontFamily: "'Playfair Display', serif",
          fontSize: "1.25rem",
          fontWeight: 700,
          color: "var(--accent-green)",
          textDecoration: "none",
          letterSpacing: "-0.02em",
        }}
      >
        Pantry
      </Link>

      <div style={{ display: "flex", gap: "0.25rem", flexWrap: "wrap", opacity: userInfo ? 1 : 0, transition: "opacity 0.15s ease" }}>
        {visibleNavItems.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.4rem",
                padding: "0.4rem 0.9rem",
                borderRadius: "8px",
                fontSize: "0.875rem",
                fontWeight: 500,
                textDecoration: "none",
                background: active ? "var(--accent-green)" : "transparent",
                color: active ? "#fff" : "var(--text-secondary)",
                transition: "all 0.15s ease",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "var(--accent-green-light)";
                e.currentTarget.style.color = "#fff";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = active
                  ? "var(--accent-green)"
                  : "transparent";
                e.currentTarget.style.color = active
                  ? "#fff"
                  : "var(--text-secondary)";
              }}
            >
              <span style={{ fontSize: "0.75rem" }}>{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
        <div>
          <BasicMenu />
        </div>
      </div>
    </nav>
  );
}
