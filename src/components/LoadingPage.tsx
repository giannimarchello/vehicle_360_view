import LoadingIndicator from "./LoadingIndicator";

/** Ecran plein cadre affiche pendant le prefetch des images exterieures. */
const LoadingPage = () => {
  return (
    <div className="flex h-full w-full items-center justify-center bg-neutral-950">
      <LoadingIndicator />
    </div>
  );
};

export default LoadingPage;
