"use client";

import { useEffect, useRef } from "react";
import type { SeasonId } from "@/lib/seasons";
import styles from "./Torus.module.css";

/** The still frame and WebGL scene use exactly the same mesh, UVs and camera. */
export default function Torus({ season = "default" }: { season?: SeasonId }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let cancelled = false;
    let dispose: (() => void) | undefined;
    const host = ref.current!;
    void Promise.all([
      import("./scene"),
      document.fonts.load('900 128px "Hobly Torus Texture"'),
    ])
      .then(([{ mountTorus }]) => {
        if (cancelled) return;
        dispose = mountTorus(host);
      })
      .catch(() => {
        // The matching local still remains visible if WebGL is unavailable.
        host.dataset.renderer = "fallback";
      });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, []);

  return (
    <div ref={ref} className={styles.root} data-hobly-torus data-season-accent={season} aria-hidden="true">
      <img
        className={styles.fallback}
        src="/assets/hobly-torus-3d.webp"
        width={900}
        height={900}
        alt=""
        decoding="async"
      />
      <span className={styles.accent} />
    </div>
  );
}
