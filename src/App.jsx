import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Train, MapPin, Users, Clock, ChevronRight, MessageSquare, Menu, X, Bell, Radio, Coffee, BookOpen } from 'lucide-react';
import { Analytics } from '@vercel/analytics/react';

import StandardsScreen from './components/StandardsScreen';
import SelectionScreen from './components/SelectionScreen';
import ChatRoom from './components/ChatRoom';
import AuthScreen from './components/AuthScreen';
import TravelerGuide from './components/TravelerGuide';
import AdBanner from './components/AdBanner';
import { HorariosPage, EstacionesPage } from './components/InfoPages';
import { IncidentsPage } from './components/IncidentsPage';
import {
  GuiaRodaliesPage,
  QuienesSomosPage,
  ContactoPage,
  PrivacidadPage,
} from './components/EditorialPages';
import { useSession } from './lib/auth';
import { VIEWS, VIEW_PATHS, VIEW_TITLES, getViewFromPath, normalizePath } from './lib/routes';

const App = () => {
  const [view, setView] = useState(() => getViewFromPath(window.location.pathname));
  const { session, ready, recovering } = useSession();
  const sessionUser = session?.user ?? null;
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [userProfile, setUserProfile] = useState(() => {
    const saved = sessionStorage.getItem('vagon_user');
    return saved && saved !== 'undefined' ? JSON.parse(saved) : null;
  });
  const [selectedRoom, setSelectedRoom] = useState(() => {
    const saved = sessionStorage.getItem('vagon_room');
    return saved && saved !== 'undefined' ? JSON.parse(saved) : null;
  });
  const [zone, setZone] = useState(() => sessionStorage.getItem('vagon_zone') || null);

  useEffect(() => { sessionStorage.setItem('vagon_view', view); }, [view]);
  useEffect(() => { sessionStorage.setItem('vagon_room', JSON.stringify(selectedRoom)); }, [selectedRoom]);
  useEffect(() => { sessionStorage.setItem('vagon_user', JSON.stringify(userProfile)); }, [userProfile]);
  useEffect(() => { if (zone) sessionStorage.setItem('vagon_zone', zone); }, [zone]);

  useEffect(() => {
    document.title = VIEW_TITLES[view] || VIEW_TITLES[VIEWS.LANDING];
  }, [view]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setView(getViewFromPath(window.location.pathname));
      setMenuOpen(false);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const go = useCallback((nextView, { replace = false } = {}) => {
    const targetPath = VIEW_PATHS[nextView] || '/';
    if (normalizePath(window.location.pathname) !== targetPath) {
      window.history[replace ? 'replaceState' : 'pushState']({}, '', targetPath);
    }
    setView(nextView);
    setMenuOpen(false);
    window.scrollTo({ top: 0 });
  }, []);

  const startChat = useCallback(() => {
    if (!sessionUser) {
      go(VIEWS.AUTH);
      return;
    }
    const accepted = localStorage.getItem('vagon_standards_accepted') === '1';
    go(accepted ? VIEWS.SELECTION : VIEWS.STANDARDS);
  }, [go, sessionUser]);

  const handleAuthenticated = useCallback(() => {
    const accepted = localStorage.getItem('vagon_standards_accepted') === '1';
    go(accepted ? VIEWS.SELECTION : VIEWS.STANDARDS);
  }, [go]);

  if (recovering) {
    return <AuthScreen recovery onAuthenticated={handleAuthenticated} />;
  }
  if (view === VIEWS.AUTH) {
    return <AuthScreen onAuthenticated={handleAuthenticated} onBack={() => go(VIEWS.LANDING)} />;
  }
  if (!ready && (view === VIEWS.CHAT || view === VIEWS.SELECTION || view === VIEWS.STANDARDS)) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center text-xs font-bold uppercase tracking-widest text-zinc-500">
        Conectando con el vagón...
      </div>
    );
  }
  if (ready && !sessionUser && (view === VIEWS.CHAT || view === VIEWS.SELECTION || view === VIEWS.STANDARDS)) {
    return <AuthScreen onAuthenticated={handleAuthenticated} onBack={() => go(VIEWS.LANDING)} />;
  }
  if (view === VIEWS.CHAT) {
    if (!selectedRoom || !userProfile) {
      return (
        <SelectionScreen
          sessionUser={sessionUser}
          onSelect={(u, r, z) => {
            setUserProfile(u);
            setSelectedRoom(r);
            setZone(z);
            go(VIEWS.CHAT);
          }}
        />
      );
    }
    return (
      <ChatRoom
        key={selectedRoom?.id || 'CAFETERIA'}
        user={userProfile}
        room={selectedRoom}
        zone={zone}
        onBack={() => go(VIEWS.SELECTION)}
        onSwitchRoom={(nextRoom) => setSelectedRoom(nextRoom)}
        onSignOut={() => {
          setUserProfile(null);
          setZone(null);
          go(VIEWS.LANDING);
        }}
      />
    );
  }

  const navLinks = [
    { name: 'Guía',        icon: <BookOpen size={15} />, view: VIEWS.GUIA_RODALIES },
    { name: 'Horarios',    icon: <Clock size={15} />,    view: VIEWS.HORARIOS },
    { name: 'Comunidad',   icon: <Users size={15} />,    action: startChat },
    { name: 'Estaciones',  icon: <MapPin size={15} />,   view: VIEWS.ESTACIONES },
    { name: 'Incidencias', icon: <Bell size={15} />,     view: VIEWS.INCIDENCIAS },
  ];

  const footerPages = [
    { label: 'Quiénes somos', view: VIEWS.QUIENES_SOMOS },
    { label: 'Contacto', view: VIEWS.CONTACTO },
    { label: 'Política de Privacidad', view: VIEWS.PRIVACIDAD },
    { label: 'Guía Rodalies', view: VIEWS.GUIA_RODALIES },
  ];

  return (
    <div className="min-h-screen bg-zinc-950 overflow-x-hidden flex flex-col relative">

      {/* ── Disclaimer bar ── */}
      <div className="fixed top-0 w-full bg-orange-500/10 backdrop-blur-md border-b border-orange-500/20 py-2 text-center text-[9px] sm:text-xs font-semibold text-orange-200/80 z-[110]">
        ⚠️ <span className="uppercase tracking-widest px-1">Aviso:</span> Chat comunitario independiente.{' '}
        <span className="hidden sm:inline">Sin vinculación con operadores ferroviarios.</span>
      </div>

      {/* ── Standards modal ── */}
      <AnimatePresence>
        {view === VIEWS.STANDARDS && (
          <StandardsScreen
            onAccept={() => {
              try {
                localStorage.setItem('vagon_standards_accepted', '1');
              } catch {
                // Ignora restricciones de almacenamiento del navegador
              }
              go(VIEWS.SELECTION);
            }}
            onCancel={() => go(VIEWS.LANDING)}
          />
        )}
      </AnimatePresence>

      {/* ── Navbar ── */}
      <nav className={`fixed top-[28px] sm:top-[36px] w-full z-[100] transition-all duration-300 ${scrolled || menuOpen ? 'glass border-b border-white/5 py-2 sm:py-3' : 'bg-transparent py-4 sm:py-6'}`}>
        <div className="container mx-auto px-6 flex justify-between items-center">
          <motion.a
            href={VIEW_PATHS[VIEWS.LANDING]}
            onClick={(e) => { e.preventDefault(); go(VIEWS.LANDING); }}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2 cursor-pointer z-50"
          >
            <div className="bg-vagon-red p-1.5 rounded-lg"><Train className="text-white" size={22} /></div>
            <div className="flex flex-col">
              <span className="text-base sm:text-lg font-outfit font-black tracking-tight leading-none text-white">
                Vagón <span className="text-vagon-red">Abierto</span>
              </span>
              <span className="text-[8px] uppercase tracking-[0.2em] text-zinc-600 font-bold">Chat de viajeros · Tarragona</span>
            </div>
          </motion.a>

          {/* Desktop nav */}
          <div className="hidden lg:flex items-center gap-5">
            {navLinks.map((l) => (
              l.view ? (
                <a
                  key={l.name}
                  href={VIEW_PATHS[l.view]}
                  onClick={(e) => { e.preventDefault(); go(l.view); }}
                  className={`transition-colors flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest ${
                    view === l.view ? 'text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {l.icon} {l.name}
                </a>
              ) : (
                <button
                  key={l.name}
                  onClick={l.action}
                  className="text-zinc-400 hover:text-white transition-colors flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest"
                >
                  {l.icon} {l.name}
                </button>
              )
            ))}
            <button
              onClick={startChat}
              className="bg-vagon-red hover:bg-red-700 text-white px-6 py-2.5 rounded-full text-xs font-black uppercase tracking-widest transition-all hover:scale-105 active:scale-95 shadow-lg shadow-vagon-red/20"
            >
              Acceder
            </button>
          </div>

          {/* Mobile hamburger */}
          <button className="lg:hidden text-white z-50 p-2" onClick={() => setMenuOpen(!menuOpen)} aria-label="Menú">
            {menuOpen ? <X size={26} /> : <Menu size={26} />}
          </button>
        </div>

        {/* Mobile menu */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="lg:hidden bg-zinc-950/98 backdrop-blur-3xl border-b border-zinc-800 overflow-hidden"
            >
              <div className="container mx-auto px-6 py-8 space-y-5">
                {navLinks.map((l) => (
                  l.view ? (
                    <a
                      key={l.name}
                      href={VIEW_PATHS[l.view]}
                      onClick={(e) => { e.preventDefault(); go(l.view); }}
                      className="w-full flex items-center gap-4 text-lg font-bold text-zinc-300 hover:text-white"
                    >
                      <span className="p-3 bg-zinc-900 rounded-2xl">{l.icon}</span>{l.name}
                    </a>
                  ) : (
                    <button
                      key={l.name}
                      onClick={l.action}
                      className="w-full flex items-center gap-4 text-lg font-bold text-zinc-300 hover:text-white"
                    >
                      <span className="p-3 bg-zinc-900 rounded-2xl">{l.icon}</span>{l.name}
                    </button>
                  )
                ))}
                <button
                  onClick={startChat}
                  className="w-full bg-vagon-red text-white py-5 rounded-[2rem] font-black uppercase tracking-[0.2em]"
                >
                  Acceder al Chat
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* ── Main ── */}
      <main className="flex-1 w-full">
        {view === VIEWS.LANDING && (
          <div className="pt-24 sm:pt-32">
            {/* Hero */}
            <section className="relative pt-16 sm:pt-32 pb-20 overflow-hidden">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[600px] bg-gradient-to-b from-vagon-red/10 to-transparent pointer-events-none" />
              <div className="container mx-auto px-6 relative z-10 text-center">
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
                  <span className="inline-block py-1 px-4 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-400 text-[10px] font-black uppercase tracking-widest mb-8">
                    Comunidad de Pasajeros · Tarragona
                  </span>
                  <h1 className="text-5xl md:text-8xl font-outfit font-extrabold mb-8 leading-[1.1] tracking-tighter">
                    Conecta con tu{' '}
                    <span className="text-transparent bg-clip-text bg-gradient-to-br from-vagon-red via-orange-500 to-vagon-gold">tren</span>
                    <br />en tiempo real.
                  </h1>
                  <p className="text-zinc-500 text-lg md:text-xl max-w-2xl mx-auto mb-12">
                    Únete al chat de los viajeros que están ahora mismo en tu línea. Informa, consulta o pasa el rato escuchando nuestras radios en vivo.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-4 justify-center">
                    <button
                      onClick={startChat}
                      className="w-full sm:w-auto bg-vagon-red text-white px-10 py-5 rounded-[2rem] font-black uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-red-700 transition-all hover:scale-105 active:scale-95 shadow-2xl shadow-vagon-red/30"
                    >
                      Empezar ahora <ChevronRight size={20} />
                    </button>
                    <a
                      href={VIEW_PATHS[VIEWS.INCIDENCIAS]}
                      onClick={(e) => { e.preventDefault(); go(VIEWS.INCIDENCIAS); }}
                      className="w-full sm:w-auto glass hover:bg-white/10 text-white px-10 py-5 rounded-[2rem] font-black uppercase tracking-widest flex items-center justify-center gap-3 transition-all"
                    >
                      Estado de la Red
                    </a>
                  </div>
                </motion.div>
              </div>
            </section>

            {/* Quick action cards */}
            <section className="py-16 container mx-auto px-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-5xl mx-auto">
                {[
                  { icon: <Clock size={28} />, label: 'Horarios', sub: 'TGN ↔ BCN', view: VIEWS.HORARIOS, color: 'blue' },
                  { icon: <Bell size={28} />, label: 'Incidencias', sub: 'Estado de la red', view: VIEWS.INCIDENCIAS, color: 'orange' },
                  { icon: <MapPin size={28} />, label: 'Estaciones', sub: 'Líneas y servicios', view: VIEWS.ESTACIONES, color: 'green' },
                  { icon: <Radio size={28} className="animate-pulse" />, label: 'Radio en vivo', sub: 'Escucha mientras chateas', action: startChat, color: 'red' },
                ].map((c) => {
                  const cardClass = 'glass border-zinc-800 rounded-[2rem] p-8 text-left hover:bg-white/5 transition-all hover:scale-[1.02] active:scale-[0.98] group block w-full';
                  const content = (
                    <>
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 ${
                        c.color === 'blue' ? 'bg-blue-500/20 text-blue-400' :
                        c.color === 'orange' ? 'bg-orange-500/20 text-orange-400' :
                        c.color === 'green' ? 'bg-green-500/20 text-green-400' :
                        'bg-red-500/20 text-vagon-red'
                      }`}>{c.icon}</div>
                      <h3 className="font-black text-lg mb-1 text-white">{c.label}</h3>
                      <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest">{c.sub}</p>
                    </>
                  );

                  return c.view ? (
                    <a
                      key={c.label}
                      href={VIEW_PATHS[c.view]}
                      onClick={(e) => { e.preventDefault(); go(c.view); }}
                      className={cardClass}
                    >
                      {content}
                    </a>
                  ) : (
                    <button key={c.label} onClick={c.action} className={cardClass}>
                      {content}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Community CTA */}
            <section className="py-16 container mx-auto px-6">
              <div className="bg-zinc-900/50 border border-zinc-800 p-10 sm:p-16 rounded-[3rem] text-center max-w-4xl mx-auto">
                <div className="flex items-center justify-center gap-3 mb-6">
                  <Coffee className="text-vagon-gold" size={40} />
                  <MessageSquare className="text-vagon-red" size={44} />
                </div>
                <h2 className="text-3xl sm:text-5xl font-outfit font-bold mb-6">La esencia es el Chat</h2>
                <p className="text-zinc-500 text-lg mb-10">
                  Lugar de encuentro para los que cogemos el tren a diario. ¡Nos vemos en el vagón!
                </p>
                <button
                  onClick={startChat}
                  className="bg-white text-black px-12 py-5 rounded-[2rem] font-black uppercase tracking-widest hover:scale-105 active:scale-95 transition-all"
                >
                  Abrir Comunidad
                </button>
              </div>
            </section>

            {/* Public editorial guide & latest incidents */}
            <TravelerGuide
              onOpenIncidents={() => go(VIEWS.INCIDENCIAS)}
              onOpenHorarios={() => go(VIEWS.HORARIOS)}
              onOpenEstaciones={() => go(VIEWS.ESTACIONES)}
              onOpenGuia={() => go(VIEWS.GUIA_RODALIES)}
            />

            <AdBanner />
          </div>
        )}

        {view === VIEWS.GUIA_RODALIES && <GuiaRodaliesPage onNavigate={go} />}
        {view === VIEWS.QUIENES_SOMOS && <QuienesSomosPage onNavigate={go} />}
        {view === VIEWS.CONTACTO && <ContactoPage onNavigate={go} />}
        {view === VIEWS.PRIVACIDAD && <PrivacidadPage onNavigate={go} />}
        {view === VIEWS.HORARIOS && <HorariosPage onBack={() => go(VIEWS.LANDING)} />}
        {view === VIEWS.ESTACIONES && <EstacionesPage onBack={() => go(VIEWS.LANDING)} />}
        {view === VIEWS.INCIDENCIAS && (
          <IncidentsPage sessionUser={sessionUser} onLogin={() => go(VIEWS.AUTH)} onBack={() => go(VIEWS.LANDING)} />
        )}
        {view === VIEWS.SELECTION && (
          <SelectionScreen
            sessionUser={sessionUser}
            onSelect={(u, r, z) => {
              setUserProfile(u);
              setSelectedRoom(r);
              setZone(z);
              go(VIEWS.CHAT);
            }}
          />
        )}
      </main>

      {/* ── Footer ── */}
      <footer className="py-10 border-t border-zinc-900 bg-black">
        <div className="container mx-auto px-6 space-y-6 text-zinc-600">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <a
              href={VIEW_PATHS[VIEWS.LANDING]}
              onClick={(e) => { e.preventDefault(); go(VIEWS.LANDING); }}
              className="flex items-center gap-3 opacity-50 hover:opacity-80 transition-opacity"
            >
              <Train size={20} />
              <span className="font-outfit font-bold text-lg uppercase tracking-widest">Vagón Abierto</span>
            </a>
            <p className="text-[10px] font-bold uppercase tracking-widest text-center">
              © 2026 Vagón Abierto · Tarragona · <span className="text-vagon-red">Chat comunitario v2.0</span>
            </p>
            <div className="flex flex-wrap justify-center gap-5">
              <a
                href={VIEW_PATHS[VIEWS.HORARIOS]}
                onClick={(e) => { e.preventDefault(); go(VIEWS.HORARIOS); }}
                className="hover:text-white transition-colors text-xs font-bold uppercase tracking-widest"
              >
                Horarios
              </a>
              <a
                href={VIEW_PATHS[VIEWS.ESTACIONES]}
                onClick={(e) => { e.preventDefault(); go(VIEWS.ESTACIONES); }}
                className="hover:text-white transition-colors text-xs font-bold uppercase tracking-widest"
              >
                Estaciones
              </a>
              <a
                href={VIEW_PATHS[VIEWS.INCIDENCIAS]}
                onClick={(e) => { e.preventDefault(); go(VIEWS.INCIDENCIAS); }}
                className="hover:text-white transition-colors text-xs font-bold uppercase tracking-widest"
              >
                Incidencias
              </a>
            </div>
          </div>

          <nav aria-label="Enlaces legales y guías" className="pt-5 border-t border-zinc-900/80 flex flex-wrap justify-center items-center gap-x-6 gap-y-2">
            {footerPages.map((item) => (
              <a
                key={item.view}
                href={VIEW_PATHS[item.view]}
                onClick={(e) => { e.preventDefault(); go(item.view); }}
                className={`text-[11px] font-medium transition-colors ${
                  view === item.view ? 'text-white underline underline-offset-4' : 'text-zinc-500 hover:text-zinc-200'
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      </footer>

      <Analytics />
    </div>
  );
};

export default App;
