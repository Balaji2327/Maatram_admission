"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import PortalAuthLayout from "../components/PortalAuthLayout";
import { useRouter } from "next/navigation";
import {
  UserIcon,
  DevicePhoneMobileIcon,
  AtSymbolIcon,
  LockClosedIcon,
  EyeIcon,
  EyeSlashIcon,
  ArrowRightIcon,
} from "@heroicons/react/24/outline";
import { authApi } from "../lib/api";

type PendingSignup = { email: string; challengeId: string; sentAt: number; expiresAt: number };
const pendingKey = "maatramPendingSignup";

export default function SignUpScreen() {
  const router = useRouter();
  const flightRef = useRef<() => Promise<void>>(null);
  const signupAttempt = useRef<string | null>(null);
  const [formData, setFormData] = useState({
    fullName: "",
    mobileNumber: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [pending, setPending] = useState<PendingSignup | null>(null);
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const code = digits.join("");
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const [sending, setSending] = useState(false);

  function enterDigits(index: number, value: string) {
    const numbers = value.replace(/\D/g, "").slice(0, 6);
    if (value && !numbers) return;
    const start = numbers.length === 6 ? 0 : index;
    setDigits(previous => {
      const next = [...previous];
      next.splice(start, numbers.length || 1, ...(numbers ? numbers.split("") : [""]));
      return next.slice(0, 6);
    });
    if (numbers) inputs.current[Math.min(start + numbers.length, 5)]?.focus();
  }
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [resending, setResending] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(pendingKey) || "null");
      if (saved?.challengeId && saved.email && saved.expiresAt > Date.now()) setPending(saved);
      else sessionStorage.removeItem(pendingKey);
    } catch {
      sessionStorage.removeItem(pendingKey);
    }
  }, []);

  useEffect(() => {
    if (!pending) return;
    const tick = () => {
      const now = Date.now();
      setSecondsLeft(Math.max(0, Math.ceil((pending.sentAt + 30000 - now) / 1000)));
      if (now >= pending.expiresAt) {
        sessionStorage.removeItem(pendingKey);
        setPending(null);
        setDigits(Array(6).fill(""));
        setNotice("");
        setErrorMessage("Your code expired. Submit your registration details to get a new one.");
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [pending]);

  function savePending(next: PendingSignup) {
    setPending(next);
    sessionStorage.setItem(pendingKey, JSON.stringify(next));
    setSecondsLeft(30);
  }

  async function resendCode() {
    if (!pending || secondsLeft || isSubmitting || resending) return;
    setResending(true);
    setErrorMessage("");
    setNotice("");
    try {
      const result = await authApi.sendOtp({ type: "signup", channel: "email", email: pending.email, challengeId: pending.challengeId });
      if (!result.success) throw new Error(result.message || "Could not resend the code.");
      savePending({ ...pending, sentAt: Date.now() });
      setDigits(Array(6).fill(""));
      inputs.current[0]?.focus();
      setNotice("A new code has been sent. Use the latest email.");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Could not resend the code.");
    } finally {
      setResending(false);
    }
  }

  async function verifyCode(event: React.FormEvent) {
    event.preventDefault();
    if (!pending || isSubmitting || resending) return;
    setIsSubmitting(true);
    setErrorMessage("");
    setNotice("");
    try {
      const result = await authApi.verifyOtp({ type: "signup", channel: "email", email: pending.email, challengeId: pending.challengeId, token: code });
      if (!result.success) throw new Error(result.message || "Could not verify the code.");
      sessionStorage.removeItem(pendingKey);
      await flightRef.current?.();
      if (!flightRef.current) return;
      router.replace("/login?registered=true&email=" + encodeURIComponent(pending.email));
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Could not verify the code.");
      setIsSubmitting(false);
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    signupAttempt.current = null;
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (!formData.fullName.trim()) {
      setErrorMessage("Please enter your full name");
      return;
    }
    if (!formData.mobileNumber.trim()) {
      setErrorMessage("Please enter your mobile number");
      return;
    }
    if (!formData.email.trim()) {
      setErrorMessage("Please enter your email address");
      return;
    }
    if (!formData.password || formData.password.length < 6) {
      setErrorMessage("Password must be at least 6 characters long");
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setErrorMessage("Password and confirm password do not match");
      return;
    }

    setIsSubmitting(true);
    try {
      setSending(true);
      setDigits(Array(6).fill(""));
      const retry = Boolean(signupAttempt.current);
      signupAttempt.current ??= crypto.randomUUID();
      const res = await authApi.signup({
        challengeId: signupAttempt.current,
        retry,
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        mobileNumber: formData.mobileNumber.trim(),
        password: formData.password,
        confirmPassword: formData.confirmPassword,
      });

      if (!res.success && !res.challengeId) {
        setErrorMessage(res.message || "Failed to create account. Please try again.");
        setIsSubmitting(false);
        return;
      }

      if (!res.challengeId) throw new Error("Email verification could not start. Please try again.");
      if (!res.success) setErrorMessage(res.message || "Check your inbox or request another code.");
      const now = Date.now();
      savePending({ email: formData.email.trim(), challengeId: res.challengeId, sentAt: res.sentAt ?? now, expiresAt: res.expiresAt ?? now + 600000 });
    } catch (err: any) {
      console.error("SignUp error:", err);
      setErrorMessage(err.message || "An unexpected error occurred. Please try again.");
    } finally {
      setSending(false);
      setIsSubmitting(false);
    }
  };

  return (
    <PortalAuthLayout
      compact
      flightRef={flightRef}
      heading="Apply for support"
      description="Start your higher education application, save your progress and track its status."
    >
      <h1 id="auth-title" className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
        {pending || sending ? "Verify your email" : "Create account"}
      </h1>
      {(pending || sending) && (
        <p className="mt-3 text-sm leading-relaxed [overflow-wrap:anywhere]">
          Enter the six-digit code sent to <strong>{pending?.email || formData.email.trim()}</strong>.
        </p>
      )}

      {errorMessage && (
        <div role="alert" className="mt-4 p-3 bg-brand/15 border border-brand/60 rounded-md text-xs text-black font-medium">
          {errorMessage}
        </div>
      )}

      {pending || sending ? (
        <form onSubmit={verifyCode} className="mt-5 space-y-4">
          <fieldset>
            <legend className="text-sm font-heading font-bold">Email verification code</legend>
            <div className="mt-2 grid grid-cols-6 gap-2">
              {digits.map((digit, index) => (
                <input key={index} ref={el => { inputs.current[index] = el; }}
                  type="text" inputMode="numeric" pattern="[0-9]" required
                  aria-label={`Digit ${index + 1} of 6`}
                  autoComplete={index === 0 ? "one-time-code" : "off"} autoFocus={index === 0}
                  value={digit} onFocus={event => event.target.select()}
                  onChange={event => enterDigits(index, event.target.value)}
                  onPaste={event => {
                    event.preventDefault();
                    enterDigits(index, event.clipboardData.getData("text"));
                  }}
                  onKeyDown={event => {
                    if (/^[0-9]$/.test(event.key) && !event.ctrlKey && !event.metaKey && !event.altKey) {
                      event.preventDefault();
                      enterDigits(index, event.key);
                    } else if (event.key === "Backspace" && !digit && index > 0) {
                      event.preventDefault();
                      enterDigits(index - 1, "");
                      inputs.current[index - 1]?.focus();
                    } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
                      event.preventDefault();
                      inputs.current[index + (event.key === "ArrowLeft" ? -1 : 1)]?.focus();
                    }
                  }}
                  className="min-w-0 h-12 w-full rounded-md border border-black/25 text-center font-mono text-xl focus:outline-brand" />
              ))}
            </div>
          </fieldset>
          {sending && <p role="status" className="text-sm">Requesting your verification email…</p>}
          {notice && <p role="status" className="text-sm">{notice}</p>}
          <button type="submit" disabled={code.length !== 6 || isSubmitting || resending}
            className="w-full rounded-lg bg-brand py-3.5 font-heading font-bold disabled:opacity-60">
            {sending ? "Requesting code…" : isSubmitting ? "Verifying…" : "Verify and create account"}
          </button>
          <div className="flex flex-wrap justify-between gap-3 text-sm">
            <button type="button" disabled={isSubmitting || resending} className="underline"
              onClick={() => {
                signupAttempt.current = null;
                sessionStorage.removeItem(pendingKey);
                if (pending) setFormData(previous => ({ ...previous, email: pending.email }));
                setPending(null);
                setDigits(Array(6).fill(""));
                setErrorMessage("");
                setNotice("");
              }}>Edit registration details</button>
            <button type="button" disabled={secondsLeft > 0 || resending || isSubmitting} onClick={resendCode}
              className="font-semibold disabled:opacity-60">
              {resending ? "Sending?" : secondsLeft ? "Resend in " + secondsLeft + "s" : "Resend code"}
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleSignUp} className="mt-4 space-y-2 md:space-y-[clamp(0.375rem,1.4dvh,0.75rem)]" autoComplete="off">
          {/* Field 1: Full Name */}
          <div>
            <label htmlFor="fullName" className="block text-sm font-semibold">
              Student Full Name
            </label>
            <div className="relative mt-1.5">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <UserIcon className="w-4 h-4 text-black/65" />
              </div>
              <input
                type="text"
                name="fullName"
                id="fullName"
                value={formData.fullName}
                onChange={handleChange}
                required
                placeholder="e.g., Ananya Raman"
                className="w-full bg-white border border-black/25 rounded-lg pl-10 pr-4 py-2.5 text-black placeholder-black/50 text-base sm:text-sm focus:outline-none focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/40 transition font-primary"
              />
            </div>
          </div>

          {/* Field 2: Mobile Number */}
          <div>
            <label htmlFor="mobileNumber" className="block text-sm font-semibold">
              Mobile Number
            </label>
            <div className="relative mt-1.5">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <DevicePhoneMobileIcon className="w-4 h-4 text-black/65" />
              </div>
              <input
                type="tel"
                name="mobileNumber"
                id="mobileNumber"
                value={formData.mobileNumber}
                onChange={handleChange}
                required
                placeholder="+91 98765 43210"
                className="w-full bg-white border border-black/25 rounded-lg pl-10 pr-4 py-2.5 text-black placeholder-black/50 text-base sm:text-sm focus:outline-none focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/40 transition font-primary"
              />
            </div>
          </div>

          {/* Field 3: Email Address */}
          <div>
            <label htmlFor="email" className="block text-sm font-semibold">
              Email ID
            </label>
            <div className="relative mt-1.5">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <AtSymbolIcon className="w-4 h-4 text-black/65" />
              </div>
              <input
                type="email"
                name="email"
                id="email"
                value={formData.email}
                onChange={handleChange}
                required
                placeholder="Email ID"
                className="w-full bg-white border border-black/25 rounded-lg pl-10 pr-4 py-2.5 text-black placeholder-black/50 text-base sm:text-sm focus:outline-none focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/40 transition font-primary"
              />
            </div>
          </div>

          {/* Field 4: Password */}
          <div>
            <label htmlFor="password" className="block text-sm font-semibold">
              Create Password
            </label>
            <div className="relative mt-1.5">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <LockClosedIcon className="w-4 h-4 text-black/65" />
              </div>
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                id="password"
                value={formData.password}
                onChange={handleChange}
                required
                minLength={6}
                placeholder="At least 6 characters"
                className="w-full bg-white border border-black/25 rounded-lg pl-10 pr-10 py-2.5 text-black placeholder-black/50 text-base sm:text-sm focus:outline-none focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/40 transition font-primary"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-black/65 hover:text-black cursor-pointer"
                title={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeSlashIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Field 5: Confirm Password */}
          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-semibold">
              Confirm Password
            </label>
            <div className="relative mt-1.5">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <LockClosedIcon className="w-4 h-4 text-black/65" />
              </div>
              <input
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                id="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
                minLength={6}
                placeholder="Re-enter password"
                className="w-full bg-white border border-black/25 rounded-lg pl-10 pr-10 py-2.5 text-black placeholder-black/50 text-base sm:text-sm focus:outline-none focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/40 transition font-primary"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-black/65 hover:text-black cursor-pointer"
                title={showConfirmPassword ? "Hide password" : "Show password"}
              >
                {showConfirmPassword ? <EyeSlashIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-brand hover:brightness-95 text-black font-heading font-bold text-sm sm:text-base py-3.5 px-6 rounded-lg flex items-center justify-center gap-2 shadow-sm hover:shadow-sm transition-all duration-200 cursor-pointer border border-brand disabled:opacity-70"
          >
            <span>{isSubmitting ? "Sending code..." : "Create Account"}</span>
            <ArrowRightIcon className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" />
          </button>

          <p className="text-center text-sm">
            Already have an account?{" "}
            <Link href="/login" className="font-bold underline-offset-4 hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      )}
    </PortalAuthLayout>
  );
}
