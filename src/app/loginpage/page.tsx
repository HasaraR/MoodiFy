'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { z } from 'zod';

const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const signupSchema = loginSchema.extend({
  name: z.string().min(2, "Name must be at least 2 characters"),
  confirmPassword: z.string()
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type LoginFormData = z.infer<typeof loginSchema> & { confirmPassword?: string; name?: string };

// Google Icon SVG
const GoogleIcon = () => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
  </svg>
);

export default function LoginPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [errors, setErrors] = useState<Partial<LoginFormData>>({});
  const [authError, setAuthError] = useState<string | null>(null);

  const router = useRouter();

  const { loginWithEmail, signupWithEmail, signInWithGoogle } = useAuth();

  useEffect(() => {
    // Small delay to ensure animation triggers after mount
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  const handleLogin = async () => {
    setErrors({});
    setAuthError(null);
    setIsLoading(true);

    // Validate input
    const schema = isSignUp ? signupSchema : loginSchema;
    const data = isSignUp ? { email, password, confirmPassword, name } : { email, password };

    // safeParse types are slightly different for login vs signup, so we cast data to any or handle appropriately
    const result = schema.safeParse(data);

    if (!result.success) {
      const fieldErrors = result.error.flatten().fieldErrors;
      setErrors({
        email: fieldErrors.email?.[0],
        password: fieldErrors.password?.[0],
        confirmPassword: (fieldErrors as Record<string, string[] | undefined>).confirmPassword?.[0],
        name: (fieldErrors as Record<string, string[] | undefined>).name?.[0]
      });
      setIsLoading(false);
      return;
    }

    try {
      if (isSignUp) {
        await signupWithEmail(email, password, name);
      } else {
        await loginWithEmail(email, password);
      }
      router.push('/camera_access');
    } catch (error: unknown) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const err = error as any;
      console.error("Auth failed", err);
      let errorMessage = "Authentication failed.";

      if (err.code) {
        switch (err.code) {
          case 'auth/invalid-email':
            errorMessage = "Invalid email address.";
            break;
          case 'auth/user-disabled':
            errorMessage = "This user account has been disabled.";
            break;
          case 'auth/user-not-found':
            errorMessage = "No user found with this email.";
            break;
          case 'auth/wrong-password':
            errorMessage = "Incorrect password.";
            break;
          case 'auth/invalid-credential':
            errorMessage = "Invalid credentials provided.";
            break;
          case 'auth/email-already-in-use':
            errorMessage = "Email is already in use. Please login instead.";
            break;
          case 'auth/weak-password':
            errorMessage = "Password is too weak. It should be at least 6 characters.";
            break;
          case 'auth/operation-not-allowed':
            errorMessage = "Email/Password sign-in is not enabled. Please enable it in the Firebase Console.";
            break;
          default:
            // Show the actual error message for debugging
            errorMessage = `Error: ${err.message} (${err.code})`;
        }
      } else {
        errorMessage = `An unexpected error occurred: ${err.message}`;
      }
      setAuthError(errorMessage);
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      await signInWithGoogle();
      router.push('/camera_access');
    } catch (error: unknown) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const err = error as any;
      console.error("Google sign in failed", err);
      alert(`Google sign in failed: ${err.message}`);
    }
  };

  const handleSubmit = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleLogin();
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-y-auto bg-[#f3f8f6] px-4 py-3 text-slate-800">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(45,180,146,0.12),transparent_42%),linear-gradient(135deg,#f3f8f6,#edf5f2)]" />

      <div className={`relative z-10 w-full max-w-[360px] transition-all duration-700 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}>
        <div className="mb-1 flex justify-center">
          <Image
            src="/logo.png"
            alt="MoodiFy Logo"
            width={128}
            height={128}
            className="h-[106px] w-[106px] object-contain"
            priority
          />
        </div>

        <header className="mb-2 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Welcome to MoodiFy</h1>
          <p className="mt-1 text-xs text-slate-600">Sign in to continue your wellness journey</p>
        </header>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_16px_44px_rgba(27,65,56,0.12)]">
          <div className="space-y-3">
            {authError && (
              <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-center text-xs text-rose-800">
                {authError}
              </div>
            )}

            <div className={`overflow-hidden transition-all duration-300 ${isSignUp ? 'mb-0 max-h-24 opacity-100' : 'mb-0 max-h-0 opacity-0'}`}>
              <label htmlFor="name" className="mb-1 block text-xs font-semibold text-slate-700">
                Full Name
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={handleSubmit}
                className={`w-full rounded-lg border ${errors.name ? 'border-rose-400' : 'border-slate-200'} bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-50`}
                placeholder="Enter your name"
                disabled={!isSignUp}
              />
              {errors.name && <p className="mt-1 text-xs text-rose-700">{errors.name}</p>}
            </div>

            <div>
              <label htmlFor="email" className="mb-1 block text-xs font-semibold text-slate-700">Email</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={handleSubmit}
                className={`w-full rounded-lg border ${errors.email ? 'border-rose-400' : 'border-slate-200'} bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-50`}
                placeholder="Enter your email"
              />
              {errors.email && <p className="mt-1 text-xs text-rose-700">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="password" className="mb-1 block text-xs font-semibold text-slate-700">Password</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={handleSubmit}
                className={`w-full rounded-lg border ${errors.password ? 'border-rose-400' : 'border-slate-200'} bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-50`}
                placeholder="Enter your password"
              />
              {errors.password && <p className="mt-1 text-xs text-rose-700">{errors.password}</p>}
            </div>

            <div className={`overflow-hidden transition-all duration-300 ${isSignUp ? 'max-h-32 opacity-100' : 'max-h-0 opacity-0'}`}>
              <label htmlFor="confirmPassword" className="mb-1 block text-xs font-semibold text-slate-700">Confirm Password</label>
              <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                onKeyDown={handleSubmit}
                className={`w-full rounded-lg border ${errors.confirmPassword ? 'border-rose-400' : 'border-slate-200'} bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-50`}
                placeholder="Confirm your password"
                disabled={!isSignUp}
              />
              {errors.confirmPassword && <p className="mt-1 text-xs text-rose-700">{errors.confirmPassword}</p>}
            </div>

            <button
              type="button"
              onClick={handleLogin}
              disabled={isLoading}
              className="mt-1 min-h-10 w-full rounded-lg bg-teal-700 px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800 focus:outline-none focus:ring-4 focus:ring-teal-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoading ? 'Processing...' : (isSignUp ? 'Sign Up' : 'Login')}
            </button>

            <div className="flex items-center gap-3 py-1">
              <div className="h-px flex-1 bg-slate-200"></div>
              <span className="text-[11px] text-slate-500">Or continue with</span>
              <div className="h-px flex-1 bg-slate-200"></div>
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-teal-100"
            >
              <GoogleIcon />
              {isSignUp ? 'Sign up with Google' : 'Sign in with Google'}
            </button>
          </div>

          <div className="mt-4 border-t border-slate-100 pt-3 text-center">
            <button
              type="button"
              onClick={() => {
                setIsSignUp(!isSignUp);
                setErrors({});
                setAuthError(null);
              }}
              className="text-xs font-semibold text-teal-800 underline underline-offset-2 transition-colors hover:text-teal-950"
            >
              {isSignUp ? "Already have an account? Login" : "Don't have an account? Sign Up"}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}