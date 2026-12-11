'use client';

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
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f3f8f6] px-4 py-5 text-slate-800">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(45,180,146,0.14),transparent_42%),linear-gradient(135deg,#f3f8f6,#edf5f2)]" />
      <div className="relative z-10 w-full max-w-[380px]">
        <button
          onClick={handleBack}
          className="absolute -top-12 left-0 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm transition hover:border-teal-300 hover:text-teal-800"
          aria-label="Go back to login"
        >
          <BackArrowIcon className="h-4 w-4" />
          Back
        </button>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_16px_44px_rgba(27,65,56,0.12)] sm:p-6">
          <div className="mb-4 flex justify-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 ring-1 ring-teal-100">
              <CameraIconCustom className="h-7 w-7" />
            </div>
          </div>

          <h1 className="mb-2 text-center text-2xl font-bold tracking-tight text-slate-900">
            Choose Your Method
          </h1>

          <p className="mb-5 text-center text-xs leading-5 text-slate-600">
            How would you like to detect your mood today? Choose one of the options below to get started.
          </p>

          <div className="space-y-2.5">
            <button
              onClick={handleCameraAccess}
              className="flex min-h-11 w-full items-center justify-center gap-2.5 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 focus:outline-none focus:ring-4 focus:ring-teal-100"
            >
              <CameraIconCustom className="h-4 w-4" />
              Detect via Camera
            </button>

            <button
              onClick={handleImageUpload}
              className="group flex min-h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 focus:outline-none focus:ring-4 focus:ring-teal-100"
            >
              <UploadIcon className="h-4 w-4 transition-transform group-hover:translate-y-0.5" />
              Upload Image Instead
            </button>

            <button
              onClick={() => router.push('/journal')}
              className="flex min-h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 focus:outline-none focus:ring-4 focus:ring-teal-100"
            >
              <svg className="h-4 w-4 text-teal-700" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
              Write in Journal
            </button>
          </div>

          <p className="mt-4 border-t border-slate-100 pt-3 text-center text-[11px] leading-4 text-slate-500">
            Your privacy is important. No sensitive data is stored on our servers.
          </p>
        </section>
      </div>
    </main>
  );
}