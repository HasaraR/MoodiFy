'use client';

import React, { useState } from 'react';

const CameraIcon = ({ className = "w-12 h-12" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.141.175C2.73 7.5 2 8.25 2 9.25v10.894c0 1 .73 1.75 2.045 1.775.384.063.761.12 1.141.175.686.1 1.326.587 1.567 1.14M16 5.75h2.183c1.308 0 2.092.898 2.185 1.975.032.468.048.946.048 1.426v12.7c0 .50-.037.985-.112 1.45-.069.54-.3 1.05-.786 1.272-.204.106-.402.157-.599.157H9m6.188-12.171c.533-1.175.588-4.208-.22-4.integrated" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-11.25a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75a2.25 2.25 0 100-4.5 2.25 2.25 0 000 4.5z" />
  </svg>
);

const CameraIconCustom = ({ className = "w-12 h-12" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="3" y="6" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
    <circle cx="12" cy="12" r="3.5" stroke="currentColor" strokeWidth="1.5" fill="none"/>
    <circle cx="17.5" cy="8" r="0.5" fill="currentColor"/>
  </svg>
);

const UploadIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
  </svg>
);

export default function Camera_AccessPage() {
  const [isVisible, setIsVisible] = React.useState(false);
  const [floatingElements, setFloatingElements] = React.useState<Array<{ id: number; left: string; top: string; delay: number; duration: number }>>([]);

  React.useEffect(() => {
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
  }, []);

  const handleCameraAccess = async () => {
    try {
      // Request camera access
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      console.log('Camera access granted', stream);
      
      // Stop the stream immediately (we just needed permission)
      stream.getTracks().forEach(track => track.stop());
      
      // Navigate to mood detection page using window.location
      window.location.href = '/detect-mood';
    } catch (error) {
      console.error('Camera access denied', error);
      alert('Camera access is required to detect your mood. Please allow camera access and try again.');
    }
  };

  const handleImageUpload = () => {
    // Trigger file input
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e: any) => {
      const file = e.target?.files?.[0];
      if (file) {
        console.log('Image uploaded:', file);
        // Navigate to the detection page
        window.location.href = '/detect-mood';
      }
    };
    input.click();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-800 text-white overflow-hidden relative flex items-center justify-center p-4">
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
          <h1 className="text-3xl md:text-4xl font-bold text-center mb-4 text-white">
            Camera Access Required
          </h1>

          {/* Description */}
          <p className="text-center text-white/70 mb-8 leading-relaxed text-base">
            We need camera access to detect your mood. This helps us provide personalized recommendations based on your current emotional state.
          </p>

          {/* Button Container */}
          <div className="space-y-4">
            {/* Allow Camera Access Button */}
            <button
              onClick={handleCameraAccess}
              className="w-full backdrop-blur-lg bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 border border-white/20 rounded-xl py-4 px-6 font-semibold text-white transition-all duration-300 transform hover:scale-105 hover:shadow-2xl hover:shadow-purple-500/30 flex items-center justify-center gap-3 group"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" />
              </svg>
              Allow Camera Access
            </button>

            {/* Upload Image Button */}
            <button
              onClick={handleImageUpload}
              className="w-full backdrop-blur-lg bg-white/5 hover:bg-white/10 border-2 border-white/30 hover:border-white/40 rounded-xl py-4 px-6 font-semibold text-white transition-all duration-300 transform hover:scale-105 hover:shadow-xl hover:shadow-white/10 flex items-center justify-center gap-3 group"
            >
              <UploadIcon className="w-5 h-5 group-hover:translate-y-1 transition-transform duration-300" />
              Upload Image Instead
            </button>
          </div>

          {/* Privacy Notice */}
          <p className="text-center text-white/50 text-sm mt-6 pt-6 border-t border-white/10">
            Your privacy is important. We don't store or share your images.
          </p>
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