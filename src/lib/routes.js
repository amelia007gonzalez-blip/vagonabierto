export const VIEWS = {
  LANDING: 'LANDING',
  GUIA_RODALIES: 'GUIA_RODALIES',
  QUIENES_SOMOS: 'QUIENES_SOMOS',
  CONTACTO: 'CONTACTO',
  PRIVACIDAD: 'PRIVACIDAD',
  HORARIOS: 'HORARIOS',
  ESTACIONES: 'ESTACIONES',
  INCIDENCIAS: 'INCIDENCIAS',
  AUTH: 'AUTH',
  STANDARDS: 'STANDARDS',
  SELECTION: 'SELECTION',
  CHAT: 'CHAT',
};

export const VIEW_PATHS = {
  [VIEWS.LANDING]: '/',
  [VIEWS.GUIA_RODALIES]: '/guia-rodalies',
  [VIEWS.QUIENES_SOMOS]: '/quienes-somos',
  [VIEWS.CONTACTO]: '/contacto',
  [VIEWS.PRIVACIDAD]: '/privacidad',
  [VIEWS.HORARIOS]: '/horarios',
  [VIEWS.ESTACIONES]: '/estaciones',
  [VIEWS.INCIDENCIAS]: '/incidencias',
  [VIEWS.AUTH]: '/acceso',
  [VIEWS.STANDARDS]: '/normas',
  [VIEWS.SELECTION]: '/salas',
  [VIEWS.CHAT]: '/chat',
};

export const VIEW_TITLES = {
  [VIEWS.LANDING]: 'Vagón Abierto · Guía Rodalies Tarragona-Barcelona y Chat de Viajeros',
  [VIEWS.GUIA_RODALIES]: 'Guía Rodalies Tarragona ↔ Barcelona (R14, R15, R16, RT1, RT2) · Vagón Abierto',
  [VIEWS.QUIENES_SOMOS]: 'Quiénes somos · Vagón Abierto',
  [VIEWS.CONTACTO]: 'Contacto y Soporte · Vagón Abierto',
  [VIEWS.PRIVACIDAD]: 'Política de Privacidad y Cookies · Vagón Abierto',
  [VIEWS.HORARIOS]: 'Horarios Orientativos Tarragona ↔ Barcelona · Vagón Abierto',
  [VIEWS.ESTACIONES]: 'Estaciones y Servicios de Tarragona · Vagón Abierto',
  [VIEWS.INCIDENCIAS]: 'Incidencias en Red en Tiempo Real · Vagón Abierto',
  [VIEWS.AUTH]: 'Acceso de Viajeros · Vagón Abierto',
  [VIEWS.STANDARDS]: 'Normas de Convivencia · Vagón Abierto',
  [VIEWS.SELECTION]: 'Elige tu Vagón · Vagón Abierto',
  [VIEWS.CHAT]: 'Chat en Directo · Vagón Abierto',
};

// Páginas con contenido editorial extenso autorizadas para cargar Google AdSense
export const EDITORIAL_AD_VIEWS = new Set([
  VIEWS.LANDING,
  VIEWS.GUIA_RODALIES,
]);

const PATH_TO_VIEW = Object.entries(VIEW_PATHS).reduce((acc, [view, path]) => {
  acc[path] = view;
  return acc;
}, {});

export function normalizePath(pathname) {
  if (!pathname || pathname === '/') return '/';
  return pathname.replace(/\/+$/, '') || '/';
}

export function getViewFromPath(pathname) {
  const normalized = normalizePath(pathname);
  return PATH_TO_VIEW[normalized] || VIEWS.LANDING;
}
