# Frontend Tracklist - CC Inmobiliaria (`ccinmobiliaria-front`)

Checklist vivo de mejoras y pendientes del frontend Next.js 16. Al finalizar cada tarea, marcar `[x]` e indicar los archivos modificados. Al iniciar una nueva sesion, leer `GEMINI.md` y este `TRACKLIST.md` para retomar sin depender de chats anteriores.

---

## Reglas invariables del cliente
- Todos los botones de WhatsApp en el sitio deben seguir redireccionando al mismo numero principal: `5493795151903` (`3795 15-1903`) via `buildWhatsAppUrl`.
- Cero emojis en UI y codigo (usar exclusivamente `react-icons/pi` para simbolos visuales).
- Sin modulo de agenda (ignorado por pedido del cliente).

---

## Fase 1 - Identidad visual y tipografia
- [x] **1.1** Detalles editoriales en dorado acordes al bordo `#A80038` (`--brand-gold-hero: #DFC182`, `--brand-gold-accent: #A37C32`, `--brand-gold-text: #825F1E`) aplicados en `globals.css`, `page.js`, `CatalogClient.jsx`, `Footer.jsx`, `vender/page.js`, `HomeShowcase.jsx`, `PropertyGallery.jsx` y `Navbar.jsx`
- [x] **1.2** Quitar `JetBrains Mono` (`font-mono`) en toda la aplicacion y aplicar la tipografia sans-serif (`Plus Jakarta Sans`, misma de `/ Corrientes Capital` en `Navbar.jsx`) manteniendo `.tabular-nums` en precios y numeros (`layout.js`, `globals.css`, componentes y actualizar `GEMINI.md`)
- [x] **1.3** Cambiar el item de navegacion `"Vender"` por `"Tasación"` en `Navbar.jsx` y habilitar la ruta `/tasacion` manteniendo compatibilidad con `/vender` (`Navbar.jsx`, `ValuationLanding.jsx`, `tasacion/page.js`, `vender/page.js`)

## Fase 2 - Copy institucional y contacto
- [x] **2.1** Integrar el bloque institucional (sin emojis, usando `react-icons/pi`):
  - Titular hero: "Equipo especializado en compra, venta y alquiler de propiedades en Corrientes Capital." manteniendo dorado editorial (`--brand-gold-hero`).
  - 3 diferenciales en la seccion de criterio MP 20: "Asesoramiento profesional en cada etapa", "Tasaciones serias y acordes al mercado", "Acompañamiento personalizado hasta la firma".
  - Ubicacion y telefonos visibles: Corrientes Capital, `3795 15-1903` y `3794 60-2943` (manteniendo botones de WhatsApp apuntando a `5493795151903`).
  - CTA / captura rapida: "¿Buscás vender, comprar o alquilar? Llamanos, escribinos por WhatsApp o dejá tu número y te contactamos." (`ContactCallbackForm.jsx`, `page.js`).
- [ ] **2.2** Pie de pagina (`Footer.jsx`) con ambos telefonos (`3795 15-1903` y `3794 60-2943`) agregado; pendiente incorporar nombres de propietarios de cada linea cuando el usuario los confirme

## Fase 3 - Operaciones multiples y nuevas tipologias
- [x] **3.1** Soportar operaciones `Venta`, `Alquiler` y **Venta y Alquiler al mismo tiempo** en buscador del hero, `CatalogClient.jsx`, `HomeShowcase.jsx`, `PropertyGallery.jsx` y `LocationMap3D.jsx` (`getOperationLabel`, `matchesOperationFilter` en `properties.js`)
- [x] **3.2** Ampliar tipologias / categorias en filtros y tasaciones a: `Casas`, `Departamentos`, `Lotes`, `Quintas` y `Terrenos`

## Fase 4 - Integracion con Backend Go y modulos futuros
- [ ] **4.1** Consumir catalogo y fichas desde `ccinmobiliaria-back` siguiendo el contrato de la seccion 6 de `ccinmobiliaria-back/ARCHITECTURE.md` (`src/lib/api.js` + `src/lib/mappers.js`, `X-Tenant-Domain` desde Server Components y `redirect("https://roosty.com.ar")` ante `404 TENANT_NOT_FOUND`)
- [ ] **4.2** Evaluar e implementar modulo de calculo de incrementos de alquileres (definir con el usuario si es herramienta publica o interna del panel admin)
