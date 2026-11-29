import { useEffect, useRef } from "react";

interface UseBluetoothScannerOptions {
  enabled: boolean;
  onScan: (barcode: string) => void;
}

/**
 * Listens for rapid keystroke bursts emitted by Bluetooth/USB HID keyboard-wedge
 * barcode scanners ending in Enter. Ignores slow human typing inside unrelated inputs.
 */
export function useBluetoothScanner({ enabled, onScan }: UseBluetoothScannerOptions) {
  const bufferRef = useRef("");
  const lastKeyTimeRef = useRef(0);
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isScannerDedicatedInput = target?.getAttribute("data-scanner-input") === "true";
      const isEditable =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable;

      // Let dedicated scanner input handle its own form submit; only intercept outside inputs
      if (isScannerDedicatedInput) return;

      const now = Date.now();
      const delta = now - lastKeyTimeRef.current;

      if (event.key === "Enter") {
        if (bufferRef.current.length >= 4 && delta < 120) {
          event.preventDefault();
          const code = bufferRef.current.trim();
          bufferRef.current = "";
          onScanRef.current(code);
        } else {
          bufferRef.current = "";
        }
        return;
      }

      if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
        // Human typing in a normal input shouldn't be hijacked unless burst is < 45ms/char
        if (isEditable && delta > 45) {
          bufferRef.current = "";
          return;
        }
        if (delta > 120) {
          bufferRef.current = event.key;
        } else {
          bufferRef.current += event.key;
        }
        lastKeyTimeRef.current = now;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enabled]);
}
