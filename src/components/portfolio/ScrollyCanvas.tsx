import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useScroll, useTransform, useMotionValueEvent, useSpring } from 'framer-motion';

interface ScrollyCanvasProps {
  scrollContainerRef: React.RefObject<HTMLElement>;
  frameCount?: number;
}

const CONCURRENCY_LIMIT = 4;

const getFrameSrc = (index: number) => {
  const frameNum = index.toString().padStart(3, '0');
  return `/sequence/frame_${frameNum}_delay-0.066s.webp`;
};

/**
 * Build a progressive load order after frame 0:
 * 1) Coarse keyframes (every 4th frame) so scrubbing covers the whole timeline quickly
 * 2) Half-step frames (2, 6, 10...)
 * 3) Remaining odd frames for full 120-frame smoothness
 */
const buildLoadQueue = (frameCount: number): number[] => {
  const seen = new Set<number>([0]);
  const queue: number[] = [];

  for (const step of [4, 2, 1]) {
    for (let i = 0; i < frameCount; i += step) {
      if (!seen.has(i)) {
        seen.add(i);
        queue.push(i);
      }
    }
  }
  return queue;
};

const ScrollyCanvas: React.FC<ScrollyCanvasProps> = ({
  scrollContainerRef,
  frameCount = 120,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imagesRef = useRef<(HTMLImageElement | null)[]>([]);
  const currentFrameRef = useRef<number>(0);
  const lastDrawnFrameRef = useRef<number>(-1);
  const [loadingPercentage, setLoadingPercentage] = useState(0);

  const { scrollYProgress } = useScroll({
    target: scrollContainerRef,
    offset: ['start start', 'end end'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001,
  });

  const frameIndex = useTransform(smoothProgress, [0, 1], [0, frameCount - 1]);

  const findNearestLoadedFrame = useCallback((targetIndex: number): number => {
    const imgs = imagesRef.current;
    const direct = imgs[targetIndex];
    if (direct && direct.complete && direct.naturalWidth > 0) {
      return targetIndex;
    }

    for (let offset = 1; offset < imgs.length; offset++) {
      const prev = targetIndex - offset;
      if (prev >= 0) {
        const prevImg = imgs[prev];
        if (prevImg && prevImg.complete && prevImg.naturalWidth > 0) return prev;
      }
      const next = targetIndex + offset;
      if (next < imgs.length) {
        const nextImg = imgs[next];
        if (nextImg && nextImg.complete && nextImg.naturalWidth > 0) return next;
      }
    }
    return -1;
  }, []);

  const drawFrame = useCallback(
    (requestedIndex: number, force = false) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) return;

      const resolvedIndex = findNearestLoadedFrame(requestedIndex);
      if (resolvedIndex === -1) return;
      if (!force && lastDrawnFrameRef.current === resolvedIndex) return;

      const img = imagesRef.current[resolvedIndex];
      if (!img || !img.complete || img.naturalWidth === 0) return;

      lastDrawnFrameRef.current = resolvedIndex;

      const canvasRatio = canvas.width / canvas.height;
      const imgRatio = img.naturalWidth / img.naturalHeight;

      let drawWidth = canvas.width;
      let drawHeight = canvas.height;
      let offsetX = 0;
      let offsetY = 0;

      if (canvasRatio > imgRatio) {
        drawHeight = canvas.width / imgRatio;
        offsetY = (canvas.height - drawHeight) / 2;
      } else {
        drawWidth = canvas.height * imgRatio;
        offsetX = (canvas.width - drawWidth) / 2;
      }

      ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
    },
    [findNearestLoadedFrame]
  );

  // Sync canvas backing size only on mount and resize (never inside drawFrame)
  useEffect(() => {
    const syncCanvasSize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const width = window.innerWidth;
      const height = window.innerHeight;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        drawFrame(currentFrameRef.current, true);
      }
    };

    syncCanvasSize();
    window.addEventListener('resize', syncCanvasSize, { passive: true });
    return () => window.removeEventListener('resize', syncCanvasSize);
  }, [drawFrame]);

  // Progressive frame preloader: frame 0 first, then batched queue
  useEffect(() => {
    let cancelled = false;
    imagesRef.current = new Array(frameCount).fill(null);
    let completedCount = 0;
    let lastReportedPct = 0;

    const reportProgress = () => {
      completedCount++;
      const pct = Math.round((completedCount / frameCount) * 100);
      if (pct - lastReportedPct >= 5 || completedCount === frameCount) {
        lastReportedPct = pct;
        setLoadingPercentage(pct);
      }
    };

    const loadSingleFrame = (index: number, highPriority = false): Promise<void> => {
      return new Promise((resolve) => {
        if (cancelled) {
          resolve();
          return;
        }
        const img = new Image();
        img.decoding = 'async';
        if (highPriority && 'fetchPriority' in img) {
          (img as HTMLImageElement & { fetchPriority?: string }).fetchPriority = 'high';
        }

        img.onload = () => {
          if (!cancelled) {
            imagesRef.current[index] = img;
            reportProgress();
            // Redraw if we are currently near this frame or nothing has been drawn yet
            if (lastDrawnFrameRef.current === -1 || Math.abs(currentFrameRef.current - index) <= 4) {
              drawFrame(currentFrameRef.current, true);
            }
          }
          resolve();
        };

        img.onerror = () => {
          if (!cancelled) {
            reportProgress();
          }
          resolve();
        };

        img.src = getFrameSrc(index);
      });
    };

    const startProgressiveLoad = async () => {
      // Paint frame 0 immediately for fast LCP
      await loadSingleFrame(0, true);
      if (cancelled) return;

      const queue = buildLoadQueue(frameCount);
      let cursor = 0;

      const worker = async () => {
        while (!cancelled && cursor < queue.length) {
          const nextIdx = queue[cursor++];
          await loadSingleFrame(nextIdx, false);
        }
      };

      const workers = Array.from({ length: Math.min(CONCURRENCY_LIMIT, queue.length) }, () => worker());
      await Promise.all(workers);
    };

    startProgressiveLoad();

    return () => {
      cancelled = true;
      imagesRef.current.forEach((img) => {
        if (img) {
          img.onload = null;
          img.onerror = null;
        }
      });
    };
  }, [frameCount, drawFrame]);

  useMotionValueEvent(frameIndex, 'change', (latest) => {
    const index = Math.min(frameCount - 1, Math.max(0, Math.floor(latest)));
    currentFrameRef.current = index;
    drawFrame(index);
  });

  return (
    <div className="w-full h-full overflow-hidden bg-background">
      <canvas ref={canvasRef} className="w-full h-full block" />

      {loadingPercentage < 100 && (
        <div className="absolute bottom-8 right-8 z-50 pointer-events-none opacity-40">
          <div className="flex flex-col items-end gap-2">
            <div className="w-32 h-[2px] bg-white/10 overflow-hidden rounded-full">
              <div
                className="h-full bg-accent transition-all duration-300"
                style={{ width: `${loadingPercentage}%` }}
              />
            </div>
            <p className="text-[10px] font-display font-medium tracking-widest text-portfolio-muted uppercase">
              CANVAS {loadingPercentage}%
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ScrollyCanvas;
