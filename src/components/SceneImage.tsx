import { useEffect, useState } from "react";
import type { Overlay } from "../types";

/**
 * 16:9-Bildfläche über dem Text. Ohne Bild eine ruhige einfarbige Fläche.
 * Bildwechsel blenden weich über (~0,5 s). Pixel bleiben scharf (image-rendering: pixelated).
 * Ein Overlay (transparentes PNG) steht mit Ankerpunkt unten Mitte bei (x, y) über dem
 * Hintergrund, in derselben Pixelgrösse wie der Hintergrund, multipliziert mit scale.
 */
export function SceneImage({
  src,
  overlay,
  onClickPosition,
  frame,
  onNativeSize,
}: {
  src: string | null;
  overlay?: Overlay | null;
  /** Für den Editor: Klick in das Bild liefert (x, y) als Anteile 0..1. */
  onClickPosition?: (x: number, y: number) => void;
  /** Feste Grösse der Bildfläche (Player, ganzzahlig vergrössert); ohne: volle Breite. */
  frame?: { width: number; height: number };
  /** Meldet die Originalgrösse des geladenen Hintergrunds. */
  onNativeSize?: (width: number, height: number) => void;
}) {
  // Zwei Ebenen für das Überblenden: die alte bleibt kurz unter der neuen sichtbar.
  const [layers, setLayers] = useState<{ src: string; key: number }[]>(
    src ? [{ src, key: 0 }] : [],
  );
  // Natürliche Breiten, um das Overlay in derselben Pixelgrösse zu zeigen.
  const [bgWidth, setBgWidth] = useState<number | null>(null);
  const [overlayWidth, setOverlayWidth] = useState<number | null>(null);
  // Bilder, die nicht geladen werden konnten: statt Browser-Fehlersymbol bleibt die ruhige Fläche.
  const [failed, setFailed] = useState<Set<string>>(() => new Set());
  const markFailed = (file: string) =>
    setFailed((prev) => (prev.has(file) ? prev : new Set(prev).add(file)));

  useEffect(() => {
    setLayers((prev) => {
      const top = prev[prev.length - 1];
      if (!src || (top && top.src === src)) return prev;
      const next = [...prev, { src, key: (top?.key ?? -1) + 1 }];
      return next.slice(-2);
    });
  }, [src]);

  return (
    <div
      className={"scene-image" + (onClickPosition ? " scene-image-clickable" : "")}
      style={frame ? { width: frame.width, height: frame.height } : undefined}
      onClick={(e) => {
        if (!onClickPosition) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;
        onClickPosition(Math.round(x * 100) / 100, Math.round(y * 100) / 100);
      }}
    >
      {layers.map((layer) =>
        failed.has(layer.src) ? null : (
          <img
            key={layer.key}
            src={layer.src}
            alt=""
            className="scene-image-layer"
            onLoad={(e) => {
              const { naturalWidth, naturalHeight } = e.currentTarget;
              setBgWidth(naturalWidth);
              onNativeSize?.(naturalWidth, naturalHeight);
            }}
            onError={() => markFailed(layer.src)}
          />
        ),
      )}
      {overlay && !failed.has(overlay.file) && (
        <img
          key={overlay.file}
          src={overlay.file}
          alt=""
          className="overlay-layer"
          onLoad={(e) => setOverlayWidth(e.currentTarget.naturalWidth)}
          onError={() => markFailed(overlay.file)}
          style={{
            left: `${overlay.x * 100}%`,
            top: `${overlay.y * 100}%`,
            width:
              bgWidth && overlayWidth
                ? `${(overlayWidth / bgWidth) * (overlay.scale ?? 1) * 100}%`
                : undefined,
          }}
        />
      )}
    </div>
  );
}
