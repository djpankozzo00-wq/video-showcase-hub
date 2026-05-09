// Coordena as notificações fake para não aparecerem todas ao mesmo tempo.
// Cada notificação fica visível ~4s e exige um intervalo mínimo desde a última.

const MIN_GAP_MS = 12000; // 12s mínimo entre notificações diferentes
let lastShown = 0;

export const canShowFakeNotif = () => Date.now() - lastShown >= MIN_GAP_MS;

export const markFakeNotifShown = () => {
  lastShown = Date.now();
};

export const msUntilNextSlot = () => {
  const diff = MIN_GAP_MS - (Date.now() - lastShown);
  return diff > 0 ? diff : 0;
};
