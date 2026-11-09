import jsmLogo from "@/assets/jsm-logo.png";

/** The official JSM logo. */
export function JsmLogo({ className }: { className?: string }) {
  return (
    <img
      src={jsmLogo}
      alt="JSM — Jai Sai Maruthi Surgicals"
      className={className}
      draggable={false}
    />
  );
}
