import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, Eye, EyeOff, Loader2, LogIn, ShieldCheck } from "lucide-react";
import { demoCredentials, login } from "@/api/auth.api";
import { signInSession, useAuthSession, useAuthStore } from "@/infrastructure/auth/auth-store";
import { JsmLogo } from "@/components/common/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";

const loginSchema = z.object({
  email: z.string().min(1, "Email or username is required"),
  password: z.string().min(1, "Password is required"),
  remember: z.boolean(),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const navigate = useNavigate();
  const session = useAuthSession();
  const sessionExpired = useAuthStore((s) => s.sessionExpired);
  const clearExpiredFlag = useAuthStore((s) => s.clearExpiredFlag);

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", remember: true },
  });

  if (session?.user) {
    return <Navigate to="/dashboard" replace />;
  }

  const rememberChecked = watch("remember");

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    clearExpiredFlag();
    try {
      const response = await login({ email: values.email, password: values.password });
      signInSession(response.token, response.user, values.remember, {
        refreshToken: response.refreshToken,
        expiresAt: response.expiresAt,
      });
      navigate("/dashboard", { replace: true });
    } catch (error) {
      setServerError(error instanceof Error ? error.message : "Sign-in failed. Please try again.");
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Brand panel */}
      <div className="brand-gradient relative hidden flex-col justify-between overflow-hidden p-12 text-white lg:flex">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-40 -top-40 size-[480px] rounded-full bg-white/5"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-56 -left-24 size-[420px] rounded-full bg-brand-cyan/15"
        />

        <div className="relative">
          <div className="inline-flex items-center">
            <JsmLogo className="h-16 w-auto" />
          </div>
          <p className="mt-4 text-sm font-medium tracking-wide text-white/80">
            Jai Sai Maruthi Surgicals · Delivery Challan Management System
          </p>
        </div>

        <div className="relative">
          <h1 className="max-w-md text-4xl font-bold leading-tight tracking-tight">
            Delivery Challan & Consignment Management
          </h1>
          <p className="mt-4 max-w-md text-base text-white/75">
            Tablet-ready implant barcode scanning, guided Delivery Challan generation, hospital
            acknowledgements, and TallyPrime synchronization.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-white/85">
            {[
              "Bluetooth & camera GS1 barcode scanning with expiry enforcement",
              "Guided DC validation, idempotent generation, and safe Tally retry",
              "Offline scan queue with ordered synchronization on reconnect",
            ].map((point) => (
              <li key={point} className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand-cyan" aria-hidden />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/50">
          Internal staff application · Role-based access provisioned by Admin
        </p>
      </div>

      {/* Login form */}
      <div className="flex items-center justify-center bg-background px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex flex-col items-center text-center lg:hidden">
            <div className="inline-flex items-center">
              <JsmLogo className="h-12 w-auto" />
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-8 soft-shadow">
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              Sign in to JSM DCMS
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Use the credentials issued by your administrator.
            </p>

            {sessionExpired && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2.5 text-sm text-warning"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>Your session expired. Please sign in again to continue.</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-5" noValidate>
              <div className="space-y-2">
                <Label htmlFor="email">Email or username</Label>
                <Input
                  id="email"
                  type="text"
                  autoComplete="username"
                  placeholder="you@jsm.local"
                  className="h-11"
                  aria-invalid={!!errors.email}
                  {...register("email")}
                />
                {errors.email && (
                  <p className="text-xs font-medium text-destructive">{errors.email.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
                    aria-pressed={showPassword}
                  >
                    {showPassword ? (
                      <EyeOff className="size-3.5" aria-hidden />
                    ) : (
                      <Eye className="size-3.5" aria-hidden />
                    )}
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="h-11"
                  aria-invalid={!!errors.password}
                  {...register("password")}
                />
                {errors.password && (
                  <p className="text-xs font-medium text-destructive">{errors.password.message}</p>
                )}
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
                <Checkbox
                  checked={rememberChecked}
                  onCheckedChange={(checked) => setValue("remember", checked === true)}
                  aria-label="Remember me"
                />
                Remember me
              </label>

              {serverError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>{serverError}</span>
                </div>
              )}

              <Button type="submit" className="h-11 w-full text-base" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                    Signing in…
                  </>
                ) : (
                  <>
                    <LogIn className="size-4" aria-hidden />
                    Sign In
                  </>
                )}
              </Button>
            </form>
          </div>

          {import.meta.env["VITE_USE_MOCK_API"] !== "false" && (
            <div className="mt-4 rounded-xl border border-border bg-card px-4 py-3 text-xs text-muted-foreground">
              <p className="font-semibold text-foreground">Development Quick Fill (Mock Stage):</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {[
                  { label: "Admin", email: demoCredentials.email },
                  { label: "Operator", email: "storekeeper@jsm.local" },
                  { label: "Delivery", email: "delivery@jsm.local" },
                ].map((preset) => (
                  <button
                    key={preset.email}
                    type="button"
                    onClick={() => {
                      setValue("email", preset.email);
                      setValue("password", demoCredentials.password);
                    }}
                    className="rounded-md border border-border bg-muted/60 px-2.5 py-1 font-medium text-foreground hover:bg-accent"
                  >
                    {preset.label} ({preset.email})
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

