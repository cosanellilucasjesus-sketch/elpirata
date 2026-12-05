export interface PromptOptimizationResult {
  title: string;
  summary: string;
  strengths: string[];
  improvementsMade: string[];
  optimizedPrompt: string;
  recommendedStack: {
    frontend: string;
    styling: string;
    stateManagement: string;
    dataStorage: string;
    payment: string;
  };
  keyFeaturesIncluded: string[];
}

export function optimizeMercadoLibrePrompt(inputPrompt: string): PromptOptimizationResult {
  const trimmed = inputPrompt.trim();
  const baseName = trimmed.length > 0 ? trimmed.slice(0, 40) + '...' : 'Plataforma E-Commerce Estilo Mercado Libre';

  const optimized = `### ROL Y PROPÓSITO DEL PROYECTO
Desarrollá una aplicación web completa, responsiva y de alta fidelidad inspirada en el ecosistema de **Mercado Libre** (Argentina / Latinoamérica), optimizada para conversión de ventas, experiencia de usuario fluida y diseño comercial auténtico.

---

### 1. IDENTIDAD VISUAL Y DESIGN SYSTEM (Mercado Libre DNA)
- **Paleta de Colores Oficial**:
  - Primario / Brand: Amarillo icónico (\`#FFE600\` o \`#FFF159\`) con texto oscuro (\`#333333\`) y bordes sutiles.
  - Acentos de Acción: Azul interactivo de compra (\`#3483FA\`, hover \`#2968C8\`).
  - Logística & Confianza: Verde Mercado Envíos (\`#00A650\`) para insignias de envío gratis y estados positivos.
  - Fondo de Contenedor: Gris neutro suave (\`#EBEBEB\` / \`#F5F5F5\`) con tarjetas de contenido blanco puro (\`#FFFFFF\`) y sombras ultra ligeras.
- **Tipografía**: Plus Jakarta Sans o DM Sans, jerarquía clara, números tabulares (\`tabular-nums\`) en precios y cuotas.
- **Micro-interacciones y Badges**:
  - Insignia icónica verde "⚡ FULL" para despachos directos de centro de distribución.
  - "Llega gratis mañana" y "Envío gratis en compras desde $30.000".
  - Etiqueta "MÁS VENDIDO" con posición en ranking de categoría.
  - Cálculo de cuotas destacado: "en 12 cuotas fijas de $..." o "6x sin interés".

---

### 2. ARQUITECTURA DE NAVEGACIÓN Y HEADER
- **Top Bar Multifuncional**:
  - Logotipo reconocible con saludo del usuario y selector de código postal ("Enviar a Capital Federal / CP").
  - Barra de búsqueda central con autocompletado en vivo, buscador predictivo y botón de lupa.
  - Banner de beneficios y accesos rápidos: Categorías (Mega menú), Ofertas del Día, Historial, Supermercado, Moda, Vender, Ayuda.
  - Menú de usuario con: "Mis compras", "Favoritos" (con contador en vivo) y "Carrito" (con contador dinámico).

---

### 3. CATÁLOGO, FILTROS Y BÚSQUEDA AVANZADA
- **Filtros Facetados Laterales**:
  - Filtro exclusivo "⚡ FULL".
  - Filtro "Envío gratis".
  - Filtro "Cuotas sin interés".
  - Rango de precio interactivo (Min - Max).
  - Condición del producto (Nuevo / Reacondicionado).
  - Calificación de vendedores (4 estrellas o más).
- **Ordenamiento**: Más relevantes, Menor precio, Mayor precio, Mejores valorados.
- **Tarjetas de Producto**:
  - Imagen en fondo neutro con botón de favoritos (Wishlist) reactivo.
  - Precio actual con tipografía grande y precio anterior tachado con porcentaje de descuento verde.
  - Detalle de cuotas y promesa de entrega estimada.
  - Botón de agregar rápido al carrito sin recargar la página.

---

### 4. PÁGINA DE DETALLE DE PRODUCTO (PDP) DE ALTO RENDIMIENTO
- **Módulo de Compra Contiguo (Sticky Buy Box)**:
  - Selector de variantes (Color, Capacidad, Talle).
  - Selector de cantidad con límite de stock disponible.
  - Botones principales: "Comprar ahora" y "Agregar al carrito" con feedback instantáneo.
- **Módulo de Reputación del Vendedor**:
  - Medalla "MercadoLíder Platinum".
  - Termómetro de 5 niveles con indicador verde oscuro.
  - Métricas de confianza: "+5.000 ventas en los últimos 60 días", "Brinda buena atención", "Despacha sus productos a tiempo".
- **Calculador de Envíos**:
  - Ingreso de código postal con cálculo de días y opciones (Entrega a domicilio FULL o retiro en punto de entrega).
- **Ficha Técnica y Tabla de Especificaciones**:
  - Especificaciones estructuradas en tabla limpia de dos columnas.
- **Sección Interactiva de Preguntas y Respuestas**:
  - Campo para escribir preguntas al vendedor con respuestas simuladas o instantáneas.
- **Opiniones de Clientes**:
  - Promedio de estrellas (ej. 4.9 ★), desglose por barras de 1 a 5 estrellas y testimonios destacados con fecha.

---

### 5. CARRITO Y CHECKOUT FLUÍDO (ESTILO MERCADO PAGO)
- **Carrito Slide-Over / Drawer**:
  - Lista de ítems con control de cantidades (+ / -).
  - Barra de progreso de envío gratis ("¡Te faltan $5.000 para envío gratis!").
  - Resumen de costos transparente (Subtotal, Descuentos, Envío, Total).
- **Checkout Multi-Paso Simulado**:
  - Paso 1: Dirección de entrega o punto de retiro.
  - Paso 2: Selección de medio de pago (Tarjeta de crédito en cuotas, Débito, Dinero en cuenta Mercado Pago, Efectivo).
  - Paso 3: Confirmación de orden con número de pedido, comprobante descargable y estado "Preparando paquete para despacho".

---

### 6. REQUISITOS TÉCNICOS Y ESTADO
- **Frontend**: React 19 + TypeScript + Vite.
- **Estilos**: Tailwind CSS con paleta personalizada Mercado Libre.
- **Persistencia**: Sincronización en LocalStorage de carrito, favoritos, preguntas y órdenes realizadas para no perder el estado.
- **Accesibilidad**: Navegación por teclado, contraste WCAG AA, soporte responsivo de 360px a 1440px.`;

  return {
    title: 'Prompt Optimizado para Mercado Libre Marketplace',
    summary: 'Prompt enriquecido con diseño visual auténtico de Mercado Libre, flujo completo de e-commerce, reputación del vendedor, checkout de Mercado Pago y persistencia interactiva.',
    strengths: [
      'Define claramente los colores y códigos hexadecimales oficiales (#FFE600, #3483FA, #00A650)',
      'Detalla el módulo de reputación de MercadoLíder Platinum y el termómetro de satisfacción',
      'Incluye el cálculo de cuotas sin interés y la promesa logística de entrega FULL',
      'Especifica el flujo de checkout completo y el sistema de preguntas y respuestas',
    ],
    improvementsMade: [
      'Agregada la estructura del Header con buscador en vivo y selector de código postal',
      'Incorporado el Sticky Buy Box contiguo para aumentar la tasa de conversión',
      'Especificado el algoritmo de cálculo de envío gratis progresivo en el carrito',
      'Añadida la arquitectura técnica de componentes y sincronización de datos',
    ],
    optimizedPrompt: optimized,
    recommendedStack: {
      frontend: 'React 19 + TypeScript (Vite)',
      styling: 'Tailwind CSS v4 con variables semánticas',
      stateManagement: 'React Context / LocalStorage sincronizado',
      dataStorage: 'Mocks enriquecidos con persistencia local',
      payment: 'Simulación de flujo Mercado Pago con desglose de cuotas',
    },
    keyFeaturesIncluded: [
      'Buscador con filtro en tiempo real y sugerencias',
      'Badge icónico "⚡ FULL" y "Llega gratis mañana"',
      'Ficha técnica completa y tabla de atributos',
      'Preguntas y respuestas interactivas al vendedor',
      'Carrito con barra de envío gratis progresiva',
      'Checkout guiado de 3 pasos con confirmación',
      'Sistema de favoritos (Wishlist) persistente',
    ],
  };
}

export const PRESET_PROMPTS = [
  {
    id: 'marketplace-ar',
    title: 'Mercado Libre Marketplace Completo (General)',
    description: 'Plataforma completa con catálogo, filtros FULL, reputación de vendedor, carrito y checkout.',
    rawPrompt: 'Quiero una app estilo Mercado Libre con productos de tecnología, buscador, carrito, envío full y que se pueda comprar.',
  },
  {
    id: 'mercadopago-checkout',
    title: 'Enfoque en Checkout & Pagos Mercado Pago',
    description: 'Optimizado para la experiencia de cobro, cuotas sin interés y verificación de compras.',
    rawPrompt: 'Una app como Mercado Libre centrada en el proceso de pago con Mercado Pago, cálculo de cuotas con tarjeta y entrega inmediata.',
  },
  {
    id: 'tienda-oficial',
    title: 'Tienda Oficial de Marca (Storefront)',
    description: 'Tienda oficial certificada dentro de Mercado Libre con banners, lanzamientos y productos destacados.',
    rawPrompt: 'Quiero una tienda oficial dentro de Mercado Libre para una marca de electrónica con catálogo exclusivo y reputación Platinum.',
  },
];
