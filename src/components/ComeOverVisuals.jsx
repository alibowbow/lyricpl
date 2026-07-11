import React, { useEffect, useRef, useState } from 'react';

const FALLBACK_STYLE = {
  background: [
    'radial-gradient(circle at 72% 28%, rgba(99, 125, 167, 0.2), transparent 30%)',
    'radial-gradient(ellipse at 42% 100%, rgba(229, 143, 112, 0.13), transparent 45%)',
    'linear-gradient(180deg, #101a30 0%, #080b17 58%, #03050c 100%)',
  ].join(', '),
};

export default function ComeOverVisuals({
  isPlaying,
  scene = 'street',
  sceneProgress = 0,
  transition = 'dissolve',
  visualEvent = null,
  reducedMotion = false,
}) {
  const hostRef = useRef(null);
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const sizeRef = useRef({ width: 1, height: 1, dpr: 1 });
  const stateRef = useRef(null);
  const [ready, setReady] = useState(false);

  stateRef.current = {
    isPlaying,
    scene,
    sceneProgress,
    transition,
    visualEvent,
    reducedMotion,
  };

  // Prop changes can arrive while the Three.js module is still loading. The
  // ref above is the queue; an engine always receives its newest snapshot.
  useEffect(() => {
    try {
      engineRef.current?.setState(stateRef.current);
    } catch {
      setReady(false);
    }
  }, [isPlaying, scene, sceneProgress, transition, visualEvent, reducedMotion]);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return undefined;

    let disposed = false;
    let bootId = 0;
    let contextLost = false;
    let engineFailed = false;
    let ownedEngine = null;

    const resize = () => {
      const { width, height } = host.getBoundingClientRect();
      if (width <= 0 || height <= 0) return;
      sizeRef.current = {
        width,
        height,
        dpr: Math.min(window.devicePixelRatio || 1, 2),
      };
      const engine = engineRef.current;
      if (engine) {
        const size = sizeRef.current;
        engine.resize(size.width, size.height, size.dpr);
      }
    };

    const boot = async () => {
      const id = ++bootId;
      engineFailed = false;
      setReady(false);
      ownedEngine?.dispose();
      ownedEngine = null;
      engineRef.current = null;

      try {
        const { ProceduralWorld } = await import('./three/ProceduralWorld.js');
        if (disposed || id !== bootId || contextLost) return;

        let candidate;
        let failed = false;
        const fail = () => {
          if (disposed || id !== bootId) return;
          failed = true;
          engineFailed = true;
          candidate?.stop();
          setReady(false);
        };

        candidate = new ProceduralWorld({
          canvas,
          reducedMotion: stateRef.current.reducedMotion,
          onReady: () => {
            if (!disposed && id === bootId && !failed && !contextLost) setReady(true);
          },
          onError: fail,
        });

        if (disposed || id !== bootId || contextLost || failed) {
          candidate.dispose();
          return;
        }

        ownedEngine = candidate;
        engineRef.current = candidate;
        candidate.setState(stateRef.current);
        const size = sizeRef.current;
        candidate.resize(size.width, size.height, size.dpr);
        if (document.visibilityState === 'hidden') candidate.stop();
        else candidate.start();
      } catch {
        if (!disposed && id === bootId) setReady(false);
      }
    };

    const onVisibility = () => {
      const engine = engineRef.current;
      if (!engine || contextLost || engineFailed) return;
      if (document.visibilityState === 'hidden') engine.stop();
      else engine.start();
    };
    const onContextLost = (event) => {
      event.preventDefault();
      contextLost = true;
      engineRef.current?.stop();
      setReady(false);
    };
    const onContextRestored = () => {
      contextLost = false;
      void boot();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(host);
    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);
    resize();
    void boot();

    return () => {
      disposed = true;
      bootId += 1;
      observer.disconnect();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      ownedEngine?.dispose();
      ownedEngine = null;
      engineRef.current = null;
    };
  }, []);

  return (
    <div ref={hostRef} className="relative h-full w-full overflow-hidden" style={FALLBACK_STYLE}>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 block h-full w-full transition-opacity duration-700 ${ready ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
}
