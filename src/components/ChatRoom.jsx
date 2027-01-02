import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Send,
  ArrowLeft,
  Train,
  Smile,
  Radio,
  AlertCircle,
  RotateCw,
  LogOut,
  Trash2,
  ImagePlus,
  Info,
  Users,
  RadioTower,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { supabase, SUPABASE_URL, SUPABASE_ANON_KEY } from '../lib/supabase';
import { signOutUser } from '../lib/auth';
import { CHAT_ROUTES } from '../lib/chatConfig';
import { PHOTO_ACCEPT, validatePhoto, uploadPhoto, removePhoto } from '../lib/chatPhotos';
import MentionText from './MentionText';
import PhotoMessage from './PhotoMessage';

const MESSAGE_LIMIT = 500;
const HISTORY_FETCH_LIMIT = 50;
const FETCH_TIMEOUT_MS = 8000;

const withTimeout = (promise, ms) => new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('timeout')), ms);
  Promise.resolve(promise).then(
    (val) => { clearTimeout(timer); resolve(val); },
    (err) => { clearTimeout(timer); reject(err); },
  );
});

const fetchMessagesDirect = async (roomId, signal) => {
  const params = new URLSearchParams({
    select: MESSAGE_COLUMNS,
    room_id: `eq.${roomId}`,
    order: 'created_at.desc',
    limit: String(HISTORY_FETCH_LIMIT),
  });
  const res = await fetch(`${SUPABASE_URL}/rest/v1/messages?${params.toString()}`, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    },
    signal,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data)) throw new Error('Invalid response');
  return data;
};
const emojis = ['😊', '😂', '🔥', '🚀', '🚆', '⏰', '⚠️', '👍', '❤️', '🙌', '😴', '😤', '🎉', '💪', '✌️', '🫶'];

const stations = [
  { name: 'Los 40', url: 'https://25553.live.streamtheworld.com/LOS40.mp3' },
  { name: 'Cadena 100', url: 'https://cadena100-cope-rrcast.flumotion.com/cope/cadena100.mp3' },
  { name: 'Europa FM', url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/EFMAAC.aac' },
  { name: 'M80 Radio', url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/M80RADIO.mp3' },
];

const MESSAGE_COLUMNS = 'id, room_id, zone, user_id, user_name, user_avatar, text, image_path, is_system, created_at';

const getTimeGreeting = () => {
  const hour = new Date().getHours();
  if (hour >= 6 && hour < 13) return '¡Buenos días';
  if (hour >= 13 && hour < 21) return '¡Buenas tardes';
  return '¡Buenas noches';
};

const QUICK_CHECKINS = [
  { label: '🟢 En hora', getText: () => '🟢 Mi tren en esta línea circula en hora ahora mismo.' },
  { label: '🟡 +10 min', getText: () => '🟡 Llevo unos 10 min de retraso en este tramo.' },
  { label: '🔴 Parado / +20 min', getText: () => '🔴 Tren detenido o con retraso importante ahora mismo.' },
  { label: '💺 Hay sitio', getText: () => '💺 Tren con asientos libres y viaje cómodo ahora.' },
  { label: '🧍 Vagón lleno', getText: () => '🧍 Vagón bastante lleno en esta salida.' },
  { label: '👋 Saludar', getText: () => `${getTimeGreeting()}! Viajando ahora en la línea 🚆` },
];

const SHORT_ROOM_LABELS = {
  CAFETERIA: '☕ Cafetería',
  'TGN-BCN': 'TGN → BCN',
  'BCN-TGN': 'BCN → TGN',
  R16: 'R16',
  RT1: 'RT1',
  RT2: 'RT2',
};

const formatMessageTime = (iso) => {
  const date = new Date(iso);
  const day = date.toLocaleDateString([], { day: '2-digit', month: '2-digit' });
  const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return `${day} · ${time}`;
};

const isRoutineBotBulletin = (msg) =>
  Boolean(msg?.is_system) &&
  msg?.user_name === 'InfoVagón 🤖' &&
  !String(msg?.text || '').startsWith('🚨') &&
  !String(msg?.text || '').startsWith('⚠️');

const insertMessage = async (payload) => {
  try {
    const { data, error } = await supabase
      .from('messages')
      .insert([payload])
      .select(MESSAGE_COLUMNS)
      .maybeSingle();
    if (error || !data) {
      return { data: null, error };
    }
    return { data, error: null };
  } catch (err) {
    return { data: null, error: err };
  }
};

const ChatRoom = ({ user, room, zone, onBack, onSwitchRoom, onSignOut }) => {
  const roomId = room?.id || 'CAFETERIA';
  const safeZone = zone || 'Tarragona';

  const [newMessage, setNewMessage] = useState('');
  const [showEmojis, setShowEmojis] = useState(false);
  const [showRadio, setShowRadio] = useState(false);
  const [radioStation, setRadioStation] = useState(stations[0]);
  const [radioPlaying, setRadioPlaying] = useState(false);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [sendError, setSendError] = useState(null);
  const [sending, setSending] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deleteError, setDeleteError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [onlineCounts, setOnlineCounts] = useState({});
  const [liveStatus, setLiveStatus] = useState({ weather: null, corridorAlerts: 0 });
  const [showOlderBotBulletins, setShowOlderBotBulletins] = useState(false);

  const audioRef = useRef(null);
  const scrollRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    const addMessage = (msg) => {
      setMessages(prev => (prev.some(m => m.id === msg.id) ? prev : [...prev, msg]));
    };

    const fetchMessages = async () => {
      let primaryError = null;
      try {
        const { data, error } = await withTimeout(
          supabase
            .from('messages')
            .select(MESSAGE_COLUMNS)
            .eq('room_id', roomId)
            .order('created_at', { ascending: false })
            .limit(HISTORY_FETCH_LIMIT)
            .abortSignal(controller.signal),
          FETCH_TIMEOUT_MS,
        );

        if (!active) return;
        if (!error && Array.isArray(data)) {
          setMessages([...data].reverse());
          return;
        }
        primaryError = error;
      } catch (err) {
        primaryError = err;
      }

      if (!active) return;

      // Fallback directo por REST si la sesión auth local está caducada o atascada
      try {
        const directRows = await withTimeout(
          fetchMessagesDirect(roomId, controller.signal),
          FETCH_TIMEOUT_MS,
        );
        if (!active) return;
        setMessages([...directRows].reverse());
        const errText = String(primaryError?.code || primaryError?.message || '');
        if (/PGRST301|JWT|401|expired/i.test(errText)) {
          setSessionExpired(true);
        }
        return;
      } catch {
        if (active) setLoadError(true);
      }
    };

    fetchMessages().finally(() => {
      if (active) setLoading(false);
    });

    const channel = supabase
      .channel(`messages-${roomId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `room_id=eq.${roomId}` }, (payload) => {
        if (active && payload.new) addMessage(payload.new);
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'messages' }, (payload) => {
        if (active && payload.old?.id) setMessages(prev => prev.filter(m => m.id !== payload.old.id));
      })
      .subscribe();

    return () => {
      active = false;
      controller.abort();
      supabase.removeChannel(channel);
    };
  }, [roomId, reloadKey]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, showOlderBotBulletins]);

  useEffect(() => {
    let active = true;
    let presenceChannel = null;

    const timer = setTimeout(() => {
      if (!active) return;
      presenceChannel = supabase.channel('vagon_presence');

      const updateCounts = () => {
        if (!active || !presenceChannel) return;
        const state = presenceChannel.presenceState();
        const counts = {};
        for (const key in state) {
          state[key].forEach(p => {
            if (p.room_id) {
              counts[p.room_id] = (counts[p.room_id] || 0) + 1;
            }
          });
        }
        setOnlineCounts(counts);
      };

      presenceChannel
        .on('presence', { event: 'sync' }, updateCounts)
        .subscribe(async (status) => {
          if (status === 'SUBSCRIBED' && active && presenceChannel) {
            await presenceChannel.track({ room_id: roomId, user: user?.name || 'Viajero' });
          }
        });
    }, 80);

    return () => {
      active = false;
      clearTimeout(timer);
      if (presenceChannel) supabase.removeChannel(presenceChannel);
    };
  }, [roomId, user?.name]);

  useEffect(() => {
    let active = true;
    fetch('/api/rodalies')
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || !json) return;
        const items = Array.isArray(json.items) ? json.items : [];
        setLiveStatus({
          weather: json.weather || null,
          corridorAlerts: items.filter((item) => item.corridor).length,
        });
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!audioRef.current) return;
    if (radioPlaying) {
      audioRef.current.src = radioStation.url;
      audioRef.current.play().catch(() => setRadioPlaying(false));
    } else {
      audioRef.current.pause();
    }
  }, [radioPlaying, radioStation]);

  const appendMessage = (data) => {
    setMessages(prev => (prev.some(m => m.id === data.id) ? prev : [...prev, data]));
  };

  const sendTextMessage = async (rawText, { clearInput = false } = {}) => {
    const text = rawText.trim();
    if (!text || sending) return;

    setSending(true);
    setSendError(null);
    const { data, error } = await insertMessage({
      room_id: roomId,
      zone: safeZone,
      user_name: user?.name || 'Invitado',
      user_avatar: user?.img || '',
      text,
    });
    setSending(false);
    if (!data) {
      const code = error?.code || '';
      setSendError(
        code === '42501'
          ? 'Tu sesión ha caducado. Cierra sesión y vuelve a entrar.'
          : 'No se pudo enviar el mensaje. Inténtalo de nuevo.',
      );
      return;
    }
    if (clearInput) {
      setNewMessage('');
      setShowEmojis(false);
    }
    appendMessage(data);
  };

  const sendPhoto = async (file) => {
    const problem = validatePhoto(file);
    if (problem) {
      setSendError(problem);
      return;
    }

    setSending(true);
    setSendError(null);
    const path = await uploadPhoto(user.id, file);
    if (!path) {
      setSending(false);
      setSendError('No se pudo subir la foto. Inténtalo de nuevo.');
      return;
    }
    const { data } = await insertMessage({
      room_id: roomId,
      zone: safeZone,
      user_name: user?.name || 'Invitado',
      user_avatar: user?.img || '',
      text: '',
      image_path: path,
    });
    setSending(false);
    if (!data) {
      await removePhoto(path);
      setSendError('No se pudo enviar la foto. Inténtalo de nuevo.');
      return;
    }
    appendMessage(data);
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) sendPhoto(file);
  };

  const deleteMessage = async (msg) => {
    setDeleteError(false);
    setConfirmDeleteId(null);
    const { data, error } = await supabase
      .from('messages')
      .delete()
      .eq('id', msg.id)
      .eq('user_id', user.id)
      .select('id');

    if (error || !Array.isArray(data) || data.length === 0) {
      setDeleteError(true);
      return;
    }
    if (msg.image_path) await removePhoto(msg.image_path);
    setMessages(prev => prev.filter(m => m.id !== msg.id));
  };

  const handleSignOut = async () => {
    await signOutUser();
    onSignOut();
  };

  const { visibleMessages, hiddenBotCount } = useMemo(() => {
    if (showOlderBotBulletins) {
      return { visibleMessages: messages, hiddenBotCount: 0 };
    }
    const lastNonRoutineIdx = messages.reduce((acc, m, idx) => (!isRoutineBotBulletin(m) ? idx : acc), -1);
    const lastIdx = messages.length - 1;
    let hidden = 0;
    const filtered = messages.filter((m, idx) => {
      if (!isRoutineBotBulletin(m)) return true;
      if (idx === lastIdx || idx > lastNonRoutineIdx - 1) return true;
      hidden += 1;
      return false;
    });
    return { visibleMessages: filtered, hiddenBotCount: hidden };
  }, [messages, showOlderBotBulletins]);

  const humanCount = useMemo(() => messages.filter(m => !m.is_system).length, [messages]);
  const activeInRoom = Math.max(1, onlineCounts[roomId] || 0);

  return (
    <div className="fixed inset-0 z-50 bg-zinc-950 flex flex-col overflow-hidden">
      <audio ref={audioRef} preload="none" />

      <header className="flex items-center justify-between px-4 sm:px-5 py-3.5 bg-zinc-900/90 backdrop-blur-xl border-b border-zinc-800 shrink-0">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button onClick={onBack} className="p-2 hover:bg-white/5 rounded-xl text-zinc-400 shrink-0" aria-label="Volver">
            <ArrowLeft size={20} />
          </button>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="bg-vagon-red/20 p-2 rounded-xl shrink-0"><Train className="text-vagon-red" size={18} /></div>
            <div className="min-w-0">
              <h3 className="font-bold text-sm leading-none mb-1 truncate">{room?.name || 'Chat'}</h3>
              <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block truncate">{safeZone}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button onClick={handleSignOut} className="p-2.5 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5" title="Cerrar sesión" aria-label="Cerrar sesión">
            <LogOut size={18} />
          </button>
          <button
            onClick={() => setShowRadio(!showRadio)}
            className={`px-3 py-2 rounded-xl transition-all flex items-center gap-2 ${showRadio ? 'bg-blue-600 text-white' : 'bg-zinc-800 text-zinc-400 hover:text-white'}`}
            title="Radio"
          >
            <Radio size={18} />
            <span className="text-[10px] font-black uppercase tracking-widest hidden sm:inline">Radio</span>
          </button>
          <div className="text-right hidden sm:block">
            <div className="text-[9px] font-black uppercase text-zinc-500 tracking-widest">Viajando como</div>
            <div className="text-xs font-bold text-blue-400">{user?.name}</div>
          </div>
          {user?.img && <img src={user.img} className="w-9 h-9 rounded-xl bg-zinc-800 border-2 border-blue-500/30" alt="Tu avatar" />}
        </div>
      </header>

      {/* Selector rápido de salas + estado en vivo */}
      <div className="bg-zinc-900/50 border-b border-zinc-800/80 px-4 py-2 shrink-0 flex flex-col gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
          {CHAT_ROUTES.map((route) => {
            const isCurrent = route.id === roomId;
            const count = route.id === roomId ? activeInRoom : (onlineCounts[route.id] || 0);
            return (
              <button
                key={route.id}
                type="button"
                onClick={() => {
                  if (!isCurrent && onSwitchRoom) onSwitchRoom(route);
                }}
                className={`shrink-0 px-3 py-1 rounded-full text-[11px] font-bold transition-all flex items-center gap-1.5 border ${
                  isCurrent
                    ? 'bg-vagon-red/20 border-vagon-red/50 text-white'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
                }`}
              >
                <span>{SHORT_ROOM_LABELS[route.id] || route.name}</span>
                {count > 0 && (
                  <span className={`text-[9px] px-1.5 py-0.2 rounded-full ${isCurrent ? 'bg-vagon-red text-white' : 'bg-zinc-800 text-emerald-400'}`}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 text-[10px] text-zinc-400 font-semibold">
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <Users size={11} className="text-emerald-400" />
            {activeInRoom === 1 ? '1 viajero conectado en este vagón' : `${activeInRoom} viajeros conectados`}
          </span>
          <span className="flex items-center gap-2 truncate">
            {liveStatus.weather?.temperature != null && (
              <span>Tarragona {liveStatus.weather.temperature} °C</span>
            )}
            <span className="flex items-center gap-1 text-blue-300">
              <RadioTower size={11} />
              {liveStatus.corridorAlerts > 0
                ? `${liveStatus.corridorAlerts} aviso(s) Rodalies`
                : 'Rodalies sin alertas'}
            </span>
          </span>
        </div>
      </div>

      {showRadio && (
        <div
          className="bg-zinc-900 border-b border-zinc-800 overflow-hidden shrink-0"
        >
          <div className="px-5 py-3 flex items-center gap-4">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${radioPlaying ? 'bg-blue-500 animate-pulse' : 'bg-zinc-700'}`}>
              <Radio size={14} className="text-white" />
            </div>
            <div className="flex-1 flex gap-2 overflow-x-auto scrollbar-hide">
              {stations.map((s) => (
                <button key={s.name}
                  onClick={() => { setRadioStation(s); setRadioPlaying(true); }}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                    radioStation.name === s.name && radioPlaying
                      ? 'bg-blue-600 text-white'
                      : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                  }`}
                >
                  {s.name}
                </button>
              ))}
            </div>
            <button
              onClick={() => setRadioPlaying(!radioPlaying)}
              className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest transition-all ${
                radioPlaying ? 'bg-red-600 text-white' : 'bg-blue-600 text-white hover:bg-blue-500'
              }`}
            >
              {radioPlaying ? 'Parar' : 'Play'}
            </button>
          </div>
        </div>
      )}

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 scrollbar-hide">
        {loading && (
          <p className="text-center text-xs text-zinc-500 font-bold uppercase tracking-widest py-6">Cargando mensajes...</p>
        )}
        {!loading && loadError && (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <AlertCircle className="text-red-400" size={28} />
            <p className="text-sm text-zinc-400">No se pudieron cargar los mensajes.</p>
            <button onClick={() => { setLoading(true); setLoadError(false); setReloadKey(k => k + 1); }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-800 text-white text-xs font-bold hover:bg-zinc-700">
              <RotateCw size={14} /> Reintentar
            </button>
          </div>
        )}

        {!loading && !loadError && hiddenBotCount > 0 && (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setShowOlderBotBulletins(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 text-[11px] font-semibold text-zinc-400 hover:text-white transition-colors"
            >
              <ChevronDown size={13} /> Ver {hiddenBotCount} boletines anteriores de InfoVagón
            </button>
          </div>
        )}

        {!loading && !loadError && showOlderBotBulletins && (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setShowOlderBotBulletins(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 text-[11px] font-semibold text-zinc-400 hover:text-white transition-colors"
            >
              <ChevronUp size={13} /> Ocultar boletines antiguos
            </button>
          </div>
        )}

        {!loading && !loadError && messages.length === 0 && (
          <div className="max-w-md mx-auto bg-zinc-900/70 border border-zinc-800 rounded-3xl p-6 text-center space-y-2 my-6">
            <p className="text-sm font-bold text-white">Vagón listo para arrancar</p>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Todavía no hay mensajes recientes aquí. Toca un botón rápido de estado abajo o escribe cómo va tu tren para abrir el hilo.
            </p>
          </div>
        )}

        {!loading && !loadError && sessionExpired && (
          <div className="bg-orange-500/10 border border-orange-500/30 rounded-2xl px-4 py-3 text-xs text-orange-200 flex items-center justify-between gap-3">
            <span>Tu sesión caducó. Estás en modo lectura; vuelve a entrar para enviar mensajes.</span>
            <button onClick={handleSignOut} className="shrink-0 px-3 py-1 rounded-lg bg-orange-500/20 hover:bg-orange-500/30 text-orange-100 font-bold">
              Reingresar
            </button>
          </div>
        )}

        {!loading && !loadError && messages.length > 0 && humanCount === 0 && (
          <div className="bg-blue-500/10 border border-blue-500/20 rounded-2xl px-4 py-3 text-xs text-blue-200 flex items-center gap-2">
            <Info size={14} className="text-blue-400 shrink-0" />
            <span>¿Vas en esta línea ahora? Toca una etiqueta rápida abajo (como <strong>🟢 En hora</strong> o <strong>🟡 +10 min</strong>) para dejar el primer aviso útil del día.</span>
          </div>
        )}

        {visibleMessages.map((msg) => {
          const isMe = Boolean(user?.id) && msg.user_id === user.id;
          const isOfficial = Boolean(msg.is_system);
          return (
            <div key={msg.id}
              className={`flex gap-3 ${isMe ? 'flex-row-reverse' : ''}`}
            >
              {!isMe && msg.user_avatar && (
                <img src={msg.user_avatar} className="w-8 h-8 rounded-xl bg-zinc-800 border border-zinc-800 shrink-0 self-end" alt="" />
              )}
              <div className={`max-w-[78%] flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                {!isMe && (
                  <span className="text-[10px] font-bold text-zinc-400 mb-1 ml-1 flex items-center gap-1.5 flex-wrap">
                    <span>{msg.user_name}</span>
                    {isOfficial && (
                      <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-orange-500/15 text-orange-300 border border-orange-500/30">
                        Oficial
                      </span>
                    )}
                    <span className="text-zinc-500">· {msg.zone}</span>
                  </span>
                )}
                <div className={`px-4 py-3 rounded-2xl border text-sm font-medium leading-relaxed space-y-2 ${
                  isMe
                    ? 'bg-blue-600 border-blue-500 text-white rounded-tr-sm'
                    : isOfficial
                      ? 'bg-orange-500/10 border-orange-500/30 text-zinc-100 rounded-tl-sm'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-100 rounded-tl-sm'
                }`}>
                  {msg.image_path && <PhotoMessage alias={msg.user_name} path={msg.image_path} />}
                  {msg.text && <p className="break-words"><MentionText text={msg.text} isMe={isMe} /></p>}
                </div>
                <div className="flex items-center gap-3 mt-1">
                  <span className="text-[9px] text-zinc-500">
                    {formatMessageTime(msg.created_at)}
                  </span>
                  {isMe && confirmDeleteId !== msg.id && (
                    <button onClick={() => setConfirmDeleteId(msg.id)} aria-label="Borrar mensaje"
                      className="text-zinc-500 hover:text-red-400 transition-colors">
                      <Trash2 size={12} />
                    </button>
                  )}
                  {isMe && confirmDeleteId === msg.id && (
                    <span className="flex items-center gap-2 text-[10px] font-bold">
                      <button onClick={() => deleteMessage(msg)} className="text-red-400 hover:text-red-300">Borrar</button>
                      <button onClick={() => setConfirmDeleteId(null)} className="text-zinc-400 hover:text-white">Cancelar</button>
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {showEmojis && (
        <div
          className="bg-zinc-900 border-t border-zinc-800 px-4 py-3 grid grid-cols-8 gap-2 shrink-0"
        >
          {emojis.map(e => (
            <button key={e} type="button" onClick={() => setNewMessage(prev => (prev + e).slice(0, MESSAGE_LIMIT))}
              className="text-2xl hover:scale-125 transition-transform p-1 rounded-xl"
            >{e}</button>
          ))}
        </div>
      )}

      <div className="bg-zinc-900 border-t border-zinc-800 shrink-0 w-full">
        {/* Botones rápidos de estado con 1 toque */}
        <div className="px-3 sm:px-5 pt-2.5 pb-1 flex items-center gap-1.5 overflow-x-auto scrollbar-hide border-b border-zinc-800/60">
          <span className="text-[9px] font-black uppercase tracking-widest text-zinc-500 shrink-0 mr-1">Pulso rápido:</span>
          {QUICK_CHECKINS.map((chip) => (
            <button
              key={chip.label}
              type="button"
              disabled={sending}
              onClick={() => sendTextMessage(chip.getText())}
              className="shrink-0 px-2.5 py-1 rounded-full bg-zinc-950 border border-zinc-800 hover:border-zinc-600 text-[11px] font-bold text-zinc-200 hover:text-white transition-all active:scale-95 disabled:opacity-40"
            >
              {chip.label}
            </button>
          ))}
        </div>

        <div className="px-3 sm:px-5 pt-2.5 pb-3 sm:pb-4 w-full">
          <p className="flex items-center gap-1.5 text-[10px] text-zinc-400 font-bold mb-2 px-1">
            <Info size={12} className="text-blue-400 shrink-0" />
            Tip: Usa @ seguido del alias para mencionar a un pasajero en el vagón
          </p>
          {deleteError && (
            <p className="text-red-400 text-xs font-bold mb-2 flex items-center gap-1">
              <AlertCircle size={12} /> No se pudo borrar el mensaje. Inténtalo de nuevo.
            </p>
          )}
          {sendError && (
            <p className="text-red-400 text-xs font-bold mb-2 flex items-center gap-1">
              <AlertCircle size={12} /> {sendError}
            </p>
          )}
          <form onSubmit={(e) => { e.preventDefault(); sendTextMessage(newMessage, { clearInput: true }); }} className="flex items-center gap-1.5 sm:gap-2 w-full max-w-full">
            <button type="button" onClick={() => setShowEmojis(!showEmojis)} aria-label="Emojis"
              className={`p-2.5 sm:p-3 rounded-2xl transition-all shrink-0 ${showEmojis ? 'bg-yellow-500/20 text-yellow-400' : 'text-zinc-400 hover:text-white'}`}>
              <Smile size={22} />
            </button>
            <button type="button" onClick={() => fileInputRef.current?.click()} aria-label="Adjuntar foto" disabled={sending}
              className="p-2.5 sm:p-3 rounded-2xl transition-all shrink-0 text-zinc-400 hover:text-white disabled:opacity-30">
              <ImagePlus size={22} />
            </button>
            <input ref={fileInputRef} type="file" accept={PHOTO_ACCEPT} onChange={handlePhotoChange} className="hidden" />
            <input
              type="text"
              value={newMessage}
              maxLength={MESSAGE_LIMIT}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Escribe algo o pulsa un estado rápido..."
              className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 text-white px-4 py-3 sm:py-4 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 font-medium text-sm"
            />
            <button type="submit" disabled={!newMessage.trim() || sending} aria-label="Enviar"
              className="p-2.5 sm:p-3 bg-blue-600 text-white rounded-2xl hover:bg-blue-500 disabled:opacity-30 transition-all shrink-0 active:scale-90">
              <Send size={20} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ChatRoom;
