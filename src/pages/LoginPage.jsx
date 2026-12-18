import React, { useEffect, useState, useRef } from "react";
import { User, Smartphone, Lock, ArrowRight, Edit2, Check } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { customerApi } from "../lib/customerApi";
import { saveCustomerSession } from "../lib/customerSession";

export default function LoginPage() {
  const [step, setStep] = useState("phone");
  const [email, setEmail] = useState("");
  const recoveryEnabled = import.meta.env.DEV && import.meta.env.VITE_ENABLE_DEV_CUSTOMER_PASSWORD_RESET === "true";
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [otpAttempt, setOtpAttempt] = useState(0);
  const [otpFocused, setOtpFocused] = useState(false);
  const [phoneError, setPhoneError] = useState(false);
  const [otpError, setOtpError] = useState(false);
  const [requestError, setRequestError] = useState("");
  const [otpNotice, setOtpNotice] = useState("");
  const [profileComplete, setProfileComplete] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const otpInputRef = useRef(null);
  const otpValue = otp.join("");

  function applyOtpDigits(raw) {
    const digits = String(raw || "").replace(/\D/g, "").slice(0, 6);
    setOtpError(false);
    setOtp(Array.from({ length: 6 }, (_, i) => digits[i] || ""));
  }

  useEffect(() => {
    if (step !== "otp") return undefined;
    otpInputRef.current?.focus();
    if (typeof window === "undefined" || !("OTPCredential" in window) || !navigator.credentials?.get) {
      return undefined;
    }
    const controller = new AbortController();
    navigator.credentials
      .get({
        otp: { transport: ["sms"] },
        signal: controller.signal,
      })
      .then((credential) => {
        const digits = String(credential?.code || "").replace(/\D/g, "").slice(0, 6);
        if (digits.length === 6) {
          applyOtpDigits(digits);
        }
      })
      .catch(() => {
        // Ignore abort or unsupported/timeout errors; manual entry & paste remain active.
      });
    return () => controller.abort();
  }, [step, otpAttempt]);

  function acceptSession(result) {
    const session = result?.data || result;
    if (result?.success === false || !session?.token || !session?.csrfToken || !session?.customer) {
      throw new Error(result?.message || "The API did not return a complete customer session.");
    }
    saveCustomerSession({ token: session.token, csrfToken: session.csrfToken, customer: session.customer });
    setProfileComplete(session.customer.isProfileComplete === true);
    setStep("success");
  }

  function selectStep(nextStep) {
    setRequestError("");
    setOtpNotice("");
    setStep(nextStep);
  }

  async function handleEmailSubmit(event) {
    event.preventDefault();
    if (isSubmitting) return;
    const fields = new FormData(event.currentTarget);
    const address = email.trim();
    setIsSubmitting(true);
    setRequestError("");
    try {
      if (step === "password") {
        acceptSession(await customerApi.loginWithPassword(address, fields.get("password")));
      } else if (step === "request-reset") {
        await customerApi.requestPasswordReset(address);
        selectStep("confirm-reset");
        setOtpNotice("If the account is eligible, retrieve the reset token from the development backend console.");
      } else {
        await customerApi.confirmPasswordReset(address, fields.get("token").trim(), fields.get("password"));
        selectStep("password");
        setOtpNotice("Password reset. Sign in with your new password.");
      }
    } catch (error) {
      setRequestError(error.message || "The request could not be completed.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function requestOtp(cleanPhone) {
    setIsSubmitting(true);
    setRequestError("");
    try {
      const result = await customerApi.sendOtp(cleanPhone);
      if (result?.success === false) throw new Error(result.message || "Could not send the OTP.");
      setOtpNotice(result?.message || "OTP request accepted.");
      setPhone(cleanPhone);
      setOtp(["", "", "", "", "", ""]);
      setOtpError(false);
      setOtpAttempt((n) => n + 1);
      setStep("otp");
    } catch (error) {
      setRequestError(error.message || "Could not send the OTP. Please try again.");
      setOtpNotice("");
    } finally {
      setIsSubmitting(false);
    }
  }

  const handlePhoneSubmit = async (e) => {
    e.preventDefault();
    const cleanPhone = phone.replace(/\D/g, "");
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setPhoneError(true);
      return;
    }
    setPhoneError(false);
    await requestOtp(cleanPhone);
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();

    if (otp.some((digit) => digit === "")) {
      setOtpError(true);
      return;
    }

    setOtpError(false);
    setIsSubmitting(true);
    setRequestError("");
    try {
      const result = await customerApi.verifyOtp(phone, otp.join(""));
      acceptSession(result);
    } catch (error) {
      setRequestError(error.message || "Could not verify the OTP. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-80px)] flex-col items-center justify-center px-4 py-12 pb-24 text-[var(--color-brand-body)]">
      <div className="w-full max-w-[460px] flex flex-col items-center">
        {/* Top Icon */}
        <div className="mb-6 flex h-[64px] w-[64px] items-center justify-center rounded-full bg-[var(--color-brand-sage)] text-[var(--color-brand-forest)]">
          {step === "success" ? (
            <Check size={28} strokeWidth={2} />
          ) : (
            <User size={28} strokeWidth={2} />
          )}
        </div>

        {/* Header Text */}
        <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--color-brand-ochre)] text-center">
          Your Next Harvest Starts Here
        </p>

        {location.state?.notice && ["phone", "password"].includes(step) && (
          <p className="mb-5 w-full rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
            {location.state.notice}
          </p>
        )}
        {["phone", "password"].includes(step) && (
          <div role="group" aria-label="Sign-in method" className="mb-6 grid w-full grid-cols-2 gap-2 rounded-lg bg-[var(--color-brand-sage)] p-1">
            {[["phone", "Mobile OTP"], ["password", "Email & password"]].map(([method, label]) => (
              <button key={method} type="button" aria-pressed={step === method} disabled={isSubmitting}
                onClick={() => selectStep(method)}
                className="rounded-md px-3 py-2 text-sm font-semibold aria-pressed:bg-white">
                {label}
              </button>
            ))}
          </div>
        )}

        {["password", "request-reset", "confirm-reset"].includes(step) && (
          <form key={step} onSubmit={handleEmailSubmit} className="grid w-full gap-4">
            <h1 className="text-center text-[length:var(--type-section)] leading-[var(--type-section-lh)] tracking-[var(--type-section-ls)] font-extrabold text-[var(--color-brand-ink)]">
              {step === "password" ? "Sign in" : "Reset your password"}
            </h1>
            {otpNotice && <p role="status" className="text-sm">{otpNotice}</p>}
            <fieldset disabled={isSubmitting} className="grid gap-4">
              <label className="grid gap-1 text-sm font-semibold">
                Email address
                <input className="rounded-lg border bg-white p-3" type="email" autoComplete="username" required maxLength={254}
                  value={email} onChange={(event) => setEmail(event.target.value)} />
              </label>
              {step === "confirm-reset" && (
                <label className="grid gap-1 text-sm font-semibold">
                  Reset token
                  <input className="rounded-lg border bg-white p-3" name="token" required maxLength={256} autoComplete="off" />
                </label>
              )}
              {step !== "request-reset" && (
                <label className="grid gap-1 text-sm font-semibold">
                  {step === "password" ? "Password" : "New password"}
                  <input className="rounded-lg border bg-white p-3" name="password" type="password" required
                    minLength={step === "confirm-reset" ? 8 : undefined} maxLength={200}
                    autoComplete={step === "password" ? "current-password" : "new-password"} />
                </label>
              )}
              <button className="rounded-lg bg-[var(--color-brand-forest)] p-3 font-bold text-white" type="submit">
                {isSubmitting ? "Please wait…" : step === "password" ? "Sign in" : step === "request-reset" ? "Request reset" : "Set new password"}
              </button>
              {step === "password" && recoveryEnabled && (
                <button type="button" className="justify-self-start underline" onClick={() => selectStep("request-reset")}>Forgot password?</button>
              )}
              {step !== "password" && (
                <button type="button" className="justify-self-start underline" onClick={() => selectStep("password")}>Back to sign in</button>
              )}
            </fieldset>
          </form>
        )}

        {step === "phone" && (
          <>
            <h1 className="mb-4 text-center text-[length:var(--type-section)] leading-[var(--type-section-lh)] tracking-[var(--type-section-ls)] font-extrabold text-[var(--color-brand-ink)]">
              Welcome to Krishi Bhandar
            </h1>
            <p className="mb-10 text-center text-[15px] leading-relaxed text-[var(--color-brand-muted)] sm:px-6">
              Good to have you here. Log in to find the right care for your
              crops, and make room for a better harvest.
            </p>

            <form onSubmit={handlePhoneSubmit} className="w-full">
              <div className="mb-4">
                <label className="mb-2 block text-[14px] font-bold text-[var(--color-brand-heading)]">
                  Mobile number
                </label>
                <div
                  className={`flex h-[52px] items-center rounded-lg border bg-white px-3 transition-colors ${
                    phoneError
                      ? "border-red-400 outline outline-1 outline-red-400"
                      : "border-[var(--color-brand-border)] focus-within:border-[var(--color-brand-forest)] focus-within:outline focus-within:outline-1 focus-within:outline-[var(--color-brand-forest)]"
                  }`}
                >
                  <div className="flex items-center gap-2 text-[var(--color-brand-heading)] pr-3 border-r border-[var(--color-brand-border)]">
                    <Smartphone
                      size={16}
                      className="text-[var(--color-brand-muted)]"
                    />
                    <span className="text-[15px]">+91</span>
                  </div>
                  <input
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    maxLength={10}
                    required
                    aria-invalid={phoneError}
                    pattern="[6-9][0-9]{9}"
                    onInvalid={(event) => { event.preventDefault(); setPhoneError(true); }}
                    aria-label="10-digit Indian mobile number"
                    className="h-full w-full bg-transparent px-4 text-[16px] text-[var(--color-brand-heading)] placeholder:text-gray-300 !outline-none"
                    placeholder="Enter your mobile number"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value.replace(/\D/g, "").slice(0, 10));
                      setPhoneError(false);
                      setRequestError("");
                    }}
                    autoFocus
                  />
                </div> 
              </div>

              <div className="mb-8 flex flex-col gap-2">
                <p className="flex items-center gap-1.5 text-[13px] text-[var(--color-brand-muted)]">
                  <Lock size={14} /> No password to remember. Just an OTP.
                </p>
                {phoneError && (
                  <p className="text-[13px] text-red-500">
                    Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex h-[54px] w-full items-center justify-between rounded-[8px] bg-[var(--color-brand-forest)] px-6 text-[16px] font-bold text-white transition-colors hover:bg-[var(--color-brand-forest-hover)]"
              >
                {isSubmitting ? "Sending..." : "Send OTP"}
                <ArrowRight size={18} />
              </button>
            </form>
          </>
        )}

        {step === "otp" && (
          <>
            <h1 className="mb-4 text-center text-[length:var(--type-section)] leading-[var(--type-section-lh)] tracking-[var(--type-section-ls)] font-extrabold text-[var(--color-brand-ink)]">
              Just one more step
            </h1>
            <p className="mb-4 text-center text-[15px] leading-relaxed text-[var(--color-brand-muted)] sm:px-6">
              Enter the OTP sent to your mobile to access your account.
            </p>
            {otpNotice.toLowerCase().includes('development otp') && (
              <p className="mb-6 w-full rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
                {otpNotice}
              </p>
            )}

            <form onSubmit={handleOtpSubmit} className="w-full">
              <div className="mb-6 flex items-center justify-between rounded-lg bg-[var(--color-brand-sage)]/50 px-4 py-3">
                <span className="font-semibold text-[var(--color-brand-heading)] tracking-wide">
                  +91 {phone}
                </span>
                <button
                  type="button"
                  onClick={() => { setStep("phone"); setOtp(["", "", "", "", "", ""]); setRequestError(""); setOtpNotice(""); }}
                  className="flex items-center gap-1.5 text-[13px] font-bold text-[var(--color-brand-forest)] hover:text-[var(--color-brand-forest-hover)]"
                >
                  <Edit2 size={14} /> Change
                </button>
              </div>

              <div className="mb-6">
                <label htmlFor="otp-code" className="mb-3 block text-[14px] font-bold text-[var(--color-brand-heading)]">
                  Verification code
                </label>
                <div
                  className="relative flex w-full justify-between gap-1 sm:gap-2"
                  onClick={() => otpInputRef.current?.focus()}
                >
                  <input
                    id="otp-code"
                    name="otp"
                    ref={otpInputRef}
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]*"
                    autoFocus
                    aria-label="Enter 6-digit verification code"
                    aria-invalid={otpError}
                    value={otpValue}
                    onChange={(e) => applyOtpDigits(e.target.value)}
                    onInput={(e) => applyOtpDigits(e.currentTarget.value)}
                    onFocus={() => setOtpFocused(true)}
                    onBlur={() => setOtpFocused(false)}
                    className="absolute inset-0 z-10 h-full w-full cursor-text border-0 bg-transparent text-transparent caret-transparent outline-none selection:bg-transparent"
                  />
                  {otp.map((digit, index) => {
                    const activeSlot = otpFocused && Math.min(otpValue.length, 5) === index;
                    return (
                      <div
                        key={index}
                        aria-hidden="true"
                        className={`flex h-[clamp(44px,14vw,56px)] w-[clamp(28px,10.5vw,50px)] shrink items-center justify-center rounded-lg border bg-white text-center text-xl font-bold text-[var(--color-brand-heading)] sm:h-[60px] sm:w-[56px] sm:shrink-0 ${
                          otpError
                            ? "border-red-400 ring-1 ring-red-400"
                            : activeSlot
                              ? "border-[var(--color-brand-forest)] ring-1 ring-[var(--color-brand-forest)]"
                              : "border-[var(--color-brand-border)]"
                        }`}
                      >
                        {digit}
                      </div>
                    );
                  })}
                </div>
                {otpError && (
                  <p className="mt-3 text-[13px] text-red-500">
                    Please enter the complete 6-digit OTP.
                  </p>
                )}
              </div>

              <div className="mb-8 flex items-center justify-between text-[13px]">
                <span className="text-[var(--color-brand-muted)]">
                  Didn't receive a code?
                </span>
                <button
                  type="button"
                  onClick={() => requestOtp(phone)}
                  disabled={isSubmitting}
                  className="font-bold text-[var(--color-brand-heading)] hover:text-[var(--color-brand-forest)]"
                >
                  Resend OTP
                </button>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex h-[54px] w-full items-center justify-between rounded-[8px] bg-[var(--color-brand-forest)] px-6 text-[16px] font-bold text-white transition-colors hover:bg-[var(--color-brand-forest-hover)]"
              >
                {isSubmitting ? "Verifying..." : "Verify & continue"}
                <ArrowRight size={18} />
              </button>
            </form>
          </>
        )}

        {step === "success" && (
          <>
            <h1 className="mb-4 text-center text-[length:var(--type-section)] leading-[var(--type-section-lh)] tracking-[var(--type-section-ls)] font-extrabold text-[var(--color-brand-ink)]">
              {profileComplete ? "You're ready to explore" : "Complete your customer profile"}
            </h1>
            <p className="mb-10 text-center text-[15px] leading-relaxed text-[var(--color-brand-muted)] sm:px-6">
              {profileComplete
                ? 'Find crop care, plant nutrition and more — all in one place.'
                : 'Add your first and last name and a complete delivery address in your account before placing an order.'}
            </p>

            <button
              onClick={() => {
                const from = location.state?.from
                if (profileComplete && from?.pathname?.startsWith('/')) {
                  navigate({ pathname: from.pathname, search: from.search || '' }, { state: from.state, replace: true })
                } else {
                  navigate(profileComplete ? "/" : "/account", { state: profileComplete ? undefined : { from } })
                }
              }}
              className="flex h-[54px] w-full items-center justify-between rounded-[8px] bg-[var(--color-brand-forest)] px-6 text-[16px] font-bold text-white transition-colors hover:bg-[var(--color-brand-forest-hover)]"
            >
              {profileComplete ? (location.state?.from?.pathname === '/checkout' ? 'Return to checkout' : 'Explore products') : 'Complete profile'}
              <ArrowRight size={18} />
            </button>
          </>
        )}

        {requestError && step !== "success" && (
          <p className="mt-4 w-full rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
            {requestError}
          </p>
        )}

        {/* Footer Terms */}
        {step !== "success" && (
          <p className="mt-8 text-center text-[12px] text-[var(--color-brand-muted)]">
            By continuing, you agree to our <br className="sm:hidden" />
            <a
              href="#"
              className="font-bold text-[var(--color-brand-forest)] hover:underline"
            >
              Terms and Conditions
            </a>{" "}
            and{" "}
            <a
              href="#"
              className="font-bold text-[var(--color-brand-forest)] hover:underline"
            >
              Privacy Policy
            </a>
            .
          </p>
        )}
      </div>
    </div>
  );
}
