/** Vue active : exterieur (sequence d'images) ou interieur (panorama 3D). */
export type ContextView = "flat" | "360" | null;

/** Position d'une camera dans la scene 3D. */
export type CameraPosition = [number, number, number];

/** Coordonnees monde d'un hotspot, sur la sphere panoramique. */
export type HotspotPosition3D = [number, number, number];

/**
 * Position d'un hotspot sur une image plate, en pourcentages [gauche, haut]
 * relatifs au conteneur de l'image. Volontairement distincte de
 * {@link HotspotPosition3D} : les deux vues n'ont ni la meme unite ni la meme
 * dimension, les confondre laissait passer des coordonnees 3D dans du CSS.
 */
export type HotspotPositionFlat = [number, number];

interface HotspotBase {
  id: number;
  /** Image de detail affichee a l'ouverture du hotspot. */
  url: string;
}

export interface Hotspot3D extends HotspotBase {
  position: HotspotPosition3D;
}

export interface HotspotFlat extends HotspotBase {
  position: HotspotPositionFlat;
}

interface SceneBase {
  id: number;
  name?: string;
  /** Marque la scene affichee par defaut. */
  current: boolean;
  /** Chemin de l'image, relatif a la racine publique. */
  finalUrl: string;
}

/** Scene interieure : panorama equirectangulaire projete sur une sphere. */
export interface Scene360 extends SceneBase {
  type: "360";
  cameraPos: CameraPosition;
  hotspotsImage?: Hotspot3D[];
}

/** Scene exterieure : une image de la sequence de rotation. */
export interface SceneFlat extends SceneBase {
  type: "flat";
  hotspotsImage?: HotspotFlat[];
}

/** Une scene, quelle que soit sa vue. Discriminee par `type`. */
export type Scene = Scene360 | SceneFlat;

export interface VehicleData {
  scenes: Scene360[];
  scenesFlat: SceneFlat[];
}
