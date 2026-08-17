import { useRef, useState } from "react";
import Sliders from "./Sliders";
import AnimationLauncher from "./AnimationLauncher";
import LeftControls from "../LeftControls";
import { Images } from "lucide-react";
import { useData } from "../../context/DataContext";

/** Orchestrateur de la vue exterieure : rotation par sequence d'images. */
const PanoControllerFlat = () => {
  const panoRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [auto, setAuto] = useState(false);
  const { scenesFlat, preload, hasLaunchedIntro, setHasLaunchedIntro } =
    useData();

  return (
    <div
      ref={panoRef}
      className="relative h-full w-full cursor-pointer select-none overflow-hidden bg-neutral-950"
    >
      <Sliders
        scenes={scenesFlat}
        scale={scale}
        auto={auto}
        setAuto={setAuto}
        isIntroPending={!hasLaunchedIntro}
        onScaleChange={setScale}
      />

      {scenesFlat.length && hasLaunchedIntro ? (
        <LeftControls
          variant="flat"
          scale={scale}
          setScale={setScale}
          panoRef={panoRef}
        />
      ) : null}

      {!hasLaunchedIntro && (
        <AnimationLauncher
          onLaunch={() => setHasLaunchedIntro(true)}
          isReady={preload.isComplete}
          progress={preload.progress}
        />
      )}

      {hasLaunchedIntro && (
        <div className="pointer-events-none absolute right-4 bottom-4 flex items-center gap-2 rounded-lg border border-white/[0.08] bg-black/50 px-3 py-1.5 backdrop-blur-sm">
          <Images size={13} className="text-neutral-400" />
          <span className="text-[11px] font-medium tabular-nums text-neutral-400">
            {scenesFlat.length} images
          </span>
        </div>
      )}
    </div>
  );
};

export default PanoControllerFlat;
