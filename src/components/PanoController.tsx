import { lazy, Suspense } from "react";
import PanoControllerFlat from "./Flat/PanoControllerFlat";
import ViewerFrame from "./ViewerFrame";
import LoadingPage from "./LoadingPage";
import { useData } from "../context/DataContext";

/**
 * Chargee a la demande : elle entraine Three.js et Drei, soit l'essentiel du
 * poids de l'application, alors que la vue exterieure est celle affichee par
 * defaut et n'en a aucun besoin.
 */
const PanoController3D = lazy(() => import("./3D/PanoController3D"));

/**
 * Aiguille vers la vue exterieure ou interieure. Les deux vues lisent leurs
 * donnees dans le contexte : rien ne transite par des props ici.
 */
const PanoController = () => {
  const { contextView } = useData();

  if (!contextView) return null;

  return (
    <ViewerFrame>
      {contextView === "360" ? (
        <Suspense fallback={<LoadingPage />}>
          <PanoController3D />
        </Suspense>
      ) : (
        <PanoControllerFlat />
      )}
    </ViewerFrame>
  );
};

export default PanoController;
