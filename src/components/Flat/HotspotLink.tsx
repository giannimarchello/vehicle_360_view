import React, { useState, useEffect, useRef, useCallback } from "react";
import { HotspotFlat } from "../../types";

interface HotspotLinkProps {
  item: HotspotFlat;
  isActive: boolean;
  onActivate: (id: number | null) => void;
}

function useContainerShort(ref: React.RefObject<HTMLButtonElement | null>) {
  const [short, setShort] = useState(0);

  const measure = useCallback(() => {
    const container = ref.current?.offsetParent as HTMLElement | null;
    if (container) {
      setShort(Math.min(container.offsetWidth, container.offsetHeight));
    }
  }, [ref]);

  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  return short;
}

const HotspotLink = ({ item, isActive, onActivate }: HotspotLinkProps) => {
  const btnRef = useRef<HTMLButtonElement>(null);
  const short = useContainerShort(btnRef);
  const [left, top] = item.position;

  const closedDot = Math.max(16, Math.min(40, short * 0.07));
  const closedRing = closedDot * 1.2;
  const closedPing = closedDot * 1.3;
  const openSize = Math.max(120, Math.min(300, short * 0.55));

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onActivate(isActive ? null : item.id);
  };

  useEffect(() => {
    if (!isActive) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (btnRef.current && !btnRef.current.contains(e.target as Node)) {
        onActivate(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isActive, onActivate]);

  const ringSize = isActive ? openSize + 10 : closedRing;

  return (
    <button
      ref={btnRef}
      onMouseDown={handleClick}
      className="absolute flex items-center justify-center transition-all duration-500 ease-out"
      style={{
        zIndex: isActive ? 1000 : 100,
        top: isActive ? "50%" : `${top}%`,
        left: isActive ? "50%" : `${left}%`,
        transform: "translate(-50%, -50%)",
      }}
    >
      {!isActive && (
        <div
          className="absolute rounded-full border-2 border-white/30"
          style={{
            width: closedPing,
            height: closedPing,
            animation: "hotspot-ping 2s cubic-bezier(0, 0, 0.2, 1) infinite",
          }}
        />
      )}

      <div
        className="absolute rounded-full transition-all duration-500 ease-out"
        style={{
          width: ringSize,
          height: ringSize,
          background: isActive
            ? "none"
            : "radial-gradient(circle, rgba(255,255,255,0.08) 0%, transparent 70%)",
          border: isActive
            ? "3px solid rgba(255,255,255,0.6)"
            : "2px solid rgba(255,255,255,0.5)",
          boxShadow: isActive
            ? "0 0 30px rgba(255,255,255,0.15), inset 0 0 20px rgba(0,0,0,0.3)"
            : "0 0 12px rgba(255,255,255,0.1)",
        }}
      />

      <div
        className="relative overflow-hidden rounded-full transition-all duration-500 ease-out"
        style={{
          width: isActive ? openSize : closedDot,
          height: isActive ? openSize : closedDot,
        }}
      >
        <img
          src={item.url}
          alt=""
          className="h-full w-full rounded-full object-cover"
          draggable={false}
        />
      </div>
    </button>
  );
};

export default HotspotLink;
