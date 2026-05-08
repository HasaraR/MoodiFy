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
  <svg className="w-6 h-6" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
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
  const [floatingElements, setFloatingElements] = useState<Array<{ id: number; left: string; top: string; delay: number; duration: number }>>([]);

  const router = useRouter();

  const { loginWithEmail, signupWithEmail, signInWithGoogle } = useAuth();

  useEffect(() => {
    // Small delay to ensure animation triggers after mount
    const timer = setTimeout(() => {
      setIsVisible(true);

      // Generate floating glassmorphic elements
      const elements = Array.from({ length: 6 }, (_, i) => ({
        id: i,
        left: `${Math.random() * 100}%`,
        top: `${Math.random() * 100}%`,
        delay: Math.random() * 5,
        duration: 15 + Math.random() * 10
      }));
      setFloatingElements(elements);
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
    <div className="fixed inset-0 bg-linear-to-br from-slate-900 via-teal-900 to-cyan-900 text-white overflow-hidden">
      {/* Animated gradient background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-teal-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse"></div>
        <div className="absolute top-1/3 -right-20 w-96 h-96 bg-cyan-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse" style={{ animationDelay: '2s' }}></div>
        <div className="absolute -bottom-32 left-1/3 w-96 h-96 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse" style={{ animationDelay: '4s' }}></div>
      </div>

      {/* Floating glassmorphic shapes */}
      {floatingElements.map((el) => (
        <div
          key={el.id}
          className="absolute w-32 h-32 rounded-full backdrop-blur-xl bg-white/5 border border-white/10"
          style={{
            left: el.left,
            top: el.top,
            animation: `float ${el.duration}s ease-in-out infinite`,
            animationDelay: `${el.delay}s`
          }}
        />
      ))}

      {/* Login Container with scaling and scroll support */}
      <div className="relative z-10 w-full h-full overflow-y-auto overflow-x-hidden flex items-center justify-center py-8">
        <div className={`w-full max-w-md transition-all duration-1000 scale-90 origin-center ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
          {/* Logo with glassmorphic background */}
          <div className="flex justify-center mb-1">
            <div className="relative">
              <Image
                src="/logo.png"
                alt="MoodiFy Logo"
                width={256}
                height={256}
                className="relative z-10 w-48 h-48 md:w-64 md:h-64 object-contain filter brightness-0 invert opacity-95 drop-shadow-[0_0_25px_rgba(45,212,191,0.5)]"
                priority
              />
            </div>
          </div>

          {/* Header */}
          <div className="text-center mb-4">
            <h1 className="text-2xl md:text-3xl font-bold mb-2">Welcome to MoodiFy</h1>
            <p className="text-sm text-white/70">Sign in to continue your wellness journey</p>
          </div>

          {/* Login Form Container - Glassmorphism */}
          <div className="relative backdrop-blur-2xl bg-white/10 border-2 border-white/20 rounded-2xl p-5 md:p-8 shadow-2xl">
            <div className="space-y-3">
              {authError && (
                <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-3 text-red-200 text-sm text-center">
                  {authError}
                </div>
              )}
              {/* Name Field (Sign Up only) */}
              <div className={`transition-all duration-300 overflow-hidden ${isSignUp ? 'max-h-24 opacity-100 mb-0' : 'max-h-0 opacity-0 mb-0'}`}>
                <label htmlFor="name" className="block text-sm font-medium mb-1 text-white">
                  Full Name
                </label>
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={handleSubmit}
                  className={`w-full px-3 py-2 backdrop-blur-xl bg-white/10 border-2 ${errors.name ? 'border-red-500/50' : 'border-white/20'} rounded-lg text-white text-sm placeholder-white/50 focus:outline-none focus:border-white/40 focus:bg-white/15 transition-all`}
                  placeholder="Enter your name"
                  disabled={!isSignUp}
                />
                {errors.name && <p className="text-red-300 text-sm mt-1">{errors.name}</p>}
              </div>

              {/* Email Field */}
              <div>
                <label htmlFor="email" className="block text-sm font-medium mb-1 text-white">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyDown={handleSubmit}
                  className={`w-full px-3 py-2 backdrop-blur-xl bg-white/10 border-2 ${errors.email ? 'border-red-500/50' : 'border-white/20'} rounded-lg text-white text-sm placeholder-white/50 focus:outline-none focus:border-white/40 focus:bg-white/15 transition-all`}
                  placeholder="Enter your email"
                />
                {errors.email && <p className="text-red-300 text-sm mt-1">{errors.email}</p>}
              </div>

              {/* Password Field */}
              <div>
                <label htmlFor="password" className="block text-sm font-medium mb-1 text-white">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={handleSubmit}
                  className={`w-full px-3 py-2 backdrop-blur-xl bg-white/10 border-2 ${errors.password ? 'border-red-500/50' : 'border-white/20'} rounded-lg text-white text-sm placeholder-white/50 focus:outline-none focus:border-white/40 focus:bg-white/15 transition-all`}
                  placeholder="Enter your password"
                />
                {errors.password && <p className="text-red-300 text-sm mt-1">{errors.password}</p>}
              </div>

              {/* Confirm Password Field (Sign Up only) */}
              <div className={`transition-all duration-300 overflow-hidden ${isSignUp ? 'max-h-32 opacity-100' : 'max-h-0 opacity-0'}`}>
                <label htmlFor="confirmPassword" className="block text-sm font-medium mb-1 text-white">
                  Confirm Password
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  onKeyDown={handleSubmit}
                  className={`w-full px-3 py-2 backdrop-blur-xl bg-white/10 border-2 ${errors.confirmPassword ? 'border-red-500/50' : 'border-white/20'} rounded-lg text-white text-sm placeholder-white/50 focus:outline-none focus:border-white/40 focus:bg-white/15 transition-all`}
                  placeholder="Confirm your password"
                  disabled={!isSignUp}
                />
                {errors.confirmPassword && <p className="text-red-300 text-sm mt-1">{errors.confirmPassword}</p>}
              </div>

              {/* Login Button */}
              <button
                onClick={handleLogin}
                disabled={isLoading}
                className="w-full py-2.5 mt-4 backdrop-blur-xl bg-white/20 hover:bg-white/30 border-2 border-white/30 rounded-lg text-base font-semibold transition-all duration-300 hover:transform hover:scale-[1.02] hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? 'Processing...' : (isSignUp ? 'Sign Up' : 'Login')}
              </button>

              {/* Divider */}
              <div className="flex items-center gap-4 my-4">
                <div className="flex-1 h-px bg-white/20"></div>
                <span className="text-white/70 text-sm">Or continue with</span>
                <div className="flex-1 h-px bg-white/20"></div>
              </div>

              {/* Google Sign In */}
              <button
                onClick={handleGoogleLogin}
                className="w-full py-2.5 backdrop-blur-xl bg-white/10 border-2 border-white/30 hover:bg-white/20 rounded-lg text-sm font-semibold transition-all duration-300 hover:transform hover:scale-[1.02] hover:shadow-xl flex items-center justify-center gap-3"
              >
                <GoogleIcon />
                {isSignUp ? 'Sign up with Google' : 'Sign in with Google'}
              </button>
            </div>

            {/* Toggle Sign Up / Login */}
            <div className="mt-6 text-center">
              <button
                onClick={() => {
                  setIsSignUp(!isSignUp);
                  setErrors({});
                  setAuthError(null);
                }}
                className="text-white/80 hover:text-white underline transition-colors text-sm"
              >
                {isSignUp ? "Already have an account? Login" : "Don't have an account? Sign Up"}
              </button>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes float {
          0%, 100% {
            transform: translateY(0px) rotate(0deg);
          }
          33% {
            transform: translateY(-30px) rotate(5deg);
          }
          66% {
            transform: translateY(20px) rotate(-5deg);
          }
        }
      `}</style>
    </div>
  );
}