"use client";

import { loadPage } from "@/lib/load-page";
import { authClient } from "./auth-client";

export function SignOutButton() {
  return (
    <button
      className="btn-text"
      onClick={async () => {
        await authClient.signOut();
        loadPage("/login");
      }}
    >
      로그아웃
    </button>
  );
}
