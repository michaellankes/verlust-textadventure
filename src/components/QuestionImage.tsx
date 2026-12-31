import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { SceneImage } from "./SceneImage";

/** Höchster Anteil der Fensterhöhe, damit Frage und Antwortfeld mit auf den Bildschirm passen. */
const HEIGHT_SHARE = 0.42;

/**
 * Bild über einer Frage im Fragebogen: ganzzahlig vergrössert (in Geräte-Pixeln) und mit
 * demselben Game-Boy-Raster wie im Spiel, aber höchstens so breit wie die Frage.
 */
export function QuestionImage({ src }: { src: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [native, setNative] = useState({ w: 160, h: 90 });
  const [space, setSpace] = useState({ w: 0, h: 0, dpr: 1 });

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const update = () =>
      setSpace((prev) => {
        const next = { w: wrap.clientWidth, h: window.innerHeight * HEIGHT_SHARE, dpr: window.devicePixelRatio || 1 };
        return prev.w === next.w && prev.h === next.h && prev.dpr === next.dpr ? prev : next;
      });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(wrap);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  // Passt das Bild nicht einmal 1:1 hinein, wird es fliessend verkleinert.
  const fit = Math.min(space.w / native.w, space.h / native.h);
  const factor = Math.floor(fit * space.dpr);
  const pixel = factor >= 1 ? factor / space.dpr : fit;
  const style = {
    "--lcd-pixel": `${pixel}px`,
    "--lcd-gap": `${1 / space.dpr}px`,
    "--lcd-grid": factor >= 3 ? "1" : "0",
  } as CSSProperties;

  return (
    <div className="q-image" ref={wrapRef} style={style}>
      <SceneImage
        src={src}
        frame={{ width: native.w * pixel, height: native.h * pixel }}
        onNativeSize={(w, h) => setNative((prev) => (prev.w === w && prev.h === h ? prev : { w, h }))}
      />
    </div>
  );
}
