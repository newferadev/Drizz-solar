import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, LockKeyhole, ShieldCheck, Sun } from "lucide-react";
import { forgotPasswordSchema, loginSchema, registerSchema, resetPasswordSchema } from "@solar/validation";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Logo } from "@/components/brand/logo";
import { apiPost, apiErrorMessage } from "@/lib/api";
import { useAuthStore, type SessionUser } from "@/stores/auth";
import { toast } from "sonner";

function AuthShell({ children, title, subtitle }: { children: ReactNode; title: string; subtitle: string }) {
  return (
    <div className="grid min-h-screen bg-paper lg:grid-cols-[1.02fr_0.98fr]">
      <div className="relative hidden overflow-hidden bg-brand-950 p-12 text-white lg:flex lg:flex-col">
        <img src="/images/hero-solar-home.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" />
        <div className="absolute inset-0 bg-gradient-to-br from-brand-950 via-brand-950/80 to-brand-900/40" />
        <div className="relative flex flex-1 flex-col">
          <Logo light />
          <div className="mt-auto max-w-md">
            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl border border-sun-500/30 bg-sun-500/10 text-sun-500"><Sun className="h-6 w-6" /></div>
            <p className="font-display text-4xl font-medium leading-[1.08] tracking-[-0.04em]">
              Your energy, your records, one clear place.
            </p>
            <p className="mt-5 text-sm leading-7 text-white/50">
              Track quotations, payments, installation milestones and equipment warranties from your customer portal.
            </p>
            <div className="mt-9 grid grid-cols-3 gap-3 border-t border-white/10 pt-6">
              {[["Quotes", "Review"], ["Projects", "Track"], ["Support", "Request"]].map(([label, value]) => (
                <div key={label}>
                  <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-white/30">{label}</p>
                  <p className="mt-1 text-xs font-semibold">{value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
        <p className="relative mt-12 text-[10px] text-white/25">Lagos, Nigeria · Energy, engineered.</p>
      </div>
      <div className="flex min-h-screen flex-col">
        <div className="flex items-center justify-between px-6 py-5 lg:justify-end">
          <div className="lg:hidden"><Logo /></div>
          <Link to="/" className="flex items-center gap-2 text-[11px] font-semibold text-muted transition hover:text-ink">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to website
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-10">
          <div className="w-full max-w-md">
            <h1 className="font-display text-[2.2rem] font-semibold leading-tight tracking-[-0.045em]">{title}</h1>
            <p className="mt-3 text-sm leading-7 text-muted">{subtitle}</p>
            <div className="mt-8">{children}</div>
          </div>
        </div>
        <p className="px-6 pb-6 text-center text-[10px] text-muted/70 lg:text-right lg:pr-12">Protected account area · Drizz Solar</p>
      </div>
    </div>
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const setSession = useAuthStore((state) => state.setSession);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: z.infer<typeof loginSchema>) => {
    setError(null);
    try {
      const data = await apiPost<{ user: SessionUser; accessToken: string }>("/auth/login", values);
      setSession(data.user, data.accessToken);
      toast.success(`Welcome back, ${data.user.firstName}.`);
      const from = params.get("from");
      navigate(from || (data.user.role === "CUSTOMER" ? "/portal" : "/admin"), { replace: true });
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  };

  return (
    <AuthShell title="Welcome back." subtitle="Sign in to review your quotation, track an installation or manage the business.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field label="Email address" htmlFor="login-email" error={errors.email?.message}>
          <Input id="login-email" type="email" autoComplete="email" placeholder="you@example.com" {...register("email")} />
        </Field>
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="login-password" className="text-[13px] font-semibold">Password</label>
            <Link to="/forgot-password" className="text-[11px] font-semibold text-brand-700 hover:underline">Forgot password?</Link>
          </div>
          <div className="relative">
            <Input id="login-password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Your password" className="pr-11" {...register("password")} />
            <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted" aria-label={showPassword ? "Hide password" : "Show password"}>
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password ? <p className="mt-1.5 text-xs text-red-600">{errors.password.message}</p> : null}
        </div>
        {error ? <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs leading-5 text-red-700">{error}</p> : null}
        <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>Sign in <ArrowRight className="h-4 w-4" /></Button>
      </form>
      <div className="mt-6 rounded-xl border border-line bg-canvas px-4 py-3 text-[11px] leading-5 text-muted">
        <span className="font-bold text-ink">New here?</span>{" "}<Link to="/register" className="font-semibold text-brand-700 hover:underline">Create a customer account</Link>. You can also request a quote without an account.
      </div>
      <div className="mt-6 flex items-center justify-center gap-2 text-[10px] text-muted">
        <LockKeyhole className="h-3 w-3" /> Your sign-in is kept private and secure.
      </div>
    </AuthShell>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((state) => state.setSession);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values: z.infer<typeof registerSchema>) => {
    setError(null);
    try {
      const data = await apiPost<{ user: SessionUser; accessToken: string }>("/auth/register", values);
      setSession(data.user, data.accessToken);
      toast.success("Your account is ready.");
      navigate("/portal", { replace: true });
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  };

  return (
    <AuthShell title="Create your account." subtitle="Keep quotations, payments and installation records together. Confirming your email keeps your account safe.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name" htmlFor="register-first" error={errors.firstName?.message}>
            <Input id="register-first" autoComplete="given-name" placeholder="First name" {...register("firstName")} />
          </Field>
          <Field label="Last name" htmlFor="register-last" error={errors.lastName?.message}>
            <Input id="register-last" autoComplete="family-name" placeholder="Last name" {...register("lastName")} />
          </Field>
        </div>
        <Field label="Email address" htmlFor="register-email" error={errors.email?.message}>
          <Input id="register-email" type="email" autoComplete="email" placeholder="you@example.com" {...register("email")} />
        </Field>
        <Field label="Phone number" htmlFor="register-phone" error={errors.phone?.message}>
          <Input id="register-phone" inputMode="tel" autoComplete="tel" placeholder="+234 800 000 0000" {...register("phone")} />
        </Field>
        <Field label="Password" htmlFor="register-password" error={errors.password?.message} hint="At least 8 characters, one uppercase letter and one number.">
          <div className="relative">
            <Input id="register-password" type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="Choose a password" className="pr-11" {...register("password")} />
            <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted" aria-label={showPassword ? "Hide password" : "Show password"}>
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Field>
        {error ? <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs leading-5 text-red-700">{error}</p> : null}
        <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>Create account <ArrowRight className="h-4 w-4" /></Button>
      </form>
      <p className="mt-6 text-center text-[11px] text-muted">
        Already have an account? <Link to="/login" className="font-semibold text-brand-700 hover:underline">Sign in</Link>
      </p>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof forgotPasswordSchema>>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (values: z.infer<typeof forgotPasswordSchema>) => {
    setError(null);
    try {
      await apiPost("/auth/forgot-password", values);
      setSent(true);
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  };

  return (
    <AuthShell title="Reset your password." subtitle="Enter the email linked to your account. If it is registered, we will send a secure reset link.">
      {sent ? (
        <div className="rounded-2xl border border-line bg-canvas p-6">
          <CheckCircle2 className="h-8 w-8 text-brand-700" />
          <h2 className="mt-4 font-display text-xl font-semibold">Check your inbox.</h2>
          <p className="mt-2 text-sm leading-7 text-muted">If that email is registered, a reset link is on its way. The link expires in 30 minutes.</p>
          <Link to="/login" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-brand-800">Back to sign in <ArrowRight className="h-4 w-4" /></Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <Field label="Email address" htmlFor="forgot-email" error={errors.email?.message}>
            <Input id="forgot-email" type="email" autoComplete="email" placeholder="you@example.com" {...register("email")} />
          </Field>
          {error ? <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">{error}</p> : null}
          <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>Send reset link</Button>
          <Link to="/login" className="flex items-center justify-center gap-2 text-[11px] font-semibold text-muted hover:text-ink"><ArrowLeft className="h-3.5 w-3.5" /> Back to sign in</Link>
        </form>
      )}
    </AuthShell>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof resetPasswordSchema>>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token },
  });

  const onSubmit = async (values: z.infer<typeof resetPasswordSchema>) => {
    setError(null);
    try {
      await apiPost("/auth/reset-password", values);
      setDone(true);
      setTimeout(() => navigate("/login"), 2500);
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  };

  return (
    <AuthShell title="Choose a new password." subtitle={token ? "Use a strong password you have not used elsewhere." : "This link is not complete. Please request a new reset link to continue."}>
      {done ? (
        <div className="rounded-2xl border border-line bg-canvas p-6">
          <CheckCircle2 className="h-8 w-8 text-brand-700" />
          <h2 className="mt-4 font-display text-xl font-semibold">Password changed.</h2>
          <p className="mt-2 text-sm leading-7 text-muted">You can now sign in with your new password. Taking you to sign in…</p>
        </div>
      ) : token ? (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <input type="hidden" {...register("token")} />
          <Field label="New password" htmlFor="reset-password" error={errors.password?.message} hint="At least 8 characters, one uppercase letter and one number.">
            <Input id="reset-password" type="password" autoComplete="new-password" placeholder="New password" {...register("password")} />
          </Field>
          {error ? <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">{error}</p> : null}
          <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>Change password</Button>
        </form>
      ) : (
        <Link to="/forgot-password"><Button className="w-full">Request a new link</Button></Link>
      )}
    </AuthShell>
  );
}

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const [state, setState] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");
  const setUser = useAuthStore((store) => store.setUser);
  const token = params.get("token");

  useEffect(() => {
    if (!token) {
      setState("error");
      setMessage("This link is not complete. Please open the full link from your email.");
      return;
    }
    apiPost<{ user: SessionUser }>("/auth/verify-email", { token })
      .then((data) => {
        setState("success");
        setUser(data.user);
      })
      .catch((error) => {
        setState("error");
        setMessage(apiErrorMessage(error));
      });
  }, [token, setUser]);

  return (
    <AuthShell title={state === "success" ? "Email verified." : "Verifying your email."} subtitle="A confirmed email helps us protect your account and send you important updates.">
      <div className="rounded-2xl border border-line bg-canvas p-7 text-center">
        {state === "loading" ? <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-brand-900 border-t-transparent" /> : null}
        {state === "success" ? <CheckCircle2 className="mx-auto h-10 w-10 text-brand-700" /> : null}
        {state === "error" ? <ShieldCheck className="mx-auto h-10 w-10 text-red-600" /> : null}
        <h2 className="mt-5 font-display text-xl font-semibold">{state === "loading" ? "One moment…" : state === "success" ? "You are all set." : "We could not verify this link."}</h2>
        <p className="mt-2 text-sm leading-7 text-muted">{state === "success" ? "Your email is confirmed. Open your portal to continue." : state === "error" ? message : "Please wait while we confirm the link."}</p>
        {state !== "loading" ? (
          <Link to={state === "success" ? "/portal" : "/login"} className="mt-6 inline-block">
            <Button>{state === "success" ? "Open my portal" : "Back to sign in"}</Button>
          </Link>
        ) : null}
      </div>
    </AuthShell>
  );
}
