import { useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_SETTINGS,
  SIZE_PRESETS,
  cropRect,
  downscale,
  formatPalette,
  parsePalette,
  render,
  type PixelSettings,
} from "./pixelize";

const SETTINGS_KEY = "pixel_settings";
const PALETTE_KEY = "pixel_palette";

interface Source {
  bitmap: ImageBitmap;
  url: string;
  width: number;
  height: number;
  name: string;
}

function loadSettings(): PixelSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<PixelSettings>) };
  } catch {
    // egal: Standardwerte
  }
  return DEFAULT_SETTINGS;
}

function loadPalette(): string {
  try {
    return localStorage.getItem(PALETTE_KEY) ?? "";
  } catch {
    return "";
  }
}

/**
 * Umrechner: beliebiges Bild → grober Pixel-Look in fester Grösse und mit wenigen Farben.
 * Ergebnis wird als PNG heruntergeladen und von Hand in public/img/ gelegt.
 */
export function PixelConverter() {
  const [source, setSource] = useState<Source | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [settings, setSettings] = useState<PixelSettings>(loadSettings);
  const [fixedText, setFixedText] = useState<string>(loadPalette);
  const [outName, setOutName] = useState("");
  const [scaleChoice, setScaleChoice] = useState(0); // 0 = automatisch
  const [dragOver, setDragOver] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const previewsRef = useRef<HTMLDivElement>(null);
  const [previewWidth, setPreviewWidth] = useState(640);

  // Automatische Ansicht: grösste ganze Vergrösserung, die in die Spalte passt (höchstens 960 px).
  useEffect(() => {
    const el = previewsRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setPreviewWidth(el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // egal
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(PALETTE_KEY, fixedText);
    } catch {
      // egal
    }
  }, [fixedText]);

  const set = (patch: Partial<PixelSettings>) => setSettings((s) => ({ ...s, ...patch }));

  async function loadFile(file: File) {
    if (!file.type.startsWith("image/")) {
      setLoadError(`${file.name || "Die Datei"} ist kein Bild.`);
      return;
    }
    try {
      const bitmap = await createImageBitmap(file);
      setSource((old) => {
        if (old) URL.revokeObjectURL(old.url);
        return {
          bitmap,
          url: URL.createObjectURL(file),
          width: bitmap.width,
          height: bitmap.height,
          name: file.name || "eingefuegt.png",
        };
      });
      setOutName((file.name || "bild").replace(/\.[^.]+$/, "") + ".png");
      setLoadError(null);
    } catch {
      setLoadError(`${file.name || "Das Bild"} konnte nicht gelesen werden.`);
    }
  }

  // Bild aus der Zwischenablage einfügen (Strg+V), solange dieser Bereich offen ist.
  useEffect(() => {
    function onPaste(e: ClipboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "TEXTAREA" || target.tagName === "INPUT")) return;
      const item = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith("image/"));
      const file = item?.getAsFile();
      if (file) {
        e.preventDefault();
        void loadFile(file);
      }
    }
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  const { width, height, zoom, offsetX, offsetY } = settings;
  const small = useMemo(
    () =>
      source
        ? downscale(source.bitmap, source.width, source.height, {
            ...DEFAULT_SETTINGS,
            width,
            height,
            zoom,
            offsetX,
            offsetY,
          })
        : null,
    [source, width, height, zoom, offsetX, offsetY],
  );

  const fixedPalette = useMemo(() => parsePalette(fixedText), [fixedText]);
  const result = useMemo(
    () => (small ? render(small, settings, fixedPalette) : null),
    [small, settings, fixedPalette],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !result) return;
    canvas.width = result.image.width;
    canvas.height = result.image.height;
    canvas.getContext("2d")!.putImageData(result.image, 0, 0);
  }, [result]);

  const autoScale = Math.max(1, Math.floor(Math.min(960, previewWidth) / width));
  const scale = scaleChoice || autoScale;
  const crop = source ? cropRect(source.width, source.height, settings) : null;

  function onSourceClick(e: React.MouseEvent<HTMLDivElement>) {
    if (!source || !crop) return;
    const box = e.currentTarget.getBoundingClientRect();
    const cx = ((e.clientX - box.left) / box.width) * source.width;
    const cy = ((e.clientY - box.top) / box.height) * source.height;
    const freeX = source.width - crop.sw;
    const freeY = source.height - crop.sh;
    set({
      offsetX: freeX > 0 ? Math.min(1, Math.max(0, (cx - crop.sw / 2) / freeX)) : 0.5,
      offsetY: freeY > 0 ? Math.min(1, Math.max(0, (cy - crop.sh / 2) / freeY)) : 0.5,
    });
  }

  function download() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      let name = outName.trim() || "bild.png";
      if (!/\.png$/i.test(name)) name += ".png";
      a.download = name;
      a.click();
      URL.revokeObjectURL(url);
    }, "image/png");
  }

  const presetValue = SIZE_PRESETS.some(([w, h]) => w === width && h === height)
    ? `${width}x${height}`
    : "custom";

  const slider = (
    label: string,
    key: "brightness" | "contrast" | "saturation" | "zoom",
    min: number,
    max: number,
    step: number,
    shown: string,
  ) => (
    <label className="ed-label px-slider">
      <span>
        {label}: {shown}
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={settings[key]}
        onChange={(e) => set({ [key]: Number(e.target.value) } as Partial<PixelSettings>)}
        onDoubleClick={() => set({ [key]: DEFAULT_SETTINGS[key] } as Partial<PixelSettings>)}
      />
    </label>
  );

  return (
    <div className="px-converter">
      <p className="ed-hint">
        Wandelt ein beliebiges Bild (Skizze, Foto, gemaltes oder erzeugtes Bild) in groben Pixel-Look
        um: Zuschnitt auf das Zielformat, Verkleinern, wenige Farben. Für einheitliche Bilder: erstes
        Bild mit eigener Palette einstellen, „Als feste Palette übernehmen“, alle weiteren Bilder mit
        „Feste Palette“ umrechnen. Das PNG danach in <code>public/img/</code> legen; dann steht es in
        der Bildauswahl der Szenen. Der Umrechner ändert nichts an <code>story.json</code>.
      </p>

      <div
        className={"px-drop" + (dragOver ? " px-drop-active" : "")}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const file = e.dataTransfer.files[0];
          if (file) void loadFile(file);
        }}
      >
        <label className="ed-button">
          Bild wählen …
          <input
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void loadFile(file);
              e.target.value = "";
            }}
          />
        </label>
        <span className="ed-hint">oder hierher ziehen, oder mit Strg+V einfügen</span>
        {source && (
          <span className="ed-badge">
            {source.name} · {source.width} × {source.height}
          </span>
        )}
      </div>
      {loadError && <div className="ed-error">{loadError}</div>}

      <div className="px-main">
        <div className="px-controls">
          <h3 className="ed-heading">Format</h3>
          <div className="ed-row">
            <label className="ed-label">
              Grösse
              <select
                className="ed-select"
                value={presetValue}
                onChange={(e) => {
                  if (e.target.value === "custom") return;
                  const [w, h] = e.target.value.split("x").map(Number);
                  set({ width: w, height: h });
                }}
              >
                {SIZE_PRESETS.map(([w, h]) => (
                  <option key={w} value={`${w}x${h}`}>
                    {w} × {h}
                  </option>
                ))}
                <option value="custom">eigene</option>
              </select>
            </label>
            <label className="ed-label">
              Breite
              <input
                className="ed-input px-num"
                type="number"
                min={16}
                max={640}
                value={width}
                onChange={(e) => set({ width: Math.max(16, Math.min(640, Number(e.target.value) || 16)) })}
              />
            </label>
            <label className="ed-label">
              Höhe
              <input
                className="ed-input px-num"
                type="number"
                min={9}
                max={360}
                value={height}
                onChange={(e) => set({ height: Math.max(9, Math.min(360, Number(e.target.value) || 9)) })}
              />
            </label>
          </div>
          {slider("Ausschnitt vergrössern", "zoom", 1, 4, 0.05, `${zoom.toFixed(2)}×`)}
          <p className="ed-hint">Klick ins Originalbild verschiebt den Ausschnitt.</p>

          <h3 className="ed-heading">Licht und Farbe</h3>
          {slider("Helligkeit", "brightness", -100, 100, 1, String(settings.brightness))}
          {slider("Kontrast", "contrast", 50, 200, 1, `${settings.contrast} %`)}
          {slider("Sättigung", "saturation", 0, 200, 1, `${settings.saturation} %`)}
          <p className="ed-hint">Doppelklick auf einen Regler setzt ihn zurück.</p>

          <h3 className="ed-heading">Farben</h3>
          <label className="ed-check">
            <input
              type="radio"
              checked={settings.paletteMode === "auto"}
              onChange={() => set({ paletteMode: "auto" })}
            />
            Eigene Palette aus diesem Bild
          </label>
          {settings.paletteMode === "auto" && (
            <label className="ed-label px-slider">
              <span>Anzahl Farben: {settings.colors}</span>
              <input
                type="range"
                min={4}
                max={32}
                step={1}
                value={settings.colors}
                onChange={(e) => set({ colors: Number(e.target.value) })}
              />
            </label>
          )}
          <label className="ed-check">
            <input
              type="radio"
              checked={settings.paletteMode === "fixed"}
              onChange={() => set({ paletteMode: "fixed" })}
            />
            Feste Palette (für alle Bilder gleich)
          </label>
          {settings.paletteMode === "fixed" && fixedPalette.length < 2 && (
            <p className="ed-error">
              Noch keine feste Palette: unten Farben eintragen oder bei einem Bild „Als feste Palette
              übernehmen“ klicken. Bis dahin gilt die eigene Palette.
            </p>
          )}
          <label className="ed-label ed-grow">
            Feste Palette (Farben als #rrggbb, getrennt durch Leerzeichen oder Zeilen)
            <textarea
              className="ed-textarea ed-json px-palette-text"
              rows={3}
              value={fixedText}
              onChange={(e) => setFixedText(e.target.value)}
            />
          </label>

          <h3 className="ed-heading">Aufräumen</h3>
          <label className="ed-check">
            <input type="checkbox" checked={settings.cleanup} onChange={(e) => set({ cleanup: e.target.checked })} />
            Einzelne verstreute Pixel entfernen
          </label>
          <label className="ed-check">
            <input type="checkbox" checked={settings.strokes} onChange={(e) => set({ strokes: e.target.checked })} />
            Waagrechte Striche betonen (gemalter Look)
          </label>
          <div className="ed-row px-reset">
            <button className="ed-mini" onClick={() => setSettings(DEFAULT_SETTINGS)}>
              Alle Regler zurücksetzen
            </button>
          </div>
        </div>

        <div className="px-previews" ref={previewsRef}>
          {!source && <div className="px-empty">Noch kein Bild gewählt.</div>}
          {source && crop && (
            <>
              <div className="px-result-head">
                <strong>
                  Ergebnis {width} × {height}
                </strong>
                <label className="ed-label-inline">
                  Ansicht
                  <select
                    className="ed-select"
                    value={scaleChoice}
                    onChange={(e) => setScaleChoice(Number(e.target.value))}
                  >
                    <option value={0}>passend ({autoScale}×)</option>
                    {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                      <option key={n} value={n}>
                        {n}×
                      </option>
                    ))}
                  </select>
                </label>
                {result && (
                  <span className="ed-hint">
                    {result.used} von {result.palette.length} Farben verwendet
                  </span>
                )}
              </div>
              <div className="px-result-wrap">
                <canvas
                  ref={canvasRef}
                  className="px-result"
                  style={{ width: width * scale, height: height * scale }}
                />
              </div>
              {result && (
                <div className="px-swatches">
                  {result.palette.map((c, i) => (
                    <span
                      key={i}
                      className="px-swatch"
                      title={formatPalette([c])}
                      style={{ background: `rgb(${c.join(",")})` }}
                    />
                  ))}
                  {settings.paletteMode === "auto" && (
                    <button className="ed-mini" onClick={() => setFixedText(formatPalette(result.palette))}>
                      Als feste Palette übernehmen
                    </button>
                  )}
                </div>
              )}
              <div className="ed-row">
                <label className="ed-label ed-grow">
                  Dateiname
                  <input className="ed-input" value={outName} onChange={(e) => setOutName(e.target.value)} />
                </label>
                <button className="ed-button" onClick={download}>
                  PNG herunterladen
                </button>
              </div>

              <h3 className="ed-heading">Original und Ausschnitt</h3>
              <div className="px-source" onClick={onSourceClick}>
                <img src={source.url} alt="" draggable={false} />
                <div
                  className="px-crop"
                  style={{
                    left: `${(crop.sx / source.width) * 100}%`,
                    top: `${(crop.sy / source.height) * 100}%`,
                    width: `${(crop.sw / source.width) * 100}%`,
                    height: `${(crop.sh / source.height) * 100}%`,
                  }}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
