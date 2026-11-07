"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { useAuth } from "@/context/AuthContext";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5 shrink-0"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const NAV_ITEMS = [
  {
    href: "/dashboard",
    label: "Dashboard",
    exact: true,
    icon: (
      <Icon>
        <rect x="3" y="3" width="7" height="9" rx="1.5" />
        <rect x="14" y="3" width="7" height="5" rx="1.5" />
        <rect x="14" y="12" width="7" height="9" rx="1.5" />
        <rect x="3" y="16" width="7" height="5" rx="1.5" />
      </Icon>
    ),
  },
  {
    href: "/dashboard/categories",
    label: "Categories",
    exact: false,
    icon: (
      <Icon>
        <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      </Icon>
    ),
  },
  {
    href: "/dashboard/foods",
    label: "Food Items",
    exact: false,
    icon: (
      <Icon>
        <path d="M7 3v8a2 2 0 0 0 2 2v8" />
        <path d="M11 3v6a2 2 0 0 1-2 2" />
        <path d="M3 3v6a2 2 0 0 0 2 2" />
        <path d="M18 21V3c-2 1-4 4-4 8a3 3 0 0 0 3 3h1" />
      </Icon>
    ),
  },
  {
    href: "/dashboard/orders",
    label: "Orders",
    exact: false,
    icon: (
      <Icon>
        <path d="M6 2h12v20l-3-2-3 2-3-2-3 2z" />
        <path d="M9 8h6M9 12h6" />
      </Icon>
    ),
  },
];

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { logout } = useAuth();
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);

  const isActive = (href: string, exact: boolean) => {
    return exact ? pathname === href : pathname.startsWith(href);
  };

  return (
    <div className="flex h-full flex-col border-r border-slate-200 bg-white">
      <div className="flex items-center gap-3.5 border-b border-slate-100 px-5 py-5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-2xl leading-none shadow-sm shadow-amber-500/30">
          🍽️
        </div>
        <div className="min-w-0 flex-1">
          <div className="group/tip relative" tabIndex={0} aria-describedby="brand-tooltip">
            <p className="truncate text-base font-bold leading-snug text-slate-900">
              Make Your Own Platter
            </p>
            <span
              id="brand-tooltip"
              role="tooltip"
              className="pointer-events-none absolute left-0 top-full z-50 mt-2 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover/tip:opacity-100 group-focus/tip:opacity-100"
            >
              Make Your Own Platter
              <span className="absolute -top-1 left-4 h-2 w-2 rotate-45 bg-slate-900" />
            </span>
          </div>
          <p className="text-sm font-semibold leading-snug text-amber-600">Admin Panel</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Menu
        </p>
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.href, item.exact);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={clsx(
                "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-amber-50 text-amber-700"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              )}
            >
              {active && (
                <span className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-amber-500" />
              )}
              <span
                className={clsx(
                  "transition-colors",
                  active ? "text-amber-600" : "text-slate-400 group-hover:text-slate-600"
                )}
              >
                {item.icon}
              </span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-100 px-3 py-3">
        <button
          onClick={() => setIsLogoutOpen(true)}
          className="group flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-red-50 hover:text-red-600"
        >
          <span className="text-slate-400 transition-colors group-hover:text-red-500">
            <Icon>
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <path d="m16 17 5-5-5-5" />
              <path d="M21 12H9" />
            </Icon>
          </span>
          Logout
        </button>
      </div>

      <ConfirmDialog
        isOpen={isLogoutOpen}
        title="Log out?"
        message="Are you sure you want to log out of the admin panel?"
        confirmLabel="Logout"
        onConfirm={() => {
          setIsLogoutOpen(false);
          logout();
        }}
        onCancel={() => setIsLogoutOpen(false)}
      />
    </div>
  );
}
