# DECISIONES.md — Registro Oficial de Decisiones Arquitectónicas
## Sistema Inspecciones ARQ 3D

Este documento registra formalmente las decisiones de diseño, justificaciones técnicas y resoluciones de casos borde adoptadas durante el desarrollo de **Inspecciones ARQ 3D**, proyecto personal e independiente creado por **Ernesto Daniel Rosa Cobo** (con asistencia de IA) que alimenta al sistema SPAP.

---

### 1. Identidad y Mención del INTI
- **Decisión**: El nombre del Instituto Nacional de Tierras (INTI) no aparece en encabezados, títulos de módulos, nombres de manifest ni mensajes genéricos de la interfaz de usuario.
- **Lugares autorizados exclusivos**:
  1. La leyenda de crédito obligatoria: `Inspecciones ARQ 3D– Desarrollado por Ernesto Daniel Rosa Cobo (Diseñado para la gestión/atención de procesos del INTI)`.
  2. El pie formal de la ficha técnica impresa: `Ficha generada por Inspecciones ARQ 3D — Para el Instituto Nacional de Tierras`.
  3. La referencia al sistema destino de los datos: SPAP (Sistema de Procesos Agroproductivos).
- **Razón**: El software es una iniciativa independiente y técnica del autor para apoyar los procesos del instituto, sin adjudicar propiedad o patrocinio previo no oficial.

---

### 2. Fuente de Verdad de la Superficie del Predio
- **Decisión**: La superficie total del predio en hectáreas (con 4 decimales) se calcula automáticamente como la suma de las áreas geodésicas de todos los polígonos trazados en el módulo de mapa (Sección 8). Se visualiza en la Sección 1 (campo 1.20) como solo lectura por defecto.
- **Override de Respaldo**: El ingreso manual está restringido a situaciones excepcionales (como fallas severas de GPS o emergencia técnica), requiere confirmación explícita mediante un modal de advertencia, y queda marcado con el valor `MANUAL_RESPALDO` en la columna `seccion1_superficie_origen`.
- **Sincronización Inversa**: Si el técnico posteriormente traza o edita polígonos en el mapa, el sistema solicita confirmación para sobreescribir el valor manual con el cálculo geométrico exacto.

---

### 3. Excepciones Controladas al Modelo Append-Only en Google Sheets
- **Decisión**: El backend en Google Apps Script opera bajo el principio de estricto *append-only* (cada guardado o corrección inserta una fila nueva completa), con únicamente 3 excepciones de actualización *in-place* sobre celdas específicas:
  1. `urls_fotos` (columna 96) y `timestamp_ultima_actualizacion_fotos` (columna 18): Las fotografías forenses se comprimen y suben de manera asíncrona a Google Drive. Se actualiza la celda concatenando las URLs con `;` para no generar filas huérfanas o duplicadas por cada foto.
  2. `estado_atancha` (col. 13), `fecha_carga_atancha` (col. 14) y `usuario_carga_atancha` (col. 15): Marcar la carga manual en el sistema ATANCHA es un evento administrativo posterior que no altera el contenido técnico de la inspección.
  3. `csv_generado` (col. 16) y `fecha_csv` (col. 17): Registro del estado de exportación local del archivo de coordenadas.

---

### 4. Simplificación de la Clase de Suelo (LTDA — Sección 5.6)
- **Decisión**: La clase de suelo según la Ley de Tierras y Desarrollo Agrario se captura mediante **9 casillas de verificación (checkboxes)** de selección múltiple (`Clase I` a `Clase VIII` + `No determinada`), requiriendo al menos una clase marcada.
- **Justificación**: Agiliza el levantamiento en campo evitando subcampos redundantes de áreas parciales y elimina falsos bloqueos de suma contra la superficie del polígono.
- **Serialización**: Se almacena en la columna 63 (`seccion5_clase_suelo`) como cadena separada por comas (`"Clase III,Clase VI"`).

---

### 5. Detección Automática de Zona UTM (Venezuela)
- **Decisión**: El sistema detecta automáticamente la zona UTM correspondiente según la longitud de los vértices:
  - Zona 18N: entre -78° y -72° (Táchira oeste, Zulia sur/frontera).
  - Zona 19N: entre -72° y -66° (Andes, Llanos occidentales, Centro).
  - Zona 20N: entre -66° y -60° (Oriente, Guayana norte).
  - Zona 21N: entre -60° y -54° (Delta Amacuro, Esequibo).
- **Predios entre dos zonas**: Se adopta la zona UTM del centroide del lote principal para garantizar coherencia en el archivo CSV de ATANCHA sin discontinuidades métricas.

---

### 6. Cuadro de Distribución de Superficie y Control del 100%
- **Decisión**: La Sección 7 no permite ingresar la superficie total; toma directamente el valor de la Sección 1.20. La reserva legal ambiental se establece por defecto en un 10% configurable.
- **Bloqueo Matemático**: Si la suma de las áreas con producción, sin producción, no aprovechable y reserva supera el 100% (o la superficie total del predio), el sistema bloquea el avance y despliega una alerta roja indicando el ajuste necesario.

---

### 7. Formato Oficial del CSV para ATANCHA
- **Decisión**: El archivo se formatea exactamente como:
  ```tsv
  LOTE	PUNTO	ESTE	NORTE
  1	1	697185	1090090
  1	2	697295	1090310
  1	0	697185	1090090
  ```
  Separado por tabulaciones (`\t`), saltos de línea LF Unix (`\n`), coordenadas UTM enteras sin decimales y cierre obligatorio con punto 0 repitiendo las coordenadas del punto 1. El nombre del archivo se normaliza a ASCII con formato `<NOMBRE_Y_CEDULA_DEL_FICHADO>.csv`.

---

### 8. Arquitectura Híbrida de Cámara (Opción A + Opción B)
- **Decisión**: Se implementó una arquitectura híbrida que combina **Opción A** (`<input type="file" accept="image/*" capture="environment" id="input-camara">` + soporte nativo `MediaStore.ACTION_IMAGE_CAPTURE` con `FileProvider` en `MainActivity.kt`) para dispositivos móviles/WebView Android e iOS, junto con **Opción B** (`navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } })`) como modal de cámara web en vivo para navegadores de escritorio.
- **Menú unificado**: Al pulsar cualquier botón de captura (`📸`), se despliega un menú (bottom-sheet en móvil / modal en escritorio) para elegir entre *Tomar foto con la cámara*, *Seleccionar desde la galería* (`origen_foto = "OFICINA"`) o *Cancelar*. Si el permiso de cámara es denegado, se notifica al usuario con un botón directo para subir desde archivo.
- **Justificación**: En móviles y dentro de Android WebView, `MediaStore.ACTION_IMAGE_CAPTURE` aprovecha el hardware fotográfico nativo (autoenfoque, HDR y máxima nitidez sin requerir contexto HTTPS sobre `file:///android_asset/`), mientras que en escritorio `getUserMedia` evita que `capture="environment"` abra únicamente el explorador de archivos del sistema operativo.

---

### 9. Marcadores de Fotos en el Mapa y Clustering
- **Tamaño y estilo exacto**: Cada fotografía georreferenciada se renderiza sobre la capa `capaFotos` con un marcador circular de **`20 × 20 px`** (aprox. 40 % del tamaño del marcador de vértice), fondo azul institucional **`#0D47A1`** en modo claro y **`#1565C0`** en modo oscuro, borde blanco de **`2 px`**, sombra `0 1px 3px rgba(0,0,0,0.4)`, ícono SVG blanco de cámara y **`zIndexOffset: -100`** (strictamente inferior a los vértices de polígonos en `zIndexOffset: 200`).
- **Umbral de clustering**: **`10` fotos** (`UMBRAL_CLUSTERING_FOTOS = 10`). Al superarse 10 fotos en el mapa y con zoom `< 20`, los marcadores cercanos (radio de `36 px` en pantalla) se agrupan en clústeres `📷 N` que se desagrupan progresivamente al hacer zoom o pulsar el clúster.
- **Visibilidad y galería**: El menú `"⋯"` del mapa incluye el toggle `"📷 Mostrar/ocultar fotos en el mapa"` (activo por defecto), complementado con tres accesos visibles a la galería agrupada por lotes: botón flotante de `56 × 56 px` en el mapa, botón `"📸 Ver fotos"` en el panel de lotes y botón `"📸 Ver todas las fotos"` en el resumen de la Sección 8.

---

### 10. Lógica de Colores de Pestañas en 4 Estados Independientes
- **Estados y umbrales**:
  - **Gris (`no_visitada`, `⚪`)**: La sección aún no ha sido abierta (`seccionVisitada[n] === false`). Al crear una ficha nueva, la pestaña 1 inicia abierta (`🟡`) y las pestañas 2–7 inician en gris (`⚪`).
  - **Amarillo (`incompleta`, `🟡`)**: La sección ya fue visitada (`seccionVisitada[n] === true`), no posee errores de formato/rango, pero faltan campos obligatorios por completar.
  - **Verde (`completa`, `✅`)**: La sección fue visitada, no tiene errores y todos sus campos obligatorios están llenos y válidos.
  - **Rojo (`error`, `🔴`)**: Se detecta al menos un error de validación (correo electrónico con formato inválido, cédula/RIF menor a 5 dígitos, meses fuera de `0–11`, sumas de clases de suelo o distribución de superficie `> 100%` del predio, lotes con `< 4` vértices u observaciones `> 1500` caracteres).
- **Regla especial de la Sección 7 (Tab 5 — Sueños y Superficie)**: Permanece en **amarillo (`incompleta`)** con el tooltip *"Debe trazar el polígono en el mapa para completar esta sección."* mientras no exista al menos 1 lote trazado en la Sección 8.
- **Disparadores**: Se recalcula individualmente mediante `actualizarColoresPestanias()` en 5 eventos: cambio de campo (`input`/`change` con debounce de `500 ms`), apertura de pestaña, intento de avance, carga de inspección existente y recuperación de borrador.

---

### 11. Afinamiento de Usabilidad Móvil, Campos Limpios, Altitud GPS y Catálogo de 112 Rubros
- **Gestión de Teclado y Viewport (`100dvh` + Visual Viewport API)**: El WebView Android utiliza `android:windowSoftInputMode="adjustResize"` y `Modifier.imePadding()`, mientras que el formulario usa `height: 100dvh` y escucha `window.visualViewport` (`resize`/`scroll`). Cuando el teclado supera el umbral de `150 px`, se oculta temporalmente la barra inferior y el FAB de cámara, se ajusta el `paddingBottom` del formulario, se hace `scrollIntoView({ block: 'center' })` al campo activo y se muestra una barra compacta (`✓ Listo` / `Siguiente ➔`) justo sobre el teclado.
- **Cero Campos Prellenados y Corrección Numérica**: Todas las listas desplegables (`<select>`), cascada geográfica (`Estado → Municipio → Parroquia`), listas dinámicas y campos numéricos editables inician estrictamente vacíos (`""`). Al enfocar un campo numérico se selecciona su contenido, se admiten comas (`,`) y puntos (`.`), y se suprimen ceros iniciales delante de dígitos para impedir escritura invertida (`01` / `10`).
- **Altitud Promedio sobre el Nivel del Mar (Campo 1.21)**: Campo opcional entero (`-100` a `6000` m s. n. m.) en la Sección 1, alimentado opcionalmente con el promedio de `coords.altitude` de los vértices al cerrar un polígono en el mapa previa confirmación del usuario. Se añade como **columna 101** (`seccion1_altura_promedio_msnm`) al final de la hoja `INSPECCIONES` para preservar íntegros los índices `1–100` existentes.
- **Catálogo de 112 Rubros Vegetales con Búsqueda Insensible a Acentos**: Reemplaza `<datalist>` por un autocompletado desplegable normalizado con NFD (sin distinción de tildes ni mayúsculas) con navegación por teclado (`ArrowUp`/`ArrowDown`/`Enter`) y soporte de texto personalizado.

---

### 12. Preservación de Scroll y Actualizaciones Quirúrgicas del DOM en Cascadas
- **Decisión**: Ninguna selección en listas desplegables (`<select>`), autocompletados ni botones de agregar/eliminar ítems dinámicos vuelve a renderizar el contenedor completo del formulario (`#formulario-container`).
- **Mecanismo**:
  - Se implementó `preservarScroll(fn, elementoFoco)` en `formulario.js`, que captura `window.scrollY` y `#formulario-contenedor.scrollTop` antes de mutar el DOM y los restaura de forma síncrona y en `requestAnimationFrame`, devolviendo el foco al control origen con `focus({ preventScroll: true })`.
  - El manejador global `focusin` excluye explícitamente a los elementos `<select>` para evitar que el navegador desplace la pantalla al abrir o confirmar una opción.
  - Las cascadas dependientes (`Estado → Municipio → Parroquia → Sector`, `Naturaleza → Persona Natural/Red`, `Tipo de Infraestructura → subcampos`, `Rubro → subcampos`, `Especie animal → Propósito`, `Desea transformar → descripción` y las listas dinámicas de Secciones 4 y 6) actualizan únicamente su fragmento específico del DOM (`innerHTML` acotado o `style.display`).

---

### 13. Seguridad Backend, Autenticación en Nube y Diagnóstico de Sincronización (Anexo 3)
- **Diagnóstico de integración con Google Sheets / Drive**:
  1. **Pestañas vacías sin encabezados**: `getSheet(nombre)` solo creaba cabeceras al insertar una pestaña nueva, pero no cuando las 3 pestañas (`INSPECCIONES`, `SEGURIDAD`, `CATALOGOS`) ya habían sido creadas vacías manualmente. Ahora `getSheet()` ejecuta `inicializarCabeceras()` siempre que `sheet.getLastRow() === 0` para cualquiera de las 3 hojas, complementado con `inicializarTodasLasHojas()` y `crearClaveMaestraInicial(...)` en `Codigo.gs`.
  2. **Funciones faltantes en `Codigo.gs`**: `doPost` invocaba `registrarUsuario`, `verificarToken`, `obtenerInspeccion` y `actualizarCatalogo` sin definición, además de carecer de un validador `validarToken(token)` aplicado a todas las mutaciones. Todas fueron implementadas y conectadas.
  3. **Incompatibilidad CORS y token simulado en cliente (`auth.js`)**: Las peticiones `POST` con `Content-Type: application/json` disparan preflight `OPTIONS` rechazado por Google Apps Script `/exec`; además `auth.js` descartaba el token del backend y generaba un `"tok_..."` ficticio sin ofrecer modal de login. Ahora envía `Content-Type: text/plain;charset=utf-8` con `redirect: "follow"`, persiste el token real emitido por `SEGURIDAD` y expone un modal formal de inicio de sesión y recuperación de clave (`APP.abrirModalLogin()` / `APP.abrirModalRecuperarClave()`).
- **Correcciones de seguridad y control de acceso**:
  - Eliminado el bypass `|| datos.clave === "1234"` en `Codigo.gs` (`login()`) y eliminados los usuarios de demostración (`DEMO_USERS`) y `cambiarRolDemo()` sin contraseña del cliente (`auth.js`, `app.js`, `usuarios.js`).
  - `recuperarClave()` genera una contraseña temporal aleatoria de 8 caracteres, actualiza `hash_clave` y `salt` en `SEGURIDAD` e invalida inmediatamente `token_actual`.
  - `guardarInspeccion`, `subirFoto`, `marcarAtancha`, `marcarCsvGenerado`, `listarInspecciones` y `obtenerInspeccion` exigen token válido; el rol `tecnico` queda restringido a inspecciones de sus estados autorizados y de los estados que haya levantado, y solo `clave_maestra` puede registrar correcciones no oficiales (`es_correccion_no_oficial = "SI"`).
- **Prioridad de cola de sincronización y autoguardado**:
  - La cola local (`sync.js`) exige sesión autenticada en la nube (detectando `TOKEN_INVALIDO` / `TOKEN_EXPIRADO`) y procesa las operaciones en orden estricto: 1) `inspeccion`, 2) `foto` (subida a Drive con sello forense y actualización en col. 96 + col. 18), 3) `acciones` administrativas (`marcar_atancha` y `marcar_csv_generado`).
  - El autoguardado local en IndexedDB opera cada `AUTOSAVE_SEGUNDOS = 10` (definido en `config.js`) para evitar pérdida de datos en campo ante cierres inesperados.
- **Ubicación de columna 101 (`seccion1_altura_promedio_msnm`)**: Se mantiene en la última posición (columna 101) en lugar de reordenar columnas intermedias para preservar retrocompatibilidad exacta de índices `1–100` en hojas ya operativas.

