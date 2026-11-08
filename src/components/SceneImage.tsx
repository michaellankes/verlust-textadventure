import { useEffect, useState } from "react";

/**
 * 16:9-Bildfläche über dem Text. Ohne Bild eine ruhige einfarbige Fläche.
 * Bildwechsel blenden weich über (~0,5 s). Pixel bleiben scharf (image-rendering: pixelated).
 */
export function SceneImage({ src }: { src: string | null }) {
  // Zwei Ebenen für das Überblenden: die alte bleibt kurz unter der neuen sichtbar.
  const [layers, setLayers] = useState<{ src: string; key: number }[]>(
    src ? [{ src, key: 0 }] : [],
  );

  useEffect(() => {
    setLayers((prev) => {
      const top = prev[prev.length - 1];
      if (!src || (top && top.src === src)) return prev;
      const next = [...prev, { src, key: (top?.key ?? -1) + 1 }];
      return next.slice(-2);
    });
  }, [src]);

  return (
    <div className="scene-image">
      {layers.map((layer) => (
        <img key={layer.key} src={layer.src} alt="" className="scene-image-layer" />
      ))}
    </div>
  );
}
