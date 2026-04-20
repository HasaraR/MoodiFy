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
  const [floatingElements, setFloatingElements] = useState<Array<{ id: number; left: string; top: string; delay: number; duration: number }>>([]);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [results, setResults] = useState<MoodResult[]>([]);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const processingRef = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(true);
      const elements = Array.from({ length: 6 }, (_, i) => ({
        id: i,
        left: `${Math.random() * 100}%`,
        top: `${Math.random() * 100}%`,
        delay: Math.random() * 5,
        duration: 15 + Math.random() * 10
      }));
      setFloatingElements(elements);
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
            if (data.success && data.results) {
              setResults(data.results);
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
    setIsCameraActive(true);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      setIsCameraActive(false);
      alert('Unable to access camera.');
    }
  };

  return (
    <div className="fixed inset-0 bg-linear-to-br from-indigo-900 via-purple-900 to-pink-800 text-white overflow-hidden">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse"></div>
        <div className="absolute top-1/3 -right-20 w-96 h-96 bg-pink-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse" style={{ animationDelay: '2s' }}></div>
        <div className="absolute -bottom-32 left-1/3 w-96 h-96 bg-indigo-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse" style={{ animationDelay: '4s' }}></div>
      </div>

      {floatingElements.map((el) => (
        <div
          key={el.id}
          className="absolute w-32 h-32 rounded-full backdrop-blur-xl bg-white/5 border border-white/10"
          style={{ left: el.left, top: el.top, animation: `float ${el.duration}s ease-in-out infinite`, animationDelay: `${el.delay}s` }}
        />
      ))}

      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-6 py-12 container mx-auto text-center">
        <div className={`transition-all duration-1000 delay-300 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
          <h1 className="text-4xl md:text-6xl font-bold mb-4">Mood Detective</h1>
          <p className="text-lg md:text-xl text-white/70 max-w-2xl mx-auto mb-8">
            Powered by your custom-trained Python TensorFlow Keras Model.
          </p>

          <div className="relative w-full max-w-4xl mx-auto backdrop-blur-2xl bg-white/10 border-4 border-white/20 rounded-3xl overflow-hidden shadow-2xl aspect-video">
            <div className="absolute top-4 left-4 w-8 h-8 border-t-4 border-l-4 border-white/60 rounded-tl-2xl pointer-events-none z-20"></div>
            <div className="absolute top-4 right-4 w-8 h-8 border-t-4 border-r-4 border-white/60 rounded-tr-2xl pointer-events-none z-20"></div>
            <div className="absolute bottom-4 left-4 w-8 h-8 border-b-4 border-l-4 border-white/60 rounded-bl-2xl pointer-events-none z-20"></div>
            <div className="absolute bottom-4 right-4 w-8 h-8 border-b-4 border-r-4 border-white/60 rounded-br-2xl pointer-events-none z-20"></div>

            {isCameraActive ? (
              <div className="relative w-full h-full">
                <video ref={videoRef} autoPlay playsInline muted className="absolute inset-0 w-full h-full object-cover" />
                
                {/* Overlay for boxes */}
                <div className="absolute inset-0 pointer-events-none">
                   {results.map((r, i) => {
                      return (
                        <div key={i} className="absolute border-4 border-pink-500 rounded-lg flex flex-col items-start justify-end transition-all duration-300"
                             style={{
                               left: `${(r.box.x / canvasRef.current!.width) * 100}%`,
                               top: `${(r.box.y / canvasRef.current!.height) * 100}%`,
                               width: `${(r.box.w / canvasRef.current!.width) * 100}%`,
                               height: `${(r.box.h / canvasRef.current!.height) * 100}%`
                             }}>
                           {/* Render result as an overlay float */}
                           <div className="bg-pink-500/90 text-white font-bold px-3 py-1 rounded-full whitespace-nowrap -translate-y-12">
                             {EMOJIS[r.emotion] || '❔'} {r.emotion} ({r.confidence.toFixed(1)}%)
                           </div>
                        </div>
                      )
                   })}
                </div>
                
                {/* Hidden canvas to extract the JPEG frame */}
                <canvas ref={canvasRef} className="hidden" />
              </div>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-purple-900/50 to-pink-900/50">
                <CameraIcon className="w-20 h-20 text-white/40 mb-4" />
                <button
                  onClick={startCamera}
                  className="px-8 py-4 text-xl bg-purple-600/80 hover:bg-purple-500 rounded-xl font-medium transition-colors backdrop-blur-sm"
                >
                  Start Detective Mode
                </button>
              </div>
            )}
          </div>
          
          {isCameraActive && (
            <div className="flex flex-wrap justify-center gap-6 mt-8">
              <button
                onClick={() => setIsDetecting(!isDetecting)}
                className={`px-8 py-4 text-xl rounded-xl font-bold transition-all duration-300 shadow-xl hover:scale-105 ${
                  isDetecting ? 'bg-red-500/80 hover:bg-red-500' : 'bg-indigo-600/80 hover:bg-indigo-500'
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
                  className="px-8 py-4 text-xl bg-pink-600/80 hover:bg-pink-500 rounded-xl font-bold transition-all duration-300 shadow-xl hover:scale-105 flex items-center gap-3"
                >
                  <span className="text-2xl">📊</span>
                  View Detailed Results
                </button>
              )}
            </div>
          )}

          {results.length > 0 && (
             <div className="mt-8 flex gap-4 justify-center flex-wrap">
               {results.map((r, idx) => (
                 <div key={idx} className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-2xl p-6 shadow-xl min-w-[200px]">
                   <span className="block text-white/60 text-sm uppercase tracking-widest mb-2">Detected Mood</span>
                   <span className="text-4xl block mb-2">{EMOJIS[r.emotion]}</span>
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
        </div>
      </div>

      <style jsx>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          33% { transform: translateY(-30px) rotate(5deg); }
          66% { transform: translateY(20px) rotate(-5deg); }
        }
      `}</style>
    </div>
  );
}