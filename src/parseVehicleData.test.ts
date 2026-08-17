import { describe, expect, it } from "vitest";
import { parseVehicleData, VehicleDataError } from "./parseVehicleData";
import type { RawScene, RawVehicleData } from "./parseVehicleData";

function makeScene360(overrides: Partial<RawScene> = {}): RawScene {
  return {
    id: 1,
    type: "360",
    current: true,
    finalUrl: "/images/interieur_360.jpg",
    cameraPos: [0.1, 0.2, 0.3],
    ...overrides,
  };
}

function makeSceneFlat(overrides: Partial<RawScene> = {}): RawScene {
  return {
    id: 0,
    type: "flat",
    current: true,
    finalUrl: "/images/vehicule_exterieur/exterieur_0.jpeg",
    ...overrides,
  };
}

describe("parseVehicleData", () => {
  it("accepte des donnees bien formees et prefixe les URLs relatives", () => {
    const raw: RawVehicleData = {
      scenes: [makeScene360()],
      scenesFlat: [makeSceneFlat()],
    };

    const result = parseVehicleData(raw);

    expect(result.scenes).toHaveLength(1);
    expect(result.scenes[0]).toMatchObject({
      type: "360",
      cameraPos: [0.1, 0.2, 0.3],
    });
    expect(result.scenesFlat[0].finalUrl).toBe(
      "/images/vehicule_exterieur/exterieur_0.jpeg"
    );
  });

  it("convertit les hotspots 3D en tuples a 3 coordonnees", () => {
    const raw: RawVehicleData = {
      scenes: [
        makeScene360({
          hotspotsImage: [
            {
              id: 1,
              url: "/images/hotspots/hotspots_1.jpg",
              position: [1, 2, 3],
            },
          ],
        }),
      ],
      scenesFlat: [],
    };

    const result = parseVehicleData(raw);

    expect(result.scenes[0].hotspotsImage).toEqual([
      { id: 1, url: "/images/hotspots/hotspots_1.jpg", position: [1, 2, 3] },
    ]);
  });

  it("convertit les hotspots plats en tuples a 2 coordonnees, meme avec un surplus", () => {
    const raw: RawVehicleData = {
      scenes: [],
      scenesFlat: [
        makeSceneFlat({
          hotspotsImage: [
            {
              id: 1,
              url: "/images/hotspots/hotspots_1.jpg",
              position: [10, 20, 999],
            },
          ],
        }),
      ],
    };

    const result = parseVehicleData(raw);

    expect(result.scenesFlat[0].hotspotsImage).toEqual([
      { id: 1, url: "/images/hotspots/hotspots_1.jpg", position: [10, 20] },
    ]);
  });

  it("rejette une scene 360 dont le type ne correspond pas", () => {
    const raw: RawVehicleData = {
      scenes: [makeScene360({ type: "flat" })],
      scenesFlat: [],
    };

    expect(() => parseVehicleData(raw)).toThrow(VehicleDataError);
  });

  it("rejette une scene plate dont le type ne correspond pas", () => {
    const raw: RawVehicleData = {
      scenes: [],
      scenesFlat: [makeSceneFlat({ type: "360" })],
    };

    expect(() => parseVehicleData(raw)).toThrow(VehicleDataError);
  });

  it("rejette une cameraPos qui n'a pas exactement 3 coordonnees", () => {
    const raw: RawVehicleData = {
      scenes: [makeScene360({ cameraPos: [1, 2] })],
      scenesFlat: [],
    };

    expect(() => parseVehicleData(raw)).toThrow(/cameraPos/);
  });

  it("rejette un hotspot 3D dont la position n'a pas 3 coordonnees", () => {
    const raw: RawVehicleData = {
      scenes: [
        makeScene360({
          hotspotsImage: [
            { id: 1, url: "/images/hotspots/hotspots_1.jpg", position: [1, 2] },
          ],
        }),
      ],
      scenesFlat: [],
    };

    expect(() => parseVehicleData(raw)).toThrow(VehicleDataError);
  });

  it("rejette un hotspot plat dont la position a moins de 2 coordonnees", () => {
    const raw: RawVehicleData = {
      scenes: [],
      scenesFlat: [
        makeSceneFlat({
          hotspotsImage: [
            { id: 1, url: "/images/hotspots/hotspots_1.jpg", position: [10] },
          ],
        }),
      ],
    };

    expect(() => parseVehicleData(raw)).toThrow(VehicleDataError);
  });

  it("accepte une liste de scenes vide", () => {
    const raw: RawVehicleData = { scenes: [], scenesFlat: [] };

    const result = parseVehicleData(raw);

    expect(result).toEqual({ scenes: [], scenesFlat: [] });
  });
});
