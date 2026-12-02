import { SEVERITY_LEVELS } from './chatConfig';

export const INCIDENT_COLUMNS = 'id, line_id, zone, severity, description, user_name, created_at';

export const severityStyle = {
  high: 'bg-red-500/10 border-red-500/30 text-red-400',
  medium: 'bg-orange-500/10 border-orange-500/30 text-orange-400',
  low: 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400',
};

export const severityLabel = Object.fromEntries(SEVERITY_LEVELS.map(s => [s.value, s.label]));

export const timeAgo = (iso) => {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return 'ahora mismo';
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;
  return new Date(iso).toLocaleDateString([], { day: '2-digit', month: '2-digit' });
};
