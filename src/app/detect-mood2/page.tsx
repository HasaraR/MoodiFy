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
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-x-hidden bg-[#f3f8f6] px-4 py-5 text-slate-800">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(45,180,146,0.12),transparent_42%),linear-gradient(135deg,#f3f8f6,#edf5f2)]" />

      <div className="relative z-10 w-full max-w-[640px]">
        <header className={`mb-4 text-center transition-all duration-700 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}>
          <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.2em] text-teal-700">Mood check-in</p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Detect Your Mood</h1>
          <p className="mx-auto mt-1.5 max-w-lg text-xs leading-5 text-slate-600">
            Upload a clear photo to analyze your emotional state.
          </p>
        </header>

        <div className={`mb-4 transition-all duration-700 delay-100 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}>
          <div
            className={`relative aspect-video w-full cursor-pointer overflow-hidden rounded-2xl border-2 bg-white shadow-[0_16px_44px_rgba(27,65,56,0.12)] transition-colors ${
              isDragging ? 'border-teal-600 ring-4 ring-teal-100' : 'border-slate-200 hover:border-teal-300'
            }`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={triggerFileInput}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                triggerFileInput();
              }
            }}
            role="button"
            tabIndex={0}
            aria-label={selectedImage ? 'Choose a different image' : 'Choose an image to upload'}
          >
            {selectedImage ? (
              <Image src={selectedImage} alt="Selected image for mood detection" fill sizes="(max-width: 640px) 100vw, 640px" className="object-contain" />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-teal-50 to-cyan-50">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-teal-700 shadow-sm ring-1 ring-teal-100">
                  <UploadIcon className="h-7 w-7" />
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-800">Drop an image here</p>
                <p className="text-xs text-slate-500">or use the button below to browse</p>
              </div>
            )}
          </div>
        </div>

        <div className={`flex flex-wrap justify-center gap-2.5 transition-all duration-700 delay-200 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}>
          <button
            type="button"
            onClick={triggerFileInput}
            className="flex min-h-10 items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-teal-800 focus:outline-none focus:ring-4 focus:ring-teal-100"
          >
            <SmallUploadIcon className="h-4 w-4" />
            Upload Image
          </button>

          <input
            id="file-input"
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />

          {selectedImage && (
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={isAnalyzing}
              className="min-h-10 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-teal-100 disabled:cursor-wait disabled:opacity-60"
            >
              {isAnalyzing ? "Analyzing..." : "Analyze Mood"}
            </button>
          )}
        </div>

        {results.length > 0 && (
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            {results.map((result, index) => (
              <div key={index} className="min-w-[160px] rounded-xl border border-slate-200 bg-white p-4 text-center shadow-sm">
                <span className="block text-[10px] font-bold uppercase tracking-widest text-slate-500">Detected</span>
                <span className="my-1.5 block text-3xl">{EMOJIS[result.emotion] || '❔'}</span>
                <span className="block text-xl font-bold text-teal-800">{result.emotion}</span>
                <span className="mt-1 block text-xs text-slate-500">Confidence: {result.confidence.toFixed(1)}%</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}