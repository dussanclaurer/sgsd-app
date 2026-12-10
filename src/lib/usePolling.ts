"use client";

import { useEffect, useRef } from "react";

/**
 * Ejecuta `callback` periódicamente mientras la pestaña está visible, y también
 * al volver a la pestaña o recuperar el foco. Sirve para que las pantallas se
 * actualicen solas cuando otro usuario cambia datos (p. ej. el Encargado aprueba
 * un cronograma) sin que el usuario tenga que recargar la página.
 */
export function usePolling(
  callback: () => void | Promise<void>,
  intervalMs = 5000,
  enabled = true,
) {
  const saved = useRef(callback);

  useEffect(() => {
    saved.current = callback;
  });

  useEffect(() => {
    if (!enabled) return;

    const tick = () => {
      if (document.visibilityState === "visible") {
        void saved.current();
      }
    };

    const timer = setInterval(tick, intervalMs);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("focus", tick);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("focus", tick);
    };
  }, [intervalMs, enabled]);
}
