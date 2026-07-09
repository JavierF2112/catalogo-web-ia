🛒 NeoStore - Frontend E-Commerce



📘 Descripción del Proyecto

NeoStore es una interfaz moderna de comercio electrónico de una sola página desarrollada con el objetivo de demostrar un dominio completo en las tecnologías bases de la web: HTML5 semántico, CSS3 modular y JavaScript puro (ES6).

La plataforma interactúa en tiempo real con servicios remotos para consultar, buscar, clasificar y simular la comercialización de productos.

🌟 Características Funcionales y Requisitos Cumplidos

Listado de Productos: Renderizado dinámico en una grilla responsiva altamente estética.

Buscador de Productos: Caja de búsqueda interactiva por palabras claves aplicable dinámicamente.

Filtros por Categorías: Consumo de endpoints de categorías y filtrado asíncrono sin recarga de pantalla.

Detalle del Producto: Apertura interactiva de un modal detallado con zoom en la imagen, estrellas de reputación y ficha descriptiva completa.

Carrito de Compras:

Simulado interactivo que permite añadir, incrementar, decrementar y eliminar artículos.

Sincronización del badge de cantidad en el menú global.

Almacenamiento y persistencia local de estado de compra con localStorage.

Modo Oscuro (Dark Mode): Sincronización y persistencia con preferencia del sistema operativo y elección manual del usuario.

Gestor de Carga (Loaders): Implementación de componentes de simulación de carga (Skeletons) durante el fetching de datos de la API.

Control de Errores: Banner de recuperación amigable con el usuario en caso de desconexión del servidor o caída de la API.

📁 Estructura del Entregable

neo-store/
│
├── index.html       # Maquetación estructurada e interfaces principales
├── style.css        # Hoja de estilos complementarios, transiciones y micro-interacciones
├── app.js           # Lógica del cliente, fetch api, estados del carrito y filtros
└── README.md        # Documentación técnica del proyecto (Este archivo)


⚙️ Instrucciones de Instalación y Ejecución

Para iniciar y probar localmente la aplicación web de manera óptima y libre de conflictos de seguridad, sigue los pasos siguientes:

Clonar o descargar los archivos anteriores y guardarlos de manera conjunta dentro de una carpeta local en tu equipo de trabajo.

Ejecutar un servidor web local:
Debido al uso de librerías modernas de Tailwind y llamadas asíncronas externas de la API (Fetch), abrir el archivo index.html con doble clic directo puede activar políticas CORS restrictivas en ciertos navegadores. Se recomienda utilizar un servidor liviano:

Visual Studio Code: Instalar la extensión Live Server, hacer clic derecho en index.html y elegir Open with Live Server.

Línea de Comandos: En caso de tener Python instalado, abre una consola de comandos en el directorio del proyecto y ejecuta:

python -m http.server 8000


Luego ingresa en tu navegador favorito la dirección: http://localhost:8000

🛠️ Tecnologías y APIs Utilizadas

Fake Store API: https://fakestoreapi.com para la obtención del catálogo y categorías.

Tailwind CSS (CDN): Para la grilla y utilidades visuales modernas.

Plus Jakarta Sans: Familia tipográfica optimizada para lectura en pantallas.

JavaScript ES6: Programación modular orientada a eventos.