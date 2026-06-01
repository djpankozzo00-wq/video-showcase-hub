// Coordena as notificações fake para não aparecerem todas ao mesmo tempo.
// Reserva slots futuros para evitar que múltiplas notificações disparem juntas
// após o intervalo mínimo expirar.

const MIN_GAP_MS = 12000; // 12s mínimo entre notificações diferentes
let nextAvailable = 0;

export const canShowFakeNotif = () => Date.now() >= nextAvailable;

export const markFakeNotifShown = () => {
  nextAvailable = Date.now() + MIN_GAP_MS;
};

// Reserva o próximo slot livre e devolve quantos ms faltam até ele.
// Use quando precisar reagendar uma notificação que não pôde aparecer agora.
export const reserveNextSlot = () => {
  const now = Date.now();
  const target = Math.max(nextAvailable, now);
  const wait = target - now;
  nextAvailable = target + MIN_GAP_MS;
  return wait;
};

export const msUntilNextSlot = () => {
  const diff = nextAvailable - Date.now();
  return diff > 0 ? diff : 0;
};
