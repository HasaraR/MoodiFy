'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';

const EMOJIS: Record<string, string> = {
  'Angry': '😠',
  'Disgust': '🤢',
  'Fear': '😨',
  'Happy': '😊',
  'Neutral': '😐',
  'Sad': '😢',
  'Surprise': '😲'
};

interface MoodResult {
  emotion: string;
  confidence: number;
}

// Upload Icon SVG
const UploadIcon = ({ className = "w-24 h-24" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
  </svg>
);

// Small Upload Icon for Button
const SmallUploadIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
    <path d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM6.293 6.707a1 1 0 010-1.414l3-3a1 1 0 011.414 0l3 3a1 1 0 01-1.414 1.414L11 5.414V13a1 1 0 11-2 0V5.414L7.707 6.707a1 1 0 01-1.414 0z" />
  </svg>
);

export default function UploadImagePage() {
  const [isVisible, setIsVisible] = useState(false);
  const [floatingElements, setFloatingElements] = useState<Array<{ id: number; left: string; top: string; delay: number; duration: number }>>([]);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [results, setResults] = useState<MoodResult[]>([]);

  const handleAnalyze = async () => {
    if (!selectedImage) return;
    setIsAnalyzing(true);
    setResults([]);
    try {
      // Compress the image before pushing to the Python API
      const canvas = document.createElement('canvas');
      const img = new window.Image();
      img.src = selectedImage;
      
      await new Promise((resolve) => { img.onload = resolve; });
      
      let targetWidth = img.width;
      let targetHeight = img.height;
      if (Math.max(targetWidth, targetHeight) > 400) {
        const ratio = 400 / Math.max(targetWidth, targetHeight);
        targetWidth *= ratio;
        targetHeight *= ratio;
      }
      
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0, targetWidth, targetHeight);
      
      const smallImage = canvas.toDataURL('image/jpeg', 0.8);

      const res = await fetch('/api/detect-mood', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: smallImage })
      });
      const data = await res.json();
      if (data.success && data.results && data.results.length > 0) {
        sessionStorage.setItem('moodResults', JSON.stringify(data.results));
        window.location.href = '/mood-results';
      } else {
        alert(data.error || 'No face detected or failed to analyze.');
      }
    } catch (error) {
      console.error(error);
      alert('Error connecting to mood detector.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  useEffect(() => {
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

  const handleImageUpload = (file: File) => {
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setSelectedImage(e.target?.result as string);
        setResults([]);
      };
      reader.readAsDataURL(file);
    } else {
      alert('Please upload a valid image file');
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleImageUpload(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleImageUpload(file);
    }
  };

  const triggerFileInput = () => {
    const input = document.getElementById('file-input') as HTMLInputElement;
    input?.click();
  };

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-800 text-white overflow-y-auto overflow-x-hidden">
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

      {/* Main content */}
      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-6 py-12 scale-90 origin-center">

        {/* Header */}
        <div className={`text-center mb-8 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-10'}`}>
          <h1 className="text-5xl md:text-6xl font-bold mb-4">Detect Your Mood</h1>
          <p className="text-xl text-white/70">Upload a clear photo to analyze your emotional state</p>
        </div>

        {/* Upload Container */}
        <div className={`relative w-full max-w-4xl mb-8 transition-all duration-1000 delay-300 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
          {/* Glassmorphic frame */}
          <div
            className={`relative backdrop-blur-2xl bg-white/10 border-4 ${isDragging ? 'border-purple-400/60' : 'border-white/20'} rounded-3xl overflow-hidden shadow-2xl aspect-video transition-all duration-300 cursor-pointer`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={triggerFileInput}
          >
            {selectedImage ? (
              // Display uploaded image
              <Image
                src={selectedImage}
                alt="Uploaded"
                fill
                className="object-contain"
              />
            ) : (
              // Upload placeholder
              <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-purple-900/50 to-pink-900/50">
                <UploadIcon className="w-32 h-32 text-white/40 mb-6" />
                <p className="text-2xl text-white/60 font-medium mb-2">No Image Selected</p>
                <p className="text-lg text-white/50">Click the button below to upload a photo</p>
              </div>
            )}
          </div>
        </div>

        {/* Buttons Container */}
        <div className={`flex flex-wrap justify-center gap-6 mt-2 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'} transition-all duration-1000 delay-500`}>
          {/* Upload Button */}
          <button
            onClick={triggerFileInput}
            className="group relative px-10 py-4 backdrop-blur-xl bg-purple-600/30 border-2 border-purple-400/40 rounded-2xl text-xl font-semibold hover:bg-purple-600/40 transition-all duration-300 hover:transform hover:scale-105 hover:shadow-2xl hover:shadow-purple-500/40 flex items-center gap-4"
          >
            <SmallUploadIcon className="w-6 h-6" />
            <span className="relative z-10">Upload Image</span>
          </button>

          {/* Hidden file input */}
          <input
            id="file-input"
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />

          {/* Analyze button - shown after upload */}
          {selectedImage && (
            <button
              onClick={handleAnalyze}
              disabled={isAnalyzing}
              className={`px-10 py-4 backdrop-blur-xl bg-pink-600/40 border-2 border-pink-400/50 rounded-2xl text-xl font-semibold transition-all duration-300 hover:bg-pink-600/50 hover:transform hover:scale-105 hover:shadow-2xl hover:shadow-pink-500/50 disabled:opacity-50`}
            >
              {isAnalyzing ? "Analyzing..." : "Analyze Mood"}
            </button>
          )}
        </div>

        {/* Results */}
        {results.length > 0 && (
          <div className="mt-8 flex gap-4 justify-center flex-wrap">
            {results.map((r, idx) => (
              <div key={idx} className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-2xl p-6 shadow-xl min-w-[200px]">
                <span className="block text-white/60 text-sm uppercase tracking-widest mb-2">Detected</span>
                <span className="text-4xl block mb-2">{EMOJIS[r.emotion] || '❔'}</span>
                <span className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-pink-300 to-indigo-300">
                  {r.emotion}
                </span>
                <span className="block mt-2 text-white/50 text-sm">
                  Confidence: {r.confidence.toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Info text */}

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