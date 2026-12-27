import React, { useCallback, useEffect, useRef } from 'react';
import { HighlighterKind, InkPoint, InkStroke, PenKind } from '../types';
import { makeId } from '../utils/storage';

interface StylusCanvasProps {
  strokes: InkStroke[];
  onChangeStrokes: (next: InkStroke[]) => void;
  active: boolean;
  tool: 'pen' | 'highlighter' | 'eraser';
  penStyle: PenKind;
  highlighterStyle: HighlighterKind;
  color: string;
  size: number;
  opacity?: number;
  smoothLevel: number; // 0 = Raw, 1 = Polish (corner-preserving), 2 = Smart (Apple Notes style)
}

/**
 * Corner-preserving wobble cleanup: keeps sharp corners (A, L, t, k, v, dots)
 * and small loops (e, a, o) intact while smoothing shaky finger/mouse micro-jitter.
 * Never shrinks or lags behind the user's pen tip.
 */
function polishSingleStroke(raw: InkPoint[], strength: number): InkPoint[] {
  if (raw.length < 4 || strength <= 0) return raw;

  // Light distance cleanup to remove stacked duplicate sensor noise (preserves tiny loops)
  const deduped: InkPoint[] = [raw[0]];
  for (let i = 1; i < raw.length - 1; i++) {
    const prev = deduped[deduped.length - 1];
    const curr = raw[i];
    if (Math.hypot(curr.x - prev.x, curr.y - prev.y) >= 0.0011) {
      deduped.push(curr);
    }
  }
  deduped.push(raw[raw.length - 1]);
  if (deduped.length < 4) return deduped;

  // Detect authentic handwriting corners so letter structure stays unmistakably yours
  const isCorner = new Array<boolean>(deduped.length).fill(false);
  isCorner[0] = true;
  isCorner[deduped.length - 1] = true;

  for (let i = 1; i < deduped.length - 1; i++) {
    const a = deduped[i - 1];
    const b = deduped[i];
    const c = deduped[i + 1];
    const vx1 = b.x - a.x;
    const vy1 = b.y - a.y;
    const vx2 = c.x - b.x;
    const vy2 = c.y - b.y;
    const len1 = Math.hypot(vx1, vy1);
    const len2 = Math.hypot(vx2, vy2);
    if (len1 < 0.0001 || len2 < 0.0001) {
      isCorner[i] = true;
      continue;
    }
    const cosTheta = (vx1 * vx2 + vy1 * vy2) / (len1 * len2);
    // Lock corners sharper than ~54 degrees
    if (cosTheta < 0.58) {
      isCorner[i] = true;
    }
  }

  // Gentle 1-pass corner-preserving weighted smooth + subtle pressure evening
  const w = Math.min(0.42, Math.max(0.18, strength));
  return deduped.map((pt, i) => {
    if (isCorner[i]) {
      return pt;
    }
    const prev = deduped[i - 1];
    const next = deduped[i + 1];
    // Preserve vertical/horizontal extremes (peaks & bowls of letters) lightly
    return {
      x: pt.x * (1 - w) + ((prev.x + next.x) / 2) * w,
      y: pt.y * (1 - w) + ((prev.y + next.y) / 2) * w,
      p: pt.p * 0.68 + ((prev.p + next.p) / 2) * 0.32,
    };
  });
}

function getStrokeBounds(stroke: InkStroke) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const pt of stroke.points) {
    if (pt.x < minX) minX = pt.x;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.y > maxY) maxY = pt.y;
  }
  return {
    minX,
    maxX,
    minY,
    maxY,
    cx: (minX + maxX) / 2,
    cy: (minY + maxY) / 2,
    w: maxX - minX,
    h: maxY - minY,
  };
}

/**
 * Computes a gentle Apple Notes Smart Script baseline correction for a group of
 * handwriting strokes lying on the same line. Keeps the writer's own letterforms
 * while subtly leveling downward/upward drift and calming jagged height wobble.
 */
function straightenLineGroup(group: InkStroke[]): Map<string, InkPoint[]> {
  const updates = new Map<string, InkPoint[]>();
  if (group.length < 2) return updates;

  // Only align natural handwriting-sized strokes (never tall drawings, circles, or diagrams)
  const items = group
    .filter((s) => s.tool === 'pen' && s.points.length >= 2)
    .map((s) => ({ stroke: s, b: getStrokeBounds(s) }))
    .filter((it) => it.b.h < 0.14 && it.b.w < 0.32);

  if (items.length < 2) return updates;

  // Fit baseline slope across stroke bottom-centers (weighted by stroke width)
  let sumW = 0;
  let sumX = 0;
  let sumY = 0;
  for (const it of items) {
    const wt = Math.max(0.01, it.b.w + it.b.h * 0.4);
    sumW += wt;
    sumX += wt * it.b.cx;
    sumY += wt * it.b.maxY;
  }
  const meanX = sumX / sumW;
  const meanBaseY = sumY / sumW;

  let num = 0;
  let den = 0;
  for (const it of items) {
    const wt = Math.max(0.01, it.b.w + it.b.h * 0.4);
    const dx = it.b.cx - meanX;
    num += wt * dx * (it.b.maxY - meanBaseY);
    den += wt * dx * dx;
  }
  const rawSlope = den > 0.00001 ? num / den : 0;

  // Ignore steep intentional slopes (sketches, arrows, diagonal labels)
  if (Math.abs(rawSlope) > 0.24) return updates;

  // Check vertical spread so we don't crush multi-line paragraphs into one line
  const maxSpread = Math.max(...items.map((it) => Math.abs(it.b.maxY - meanBaseY)));
  if (maxSpread > 0.085) return updates;

  // Calculate average stroke height for very subtle consistency boost
  const avgH = items.reduce((acc, it) => acc + it.b.h, 0) / items.length;

  for (const it of items) {
    // Only adjust if there's noticeable drift (> ~1.5px on a 700px tall sheet)
    const driftY = it.b.maxY - meanBaseY;
    const expectedLineY = meanBaseY + rawSlope * (it.b.cx - meanX);
    const lineError = expectedLineY - meanBaseY;

    // Gentle 65% leveling toward horizontal baseline (feels human, not robotic)
    const shiftY = -(driftY * 0.55 + lineError * 0.15);

    // Extremely light pressure leveling so ink flow looks smooth and intentional
    const avgP = it.stroke.points.reduce((a, p) => a + p.p, 0) / it.stroke.points.length;

    // Tiny vertical scale harmony only for slightly oversized/squished letters (never ruins ascenders/descenders)
    const shouldNormalizeH = avgH > 0.018 && it.b.h > 0.015 && it.b.h < avgH * 1.45 && it.b.h > avgH * 0.55;
    const scaleY = shouldNormalizeH ? 1 + (Math.min(1.08, Math.max(0.92, avgH / it.b.h)) - 1) * 0.18 : 1;

    if (Math.abs(shiftY) < 0.0008 && Math.abs(scaleY - 1) < 0.01) continue;

    const refinedPts = polishSingleStroke(it.stroke.points, 0.28).map((pt) => {
      const scaledY = it.b.maxY - (it.b.maxY - pt.y) * scaleY;
      return {
        x: pt.x,
        y: Math.min(0.995, Math.max(0.005, scaledY + shiftY)),
        p: pt.p * 0.72 + avgP * 0.28,
      };
    });

    updates.set(it.stroke.id, refinedPts);
  }

  return updates;
}

/**
 * Gently polishes and baseline-levels all handwriting strokes on a page
 * into tidy horizontal lines while keeping the writer's exact personal style.
 */
export function refinePageStrokes(strokes: InkStroke[]): InkStroke[] {
  const penItems = strokes
    .filter((s) => s.tool === 'pen' && s.points.length >= 2)
    .map((s) => ({ stroke: s, b: getStrokeBounds(s) }))
    .filter((it) => it.b.h < 0.14 && it.b.w < 0.32)
    .sort((a, b) => a.b.cy - b.b.cy);

  // Cluster strokes into horizontal lines
  const lines: InkStroke[][] = [];
  for (const it of penItems) {
    let placed = false;
    for (const line of lines) {
      const refY =
        line.reduce((acc, s) => acc + getStrokeBounds(s).maxY, 0) / line.length;
      if (Math.abs(it.b.maxY - refY) < 0.048) {
        line.push(it.stroke);
        placed = true;
        break;
      }
    }
    if (!placed) lines.push([it.stroke]);
  }

  const allUpdates = new Map<string, InkPoint[]>();
  for (const line of lines) {
    const lineUpdates = straightenLineGroup(line);
    lineUpdates.forEach((pts, id) => allUpdates.set(id, pts));
  }

  return strokes.map((s) => {
    if (s.tool !== 'pen') return s;
    const updated = allUpdates.get(s.id);
    if (updated) {
      return { ...s, points: updated };
    }
    return { ...s, points: polishSingleStroke(s.points, 0.26) };
  });
}

function drawStroke(
  ctx: CanvasRenderingContext2D,
  stroke: InkStroke,
  w: number,
  h: number
) {
  const pts = stroke.points;
  if (pts.length === 0) return;

  ctx.save();
  ctx.strokeStyle = stroke.color;
  ctx.fillStyle = stroke.color;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // ===== HIGHLIGHTER MODES =====
  if (stroke.tool === 'highlighter') {
    const hlStyle: HighlighterKind = stroke.highlighterStyle ?? 'chisel';
    ctx.globalAlpha = stroke.opacity ?? 0.32;
    ctx.lineCap = hlStyle === 'rounded' || hlStyle === 'straight' ? 'round' : 'square';
    ctx.lineWidth = hlStyle === 'straight' ? stroke.size * 2.8 : stroke.size * 4.2;

    if (hlStyle === 'straight' && pts.length >= 2) {
      const first = pts[0];
      const last = pts[pts.length - 1];
      const avgY = ((first.y + last.y) / 2) * h;
      ctx.beginPath();
      ctx.moveTo(first.x * w, avgY);
      ctx.lineTo(last.x * w, avgY);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (pts.length === 1) {
      const p = pts[0];
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, Math.max(3, (stroke.size * 4.2) / 2), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    ctx.beginPath();
    ctx.moveTo(pts[0].x * w, pts[0].y * h);
    for (let i = 1; i < pts.length - 1; i++) {
      const midX = ((pts[i].x + pts[i + 1].x) / 2) * w;
      const midY = ((pts[i].y + pts[i + 1].y) / 2) * h;
      ctx.quadraticCurveTo(pts[i].x * w, pts[i].y * h, midX, midY);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last.x * w, last.y * h);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // ===== PEN MODES =====
  const penStyle: PenKind = stroke.penStyle ?? 'fountain';
  const baseAlpha = stroke.opacity ?? (penStyle === 'pencil' ? 0.62 : 0.96);
  ctx.globalAlpha = baseAlpha;

  if (pts.length === 1) {
    const p = pts[0];
    const r = Math.max(1, (stroke.size * (0.68 + p.p * 0.45)) / 2);
    ctx.beginPath();
    ctx.arc(p.x * w, p.y * h, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Uniform crisp curve for Ballpoint & soft Pencil
  if (penStyle === 'ballpoint' || penStyle === 'pencil') {
    ctx.lineWidth = penStyle === 'pencil' ? Math.max(1.2, stroke.size * 0.92) : Math.max(1.2, stroke.size);
    if (penStyle === 'pencil') {
      ctx.setLineDash([0.8, 0.45]);
    }
    ctx.beginPath();
    ctx.moveTo(pts[0].x * w, pts[0].y * h);
    for (let i = 1; i < pts.length - 1; i++) {
      const midX = ((pts[i].x + pts[i + 1].x) / 2) * w;
      const midY = ((pts[i].y + pts[i + 1].y) / 2) * h;
      ctx.quadraticCurveTo(pts[i].x * w, pts[i].y * h, midX, midY);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last.x * w, last.y * h);
    ctx.stroke();

    // Gentle secondary pass for rich graphite pencil texture
    if (penStyle === 'pencil') {
      ctx.globalAlpha = baseAlpha * 0.35;
      ctx.lineWidth = Math.max(1.6, stroke.size * 1.25);
      ctx.setLineDash([1.2, 1.8]);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // Dynamic pressure/velocity modulation for Fountain & Brush pens
  const minW = penStyle === 'brush' ? 0.38 : 0.68;
  const maxSpan = penStyle === 'brush' ? 1.44 : 0.62;

  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = i > 0 ? pts[i - 1] : pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];

    const startX = ((p0.x + p1.x) / 2) * w;
    const startY = ((p0.y + p1.y) / 2) * h;
    const endX = ((p1.x + p2.x) / 2) * w;
    const endY = ((p1.y + p2.y) / 2) * h;

    const avgP = Math.min(1, Math.max(0.1, (p1.p + p2.p) / 2));
    const taper =
      penStyle === 'brush' && pts.length > 6
        ? Math.min(1, Math.min(i + 1, pts.length - i) / 5) * 0.35 + 0.65
        : 1;
    ctx.lineWidth = Math.max(1.0, stroke.size * (minW + avgP * maxSpan) * taper);

    ctx.beginPath();
    if (i === 0) {
      ctx.moveTo(p1.x * w, p1.y * h);
    } else {
      ctx.moveTo(startX, startY);
    }
    ctx.quadraticCurveTo(p1.x * w, p1.y * h, endX, endY);
    ctx.stroke();
  }

  ctx.restore();
}

export function StylusCanvas({
  strokes,
  onChangeStrokes,
  active,
  tool,
  penStyle,
  highlighterStyle,
  color,
  size,
  opacity,
  smoothLevel,
}: StylusCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const currentPtsRef = useRef<InkPoint[]>([]);
  const strokesRef = useRef<InkStroke[]>(strokes);
  const recentIdsRef = useRef<string[]>([]);
  const smartTimerRef = useRef<number | null>(null);
  const morphRafRef = useRef<number | null>(null);

  strokesRef.current = strokes;

  const cancelPendingSmartRefine = useCallback(() => {
    if (smartTimerRef.current !== null) {
      window.clearTimeout(smartTimerRef.current);
      smartTimerRef.current = null;
    }
    if (morphRafRef.current !== null) {
      window.cancelAnimationFrame(morphRafRef.current);
      morphRafRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => cancelPendingSmartRefine();
  }, [cancelPendingSmartRefine]);

  const renderAll = useCallback((liveStroke?: InkStroke, overrideStrokes?: InkStroke[]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    const targetW = Math.max(1, Math.round(rect.width * dpr));
    const targetH = Math.max(1, Math.round(rect.height * dpr));

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);

    const list = overrideStrokes ?? strokesRef.current;
    for (const s of list) {
      drawStroke(ctx, s, rect.width, rect.height);
    }
    if (liveStroke) {
      drawStroke(ctx, liveStroke, rect.width, rect.height);
    }
  }, []);

  useEffect(() => {
    if (morphRafRef.current === null) {
      renderAll();
    }
  }, [strokes, renderAll]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(() => renderAll());
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [renderAll]);

  const scheduleSmartRefine = useCallback(() => {
    cancelPendingSmartRefine();
    if (smoothLevel < 2) return;

    smartTimerRef.current = window.setTimeout(() => {
      smartTimerRef.current = null;
      const ids = recentIdsRef.current;
      recentIdsRef.current = [];
      if (ids.length < 2) return;

      const idSet = new Set(ids);
      const current = strokesRef.current;
      const group = current.filter((s) => idSet.has(s.id) && s.tool === 'pen');
      if (group.length < 2) return;

      const updates = straightenLineGroup(group);
      if (updates.size === 0) return;

      // Capture start points for a silky 220ms settle animation (Apple Notes style!)
      const startMap = new Map<string, InkPoint[]>();
      for (const s of current) {
        if (updates.has(s.id)) {
          startMap.set(s.id, s.points);
        }
      }

      const startTime = performance.now();
      const duration = 220;

      const step = (now: number) => {
        const rawT = Math.min(1, (now - startTime) / duration);
        // Smooth ease-out cubic
        const t = 1 - Math.pow(1 - rawT, 3);

        const morphed = strokesRef.current.map((s) => {
          const toPts = updates.get(s.id);
          const fromPts = startMap.get(s.id);
          if (!toPts || !fromPts || fromPts.length !== toPts.length) {
            return s;
          }
          return {
            ...s,
            points: fromPts.map((fp, idx) => ({
              x: fp.x + (toPts[idx].x - fp.x) * t,
              y: fp.y + (toPts[idx].y - fp.y) * t,
              p: fp.p + (toPts[idx].p - fp.p) * t,
            })),
          };
        });

        renderAll(undefined, morphed);

        if (rawT < 1) {
          morphRafRef.current = window.requestAnimationFrame(step);
        } else {
          morphRafRef.current = null;
          const settled = strokesRef.current.map((s) => {
            const toPts = updates.get(s.id);
            return toPts ? { ...s, points: toPts } : s;
          });
          strokesRef.current = settled;
          onChangeStrokes(settled);
        }
      };

      morphRafRef.current = window.requestAnimationFrame(step);
    }, 620);
  }, [cancelPendingSmartRefine, onChangeStrokes, renderAll, smoothLevel]);

  const getNormPoint = (e: React.PointerEvent<HTMLCanvasElement>): InkPoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / Math.max(1, rect.height)));

    let p = 0.5;
    if (e.pointerType === 'pen' && e.pressure > 0) {
      p = e.pressure;
    } else if (currentPtsRef.current.length > 0) {
      const prev = currentPtsRef.current[currentPtsRef.current.length - 1];
      const speed = Math.hypot(x - prev.x, y - prev.y);
      p = Math.min(0.76, Math.max(0.28, 0.72 - speed * 12));
    }
    return { x, y, p };
  };

  const eraseAt = (pt: InkPoint) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = pt.x * rect.width;
    const py = pt.y * rect.height;
    const hitRadius = Math.max(18, size * 4.5);

    const remaining = strokesRef.current.filter((stroke) => {
      return !stroke.points.some((sp) => {
        const dx = sp.x * rect.width - px;
        const dy = sp.y * rect.height - py;
        return dx * dx + dy * dy <= hitRadius * hitRadius;
      });
    });

    if (remaining.length !== strokesRef.current.length) {
      strokesRef.current = remaining;
      onChangeStrokes(remaining);
    }
  };

  const buildLiveStroke = (points: InkPoint[]): InkStroke => ({
    id: 'live',
    tool: tool === 'highlighter' ? 'highlighter' : 'pen',
    penStyle: tool === 'pen' ? penStyle : undefined,
    highlighterStyle: tool === 'highlighter' ? highlighterStyle : undefined,
    color,
    size,
    opacity,
    points,
  });

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!active) return;
    e.preventDefault();
    e.stopPropagation();
    cancelPendingSmartRefine();
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getNormPoint(e);

    if (tool === 'eraser') {
      recentIdsRef.current = [];
      eraseAt(pt);
      return;
    }

    currentPtsRef.current = [pt];
    renderAll(buildLiveStroke(currentPtsRef.current));
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!active || !drawingRef.current) return;
    e.preventDefault();
    const pt = getNormPoint(e);

    if (tool === 'eraser') {
      eraseAt(pt);
      return;
    }

    const prev = currentPtsRef.current[currentPtsRef.current.length - 1];
    if (prev) {
      const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y);
      if (dist < 0.0008) return;
    }

    // Zero-lag authentic ink right under finger/stylus tip while writing!
    currentPtsRef.current.push(pt);
    renderAll(buildLiveStroke(currentPtsRef.current));
  };

  const finishStroke = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    if (tool === 'eraser') return;

    const raw = currentPtsRef.current;
    currentPtsRef.current = [];
    if (raw.length === 0) return;

    let finalPoints = raw;

    if (tool === 'highlighter' && highlighterStyle === 'straight' && finalPoints.length >= 2) {
      const first = finalPoints[0];
      const last = finalPoints[finalPoints.length - 1];
      const avgY = (first.y + last.y) / 2;
      finalPoints = [
        { x: first.x, y: avgY, p: 0.5 },
        { x: last.x, y: avgY, p: 0.5 },
      ];
    } else if (smoothLevel >= 1) {
      // Corner-preserving gentle cleanup right as you lift the pen
      finalPoints = polishSingleStroke(raw, smoothLevel === 2 ? 0.34 : 0.24);
    }

    const strokeId = makeId('ink');
    const finalized: InkStroke = {
      id: strokeId,
      tool: tool === 'highlighter' ? 'highlighter' : 'pen',
      penStyle: tool === 'pen' ? penStyle : undefined,
      highlighterStyle: tool === 'highlighter' ? highlighterStyle : undefined,
      color,
      size,
      opacity,
      points: finalPoints,
    };

    const next = [...strokesRef.current, finalized];
    strokesRef.current = next;
    onChangeStrokes(next);

    // Track recent handwriting burst so Smart mode can gently straighten the line after a pause
    if (tool === 'pen' && smoothLevel >= 2) {
      const bounds = getStrokeBounds(finalized);
      if (bounds.h < 0.14 && bounds.w < 0.32) {
        // Reset burst if user jumped to a new line
        const prevIds = recentIdsRef.current;
        if (prevIds.length > 0) {
          const prevStroke = next.find((s) => s.id === prevIds[prevIds.length - 1]);
          if (prevStroke) {
            const pb = getStrokeBounds(prevStroke);
            if (Math.abs(bounds.maxY - pb.maxY) > 0.06) {
              recentIdsRef.current = [];
            }
          }
        }
        recentIdsRef.current.push(strokeId);
        scheduleSmartRefine();
      }
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishStroke}
      onPointerCancel={finishStroke}
      className={`absolute inset-0 w-full h-full z-25 touch-none ${
        active
          ? tool === 'eraser'
            ? 'cursor-cell pointer-events-auto'
            : 'cursor-crosshair pointer-events-auto'
          : 'pointer-events-none'
      }`}
      aria-label="Stylus handwriting layer"
    />
  );
}
