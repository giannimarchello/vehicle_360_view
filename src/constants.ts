// Constantes de comportement du viewer. Regroupees ici pour etre ajustees
// sans toucher aux composants qui les consomment.

export const FOV_DEFAULT = 80;
export const FOV_MIN = 10;
export const FOV_MAX = 80;
export const FOV_STEP = 10;
export const FOV_ZOOM_IN_LIMIT = 20;
export const FOV_ZOOM_OUT_LIMIT = 70;
export const FOV_WHEEL_FACTOR = 0.3;
export const FOV_WHEEL_SIGN_FACTOR = 0.05;

export const CAMERA_INITIAL: [number, number, number] = [0, 0, -0.9];

export const SPHERE_RADIUS = 500;
export const SPHERE_WIDTH_SEGMENTS = 60;
export const SPHERE_HEIGHT_SEGMENTS = 40;

export const ORBIT_DAMPING_FACTOR = 0.2;
export const ORBIT_AUTO_ROTATE_SPEED = 1;
export const ORBIT_ROTATE_SPEED = -0.5;

export const DOLLY_SIZE = 1.3;
export const DOLLY_ASPECT_RATIO = 16 / 9;

export const ANIMATION_INTERVAL_MS = 100;
export const AUTOPLAY_INTERVAL_MS = 150;

// Dimensions intrinseques des images exterieures. Declarees sur la balise
// `img` pour reserver la place avant chargement et eviter tout decalage.
export const FLAT_IMAGE_WIDTH = 1600;
export const FLAT_IMAGE_HEIGHT = 900;

export const FLAT_SCALE_MIN = 100;
export const FLAT_SCALE_MAX = 300;
export const FLAT_SCALE_STEP = 25;
export const FLAT_SCALE_OVERFLOW_THRESHOLD = 3;
export const FLAT_HOTSPOT_MIN_SCENES = 40;

// Les bornes du pinch derivent de celles du slider : les deux pilotent la
// meme valeur de zoom, des bornes differentes les desynchroniseraient.
export const PINCH_SCALE_MIN = FLAT_SCALE_MIN / 100;
export const PINCH_SCALE_MAX = FLAT_SCALE_MAX / 100;

export const BREAKPOINT_WIDTH = 780;
export const BREAKPOINT_HEIGHT = 600;

export const AMBIENT_LIGHT_INTENSITY = 1.2;
export const TONE_MAPPING_EXPOSURE = 1;
export const DPR_RANGE: [number, number] = [1, 2];
