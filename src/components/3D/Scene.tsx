/* eslint-disable react/no-unknown-property */
import { RefObject, useCallback, useState } from "react";
import * as THREE from "three";
import Hotspot from "./Hotspot";
import { HotspotPosition3D, Scene360 } from "../../types";
import useCloseOnCanvasClick from "../../hooks/useCloseOnCanvasClick";
import {
  SPHERE_RADIUS,
  SPHERE_WIDTH_SEGMENTS,
  SPHERE_HEIGHT_SEGMENTS,
  AMBIENT_LIGHT_INTENSITY,
} from "../../constants";

interface SceneProps {
  texture: THREE.Texture;
  item: Scene360;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  onRequestFocusHotspot: (position: HotspotPosition3D) => void;
}

const Scene = ({
  texture,
  item,
  canvasRef,
  onRequestFocusHotspot,
}: SceneProps) => {
  /**
   * Source unique de l'ouverture des hotspots : un seul peut etre ouvert a la
   * fois. Chaque hotspot gardait auparavant son propre etat en plus de
   * celui-ci, les deux pouvant diverger.
   */
  const [openHotspotId, setOpenHotspotId] = useState<number | null>(null);

  const closeHotspot = useCallback(() => setOpenHotspotId(null), []);

  useCloseOnCanvasClick({
    canvasRef,
    enabled: openHotspotId !== null,
    onClose: closeHotspot,
  });

  const hotspots = item.hotspotsImage ?? [];

  return (
    <group dispose={null}>
      <ambientLight intensity={AMBIENT_LIGHT_INTENSITY} />
      <directionalLight />
      <mesh>
        <sphereGeometry
          args={[SPHERE_RADIUS, SPHERE_WIDTH_SEGMENTS, SPHERE_HEIGHT_SEGMENTS]}
        />
        <meshBasicMaterial
          attach="material"
          map={texture}
          side={THREE.DoubleSide}
        />
      </mesh>

      {hotspots.map((hotspot) => (
        <Hotspot
          key={hotspot.id}
          item={hotspot}
          isOpen={openHotspotId === hotspot.id}
          isAnotherOpen={openHotspotId !== null && openHotspotId !== hotspot.id}
          onToggle={() =>
            setOpenHotspotId(openHotspotId === hotspot.id ? null : hotspot.id)
          }
          onRequestFocusHotspot={onRequestFocusHotspot}
        />
      ))}
    </group>
  );
};

export default Scene;
