import type {
  Ingredient,
  LayerColorToken,
  LayerPattern,
  Puzzle,
  RankTier,
  RoundResult,
  ThemeMode,
} from '../types/game';
import { getScoreTone } from './scoring';

export interface LabCardParams {
  editionNumber: number;
  dateLabel?: string;
  dateKey?: string;
  totalScore: number;
  rank: RankTier;
  results: RoundResult[];
  puzzles: Puzzle[];
  theme?: ThemeMode;
}

interface CardPalette {
  canvas: string;
  surface: string;
  surfaceSubtle: string;
  matGrid: string;
  matGridMajor: string;
  border: string;
  borderStrong: string;
  ink: string;
  inkSecondary: string;
  muted: string;
  primary: string;
  copper: string;
  copperSoft: string;
  glassRim: string;
  glassBg: string;
  glassSpec: string;
  success: string;
  successBg: string;
  warn: string;
  warnBg: string;
  danger: string;
  dangerBg: string;
  patternOverlay: string;
}

const LIGHT_PALETTE: CardPalette = {
  canvas: '#F6F2EA',
  surface: '#FCF9F3',
  surfaceSubtle: '#EFEAE0',
  matGrid: 'rgba(182, 173, 158, 0.38)',
  matGridMajor: 'rgba(165, 155, 140, 0.55)',
  border: '#D5CEC2',
  borderStrong: '#ADA597',
  ink: '#26211C',
  inkSecondary: '#595147',
  muted: '#736B60',
  primary: '#1F5E5B',
  copper: '#B5582E',
  copperSoft: 'rgba(181, 88, 46, 0.14)',
  glassRim: '#9AA8AA',
  glassBg: 'rgba(255, 255, 255, 0.48)',
  glassSpec: 'rgba(255, 255, 255, 0.52)',
  success: '#2B7A54',
  successBg: '#DFEFE6',
  warn: '#9B651B',
  warnBg: '#F4EAD6',
  danger: '#A83B2E',
  dangerBg: '#F5E1DE',
  patternOverlay: 'rgba(255, 255, 255, 0.24)',
};

const DARK_PALETTE: CardPalette = {
  canvas: '#1A1D24',
  surface: '#232730',
  surfaceSubtle: '#14171D',
  matGrid: 'rgba(72, 79, 94, 0.35)',
  matGridMajor: 'rgba(92, 100, 118, 0.5)',
  border: '#373D4A',
  borderStrong: '#51596A',
  ink: '#EFECE6',
  inkSecondary: '#BEB9AF',
  muted: '#8E95A4',
  primary: '#4DB3AA',
  copper: '#D47E52',
  copperSoft: 'rgba(212, 126, 82, 0.18)',
  glassRim: '#677480',
  glassBg: 'rgba(42, 48, 60, 0.45)',
  glassSpec: 'rgba(255, 255, 255, 0.18)',
  success: '#5BC28E',
  successBg: '#1D372B',
  warn: '#D6A64E',
  warnBg: '#372D1B',
  danger: '#D96857',
  dangerBg: '#3B201D',
  patternOverlay: 'rgba(255, 255, 255, 0.18)',
};

const PIGMENT_HEX: Record<LayerColorToken, string> = {
  ochre: '#D49B42',
  cobalt: '#3B69B8',
  verdigris: '#359686',
  cinnabar: '#C65236',
  plum: '#8B5591',
  amber: '#CD7E32',
  slate: '#6E7D8B',
};

const LOGICAL_WIDTH = 1200;
const LOGICAL_HEIGHT = 675;
const DPI_SCALE = 2;

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawMillimeterGrid(
  ctx: CanvasRenderingContext2D,
  palette: CardPalette,
): void {
  const step = 15;
  ctx.save();
  ctx.lineWidth = 0.75;

  for (let x = 0; x <= LOGICAL_WIDTH; x += step) {
    ctx.strokeStyle = x % 60 === 0 ? palette.matGridMajor : palette.matGrid;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, LOGICAL_HEIGHT);
    ctx.stroke();
  }

  for (let y = 0; y <= LOGICAL_HEIGHT; y += step) {
    ctx.strokeStyle = y % 60 === 0 ? palette.matGridMajor : palette.matGrid;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(LOGICAL_WIDTH, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLayerPattern(
  ctx: CanvasRenderingContext2D,
  pattern: LayerPattern,
  x: number,
  y: number,
  w: number,
  h: number,
  strokeColor: string,
): void {
  if (pattern === 'solid' || h < 2) return;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  ctx.strokeStyle = strokeColor;
  ctx.fillStyle = strokeColor;
  ctx.lineWidth = 1;

  if (pattern === 'stripes') {
    const gap = 6;
    for (let sx = x - h; sx < x + w + h; sx += gap) {
      ctx.beginPath();
      ctx.moveTo(sx, y + h);
      ctx.lineTo(sx + h, y);
      ctx.stroke();
    }
  } else if (pattern === 'crosshatch') {
    const gap = 7;
    for (let sx = x - h; sx < x + w + h; sx += gap) {
      ctx.beginPath();
      ctx.moveTo(sx, y + h);
      ctx.lineTo(sx + h, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(sx, y);
      ctx.lineTo(sx + h, y + h);
      ctx.stroke();
    }
  } else if (pattern === 'dots') {
    const gap = 8;
    for (let dy = y + 4; dy < y + h; dy += gap) {
      for (let dx = x + 4; dx < x + w; dx += gap) {
        ctx.beginPath();
        ctx.arc(dx, dy, 1.35, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (pattern === 'stipple') {
    const gap = 6;
    let row = 0;
    for (let dy = y + 3; dy < y + h; dy += gap) {
      const offset = row % 2 === 0 ? 0 : 3;
      for (let dx = x + 3 + offset; dx < x + w; dx += gap) {
        ctx.beginPath();
        ctx.arc(dx, dy, 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
      row += 1;
    }
  }

  ctx.restore();
}

function drawMiniVessel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  values: number[],
  ingredients: Ingredient[],
  palette: CardPalette,
): number[] {
  const boundaryYs: number[] = [];

  // Glass interior background
  drawRoundedRectPath(ctx, x, y, w, h, 8);
  ctx.fillStyle = palette.glassBg;
  ctx.fill();

  // Clip liquid inside rounded cylinder
  ctx.save();
  drawRoundedRectPath(ctx, x + 1, y + 1, w - 2, h - 2, 7);
  ctx.clip();

  let currentY = y;
  for (let i = 0; i < ingredients.length; i += 1) {
    const pct = Math.max(0, values[i] ?? 0);
    const layerH = (pct / 100) * h;
    const ing = ingredients[i];
    const fillHex = PIGMENT_HEX[ing.color] ?? PIGMENT_HEX.slate;

    if (layerH > 0) {
      ctx.fillStyle = fillHex;
      ctx.fillRect(x, currentY, w, layerH + 0.5);
      drawLayerPattern(
        ctx,
        ing.pattern,
        x,
        currentY,
        w,
        layerH,
        palette.patternOverlay,
      );
    }

    currentY += layerH;
    if (i < ingredients.length - 1) {
      boundaryYs.push(currentY);
      ctx.strokeStyle = 'rgba(20, 18, 16, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, currentY);
      ctx.lineTo(x + w, currentY);
      ctx.stroke();
    }
  }

  // Vertical glass specular sheen
  const grad = ctx.createLinearGradient(x, y, x + w * 0.34, y);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.45, palette.glassSpec);
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(x + 3, y, w * 0.28, h);

  ctx.restore();

  // Glass wall outline + subtle flared rim
  drawRoundedRectPath(ctx, x, y, w, h, 8);
  ctx.strokeStyle = palette.glassRim;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x - 3, y);
  ctx.lineTo(x + w + 3, y);
  ctx.strokeStyle = palette.glassRim;
  ctx.lineWidth = 2;
  ctx.stroke();

  return boundaryYs;
}

function wrapTitleLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) {
        const remaining = [current, ...words.slice(i + 1)].join(' ');
        let clipped = remaining;
        while (
          clipped.length > 3 &&
          ctx.measureText(`${clipped}…`).width > maxWidth
        ) {
          clipped = clipped.slice(0, -1);
        }
        lines.push(
          clipped === remaining ? clipped : `${clipped.trimEnd()}…`,
        );
        return lines;
      }
    }
  }

  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

function getToneColors(
  score: number,
  palette: CardPalette,
): { fg: string; bg: string } {
  const tone = getScoreTone(score);
  if (tone === 'master' || tone === 'close') {
    return { fg: palette.success, bg: palette.successBg };
  }
  if (tone === 'warm') {
    return { fg: palette.warn, bg: palette.warnBg };
  }
  return { fg: palette.danger, bg: palette.dangerBg };
}

export async function generateLabCardBlob(
  params: LabCardParams,
): Promise<Blob> {
  if (typeof document === 'undefined') {
    throw new Error('Canvas Lab Card export requires a browser environment.');
  }

  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed cleanly with system fallback fonts if webfont loading fails
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = LOGICAL_WIDTH * DPI_SCALE;
  canvas.height = LOGICAL_HEIGHT * DPI_SCALE;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context.');
  }

  ctx.scale(DPI_SCALE, DPI_SCALE);

  const resolvedTheme: ThemeMode =
    params.theme ??
    (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  const palette = resolvedTheme === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;
  const dateText = params.dateLabel ?? params.dateKey ?? '';

  // Background & archival millimeter grid
  ctx.fillStyle = palette.canvas;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  drawMillimeterGrid(ctx, palette);

  // Outer specimen sheet card
  drawRoundedRectPath(ctx, 28, 26, LOGICAL_WIDTH - 56, LOGICAL_HEIGHT - 52, 18);
  ctx.fillStyle = palette.surface;
  ctx.fill();
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Header left: Concoct + Edition metadata
  ctx.fillStyle = palette.ink;
  ctx.font = '600 40px "Fraunces", Georgia, serif';
  ctx.textBaseline = 'top';
  ctx.fillText('Concoct', 60, 48);

  ctx.fillStyle = palette.muted;
  ctx.font = '500 15px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(
    dateText
      ? `EDITION #${params.editionNumber}  ·  ${dateText}`
      : `EDITION #${params.editionNumber}`,
    62,
    98,
  );

  // Header right: Total Purity & Rank Seal
  const rightEdge = LOGICAL_WIDTH - 60;

  ctx.textAlign = 'right';
  ctx.fillStyle = palette.ink;
  ctx.font = '600 32px "JetBrains Mono", ui-monospace, monospace';
  const scoreText = `${params.totalScore} / 500`;
  ctx.fillText(scoreText, rightEdge, 48);

  // Rank Seal pill
  ctx.font = '600 14px "Plus Jakarta Sans", system-ui, sans-serif';
  const sealPaddingX = 14;
  const sealTextW = ctx.measureText(params.rank).width;
  const sealW = sealTextW + sealPaddingX * 2 + 16;
  const sealH = 30;
  const sealX = rightEdge - sealW;
  const sealY = 90;

  drawRoundedRectPath(ctx, sealX, sealY, sealW, sealH, 999);
  ctx.fillStyle = palette.copperSoft;
  ctx.fill();
  ctx.strokeStyle = palette.copper;
  ctx.lineWidth = 1.25;
  ctx.stroke();

  // Small botanical dot mark inside Rank Seal
  ctx.beginPath();
  ctx.arc(sealX + 14, sealY + sealH / 2, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = palette.copper;
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = palette.copper;
  ctx.fillText(params.rank, sealX + 24, sealY + sealH / 2 + 0.5);

  // Header rule
  ctx.beginPath();
  ctx.moveTo(60, 142);
  ctx.lineTo(LOGICAL_WIDTH - 60, 142);
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1;
  ctx.stroke();

  // 5 Specimen Columns
  const colCount = 5;
  const gridLeft = 60;
  const gridWidth = LOGICAL_WIDTH - 120;
  const colGap = 16;
  const colW = (gridWidth - colGap * (colCount - 1)) / colCount;
  const colY = 162;
  const colH = 424;

  for (let r = 0; r < colCount; r += 1) {
    const cx = gridLeft + r * (colW + colGap);
    const puzzle = params.puzzles[r];
    const result = params.results[r];

    drawRoundedRectPath(ctx, cx, colY, colW, colH, 12);
    ctx.fillStyle = palette.surfaceSubtle;
    ctx.fill();
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Specimen index + title
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = palette.muted;
    ctx.font = '600 12px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(`0${r + 1}`, cx + 16, colY + 14);

    if (puzzle) {
      ctx.fillStyle = palette.ink;
      ctx.font = '600 14px "Plus Jakarta Sans", system-ui, sans-serif';
      const lines = wrapTitleLines(ctx, puzzle.title, colW - 32, 2);
      lines.forEach((line, li) => {
        ctx.fillText(line, cx + 16, colY + 34 + li * 18);
      });
    }

    // Twin miniature vessels
    const vesselW = 54;
    const vesselH = 228;
    const pairGap = 24;
    const vesselsStartX = cx + (colW - (vesselW * 2 + pairGap)) / 2;
    const vesselsY = colY + 86;

    // Graduation ticks on far left of left vessel
    ctx.strokeStyle = palette.borderStrong;
    ctx.lineWidth = 1;
    for (let t = 0; t <= 4; t += 1) {
      const ty = vesselsY + (t / 4) * vesselH;
      ctx.beginPath();
      ctx.moveTo(vesselsStartX - 7, ty);
      ctx.lineTo(vesselsStartX - 2, ty);
      ctx.stroke();
    }

    if (puzzle && result) {
      const yourBounds = drawMiniVessel(
        ctx,
        vesselsStartX,
        vesselsY,
        vesselW,
        vesselH,
        result.guess,
        puzzle.ingredients,
        palette,
      );
      const trueBounds = drawMiniVessel(
        ctx,
        vesselsStartX + vesselW + pairGap,
        vesselsY,
        vesselW,
        vesselH,
        result.actual,
        puzzle.ingredients,
        palette,
      );

      // Dashed comparison bridge lines between Your & True boundaries
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = palette.borderStrong;
      ctx.lineWidth = 1;
      for (let b = 0; b < yourBounds.length; b += 1) {
        ctx.beginPath();
        ctx.moveTo(vesselsStartX + vesselW + 2, yourBounds[b]);
        ctx.lineTo(vesselsStartX + vesselW + pairGap - 2, trueBounds[b]);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Vessel micro-labels: Your / True
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = palette.muted;
    ctx.font = '500 11px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Your', vesselsStartX + vesselW / 2, vesselsY + vesselH + 10);
    ctx.fillText(
      'True',
      vesselsStartX + vesselW + pairGap + vesselW / 2,
      vesselsY + vesselH + 10,
    );

    // Round purity score pill at bottom of column
    const scorePillW = 84;
    const scorePillH = 30;
    const scorePillX = cx + (colW - scorePillW) / 2;
    const scorePillY = colY + colH - 46;

    if (result) {
      const toneColors = getToneColors(result.score, palette);
      drawRoundedRectPath(
        ctx,
        scorePillX,
        scorePillY,
        scorePillW,
        scorePillH,
        999,
      );
      ctx.fillStyle = toneColors.bg;
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = toneColors.fg;
      ctx.font = '600 14px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(
        `${result.score}%`,
        scorePillX + scorePillW / 2,
        scorePillY + scorePillH / 2 + 0.5,
      );
    } else {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = palette.muted;
      ctx.font = '500 14px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(
        '—',
        scorePillX + scorePillW / 2,
        scorePillY + scorePillH / 2,
      );
    }
  }

  // Footer
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = palette.muted;
  ctx.font = '500 13px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    'Daily Composition Monograph  ·  Archival Lab Report',
    60,
    616,
  );

  ctx.textAlign = 'right';
  ctx.font = '500 13px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('concoctle.org', LOGICAL_WIDTH - 60, 616);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Failed to encode PNG Lab Card.'));
        return;
      }
      resolve(blob);
    }, 'image/png');
  });
}

export async function downloadLabCard(params: LabCardParams): Promise<void> {
  const blob = await generateLabCardBlob(params);
  const url = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = `concoct-edition-${params.editionNumber}.png`;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } finally {
    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1500);
  }
}
