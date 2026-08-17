const BUBBLE_DELAYS_MS = [0, 160, 320];

/**
 * Bloc de chargement partage : ecran initial (prefetch des images plates) et
 * suspense de la scene 3D affichaient auparavant deux copies de ce markup.
 *
 * CSS pur plutot qu'une dependance de rendu : `react-js-loader` n'est plus
 * maintenu et ne rendait que ceci.
 */
const LoadingIndicator = () => {
  return (
    <div
      className="flex flex-col items-center gap-4"
      role="status"
      aria-label="Chargement en cours"
    >
      <div className="flex items-center gap-1.5">
        {BUBBLE_DELAYS_MS.map((delayMs) => (
          <span
            key={delayMs}
            className="size-3 rounded-full bg-teal-400"
            style={{
              animation: "loader-bubble 1.2s ease-in-out infinite",
              animationDelay: `${delayMs}ms`,
            }}
          />
        ))}
      </div>
      <p className="text-xs font-semibold uppercase tracking-widest text-neutral-400">
        Chargement
      </p>
    </div>
  );
};

export default LoadingIndicator;
