# ESQUEMA_DATOS.md — Diccionario de Datos y Especificación de Hojas
## Sistema Inspecciones ARQ 3D

Este documento detalla la estructura exacta de las hojas de Google Sheets (`INSPECCIONES_ARQ3D_BD`), los almacenes IndexedDB (`arq3d_db`) y las reglas de serialización para campos multivalor.

---

### 1. Pestaña INSPECCIONES (101 Columnas)

| # | Columna | Tipo | Obligatorio | Descripción |
|---|---------|------|-------------|-------------|
| 1 | `id_inspeccion` | UUID v4 | Sí | Identificador único de la inspección |
| 2 | `id_inspeccion_original` | UUID v4 | No | Referencia al original si es corrección |
| 3 | `numero_correccion` | Entero | Sí | 0 = original, 1 = 1.ª corrección, etc. |
| 4 | `es_correccion` | SI / NO | Sí | Indica si la fila es una modificación |
| 5 | `es_correccion_no_oficial` | SI / NO | Sí | SI si fue editada por Clave Maestra |
| 6 | `correo_creador` | Email | Sí | Técnico que levantó la inspección |
| 7 | `correo_editor` | Email | Sí | Usuario que generó esta fila |
| 8 | `motivo_correccion` | Texto | Cond. | Obligatorio si es corrección no oficial |
| 9 | `estado` | Texto | Sí | Estado de Venezuela (alimenta visibilidad) |
| 10 | `timestamp_inspeccion` | ISO 8601 | Sí | Fecha/hora original generada en campo |
| 11 | `fecha_correccion` | ISO 8601 | Sí | Fecha/hora de creación de esta fila |
| 12 | `version_app` | Texto | Sí | Versión de la app (1.0.0) |
| 13 | `estado_atancha` | SI / NO | Sí | Marca de carga manual en ATANCHA |
| 14 | `fecha_carga_atancha` | ISO 8601 | No | Fecha/hora de la marca de ATANCHA |
| 15 | `usuario_carga_atancha` | Email | No | Usuario institucional que marcó carga |
| 16 | `csv_generado` | SI / NO | Sí | SI si fue descargado al menos una vez |
| 17 | `fecha_csv` | ISO 8601 | No | Fecha/hora de última descarga CSV |
| 18 | `timestamp_ultima_actualizacion_fotos` | ISO 8601 | No | Auditoría de actualización in-place de fotos |
| 19 | `seccion1_naturaleza` | Texto | Sí | NATURAL / JURÍDICA / RED |
| 20 | `seccion1_tipo_sujeto` | Texto | Sí | Catálogo de sujetos productivos |
| 21 | `seccion1_tipo_sujeto_otro` | Texto | No | Especificación si eligió "Otro" |
| 22 | `seccion1_nombre_apellidos` | Texto | Sí | Nombre o Razón Social (máx 120 car.) |
| 23 | `seccion1_fecha_nacimiento` | Fecha | No | dd/mm/aaaa |
| 24 | `seccion1_edad` | Entero | Calc. | Calculado desde fecha de nacimiento (0-120) |
| 25 | `seccion1_genero` | Texto | No | M / F (oculto en JURÍDICA) |
| 26 | `seccion1_cedula_rif` | Texto | Sí | Máscara VE (V-, E-, J-, G-) |
| 27 | `seccion1_telefonos` | Texto | Sí | Formato +58 4XX-XXXXXXX |
| 28 | `seccion1_correo` | Email | Sí | Correo electrónico del productor |
| 29 | `seccion1_direccion` | Texto | Sí | Dirección de habitación del sujeto |
| 30 | `seccion1_estado` | Texto | Sí | Estado de Venezuela (cascada geográfica) |
| 31 | `seccion1_municipio` | Texto | Sí | Municipio del estado |
| 32 | `seccion1_parroquia` | Texto | Sí | Parroquia del municipio |
| 33 | `seccion1_sector` | Texto | Sí | Sector o caserío |
| 34 | `seccion1_comuna` | Texto | No | Nombre de comuna o circuito comunal |
| 35 | `seccion1_consejo_comunal` | Texto | No | Nombre del consejo comunal |
| 36 | `seccion1_consejo_campesino` | Texto | No | Nombre del consejo campesino |
| 37 | `seccion1_tiempo_ocupacion_anios` | Entero | Sí | Años de ocupación (0-100) |
| 38 | `seccion1_tiempo_ocupacion_meses` | Entero | Sí | Meses de ocupación (0-11) |
| 39 | `seccion1_superficie_predio_ha` | Numérico | Sí | Hectáreas con 4 decimales (auto desde mapa) |
| 40 | `seccion1_superficie_origen` | Texto | Sí | CALCULADA_MAPA / MANUAL_RESPALDO |
| 41 | `seccion1_red_nombre` | Texto | No | Nombre de la red (si Naturaleza = RED) |
| 42 | `seccion1_red_tipo` | Texto | No | Tipo de red (Comunal, Productiva, etc.) |
| 43 | `seccion2_nombre_predio` | Texto | Sí | Nombre del predio o finca |
| 44 | `seccion2_lindero_norte` | Texto | Sí | Referencia física lindero norte |
| 45 | `seccion2_lindero_sur` | Texto | Sí | Referencia física lindero sur |
| 46 | `seccion2_lindero_este` | Texto | Sí | Referencia física lindero este |
| 47 | `seccion2_lindero_oeste` | Texto | Sí | Referencia física lindero oeste |
| 48 | `seccion3_organizacion_social` | Texto | No | Organizaciones separadas por coma |
| 49 | `seccion3_organizacion_social_otro` | Texto | No | Texto libre si eligió "Otro" |
| 50 | `seccion3_tipo_tenencia` | Texto | Sí | Carta Agraria, Adjudicación, etc. |
| 51 | `seccion3_tipo_tenencia_otro` | Texto | No | Texto libre si eligió "Otro" |
| 52 | `seccion3_fortalezas` | Texto | No | Fortalezas productivas separadas por coma |
| 53 | `seccion3_fortalezas_otro` | Texto | No | Texto libre si eligió "Otro" |
| 54 | `seccion3_potencialidades` | Texto | No | Potencialidades del entorno |
| 55 | `seccion4_infraestructuras` | Serializado | No | Sub-bloque 4.1 serializado |
| 56 | `seccion4_riegos` | Serializado | No | Sub-bloque 4.2 métodos de riego |
| 57 | `seccion4_maquinaria` | Serializado | No | Sub-bloque 4.3 maquinaria y equipos |
| 58 | `seccion5_relieve` | Texto | No | Opciones múltiples separadas por coma |
| 59 | `seccion5_pendiente` | Texto | No | Rangos de pendiente separados por coma |
| 60 | `seccion5_vialidad` | Serializado | No | Sub-bloque 5.3 vialidad y camineras |
| 61 | `seccion5_cuerpos_agua` | Serializado | No | Sub-bloque 5.4 cuerpos de agua |
| 62 | `seccion5_vegetacion` | Serializado | No | Sub-bloque 5.5 vegetación (LTDA) |
| 63 | `seccion5_clase_suelo` | Texto | Sí | Clases de suelo LTDA seleccionadas separadas por coma (`Clase III,Clase VI`) |
| 64 | `seccion6_tecnica` | Texto | Sí | Manejo: Convencional, Orgánico, Mixto |
| 65 | `seccion6_sistema` | Texto | Sí | Sistema: Intensivo, Extensivo, etc. |
| 66 | `seccion6_rubros_vegetales` | Serializado | No | Filas dinámicas de rubros vegetales |
| 67 | `seccion6_produccion_animal` | Serializado | No | Filas dinámicas de semovientes y pastos |
| 68 | `seccion7_vision_5anios` | Texto | Sí | Visión prospectiva del productor (800 car.) |
| 69 | `seccion7_rubro_principal` | Texto | No | Rubro a consolidar |
| 70 | `seccion7_animal_incorporar` | Texto | No | Especie animal deseada |
| 71 | `seccion7_desea_transformar` | SI / NO | Sí | Intención de procesar producción |
| 72 | `seccion7_descripcion_transformacion` | Texto | No | Detalle del procesamiento (300 car.) |
| 73 | `seccion7_modalidad_trabajo` | Texto | No | Conuquera, Campesina, etc. |
| 74 | `seccion7_modalidad_otro` | Texto | No | Detalle si eligió "Otro" |
| 75 | `seccion7_empleos_esperados` | Entero | No | Cantidad de empleos proyectados |
| 76 | `seccion7_limitaciones` | Texto | No | Principales limitaciones descritas |
| 77 | `seccion7_superficie_con_produccion_ha` | Numérico | Auto | Suma de ha agrícolas y pastos (4 dec.) |
| 78 | `seccion7_superficie_con_produccion_pct` | Numérico | Auto | % respecto a superficie total |
| 79 | `seccion7_superficie_sin_produccion_ha` | Numérico | Auto | Área aprovechable en descanso |
| 80 | `seccion7_superficie_sin_produccion_pct` | Numérico | Auto | % área sin producción |
| 81 | `seccion7_superficie_subtotal_ha` | Numérico | Auto | Con producción + Sin producción |
| 82 | `seccion7_superficie_subtotal_pct` | Numérico | Auto | % subtotal aprovechable |
| 83 | `seccion7_superficie_no_aprovechable_ha` | Numérico | Sí | Desniveles, rocoso, lagunas |
| 84 | `seccion7_superficie_no_aprovechable_pct` | Numérico | Auto | % no aprovechable |
| 85 | `seccion7_superficie_reserva_ha` | Numérico | Auto | Reserva legal ambiental (10% default) |
| 86 | `seccion7_superficie_reserva_pct` | Numérico | Auto | % de reserva legal |
| 87 | `seccion7_superficie_total_ha` | Numérico | Auto | Total del predio (coincide con 1.20) |
| 88 | `seccion7_superficie_total_pct` | Numérico | Auto | Exactamente 100.00 % |
| 89 | `seccion8_lotes_cantidad` | Entero | Auto | Cantidad de lotes georreferenciados |
| 90 | `seccion8_geometria_geojson` | JSON | Sí | FeatureCollection con geometrías de lotes |
| 91 | `seccion8_utm_zona_principal` | Texto | Auto | Zona UTM del predio (18N, 19N, 20N, 21N) |
| 92 | `seccion8_utm_centro_este` | Entero | Auto | Coordenada Este del centroide |
| 93 | `seccion8_utm_centro_norte` | Entero | Auto | Coordenada Norte del centroide |
| 94 | `csv_coordenadas_contenido` | Texto largo| Sí | Contenido completo del CSV para ATANCHA |
| 95 | `nombre_archivo_csv` | Texto | Sí | `<NOMBRE_Y_CEDULA_DEL_FICHADO>.csv` |
| 96 | `urls_fotos` | Texto largo| No | URLs de fotos en Drive separadas por `;` |
| 97 | `seccion9_observaciones` | Texto | No | Observaciones libres (máx. 1500 caracteres) |
| 98 | `timestamp_servidor_recepcion` | ISO 8601 | Sí | Auditoría de llegada al servidor |
| 99 | `ip_origen` | Texto | No | Dirección IP del cliente |
| 100| `user_agent` | Texto | No | Navegador o cliente ejecutor |
| 101| `seccion1_altura_promedio_msnm` | Entero | No | Altura promedio sobre el nivel del mar (-100 a 6000 m s. n. m.) |

---

### 2. Pestaña SEGURIDAD (19 Columnas)

1. `id_usuario`: UUID v4
2. `correo`: Email único
3. `hash_clave`: SHA-256 + salt
4. `salt`: Cadena aleatoria única
5. `clave_recuperacion_cifrada`: AES para envío de clave por correo
6. `nombre`: Nombre y apellido del usuario
7. `cedula`: Cédula de identidad (V-...)
8. `rol`: `tecnico` / `institucional` / `clave_maestra`
9. `fecha_registro`: ISO 8601
10. `activo`: SI / NO
11. `pin_hash`: Hash SHA-256 del PIN de 4 dígitos
12. `pin_salt`: Salt del PIN
13. `intentos_pin_fallidos`: Contador de intentos fallidos
14. `bloqueo_pin_hasta`: Timestamp de desbloqueo temporal (30s)
15. `estados_autorizados_manual`: CSV de estados extra otorgados por Clave Maestra
16. `token_actual`: Token de sesión activo
17. `token_expiracion`: Fecha de expiración (7 días)
18. `fecha_ultimo_login`: Último acceso
19. `fecha_ultima_actividad`: Última petición recibida

---

### 3. Pestaña CATALOGOS (5 Columnas)

1. `clave`: Identificador del catálogo (ej. `geografia_venezuela`, `rubros_vegetales`)
2. `json`: Contenido completo en JSON
3. `fecha_actualizacion`: Timestamp ISO 8601
4. `hash`: SHA-256 del contenido JSON para detección de cambios
5. `version`: Entero secuencial de versión

---

### 4. Inicialización Automática de Encabezados y Reglas de Integración
- **Auto-inicialización en `Codigo.gs`**: La función `getSheet(nombre)` verifica `sheet.getLastRow() === 0`; si cualquiera de las tres pestañas (`INSPECCIONES`, `SEGURIDAD`, `CATALOGOS`) está vacía o no existía, inserta automáticamente la fila 1 de encabezados exacta (`101`, `19` y `5` columnas respectivamente), aplica negrita/fondo institucional y congela la fila 1 (`setFrozenRows(1)`).
- **Funciones administrativas en editor Apps Script**:
  - `inicializarTodasLasHojas()`: Garantiza las 3 pestañas y sus encabezados de fila 1 de una sola ejecución.
  - `crearClaveMaestraInicial(correo, nombre, cedula, clavePlana)`: Inserta la primera cuenta con rol `clave_maestra` (si la tabla aún no posee una) para poder iniciar sesión y registrar usuarios adicionales desde la app.
- **Compatibilidad de Columna 101 (`seccion1_altura_promedio_msnm`)**: Aunque conceptualmente pertenece a la Sección 1, se añade al final como columna 101 para no desplazar los índices `1–100` de integraciones y respaldos ya escritos.
- **Transporte HTTP PWA ↔ Apps Script**: Todas las peticiones `POST` utilizan `Content-Type: text/plain;charset=utf-8` con carga JSON serializada y `redirect: "follow"` para atravesar sin errores CORS las redirecciones `302` del despliegue `/exec` de Google Apps Script.

