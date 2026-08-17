/* eslint-disable react/no-unknown-property */
import { Html } from "@react-three/drei";
import { Hotspot3D, HotspotPosition3D } from "../../types";

/** Cote du conteneur HTML projete sur le canvas, en pixels. */
const HOTSPOT_SIZE_PX = 70;

interface HotspotProps {
  item: Hotspot3D;
  /** Ce hotspot est le hotspot ouvert. */
  isOpen: boolean;
  /** Un autre hotspot est ouvert : celui-ci s'efface. */
  isAnotherOpen: boolean;
  onToggle: () => void;
  onRequestFocusHotspot: (position: HotspotPosition3D) => void;
}

const Hotspot = ({
  item,
  isOpen,
  isAnotherOpen,
  onToggle,
  onRequestFocusHotspot,
}: HotspotProps) => {
  if (isAnotherOpen) {
    return null;
  }

  const handleClick = () => {
    onRequestFocusHotspot(item.position);
    onToggle();
  };

  return (
    <mesh position={item.position}>
      <Html
        center
        zIndexRange={isOpen ? [1100, 0] : [999, 0]}
        style={{
          width: `${HOTSPOT_SIZE_PX}px`,
          height: `${HOTSPOT_SIZE_PX}px`,
        }}
      >
        <div
          onClick={handleClick}
          className={`relative flex h-full w-full items-center justify-center animate-fade-in transition-all duration-500 ease-out ${
            isOpen
              ? "z-[1000] scale-[10.5] max-[600px]:scale-[7.5]"
              : "z-[800] scale-100"
          }`}
        >
          {/* Anneau pulsant, uniquement a l'etat ferme */}
          {!isOpen && (
            <div
              className="absolute rounded-full border-2 border-teal-200"
              style={{
                width: 40,
                height: 40,
                animation:
                  "hotspot-ping 2s cubic-bezier(0, 0, 0.2, 1) infinite",
              }}
            />
          )}

          {/* Halo exterieur */}
          <div
            className="absolute rounded-full transition-all duration-500 ease-out"
            style={{
              width: isOpen ? 50 : 48,
              height: isOpen ? 50 : 48,
              border: isOpen
                ? "1px solid rgba(255,255,255,0.6)"
                : "2px solid rgba(255,255,255,0.5)",
              boxShadow: isOpen
                ? "0 0 20px rgba(255,255,255,0.12), inset 0 0 10px rgba(0,0,0,0.2)"
                : "0 0 12px rgba(255,255,255,0.1)",
              background: isOpen
                ? "none"
                : "radial-gradient(circle, rgba(255,255,255,0.06) 0%, transparent 70%)",
            }}
          />

          {/* Vignette */}
          <div
            className="relative overflow-hidden rounded-full transition-all duration-500 ease-out"
            style={{
              width: isOpen ? 48 : 46,
              height: isOpen ? 48 : 46,
            }}
          >
            <img
              src={item.url}
              alt=""
              draggable={false}
              className="h-full w-full rounded-full object-cover"
            />
          </div>
        </div>
      </Html>
    </mesh>
  );
};

export default Hotspot;
