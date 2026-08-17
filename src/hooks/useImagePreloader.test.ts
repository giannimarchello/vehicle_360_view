import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import useImagePreloader from "./useImagePreloader";
import type { SceneFlat } from "../types";

function makeScene(id: number, current = false): SceneFlat {
  return {
    id,
    type: "flat",
    current,
    finalUrl: `/images/scene-${id}.jpeg`,
  };
}

/**
 * Remplace `window.Image` par une fausse implementation controlable : chaque
 * URL peut etre resolue en succes ou en echec, sur demande explicite plutot
 * qu'au chargement reel d'un fichier.
 */
class FakeImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onabort: (() => void) | null = null;
  decoding = "";
  loading = "";
  naturalWidth = 0;
  complete = false;
  private _src = "";

  static instances: FakeImage[] = [];

  set src(value: string) {
    this._src = value;
    FakeImage.instances.push(this);
  }

  get src() {
    return this._src;
  }

  decode() {
    return Promise.resolve();
  }

  resolve() {
    this.complete = true;
    this.naturalWidth = 100;
    this.onload?.();
  }

  reject() {
    this.onerror?.();
  }
}

beforeEach(() => {
  FakeImage.instances = [];
  vi.stubGlobal("Image", FakeImage);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useImagePreloader", () => {
  it("est immediatement pret quand il n'y a aucune scene", async () => {
    const { result } = renderHook(() => useImagePreloader({ scenesFlat: [] }));

    await waitFor(() => expect(result.current.isReady).toBe(true));

    expect(result.current.isComplete).toBe(true);
    expect(result.current.progress).toBe(1);
  });

  it("devient pret des que la premiere image charge, avant les autres", async () => {
    const scenes = [makeScene(0, true), makeScene(1), makeScene(2)];
    const { result } = renderHook(() =>
      useImagePreloader({ scenesFlat: scenes })
    );

    await waitFor(() => expect(FakeImage.instances.length).toBeGreaterThan(0));
    expect(result.current.isReady).toBe(false);

    FakeImage.instances[0].resolve();

    await waitFor(() => expect(result.current.isReady).toBe(true));
    expect(result.current.isComplete).toBe(false);
  });

  it("place l'image `current` en tete de file, meme si elle n'est pas la premiere du tableau", async () => {
    const scenes = [makeScene(0), makeScene(1, true), makeScene(2)];
    renderHook(() => useImagePreloader({ scenesFlat: scenes }));

    await waitFor(() => expect(FakeImage.instances.length).toBeGreaterThan(0));

    expect(FakeImage.instances[0].src).toBe("/images/scene-1.jpeg");
  });

  it("passe a `isComplete` une fois toutes les images resolues, et suit la progression", async () => {
    const scenes = [makeScene(0, true), makeScene(1), makeScene(2)];
    const { result } = renderHook(() =>
      useImagePreloader({ scenesFlat: scenes })
    );

    // La premiere image est chargee seule et attendue avant que les autres
    // ne demarrent : elles n'existent pas encore a ce stade.
    await waitFor(() => expect(FakeImage.instances.length).toBe(1));
    FakeImage.instances[0].resolve();
    await waitFor(() => expect(result.current.isReady).toBe(true));

    await waitFor(() => expect(FakeImage.instances.length).toBe(3));

    FakeImage.instances[1].resolve();
    await waitFor(() => expect(result.current.progress).toBeCloseTo(2 / 3));

    FakeImage.instances[2].resolve();
    await waitFor(() => expect(result.current.isComplete).toBe(true));
    expect(result.current.progress).toBe(1);
  });

  it("enregistre les URLs en echec sans bloquer le reste du prechargement", async () => {
    const scenes = [makeScene(0, true), makeScene(1)];
    const { result } = renderHook(() =>
      useImagePreloader({ scenesFlat: scenes })
    );

    await waitFor(() => expect(FakeImage.instances.length).toBe(1));
    FakeImage.instances[0].resolve();
    await waitFor(() => expect(FakeImage.instances.length).toBe(2));

    FakeImage.instances[1].reject();

    await waitFor(() => expect(result.current.isComplete).toBe(true));
    expect(result.current.failedUrls).toEqual(["/images/scene-1.jpeg"]);
  });

  it("deduplique les scenes qui partagent la meme URL", async () => {
    const scenes = [
      makeScene(0, true),
      { ...makeScene(1), finalUrl: "/images/scene-0.jpeg" },
    ];
    renderHook(() => useImagePreloader({ scenesFlat: scenes }));

    await waitFor(() => expect(FakeImage.instances.length).toBeGreaterThan(0));
    // Laisse le temps a un eventuel second chargement de se declencher, s'il y en avait un.
    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(FakeImage.instances).toHaveLength(1);
  });
});
