"use client";

import { useEffect, useState } from "react";
import { hideEnds, toShape } from "@/lib/postcard";
import type { Lookout } from "@/lib/questions";
import type { LatLon, Mode } from "@/lib/types";

export interface Outing {
  route: LatLon[];
  mode: Mode;
  minutes: number; // between setting off and ending
}

const W = 1080;
const H = 1350;
const INK = "#292820";
const RUST = "#94492c";
const PENCIL = "#59584f";
const PAPER = "#f3eee3";

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(" ")) {
    const last = lines[lines.length - 1];
    if (last !== undefined && ctx.measureText(`${last} ${word}`).width <= width) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

function stamp(ctx: CanvasRenderingContext2D, x: number, y: number, serif: string, date: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.07);
  ctx.fillStyle = PAPER;
  ctx.strokeStyle = RUST;
  ctx.lineWidth = 4;
  ctx.fillRect(-95, -110, 190, 220);
  ctx.setLineDash([2, 12]); // perforations
  ctx.lineCap = "round";
  ctx.lineWidth = 8;
  ctx.strokeRect(-95, -110, 190, 220);
  ctx.setLineDash([]);
  // a leaf
  ctx.fillStyle = "#79836a";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  const leaf = new Path2D("M-36 8C-40-34-4-66 44-62C46-12 18 20-36 8Z");
  ctx.fill(leaf);
  ctx.stroke(leaf);
  ctx.stroke(new Path2D("M-46 24C-22 2 0-18 28-48"));
  ctx.fillStyle = INK;
  ctx.textAlign = "center";
  ctx.font = `italic 46px ${serif}`;
  ctx.fillText("Afield", 0, 64);
  ctx.font = `24px ${serif}`;
  ctx.fillText(date, 0, 94);
  ctx.restore();
}

async function drawCard(lookout: Lookout, outing: Outing, angle: number, withLine: boolean): Promise<Blob> {
  const styles = getComputedStyle(document.documentElement);
  const family = (name: string, fallback: string) => styles.getPropertyValue(name).trim() || fallback;
  const serif = family("--font-instrument", "Georgia, serif");
  const hand = family("--font-caveat", "cursive");
  const art = new Image();
  art.src = "/slow-street.webp";
  await Promise.all([
    art.decode(),
    document.fonts.load(`72px ${serif}`),
    document.fonts.load(`italic 72px ${serif}`),
    document.fonts.load(`48px ${hand}`),
  ]);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  // the artwork's white background lets the paper through
  ctx.globalCompositeOperation = "multiply";
  ctx.drawImage(art, 40, 40, 1000, (1000 * art.height) / art.width);
  ctx.globalCompositeOperation = "source-over";
  ctx.strokeStyle = "rgba(41,40,32,0.45)";
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, W - 56, H - 56);

  const date = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  stamp(ctx, 910, 660, serif, date);

  ctx.fillStyle = INK;
  ctx.textAlign = "left";
  ctx.font = `italic 76px ${serif}`;
  const lines = wrap(ctx, lookout.card, 720);
  lines.forEach((line, i) => ctx.fillText(line, 76, 700 + i * 82));
  const below = 700 + (lines.length - 1) * 82 + 50;

  const shape = withLine ? toShape(hideEnds(outing.route), 860, 1170 - below - 40, angle) : [];
  if (shape.length) {
    ctx.save();
    ctx.translate(110, below + 20);
    ctx.strokeStyle = "#a85536";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    shape.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    ctx.fillStyle = INK;
    for (const [x, y] of [shape[0], shape[shape.length - 1]]) {
      ctx.beginPath();
      ctx.arc(x, y, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.fillStyle = RUST;
  ctx.font = `54px ${hand}`;
  const spent =
    outing.minutes >= 2 ? `${outing.minutes} minutes ${outing.mode === "walk" ? "on foot" : "on two wheels"}` : "I took the long way";
  ctx.fillText(spent, 76, 1236);
  ctx.fillStyle = PENCIL;
  ctx.font = `34px ${serif}`;
  ctx.fillText(window.location.host, 76, 1290);

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("no image"))), "image/png"));
}

/** Made in the browser and kept only while this screen is open. Nothing is uploaded. */
export default function Postcard({ lookout, outing }: { lookout: Lookout; outing: Outing }) {
  const [wanted, setWanted] = useState(false);
  const [withLine, setWithLine] = useState(true);
  const [angle] = useState(() => Math.random() * Math.PI * 2);
  const [card, setCard] = useState<{ url: string; file: File } | null>(null);
  const [problem, setProblem] = useState("");
  const hasLine = hideEnds(outing.route).length > 0;

  useEffect(() => {
    if (!wanted) return;
    let url = "";
    let gone = false;
    drawCard(lookout, outing, angle, withLine).then(
      (blob) => {
        if (gone) return;
        url = URL.createObjectURL(blob);
        setCard({ url, file: new File([blob], "afield-postcard.png", { type: "image/png" }) });
        setProblem("");
      },
      () => !gone && setProblem("The postcard could not be drawn on this device."),
    );
    return () => {
      gone = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [wanted, withLine, lookout, outing, angle]);

  if (!wanted) {
    return (
      <button type="button" className="btn-main mt-8 w-full" onClick={() => setWanted(true)}>
        Make a postcard
      </button>
    );
  }

  const canShare = card && typeof navigator.canShare === "function" && navigator.canShare({ files: [card.file] });

  return (
    <div className="mt-8" aria-live="polite">
      {problem && <p className="text-sm text-rust">{problem}</p>}
      {!card && !problem && <p className="text-pencil">Drawing your postcard…</p>}
      {card && (
        <>
          {/* a blob made on this device: nothing for the image optimiser to do */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={card.url}
            width={W}
            height={H}
            alt={`Your postcard: ${lookout.card}`}
            className="rise h-auto w-full shadow-[0_2px_14px_rgb(41_40_32/0.18)]"
          />
          {hasLine && (
            <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3 text-[0.95rem]">
              <input type="checkbox" className="size-5 accent-rust" checked={withLine} onChange={(e) => setWithLine(e.target.checked)} />
              Draw the shape of my way
            </label>
          )}
          {hasLine && withLine && (
            <p className="text-xs text-pencil">
              The line is turned around and leaves out everything near where you began and ended. It could still be recognised by someone who knows the area.
            </p>
          )}
          <div className="mt-3 flex gap-3">
            {canShare && (
              <button
                type="button"
                className="btn-main flex-1"
                // closing the share sheet rejects; that is not a problem to report
                onClick={() => navigator.share({ files: [card.file] }).catch(() => {})}
              >
                Share
              </button>
            )}
            <a className="btn-quiet flex-1" href={card.url} download="afield-postcard.png">
              Save image
            </a>
          </div>
        </>
      )}
    </div>
  );
}
