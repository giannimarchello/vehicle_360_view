import React, { createContext, useContext, useMemo, useState } from "react";
import VEHICLE_DATA from "../mockup_vehicle.json";
import { parseVehicleData } from "../parseVehicleData";
import useImagePreloader, { PreloadState } from "../hooks/useImagePreloader";
import { Scene360, SceneFlat, ContextView } from "../types";

interface DataContextValue {
  scenes: Scene360[];
  scenesFlat: SceneFlat[];
  contextView: ContextView;
  /** Avancement du prechargement des images exterieures. */
  preload: PreloadState;
  /** Passe a true une fois l'animation d'introduction lancee par l'utilisateur. */
  hasLaunchedIntro: boolean;
  setScenes: React.Dispatch<React.SetStateAction<Scene360[]>>;
  setScenesFlat: React.Dispatch<React.SetStateAction<SceneFlat[]>>;
  setContextView: React.Dispatch<React.SetStateAction<ContextView>>;
  setHasLaunchedIntro: React.Dispatch<React.SetStateAction<boolean>>;
}

const DataContext = createContext<DataContextValue | null>(null);

/**
 * Source unique des donnees vehicule et de l'etat de navigation (vue active,
 * intro lancee, avancement du prechargement). Toute la hierarchie du viewer
 * lit ce contexte via {@link useData} plutot que de faire transiter ces
 * valeurs par des props.
 */
export function DataProvider({ children }: { children: React.ReactNode }) {
  // Normalise au premier rendu plutot qu'a l'import : une donnee malformee
  // leve alors pendant le rendu, ou l'ErrorBoundary peut la rattraper.
  const [vehicleData] = useState(() => parseVehicleData(VEHICLE_DATA));
  const [scenes, setScenes] = useState<Scene360[]>(vehicleData.scenes);
  const [scenesFlat, setScenesFlat] = useState<SceneFlat[]>(
    vehicleData.scenesFlat
  );
  const [contextView, setContextView] = useState<ContextView>("flat");
  const [hasLaunchedIntro, setHasLaunchedIntro] = useState(false);

  // Monte une seule fois ici : l'ecran de chargement et le lanceur d'animation
  // ont tous deux besoin de cet avancement, a deux niveaux differents.
  const preload = useImagePreloader({ scenesFlat });

  // Sans memo, l'objet est recree a chaque rendu du provider et invalide tous
  // les consommateurs, y compris la vue 3D.
  const value = useMemo<DataContextValue>(
    () => ({
      scenes,
      scenesFlat,
      contextView,
      preload,
      hasLaunchedIntro,
      setScenes,
      setScenesFlat,
      setContextView,
      setHasLaunchedIntro,
    }),
    [scenes, scenesFlat, contextView, preload, hasLaunchedIntro]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

/**
 * @throws {Error} si appele hors d'un {@link DataProvider}.
 */
export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used within DataProvider");
  return ctx;
}
