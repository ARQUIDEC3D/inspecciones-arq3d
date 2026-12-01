// catalogos.js — Catálogos precargados y gestión de opciones para Inspecciones ARQ 3D

window.CATALOGOS_DEFAULT = {
  naturaleza_sujeto: ["NATURAL", "JURÍDICA", "RED"],
  
  sujetos_productivos: [
    "AGRICULTOR", "AGROURBANO", "ARTESANO", "CACAOTERO", "CAFETALERO",
    "CAMPESINO", "CAÑICULTOR", "CAPRICULTOR", "CIENTÍFICO E INNOVADOR",
    "CLAP", "COMERCIANTE", "COMUNERO", "CONUQUERO", "EMPRENDEDOR",
    "ESTUDIANTES", "INDÍGENA", "JUVENTUD", "MILICIANO", "MUJER", "PESCADOR"
  ],

  geografia_venezuela: [
    {
      estado: "Táchira",
      municipios: [
        { municipio: "Jáuregui", parroquias: ["La Grita", "Emilio Constantino Guerrero", "Monseñor Miguel Antonio Salas"] },
        { municipio: "San Cristóbal", parroquias: ["La Concordia", "San Juan Bautista", "Pedro María Morantes", "San Sebastián", "Francisco Romero Lobo"] },
        { municipio: "Cárdenas", parroquias: ["Táriba", "Amenodoro Rangel Bárcenas", "La Florida"] },
        { municipio: "García de Hevia", parroquias: ["La Fría", "Boca de Grita", "José Antonio Páez"] },
        { municipio: "Panamericano", parroquias: ["Coloncito", "La Palmita"] }
      ]
    },
    {
      estado: "Mérida",
      municipios: [
        { municipio: "Libertador", parroquias: ["El Sagrario", "Milla", "Osuna Rodríguez", "Spinetti Dini", "Arias", "Caracciolo Parra Olmedo"] },
        { municipio: "Alberto Adriani", parroquias: ["Presidente Betancourt", "Presidente Páez", "Presidente Rómulo Gallegos", "Gabriel Picón González", "Héctor Amable Mora"] },
        { municipio: "Campo Elías", parroquias: ["Matriz", "Montalbán", "Acequias", "Jají", "La Mesa", "San José del Sur"] },
        { municipio: "Rivas Dávila", parroquias: ["Bailadores", "Gerónimo Maldonado"] }
      ]
    },
    {
      estado: "Zulia",
      municipios: [
        { municipio: "Maracaibo", parroquias: ["Bolívar", "Chiquinquirá", "Coquivacoa", "Cristo de Aranza", "Olegario Villalobos", "San Isidro"] },
        { municipio: "Colón", parroquias: ["San Carlos del Zulia", "Santa Cruz del Zulia", "Moralito", "Urribarrí"] },
        { municipio: "Machiques de Perijá", parroquias: ["Machiques", "San José de Perijá", "Bartolomé de las Casas", "Río Negro"] },
        { municipio: "La Cañada de Urdaneta", parroquias: ["Concepción", "Andrés Eloy Blanco", "Chiquinquirá", "El Carmelo", "Potreritos"] }
      ]
    },
    {
      estado: "Barinas",
      municipios: [
        { municipio: "Barinas", parroquias: ["Barinas", "Alfredo Arvelo Larriva", "San Silvestre", "Santa Inés", "Torunos", "Rómulo Betancourt"] },
        { municipio: "Pedraza", parroquias: ["Ciudad Bolivia", "Ignacio Briceño", "José Félix Ribas", "Páez"] },
        { municipio: "Obispos", parroquias: ["Obispos", "El Real", "La Luz", "Los Guasimitos"] },
        { municipio: "Ezequiel Zamora", parroquias: ["Santa Bárbara", "Pedro Briceño Méndez", "Ramón Ignacio Méndez", "José Ignacio del Pumar"] }
      ]
    },
    {
      estado: "Portuguesa",
      municipios: [
        { municipio: "Guanare", parroquias: ["Guanare", "Córdoba", "San José de la Montaña", "San Juan de Guanaguanare", "Virgen de Coromoto"] },
        { municipio: "Araure", parroquias: ["Araure", "Río Acarigua"] },
        { municipio: "Páez", parroquias: ["Acarigua", "Payara", "Pimpinela", "Ramón Peraza"] },
        { municipio: "Turén", parroquias: ["Villa Bruzual", "Canelones", "Santa Cruz", "San Isidro Labrador"] }
      ]
    },
    {
      estado: "Lara",
      municipios: [
        { municipio: "Iribarren", parroquias: ["Catedral", "Concepción", "Santa Rosa", "Unión", "El Cují", "Tamaca", "Juan de Villegas", "Aguedo Felipe Alvarado", "Buena Vista", "Juárez"] },
        { municipio: "Palavecino", parroquias: ["Cabudare", "José Gregorio Bastidas", "Agua Viva"] },
        { municipio: "Torres", parroquias: ["Trinidad Samuel", "Antonio Díaz", "Camacaro", "Castañeda", "Cecilio Zubillaga", "Chiquinquirá", "El Blanco", "Espinoza de los Monteros", "Lara", "Manuel Morillo", "Montaña Verde", "Montes de Oca", "Torres", "Heriberto Arroyo", "Las Mercedes", "Reyes Vargas", "Altagracia"] }
      ]
    },
    {
      estado: "Trujillo",
      municipios: [
        { municipio: "Trujillo", parroquias: ["Andrés Linares", "Chiquinquirá", "Cristóbal Mendoza", "Cruz Carrillo", "Matriz", "Monseñor Carrillo", "Tres Esquinas"] },
        { municipio: "Boconó", parroquias: ["Boconó", "El Carmen", "Mosquey", "Vega de Guaramacal", "San José", "San Miguel"] },
        { municipio: "Valera", parroquias: ["Juan Ignacio Montilla", "La Beatriz", "La Puerta", "Mendoza Fría", "Mercedes Díaz", "San Luis"] }
      ]
    },
    {
      estado: "Falcón",
      municipios: [
        { municipio: "Miranda", parroquias: ["Santa Ana", "San Gabriel", "San Antonio", "Guzmán Guillermo", "Mitare", "Río Seco", "Sabaneta"] },
        { municipio: "Carirubana", parroquias: ["Carirubana", "Norte", "Punta Cardón", "Santa Ana"] }
      ]
    },
    {
      estado: "Yaracuy",
      municipios: [
        { municipio: "San Felipe", parroquias: ["San Felipe", "Albarico", "San Javier"] },
        { municipio: "Independencia", parroquias: ["Independencia"] },
        { municipio: "Nirgua", parroquias: ["Nirgua", "Salóm", "Temerla"] }
      ]
    },
    {
      estado: "Cojedes",
      municipios: [
        { municipio: "San Carlos", parroquias: ["San Carlos de Austria", "Juan Ángel Bravo", "Manuel Manrique"] },
        { municipio: "Tinaquillo", parroquias: ["Tinaquillo"] }
      ]
    },
    {
      estado: "Guárico",
      municipios: [
        { municipio: "Juan Germán Roscio", parroquias: ["San Juan de los Morros", "Cantagral", "Parapara"] },
        { municipio: "Francisco de Miranda", parroquias: ["Calabozo", "El Calvario", "El Rastro", "Guardatinajas"] }
      ]
    },
    {
      estado: "Aragua",
      municipios: [
        { municipio: "Girardot", parroquias: ["Pedro José Ovalles", "Joaquín Crespo", "José Casanova Godoy", "Madre María de San José", "Andrés Eloy Blanco", "Los Tacarigua", "Choroní"] },
        { municipio: "Santiago Mariño", parroquias: ["Turmero", "Arevalo Aponte", "Chuao", "Samán de Güere", "Alfredo Pacheco Miranda"] }
      ]
    },
    {
      estado: "Carabobo",
      municipios: [
        { municipio: "Valencia", parroquias: ["Candelaria", "Catedral", "El Socorro", "Miguel Peña", "Rafael Urdaneta", "San Blas", "San José", "Santa Rosa", "Negro Primero"] },
        { municipio: "Puerto Cabello", parroquias: ["Bartolomé Salom", "Democracia", "Fraternidad", "Goaigoaza", "Juan José Flores", "Unión", "Borburata", "Patanemo"] }
      ]
    },
    {
      estado: "Miranda",
      municipios: [
        { municipio: "Guaicaipuro", parroquias: ["Los Teques", "Altagracia de la Montaña", "Cecilio Acosta", "El Jarillo", "Paracotos", "San Pedro", "Tácata"] },
        { municipio: "Sucre", parroquias: ["Petare", "Leoncio Martínez", "Caucagüita", "Fila de Mariches", "La Dolorita"] }
      ]
    },
    {
      estado: "Distrito Capital",
      municipios: [
        { municipio: "Libertador", parroquias: ["Altagracia", "Antímano", "Candelaria", "Caricuao", "Catedral", "Coche", "El Junquito", "El Paraíso", "El Recreo", "El Valle", "La Pastora", "La Vega", "Macarao", "San Agustín", "San Bernardino", "San José", "San Juan", "San Pedro", "Santa Rosalía", "Santa Teresa", "Sucre", "23 de Enero"] }
      ]
    },
    {
      estado: "Anzoátegui",
      municipios: [
        { municipio: "Simón Bolívar", parroquias: ["Barcelona", "El Carmen", "San Cristóbal", "Bergantín", "Caigua", "El Pilar", "Naricual"] },
        { municipio: "Anaco", parroquias: ["Anaco", "San Joaquín"] }
      ]
    },
    {
      estado: "Monagas",
      municipios: [
        { municipio: "Maturín", parroquias: ["Alto de los Godos", "Boquerón", "Las Cocuizas", "La Pica", "San Simón", "El Corozo", "El Furrial", "Jusepín", "San Vicente"] },
        { municipio: "Caripe", parroquias: ["Caripe", "El Guácharo", "La Guanota", "Sabana de Piedra", "San Agustín", "Teresen"] }
      ]
    },
    {
      estado: "Sucre",
      municipios: [
        { municipio: "Sucre", parroquias: ["Altagracia", "Santa Inés", "Valentín Valiente", "Ayacucho", "San Juan", "Raúl Leoni", "Gran Mariscal"] },
        { municipio: "Bermúdez", parroquias: ["Carúpano", "Santa Rosa", "Bolívar", "Macarapana"] }
      ]
    },
    {
      estado: "Nueva Esparta",
      municipios: [
        { municipio: "Mariño", parroquias: ["Porlamar"] },
        { municipio: "García", parroquias: ["El Valle del Espíritu Santo", "Francisco Fajardo"] }
      ]
    },
    {
      estado: "Bolívar",
      municipios: [
        { municipio: "Angostura del Orinoco", parroquias: ["Catedral", "Agua Salada", "José Antonio Páez", "La Sabanita", "Marhuanta", "Vista Hermosa", "Orinoco", "Panapana", "Zea"] },
        { municipio: "Caroní", parroquias: ["Cachamay", "Chirica", "Dalla Costa", "Once de Abril", "Simón Bolívar", "Unare", "Universidad", "Yocoima", "Pozo Verde"] }
      ]
    },
    {
      estado: "Amazonas",
      municipios: [
        { municipio: "Atures", parroquias: ["Fernando Girón Tovar", "Luis Alberto Gómez", "Parhueña", "Platanillal"] },
        { municipio: "Autana", parroquias: ["Isla Ratón", "Samariapo", "Sipapo", "Munduapo", "Guayapo"] }
      ]
    },
    {
      estado: "Delta Amacuro",
      municipios: [
        { municipio: "Tucupita", parroquias: ["San José", "Virgen del Valle", "San Rafael", "José Vidal Marcano", "Leonardo Ruíz Pineda", "Mariscal Antonio José de Sucre", "Monseñor Argimiro García", "Juan Millán"] },
        { municipio: "Pedernales", parroquias: ["Pedernales", "Quiroga"] }
      ]
    },
    {
      estado: "Apure",
      municipios: [
        { municipio: "San Fernando", parroquias: ["San Fernando", "El Recreo", "Peñalver", "San Rafael de Atamaica"] },
        { municipio: "Achaguas", parroquias: ["Achaguas", "Apurito", "El Yagual", "Guachara", "Mucuritas", "Queseras del Medio"] }
      ]
    },
    {
      estado: "La Guaira",
      municipios: [
        { municipio: "Vargas", parroquias: ["Caraballeda", "Carayaca", "Carlos Soublette", "Caruao", "Catia La Mar", "El Junko", "La Guaira", "Macuto", "Maiquetía", "Naiguatá", "Urimare"] }
      ]
    }
  ],

  CATALOG_VERSION: "2026.2",

  rubros_vegetales: [
    "Acelga", "Achicoria", "Achiote (Onoto)", "Aguacate", "Ají dulce", "Ají picante",
    "Ajo", "Ajonjolí", "Albahaca", "Alcachofa", "Alfalfa", "Algarrobo",
    "Algodón", "Almendro", "Apio (Arracacha)", "Apio España (Celery)", "Arroz", "Arveja",
    "Auyama", "Avena", "Batata", "Berenjena", "Berro", "Brócoli",
    "Cacao", "Café", "Caimito", "Calabacín", "Cambur", "Caña de azúcar",
    "Caraota blanca", "Caraota negra", "Caraota roja", "Cebada", "Cebolla", "Cebollín",
    "Chayota", "Chía", "Chilacayote", "Cilantro", "Ciruela de huesito", "Coco",
    "Coliflor", "Copoazú", "Cotoperí", "Curuba", "Durazno", "Espinaca",
    "Estropajo", "Fresa", "Frijol bayo", "Frijol blanco", "Frijol chino", "Frijol rojo",
    "Girasol", "Granadilla", "Guanábana", "Guayaba", "Haba", "Higo",
    "Jengibre", "Jobo", "Laurel", "Lechosa", "Lechuga", "Lenteja",
    "Limón criollo", "Limón persa", "Lulo (Naranjilla)", "Maíz amarillo", "Maíz blanco", "Maíz cariaco",
    "Mamoncillo", "Mandarina", "Mango", "Maní", "Manzana criolla", "Maracuyá (Parchita)",
    "Melón", "Merey", "Mora", "Ñame", "Naranja", "Níspero",
    "Ocumo blanco", "Ocumo chino", "Orégano", "Palma aceitera", "Papa", "Pepino",
    "Perejil", "Pimentón", "Piña", "Pino caribe", "Plátano", "Pomarrosa",
    "Quinchoncho", "Rábano", "Remolacha", "Repollo", "Sábila (Aloe vera)", "Sandia (Patilla)",
    "Semeruco", "Soya", "Sorgo", "Tabaco", "Tamarindo", "Tomate",
    "Topocho", "Yuca amarga", "Yuca dulce", "Zanahoria"
  ],

  produccion_animal: [
    {"categoria": "Bovinos", "propositos_permitidos": ["Leche", "Carne", "Doble propósito", "Cría", "Levante"]},
    {"categoria": "Búfalos", "propositos_permitidos": ["Leche", "Carne", "Doble propósito"]},
    {"categoria": "Mautes", "propositos_permitidos": ["Levante", "Engorde"]},
    {"categoria": "Novillos", "propositos_permitidos": ["Engorde", "Faena"]},
    {"categoria": "Porcinos cría", "propositos_permitidos": ["Lechones", "Pie de cría"]},
    {"categoria": "Porcinos engorde", "propositos_permitidos": ["Carne / Comercial"]},
    {"categoria": "Caprino", "propositos_permitidos": ["Carne", "Leche", "Doble propósito", "Cría"]},
    {"categoria": "Ovinos", "propositos_permitidos": ["Carne", "Lana / Piel", "Cría"]},
    {"categoria": "Avicultura pollo engorde", "propositos_permitidos": ["Carne"]},
    {"categoria": "Avicultura gallina ponedora", "propositos_permitidos": ["Huevos comerciales", "Cría"]},
    {"categoria": "Avicultura codornices", "propositos_permitidos": ["Huevos", "Carne", "Genética"]},
    {"categoria": "Apicultura", "propositos_permitidos": ["Miel", "Polen", "Núcleos", "General"]},
    {"categoria": "Piscicultura laguna", "propositos_permitidos": ["Engorde comercial", "Consumo local"]},
    {"categoria": "Piscicultura tanque", "propositos_permitidos": ["Engorde intensivo", "Comercialización"]},
    {"categoria": "Cunicultura", "propositos_permitidos": ["Carne", "Cría", "Mascotas / Genética"]},
    {"categoria": "Lombricultura", "propositos_permitidos": ["Humus", "Lixiviado", "Proteína"]}
  ],

  materiales_infraestructura: ["Bahareque", "Bloque", "Concreto", "Madera", "Lámina metálica", "Zinc", "Mixto", "Otro"],
  condiciones: ["Buena", "Regular", "Mala"],
  infraestructuras: ["Vivienda", "Almacenamiento", "Galpón", "Corrales", "Sistema de agua", "Cerca perimetral", "Sistema eléctrico", "Casa de cultivo", "Otro"],
  metodos_riego: ["Goteo", "Aspersión", "Gravedad", "Canal de infiltración", "Otro"],
  maquinaria_equipos: ["Tractor", "Implementos agrícolas", "Desmalezadora", "Motocultor", "Bomba de agua", "Otro"],
  tipos_vialidad: ["Asfalto", "Cemento", "Granzón", "Tierra", "Otro"],
  cuerpos_agua: ["Río", "Quebrada", "Manantial", "Laguna Natural", "Laguna Artificial", "Aljibe", "Pozo", "Otro"],
  clases_vegetacion: ["Herbácea", "Arbustiva", "Bosque", "Plantación forestal", "Matorral", "Otro"],
  clases_suelo: ["Clase I", "Clase II", "Clase III", "Clase IV", "Clase V", "Clase VI", "Clase VII", "Clase VIII", "No determinada"],
  relieves: ["Plano", "Llanura", "Ondulado", "Montañoso"],
  pendientes: ["0%-3%", "3%-8%", "8%-20%", "20%-45%", "Más 45%"],
  modalidades_trabajo: ["Conuquera", "Campesina", "Cacaotera", "Cafetalera", "Otro"],
  tipos_tenencia: ["Carta Agraria", "Adjudicación", "Garantía de Permanencia", "Otro"],
  organizaciones_sociales: ["Consejo Comunal", "Comuna", "Movimiento Campesino", "Frente Francisco de Miranda", "CLAP", "Cooperativa", "Otra"],
  unidades_cantidad_vialidad: ["Metros", "Kilómetros", "Tramos"],
  ubicacion_cuerpos_agua: ["Dentro del predio", "Cerca del predio"],

  // Inicialización y carga en IndexedDB (actualiza catálogos obsoletos si cambia la versión)
  async initCatalogos() {
    if (!window.DB) return;
    const catKeys = Object.keys(this);
    for (const key of catKeys) {
      if (typeof this[key] === "function" || key === "CATALOG_VERSION") continue;
      const cached = await window.DB.get("catalogos", key);
      const cambioVersion = !cached || cached.version !== this.CATALOG_VERSION;
      const cambioTamano = cached && Array.isArray(this[key]) && Array.isArray(cached.json) && cached.json.length !== this[key].length;
      if (cambioVersion || cambioTamano) {
        await window.DB.put("catalogos", {
          clave: key,
          json: this[key],
          version: this.CATALOG_VERSION,
          fecha_actualizacion: new Date().toISOString()
        });
      }
    }
  }
};
