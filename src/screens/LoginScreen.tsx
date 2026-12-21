"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import PortalAuthLayout from "../components/PortalAuthLayout";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AtSymbolIcon,
  LockClosedIcon,
  EyeIcon,
  EyeSlashIcon,
  ArrowRightIcon,
  CheckCircleIcon,
} from "@heroicons/react/24/outline";
import { authApi, getAuthToken } from "../lib/api";

function LoginContent() {
  const router = useRouter();
  const flightRef = React.useRef<() => Promise<void>>(null);
  const searchParams = useSearchParams();
  const registered = searchParams?.get("registered") === "true";
  const loginRequired = searchParams?.get("loginRequired") === "true";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (getAuthToken()) {
      router.replace("/dashboard");
      return;
    }

    setEmail("");
    setPassword("");
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setErrorMessage("");

    if (!email.trim()) {
      setErrorMessage("Please enter your registered email address.");
      return;
    }

    if (!password) {
      setErrorMessage("Please enter your password.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await authApi.login({
        email: email.trim(),
        password: password,
      });

      if (!res.success) {
        setErrorMessage(res.message || "Invalid email or password. Please verify.");
        setIsLoading(false);
        return;
      }

      await flightRef.current?.();
      if (!flightRef.current) return;
      router.push("/dashboard");
    } catch (err: any) {
      console.error("Login error:", err);
      setErrorMessage(err.message || "Failed to authenticate. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <PortalAuthLayout
      flightRef={flightRef}
      heading="Welcome back"
      description="Sign in to complete your Maatram application or check its status."
    >
      <h1 id="auth-title" className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
        Sign in
      </h1>

      {/* Registration Success Banner */}
      {registered && (
        <div className="mt-4 p-3 bg-brand/15 border border-brand/60 rounded-lg flex items-center gap-2.5 text-xs text-black animate-in fade-in duration-300">
          <CheckCircleIcon className="w-5 h-5 text-black shrink-0" />
          <p>
            <span className="font-bold">Account created successfully!</span> Please sign in below with your credentials to access your dashboard.
          </p>
        </div>
      )}

      {/* Login Required Notice */}
      {loginRequired && !registered && (
        <div className="mt-4 p-3 bg-brand/15 border border-brand/60 rounded-lg text-xs text-black text-center font-medium">
          Please sign in to access the student application portal.
        </div>
      )}

      {/* Error Message */}
      {errorMessage && (
        <div className="mt-4 p-2.5 bg-brand/15 border border-brand/60 rounded-md text-center text-xs text-black font-medium">
          {errorMessage}
        </div>
      )}

      {/* Credentials Form */}
      <form onSubmit={handleLogin} className="mt-8 space-y-6">
        {/* Email Address */}
        <div>
          <label htmlFor="email" className="block text-sm font-semibold">
            Email ID
          </label>
          <div className="relative mt-1.5">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
              <AtSymbolIcon className="w-4 h-4 text-black/65" />
            </div>
            <input
              suppressHydrationWarning
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="username"
              placeholder="Email ID"
              className="w-full bg-white border border-black/25 rounded-lg pl-10 pr-4 py-3.5 text-black placeholder-black/50 text-base sm:text-sm focus:outline-none focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/40 transition font-primary"
            />
          </div>
        </div>

        {/* Password */}
        <div>
          <label htmlFor="password" className="block text-sm font-semibold">
            Password
          </label>
          <div className="relative mt-1.5">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
              <LockClosedIcon className="w-4 h-4 text-black/65" />
            </div>
            <input
              suppressHydrationWarning
              type={showPassword ? "text" : "password"}
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              placeholder="••••••••••••"
              className="w-full bg-white border border-black/25 rounded-lg pl-10 pr-10 py-3.5 text-black placeholder-black/50 text-base sm:text-sm focus:outline-none focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/40 transition font-primary"
            />
            <button
              suppressHydrationWarning
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-black/65 hover:text-black cursor-pointer"
              title={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeSlashIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Submit Button */}
        <button
          suppressHydrationWarning
          type="submit"
          disabled={isLoading}
          className="w-full bg-brand hover:brightness-95 text-black font-heading font-bold text-sm sm:text-base py-3.5 px-6 rounded-lg flex items-center justify-center gap-2 shadow-sm hover:shadow-sm transition-all duration-200 cursor-pointer border border-brand disabled:opacity-70"
        >
          <span>{isLoading ? "Signing in..." : "Sign In"}</span>
          <ArrowRightIcon className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" />
        </button>

        <p className="text-center text-sm">
          New applicant?{" "}
          <Link href="/signup" className="font-bold underline-offset-4 hover:underline">
            Create an account
          </Link>
        </p>
      </form>
    </PortalAuthLayout>
  );
}

export default function LoginScreen() {
  return (
    <Suspense fallback={<div className="grid min-h-dvh place-items-center" role="status">Loading sign in...</div>}>
      <LoginContent />
    </Suspense>
  );
}
