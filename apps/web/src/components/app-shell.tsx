"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  BookOpen,
  ChevronDown,
  Grid2X2,
  ArrowLeft,
  Home,
  Library,
  Settings,
  Sparkles,
  Users,
} from "lucide-react";

const navItems = [
  { label: "Home", href: "/", icon: Home },
  { label: "My Groups", href: "/", icon: Users },
  { label: "Assignments", href: "/", icon: BookOpen },
  { label: "AI Teacher's Toolkit", href: "/create", icon: Sparkles },
  { label: "My Library", href: "/", icon: Library },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  function isActive(href: string, label?: string) {
    if (label === "Assignments") return pathname === "/" || pathname.startsWith("/assignments");
    if (href === "/create") return pathname === "/create";
    return pathname === href;
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link href="/" className="brand">
          <span className="brand-mark">V</span>
          <span>VedaAI</span>
        </Link>

        <Link href="/create" className="primary-btn">
          <Sparkles size={14} />
          Create Assignment
        </Link>

        <nav className="nav" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                href={item.href}
                className={isActive(item.href, item.label) ? "active" : ""}
                key={item.label}
              >
                <Icon size={14} />
                {item.label}
                {/* {item.count ? <span className="pill-count">{item.count}</span> : null} */}
              </Link>
            );
          })}
        </nav>

        <nav className="nav nav-bottom" aria-label="Account navigation">
          <Link href="/">
            <Settings size={14} />
            Settings
          </Link>
        </nav>

        <div className="school-card">
          <div className="avatar">JD</div>
          <div>
            <strong className="school-name">Delhi Public School</strong>
            <div className="muted">Bokaro Steel City</div>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="top-left">
            <button className="icon-btn" aria-label="Back" type="button" onClick={() => router.back()}>
              <ArrowLeft size={14} />
            </button>
            <Grid2X2 size={13} />
            <span>Assignment</span>
          </div>
          <div className="top-user">
            <span className="bell-wrap">
              <Bell size={15} />
              <span className="notification-dot" />
            </span>
            <span className="avatar user-avatar">JD</span>
            <strong>John Doe</strong>
            <ChevronDown size={14} />
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}
