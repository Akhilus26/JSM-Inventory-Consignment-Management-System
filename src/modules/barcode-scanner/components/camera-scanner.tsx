import { useCallback, useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader, type IScannerControls } from "@zxing/browser";
import { BarcodeFormat, DecodeHintType } from "@zxing/library";
import { Camera, CameraOff, RefreshCw, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface CameraScannerProps {
  onDetected: (rawCode: string) => void;
  active: boolean;
}

export function CameraScanner({ onDetected, active }: CameraScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const lastCodeRef = useRef<{ value: string; at: number }>({ value: "", at: 0 });
  const onDetectedRef = useRef(onDetected);
  onDetectedRef.current = onDetected;

  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");
  const [streaming, setStreaming] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    try {
      controlsRef.current?.stop();
    } catch {
      // Ignore cleanup errors
    }
    controlsRef.current = null;
    setStreaming(false);
  }, []);

  const startCamera = useCallback(
    async (deviceId?: string) => {
      if (!videoRef.current) return;
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        setCameraError(
          "Camera API is unavailable in this browser context. Use HTTPS or localhost, or use a Bluetooth scanner / manual entry.",
        );
        return;
      }

      stopCamera();
      setCameraError(null);

      try {
        const hints = new Map();
        hints.set(DecodeHintType.POSSIBLE_FORMATS, [
          BarcodeFormat.DATA_MATRIX,
          BarcodeFormat.CODE_128,
          BarcodeFormat.CODE_39,
          BarcodeFormat.EAN_13,
          BarcodeFormat.EAN_8,
          BarcodeFormat.QR_CODE,
          BarcodeFormat.ITF,
        ]);

        const reader = new BrowserMultiFormatReader(hints);
        const videoDevices = await BrowserMultiFormatReader.listVideoInputDevices();
        setDevices(videoDevices);

        const preferredId =
          deviceId ||
          selectedDeviceId ||
          videoDevices.find((d) => /back|rear|environment/i.test(d.label))?.deviceId ||
          videoDevices[0]?.deviceId;

        if (preferredId && !selectedDeviceId) {
          setSelectedDeviceId(preferredId);
        }

        setStreaming(true);
        const controls = await reader.decodeFromVideoDevice(
          preferredId || undefined,
          videoRef.current,
          (result) => {
            if (!result) return;
            const text = result.getText().trim();
            const now = Date.now();
            // Debounce identical consecutive frame reads within 1.8s
            if (text && (text !== lastCodeRef.current.value || now - lastCodeRef.current.at > 1800)) {
              lastCodeRef.current = { value: text, at: now };
              onDetectedRef.current(text);
            }
          },
        );
        controlsRef.current = controls;
      } catch (err) {
        setStreaming(false);
        const message =
          err instanceof Error ? err.message : "Unable to access device camera.";
        setCameraError(
          `Camera access failed (${message}). Check browser camera permissions or switch to Bluetooth / Manual entry.`,
        );
      }
    },
    [selectedDeviceId, stopCamera],
  );

  useEffect(() => {
    if (!active) {
      stopCamera();
    }
    return () => stopCamera();
  }, [active, stopCamera]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {!streaming ? (
          <Button
            type="button"
            onClick={() => void startCamera(selectedDeviceId || undefined)}
            className="h-11 flex-1 gap-2"
          >
            <Camera className="size-4" /> Start Camera Scanner
          </Button>
        ) : (
          <Button
            type="button"
            variant="destructive"
            onClick={stopCamera}
            className="h-11 flex-1 gap-2"
          >
            <CameraOff className="size-4" /> Stop Camera
          </Button>
        )}

        {devices.length > 1 && (
          <Select
            value={selectedDeviceId}
            onValueChange={(val) => {
              setSelectedDeviceId(val);
              if (streaming) void startCamera(val);
            }}
          >
            <SelectTrigger className="h-11 w-48">
              <SelectValue placeholder="Select camera" />
            </SelectTrigger>
            <SelectContent>
              {devices.map((d, idx) => (
                <SelectItem key={d.deviceId || idx} value={d.deviceId}>
                  {d.label || `Camera ${idx + 1}`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      <div className="relative overflow-hidden rounded-xl border border-border bg-black/90 aspect-video flex items-center justify-center">
        <video
          ref={videoRef}
          className="h-full w-full object-cover"
          muted
          playsInline
          aria-label="Live barcode camera preview"
        />
        {!streaming && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-card/90 p-6 text-center">
            <Video className="size-10 text-muted-foreground/60" />
            <p className="text-sm font-semibold text-foreground">
              ZXing Tablet Camera Fallback Ready
            </p>
            <p className="max-w-xs text-xs text-muted-foreground">
              Tap &ldquo;Start Camera Scanner&rdquo; to decode GS1 DataMatrix, Code 128, EAN, or QR
              labels on surgical implant boxes.
            </p>
          </div>
        )}
        {streaming && (
          <div className="pointer-events-none absolute inset-x-8 inset-y-6 rounded-lg border-2 border-brand-cyan/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.28)]" />
        )}
      </div>

      {cameraError && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-warning/40 bg-warning/10 p-3 text-xs text-warning"
        >
          <span>{cameraError}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void startCamera(selectedDeviceId || undefined)}
            className="shrink-0"
          >
            <RefreshCw className="size-3.5" /> Retry
          </Button>
        </div>
      )}
    </div>
  );
}
