import { RefObject, useEffect, useMemo } from "react";
import { useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";
import Scene from "./Scene";
import { HotspotPosition3D, Scene360 } from "../../types";

interface SceneLoaderProps {
  scenes: Scene360[];
  canvasRef: RefObject<HTMLCanvasElement | null>;
  onRequestFocusHotspot: (position: HotspotPosition3D) => void;
}

/** Charge et configure les textures panoramiques, puis monte la scene courante. */
const SceneLoader = ({
  scenes,
  canvasRef,
  onRequestFocusHotspot,
}: SceneLoaderProps) => {
  const { gl } = useThree();
  const maxAnisotropy = gl.capabilities.getMaxAnisotropy();

  const loaded = useLoader(
    THREE.TextureLoader,
    scenes.map((scene) => scene.finalUrl)
  );

  // Configurer une texture la mute : le faire dans un memo plutot qu'au fil du
  // rendu evite de rejouer ces ecritures a chaque passe de React.
  const textures = useMemo(() => {
    const list = Array.isArray(loaded) ? loaded : [loaded];

    list.forEach((texture) => {
      // La sphere est vue de l'interieur : on retourne la texture en X pour
      // que le panorama ne soit pas en miroir.
      texture.wrapS = THREE.RepeatWrapping;
      texture.repeat.x = -1;
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.anisotropy = maxAnisotropy;
    });

    return list;
  }, [loaded, maxAnisotropy]);

  // Pre-initialisation GPU, pour eviter la saccade au premier rendu. Elle
  // vivait dans un composant `Preloader` distinct qui rechargeait les memes
  // URLs en parallele de celui-ci.
  useEffect(() => {
    textures.forEach((texture) => gl.initTexture(texture));
  }, [gl, textures]);

  const currentIndex = scenes.findIndex((scene) => scene.current);

  if (currentIndex === -1) return null;

  return (
    <Scene
      texture={textures[currentIndex]}
      item={scenes[currentIndex]}
      canvasRef={canvasRef}
      onRequestFocusHotspot={onRequestFocusHotspot}
    />
  );
};

export default SceneLoader;
