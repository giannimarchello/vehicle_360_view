import { RefObject, useEffect } from "react";

interface UseCloseOnCanvasClickParams {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  /** N'ecoute que lorsqu'un hotspot est ouvert. */
  enabled: boolean;
  onClose: () => void;
}

/**
 * Ferme le hotspot ouvert lorsque l'utilisateur clique sur le canvas, donc en
 * dehors des vignettes que Drei projette en HTML par-dessus la scene.
 *
 * Monte une seule fois au niveau de la scene : chaque hotspot posait
 * auparavant son propre ecouteur, sur son propre etat local.
 */
export default function useCloseOnCanvasClick({
  canvasRef,
  enabled,
  onClose,
}: UseCloseOnCanvasClickParams) {
  useEffect(() => {
    if (!enabled) return;

    const handleClick = (event: MouseEvent) => {
      if (event.target === canvasRef.current) {
        onClose();
      }
    };

    window.addEventListener("click", handleClick);
    return () => window.removeEventListener("click", handleClick);
  }, [enabled, canvasRef, onClose]);
}
