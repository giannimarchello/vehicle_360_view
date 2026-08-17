import PanoController from "./components/PanoController";
import LoadingPage from "./components/LoadingPage";
import { DataProvider, useData } from "./context/DataContext";

function ViewerLayout() {
  const { contextView, preload } = useData();

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-neutral-900">
      <div className="relative flex flex-1 flex-col overflow-hidden">
        {contextView && preload.isReady ? <PanoController /> : null}
        {!preload.isReady && <LoadingPage />}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <DataProvider>
      <ViewerLayout />
    </DataProvider>
  );
}
