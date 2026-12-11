import React from 'react';
import {
  ArrowLeft,
  Train,
  Users,
  Mail,
  ShieldCheck,
  Clock,
  MapPin,
  AlertTriangle,
  HelpCircle,
  BookOpen,
  Scale,
  Cookie,
  Database,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { VIEWS, VIEW_PATHS } from '../lib/routes';
import {
  LINE_GUIDES,
  TRANSFER_TIPS,
  REFUND_STEPS,
  INDICATIVE_SCHEDULES,
  TRAVELER_TIPS,
  GUIDE_FAQS,
} from '../lib/travelerGuideData';
import AdBanner from './AdBanner';

const CONTACT_EMAIL = 'nhemesysgonzalez@gmail.com';

const PageHeader = ({ badge, title, accent, subtitle, onNavigate }) => (
  <header className="space-y-4 mb-10">
    <a
      href={VIEW_PATHS[VIEWS.LANDING]}
      onClick={(e) => {
        e.preventDefault();
        onNavigate(VIEWS.LANDING);
      }}
      className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-zinc-400 hover:text-white transition-colors"
    >
      <ArrowLeft size={15} /> Volver al inicio
    </a>
    <div>
      <span className="inline-block py-1 px-4 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-400 text-[10px] font-black uppercase tracking-widest mb-4">
        {badge}
      </span>
      <h1 className="text-3xl sm:text-5xl font-outfit font-extrabold tracking-tight text-white leading-tight">
        {title} {accent && <span className="text-vagon-red">{accent}</span>}
      </h1>
      {subtitle && (
        <p className="text-zinc-400 text-sm sm:text-base leading-relaxed mt-4 max-w-3xl">
          {subtitle}
        </p>
      )}
    </div>
  </header>
);

const NavLink = ({ view, onNavigate, children, className = '' }) => (
  <a
    href={VIEW_PATHS[view]}
    onClick={(e) => {
      e.preventDefault();
      onNavigate(view);
    }}
    className={className}
  >
    {children}
  </a>
);

export function GuiaRodaliesPage({ onNavigate }) {
  return (
    <div className="min-h-screen bg-zinc-950 pt-28 sm:pt-36 pb-12">
      <article className="container mx-auto px-4 sm:px-6 max-w-5xl space-y-12">
        <PageHeader
          badge="Guía pública ferroviaria · Corredor Sur de Catalunya"
          title="Guía completa de Rodalies"
          accent="Tarragona ↔ Barcelona"
          subtitle="Referencia editorial abierta para viajeros diarios y ocasionales de las líneas R14, R15, R16, RT1 y RT2. Consulta recorridos, tiempos orientativos de viaje, transbordos en Sant Vicenç de Calders, tarifas integradas y trámites ante incidencias."
          onNavigate={onNavigate}
        />

        {/* Introducción editorial */}
        <section className="bg-zinc-900/50 border border-zinc-800 rounded-3xl p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2.5 text-white">
            <BookOpen size={20} className="text-vagon-red" />
            <h2 className="text-xl sm:text-2xl font-outfit font-bold">
              El corredor ferroviario entre Tarragona, el Camp, Terres de l’Ebre y Barcelona
            </h2>
          </div>
          <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
            La conexión ferroviaria convencional entre las comarcas de Tarragona y el área metropolitana de Barcelona concentra uno de los mayores flujos de movilidad interurbana de Catalunya. A diferencia de los servicios de alta velocidad que operan desde Camp de Tarragona, las líneas Regionales (R14, R15 y R16) y las cercanías del Camp (RT1 y RT2) dan servicio directo al centro urbano de Tarragona, Reus, Cambrils, Torredembarra, Altafulla, El Vendrell y las localidades de Terres de l’Ebre.
          </p>
          <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
            Entender cómo se reparten los servicios Regionales y Regional Exprés, dónde conviene enlazar con la R2 Sud en Sant Vicenç de Calders y qué derechos asisten al pasajero ante demoras marca una diferencia real en el trayecto diario. En esta guía reunimos toda esa información práctica en un formato claro y actualizado por la comunidad de viajeros.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <NavLink
              view={VIEWS.HORARIOS}
              onNavigate={onNavigate}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold uppercase tracking-wider transition-colors"
            >
              <Clock size={14} className="text-blue-400" /> Consultar tabla de horarios
            </NavLink>
            <NavLink
              view={VIEWS.ESTACIONES}
              onNavigate={onNavigate}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold uppercase tracking-wider transition-colors"
            >
              <MapPin size={14} className="text-emerald-400" /> Ver mapa de estaciones
            </NavLink>
            <NavLink
              view={VIEWS.INCIDENCIAS}
              onNavigate={onNavigate}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold uppercase tracking-wider transition-colors"
            >
              <AlertTriangle size={14} className="text-orange-400" /> Incidencias en tiempo real
            </NavLink>
          </div>
        </section>

        {/* Detalle de líneas */}
        <section className="space-y-5">
          <div className="flex items-center gap-2.5">
            <Train className="text-vagon-red" size={22} />
            <h2 className="text-2xl sm:text-3xl font-outfit font-bold text-white">
              Análisis línea por línea: R14, R15, R16, RT1 y RT2
            </h2>
          </div>
          <div className="space-y-4">
            {LINE_GUIDES.map((line) => (
              <div key={line.code} className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-6 sm:p-7 space-y-3">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className={`text-xs font-black uppercase tracking-widest px-3 py-1 rounded-full border ${line.badge}`}>
                    {line.code}
                  </span>
                  <h3 className="font-bold text-white text-base sm:text-lg">{line.route}</h3>
                </div>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  <strong className="text-white">Estaciones y paradas principales:</strong> {line.stations}
                </p>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  <strong className="text-white">Duración habitual:</strong> {line.duration}
                </p>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  <strong className="text-white">Frecuencia y operativa:</strong> {line.frequency}
                </p>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">{line.note}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Horarios orientativos */}
        <section className="space-y-4">
          <h2 className="text-2xl sm:text-3xl font-outfit font-bold text-white">
            Horarios orientativos entre Tarragona y Barcelona Sants
          </h2>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Resumen orientativo de salidas habituales en días laborables para planificar trayectos matinales y de regreso vespertino. Para consultar la lista completa actualizada y filtrada por sentido, visita la sección de{' '}
            <NavLink view={VIEWS.HORARIOS} onNavigate={onNavigate} className="text-blue-400 hover:text-blue-300 underline underline-offset-2">
              Horarios Aproximados
            </NavLink>.
          </p>
          <div className="overflow-x-auto bg-zinc-900/60 border border-zinc-800 rounded-3xl">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-300 uppercase text-[11px] tracking-wider">
                  <th className="p-4">Trayecto</th>
                  <th className="p-4">Salidas frecuentes</th>
                  <th className="p-4">Llegadas aprox.</th>
                  <th className="p-4">Franja / Servicio</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70 text-zinc-300">
                {INDICATIVE_SCHEDULES.map((row, idx) => (
                  <tr key={idx}>
                    <td className="p-4 font-bold text-white">{row.direction}</td>
                    <td className="p-4">{row.window}</td>
                    <td className="p-4">{row.arrival}</td>
                    <td className="p-4 text-zinc-400">{row.service}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Consejos de viaje y tarifas */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {TRAVELER_TIPS.map((item) => (
            <div key={item.title} className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-6 space-y-2.5">
              <h3 className="text-base font-outfit font-bold text-white">{item.title}</h3>
              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">{item.text}</p>
            </div>
          ))}
        </section>

        {/* Transbordos y Devoluciones */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-7 space-y-4">
            <h2 className="text-xl font-outfit font-bold text-white">Consejos de transbordo en Sant Vicenç de Calders</h2>
            <ul className="space-y-3 text-xs sm:text-sm text-zinc-300 leading-relaxed">
              {TRANSFER_TIPS.map((tip, idx) => (
                <li key={idx} className="flex gap-2.5">
                  <CheckCircle2 size={16} className="text-blue-400 shrink-0 mt-0.5" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-7 space-y-4">
            <h2 className="text-xl font-outfit font-bold text-white">Justificantes de retraso y compensaciones</h2>
            <div className="space-y-3">
              {REFUND_STEPS.map((step) => (
                <div key={step.title} className="bg-zinc-950/70 border border-zinc-800 rounded-2xl p-4 space-y-1">
                  <h3 className="text-xs sm:text-sm font-bold text-white">{step.title}</h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">{step.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Preguntas frecuentes */}
        <section className="bg-zinc-900/50 border border-zinc-800 rounded-3xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2.5">
            <HelpCircle className="text-vagon-gold" size={20} />
            <h2 className="text-xl sm:text-2xl font-outfit font-bold text-white">Preguntas frecuentes del viajero</h2>
          </div>
          <div className="space-y-4">
            {GUIDE_FAQS.map((faq) => (
              <div key={faq.q} className="border-b border-zinc-800/80 last:border-b-0 pb-4 last:pb-0 space-y-1.5">
                <h3 className="text-sm sm:text-base font-bold text-white">{faq.q}</h3>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </section>
      </article>

      <div className="mt-12">
        <AdBanner />
      </div>
    </div>
  );
}

export function QuienesSomosPage({ onNavigate }) {
  return (
    <div className="min-h-screen bg-zinc-950 pt-28 sm:pt-36 pb-20">
      <article className="container mx-auto px-4 sm:px-6 max-w-4xl space-y-10">
        <PageHeader
          badge="Proyecto comunitario independiente · Tarragona"
          title="Quiénes"
          accent="somos"
          subtitle="Vagón Abierto es una iniciativa digital ciudadana nacida para conectar a quienes utilizan a diario el tren entre Tarragona, el Camp de Tarragona, Terres de l’Ebre y Barcelona."
          onNavigate={onNavigate}
        />

        <section className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-vagon-red/15 border border-vagon-red/20 flex items-center justify-center shrink-0">
              <Users size={18} className="text-vagon-red" />
            </div>
            <h2 className="text-xl sm:text-2xl font-outfit font-bold text-white">Nuestra historia y propósito</h2>
          </div>
          <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
            Cualquier persona que coja con frecuencia las líneas R14, R15, R16, RT1 o RT2 sabe que la información a pie de andén vale oro: saber en qué vía está esperando el tren en Sant Vicenç de Calders, conocer si un Regional Exprés viene con retraso desde Reus o Tortosa, o enterarse a tiempo de un corte puntual en el tramo costero permite tomar mejores decisiones antes de salir de casa.
          </p>
          <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
            Vagón Abierto reúne en un mismo espacio una guía pública de líneas y estaciones, un tablero colaborativo de incidencias en tiempo real alimentado por avisos oficiales y reportes de usuarios, y salas de chat temáticas por ruta donde conversar con respeto durante el trayecto o escuchar emisoras de radio en directo.
          </p>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-6 space-y-3">
            <h2 className="text-lg font-outfit font-bold text-white">Qué encontrarás en la plataforma</h2>
            <ul className="space-y-2.5 text-xs sm:text-sm text-zinc-300 leading-relaxed">
              <li>• <strong>Guía pública del viajero:</strong> fichas detalladas de las líneas R14, R15, R16, RT1 y RT2, consejos de transbordo y pasos para solicitar justificantes o devoluciones.</li>
              <li>• <strong>Incidencias y boletines InfoVagón:</strong> seguimiento en abierto de incidencias reportadas por pasajeros y avisos del canal oficial de Rodalies.</li>
              <li>• <strong>Horarios y estaciones:</strong> consulta rápida de trayectos orientativos TGN ↔ BCN y servicios disponibles en las principales estaciones.</li>
              <li>• <strong>Salas de chat por línea:</strong> conversación en vivo entre viajeros registrados con normas estrictas de convivencia y moderación.</li>
            </ul>
          </div>

          <div className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Scale size={18} className="text-orange-400" />
              <h2 className="text-lg font-outfit font-bold text-white">Independencia y transparencia</h2>
            </div>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
              Vagón Abierto es una plataforma completamente independiente. No mantenemos vinculación institucional, comercial ni operativa con Renfe Operadora, Adif, Rodalies de Catalunya ni la Generalitat de Catalunya.
            </p>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Todos los horarios mostrados tienen carácter orientativo y se basan en frecuencias habituales y aportaciones de la comunidad. Para gestiones oficiales, compra de billetes o reclamaciones formales, recomendamos acudir siempre a los canales oficiales del operador ferroviario.
            </p>
          </div>
        </section>

        <section className="bg-zinc-900/50 border border-zinc-800 rounded-3xl p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-outfit font-bold text-white">Principios de convivencia y moderación</h2>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
            Para acceder a las salas de chat es obligatorio aceptar el Escudo de Convivencia y Respeto. No toleramos el acoso, la discriminación, el spam ni la difusión de datos personales de terceros o imágenes sin consentimiento. El objetivo es mantener un entorno amable, útil y seguro para toda la comunidad ferroviaria de Tarragona.
          </p>
          <div className="flex flex-wrap gap-4 pt-2 text-xs font-bold uppercase tracking-wider">
            <NavLink view={VIEWS.GUIA_RODALIES} onNavigate={onNavigate} className="text-vagon-red hover:underline">
              Ver Guía Rodalies
            </NavLink>
            <NavLink view={VIEWS.CONTACTO} onNavigate={onNavigate} className="text-blue-400 hover:underline">
              Contactar con el equipo
            </NavLink>
            <NavLink view={VIEWS.PRIVACIDAD} onNavigate={onNavigate} className="text-zinc-300 hover:underline">
              Política de Privacidad
            </NavLink>
          </div>
        </section>
      </article>
    </div>
  );
}

export function ContactoPage({ onNavigate }) {
  return (
    <div className="min-h-screen bg-zinc-950 pt-28 sm:pt-36 pb-20">
      <article className="container mx-auto px-4 sm:px-6 max-w-4xl space-y-10">
        <PageHeader
          badge="Atención a la comunidad · Soporte y sugerencias"
          title="Contacto y"
          accent="soporte"
          subtitle="¿Has detectado un error en un horario o estación, quieres proponer una mejora para la guía de Rodalies o necesitas ayuda con tu cuenta de usuario? Escríbenos directamente."
          onNavigate={onNavigate}
        />

        <section className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-blue-500/15 border border-blue-500/20 flex items-center justify-center shrink-0">
              <Mail size={20} className="text-blue-400" />
            </div>
            <div>
              <h2 className="text-xl font-outfit font-bold text-white">Correo electrónico directo</h2>
              <p className="text-xs text-zinc-400">Canal oficial de soporte, moderación y privacidad</p>
            </div>
          </div>

          <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
            Atendemos todas las consultas relacionadas con el funcionamiento de Vagón Abierto en la siguiente dirección de correo electrónico:
          </p>

          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-zinc-500">Dirección de contacto</p>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="text-lg sm:text-xl font-bold text-blue-400 hover:text-blue-300 underline underline-offset-4 break-all"
              >
                {CONTACT_EMAIL}
              </a>
            </div>
            <a
              href={`mailto:${CONTACT_EMAIL}?subject=Contacto%20Vag%C3%B3n%20Abierto`}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-vagon-red hover:bg-red-700 text-white text-xs font-black uppercase tracking-widest transition-colors shrink-0"
            >
              Enviar correo <ExternalLink size={14} />
            </a>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-6 space-y-3">
            <h2 className="text-lg font-outfit font-bold text-white">Motivos de consulta habituales</h2>
            <ul className="space-y-2.5 text-xs sm:text-sm text-zinc-300 leading-relaxed">
              <li>• <strong>Correcciones editoriales:</strong> cambios de paradas, servicios en estaciones o actualización de horarios orientativos en R14, R15, R16, RT1 y RT2.</li>
              <li>• <strong>Soporte técnico:</strong> problemas al confirmar el correo de registro, restablecer la contraseña o visualizar mensajes en tu dispositivo.</li>
              <li>• <strong>Moderación y seguridad:</strong> reporte de mensajes inapropiados, spam o conductas contrarias a las normas de convivencia.</li>
              <li>• <strong>Privacidad y derechos RGPD:</strong> solicitudes de acceso, rectificación o eliminación definitiva de tu cuenta.</li>
            </ul>
          </div>

          <div className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-6 space-y-3">
            <h2 className="text-lg font-outfit font-bold text-white">Qué incluir en tu mensaje</h2>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
              Para poder responderte con mayor rapidez, indícanos en el asunto el motivo de tu correo (por ejemplo: <em>Soporte cuenta</em>, <em>Corrección línea R16</em> o <em>Moderación</em>) e incluye, si aplica:
            </p>
            <ul className="space-y-2 text-xs sm:text-sm text-zinc-400 leading-relaxed">
              <li>1. Tu alias o correo de registro (si se trata de una incidencia de cuenta).</li>
              <li>2. La línea, estación o sección de la web afectada.</li>
              <li>3. Navegador o dispositivo utilizado (Android, iOS, Chrome, Safari) si reportas un fallo visual.</li>
            </ul>
          </div>
        </section>

        <section className="bg-zinc-900/40 border border-zinc-800 rounded-3xl p-6 space-y-2">
          <h2 className="text-base font-outfit font-bold text-white">Objetos perdidos y reclamaciones ferroviarias oficiales</h2>
          <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
            Recuerda que Vagón Abierto es una comunidad independiente de pasajeros. Si has extraviado un objeto dentro de un tren, necesitas un justificante oficial sellado o deseas tramitar una reclamación sobre un billete, debes dirigirte directamente a los servicios de atención al cliente de Renfe o Rodalies de Catalunya. Consulta nuestra{' '}
            <NavLink view={VIEWS.GUIA_RODALIES} onNavigate={onNavigate} className="text-blue-400 hover:underline">
              Guía de Rodalies
            </NavLink>{' '}
            para ver los pasos orientativos sobre justificantes y devolución exprés.
          </p>
        </section>
      </article>
    </div>
  );
}

export function PrivacidadPage({ onNavigate }) {
  return (
    <div className="min-h-screen bg-zinc-950 pt-28 sm:pt-36 pb-20">
      <article className="container mx-auto px-4 sm:px-6 max-w-4xl space-y-8">
        <PageHeader
          badge="Transparencia, protección de datos y cookies"
          title="Política de"
          accent="Privacidad"
          subtitle="Información detallada sobre cómo tratamos tus datos personales, el uso de cookies propias y de terceros (incluido Google AdSense) y tus derechos en Vagón Abierto."
          onNavigate={onNavigate}
        />

        <section className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-6 sm:p-8 space-y-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck size={20} className="text-emerald-400" />
            <h2 className="text-xl font-outfit font-bold text-white">1. Responsable del tratamiento</h2>
          </div>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
            El responsable de los datos tratados a través del sitio web <strong>vagonabierto.vercel.app</strong> es el proyecto comunitario independiente <strong>Vagón Abierto</strong>. Puedes contactar en cualquier momento para cuestiones relacionadas con la privacidad o el ejercicio de tus derechos escribiendo a{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className="text-blue-400 hover:underline">
              {CONTACT_EMAIL}
            </a>.
          </p>
        </section>

        <section className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-6 sm:p-8 space-y-3">
          <div className="flex items-center gap-2.5">
            <Database size={20} className="text-blue-400" />
            <h2 className="text-xl font-outfit font-bold text-white">2. Qué datos recopilamos y con qué finalidad</h2>
          </div>
          <ul className="space-y-2.5 text-xs sm:text-sm text-zinc-300 leading-relaxed">
            <li>
              <strong>Navegación pública sin registro:</strong> puedes consultar la portada, la guía de Rodalies, los horarios orientativos, las estaciones y los últimos avisos de incidencias sin crear cuenta ni facilitar datos identificativos.
            </li>
            <li>
              <strong>Registro y acceso al chat comunitario:</strong> si decides crear una cuenta, solicitamos únicamente tu <strong>dirección de correo electrónico</strong> (para gestionar el acceso y la recuperación de contraseña) y un <strong>alias público</strong> elegido por ti para mostrarte en las salas de conversación y en los reportes de incidencias.
            </li>
            <li>
              <strong>Contenido generado por el usuario:</strong> almacenamos los mensajes de texto, fotografías adjuntas voluntariamente en el chat y avisos de incidencias que decidas publicar, junto con la fecha, la sala o línea seleccionada y la zona elegida.
            </li>
            <li>
              <strong>Almacenamiento local técnico:</strong> utilizamos <code className="text-zinc-200">sessionStorage</code> en tu navegador para recordar temporalmente tu alias, sala activa o vista durante la sesión abierta.
            </li>
          </ul>
        </section>

        <section className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-6 sm:p-8 space-y-3">
          <div className="flex items-center gap-2.5">
            <Cookie size={20} className="text-orange-400" />
            <h2 className="text-xl font-outfit font-bold text-white">3. Cookies, analítica y publicidad de Google AdSense</h2>
          </div>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
            Este sitio web utiliza almacenamiento técnico propio y tecnologías de terceros con dos finalidades concretas:
          </p>
          <ul className="space-y-2.5 text-xs sm:text-sm text-zinc-300 leading-relaxed">
            <li>
              <strong>Google AdSense y cookies publicitarias:</strong> en las páginas con contenido editorial público podemos mostrar anuncios gestionados por Google AdSense. Proveedores externos, incluido Google, utilizan cookies (como la cookie publicitaria de Google o identificadores equivalentes) para mostrar anuncios basados en visitas anteriores del usuario a este sitio web o a otros sitios de Internet.
            </li>
            <li>
              <strong>Control de personalización de anuncios:</strong> los usuarios pueden inhabilitar la publicidad personalizada en cualquier momento accediendo a la{' '}
              <a
                href="https://adssettings.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-400 hover:underline"
              >
                Configuración de anuncios de Google
              </a>{' '}
              o mediante plataformas de gestión de preferencias como{' '}
              <a
                href="https://www.aboutads.info/choices/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-400 hover:underline"
              >
                aboutads.info
              </a>. Asimismo, puedes configurar tu navegador para bloquear o eliminar cookies en cualquier momento.
            </li>
            <li>
              <strong>Analítica técnica (Vercel Analytics):</strong> recopilamos métricas agregadas de rendimiento y visitas para detectar fallos de carga y mejorar la estabilidad de la aplicación sin elaborar perfiles comerciales invasivos.
            </li>
          </ul>
        </section>

        <section className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-6 sm:p-8 space-y-3">
          <h2 className="text-xl font-outfit font-bold text-white">4. Conservación de datos y limpieza automática</h2>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
            Los mensajes y fotografías enviados en las salas de chat en tiempo real están sujetos a una política automática de retención temporal y se eliminan periódicamente pasados <strong>7 días</strong> desde su publicación. Los datos de cuenta se conservan mientras mantengas tu registro activo o hasta que solicites su eliminación.
          </p>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
            La infraestructura de autenticación, base de datos y almacenamiento opera sobre <strong>Supabase</strong> y el alojamiento web sobre <strong>Vercel</strong>, aplicando conexiones cifradas mediante HTTPS/TLS y políticas de control de acceso por usuario.
          </p>
        </section>

        <section className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-6 sm:p-8 space-y-3">
          <h2 className="text-xl font-outfit font-bold text-white">5. Derechos de las personas usuarias y menores de edad</h2>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
            Conforme al Reglamento General de Protección de Datos (RGPD) y la normativa española vigente (LOPDGDD), puedes ejercer tus derechos de <strong>acceso, rectificación, supresión, limitación, oposición y portabilidad</strong> enviando un correo electrónico a{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className="text-blue-400 hover:underline">
              {CONTACT_EMAIL}
            </a>{' '}
            indicando el correo electrónico asociado a tu cuenta. Además, dentro del chat puedes borrar tus propios mensajes e imágenes en cualquier momento.
          </p>
          <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
            El registro en las salas de chat está dirigido exclusivamente a personas mayores de 14 años (o con autorización legal correspondiente según la legislación aplicable). Si detectas que un menor ha facilitado datos sin consentimiento, escríbenos para proceder a su retirada inmediata.
          </p>
          <div className="pt-2 flex flex-wrap gap-4 text-xs font-bold uppercase tracking-wider">
            <NavLink view={VIEWS.CONTACTO} onNavigate={onNavigate} className="text-blue-400 hover:underline">
              Ir a Contacto
            </NavLink>
            <NavLink view={VIEWS.QUIENES_SOMOS} onNavigate={onNavigate} className="text-zinc-300 hover:underline">
              Quiénes somos
            </NavLink>
            <NavLink view={VIEWS.GUIA_RODALIES} onNavigate={onNavigate} className="text-vagon-red hover:underline">
              Guía Rodalies
            </NavLink>
          </div>
        </section>
      </article>
    </div>
  );
}
