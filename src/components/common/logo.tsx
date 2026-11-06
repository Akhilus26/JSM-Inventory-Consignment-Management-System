import jsmLogo from "@/assets/jsm-logo.png.asset.json";

/** The official JSM logo, served from the CDN. Do not recreate or distort it. */
export function JsmLogo({ className }: { className?: string }) {
  return (
    <img
      src={jsmLogo.url}
      alt="JSM — Jai Sai Maruthi Surgicals"
      className={className}
      draggable={false}
    />
  );
}
