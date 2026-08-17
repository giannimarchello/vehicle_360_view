import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Sliders from "./Sliders";
import type { SceneFlat } from "../../types";

function makeScenes(count: number): SceneFlat[] {
  return Array.from({ length: count }, (_, id) => ({
    id,
    type: "flat",
    current: id === 0,
    finalUrl: `/images/scene-${id}.jpeg`,
  }));
}

/**
 * Rend le composant avec l'intro deja passee : ces tests portent sur la
 * navigation manuelle en regime stable, pas sur l'animation d'introduction.
 */
function renderSliders(scenes: SceneFlat[]) {
  return render(
    <Sliders
      scenes={scenes}
      scale={1}
      auto={false}
      setAuto={vi.fn()}
      isIntroPending={false}
      onScaleChange={vi.fn()}
    />
  );
}

describe("Sliders — navigation clavier", () => {
  it("avance d'une image avec la fleche droite", async () => {
    const user = userEvent.setup();
    renderSliders(makeScenes(5));

    const group = screen.getByRole("group");
    expect(
      screen.getByAltText("Vehicule vu sous l'angle 1 sur 5")
    ).toBeVisible();

    group.focus();
    await user.keyboard("{ArrowRight}");

    expect(
      screen.getByAltText("Vehicule vu sous l'angle 2 sur 5")
    ).toBeVisible();
  });

  it("recule et boucle sur la derniere image depuis la premiere", async () => {
    const user = userEvent.setup();
    renderSliders(makeScenes(5));

    const group = screen.getByRole("group");
    group.focus();
    await user.keyboard("{ArrowLeft}");

    expect(
      screen.getByAltText("Vehicule vu sous l'angle 5 sur 5")
    ).toBeVisible();
  });

  it("coupe l'autorotation des qu'une fleche est pressee", async () => {
    const user = userEvent.setup();
    const setAuto = vi.fn();
    render(
      <Sliders
        scenes={makeScenes(5)}
        scale={1}
        auto={true}
        setAuto={setAuto}
        isIntroPending={false}
        onScaleChange={vi.fn()}
      />
    );

    screen.getByRole("group").focus();
    await user.keyboard("{ArrowRight}");

    expect(setAuto).toHaveBeenCalledWith(false);
  });

  it("affiche un etat de secours si l'image echoue au chargement", () => {
    renderSliders(makeScenes(1));

    const img = screen.getByAltText("Vehicule vu sous l'angle 1 sur 1");
    fireEvent.error(img);

    expect(screen.getByText("Image indisponible")).toBeInTheDocument();
  });
});
