import type { Appearance } from "../types/game";

interface PixelCharacterProps {
  appearance: Appearance;
  size?: "small" | "large";
}

export function PixelCharacter({ appearance, size = "large" }: PixelCharacterProps) {
  return (
    <span className={`pixel-person ${appearance} ${size}`} aria-label={appearance === "male" ? "Nhân vật Nam" : "Nhân vật Nữ"} role="img">
      <span className="person-hair" />
      <span className="person-face">
        <i />
      </span>
      <span className="person-body" />
      <span className="person-arm left" />
      <span className="person-arm right" />
      <span className="person-leg left" />
      <span className="person-leg right" />
    </span>
  );
}
