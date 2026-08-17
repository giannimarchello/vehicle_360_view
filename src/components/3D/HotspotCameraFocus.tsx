import React, { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { HotspotPosition3D } from "../../types";

interface HotspotCameraFocusProps {
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  targetHotspot: HotspotPosition3D | null;
  onComplete?: () => void;
}

const HotspotCameraFocus = ({
  controlsRef,
  targetHotspot,
  onComplete,
}: HotspotCameraFocusProps) => {
  const { camera } = useThree();

  const isAnimating = useRef(false);
  const desiredTarget = useRef(new THREE.Vector3());

  useEffect(() => {
    if (!targetHotspot || !controlsRef.current) return;

    const hotspot = new THREE.Vector3(...targetHotspot);

    // direction caméra -> hotspot
    const dir = hotspot.clone().sub(camera.position).normalize();

    // OrbitControls regarde target, donc on place un target "loin devant"
    desiredTarget.current.copy(camera.position).add(dir.multiplyScalar(10));

    isAnimating.current = true;
  }, [targetHotspot, camera, controlsRef]);

  useFrame(() => {
    const controls = controlsRef.current;
    if (!controls || !isAnimating.current) return;

    // interpolation douce du target
    controls.target.lerp(desiredTarget.current, 0.12);
    controls.update();

    const dist = controls.target.distanceTo(desiredTarget.current);

    if (dist < 0.01) {
      controls.target.copy(desiredTarget.current);
      controls.update();
      isAnimating.current = false;
      onComplete?.();
    }
  });

  return null;
};

export default HotspotCameraFocus;
