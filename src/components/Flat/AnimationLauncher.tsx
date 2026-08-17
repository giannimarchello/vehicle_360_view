import { ChevronLeft, ChevronRight } from "lucide-react";

interface AnimationLauncherProps {
  /** Declenche l'animation d'introduction et masque cet overlay. */
  onLaunch: () => void;
  /** Toutes les images sont en cache : la rotation tournera sans a-coup. */
  isReady: boolean;
  /** Avancement du prechargement de fond, de 0 a 1. */
  progress: number;
}

const AnimationLauncher = ({
  onLaunch,
  isReady,
  progress,
}: AnimationLauncherProps) => {
  const percent = Math.round(progress * 100);

  return (
    <div className="absolute inset-0 z-3000 flex size-full bg-black/60 opacity-0 backdrop-blur-sm animate-[fadeIn_0.3s_forwards]">
      <div className="m-auto flex flex-col items-center justify-center gap-5">
        <button
          className="group flex size-20 items-center justify-center rounded-full border-2 border-white/30 bg-white/5 transition-all duration-300 enabled:hover:scale-105 enabled:hover:border-teal-400/60 enabled:hover:bg-teal-400/10 disabled:cursor-progress disabled:opacity-50"
          onClick={onLaunch}
          disabled={!isReady}
          aria-label="Activer l'animation de rotation"
        >
          <div className="flex items-center gap-0.5">
            <ChevronLeft
              className="text-white/70 transition-colors group-enabled:group-hover:text-teal-300"
              size={22}
            />
            <ChevronRight
              className="text-white/70 transition-colors group-enabled:group-hover:text-teal-300"
              size={22}
            />
          </div>
        </button>
        <div className="flex flex-col items-center gap-2">
          <p className="max-w-[180px] text-center text-[11px] font-bold uppercase tracking-wider leading-4 text-white/80">
            {isReady ? (
              <>Cliquez pour activer l&apos;animation</>
            ) : (
              <>Chargement des images {percent}%</>
            )}
          </p>
          <div className="h-0.5 w-16 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-white/50 transition-[width] duration-300"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnimationLauncher;
