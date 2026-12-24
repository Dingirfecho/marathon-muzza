// What the phone does better than the web view. The web app finds it as self.muzzaNative; on the site it does not exist.
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Geolocation } from '@capacitor/geolocation';
import { Share } from '@capacitor/share';

const base64 = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = () => no(r.error); r.readAsDataURL(blob); });

self.muzzaNative = {
  platform: Capacitor.getPlatform(),
  /** The share sheet: from there a file can be saved, sent or opened in another app. */
  async saveFile(filename, blob) {
    const { uri } = await Filesystem.writeFile({ path: filename, data: await base64(blob), directory: Directory.Cache });
    try { await Share.share({ files: [uri], dialogTitle: filename }); } catch (e) { if (!/cancel|abort|dismiss/i.test(e?.message || '')) throw e; }
  },
  async shareLink(title, url) { try { await Share.share({ title, url, dialogTitle: title }); } catch (e) { if (!/cancel|abort|dismiss/i.test(e?.message || '')) throw e; } },
  /** Fails with 'denied' or 'failed'. */
  async locate(fresh) {
    let state;
    try { state = await Geolocation.checkPermissions(); if (state.location !== 'granted' && state.coarseLocation !== 'granted') state = await Geolocation.requestPermissions(); } catch { throw new Error('failed'); } // the location services of the phone are off
    if (state.location !== 'granted' && state.coarseLocation !== 'granted') throw new Error('denied');
    try { const { coords } = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 20000, maximumAge: fresh ? 0 : 30000 }); return coords; } catch { throw new Error('failed'); }
  },
  /** From Android 17 the exact position is given only when the person presses a button drawn by the system. */
  async locationButton() {
    if (Capacitor.getPlatform() !== 'android' || (await Geolocation.getLocationButtonState()).state !== 'system') return null;
    const element = document.createElement('os-location-button');
    element.setAttribute('timeout', '20000');
    const position = new Promise((ok, no) => {
      element.addEventListener('location-position', (e) => ok(e.detail.coords));
      element.addEventListener('location-grant', (e) => { if (!e.detail.granted) no(new Error('denied')); });
      element.addEventListener('location-error', () => no(new Error('failed')));
    });
    position.catch(() => {}); // the window may be closed by then
    return { element, position };
  },
  /** The back button of Android. back() says whether it closed something. */
  onBack(back) { App.addListener('backButton', () => { if (!back()) App.minimizeApp(); }); },
};
