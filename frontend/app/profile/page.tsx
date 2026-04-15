"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { authCheck } from "../../utils/authCheck";
import Nav from "../components/Nav";

export default function DashboardPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState<boolean | null>(null);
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
  }, [router]);

  if (!authorized) {
    return null;
  }
  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-primary)" }}>
      <Nav />
      <main></main>
    </div>
  );
}
