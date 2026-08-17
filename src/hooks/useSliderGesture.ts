import React, { useCallback, useEffect, useRef, useState } from "react";
import { createUseGesture, dragAction, pinchAction } from "@use-gesture/react";
import usePrefersReducedMotion from "./usePrefersReducedMotion";
import { SceneFlat } from "../types";
import {
  ANIMATION_INTERVAL_MS,
  AUTOPLAY_INTERVAL_MS,
  FLAT_HOTSPOT_MIN_SCENES,
  PINCH_SCALE_MIN,
  PINCH_SCALE_MAX,
} from "../constants";

/**
 * `createUseGesture` fabrique un hook : il doit etre appele une seule fois au
 * niveau module. L'appeler pendant le rendu recreerait le hook a chaque passe.
 */
const useGesture = createUseGesture([dragAction, pinchAction]);

/**
 * Etat double : la valeur React pour le rendu, la ref pour la lire depuis les
 * handlers de gestes et les intervalles sans les refermer sur une valeur perimee.
 */
const useSliderState = (initialState: number = 0) => {
  const [state, setState] = useState(initialState);

  const ref = useRef(state);

  const setValue = useCallback((data: number) => {
    ref.current = data;

    setState(data);
  }, []);

  return [state, setValue, ref] as const;
};

interface UseSliderGestureParams {
  scenes: SceneFlat[];

  /** Facteur de zoom courant, pilote par le parent (slider + boutons). */
  scale: number;

  auto: boolean;

  setAuto: React.Dispatch<React.SetStateAction<boolean>>;

  /**
   * L'utilisateur n'a pas encore lance l'animation d'introduction. Le passage
   * a `false` declenche le tour complet.
   */
  isIntroPending: boolean;

  /** Remonte le zoom issu du pinch pour que le slider reste synchronise. */
  onScaleChange: (scale: number) => void;
}

/**
 * Logique complete de la vue exterieure : index courant, animation
 * d'introduction, drag/pinch/clavier, et etat du zoom pilote par le
 * composant `Sliders` qui consomme ce hook.
 *
 * @returns `pano`, la ref a poser sur le conteneur transforme ; `index`,
 * l'image courante ; `pan`, la translation issue du pinch ; `stepFrame`, pour
 * la navigation programmatique (clavier) ; et les indicateurs d'etat
 * necessaires au rendu (`isPinch`, `prefersReducedMotion`,
 * `shouldShowHotspots`).
 */
export const useSliderGesture = ({
  scenes,

  scale,

  auto,

  setAuto,

  isIntroPending,

  onScaleChange,
}: UseSliderGestureParams) => {
  const [index, setIndex, indexRef] = useSliderState(0);

  const [, setPosition, positionRef] = useSliderState(0);

  const [, setIsDragging, isDraggingRef] = useSliderState(0);

  const [isPinch, setIsPinch] = useState(false);

  /** Version ref de `isPinch`, lisible depuis l'effet de synchronisation du zoom. */
  const isPinchRef = useRef(false);

  const [isIntervalComplete, setIsIntervalComplete] = useState(!isIntroPending);

  const [isTouching, setIsTouching] = useState(false);

  const pano = useRef<HTMLDivElement>(null);

  const scenesCount = scenes?.length ?? 0;

  const prefersReducedMotion = usePrefersReducedMotion();

  /**
   * Largeur reelle du viewer. La sensibilite du drag s'en deduit : la calculer
   * depuis `window.innerWidth` la faussait des que le viewer n'occupait pas
   * toute la fenetre (cadre, plein ecran, integration dans une page hote).
   */
  const [containerWidth, setContainerWidth] = useState(0);

  /**
   * Translation appliquee par le pinch pour zoomer vers le point pince.
   * Volontairement pilotee en React et non par react-spring : le spring de
   * cette version ne fait pas avancer ses valeurs (`api.start` resout sa
   * promesse mais `x`/`scale` restent a leur valeur initiale), ce que l'ancien
   * code masquait en ecrasant `transform` par une chaine literale.
   */
  const [pan, setPan] = useState({ x: 0, y: 0 });

  const panRef = useRef(pan);

  const setPanValue = useCallback((next: { x: number; y: number }) => {
    panRef.current = next;
    setPan(next);
  }, []);

  useEffect(() => {
    const panoElement = pano.current;
    if (!panoElement) return;

    const observer = new ResizeObserver(([entry]) => {
      setContainerWidth(entry.contentRect.width);
    });

    observer.observe(panoElement);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const panoElement = pano.current;

    if (!panoElement) return;

    const handleTouchMove = (e: TouchEvent) => {
      if (isTouching) {
        e.preventDefault();
      }
    };

    panoElement.addEventListener("touchmove", handleTouchMove, {
      passive: false,
    });

    return () => {
      panoElement.removeEventListener("touchmove", handleTouchMove);
    };
  }, [isTouching]);

  const hasAnimatedOnce = useRef(!isIntroPending);

  /**
   * Permet a une interaction manuelle (drag, pinch, clavier) de couper court a
   * l'intro. Sans ca, l'interval continue de tourner en parallele d'un index
   * deja deplace par l'utilisateur : les deux mecanismes desynchronisent, et
   * le tour ne se termine plus forcement sur l'image de depart.
   */
  const introIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const interruptIntro = useCallback(() => {
    if (introIntervalRef.current === null) return;
    clearInterval(introIntervalRef.current);
    introIntervalRef.current = null;
    setIsIntervalComplete(true);
  }, []);

  useEffect(() => {
    if (isIntroPending || hasAnimatedOnce.current || scenesCount <= 1) return;

    hasAnimatedOnce.current = true;

    // Mouvement reduit demande : on saute le tour d'introduction sans demarrer
    // de minuteur. Nul besoin de toucher `isIntervalComplete` ici : le cas est
    // couvert directement dans `shouldShowHotspots` plus bas.
    if (prefersReducedMotion) {
      return;
    }

    // Pas besoin de remettre `isIntervalComplete` a false ici : ce chemin ne
    // s'execute qu'une fois, la premiere fois que `isIntroPending` passe a
    // false, et l'etat initial (`!isIntroPending` au montage) vaut deja false
    // dans ce cas — rien ne l'a modifie entre-temps.

    // On compte les pas au lieu de guetter le retour a l'index 0 : ainsi une
    // interruption manuelle (voir `interruptIntro`) est le seul moyen
    // d'ecourter le tour, plutot qu'une coincidence de position.
    let remaining = scenesCount;

    const id = setInterval(() => {
      setIndex(indexRef.current >= scenesCount - 1 ? 0 : indexRef.current + 1);

      remaining -= 1;
      if (remaining <= 0) {
        clearInterval(id);
        introIntervalRef.current = null;
        setIsIntervalComplete(true);
      }
    }, ANIMATION_INTERVAL_MS);

    introIntervalRef.current = id;

    return () => {
      clearInterval(id);
      introIntervalRef.current = null;
    };
  }, [isIntroPending, prefersReducedMotion, scenesCount, indexRef, setIndex]);

  useEffect(() => {
    if (!auto || scenesCount <= 1) return;

    const id = setInterval(() => {
      setIndex(indexRef.current >= scenesCount - 1 ? 0 : indexRef.current + 1);
    }, AUTOPLAY_INTERVAL_MS);

    return () => {
      clearInterval(id);
    };
  }, [auto, scenesCount, setIndex, indexRef]);

  const handleMove = useCallback(
    (posX: number) => {
      if (isPinch) return;

      if (scenesCount <= 1) return;

      if (!isDraggingRef.current) return;

      const last = scenesCount - 1;

      // Avant la premiere mesure du conteneur, on retombe sur la fenetre.
      const speed = (containerWidth || window.innerWidth) / last;

      if (posX > positionRef.current + speed) {
        setPosition(positionRef.current + speed);

        setIndex(indexRef.current >= last ? 0 : indexRef.current + 1);
      } else if (posX < positionRef.current - speed) {
        setPosition(positionRef.current - speed);

        setIndex(indexRef.current === 0 ? last : indexRef.current - 1);
      }
    },

    [
      isPinch,
      scenesCount,
      containerWidth,
      positionRef,
      isDraggingRef,
      indexRef,
      setPosition,
      setIndex,
    ]
  );

  const cancelDrag = useCallback(() => {
    setPosition(0);
    setIsDragging(0);
  }, [setPosition, setIsDragging]);

  /**
   * Avance ou recule d'une image. Sert la navigation au clavier, seul moyen de
   * faire tourner le vehicule sans souris ni ecran tactile.
   */
  const stepFrame = useCallback(
    (direction: 1 | -1) => {
      if (scenesCount <= 1) return;

      interruptIntro();
      const last = scenesCount - 1;
      setAuto(false);

      setIndex(
        direction === 1
          ? indexRef.current >= last
            ? 0
            : indexRef.current + 1
          : indexRef.current === 0
            ? last
            : indexRef.current - 1
      );
    },
    [scenesCount, interruptIntro, setAuto, setIndex, indexRef]
  );

  useEffect(() => {
    const panoElement = pano.current;
    if (!panoElement) return;

    const handleLeave = (e: MouseEvent) => {
      if (!panoElement.contains(e.relatedTarget as Node)) {
        cancelDrag();
      }
    };

    panoElement.addEventListener("mouseleave", handleLeave);
    return () => {
      panoElement.removeEventListener("mouseleave", handleLeave);
    };
  }, [cancelDrag]);

  useGesture(
    {
      onMouseDown: ({ pinching, event }) => {
        if (pinching) return;

        interruptIntro();
        setAuto(false);

        setIsDragging(1);

        setPosition(event.clientX);
      },

      onTouchStart: ({ pinching, event }) => {
        if (pinching || event.touches.length > 1) return;

        interruptIntro();
        setAuto(false);

        setIsDragging(1);

        setPosition(event.touches[0].clientX);

        setIsTouching(true);
      },

      onTouchMove: ({ event }) => {
        handleMove(event.touches[0].clientX);
      },

      onTouchEnd: () => {
        setIsTouching(false);
      },

      onMouseMove: ({ event }) => {
        handleMove(event.clientX);
      },

      onMouseUp: () => {
        cancelDrag();
      },

      onPinch: ({
        origin: [ox, oy],

        first,

        movement: [ms],

        offset: [s],

        memo,
      }) => {
        if (!pano.current) return memo;

        setIsPinch(true);
        isPinchRef.current = true;

        if (first) {
          interruptIntro();

          const { width, height, x, y } = pano.current.getBoundingClientRect();

          const tx = ox - (x + width / 2);

          const ty = oy - (y + height / 2);

          memo = [panRef.current.x, panRef.current.y, tx, ty];
        }

        const x = memo[0] - (ms - 1) * memo[2];

        const y = memo[1] - (ms - 1) * memo[3];

        setPanValue(s === PINCH_SCALE_MIN ? { x: 0, y: 0 } : { x, y });

        onScaleChange(s);

        return memo;
      },

      onPinchEnd: () => {
        setIsPinch(false);
        isPinchRef.current = false;
      },
    },

    {
      target: pano,

      pinch: {
        scaleBounds: { min: PINCH_SCALE_MIN, max: PINCH_SCALE_MAX },

        rubberband: false,
      },
    }
  );

  // Un zoom venu du slider ou des boutons recadre au centre. Pendant un pinch
  // on passe la main : le handler gere lui-meme la translation vers le point
  // pince, et repasser ici la remettrait a zero a chaque frame.
  useEffect(() => {
    if (isPinchRef.current) return;
    setPanValue({ x: 0, y: 0 });
  }, [scale, setPanValue]);

  const shouldShowHotspots =
    scale === PINCH_SCALE_MIN &&
    scenesCount >= FLAT_HOTSPOT_MIN_SCENES &&
    !!scenes?.[index]?.hotspotsImage?.length &&
    (isIntervalComplete || (prefersReducedMotion && !isIntroPending));

  return {
    index,
    pano,
    pan,
    isPinch,
    stepFrame,
    prefersReducedMotion,
    shouldShowHotspots,
  };
};
