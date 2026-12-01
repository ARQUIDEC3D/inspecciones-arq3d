// db.js — Capa de persistencia local IndexedDB para Inspecciones ARQ 3D
// Base de datos: arq3d_db (8 almacenes según especificación oficial)

const DB_NAME = "arq3d_db";
const DB_VERSION = 1;

class Arq3dDB {
  constructor() {
    this.db = null;
    this.initPromise = null;
  }

  async init() {
    if (this.initPromise) return this.initPromise;

    this.initPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);

      req.onupgradeneeded = (e) => {
        const db = e.target.result;

        // 1. inspecciones
        if (!db.objectStoreNames.contains("inspecciones")) {
          const store = db.createObjectStore("inspecciones", { keyPath: "id_inspeccion" });
          store.createIndex("correo_creador", "correo_creador", { unique: false });
          store.createIndex("estado", "estado", { unique: false });
          store.createIndex("estado_sync", "estado_sync", { unique: false });
        }

        // 2. lotes
        if (!db.objectStoreNames.contains("lotes")) {
          const store = db.createObjectStore("lotes", { keyPath: "id_lote" });
          store.createIndex("id_inspeccion", "id_inspeccion", { unique: false });
        }

        // 3. fotos
        if (!db.objectStoreNames.contains("fotos")) {
          const store = db.createObjectStore("fotos", { keyPath: "id_foto" });
          store.createIndex("id_inspeccion", "id_inspeccion", { unique: false });
          store.createIndex("id_lote", "id_lote", { unique: false });
        }

        // 4. usuarios_cache
        if (!db.objectStoreNames.contains("usuarios_cache")) {
          db.createObjectStore("usuarios_cache", { keyPath: "correo" });
        }

        // 5. catalogos
        if (!db.objectStoreNames.contains("catalogos")) {
          db.createObjectStore("catalogos", { keyPath: "clave" });
        }

        // 6. cola_sync
        if (!db.objectStoreNames.contains("cola_sync")) {
          const store = db.createObjectStore("cola_sync", { keyPath: "id_item" });
          store.createIndex("fecha_encolado", "fecha_encolado", { unique: false });
          store.createIndex("estado", "estado", { unique: false });
        }

        // 7. log_sync
        if (!db.objectStoreNames.contains("log_sync")) {
          const store = db.createObjectStore("log_sync", { keyPath: "id_log" });
          store.createIndex("timestamp", "timestamp", { unique: false });
        }

        // 8. config_local
        if (!db.objectStoreNames.contains("config_local")) {
          db.createObjectStore("config_local", { keyPath: "clave" });
        }
      };

      req.onsuccess = (e) => {
        this.db = e.target.result;
        resolve(this.db);
      };

      req.onerror = (e) => {
        console.error("Error abriendo IndexedDB arq3d_db:", e.target.error);
        reject(e.target.error);
      };
    });

    return this.initPromise;
  }

  async getStore(storeName, mode = "readonly") {
    await this.init();
    const tx = this.db.transaction(storeName, mode);
    return tx.objectStore(storeName);
  }

  // Métodos genéricos
  async get(storeName, key) {
    const store = await this.getStore(storeName, "readonly");
    return new Promise((res, rej) => {
      const req = store.get(key);
      req.onsuccess = () => res(req.result);
      req.onerror = () => rej(req.error);
    });
  }

  async getAll(storeName) {
    const store = await this.getStore(storeName, "readonly");
    return new Promise((res, rej) => {
      const req = store.getAll();
      req.onsuccess = () => res(req.result || []);
      req.onerror = () => rej(req.error);
    });
  }

  async put(storeName, value) {
    const store = await this.getStore(storeName, "readwrite");
    return new Promise((res, rej) => {
      const req = store.put(value);
      req.onsuccess = () => res(req.result);
      req.onerror = () => rej(req.error);
    });
  }

  async delete(storeName, key) {
    const store = await this.getStore(storeName, "readwrite");
    return new Promise((res, rej) => {
      const req = store.delete(key);
      req.onsuccess = () => res(true);
      req.onerror = () => rej(req.error);
    });
  }

  // Operaciones específicas de inspección
  async guardarInspeccionCompleta(inspeccion, lotes = [], fotos = []) {
    await this.init();
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(["inspecciones", "lotes", "fotos", "cola_sync"], "readwrite");
      
      tx.oncomplete = () => resolve(true);
      tx.onerror = (e) => reject(e.target.error);

      // Guardar inspección
      tx.objectStore("inspecciones").put(inspeccion);

      // Guardar lotes vinculados al id_inspeccion
      const lotesStore = tx.objectStore("lotes");
      (lotes || []).forEach((lote, idx) => {
        const loteConId = {
          ...lote,
          id_lote: lote.id_lote || `${inspeccion.id_inspeccion}_lote_${idx + 1}`,
          id_inspeccion: inspeccion.id_inspeccion
        };
        lotesStore.put(loteConId);
      });

      // Guardar fotos vinculadas al id_inspeccion
      const fotosStore = tx.objectStore("fotos");
      const colaStore = tx.objectStore("cola_sync");
      const nowIso = new Date().toISOString();

      const debeEncolar = inspeccion.estado_sync === "guardada_local" || inspeccion.estado_sync === "en_cola";

      (fotos || []).forEach(foto => {
        const fotoConId = { ...foto, id_inspeccion: inspeccion.id_inspeccion };
        fotosStore.put(fotoConId);

        if (debeEncolar && !fotoConId.sincronizada && (fotoConId.contenido_base64 || fotoConId.dataUrl)) {
          colaStore.put({
            id_item: "foto_" + fotoConId.id_foto,
            tipo: "foto",
            id_referencia: fotoConId.id_foto,
            id_inspeccion: inspeccion.id_inspeccion,
            payload: {
              id_inspeccion: inspeccion.id_inspeccion,
              id_foto: fotoConId.id_foto,
              contenido_base64: fotoConId.contenido_base64 || fotoConId.dataUrl
            },
            timestamp_inspeccion: inspeccion.timestamp_inspeccion,
            fecha_encolado: new Date(Date.now() + 50).toISOString(), // Encolar después de la inspección (FIFO)
            estado: "pendiente",
            intentos: 0,
            ultimo_error: null
          });
        }
      });

      // Encolar inspección en cola_sync si está pendiente de sincronizar
      if (inspeccion.estado_sync === "guardada_local" || inspeccion.estado_sync === "en_cola") {
        colaStore.put({
          id_item: "item_" + inspeccion.id_inspeccion,
          tipo: "inspeccion",
          id_referencia: inspeccion.id_inspeccion,
          payload: { inspeccion, lotes },
          timestamp_inspeccion: inspeccion.timestamp_inspeccion,
          fecha_encolado: nowIso,
          estado: "pendiente",
          intentos: 0,
          ultimo_error: null
        });
      }
    });
  }
}

window.DB = new Arq3dDB();
