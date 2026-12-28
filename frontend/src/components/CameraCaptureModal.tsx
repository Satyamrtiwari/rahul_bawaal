import { useEffect, useRef, useState } from "react";
import { AlertCircle, Camera, Loader2, Upload, X } from "lucide-react";
import { TRANSLATIONS, type Language } from "../i18n/translations";

interface CameraCaptureModalProps {
  lang: Language;
  onCapture: (file: File) => void;
  onClose: () => void;
  onFallbackUpload: () => void;
}

export function CameraCaptureModal({
  lang,
  onCapture,
  onClose,
  onFallbackUpload,
}: CameraCaptureModalProps) {
  const t = TRANSLATIONS[lang];
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [starting, setStarting] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        if (active) {
          setError(t.cameraError);
          setStarting(false);
        }
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setStarting(false);
      } catch {
        if (active) {
          setError(t.cameraError);
          setStarting(false);
        }
      }
    };

    void startCamera();

    return () => {
      active = false;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, [t.cameraError]);

  const handleShutter = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `camera_${Date.now()}.jpg`, {
          type: "image/jpeg",
        });
        streamRef.current?.getTracks().forEach((track) => track.stop());
        onCapture(file);
      },
      "image/jpeg",
      0.9
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <h3 className="flex items-center gap-2 text-sm font-bold text-[#1E293B]">
            <Camera className="h-4 w-4 text-[#FF6F00]" />
            <span>{t.cameraTitle}</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            aria-label="Close camera"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative bg-black">
          {starting && !error && (
            <div className="flex h-64 flex-col items-center justify-center gap-2 text-white">
              <Loader2 className="h-7 w-7 animate-spin text-[#FF6F00]" />
              <p className="text-xs">{t.cameraStarting}</p>
            </div>
          )}

          {error ? (
            <div className="flex h-64 flex-col items-center justify-center gap-3 bg-slate-50 p-6 text-center">
              <AlertCircle className="h-9 w-9 text-red-500" />
              <p className="text-sm text-slate-700">{error}</p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onFallbackUpload();
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 py-2 text-sm font-bold text-[#E65100]"
              >
                <Upload className="h-4 w-4" />
                <span>{t.cameraUseFile}</span>
              </button>
            </div>
          ) : (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`h-72 w-full object-cover ${starting ? "hidden" : "block"}`}
            />
          )}
        </div>

        {!error && (
          <div className="flex items-center justify-center gap-3 bg-white px-4 py-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              {t.cameraCancel}
            </button>
            <button
              type="button"
              onClick={handleShutter}
              disabled={starting}
              className="saffron-gradient inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-bold text-white shadow-md transition hover:brightness-105 disabled:opacity-60"
            >
              <Camera className="h-4 w-4" />
              <span>{t.cameraCapture}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
