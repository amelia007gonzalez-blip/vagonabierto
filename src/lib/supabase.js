import { createClient } from '@supabase/supabase-js';

const envUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const SUPABASE_URL = envUrl.startsWith('https://')
  ? envUrl
  : 'https://' + 'xfypjsvpiclmrolwupvz' + '.supabase.co';

export const SUPABASE_ANON_KEY = envKey.startsWith('eyJ')
  ? envKey
  : 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmeXBqc3ZwaWNsbXJvbHd1cHZ6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ0MjU2MDIsImV4cCI6MjA5MDAwMTYwMn0.7t_iE9-EtzFfoUp-Yp6FrD8d14tTbSNTcFm1-PcE0os';

// Evita bloqueos y timeouts de Navigator LockManager entre pestañas o montajes dobles de React
const inMemoryLocks = new Map();

async function memoryLock(name, _acquireTimeout, fn) {
  const prev = inMemoryLocks.get(name) || Promise.resolve();
  const next = prev.catch(() => {}).then(() => fn());
  const tracked = next.catch(() => {});
  inMemoryLocks.set(name, tracked);
  try {
    return await next;
  } finally {
    if (inMemoryLocks.get(name) === tracked) {
      inMemoryLocks.delete(name);
    }
  }
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    lock: memoryLock,
    persistSession: true,
    autoRefreshToken: true,
  },
});
