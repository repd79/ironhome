import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

const ID = 1;
let turn = 0;

/** Aviso del sistema al acabar el descanso, también con la pantalla bloqueada. Solo en Android. */
export async function restAlert(at) {
  if (!Capacitor.isNativePlatform()) return;
  const mine = ++turn;
  try {
    await LocalNotifications.cancel({ notifications: [{ id: ID }] });
    if (!at || at <= Date.now()) return;
    const { display } = await LocalNotifications.requestPermissions();
    if (display !== 'granted' || mine !== turn) return;
    await LocalNotifications.createChannel({ id: 'descanso', name: 'Fin del descanso', importance: 5, visibility: 1, vibration: true });
    if (mine !== turn) return;
    await LocalNotifications.schedule({ notifications: [{ id: ID, channelId: 'descanso', title: 'Descanso terminado', body: 'Toca la siguiente serie.', schedule: { at: new Date(at), allowWhileIdle: true } }] });
  } catch { /* sin permiso: queda el aviso dentro de la app */ }
}
