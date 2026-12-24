"use client";

import { signOut } from "next-auth/react";
import { usePathname } from "next/navigation";

export function LogoutButton() {
  const path = usePathname();
  if (path === "/login") return null;
  return <button className="text-sm hover:text-primary" onClick={() => signOut({ redirectTo: "/login" })}>Sign out</button>;
}
