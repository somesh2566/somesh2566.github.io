// Vessel: the bottle's enamel label, drawn once here and used twice: as the 3D label's texture and as the
// flat preview beside the engraving field, so what the visitor reads in 2D is exactly what is on the glass.
import { SCENTS, type Config } from './config';

/** Width : height of the label plate on the ribbed bottle (25.3 mm x 10 mm). */
export const LABEL_RATIO = 2.53;

const INK = '#16302b';
const SERIF = '"Fraunces Variable", Georgia, serif';
const SANS = '"Manrope Variable", "Manrope", system-ui, sans-serif';

export async function labelFontsReady() {
  try {
    await Promise.all([
      document.fonts.load(`italic 340 100px ${SERIF}`),
      document.fonts.load(`400 100px ${SERIF}`),
      document.fonts.load(`600 40px ${SANS}`),
    ]);
  } catch {
    /* Georgia / system fallback is fine */
  }
}

export function drawLabel(ctx: CanvasRenderingContext2D, w: number, h: number, c: Pick<Config, 'scent' | 'size' | 'engraving'>) {
  const scent = SCENTS.find((s) => s.id === c.scent)!;
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  // Enamel: warm white with a soft top light
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#f7f4ec');
  bg.addColorStop(1, '#ebe6da');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  // One fine rule, inset like a stamped edge
  const inset = h * 0.075;
  ctx.strokeStyle = 'rgba(22,48,43,0.42)';
  ctx.lineWidth = Math.max(1, h * 0.008);
  ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const maxW = w - inset * 4;
  const fit = (text: string, font: (px: number) => string, px: number) => {
    ctx.font = font(px);
    while (ctx.measureText(text).width > maxW && px > 8) ctx.font = font((px *= 0.94));
    return px;
  };
  // Letters look cut into the enamel: a pale lip below each stroke, then the ink fill
  const cut = (text: string, x: number, y: number, px: number) => {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(text, x, y + Math.max(1, px * 0.035));
    ctx.fillStyle = INK;
    ctx.fillText(text, x, y);
  };
  const serif = (weight: number, italic = false) => (px: number) => `${italic ? 'italic ' : ''}${weight} ${px}px ${SERIF}`;
  const sans = (px: number) => `600 ${px}px ${SANS}`;
  const cx = w / 2;
  const sizeLine = `Eau de parfum, ${c.size} ml`;

  if (c.engraving) {
    const sName = fit(scent.name, serif(420), h * 0.15);
    cut(scent.name, cx, h * 0.29, sName);
    const sEng = fit(c.engraving, serif(340, true), h * 0.36);
    cut(c.engraving, cx, h * 0.63 + sEng * 0.04, sEng);
    ctx.font = sans(h * 0.075);
    ctx.fillStyle = 'rgba(22,48,43,0.78)';
    ctx.fillText(sizeLine, cx, h * 0.83);
  } else {
    const sName = fit(scent.name, serif(400), h * 0.34);
    cut(scent.name, cx, h * 0.56, sName);
    ctx.font = sans(h * 0.085);
    ctx.fillStyle = 'rgba(22,48,43,0.78)';
    ctx.fillText(sizeLine, cx, h * 0.78);
  }
  ctx.restore();
}
