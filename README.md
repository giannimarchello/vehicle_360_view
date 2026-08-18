# Vehicle 360

Visualiseur interactif de vehicule en 360 degres, combinant une vue exterieure par sequence d'images et une vue interieure en panorama 3D avec hotspots cliquables.

## Table des matieres

- [Fonctionnalites](#fonctionnalites)
- [Stack technique](#stack-technique)
- [Installation](#installation)
- [Structure du projet](#structure-du-projet)
- [Architecture](#architecture)
- [Donnees vehicule](#donnees-vehicule)
- [Configuration](#configuration)
- [Scripts disponibles](#scripts-disponibles)
- [Qualite et CI](#qualite-et-ci)

## Fonctionnalites

- **Exterieur 360** : rotation du vehicule par glissement (drag) sur une sequence d'images, avec animation d'introduction, zoom par slider et boutons, et pinch-to-zoom mobile.
- **Interieur 360** : panorama equirectangulaire rendu dans une sphere Three.js, avec controles orbitaux (drag pour regarder autour), zoom molette et FOV ajustable.
- **Hotspots** : points d'interet cliquables. En 3D, positionnes dans la sphere interieure ; en exterieur, positionnes en pourcentage sur les images (visibles seulement lorsque le jeu d'images est assez fourni). Un clic ouvre une image detail.
- **Preloading progressif** : la premiere image exterieure bloque l'affichage, les autres se chargent en arriere-plan avec une barre de progression sur l'overlay d'intro.
- **Chargement a la demande** : la vue interieure (Three.js, Drei) n'est chargee que lorsque l'utilisateur y bascule, hors du bundle initial.
- **Accessibilite** : navigation clavier (fleches) sur la vue exterieure, `aria-label` sur les controles, respect de `prefers-reduced-motion` (l'intro est sautee si demande).
- **Plein ecran** : bascule en mode plein ecran via l'API Fullscreen du navigateur, avec detection de la sortie par Echap.
- **Responsive** : les controles lateraux s'adaptent selon la taille de la fenetre (masques sous 780px de large ou 600px de haut).

## Stack technique

| Categorie | Technologie |
|---|---|
| Framework | React 19 + TypeScript |
| Build | Vite 5 |
| 3D | Three.js, React Three Fiber, Drei |
| Gestes | @use-gesture/react (drag, pinch) |
| Styles | Tailwind CSS 4 |
| Icones | Lucide React |
| Tests | Vitest, Testing Library |

## Installation

```bash
npm install
npm run dev
```

L'application sera accessible sur `http://localhost:5173`.

## Structure du projet

```
src/
  constants.ts               # Constantes globales (FOV, sphere, timings, breakpoints)
  types.ts                   # Types partages (Scene360, SceneFlat, Hotspot3D/Flat...)
  parseVehicleData.ts        # Normalise et valide le JSON brut vers les types du domaine
  mockup_vehicle.json        # Donnees du vehicule (scenes flat + scenes 360)
  App.tsx                    # Point d'entree : affiche le loader ou le viewer
  main.tsx                   # Bootstrap React avec ErrorBoundary

  context/
    DataContext.tsx          # Etat global : scenes, vue active, avancement du preload

  components/
    PanoController.tsx        # Aiguilleur : affiche Flat ou 3D (3D chargee en lazy)
    ViewerFrame.tsx            # Cadre commun : bascule "Exterieur 360" / "Interieur 360"
    LeftControls.tsx           # Controles lateraux unifies (zoom + plein ecran, variante flat/3d)
    LoadingIndicator.tsx       # Indicateur de chargement (CSS pur)
    LoadingPage.tsx            # Ecran de chargement initial, plein cadre
    ErrorBoundary.tsx          # Capture les erreurs React avec bouton de retry

    Flat/
      PanoControllerFlat.tsx   # Orchestrateur de la vue exterieure
      Sliders.tsx              # Rendu de l'image courante + gestes drag/pinch/clavier
      AnimationLauncher.tsx    # Overlay d'introduction avec barre de progression du preload
      HotspotLink.tsx          # Hotspot positionne en CSS sur l'image exterieure

    3D/
      PanoController3D.tsx    # Orchestrateur de la vue interieure (Canvas, OrbitControls)
      Scene.tsx               # Sphere texturee + hotspots 3D, etat d'ouverture centralise
      SceneLoader.tsx         # Chargement des textures + pre-init GPU
      Hotspot.tsx             # Point d'interet 3D positionne dans la sphere
      HotspotCameraFocus.tsx  # Animation de focus camera vers un hotspot
      Dolly.tsx                # Ajustement du FOV selon l'aspect ratio, memoise

  hooks/
    useSliderGesture.ts       # Logique complete de la vue exterieure (drag/pinch/clavier/intro)
    useImagePreloader.ts      # Prefetch progressif des images flat (1ere bloquante, reste en fond)
    useFullSize.ts             # Bascule plein ecran, etat derive de l'API navigateur
    usePrefersReducedMotion.ts # Suit la preference systeme de reduction des animations
    useCloseOnCanvasClick.ts  # Ferme un hotspot 3D au clic sur le canvas

public/
  images/
    interieur_360.jpg                    # Panorama equirectangulaire interieur
    vehicule_exterieur/exterieur_*.jpeg  # Images de rotation exterieure
    hotspots/hotspots_*.jpg              # Images detail des hotspots
  favicon.svg
```

## Architecture

### Flux de donnees

```
App
  |-- DataProvider          charge et valide mockup_vehicle.json (parseVehicleData)
  |     |-- scenes / scenesFlat / contextView / hasLaunchedIntro
  |     |-- preload         avancement du prechargement (useImagePreloader)
  |
  |-- LoadingPage           affiche tant que preload.isReady === false
  |-- PanoController        lit contextView depuis le contexte
        |
        |-- PanoControllerFlat    (si contextView === "flat")
        |     |-- Sliders         image courante + drag/pinch/clavier -> index
        |     |-- LeftControls    variant="flat" : slider de zoom
        |
        |-- PanoController3D      (si contextView === "360", charge en React.lazy)
              |-- Canvas (R3F)
              |     |-- Dolly               ajustement FOV
              |     |-- OrbitControls       rotation camera
              |     |-- HotspotCameraFocus  animation vers hotspot
              |     |-- SceneLoader -> Scene + Hotspot(s)
              |
              |-- LeftControls    variant="3d" : boutons +/- FOV

  ViewerFrame enveloppe les deux vues : boutons de bascule "Exterieur 360" / "Interieur 360"
```

Le contexte (`DataContext`) est la source unique de verite : aucune prop-drilling entre `App`, `PanoController` et les vues. Chaque composant qui a besoin d'une donnee l'obtient via `useData()`.

### Vue exterieure (Flat)

La vue exterieure affiche une image a la fois parmi une sequence prise sous des angles reguliers autour du vehicule. `useSliderGesture` convertit les gestes de l'utilisateur (drag souris/tactile, pinch, fleches clavier) en changements d'index, et gere aussi le zoom (slider, boutons, pinch — les trois pilotent la meme valeur `scale`).

Au premier affichage, `AnimationLauncher` presente un overlay avec une barre de progression du prechargement de fond. Une fois active, une animation automatique parcourt toutes les images puis s'arrete sur l'image de depart. Toute interaction manuelle (drag, pinch, clavier) pendant l'animation l'interrompt proprement plutot que de la laisser continuer en parallele.

Le prechargement (`useImagePreloader`) est progressif : seule l'image marquee `current` bloque l'affichage initial, les autres se chargent en arriere-plan pendant que l'utilisateur peut deja interagir.

### Vue interieure (3D)

La vue interieure projette une texture equirectangulaire sur une sphere inversee (rayon 500, double-sided) a l'interieur de laquelle la camera est placee. `OrbitControls` de Drei gere la rotation de la camera avec damping. Le zoom se fait par molette (clampe entre FOV 10 et 80) et par les boutons +/- des controles lateraux.

`Dolly` ajuste dynamiquement le FOV de la camera pour compenser les differences d'aspect ratio entre le viewport et le ratio 16/9 de reference (recalcul uniquement si le FOV ou l'aspect ratio changent, pas a chaque frame).

Cette vue est chargee via `React.lazy` : Three.js et ses dependances (l'essentiel du poids du bundle) ne sont telecharges que lorsque l'utilisateur bascule dessus.

### Hotspots

Les hotspots sont des points d'interet. En 3D, ils sont positionnes en coordonnees monde dans la sphere et affiches via un conteneur `Html` de Drei (projete en 2D sur le canvas). En exterieur, ils sont positionnes en pourcentage sur l'image courante. Un clic ouvre une image de detail ; en 3D, `HotspotCameraFocus` interpole en plus le target des `OrbitControls` pour centrer la camera dessus.

L'etat "quel hotspot est ouvert" est centralise dans `Scene` (3D) et dans `Sliders` (exterieur) — un seul hotspot ouvert a la fois, pas d'etat duplique entre le hotspot et son parent.

## Donnees vehicule

Le fichier `src/mockup_vehicle.json` definit deux collections, normalisees et validees au chargement par `parseVehicleData` (types stricts, tuples de coordonnees verifies) :

### scenesFlat

```typescript
interface SceneFlat {
  id: number;
  type: "flat";
  current: boolean;                // true pour l'image affichee par defaut
  finalUrl: string;                // chemin vers l'image
  hotspotsImage?: HotspotFlat[];   // position en pourcentage [gauche, haut]
}
```

### scenes (360)

```typescript
interface Scene360 {
  id: number;
  type: "360";
  current: boolean;
  finalUrl: string;                 // chemin vers le panorama equirectangulaire
  cameraPos: [number, number, number];  // position initiale de la camera
  hotspotsImage?: Hotspot3D[];      // position monde [x, y, z]
}
```

Pour ajouter un vehicule, remplacer `mockup_vehicle.json` et les images dans `public/images/`. Une scene malformee (type incoherent, tuple de coordonnees incomplet) fait echouer le chargement avec une erreur explicite, rattrapee par l'`ErrorBoundary`.

## Configuration

Les constantes centralisees dans `src/constants.ts` permettent d'ajuster le comportement sans modifier les composants :

| Constante | Valeur par defaut | Description |
|---|---|---|
| `FOV_DEFAULT` | 80 | Champ de vision initial de la camera 3D |
| `FOV_MIN` / `FOV_MAX` | 10 / 80 | Bornes du zoom molette |
| `FOV_STEP` | 10 | Increment des boutons +/- |
| `SPHERE_RADIUS` | 500 | Rayon de la sphere panoramique |
| `SPHERE_WIDTH_SEGMENTS` | 60 | Segments horizontaux de la sphere |
| `SPHERE_HEIGHT_SEGMENTS` | 40 | Segments verticaux de la sphere |
| `ANIMATION_INTERVAL_MS` | 100 | Vitesse de l'animation d'introduction |
| `AUTOPLAY_INTERVAL_MS` | 150 | Vitesse de l'autorotation exterieure |
| `FLAT_IMAGE_WIDTH` / `HEIGHT` | 1600 / 900 | Dimensions intrinseques des images exterieures |
| `FLAT_SCALE_MIN` / `MAX` / `STEP` | 100 / 300 / 25 | Bornes et pas du zoom exterieur (slider + boutons) |
| `FLAT_SCALE_OVERFLOW_THRESHOLD` | 3 | Seuil de zoom pour activer le scroll |
| `PINCH_SCALE_MIN` / `MAX` | derives de `FLAT_SCALE_MIN`/`MAX` | Bornes du pinch-to-zoom (memes valeurs que le slider) |
| `BREAKPOINT_WIDTH` / `HEIGHT` | 780 / 600 | Seuils d'affichage des controles |

## Scripts disponibles

| Commande | Description |
|---|---|
| `npm run dev` | Serveur de developpement Vite (port 5173) |
| `npm run build` | Typecheck puis build de production |
| `npm run typecheck` | Verification TypeScript (projet + config Vite/Vitest) |
| `npm run lint` | Analyse statique ESLint |
| `npm run test` | Lance la suite de tests (Vitest) |
| `npm run test:watch` | Tests en mode watch |
| `npm run preview` | Preview du build de production |

## Qualite et CI

Un workflow GitHub Actions (`.github/workflows/deploy.yml`) execute lint, typecheck, tests et build sur chaque push et pull request vers `main`.

Requis : Node 20 (voir `.nvmrc`).

## Auteur

Gianni MARCHELLO
