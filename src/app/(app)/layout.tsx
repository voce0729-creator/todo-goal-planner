import Link from "next/link";
import { SignOutButton } from "@/features/auth/sign-out-button";
import { getWeekStart } from "@/lib/week";
import { requireUser } from "@/server/auth";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  const links = [
    { href: "/", label: "대시보드" },
    { href: `/week/${getWeekStart(new Date())}`, label: "주간 계획" },
    { href: "/goals", label: "1년 목표" },
  ];
  return (
    <>
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 text-sm">
          <nav className="flex gap-5 font-medium" aria-label="주 메뉴">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className="hover:text-teal-800">
                {link.label}
              </Link>
            ))}
          </nav>
          <span className="ml-auto hidden max-w-40 truncate text-stone-500 sm:inline">{user.name}</span>
          <div className="ml-auto sm:ml-0">
            <SignOutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </>
  );
}
