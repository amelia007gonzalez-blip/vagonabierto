import React, { useState, useEffect } from 'react';
import { Train, ArrowRightLeft, FileCheck2, AlertTriangle, Clock, MapPin, ArrowUpRight, Info, RadioTower, BookOpen } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { INCIDENT_COLUMNS, severityStyle, severityLabel, timeAgo } from '../lib/incidentsHelper';
import { LINE_GUIDES, TRANSFER_TIPS, REFUND_STEPS } from '../lib/travelerGuideData';

const PUBLIC_INCIDENTS_LIMIT = 5;

const TravelerGuide = ({ onOpenIncidents, onOpenHorarios, onOpenEstaciones, onOpenGuia }) => {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [officialFeed, setOfficialFeed] = useState({ items: [], weather: null });

  useEffect(() => {
    let active = true;

    fetch('/api/rodalies')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (active && json && Array.isArray(json.items)) {
          setOfficialFeed({ items: json.items.slice(0, 4), weather: json.weather || null });
        }
      })
      .catch(() => {});

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    const fetchLatest = async () => {
      try {
        const { data, error } = await supabase
          .from('incidents')
          .select(INCIDENT_COLUMNS)
          .order('created_at', { ascending: false })
          .limit(PUBLIC_INCIDENTS_LIMIT)
          .abortSignal(controller.signal);

        if (!active) return;
        if (error || !Array.isArray(data)) {
          setLoadError(true);
        } else {
          setIncidents(data);
          setLoadError(false);
        }
      } catch {
        if (active) setLoadError(true);
      } finally {
        clearTimeout(timeoutId);
        if (active) setLoading(false);
      }
    };

    fetchLatest();

    const channel = supabase
      .channel('public-incidents-preview')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'incidents' }, (payload) => {
        if (!active || !payload.new) return;
        setIncidents(prev => {
          if (prev.some(i => i.id === payload.new.id)) return prev;
          return [payload.new, ...prev].slice(0, PUBLIC_INCIDENTS_LIMIT);
        });
      })
      .subscribe();

    return () => {
      active = false;
      clearTimeout(timeoutId);
      controller.abort();
      supabase.removeChannel(channel);
    };
  }, []);

  const handleLinkClick = (e, callback) => {
    if (callback) {
      e.preventDefault();
      callback();
    }
  };

  return (
    <section id="guia-viajero" aria-labelledby="guia-viajero-heading" className="py-16 container mx-auto px-6">
      <div className="max-w-5xl mx-auto space-y-12">

        {/* Encabezado editorial */}
        <header className="text-center max-w-3xl mx-auto space-y-4">
          <span className="inline-block py-1 px-4 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-400 text-[10px] font-black uppercase tracking-widest">
            Información pública para pasajeros · Tarragona ↔ Barcelona
          </span>
          <h2 id="guia-viajero-heading" className="text-3xl sm:text-5xl font-outfit font-extrabold tracking-tight text-white">
            Guía del Viajero y <span className="text-vagon-red">Estado de Líneas</span>
          </h2>
          <p className="text-zinc-400 text-sm sm:text-base leading-relaxed">
            Consulta sin necesidad de registro el detalle de las líneas ferroviarias entre Tarragona, Terres de l’Ebre y Barcelona, recomendaciones de transbordo, trámites de puntualidad y los últimos avisos compartidos por la comunidad.
          </p>
          {onOpenGuia && (
            <div className="pt-2">
              <a
                href="/guia-rodalies"
                onClick={(e) => handleLinkClick(e, onOpenGuia)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-zinc-900 border border-zinc-700 hover:border-vagon-red text-white text-xs font-bold uppercase tracking-wider transition-colors"
              >
                <BookOpen size={14} className="text-vagon-red" /> Leer guía completa de Rodalies
              </a>
            </div>
          )}
        </header>

        {/* Bloque 1: Líneas principales */}
        <article className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Train className="text-vagon-red" size={20} />
              <h3 className="text-xl sm:text-2xl font-outfit font-bold text-white">
                Líneas principales: R14, R15, R16, RT1 y RT2
              </h3>
            </div>
            <div className="flex items-center gap-4 text-xs font-bold uppercase tracking-wider">
              <a href="/horarios" onClick={(e) => handleLinkClick(e, onOpenHorarios)} className="text-blue-400 hover:text-blue-300 inline-flex items-center gap-1 transition-colors">
                <Clock size={14} /> Ver horarios
              </a>
              <a href="/estaciones" onClick={(e) => handleLinkClick(e, onOpenEstaciones)} className="text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1 transition-colors">
                <MapPin size={14} /> Estaciones
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {LINE_GUIDES.map((line) => (
              <div key={line.code} className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-6 space-y-3">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className={`text-xs font-black uppercase tracking-widest px-3 py-1 rounded-full border ${line.badge}`}>
                    {line.code}
                  </span>
                  <h4 className="font-bold text-white text-sm sm:text-base">{line.route}</h4>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  <strong className="text-zinc-200">Estaciones clave:</strong> {line.stations}
                </p>
                <p className="text-xs text-zinc-400 leading-relaxed">{line.note}</p>
              </div>
            ))}
          </div>
        </article>

        {/* Bloque 2: Enlaces en Sant Vicenç + Devoluciones y Justificantes */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <article className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-7 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-500/20 flex items-center justify-center shrink-0">
                <ArrowRightLeft size={18} className="text-blue-400" />
              </div>
              <div>
                <h3 className="text-lg font-outfit font-bold text-white">Enlaces en Sant Vicenç de Calders</h3>
                <p className="text-[11px] text-zinc-500 font-bold uppercase tracking-wider">Consejos prácticos de transbordo</p>
              </div>
            </div>
            <ul className="space-y-3 text-xs sm:text-sm text-zinc-300 leading-relaxed">
              {TRANSFER_TIPS.map((tip, idx) => (
                <li key={idx} className="flex gap-2.5">
                  <span className="text-blue-400 font-black shrink-0">•</span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </article>

          <article className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-7 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-500/15 border border-orange-500/20 flex items-center justify-center shrink-0">
                <FileCheck2 size={18} className="text-orange-400" />
              </div>
              <div>
                <h3 className="text-lg font-outfit font-bold text-white">Justificantes y devolución exprés</h3>
                <p className="text-[11px] text-zinc-500 font-bold uppercase tracking-wider">Pasos ante retrasos en Renfe y Rodalies</p>
              </div>
            </div>
            <div className="space-y-3.5">
              {REFUND_STEPS.map((step) => (
                <div key={step.title} className="bg-zinc-950/70 border border-zinc-800/80 rounded-2xl p-4 space-y-1">
                  <h4 className="text-xs sm:text-sm font-bold text-white">{step.title}</h4>
                  <p className="text-xs text-zinc-400 leading-relaxed">{step.detail}</p>
                </div>
              ))}
            </div>
          </article>
        </div>

        {/* Bloque 3: Últimos 5 reportes públicos de Incidencias en Red */}
        <article className="bg-zinc-900/50 border border-zinc-800 rounded-[2rem] p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-500/15 border border-orange-500/20 flex items-center justify-center shrink-0">
                <AlertTriangle size={18} className="text-orange-400" />
              </div>
              <div>
                <h3 className="text-lg sm:text-xl font-outfit font-bold text-white">Últimos reportes en la red</h3>
                <p className="text-[11px] text-zinc-500 font-bold uppercase tracking-wider">
                  Lectura pública en tiempo real · 5 avisos más recientes
                </p>
              </div>
            </div>
            <a
              href="/incidencias"
              onClick={(e) => handleLinkClick(e, onOpenIncidents)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold uppercase tracking-wider transition-colors"
            >
              Ver tablero completo <ArrowUpRight size={14} />
            </a>
          </div>

          {loading && (
            <p className="text-xs text-zinc-500 font-bold uppercase tracking-widest py-4 text-center">
              Cargando últimos reportes públicos...
            </p>
          )}

          {!loading && loadError && (
            <p className="text-xs text-zinc-400 py-4 text-center flex items-center justify-center gap-2">
              <Info size={14} className="text-orange-400" /> No se pudieron cargar los últimos reportes ahora mismo. Puedes consultar la pestaña de Incidencias en Red.
            </p>
          )}

          {!loading && !loadError && incidents.length === 0 && (
            <p className="text-xs sm:text-sm text-zinc-400 py-4 text-center">
              Sin incidencias recientes registradas en este momento. Si detectas alguna demora en tu línea, compártela en Incidencias en Red.
            </p>
          )}

          {!loading && !loadError && incidents.length > 0 && (
            <div className="space-y-3">
              {incidents.map((inc) => (
                <div
                  key={inc.id}
                  className={`border rounded-2xl p-4 ${severityStyle[inc.severity] || severityStyle.low}`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-black uppercase tracking-widest opacity-85">{inc.line_id}</span>
                      <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border ${severityStyle[inc.severity] || severityStyle.low}`}>
                        {severityLabel[inc.severity] || 'Info'}
                      </span>
                    </div>
                    <span className="text-[10px] text-zinc-400 font-bold shrink-0">{timeAgo(inc.created_at)}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-white leading-relaxed mb-1.5">{inc.description}</p>
                  <p className="text-[10px] text-zinc-400 font-bold flex items-center gap-1">
                    <AlertTriangle size={10} /> {inc.user_name} · {inc.zone}
                  </p>
                </div>
              ))}
            </div>
          )}

          {officialFeed.items.length > 0 && (
            <div className="pt-5 border-t border-zinc-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-zinc-200 flex items-center gap-2">
                  <RadioTower size={14} className="text-blue-400" />
                  Avisos oficiales de Rodalies de Catalunya (directo)
                </p>
                {officialFeed.weather?.temperature != null && (
                  <span className="text-[11px] font-bold text-zinc-400">
                    Tarragona ahora: {officialFeed.weather.temperature} °C · Viento {officialFeed.weather.windSpeed} km/h
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {officialFeed.items.map((item, idx) => (
                  <div key={`${item.pubDate}-${idx}`} className="bg-zinc-950/70 border border-zinc-800 rounded-2xl p-4 space-y-1.5">
                    <p className="text-xs font-bold text-zinc-100 leading-snug">{item.title}</p>
                    {item.description && (
                      <p className="text-[11px] text-zinc-400 leading-relaxed">{item.description}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </article>

      </div>
    </section>
  );
};

export default TravelerGuide;
