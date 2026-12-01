// utils.js — Utilidades matemáticas, geoespaciales, serialización y validaciones VE

window.UTILS = {
  // UUID v4
  uuidv4() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  },

  shortId(uuid) {
    if (!uuid) return "ARQ-0000";
    return uuid.substring(0, 8).toUpperCase();
  },

  // Formato dd/mm/aaaa
  formatearFechaVE(dateObj = new Date()) {
    const d = String(dateObj.getDate()).padStart(2, '0');
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const y = dateObj.getFullYear();
    return `${d}/${m}/${y}`;
  },

  formatearHoraVE(dateObj = new Date()) {
    const h = String(dateObj.getHours()).padStart(2, '0');
    const min = String(dateObj.getMinutes()).padStart(2, '0');
    const s = String(dateObj.getSeconds()).padStart(2, '0');
    return `${h}:${min}:${s}`;
  },

  formatearFechaHoraVE(isoString) {
    if (!isoString) return "-";
    const dt = new Date(isoString);
    return `${this.formatearFechaVE(dt)} ${this.formatearHoraVE(dt)}`;
  },

  // Conversión Lat/Lon WGS84 a UTM (WGS84)
  latLonToUtm(lat, lon) {
    const a = 6378137.0; // WGS84 semi-major axis
    const f = 1 / 298.257223563;
    const e = Math.sqrt(2 * f - f * f);
    const e2 = e * e;
    const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));

    // Determinar zona UTM (Venezuela 18N a 21N)
    let zone = Math.floor((lon + 180) / 6) + 1;
    if (zone < 18) zone = 18;
    if (zone > 21) zone = 21;

    const lon0 = ((zone - 1) * 6 - 180 + 3) * Math.PI / 180;
    const phi = lat * Math.PI / 180;
    const lambda = lon * Math.PI / 180;

    const N = a / Math.sqrt(1 - e2 * Math.sin(phi) * Math.sin(phi));
    const T = Math.tan(phi) * Math.tan(phi);
    const C = (e2 / (1 - e2)) * Math.cos(phi) * Math.cos(phi);
    const A = Math.cos(phi) * (lambda - lon0);

    const M = a * ((1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 * e2 * e2 / 256) * phi
      - (3 * e2 / 8 + 3 * e2 * e2 / 32 + 45 * e2 * e2 * e2 / 1024) * Math.sin(2 * phi)
      + (15 * e2 * e2 / 256 + 45 * e2 * e2 * e2 / 1024) * Math.sin(4 * phi)
      - (35 * e2 * e2 * e2 / 3072) * Math.sin(6 * phi));

    const k0 = 0.9996;

    const x = k0 * N * (A + (1 - T + C) * A * A * A / 6
      + (5 - 18 * T + T * T + 72 * C - 58 * (e2 / (1 - e2))) * A * A * A * A * A / 120) + 500000.0;

    let y = k0 * (M + N * Math.tan(phi) * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A * A * A * A / 24
      + (61 - 58 * T + T * T + 600 * C - 330 * (e2 / (1 - e2))) * A * A * A * A * A * A / 720));

    if (lat < 0) y += 10000000.0;

    return {
      este: Math.round(x),
      norte: Math.round(y),
      zona: `${zone}N`
    };
  },

  // Conversión inversa UTM (WGS84) a Lat/Lon
  utmToLatLon(este, norte, zonaStr = "19N") {
    const xVal = parseFloat(este);
    const yVal = parseFloat(norte);
    if (!xVal || !yVal || isNaN(xVal) || isNaN(yVal)) return null;

    const zonaMatch = String(zonaStr || "19N").match(/(\d+)/);
    const zone = zonaMatch ? parseInt(zonaMatch[1], 10) : 19;
    const isSouth = String(zonaStr || "").toUpperCase().includes("S");

    const a = 6378137.0;
    const f = 1 / 298.257223563;
    const e = Math.sqrt(2 * f - f * f);
    const e2 = e * e;
    const ep2 = e2 / (1 - e2);
    const k0 = 0.9996;
    const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));

    const x = xVal - 500000.0;
    const y = isSouth ? yVal - 10000000.0 : yVal;

    const M = y / k0;
    const mu = M / (a * (1 - e2 / 4 - (3 * e2 * e2) / 64 - (5 * e2 * e2 * e2) / 256));

    const phi1 = mu
      + ((3 * e1) / 2 - (27 * e1 * e1 * e1) / 32) * Math.sin(2 * mu)
      + ((21 * e1 * e1) / 16 - (55 * e1 * e1 * e1 * e1) / 32) * Math.sin(4 * mu)
      + ((151 * e1 * e1 * e1) / 96) * Math.sin(6 * mu)
      + ((1097 * e1 * e1 * e1 * e1) / 512) * Math.sin(8 * mu);

    const sinPhi1 = Math.sin(phi1);
    const cosPhi1 = Math.cos(phi1);
    const tanPhi1 = Math.tan(phi1);

    const N1 = a / Math.sqrt(1 - e2 * sinPhi1 * sinPhi1);
    const T1 = tanPhi1 * tanPhi1;
    const C1 = ep2 * cosPhi1 * cosPhi1;
    const R1 = (a * (1 - e2)) / Math.pow(1 - e2 * sinPhi1 * sinPhi1, 1.5);
    const D = x / (N1 * k0);

    const latRad = phi1 - ((N1 * tanPhi1) / R1) * (
      (D * D) / 2
      - ((5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * ep2) * Math.pow(D, 4)) / 24
      + ((61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * ep2 - 3 * C1 * C1) * Math.pow(D, 6)) / 720
    );

    const lon0 = ((zone - 1) * 6 - 180 + 3) * (Math.PI / 180);
    const lonRad = lon0 + (
      D
      - ((1 + 2 * T1 + C1) * Math.pow(D, 3)) / 6
      + ((5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * ep2 + 24 * T1 * T1) * Math.pow(D, 5)) / 120
    ) / cosPhi1;

    return {
      lat: latRad * (180 / Math.PI),
      lon: lonRad * (180 / Math.PI)
    };
  },

  // Cálculo geodésico de área en m² y ha
  calcularAreaPoligono(coords) {
    if (!coords || coords.length < 3) return { m2: 0, ha: 0 };

    const rad = Math.PI / 180;
    const R = 6378137.0; // Radio medio de la Tierra
    let area = 0.0;

    if (coords.length > 2) {
      for (let i = 0; i < coords.length; i++) {
        const p1 = coords[i];
        const p2 = coords[(i + 1) % coords.length];
        area += (p2[1] - p1[1]) * rad * (2 + Math.sin(p1[0] * rad) + Math.sin(p2[0] * rad));
      }
      area = Math.abs(area * R * R / 2.0);
    }

    const ha = area / 10000.0;
    return {
      m2: Math.round(area),
      ha: parseFloat(ha.toFixed(window.CONFIG?.DECIMALES_HECTAREAS || 4))
    };
  },

  // Serialización para celdas multivalor en Google Sheets (§2.12)
  // Formato: Tipo:Clave=Valor|Clave=Valor;Tipo:Clave=Valor
  serializar(items) {
    if (!items || !items.length) return "";
    return items.map(item => {
      const { tipo, ...props } = item;
      const propPairs = Object.entries(props)
        .filter(([_, v]) => v !== undefined && v !== null && v !== "")
        .map(([k, v]) => `${k}=${String(v).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/\|/g, '\\|')}`)
        .join("|");
      return propPairs ? `${tipo}:${propPairs}` : `${tipo}`;
    }).join(";");
  },

  // Deserialización inversa
  deserializar(texto) {
    if (!texto) return [];
    return texto.split(/(?<!\\);/).map(bloque => {
      const [tipo, rest] = bloque.split(/:(.*)/s);
      const res = { tipo: tipo || "" };
      if (rest) {
        rest.split(/(?<!\\)\|/).forEach(pair => {
          const [k, v] = pair.split(/=(.*)/s);
          if (k) res[k] = (v || "").replace(/\\;/g, ';').replace(/\\\|/g, '|').replace(/\\\\/g, '\\');
        });
      }
      return res;
    });
  },

  // Sanitización de fórmulas contra inyección en Google Sheets
  sanitizarParaSheet(valor) {
    if (typeof valor === "string" && /^[=+\-@]/.test(valor)) {
      return "'" + valor;
    }
    return valor;
  },

  // Normalización de texto para nombres de archivo ASCII
  limpiarNombreArchivo(texto) {
    if (!texto) return "SIN_NOMBRE";
    return texto
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") // eliminar acentos
      .toUpperCase()
      .replace(/[^A-Z0-9_\-]/g, "_")
      .replace(/_+/g, "_")
      .substring(0, 100);
  }
};
