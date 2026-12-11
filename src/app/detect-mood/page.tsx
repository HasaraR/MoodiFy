'use client';

import React, { useState, useEffect, useRef } from 'react';

// Camera Icon SVG
const CameraIcon = ({ className = "w-8 h-8" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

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
  box: {
    x: number;
    y: number;
    w: number;
    h: number;
  };
}

export default function DetectmoodPage() {
  const [isVisible, setIsVisible] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [results, setResults] = useState<MoodResult[]>([]);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const processingRef = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 100);

    return () => {
      if (stream) stream.getTracks().forEach(track => track.stop());
      clearTimeout(timer);
    };
  }, [stream]);

  useEffect(() => {
    if (isCameraActive && stream && videoRef.current) {
      videoRef.current.srcObject = stream;
    }
  }, [isCameraActive, stream]);

  // Detection Loop via API Polling
  useEffect(() => {
    let intervalId: NodeJS.Timeout | number | undefined;
    if (isCameraActive && isDetecting) {
      intervalId = setInterval(async () => {
        if (processingRef.current || !videoRef.current || !canvasRef.current) return;
        
        const video = videoRef.current;
        if (video.readyState !== 4 || video.videoWidth === 0) return;
        
        processingRef.current = true;
        try {
          const canvas = canvasRef.current;
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d');
          
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const base64Img = canvas.toDataURL('image/jpeg', 0.7); // Compress sightly for speed
            
            const res = await fetch('/api/detect-mood', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ image: base64Img })
            });
            
            const data = await res.json();
            if (data.success && data.results && data.results.length > 0) {
              setResults(data.results);
              // Automatic navigation once a result is found
              sessionStorage.setItem('moodResults', JSON.stringify(data.results));
              window.location.href = '/mood-results';
            }
          }
        } catch (error) {
          console.error("Inference Error:", error);
        } finally {
          processingRef.current = false;
        }
      }, 500); // 2 fps processing
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [isCameraActive, isDetecting]);

  const startCamera = async () => {
    setCameraError('');
    try {
      let mediaStream: MediaStream;
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      } catch (error) {
        const errorName = error instanceof Error ? error.name : '';
        if (!['NotFoundError', 'DevicesNotFoundError', 'OverconstrainedError', 'NotReadableError', 'TrackStartError'].includes(errorName)) {
          throw error;
        }
        mediaStream = await navigator.mediaDevices.getUserMedia({ video: true });
      }

      setStream(mediaStream);
      setIsCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (error) {
      console.error('Error accessing camera:', error);
      setIsCameraActive(false);
      const errorName = error instanceof Error ? error.name : '';
      if (errorName === 'NotReadableError' || errorName === 'TrackStartError') {
        setCameraError('The camera is busy or unavailable. Close apps or tabs using it, then retry—or upload a photo instead.');
      } else if (errorName === 'NotAllowedError' || errorName === 'PermissionDeniedError') {
        setCameraError('Camera access was denied. Allow camera access in your browser settings, or upload a photo instead.');
      } else if (errorName === 'NotFoundError' || errorName === 'DevicesNotFoundError') {
        setCameraError('No camera was found. Connect a camera or upload a photo instead.');
      } else {
        setCameraError('Unable to access the camera. Retry or upload a photo instead.');
      }
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f3f8f6] px-4 py-5 text-slate-800">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(45,180,146,0.12),transparent_42%),linear-gradient(135deg,#f3f8f6,#edf5f2)]" />

      <div className={`relative z-10 w-full max-w-[720px] text-center transition-all duration-700 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'}`}>
        <header className="mb-4">
          <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.2em] text-teal-700">Mood check-in</p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Mood Detective</h1>
          <p className="mx-auto mt-1.5 max-w-xl text-xs leading-5 text-slate-600">
            Camera-based mood detection powered by our TensorFlow model.
          </p>
        </header>

        <div className="relative mx-auto aspect-video w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_16px_44px_rgba(27,65,56,0.12)]">
          <div className="pointer-events-none absolute left-3 top-3 z-20 h-6 w-6 rounded-tl-lg border-l-2 border-t-2 border-teal-500/70"></div>
          <div className="pointer-events-none absolute right-3 top-3 z-20 h-6 w-6 rounded-tr-lg border-r-2 border-t-2 border-teal-500/70"></div>
          <div className="pointer-events-none absolute bottom-3 left-3 z-20 h-6 w-6 rounded-bl-lg border-b-2 border-l-2 border-teal-500/70"></div>
          <div className="pointer-events-none absolute bottom-3 right-3 z-20 h-6 w-6 rounded-br-lg border-b-2 border-r-2 border-teal-500/70"></div>

          {isCameraActive ? (
            <div className="relative h-full w-full bg-slate-950">
              <video ref={videoRef} autoPlay playsInline muted className="absolute inset-0 h-full w-full object-cover" />
              <div className="pointer-events-none absolute inset-0">
                {results.map((result, index) => (
                  <div
                    key={index}
                    className="absolute flex flex-col items-start justify-end rounded-lg border-2 border-cyan-400 transition-all duration-300"
                    style={{
                      left: `${(result.box.x / canvasRef.current!.width) * 100}%`,
                      top: `${(result.box.y / canvasRef.current!.height) * 100}%`,
                      width: `${(result.box.w / canvasRef.current!.width) * 100}%`,
                      height: `${(result.box.h / canvasRef.current!.height) * 100}%`,
                    }}
                  >
                    <div className="-translate-y-9 whitespace-nowrap rounded-full bg-cyan-600 px-2.5 py-1 text-xs font-bold text-white shadow">
                      {EMOJIS[result.emotion] || '❔'} {result.emotion} ({result.confidence.toFixed(1)}%)
                    </div>
                  </div>
                ))}
              </div>
              <canvas ref={canvasRef} className="hidden" />
            </div>
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-teal-50 to-cyan-50">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-teal-700 shadow-sm ring-1 ring-teal-100">
                <CameraIcon className="h-7 w-7" />
              </div>
              <p className="text-xs text-slate-500">Your camera preview will appear here</p>
              {cameraError && (
                <p role="alert" className="max-w-md rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs leading-5 text-rose-800">
                  {cameraError}
                </p>
              )}
              <button
                onClick={startCamera}
                className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-teal-800 focus:outline-none focus:ring-4 focus:ring-teal-100"
              >
                {cameraError ? 'Try camera again' : 'Start camera'}
              </button>
              {cameraError && (
                <button
                  type="button"
                  onClick={() => window.location.href = '/detect-mood2'}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Upload a photo instead
                </button>
              )}
            </div>
          )}
        </div>

        {isCameraActive && (
          <div className="mt-4 flex flex-wrap justify-center gap-2.5">
            <button
              onClick={() => setIsDetecting(!isDetecting)}
              className={`rounded-lg px-4 py-2.5 text-xs font-bold transition ${
                isDetecting ? 'bg-rose-600 text-white hover:bg-rose-700' : 'bg-teal-700 text-white hover:bg-teal-800'
              }`}
            >
              {isDetecting ? 'Stop Analyzing' : 'Start Analyzing Mood'}
            </button>

            {results.length > 0 && (
              <button
                onClick={() => {
                  sessionStorage.setItem('moodResults', JSON.stringify(results));
                  window.location.href = '/mood-results';
                }}
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
              >
                <span aria-hidden="true">📊</span>
                View Detailed Results
              </button>
            )}
          </div>
        )}
      </div>
    </main>
  );
}