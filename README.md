# Inspecciones ARQ 3D

**Desarrollado por Ernesto Daniel Rosa Cobo (con asistencia de IA)**  
*Diseñado para la gestión y atención de procesos del INTI — Alimenta al sistema SPAP*

---

## 📌 Descripción General
**Inspecciones ARQ 3D** es una plataforma integral orientada a la recolección georreferenciada en campo de la Ficha de Caracterización del Sujeto Inspeccionado (SPAP), la georreferenciación de lotes con cálculo de hectáreas (4 decimales), la captura fotográfica con sello forense automático, la exportación de coordenadas en el formato exigido por ATANCHA y la administración institucional de expedientes con sincronización *append-only* en Google Sheets y Google Drive.

> [!NOTE]
> **Identidad del Proyecto**: Proyecto personal e independiente creado por el autor. No fue solicitado por el Instituto Nacional de Tierras (INTI) ni cuenta con encargo oficial previo. Alimenta al sistema SPAP (creado en Excel por el propio autor). El nombre "INTI" aparece exclusivamente en el crédito obligatorio, en el pie de la ficha impresa para los expedientes del instituto, y en referencias al destino de los datos.

---

## 🏗️ Arquitectura del Sistema

El proyecto está compuesto por tres piezas coordinadas:

1. **Aplicación Móvil de Campo (PWA Offline / Android)**:
   - Formulario estructurado de 9 secciones de la Ficha SPAP.
   - Cálculo automático de la superficie total en hectáreas a partir de los polígonos del mapa (con override de respaldo).
   - Trazado dual de lotes: manual táctil sobre ortofoto satelital o por seguimiento GPS continuo (filtro 5m, precisión ≤20m).
   - Cámara forense con compresión Canvas a menos de 300 KB y estampado inalterable de fecha, hora, UTM con zona, lote e ID.
   - Generación y descarga local del archivo CSV tabulado para ATANCHA (`<NOMBRE_Y_CEDULA_DEL_FICHADO>.csv`).
   - Almacenamiento local instantáneo y resiliente a apagones en IndexedDB (`arq3d_db`).
   - Sincronización en cola FIFO en segundo plano al recuperar conectividad.

2. **Panel Web Institucional (Oficina / Tablet / Escritorio)**:
   - Dashboard con métricas y contadores de inspecciones en tiempo real.
   - Buscador de sujetos por cédula con filtro de estado (con alcance nacional o por estados autorizados).
   - Transcripción directa de fichas presenciales con carga manual de coordenadas UTM.
   - Visor de Ficha Oficial imprimible optimizado para ahorro estricto de papel (`@media print` A4, blanco y negro, sin logotipos pesados, con firmas físicas).
   - Control de exportación de CSV y marcado manual de carga en ATANCHA con fecha, usuario y folio.
   - Módulo de gestión de usuarios, roles y autorizaciones manuales de estados (exclusivo para Clave Maestra).

3. **Backend Serverless (Google Apps Script V8)**:
   - `Codigo.gs`: Enrutador REST `doPost` y `doGet` con 12 acciones implementadas.
   - Base de datos central en Google Sheets (`INSPECCIONES_ARQ3D_BD`) con esquema de 100 columnas.
   - Carpetas dinámicas en Google Drive (`/FOTOS_INSPECCIONES/<AAAA>/<MM_Mes>/<id_inspeccion>/`).
   - Seguridad con SHA-256 + salt y sanitización de celdas contra inyección de fórmulas (`'`, `=`, `+`, `-`, `@`).

---

## 🚀 Guía de Despliegue e Instalación

### 1. Despliegue del Backend en Google Apps Script
1. Ingrese a [Google Apps Script](https://script.google.com/) con la cuenta del backend (`intiinspecciones@gmail.com`).
2. Cree un nuevo proyecto llamado `ARQUIDEC_3D_Backend`.
3. Copie el contenido de `backend/Codigo.gs` en el editor.
4. En la configuración del proyecto, active "Mostrar el archivo de manifiesto appsscript.json" y reemplace su contenido con `backend/appsscript.json`.
5. En *Propiedades del Script*, configure:
   - `SHEET_ID`: `1YhQreP_nFV7ERguaXKk5vw0Ozh6zQ3nkuXJKF2MpUIg`
   - `DRIVE_FOLDER_ID`: `1l-g3q6lH2pJ8SBG4WuoCVTPs7yRvsa2q`
6. Haga clic en **Implementar > Nueva implementación**:
   - Tipo: *Aplicación web*.
   - Ejecutar como: *Yo*.
   - Quién tiene acceso: *Cualquier persona*.
7. Copie la URL generada (`API_URL`) y péguela en `config.js`.

### 2. Despliegue de la PWA y Panel Web
- Puede alojar la carpeta raíz o la carpeta `web/` en **Firebase Hosting**, **GitHub Pages** o cualquier servidor HTTPS.
- El archivo `sw.js` se encargará de precachear el shell de la aplicación, catálogos y teselas cartográficas para funcionamiento 100% offline.

### 3. Ejecución en Android
- El proyecto ya está compilado y empaquetado para Android (`app/build.gradle.kts` y `MainActivity.kt`), alojando la suite completa en `assets/web/` con soporte de geolocalización, cámara y almacenamiento seguro.
- Para generar el APK o AAB, use las opciones de compilación estándar de Gradle.

---

## 🔑 Credenciales de Demostración Iniciales

| Perfil | Correo | Clave | PIN | Rol | Alcance |
|--------|--------|-------|-----|-----|---------|
| Clave Maestra | `ernesto@arq3d.com` | `1234` | `1234` | `clave_maestra` | Supervisión nacional completa + Gestión de usuarios |
| Técnico de Campo | `tecnico@arq3d.com` | `1234` | `1234` | `tecnico` | Táchira, Mérida (+ Zulia manual) |
| Institucional | `institucional@arq3d.com` | `1234` | `1234` | `institucional` | Nacional (Solo lectura + Marcado ATANCHA) |

---

## 📄 Crédito Obligatorio
`Inspecciones ARQ 3D– Desarrollado por Ernesto Daniel Rosa Cobo (Diseñado para la gestión/atención de procesos del INTI)`
