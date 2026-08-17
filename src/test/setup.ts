import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

// @testing-library/react ne nettoie pas automatiquement le DOM entre les
// tests sous Vitest sans cet appel explicite : sans lui, chaque `render()`
// s'empile sur le precedent au sein d'un meme fichier.
afterEach(() => {
  cleanup();
});

// jsdom n'implemente pas ResizeObserver ; useSliderGesture s'en sert pour
// mesurer le conteneur du viewer exterieur.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

if (!("ResizeObserver" in globalThis)) {
  Object.defineProperty(globalThis, "ResizeObserver", {
    writable: true,
    configurable: true,
    value: ResizeObserverStub,
  });
}

// jsdom n'implemente pas non plus `matchMedia`. Le stub renvoie "aucune
// preference" par defaut ; les tests qui en ont besoin le remplacent eux-memes.
if (!window.matchMedia) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}
