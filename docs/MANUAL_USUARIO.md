# MANUAL DE USUARIO OFICIAL — INSPECCIONES ARQ 3D
**Desarrollado por Ernesto Daniel Rosa Cobo**
*(Diseñado para la gestión/atención de procesos del INTI)*

---

# PARTE 1: MANUAL DEL TÉCNICO DE CAMPO
*Guía rápida, dinámica y sin complicaciones para usar la aplicación en campo*

### 🎯 ¿Qué es esta aplicación y para qué sirve?
Inspecciones ARQ 3D es tu herramienta de trabajo en campo. Sirve para:
- ✅ Registrar la Ficha de Caracterización del Sujeto Inspeccionado (SPAP) completa.
- ✅ Trazar el mapa del predio con sus lotes (sin necesidad de internet).
- ✅ Tomar fotos con sello de fecha, hora y coordenadas (constancia forense real de lo observado).
- ✅ Guardar todo automáticamente aunque el teléfono se apague.
- ✅ Sincronizar con la nube cuando recuperes señal.
- ✅ Generar el CSV de coordenadas que se carga después en ATANCHA.

### 🚦 Checklist antes de salir a campo
1. Conexión a internet para abrir la app la primera vez y descargar los mapas del estado.
2. Batería cargada al 100% (o llevar power bank).
3. GPS activado en el teléfono.
4. Mapas offline descargados del estado donde vas a trabajar.
5. Catálogos actualizados y PIN de acceso memorizado (4 dígitos).

### 🔐 Paso 1: Ingreso y Configuración de PIN
- Abre Inspecciones ARQ 3D en tu dispositivo.
- Ingresa correo y contraseña la primera vez con conexión.
- Configura tu PIN de 4 dígitos. A partir de ese momento, el acceso en campo es instantáneo con tu PIN sin requerir contraseña ni internet.
- 5 fallos bloquean por 30 segundos; 15 fallos borran la sesión por seguridad.

### 🗺️ Paso 2: Trazado del Mapa y Lotes (Fuente de Verdad)
- En la **Sección 8**, pulsa "Abrir Mapa a Pantalla Completa".
- **Modo Manual**: Toca la pantalla satelital en cada esquina del lote. Mínimo 4 vértices para cerrar.
- **GPS Satelital**: Toca "Iniciar Seguimiento GPS" y camina por el perímetro del lote. La app registra puntos automáticamente cada 5 metros con precisión ≤20 m.
- Al cerrar el polígono, la app calcula las hectáreas (4 decimales) y los metros cuadrados (enteros) y pregunta:
  `¿Desea marcar otro lote dentro de este mismo predio?`
- La suma de hectáreas alimenta automáticamente la **Sección 1.20** y la **Sección 7**.

### 📸 Paso 3: Fotografía Forense
- Pulsa "Tomar Foto" asociándola a un lote.
- La app comprime la foto a menos de 300 KB y le estampa en la esquina inferior izquierda:
  - Sistema: Inspecciones ARQ 3D
  - Fecha y hora exactas
  - Coordenadas UTM con zona (ej. Zona 19N: E 697185 / N 1090090)
  - Lote e ID corto de la inspección.

### 📄 Paso 4: Descarga del CSV para ATANCHA
- En el mapa o al finalizar la ficha, pulsa "Descargar CSV".
- Se descarga el archivo `<NOMBRE_Y_CEDULA_DEL_FICHADO>.csv` en la carpeta Descargas.
- Estructura con tabulaciones y punto 0 de cierre para carga directa en ATANCHA.

---

# PARTE 2: MANUAL DEL USUARIO INSTITUCIONAL (PANEL WEB)
*Guía rápida para el uso del Panel Web Institucional en Oficina y Tablets*

### 🎯 ¿Qué es el Panel Web y quién lo usa?
El Panel Web Institucional permite al personal institucional y de oficina:
- 📥 Recibir y consultar las inspecciones sincronizadas desde campo.
- 📝 Transcribir fichas cuando el productor acuda presencialmente.
- 🔍 Buscar sujetos por cédula con filtro de estado (alcance nacional).
- 🗺️ Consultar el mapa general con todos los polígonos del país.
- 🖨️ Imprimir la ficha de caracterización en formato limpio (ahorro estricto de papel).
- 📄 Descargar el CSV de coordenadas para carga manual en ATANCHA.
- ✅ Marcar manualmente cuándo una inspección fue cargada a ATANCHA (con fecha, usuario y folio).
- 👥 Gestionar usuarios y autorizaciones de estados (solo Clave Maestra).
- 🔴 Supervisar correcciones no oficiales con trazabilidad estricta.

### 🖨️ Impresión Oficial y Ahorro de Papel
1. Abre la ficha desde el listado pulsando 👁️ **Ver Ficha**.
2. Pulsa **🖨️ Imprimir Ficha**.
3. El documento se genera automáticamente en formato A4 con encabezado textual oficial (sin logotipos pesados), tipografía serif económica de 10.5 pt, secciones en tablas ordenadas, mapa estático de lotes y pie formal con líneas físicas para la firma manuscrita del productor y del técnico.

### ✅ Marcado de Carga en ATANCHA
- Debido a que la carga a ATANCHA se realiza de forma manual en el sistema oficial, el personal institucional debe marcar la inspección tras cargar el archivo.
- Pulsa el botón verde **✅** en la tabla o visor, ingresa el folio o referencia opcional y confirma la casilla.
- El sistema registra la fecha, hora exacta y el usuario que efectuó la carga.
