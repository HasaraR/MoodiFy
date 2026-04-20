'use client';

import React, { useState, useEffect, useRef } from 'react';

// Camera Icon SVG
const CameraIcon = ({ className = "w-8 h-8" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

export default function DetectmoodPage() {
  const [isVisible, setIsVisible] = useState(false);
  const [floatingElements, setFloatingElements] = useState<Array<{ id: number; left: string; top: string; delay: number; duration: number }>>([]);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [mood, setMood] = useState<string | null>(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const faceApiRef = useRef<any>(null);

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

    // Load Models
    const loadModels = async () => {
      try {
        console.log("Loading models...");
        const faceapi = await import('@vladmandic/face-api');
        faceApiRef.current = faceapi;

        const modelPath = '/models';
        await Promise.all([
          faceapi.nets.ssdMobilenetv1.loadFromUri(modelPath),
          faceapi.nets.faceLandmark68Net.loadFromUri(modelPath),
          faceapi.nets.faceExpressionNet.loadFromUri(modelPath)
        ]);
        setModelsLoaded(true);
        console.log("Models loaded successfully");
      } catch (error) {
        console.error("Failed to load models:", error);
      }
    };
    loadModels();

    // Cleanup camera on unmount
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
      clearTimeout(timer);
    };
  }, [stream]);

  // Sync video element with stream when camera becomes active
  useEffect(() => {
    if (isCameraActive && stream && videoRef.current) {
      videoRef.current.srcObject = stream;
    }
  }, [isCameraActive, stream]);

  const startCamera = async () => {
    setIsCameraActive(true);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      setIsCameraActive(false);
      alert('Unable to access camera. Please ensure camera permissions are granted.');
    }
  };

  const handleDetectMood = async () => {
    if (!videoRef.current || !canvasRef.current || !modelsLoaded || !faceApiRef.current) return;

    setIsDetecting(true);
    setMood("Allocating facial landmarks...");

    const faceapi = faceApiRef.current;

    // Detection loop
    const detect = async () => {
      if (!videoRef.current || !canvasRef.current || !isCameraActive) return;

      const video = videoRef.current;

      // Detect face with expressions
      try {
        const detections = await faceapi.detectAllFaces(video, new faceapi.SsdMobilenetv1Options())
          .withFaceLandmarks()
          .withFaceExpressions();

        if (detections.length > 0) {
          // Get dominant expression
          const expressions = detections[0].expressions;
          const sorted = Object.entries(expressions).sort((a: any, b: any) => b[1] - a[1]);
          const dominant = sorted[0];

          setMood(dominant[0]); // e.g., 'happy', 'sad'
        }
      } catch (err) {
        console.error("Detection error:", err);
      }

      if (isCameraActive) {
        requestAnimationFrame(detect);
      }
    };

    detect();
  };

  return (
    <div className="fixed inset-0 bg-linear-to-br from-indigo-900 via-purple-900 to-pink-800 text-white overflow-hidden">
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

      {/* Main content with scaling and scroll */}
      <div className="relative z-10 w-full h-full overflow-y-auto overflow-x-hidden">
        <div className="flex flex-col items-center justify-center min-h-screen px-6 py-12 scale-90 origin-center">

          {/* Header */}
          <div className={`text-center mb-8 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-10'}`}>
            <h1 className="text-5xl md:text-6xl font-bold mb-4">Detect Your Mood</h1>
            <p className="text-xl text-white/70">Position your face in the frame for accurate detection</p>
          </div>

          {/* Camera Container */}
          <div className={`relative w-full max-w-4xl mb-8 transition-all duration-1000 delay-300 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
            {/* Glassmorphic frame */}
            <div className="relative backdrop-blur-2xl bg-white/10 border-4 border-white/20 rounded-3xl overflow-hidden shadow-2xl aspect-video">

              {/* Corner brackets */}
              <div className="absolute top-4 left-4 w-16 h-16 border-t-4 border-l-4 border-white/60 rounded-tl-2xl pointer-events-none z-20"></div>
              <div className="absolute top-4 right-4 w-16 h-16 border-t-4 border-r-4 border-white/60 rounded-tr-2xl pointer-events-none z-20"></div>
              <div className="absolute bottom-4 left-4 w-16 h-16 border-b-4 border-l-4 border-white/60 rounded-bl-2xl pointer-events-none z-20"></div>
              <div className="absolute bottom-4 right-4 w-16 h-16 border-b-4 border-r-4 border-white/60 rounded-br-2xl pointer-events-none z-20"></div>

              {/* Video element or placeholder */}
              {isCameraActive ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-purple-900/50 to-pink-900/50">
                  <CameraIcon className="w-32 h-32 text-white/40 mb-4" />
                  <p className="text-2xl text-white/60 font-medium">Live Camera Feed</p>
                </div>
              )}
            </div>
          </div>

        {/* Detect Button */}
        <button
          onClick={isCameraActive ? handleDetectMood : startCamera}
          disabled={isDetecting || (isCameraActive && !modelsLoaded)}
          className={`group relative px-12 py-5 backdrop-blur-xl bg-purple-600/30 border-2 border-purple-400/40 rounded-2xl text-2xl font-semibold hover:bg-purple-600/40 transition-all duration-300 hover:transform hover:scale-105 hover:shadow-2xl hover:shadow-purple-500/40 flex items-center gap-4 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'} transition-all duration-1000 delay-500 disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          <CameraIcon className="w-8 h-8" />
          <span className="relative z-10">
            {isCameraActive
              ? (modelsLoaded ? (isDetecting ? 'Detecting...' : 'Detect Mood') : 'Loading Models...')
              : 'Start Camera'}
          </span>
        </button>

        {/* Info text */}
        <p className={`mt-8 text-white/60 text-center transition-all duration-1000 delay-700 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
          Ensure good lighting for better detection accuracy
        </p>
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