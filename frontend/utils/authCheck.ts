export async function authCheck() {
  const local_host = process.env.NEXT_PUBLIC_LOCAL_HOST;

  const res = await fetch(`${local_host}auth/check`, {
    credentials: "include",
  });
  if (!res.ok) {
    throw new Error("Not authenticated");
  }

  return res.json();
}
