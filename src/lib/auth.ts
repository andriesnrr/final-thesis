"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { user as userStore } from "@/lib/api";

// Role → redirect map
const ROLE_HOME: Record<string, string> = {
  admin: "/admin",
  dosen: "/lecturer",
  mahasiswa: "/student",
};

/**
 * Redirect to login if no token.
 * Redirect to role home if role not in allowedRoles.
 */
export function useAuthGuard(allowedRoles?: string[]) {
  const router = useRouter();
  useEffect(() => {
    const jwt = localStorage.getItem("jwt");
    if (!jwt) { router.replace("/login"); return; }
    const u = userStore.get();
    if (!u) { router.replace("/login"); return; }
    if (allowedRoles && !allowedRoles.includes(u.role)) {
      router.replace(ROLE_HOME[u.role] || "/login");
    }
  }, [router, allowedRoles]);
  return userStore.get();
}

/** Redirect to role home if already logged in (for login page). */
export function useRedirectIfLoggedIn() {
  const router = useRouter();
  useEffect(() => {
    const jwt = localStorage.getItem("jwt");
    const u = userStore.get();
    if (jwt && u) router.replace(ROLE_HOME[u.role] || "/");
  }, [router]);
}

export function logout(router: ReturnType<typeof useRouter>) {
  localStorage.removeItem("jwt");
  localStorage.removeItem("user");
  router.replace("/login");
}
