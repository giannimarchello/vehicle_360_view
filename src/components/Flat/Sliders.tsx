import React, { useState } from "react";
import HotspotLink from "./HotspotLink";
import { useSliderGesture } from "../../hooks/useSliderGesture";
import { SceneFlat } from "../../types";
import {
  FLAT_IMAGE_HEIGHT,
  FLAT_IMAGE_WIDTH,
  FLAT_SCALE_OVERFLOW_THRESHOLD,
} from "../../constants";

interface SlidersProps {
  scenes: SceneFlat[];
  /** Facteur de zoom courant (1 = 100%). */
  scale: number;
  auto: boolean;
  setAuto: React.Dispatch<React.SetStateAction<boolean>>;
  /** L'animation d'introduction n'a pas encore ete lancee. */
  isIntroPending: boolean;
  onScaleChange: (scale: number) => void;
}

const Sliders = ({
  scenes,
  scale,
  auto,
  setAuto,
  isIntroPending,
  onScaleChange,
}: SlidersProps) => {
  const [activeHotspotId, setActiveHotspotId] = useState<number | null>(null);
  const [hasImageError, setHasImageError] = useState(false);

  const {
    index,
    pano,
    pan,
    isPinch,
    stepFrame,
    prefersReducedMotion,
    shouldShowHotspots,
  } = useSliderGesture({
    scenes,
    scale,
    auto,
    setAuto,
    isIntroPending,
    onScaleChange,
  });

  const isOverflowing = scale >= FLAT_SCALE_OVERFLOW_THRESHOLD;
  const currentScene = scenes[index];
  const hotspots = shouldShowHotspots
    ? (currentScene?.hotspotsImage ?? [])
    : [];

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      stepFrame(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      stepFrame(-1);
    }
  };

  return (
    <div
      tabIndex={0}
      role="group"
      aria-label="Vue exterieure a 360 degres. Utilisez les fleches gauche et droite pour faire tourner le vehicule."
      onKeyDown={handleKeyDown}
      style={{
        width: "100%",
        height: "100%",
        touchAction: "none",
        // Remplace l'ancienne interception globale de `touchmove` : le rebond
        // et le pull-to-refresh sont contenus au viewer, pas bloques sur toute
        // la page.
        overscrollBehavior: "contain",
      }}
      className="outline-none focus-visible:ring-2 focus-visible:ring-teal-400/70"
    >
      <div className="absolute inset-0 flex h-full w-full items-center bg-center bg-no-repeat bg-contain text-center">
        <div
          className="absolute inset-0 flex items-center justify-center h-full"
          style={{
            overflowX: isOverflowing ? "auto" : "hidden",
            overflowY: isOverflowing ? "auto" : "hidden",
          }}
        >
          <div style={{ overflow: "hidden" }}>
            {/* Source unique de la transformation : `scale` (slider/boutons)
                et `pan` (pinch) y sont composes. Toute autre ecriture de
                `transform` sur cet element en ecraserait une des deux. */}
            <div
              ref={pano}
              className="relative"
              style={{
                transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${scale})`,
                transformOrigin: "center center",
                transition:
                  isPinch || prefersReducedMotion
                    ? "none"
                    : "transform 200ms ease-out",
                willChange: "transform",
              }}
            >
              {/* Une seule balise dont on change la source, les images etant
                  deja en cache : en monter 58 en `display:none` forcait le
                  navigateur a toutes les decoder et retenir. */}
              {currentScene && !hasImageError && (
                <img
                  draggable={false}
                  src={currentScene.finalUrl}
                  width={FLAT_IMAGE_WIDTH}
                  height={FLAT_IMAGE_HEIGHT}
                  alt={`Vehicule vu sous l'angle ${index + 1} sur ${scenes.length}`}
                  className="h-auto w-full cursor-ew-resize"
                  onError={() => setHasImageError(true)}
                  onLoad={() => setHasImageError(false)}
                />
              )}

              {hasImageError && (
                <div
                  style={{
                    aspectRatio: `${FLAT_IMAGE_WIDTH} / ${FLAT_IMAGE_HEIGHT}`,
                  }}
                  className="flex w-full items-center justify-center bg-neutral-900 text-xs text-neutral-500"
                >
                  Image indisponible
                </div>
              )}

              {hotspots.map((item) => (
                <HotspotLink
                  key={item.id}
                  item={item}
                  isActive={activeHotspotId === item.id}
                  onActivate={setActiveHotspotId}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sliders;
