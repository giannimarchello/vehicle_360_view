import React, { RefObject } from "react";
import { Plus, Minus, Maximize, Minimize, ZoomIn, ZoomOut } from "lucide-react";
import useFullSize from "../hooks/useFullSize";
import {
  FOV_ZOOM_IN_LIMIT,
  FOV_ZOOM_OUT_LIMIT,
  FOV_STEP,
  FLAT_SCALE_MIN,
  FLAT_SCALE_MAX,
  FLAT_SCALE_STEP,
} from "../constants";

interface FullscreenButtonProps {
  panoRef: RefObject<HTMLDivElement | null>;
}

function FullscreenButton({ panoRef }: FullscreenButtonProps) {
  const { isFullscreen, toggleFullSize } = useFullSize({ panoRef });

  return (
    <button
      onClick={toggleFullSize}
      aria-label={
        isFullscreen ? "Quitter le plein ecran" : "Passer en plein ecran"
      }
      className="flex size-9 items-center justify-center rounded-lg text-neutral-300 transition-colors hover:bg-white/10 hover:text-white"
    >
      {isFullscreen ? <Minimize size={16} /> : <Maximize size={16} />}
    </button>
  );
}

interface FlatZoomProps {
  /** Zoom courant (1 = 100%), detenu par le parent. */
  scale: number;
  setScale: React.Dispatch<React.SetStateAction<number>>;
}

/** Ramene un pourcentage de zoom dans les bornes du slider. */
const clampPercent = (percent: number) =>
  Math.round(Math.min(FLAT_SCALE_MAX, Math.max(FLAT_SCALE_MIN, percent)));

/**
 * Controle entierement pilote par `scale` : le pinch modifie la meme valeur,
 * un etat local ici afficherait une position de curseur perimee apres un pinch.
 */
function FlatZoomControls({ scale, setScale }: FlatZoomProps) {
  const value = clampPercent(scale * 100);

  const handleRange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setScale(Number(e.target.value) / 100);
  };

  // Mise a jour fonctionnelle : deux clics dans la meme passe de rendu doivent
  // s'additionner au lieu de lire deux fois la meme valeur.
  const step = (dir: 1 | -1) => {
    setScale(
      (current) =>
        clampPercent(clampPercent(current * 100) + dir * FLAT_SCALE_STEP) / 100
    );
  };

  return (
    <>
      <button
        onClick={() => step(1)}
        aria-label="Zoomer"
        className="flex size-9 items-center justify-center rounded-lg text-neutral-300 transition-colors hover:bg-white/10 hover:text-white"
      >
        <Plus size={16} />
      </button>
      <div className="flex h-[80px] w-9 items-center justify-center overflow-hidden">
        <input
          className="vertical-range w-[72px] cursor-pointer"
          type="range"
          aria-label="Niveau de zoom"
          min={FLAT_SCALE_MIN}
          max={FLAT_SCALE_MAX}
          value={value}
          onChange={handleRange}
        />
      </div>
      <button
        onClick={() => step(-1)}
        aria-label="Dezoomer"
        className="flex size-9 items-center justify-center rounded-lg text-neutral-300 transition-colors hover:bg-white/10 hover:text-white"
      >
        <Minus size={16} />
      </button>
    </>
  );
}

interface FovZoomProps {
  fov: number;
  setFov: React.Dispatch<React.SetStateAction<number>>;
}

function FovZoomControls({ fov, setFov }: FovZoomProps) {
  return (
    <>
      <button
        className="flex size-9 items-center justify-center rounded-lg text-neutral-300 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent"
        onClick={
          fov >= FOV_ZOOM_IN_LIMIT ? () => setFov(fov - FOV_STEP) : undefined
        }
        disabled={fov < FOV_ZOOM_IN_LIMIT}
        aria-label="Zoomer"
      >
        <ZoomIn size={16} />
      </button>
      <div className="my-0.5 h-px w-5 bg-white/10" />
      <button
        className="flex size-9 items-center justify-center rounded-lg text-neutral-300 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:hover:bg-transparent"
        onClick={
          fov <= FOV_ZOOM_OUT_LIMIT ? () => setFov(fov + FOV_STEP) : undefined
        }
        disabled={fov > FOV_ZOOM_OUT_LIMIT}
        aria-label="Dezoomer"
      >
        <ZoomOut size={16} />
      </button>
    </>
  );
}

interface LeftControlsFlatProps {
  variant: "flat";
  panoRef: RefObject<HTMLDivElement | null>;
  scale: number;
  setScale: React.Dispatch<React.SetStateAction<number>>;
}

interface LeftControls3DProps {
  variant: "3d";
  panoRef: RefObject<HTMLDivElement | null>;
  fov: number;
  setFov: React.Dispatch<React.SetStateAction<number>>;
}

type LeftControlsProps = LeftControlsFlatProps | LeftControls3DProps;

const LeftControls = (props: LeftControlsProps) => {
  const zIndex = props.variant === "flat" ? "z-4000" : "z-[1200]";

  return (
    <div
      className={`lg:flex absolute top-1/2 left-4 -translate-y-1/2 ${zIndex} hidden flex-col items-center gap-0.5 rounded-xl border border-white/[0.08] bg-black/60 p-1 shadow-lg backdrop-blur-xl transition-all duration-300`}
    >
      {props.variant === "flat" ? (
        <FlatZoomControls scale={props.scale} setScale={props.setScale} />
      ) : (
        <FovZoomControls fov={props.fov} setFov={props.setFov} />
      )}
      <div className="my-0.5 h-px w-5 bg-white/10" />
      <FullscreenButton panoRef={props.panoRef} />
    </div>
  );
};

export default LeftControls;
