export const LINE_GUIDES = [
  {
    code: 'R14',
    badge: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
    route: 'Lleida Pirineus ↔ Tarragona ↔ Barcelona',
    stations: 'Lleida Pirineus, Les Borges Blanques, Montblanc, La Plana-Picamoixons, Tarragona, Altafulla-Tamarit, Torredembarra, Sant Vicenç de Calders, Vilanova i la Geltrú, Barcelona Sants, Passeig de Gràcia y Estació de França.',
    frequency: 'Cadencia regional con enlaces hacia la Conca de Barberà y Segrià; mayor oferta en el tramo Tarragona ↔ Barcelona.',
    duration: 'Tarragona ↔ Barcelona Sants: ~1 h 10 min – 1 h 20 min según paradas.',
    note: 'Alternativa interior hacia Lleida y conexión rápida con la costa del Tarragonès y el Garraf. Ideal para enlazar en La Plana-Picamoixons con la línea RT1 hacia Reus.',
  },
  {
    code: 'R15',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    route: 'Riba-roja d’Ebre / Reus ↔ Tarragona ↔ Barcelona',
    stations: 'Riba-roja d’Ebre, Flix, Móra la Nova, Falset-Marçà, Reus, Vila-seca, Tarragona, Torredembarra, Sant Vicenç de Calders, Barcelona Sants, Passeig de Gràcia y Estació de França.',
    frequency: 'Servicios frecuentes entre Reus/Tarragona y Barcelona, combinados con circulaciones hacia el Priorat y la Ribera d’Ebre.',
    duration: 'Reus ↔ Barcelona Sants: ~1 h 25 min – 1 h 35 min; Tarragona ↔ Barcelona Sants: ~1 h 05 min – 1 h 18 min.',
    note: 'Eje diario muy utilizado entre el Baix Camp, Priorat y Barcelona. Conviene revisar si el servicio circula directo o con parada en todas las estaciones del Garraf.',
  },
  {
    code: 'R16',
    badge: 'bg-red-500/15 text-red-300 border-red-500/30',
    route: 'Tortosa / Ulldecona ↔ Tarragona ↔ Barcelona',
    stations: 'Ulldecona-Alcanar-La Sénia, Tortosa, L’Aldea-Amposta-Tortosa, L’Ametlla de Mar, L’Hospitalet de l’Infant, Cambrils, Vila-seca / Salou-PortAventura, Tarragona, Sant Vicenç de Calders y Barcelona Sants.',
    frequency: 'Servicios Regionales y Regional Exprés a lo largo del día; mayor densidad en franjas de entrada y salida laboral.',
    duration: 'Tortosa ↔ Barcelona Sants: ~2 h 20 min – 2 h 40 min; Tarragona ↔ Barcelona Sants: ~1 h 05 min – 1 h 15 min.',
    note: 'Corredor principal de Terres de l’Ebre y Costa Daurada. Combina trenes Regionales y Regional Exprés con distinta duración de trayecto y paradas selectivas.',
  },
  {
    code: 'RT1',
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    route: 'Tarragona ↔ Vila-seca ↔ Reus ↔ La Plana-Picamoixons',
    stations: 'Tarragona, Vila-seca, Reus, La Selva del Camp, Alcover y La Plana-Picamoixons.',
    frequency: 'Servicios de cercanías del Camp de Tarragona orientados a movilidad diaria entre semana.',
    duration: 'Tarragona ↔ Reus: ~16–20 min; recorrido completo hasta La Plana-Picamoixons: ~35 min.',
    note: 'Servicio de cercanías del Camp de Tarragona pensado para desplazamientos laborales, universitarios y enlaces hacia la R14 y la R15.',
  },
  {
    code: 'RT2',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    route: 'L’Arboç ↔ Sant Vicenç de Calders ↔ Tarragona ↔ Salou-PortAventura',
    stations: 'L’Arboç, El Vendrell, Sant Vicenç de Calders, Torredembarra, Altafulla-Tamarit, Tarragona y Salou-PortAventura.',
    frequency: 'Conexiones directas entre el Baix Penedès y el litoral del Tarragonès.',
    duration: 'L’Arboç ↔ Tarragona: ~35–40 min; Tarragona ↔ Salou-PortAventura: ~15 min.',
    note: 'Conecta el Baix Penedès y el litoral norte de Tarragona sin necesidad de hacer cambios hasta la costa.',
  },
];

export const TRANSFER_TIPS = [
  'Consulta las pantallas de vía antes de bajar: muchos enlaces entre Regionales (R14/R15/R16) y la R2 Sud en Sant Vicenç de Calders salen desde andenes distintos comunicados por paso inferior.',
  'En hora punta (07:00–09:00 y 17:30–19:30), deja un margen mínimo de 8 a 12 minutos entre trenes por posibles ajustes de vía o retenciones en el túnel de Barcelona.',
  'Comprueba si tu título (T-mobilitat, ATM Camp de Tarragona o Abono Recurrente) exige validar de nuevo en los tornos o máquinas de transbordo antes de subir al segundo tren.',
  'Si viajas hacia Passeig de Gràcia o Estació de França, confirma en megafonía o con otros viajeros si el tren continúa más allá de Barcelona Sants.',
];

export const REFUND_STEPS = [
  {
    title: '1. Solicita el justificante de retraso',
    detail: 'Pídelo en la taquilla o atención al cliente de tu estación de destino al bajar, o descárgalo online en la web oficial de Rodalies de Catalunya indicando fecha, trayecto y franja horaria.',
  },
  {
    title: '2. Conserva tu billete o localizador',
    detail: 'Guarda el billete físico, el código QR de la app o el justificante de compra. Lo necesitarás para tramitar cualquier compensación o devolución exprés.',
  },
  {
    title: '3. Tramita la devolución o indemnización en Renfe',
    detail: 'En servicios Regionales y Media Distancia con demoras indemnizables (habitualmente desde 15, 30 o 60 min según tarifa), accede a renfe.com en el apartado "Indemnización por retraso" pasadas 24 horas o acude a taquilla dentro del plazo vigente. En Rodalies con incidencias graves declaradas, consulta en taquilla el canje "Devuelve Exprés".',
  },
];

export const INDICATIVE_SCHEDULES = [
  { direction: 'Tarragona → Barcelona Sants', window: '05:51 · 06:21 · 06:51', arrival: '07:06 · 07:36 · 08:06', service: 'Primera hora laborable (Regional / Exprés)' },
  { direction: 'Tarragona → Barcelona Sants', window: '07:21 · 07:51 · 08:21', arrival: '08:36 · 09:06 · 09:36', service: 'Hora punta mañana (R14 / R15 / R16)' },
  { direction: 'Tarragona → Barcelona Sants', window: '09:21 · 10:21', arrival: '10:36 · 11:36', service: 'Cadencia media mañana' },
  { direction: 'Barcelona Sants → Tarragona', window: '06:13 · 07:13 · 08:13', arrival: '07:28 · 08:28 · 09:28', service: 'Mañana sentido sur' },
  { direction: 'Barcelona Sants → Tarragona', window: '17:13 · 18:13 · 19:13', arrival: '18:28 · 19:28 · 20:28', service: 'Hora punta tarde regreso' },
];

export const TRAVELER_TIPS = [
  {
    title: 'Billetes y abonos en el corredor sur',
    text: 'Para desplazamientos dentro del Camp de Tarragona suele resultar más práctico combinar títulos integrados de la ATM Camp de Tarragona con el abono ferroviario correspondiente. Si cruzas hacia el Penedès o Barcelona, verifica si tu trayecto se rige por tarifa Regional de Renfe o integración T-mobilitat según el origen y destino.',
  },
  {
    title: 'Bicicletas, patinetes y equipaje',
    text: 'En los trenes Regionales (447, 448, 449 y 470) el espacio para bicicletas suele ubicarse en los coches señalizados con pictograma en el exterior de las puertas. En horas de máxima afluencia conviene situarse en los extremos del andén para acceder con mayor comodidad sin bloquear los pasillos.',
  },
  {
    title: 'Obras y planes alternativos por carretera',
    text: 'Cuando existen actuaciones de mejora de infraestructura en el corredor mediterráneo o en el túnel de Roda de Berà, es habitual que se habiliten lanzaderas en autobús en tramos concretos. Revisa siempre el tablero de incidencias antes de salir hacia la estación.',
  },
];

export const GUIDE_FAQS = [
  {
    q: '¿Cuánto tarda habitualmente el tren entre Tarragona y Barcelona Sants?',
    a: 'Un Regional Exprés directo desde Tarragona suele tardar entre 1 hora y 5 minutos y 1 hora y 15 minutos hasta Barcelona Sants. Los trenes que realizan todas las paradas del tramo del Garraf pueden alcanzar entre 1 hora y 20 minutos y 1 hora y 30 minutos.',
  },
  {
    q: '¿Qué diferencia hay entre la línea R14, R15 y R16 en el tramo común?',
    a: 'Entre Tarragona y Barcelona Sants las tres líneas comparten corredor costero por Torredembarra, Sant Vicenç de Calders y el Garraf. La diferencia principal está en su origen o destino hacia el interior o el sur: R14 llega a Lleida, R15 conecta con Reus y Riba-roja d’Ebre, y R16 da servicio a Cambrils, L’Hospitalet de l’Infant, L’Aldea y Tortosa/Ulldecona.',
  },
  {
    q: '¿Es necesario registrarse para consultar la guía o las incidencias?',
    a: 'No. Toda la guía de líneas, los horarios orientativos, el listado de estaciones y la lectura de incidencias recientes son públicos y accesibles sin cuenta. El registro solo es necesario para participar en el chat en tiempo real o publicar nuevos reportes de incidencias.',
  },
];
