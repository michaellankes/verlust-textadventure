import { useEffect, useState } from "react";

/**
 * 16:9-Bildfläche über dem Text. Ohne Bild eine ruhige einfarbige Fläche.
 * Bildwechsel blenden weich über (~0,5 s), sobald das neue Bild geladen ist.
 * Pixel bleiben scharf (image-rendering: pixelated).
 * Die Bilder sind fertige Szenen (Figuren schon im Bild); nichts wird darübergelegt.
 *
 * Game-Boy-Display (styles.css): Unter jedem Bild liegt eine blasse, graue, leicht nach rechts unten
 * versetzte Kopie, mit der das Bild multipliziert wird. So wirft jeder dunkle Pixel einen schwachen
 * Schatten wie die Flüssigkristalle auf der Rückwand eines LCD. Darüber liegt das Pixelgitter.
 */
export function SceneImage({
  src,
  frame,
  onNativeSize,
}: {
  src: string | null;
  /** Feste Grösse der Bildfläche (Player, ganzzahlig vergrössert); ohne: volle Breite. */
  frame?: { width: number; height: number };
  /** Meldet die Originalgrösse des geladenen Hintergrunds. */
  onNativeSize?: (width: number, height: number) => void;
}) {
  // Zwei Ebenen für das Überblenden: die alte bleibt kurz unter der neuen sichtbar.
  const [layers, setLayers] = useState<{ src: string; key: number }[]>(
    src ? [{ src, key: 0 }] : [],
  );
  // Bilder, die nicht geladen werden konnten: statt Browser-Fehlersymbol bleibt die ruhige Fläche.
  const [failed, setFailed] = useState<Set<string>>(() => new Set());
  const markFailed = (file: string) =>
    setFailed((prev) => (prev.has(file) ? prev : new Set(prev).add(file)));
  // Ebenen, deren Bild geladen ist: erst dann wird die Ebene sichtbar und blendet ein.
  const [loaded, setLoaded] = useState<Set<number>>(() => new Set());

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
      className="scene-image"
      style={frame ? { width: frame.width, height: frame.height } : undefined}
    >
      {layers.map((layer) =>
        failed.has(layer.src) ? null : (
          <div
            key={layer.key}
            className={"scene-image-layer" + (loaded.has(layer.key) ? " is-loaded" : "")}
          >
            <img src={layer.src} alt="" aria-hidden="true" className="lcd-shadow" />
            <img
              src={layer.src}
              alt=""
              className="lcd-pixels"
              onLoad={(e) => {
                const { naturalWidth, naturalHeight } = e.currentTarget;
                onNativeSize?.(naturalWidth, naturalHeight);
                setLoaded((prev) => (prev.has(layer.key) ? prev : new Set(prev).add(layer.key)));
              }}
              onError={() => markFailed(layer.src)}
            />
          </div>
        ),
      )}
    </div>
  );
}
