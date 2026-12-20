# Talk and Play · revisión local de los lotes 18E a 18G

Solo para pruebas con perfiles ficticios. Los gates A, B y C siguen cerrados.
El repositorio de desarrollo y el preview publicado se actualizan por separado.

## Abrir en la computadora de desarrollo

Desde PowerShell en la carpeta del proyecto, ejecuta `node scripts/serve-preview.cjs`.
Compara el identificador que imprime con el commit que vas a probar.
Abre http://127.0.0.1:4173/ y deja esa terminal abierta hasta terminar.
Usa Ctrl+C para detenerla. Se usa el último commit local, en memoria y sin
leer archivos sueltos del proyecto durante la navegación.
El navegador guarda información de prueba solo para ese origen. Una ventana
privada permite una prueba aislada. Si el puerto ya está ocupado, no cierres
un proceso ajeno.

## Recorrido de prueba

1. Abre el portal profesional y crea un perfil de prueba. Pulsa «Guíame»
   o el signo de interrogación para ver tres pasos de la pantalla actual.
   Cierra con el botón final o Escape. Comprueba que el alias sigue escrito.
2. Inicia una sesión. Registra una selección y una pista visual ofrecida.
   Repite el ejercicio y marca la pista utilizada solo si corresponde.
   Comprueba que cada intento confirmado aparece una vez.
3. Finaliza y revisa los ejemplos, los intentos y las ayudas. La nota es
   editable. La aprobación requiere revisión humana. No se infieren habla ni
   progreso. El resumen familiar tiene su propia autorización.
4. Después de aprobar, elige entre «Solo esta sesión» y «Historial acumulado
   del perfil». El primero es el valor inicial al abrir el reporte. El segundo
   puede incluir objetivos y otras observaciones profesionales, prácticas y
   sesiones aprobadas del mismo perfil. Los dos son archivos profesionales.
   Excel conserva tres hojas. El CSV solo contiene el detalle.
5. Al editar la nota se retira la aprobación y deja de compartirse el resumen.
   Esto no retira archivos que ya se hayan descargado.

## Verificación

- `node scripts/verify-tests.cjs` y `node scripts/content-inventory.cjs --check`.
- `node scripts/qa-browser-accessibility.cjs` con Edge y Playwright disponibles.
  El caso de pistas abre dos contextos aislados a partir del mismo inicio
  ficticio y compara todos los estímulos y las respuestas. Las pistas en
  los intentos 2 y 4 producen 2/2, y en 3 y 5 producen 0/2. Los totales de
  los dos casos son cinco ejercicios, seis intentos, tres aciertos y una
  no respuesta. El caso de descarga comprueba sesión e historial en tres idiomas.
- La página de los tres portales solo permite su módulo en línea por hash y
  scripts del propio origen. Las actividades originales aún requieren sus
  manejadores en línea. Permanecen los estilos en línea. La imagen original
  del cine se conserva en Git. El preview usa la variante corregida.
- Pendientes de revisión humana: terminología y utilidad de la nota, criterios
  de conteo, revisión en dispositivos reales y lectores de pantalla. Los
  portales de la demo local no sustituyen controles de acceso.
