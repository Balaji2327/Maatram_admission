"use client";

import React, { useLayoutEffect, useState } from "react";
import Image from "next/image";
import {
  Squares2X2Icon,
  UserCircleIcon,
  ArrowLeftOnRectangleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/outline";

export type StudentNavTab = "dashboard" | "status" | "profile";

interface StudentSidebarProps {
  activeTab: StudentNavTab;
  onTabChange: (tab: StudentNavTab) => void;
  onSignOutClick: () => void;
  applicationNumber?: string;
  studentName?: string;
  studentPhoto?: string;
}

const SIDEBAR_STORAGE_KEY = "maatram_app_sidebar_expanded";
let clientHasHydrated = false;

export default function StudentSidebar({
  activeTab,
  onTabChange,
  onSignOutClick,
  applicationNumber = "MF-2025-001",
  studentName = "Student",
  studentPhoto = "",
}: StudentSidebarProps) {
  const [failedPhoto, setFailedPhoto] = useState("");
  const [hasMounted, setHasMounted] = useState(clientHasHydrated);
  const [isExpanded, setIsExpanded] = useState<boolean>(() => {
    if (clientHasHydrated && typeof window !== "undefined") {
      try {
        return localStorage.getItem(SIDEBAR_STORAGE_KEY) !== "false";
      } catch {}
    }
    return true;
  });

  useLayoutEffect(() => {
    clientHasHydrated = true;
    try {
      const saved = localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (saved === "false") setIsExpanded(false);
    } catch {}
    const id = requestAnimationFrame(() => setHasMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const toggleSidebar = () => {
    setIsExpanded((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {}
      return next;
    });
  };

  const navItems = [
    {
      id: "dashboard" as StudentNavTab,
      label: "Dashboard",
      icon: Squares2X2Icon,
      description: "Application Dashboard",
    },
  ];

  return (
    <aside
      suppressHydrationWarning
      className={`${
        isExpanded ? "w-60" : "w-[72px]"
      } relative bg-white text-black font-primary shrink-0 flex flex-col justify-between border-r border-black/15 min-h-screen sticky top-0 h-screen select-none ${
        hasMounted ? "transition-all duration-200 ease-in-out" : ""
      } z-30 print:hidden`}
    >
      {/* Edge Collapse / Expand Toggle Button */}
      <button
        type="button"
        onClick={toggleSidebar}
        aria-label={isExpanded ? "Collapse sidebar" : "Expand sidebar"}
        title={isExpanded ? "Collapse sidebar" : "Expand sidebar"}
        className="absolute -right-3 top-5 z-20 w-6 h-6 rounded-full bg-white border border-black/20 shadow-xs flex items-center justify-center text-black/70 hover:text-black hover:border-black/40 hover:bg-brand/15 transition cursor-pointer"
      >
        {isExpanded ? (
          <ChevronLeftIcon className="w-3.5 h-3.5 stroke-[2.2]" />
        ) : (
          <ChevronRightIcon className="w-3.5 h-3.5 stroke-[2.2]" />
        )}
      </button>

      {/* Top Branding Section & Nav */}
      <div className="flex flex-col flex-1 min-h-0">
        {/* Top App Logo */}
        <div
          className={`border-b border-black/10 flex items-center justify-center shrink-0 ${
            isExpanded ? "h-20 px-4" : "h-16 px-2"
          }`}
        >
          <button
            type="button"
            onClick={() => onTabChange("dashboard")}
            className="flex items-center justify-center transition-opacity hover:opacity-85 cursor-pointer focus:outline-none"
            title="Maatram Foundation"
          >
            <Image
              src="/assets/images/logo.png"
              alt="Maatram Foundation"
              width={isExpanded ? 150 : 44}
              height={isExpanded ? 52 : 44}
              priority
              className={
                isExpanded
                  ? "h-12 w-auto max-w-[160px] object-contain"
                  : "w-11 h-11 object-contain"
              }
            />
          </button>
        </div>

        {/* Navigation List */}
        <nav className="py-3 overflow-y-auto flex-1 flex flex-col gap-1 scrollbar-none">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                aria-label={item.label}
                title={isExpanded ? undefined : item.description}
                className={`group relative mx-2.5 flex items-center rounded-lg transition-colors cursor-pointer focus:outline-none ${
                  isExpanded ? "gap-3 px-3 py-2.5 justify-start" : "p-2.5 justify-center"
                } ${
                  isActive
                    ? "bg-brand/15 text-black"
                    : "text-black/70 hover:text-black hover:bg-black/5"
                }`}
              >
                {isActive && (
                  <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] bg-brand rounded-r" />
                )}

                <Icon
                  className={`w-5 h-5 shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                    isActive ? "text-black stroke-[2.1]" : "text-black/75 stroke-[1.8] group-hover:text-black"
                  }`}
                />

                {isExpanded && (
                  <span
                    className={`font-primary text-sm truncate ${
                      isActive ? "font-semibold text-black" : "font-medium"
                    }`}
                  >
                    {item.label}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Section: Profile & Sign Out */}
      <div className="border-t border-black/10 py-3 flex flex-col gap-1 shrink-0">
        <button
          type="button"
          onClick={() => onTabChange("profile")}
          aria-label="Profile"
          title={isExpanded ? undefined : `Profile - ${studentName} (${applicationNumber})`}
          className={`group relative mx-2.5 flex items-center rounded-lg transition-colors cursor-pointer focus:outline-none ${
            isExpanded ? "gap-3 px-3 py-2.5 justify-start" : "p-2.5 justify-center"
          } ${
            activeTab === "profile"
              ? "bg-brand/15 text-black"
              : "text-black/70 hover:text-black hover:bg-black/5"
          }`}
        >
          {activeTab === "profile" && (
            <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] bg-brand rounded-r" />
          )}

          {studentPhoto && studentPhoto !== failedPhoto ? (
            <div
              className={`w-6 h-6 rounded-full overflow-hidden border shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                activeTab === "profile" ? "border-black ring-2 ring-brand/40" : "border-black/25"
              }`}
            >
              <img
                src={studentPhoto}
                onError={() => setFailedPhoto(studentPhoto)}
                alt={studentName}
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <UserCircleIcon
              className={`w-5 h-5 shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                activeTab === "profile" ? "text-black stroke-[2.1]" : "text-black/75 stroke-[1.8] group-hover:text-black"
              }`}
            />
          )}

          {isExpanded && (
            <span
              className={`font-primary text-sm truncate ${
                activeTab === "profile" ? "font-semibold text-black" : "font-medium"
              }`}
            >
              Profile
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onSignOutClick}
          aria-label="Sign Out"
          title={isExpanded ? undefined : "Sign Out"}
          className={`group mx-2.5 flex items-center rounded-lg text-black/65 hover:text-red-600 hover:bg-red-50/70 transition-colors cursor-pointer ${
            isExpanded ? "gap-3 px-3 py-2.5 justify-start" : "p-2.5 justify-center"
          }`}
        >
          <ArrowLeftOnRectangleIcon className="w-5 h-5 shrink-0 stroke-[1.8] text-black/70 group-hover:text-red-600 transition-transform duration-150 group-hover:scale-105" />
          {isExpanded && (
            <span className="font-primary text-sm font-medium truncate">
              Sign Out
            </span>
          )}
        </button>
      </div>
    </aside>
  );
}
