import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { DOLLY_ASPECT_RATIO } from "../../constants";

interface DollyProps {
  fov: number;
  size: number;
}

/**
 * Compense l'ecart entre le ratio du viewport et le 16/9 de reference, pour
 * que le cadrage reste constant quelle que soit la forme de la fenetre.
 */
export function Dolly({ fov, size }: DollyProps) {
  const lastAspect = useRef(Number.NaN);
  const lastFov = useRef(Number.NaN);

  useFrame((state) => {
    const camera = state.camera as THREE.PerspectiveCamera;

    // Recalculer la matrice de projection a chaque frame coute cher pour rien :
    // seuls un changement de FOV ou de ratio la rendent obsolete.
    if (camera.aspect === lastAspect.current && fov === lastFov.current) {
      return;
    }

    lastAspect.current = camera.aspect;
    lastFov.current = fov;

    const cameraHeight = Math.tan(THREE.MathUtils.degToRad(fov / size));
    const ratio = camera.aspect / DOLLY_ASPECT_RATIO;
    const newCameraHeight = cameraHeight / ratio;
    camera.fov = THREE.MathUtils.radToDeg(Math.atan(newCameraHeight)) * size;
    camera.updateProjectionMatrix();
  });

  return null;
}
