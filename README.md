# App Rafa V2

Private development repository, inherited from App Rafa V1. V1 remains frozen. V2 is not deployed; inherited public metadata and URLs refer to V1. Development Gate CLOSED for new features; no patient data.

## V2 planning and evidence

- [Master Product Blueprint V2.1 (preliminary)](docs/product/blueprint-v2.1.md)
- [Requirements registry](docs/product/requirements.md)
- [Content inventory](docs/product/content-inventory.md)
- [Research register](docs/research/research-register.md)
- [Risk register](docs/security/risk-register.md)
- [Decision log](docs/decisions/decision-log.md)
- [Foundation QA](docs/qa/foundation-batch.md)
- [Roadmap](ROADMAP.md) and [changelog](CHANGELOG.md)

Foundation checks: node scripts/verify-tests.cjs tests/markup.test.cjs
Inventory check: node scripts/content-inventory.cjs --check

## Inherited V1 documentation (reference)

Aplicación web en español, inglés y portugués brasileño para practicar categorías semánticas y vocabulario con acompañamiento de un adulto. HTML, CSS y JavaScript, sin compilación ni backend.

## Uso local

Abre `index.html` en un navegador moderno. Para probar mediante HTTP, utiliza el servidor estático de tu editor desde la raíz del proyecto. No hace falta instalar dependencias de la aplicación.

- Inicio: 11 categorías con 8 palabras cada una (88 palabras en total).
- Tarjetas: anterior/siguiente para observar, nombrar y repetir con el acompañamiento de un adulto. Finalizar regresa a Inicio.
- Quiz: 10 preguntas para identificar el elemento que no pertenece.
- Empareja: 12 preguntas para elegir la categoría de una palabra.
- Sigue la instrucción: 6 instrucciones guiadas por un adulto, con niveles de uno, dos o tres pasos para edades de referencia de 3 a 8 años. Registra finalización al primer intento o con apoyo únicamente como resumen de la práctica, no como evaluación clínica.
- Describe y compara: 6 oportunidades guiadas para nombrar, describir atributos y funciones, o explicar semejanzas y diferencias. El adulto puede revelar pistas y registra el nivel de apoyo utilizado; revelar apoyo impide registrar la respuesta como independiente; el resumen no es una evaluación clínica.
- Las partidas se conservan al cambiar de actividad. Los botones Reiniciar y Jugar de nuevo comienzan otra partida. Recargar la página borra el progreso; no se guardan datos personales ni historiales.

## Estructura

```text
index.html
css/style.css
js/data.js
js/app.js
img/branding/logo-display.webp
js/actions.js
js/i18n.js
js/locales/en.js
js/locales/pt.js
img/categories/
img/actions/
docs/project-notes.md
docs/actions-activity.md
docs/cabeza-image.md
tests/app.test.cjs
```

Los scripts clásicos se cargan en orden: datos, traducciones, i18n, acciones y aplicación. Se mantienen los manejadores HTML existentes para evitar una migración innecesaria.

## Vocabulario e imágenes

Edita las categorías en `js/data.js`. Cada palabra tiene `id` único y estable, `word`, `emoji` e `image` (ruta local opcional; la mayoría usa emoji). No cambies el identificador al modificar la etiqueta.

Cuando haya ilustraciones aprobadas, crea `img/categories/<categoria>/` y usa rutas relativas a `index.html`, por ejemplo `img/categories/animales/perro.webp`. Usa nombres en minúsculas, sin espacios ni acentos. Una imagen ausente o que no carga muestra el emoji. La palabra visible también sirve de etiqueta accesible.

`overlappingCategories` excluye combinaciones ambiguas de ambos juegos. Revisa estas reglas con la terapeuta al cambiar el contenido. Conserva al menos tres palabras por categoría y tres categorías de respuesta compatibles por categoría. El conjunto actual cumple esas condiciones.

## Conexión

La aplicación no utiliza síntesis de voz. Las actividades orales están diseñadas para que el adulto modele las palabras e instrucciones con pronunciación natural.

Google Fonts se carga por Internet. Si no está disponible, se usan las fuentes de reserva. La aplicación no garantiza funcionamiento completamente sin conexión.

## Comprobaciones

Con Node.js instalado, ejecuta `node --test tests/app.test.cjs`. Las pruebas no instalan paquetes y comprueban generación, puntuación, navegación lógica, lenguaje expresivo, ausencia de síntesis de voz e imágenes de reserva. No sustituyen las pruebas visuales y táctiles en dispositivos reales.

Consulta `docs/project-notes.md` para las comprobaciones pendientes antes de la entrega. Para publicar, sirve estos archivos en un alojamiento estático HTTPS. La versión pública se sirve en GitHub Pages.

## Iconos y vista previa al compartir

`index.html` incluye favicon, icono de Apple, descripción y metadatos Open Graph y Twitter. Los iconos reutilizan el logo de la app; `img/branding/social-preview-simple-v2.jpg` es la tarjeta social activa de 1254 × 1254 píxeles.

La URL pública configurada es `https://chepot87.github.io/App-Rafa/`, con URLs HTTPS absolutas para `og:image`, `twitter:image`, `og:url` y el enlace canónico. Si cambia el alojamiento, actualiza esas direcciones en `index.html`. Las plataformas de mensajería leen el HTML inicial y pueden conservar vistas previas en caché. La comprobación real al compartir sigue pendiente.

## Idiomas

El selector de la cabecera ofrece español (predeterminado), inglés y portugués brasileño. Cambiar de idioma reinicia las actividades para evitar mezclar partidas. La preferencia se guarda localmente cuando el navegador permite localStorage. Las traducciones se mantienen sin servicio externo ni conexión en `js/locales/en.js` y `js/locales/pt.js`; `js/i18n.js` conserva las etiquetas canónicas en español y traduce preguntas, instrucciones y apoyos.

Las traducciones son un punto de partida lingüístico y deben revisarse con un profesional del habla y lenguaje para cada idioma antes de emplearlas en terapia. La app no utiliza voz sintética.

## Lugares

Categoría con parque, cine, playa, río, hospital, escuela, aeropuerto y restaurante. Disponible en tarjetas, quiz, empareja e instrucciones. Contiene tres perfiles para describir y una comparación parque/playa en español, inglés y portugués brasileño. Se utilizan emojis, etiquetas accesibles y tres ilustraciones WebP locales. Los pares de categorías ambiguos Lugares/Naturaleza y Lugares/Escuela se excluyen como distractores del quiz.

## ¿Quién hace qué?

La pestaña Acciones practica expresión oral y morfosintaxis con seis escenas ilustradas: leer, patear, regar, pintar, lavar las manos y construir. Ofrece tres niveles (acción, quién + acción y oración ampliada), sesiones de tres o seis oportunidades y selección de una acción o todas. El adulto puede mostrar dos opciones o un modelo; se aceptan gestos, selecciones y lenguaje espontáneo. El resumen cuenta el apoyo utilizado, sin evaluar pronunciación ni progreso clínico. Mostrar un apoyo impide contabilizar esa oportunidad como independiente. Disponible en español, inglés y portugués.

El contenido, las escenas vectoriales locales y el comportamiento se mantienen en `js/actions.js` e `img/actions/`. Cambiar de idioma reinicia la actividad; navegar entre pestañas conserva la práctica actual. No se graba voz ni se almacenan resultados del niño. Ver [ficha de la actividad](docs/actions-activity.md).

## Revisión QA 2026-12-13

Los recursos de pantalla optimizados conservan sus originales en el repositorio. El progreso de sesión sigue siendo temporal; no se introdujo almacenamiento de datos de pacientes. Los niveles nuevos, las traducciones clínicas y la sustitución de emojis requieren revisión profesional.

### Seguimiento QA (2026-12-14)

- QA-001: al mostrar apoyo se bloquea la respuesta independiente; si se invoca por código, el registro provisional pasa a pista (cue), pendiente de confirmación de Rafa.
- QA-006: copias de pantalla reducidas, originales conservados.
- QA-007: documentación actualizada.
- Etiquetas de accesibilidad ES/EN/PT y aviso de reinicio de idioma; pruebas de paridad.

## V2 modular QA (fictional data only)

Run the full Node test suite with Node 24 and Python 3 available (Python validates XLSX XML on non-Windows systems; Windows uses PowerShell). Run node scripts/content-inventory.cjs --check as well. Edge browser checks: node scripts/qa-browser-accessibility.cjs with Playwright installed and PLAYWRIGHT_MODULE pointing to its module when needed. Gates A/B/C remain closed; no real patient data, authentication or backend. The legacy notes above describe V1, not approval for V2 clinical use.
