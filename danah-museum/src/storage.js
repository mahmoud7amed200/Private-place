/**
 * Local persistence for Danah's Museum:
 * - Text/metadata stored in localStorage
 * - Uploaded photos & videos stored as Blobs in IndexedDB (survives refreshes!)
 */

const CONFIG_KEY = 'danah_museum_config_v3';
const DB_NAME = 'danah_museum_media_v2';
const STORE_NAME = 'media';

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function loadConfig(defaultConfig) {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (!raw) return defaultConfig;
    const parsed = JSON.parse(raw);
    return {
      ...defaultConfig,
      ...parsed,
      dates: {
        ...defaultConfig.dates,
        ...(parsed.dates || {}),
      },
      finale: {
        ...defaultConfig.finale,
        ...(parsed.finale || {}),
      },
      exhibits: defaultConfig.exhibits.map((def) => {
        const saved = (parsed.exhibits || []).find((e) => e.id === def.id);
        return saved ? { ...def, ...saved } : def;
      }),
    };
  } catch {
    return defaultConfig;
  }
}

export function saveConfig(config) {
  try {
    // Strip transient blob object URLs before saving JSON
    const serializable = {
      ...config,
      exhibits: config.exhibits.map((ex) => ({
        ...ex,
        mediaSrc: ex.mediaSrc && ex.mediaSrc.startsWith('blob:') ? null : ex.mediaSrc,
      })),
    };
    localStorage.setItem(CONFIG_KEY, JSON.stringify(serializable));
  } catch (err) {
    console.warn('Could not save config to localStorage:', err);
  }
}

export async function saveMediaBlob(exhibitId, file) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(
      { blob: file, mime: file.type, name: file.name },
      exhibitId
    );
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadMediaBlob(exhibitId) {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(exhibitId);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function deleteMediaBlob(exhibitId) {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(exhibitId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    return;
  }
}

export async function clearAllStorage() {
  localStorage.removeItem(CONFIG_KEY);
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    return;
  }
}
