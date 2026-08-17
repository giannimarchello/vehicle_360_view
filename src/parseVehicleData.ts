import { Scene360, SceneFlat, VehicleData } from "./types";

/**
 * Forme brute des donnees telle que TypeScript l'infere du JSON importe :
 * `type` y est un `string` quelconque et les positions de simples `number[]`.
 * Ce module est le seul endroit ou cette forme large existe.
 */
export interface RawHotspot {
  id: number;
  url: string;
  position: number[];
}

export interface RawScene {
  id: number;
  name?: string;
  type: string;
  current: boolean;
  finalUrl: string;
  cameraPos?: number[];
  hotspotsImage?: RawHotspot[];
}

export interface RawVehicleData {
  scenes: RawScene[];
  scenesFlat: RawScene[];
}

export class VehicleDataError extends Error {
  constructor(message: string) {
    super(`Donnees vehicule invalides : ${message}`);
    this.name = "VehicleDataError";
  }
}

/**
 * Prefixe les chemins d'assets par la base de deploiement. Les donnees les
 * declarent absolus (`/images/...`), ce qui casserait l'application servie
 * depuis un sous-chemin.
 */
function resolveAssetUrl(path: string): string {
  if (/^(https?:)?\/\//.test(path)) return path;
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, "")}`;
}

function toTriplet(
  values: number[] | undefined,
  what: string
): [number, number, number] {
  if (!values || values.length !== 3) {
    throw new VehicleDataError(
      `${what} attend 3 coordonnees, recu ${values?.length ?? 0}`
    );
  }
  return [values[0], values[1], values[2]];
}

function toPair(values: number[], what: string): [number, number] {
  if (values.length < 2) {
    throw new VehicleDataError(
      `${what} attend 2 coordonnees, recu ${values.length}`
    );
  }
  return [values[0], values[1]];
}

function parseScene360(raw: RawScene): Scene360 {
  if (raw.type !== "360") {
    throw new VehicleDataError(
      `scene ${raw.id} : type "360" attendu, recu "${raw.type}"`
    );
  }

  return {
    id: raw.id,
    name: raw.name,
    type: "360",
    current: raw.current,
    finalUrl: resolveAssetUrl(raw.finalUrl),
    cameraPos: toTriplet(raw.cameraPos, `scene ${raw.id} : cameraPos`),
    hotspotsImage: raw.hotspotsImage?.map((hotspot) => ({
      id: hotspot.id,
      url: resolveAssetUrl(hotspot.url),
      position: toTriplet(
        hotspot.position,
        `hotspot ${hotspot.id} de la scene ${raw.id}`
      ),
    })),
  };
}

function parseSceneFlat(raw: RawScene): SceneFlat {
  if (raw.type !== "flat") {
    throw new VehicleDataError(
      `scene plate ${raw.id} : type "flat" attendu, recu "${raw.type}"`
    );
  }

  return {
    id: raw.id,
    name: raw.name,
    type: "flat",
    current: raw.current,
    finalUrl: resolveAssetUrl(raw.finalUrl),
    hotspotsImage: raw.hotspotsImage?.map((hotspot) => ({
      id: hotspot.id,
      url: resolveAssetUrl(hotspot.url),
      position: toPair(
        hotspot.position,
        `hotspot ${hotspot.id} de la scene plate ${raw.id}`
      ),
    })),
  };
}

/**
 * Convertit les donnees brutes en types du domaine, en verifiant ce que
 * TypeScript ne peut pas garantir depuis un JSON : le discriminant `type` et
 * la longueur des tuples de coordonnees.
 *
 * @throws {VehicleDataError} si une scene ou un hotspot est mal forme.
 */
export function parseVehicleData(raw: RawVehicleData): VehicleData {
  return {
    scenes: raw.scenes.map(parseScene360),
    scenesFlat: raw.scenesFlat.map(parseSceneFlat),
  };
}
