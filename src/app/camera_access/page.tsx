'use client';

import React from 'react';
import { useRouter } from 'next/navigation';

// Back Arrow Icon
const BackArrowIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
  </svg>
);

// Camera Icon
const CameraIconCustom = ({ className = "w-12 h-12" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="3" y="6" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none" />
    <circle cx="12" cy="12" r="3.5" stroke="currentColor" strokeWidth="1.5" fill="none" />
    <circle cx="17.5" cy="8" r="0.5" fill="currentColor" />
  </svg>
);

// Upload Icon
const UploadIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
  </svg>
);

export default function CameraAccessPage() {
  const router = useRouter();
  const [isVisible, setIsVisible] = React.useState(false);
  const [floatingElements, setFloatingElements] = React.useState<Array<{ id: number; left: string; top: string; delay: number; duration: number }>>([]);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(true);

      // Generate floating glassmorphic elements
      const elements = Array.from({ length: 8 }, (_, i) => ({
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

  const handleCameraAccess = async () => {
    try {
      // First attempt: Try with preferred facingMode
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      console.log('Camera access granted', stream);
      stream.getTracks().forEach(track => track.stop());
      router.push('/detect-mood');
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      
      // Fallback: Try with generic video true if "user" camera isn't found
      if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: true });
          console.log('Camera access granted (fallback)', stream);
          stream.getTracks().forEach(track => track.stop());
          router.push('/detect-mood');
          return;
        } catch (fallbackErr) {
          console.error('Fallback camera access failed', fallbackErr);
        }
      }

      console.error('Camera access error', error);
      if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
        alert('Could not start video source. This usually happens because your camera is already being used by another application (like Zoom, Teams, or another browser tab). Please close those apps and try again.');
      } else if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        alert('Camera access was denied. Please allow camera access in your browser settings to continue.');
      } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
        alert('No camera detected. Please ensure your camera is connected and recognized by your system.');
      } else {
        alert('An error occurred while accessing the camera. Please ensure your camera is connected and try again.');
      }
    }
  };

  const handleImageUpload = () => {
    // Navigate to detect-mood2 page
    router.push('/detect-mood2');
  };

  const handleBack = () => {
    // Navigate back to login page
    router.push('/loginpage');
  };

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-800 text-white overflow-hidden">
      {/* Animated gradient background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse"></div>
        <div className="absolute top-1/3 -right-20 w-96 h-96 bg-pink-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse" style={{ animationDelay: '2s' }}></div>
        <div className="absolute -bottom-32 left-1/3 w-96 h-96 bg-indigo-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse" style={{ animationDelay: '4s' }}></div>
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

      {/* Content Wrapper with scaling */}
      <div className="relative z-10 w-full h-full flex items-center justify-center scale-90 origin-center">
        {/* Back Button - Top Left */}
        <button
          onClick={handleBack}
          className={`absolute top-6 left-6 z-20 backdrop-blur-xl bg-white/10 hover:bg-white/20 border-2 border-white/30 hover:border-white/40 rounded-xl p-3 transition-all duration-300 hover:scale-110 hover:shadow-xl hover:shadow-white/20 ${isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-10'}`}
          aria-label="Go back to login"
        >
          <BackArrowIcon className="w-6 h-6 text-white" />
        </button>

        {/* Main glassmorphic card */}
        <div className={`relative z-10 w-full max-w-md transition-all duration-1000 ${isVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}>
          <div className="backdrop-blur-2xl bg-white/10 border-2 border-white/20 rounded-3xl p-8 shadow-2xl hover:shadow-3xl transition-shadow duration-300">

            {/* Camera Icon */}
            <div className="flex justify-center mb-6">
              <div className="w-24 h-24 bg-gradient-to-br from-purple-500/30 to-pink-500/30 rounded-full flex items-center justify-center backdrop-blur-lg border border-white/20">
                <CameraIconCustom className="w-12 h-12 text-white" />
              </div>
            </div>

            {/* Heading */}
            <h1 className="text-3xl font-bold text-center mb-3 text-white">
              Choose Your Method
            </h1>

            {/* Description */}
            <p className="text-center text-white/70 mb-8 leading-relaxed text-sm">
              How would you like to detect your mood today? Choose one of the options below to get started.
            </p>

            {/* Button Container */}
            <div className="space-y-4">
              {/* Allow Camera Access Button */}
              <button
                onClick={handleCameraAccess}
                className="w-full backdrop-blur-lg bg-linear-to-r from-purple-500/80 to-pink-500/80 hover:from-purple-600 hover:to-pink-600 border border-white/20 rounded-xl py-3.5 px-6 font-semibold text-white transition-all duration-300 transform hover:scale-105 hover:shadow-2xl hover:shadow-purple-500/30 flex items-center justify-center gap-3 group"
              >
                <CameraIconCustom className="w-5 h-5" />
                Detect via Camera
              </button>

              {/* Upload Image Button */}
              <button
                onClick={handleImageUpload}
                className="w-full backdrop-blur-lg bg-white/5 hover:bg-white/10 border-2 border-white/30 hover:border-white/40 rounded-xl py-3.5 px-6 font-semibold text-white transition-all duration-300 transform hover:scale-105 hover:shadow-xl hover:shadow-white/10 flex items-center justify-center gap-3 group"
              >
                <UploadIcon className="w-5 h-5 group-hover:translate-y-1 transition-transform duration-300" />
                Upload Image Instead
              </button>

              {/* Mood Journal Button */}
              <button
                onClick={() => router.push('/journal')}
                className="w-full backdrop-blur-lg bg-white/5 hover:bg-white/10 border-2 border-white/30 hover:border-white/40 rounded-xl py-3.5 px-6 font-semibold text-white transition-all duration-300 transform hover:scale-105 hover:shadow-xl hover:shadow-white/10 flex items-center justify-center gap-3 group"
              >
                <svg className="w-5 h-5 text-purple-300" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
                Write in Journal
              </button>
            </div>

            {/* Privacy Notice */}
            <p className="text-center text-white/50 text-xs mt-6 pt-6 border-t border-white/10 italic">
              Your privacy is important. No sensitive data is stored on our servers.
            </p>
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