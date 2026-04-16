export async function authCheck() {
  const apiBase = process.env.NEXT_PUBLIC_LOCAL_HOST || "http://localhost:8000/";
  const res = await fetch(`${apiBase.replace(/\/?$/, "/")}auth/check`, {
    credentials: "include",
  });
  if (!res.ok) {
    throw new Error("Not authenticated");
  }

  return res.json();
}
