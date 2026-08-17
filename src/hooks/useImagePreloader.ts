import { useEffect, useState } from "react";
import { SceneFlat } from "../types";

export interface PreloadState {
  /** La premiere image est prete : le viewer peut s'afficher. */
  isReady: boolean;
  /** Avancement du prechargement complet, de 0 a 1. */
  progress: number;
  /** Toutes les images sont en cache : la rotation peut tourner sans a-coup. */
  isComplete: boolean;
  /** Images dont le chargement a echoue, pour diagnostic. */
  failedUrls: string[];
}

const INITIAL_STATE: PreloadState = {
  isReady: false,
  progress: 0,
  isComplete: false,
  failedUrls: [],
};

async function preloadImage(src: string): Promise<void> {
  const img = new Image();
  img.decoding = "sync";
  img.loading = "eager";
  img.src = src;

  if (!(img.complete && img.naturalWidth > 0)) {
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = img.onabort = () =>
        reject(new Error(`Unable to preload image: ${src}`));
    });
  }

  if ("decode" in img) {
    await img.decode().catch(() => undefined);
  }
}

/**
 * Precharge les images de la vue exterieure en deux temps.
 *
 * La premiere image — celle marquee `current` — est la seule a bloquer
 * l'affichage ; les 57 autres continuent en arriere-plan. Attendre les 3,9 Mo
 * complets avant le moindre pixel donnait un LCP de plusieurs secondes.
 *
 * @returns L'avancement du prechargement, voir {@link PreloadState}.
 */
export default function useImagePreloader({
  scenesFlat,
}: {
  scenesFlat: SceneFlat[];
}): PreloadState {
  const [state, setState] = useState<PreloadState>(INITIAL_STATE);

  /**
   * Cle derivee du contenu, pas de la reference. Un appelant qui recree son
   * tableau `scenesFlat` a chaque rendu (litteral inline, `.map`/`.filter` en
   * amont...) ne doit pas relancer le prechargement au meme rythme : depender
   * de la reference directement fait boucler l'effet indefiniment des que le
   * `setState` qu'il declenche provoque un rendu, qui recree la reference,
   * qui relance l'effet.
   */
  const scenesSignature = scenesFlat
    .map((scene) => `${scene.id}:${scene.finalUrl}`)
    .join("|");

  useEffect(() => {
    let isCancelled = false;

    async function run() {
      const uniqueUrls = Array.from(
        new Set(scenesFlat.map((scene) => scene.finalUrl).filter(Boolean))
      );

      if (!uniqueUrls.length) {
        setState({
          isReady: true,
          progress: 1,
          isComplete: true,
          failedUrls: [],
        });
        return;
      }

      setState(INITIAL_STATE);

      // L'image affichee en premier passe devant les autres dans la file.
      const firstScene = scenesFlat.find((scene) => scene.current);
      const orderedUrls = firstScene
        ? [
            firstScene.finalUrl,
            ...uniqueUrls.filter((url) => url !== firstScene.finalUrl),
          ]
        : uniqueUrls;

      const failedUrls: string[] = [];
      let loadedCount = 0;

      const load = async (url: string) => {
        try {
          await preloadImage(url);
        } catch {
          failedUrls.push(url);
        }

        loadedCount += 1;

        if (!isCancelled) {
          setState((previous) => ({
            ...previous,
            progress: loadedCount / orderedUrls.length,
            failedUrls: [...failedUrls],
          }));
        }
      };

      const [firstUrl, ...remainingUrls] = orderedUrls;

      await load(firstUrl);
      if (isCancelled) return;
      setState((previous) => ({ ...previous, isReady: true }));

      await Promise.all(remainingUrls.map(load));
      if (isCancelled) return;
      setState((previous) => ({
        ...previous,
        progress: 1,
        isComplete: true,
      }));
    }

    run();

    return () => {
      isCancelled = true;
    };
    // `scenesFlat` est volontairement absent : c'est `scenesSignature`, sa
    // cle de contenu stable, qui doit piloter le redemarrage de l'effet (voir
    // le commentaire au-dessus de sa definition).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenesSignature]);

  return state;
}
