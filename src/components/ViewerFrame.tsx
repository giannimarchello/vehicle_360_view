import React from "react";
import { Globe, Undo2 } from "lucide-react";
import { useData } from "../context/DataContext";

interface ViewerFrameProps {
  children: React.ReactNode;
}

function ExterieurIcon() {
  return (
    <div className="flex gap-[-3px]">
      <Undo2
        className="text-teal-400 rotate-180 mr-[-5px] mt-[3px]"
        size={14}
      />
      <Undo2 className="text-teal-400" size={14} />
    </div>
  );
}

export default function ViewerFrame({ children }: ViewerFrameProps) {
  const { contextView, setContextView, scenes, scenesFlat } = useData();

  const getMenuButtonClassName = (isActive: boolean) =>
    `flex items-center gap-2 rounded-lg px-3 py-1.5 ring-1 transition ${
      isActive
        ? "bg-teal-500/15 text-teal-300 ring-teal-400/50"
        : "bg-neutral-800 text-neutral-200 ring-neutral-700/60 hover:bg-neutral-700/80"
    }`;

  return (
    <div className="flex h-full w-full flex-col gap-4 p-2 px-2 py-2 sm:gap-4 sm:px-4 sm:py-4  pt-5">
      <div className="flex items-center justify-center">
        <div className="flex items-center gap-2.5">
          {scenesFlat.length ? (
            <button
              onClick={() => setContextView("flat")}
              className={getMenuButtonClassName(contextView === "flat")}
            >
              <ExterieurIcon />
              <span className="text-xs font-semibold">Exterieur 360</span>
            </button>
          ) : null}
          {scenesFlat.length && scenes.length ? (
            <div className="h-4 w-px bg-neutral-700" />
          ) : null}
          {scenes.length ? (
            <button
              onClick={() => setContextView("360")}
              className={getMenuButtonClassName(contextView === "360")}
            >
              <Globe size={14} className="text-teal-400" />
              <span className="text-xs font-semibold">Interieur 360</span>
            </button>
          ) : null}
        </div>
      </div>

      <div className="relative flex-1 overflow-hidden rounded-xl ring-1 ring-neutral-700/60">
        <div className="absolute inset-0">{children}</div>
        <div className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-white/[0.04]" />
      </div>
    </div>
  );
}
