import React, { Suspense, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import { MapPin } from "lucide-react";
import { useGesture } from "@use-gesture/react";
import SceneLoader from "./SceneLoader";
import HotspotCameraFocus from "./HotspotCameraFocus";
import { Dolly } from "./Dolly";
import LeftControls from "../LeftControls";
import LoadingIndicator from "../LoadingIndicator";
import { useData } from "../../context/DataContext";
import { HotspotPosition3D } from "../../types";
import {
  FOV_DEFAULT,
  FOV_MIN,
  FOV_MAX,
  FOV_WHEEL_FACTOR,
  FOV_WHEEL_SIGN_FACTOR,
  CAMERA_INITIAL,
  ORBIT_DAMPING_FACTOR,
  ORBIT_AUTO_ROTATE_SPEED,
  ORBIT_ROTATE_SPEED,
  DOLLY_SIZE,
  TONE_MAPPING_EXPOSURE,
  DPR_RANGE,
} from "../../constants";

/** Orchestrateur de la vue interieure : panorama equirectangulaire en 3D. */
const PanoController3D = () => {
  const panoRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const [focusHotspotPosition, setFocusHotspotPosition] =
    useState<HotspotPosition3D | null>(null);
  const [fov, setFov] = useState(FOV_DEFAULT);
  const [auto, setAuto] = useState(false);
  const { scenes } = useData();

  const currentScene = scenes.find((scene) => scene.current);
  // R3F ne lit `camera` qu'au montage : la valeur derivee suffit, un etat
  // synchronise par effet n'aurait aucun effet apres coup.
  const initialCameraPosition = currentScene?.cameraPos ?? CAMERA_INITIAL;
  const hotspotCount = currentScene?.hotspotsImage?.length ?? 0;

  function onMouseWheel(e: React.WheelEvent) {
    if ((e.target as HTMLElement).nodeName === "CANVAS") {
      const fovVal =
        Math.sign(e.deltaY) * FOV_WHEEL_SIGN_FACTOR +
        fov +
        e.deltaY * FOV_WHEEL_FACTOR;
      setFov(THREE.MathUtils.clamp(fovVal, FOV_MIN, FOV_MAX));
    }
  }

  useGesture(
    {
      onDrag: () => {
        setAuto(false);
      },
    },
    {
      target: panoRef,
    }
  );

  return (
    <div
      onWheel={onMouseWheel}
      ref={panoRef}
      className="relative h-full w-full cursor-pointer select-none overflow-hidden bg-neutral-950 transition-all [&_canvas]:select-none [&_canvas]:transition-all [&_canvas]:duration-200 [&_canvas]:ease-in-out"
      style={{ minWidth: 0 }}
    >
      <Canvas
        dpr={DPR_RANGE}
        camera={{ fov: fov, position: initialCameraPosition }}
        ref={canvasRef}
        linear={true}
        flat
        gl={{
          alpha: true,
          stencil: true,
          depth: true,
          antialias: false,
          preserveDrawingBuffer: true,
        }}
        onCreated={(state) =>
          (state.gl.toneMappingExposure = TONE_MAPPING_EXPOSURE)
        }
      >
        <Dolly fov={fov} size={DOLLY_SIZE} />
        <OrbitControls
          ref={controlsRef}
          enableDamping
          dampingFactor={ORBIT_DAMPING_FACTOR}
          autoRotate={auto}
          autoRotateSpeed={ORBIT_AUTO_ROTATE_SPEED}
          enableZoom={false}
          rotateSpeed={ORBIT_ROTATE_SPEED}
          enabled={true}
        />
        <HotspotCameraFocus
          controlsRef={controlsRef}
          targetHotspot={focusHotspotPosition}
        />

        {/* Le loader vit dans le fallback : il etait auparavant monte en
            permanence sous le canvas, meme une fois la scene prete. */}
        <Suspense
          fallback={
            <Html center>
              <LoadingIndicator />
            </Html>
          }
        >
          <SceneLoader
            scenes={scenes}
            canvasRef={canvasRef}
            onRequestFocusHotspot={setFocusHotspotPosition}
          />
        </Suspense>
      </Canvas>

      <LeftControls variant="3d" setFov={setFov} fov={fov} panoRef={panoRef} />

      <div className="pointer-events-none absolute right-4 bottom-4 flex items-center gap-2 rounded-lg border border-white/[0.08] bg-black/50 px-3 py-1.5 backdrop-blur-sm">
        <MapPin size={13} className="text-neutral-400" />
        <span className="text-[11px] font-medium tabular-nums text-neutral-400">
          {hotspotCount} hotspot{hotspotCount !== 1 ? "s" : ""}
        </span>
      </div>
    </div>
  );
};

export default PanoController3D;
