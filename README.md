# Flash Planner

Planner personal para tareas de Flash Holds (diseño de presas de escalada, moldes, fabricación y pedidos) y otros proyectos. Interfaz en español, adaptable a móvil y sin dependencias externas.

## Abrir

Requiere Node.js 20 o posterior. Ejecuta `node server.mjs` y abre http://localhost:4173. También puede alojarse directamente en GitHub Pages como sitio estático. No hace falta instalar paquetes ni configurar claves.

## Funciones

- Proyectos propios y vista de todos los proyectos.
- Crear, editar y eliminar tareas con notas, área, responsable, fecha y prioridad.
- Tablero con estados Pendiente, En curso, En revisión y Hecha; arrastrar o cambiar desde el selector, también en móvil.
- Marcar como hecha y reabrir; historial de cambios por tarea.
- Buscar y filtrar; agenda por fecha e informe de avance.
- Indicadores de tareas abiertas, vencidas, próximas y terminadas, por proyecto (independientes de los filtros).
- Exportar e importar copias JSON con validación y confirmación antes de reemplazar datos.
- Datos de ejemplo identificados y eliminables sin borrar tareas propias.

## Datos y límites

Los datos se guardan en `localStorage` de este navegador y origen. No hay servidor de datos, cuentas, sincronización entre dispositivos ni colaboración. Haz copias desde **Exportar**: borrar los datos del navegador también borra el tablero. El modo privado puede eliminar los datos al cerrar. Las tareas no se envían a GitHub. Usa siempre el mismo puerto o URL para acceder al mismo guardado. Las modificaciones en otra pestaña bloquean la edición hasta recargar para evitar sobreescrituras.

Para usarlo en equipo o compartir datos entre equipos, el próximo paso es integrar autenticación y base de datos. Esta versión es funcional para uso personal.

## Comprobar

`node --test` valida fechas, filtros y copias de seguridad. `node --check app.js` comprueba la sintaxis.

## GitHub Pages

En el repositorio, abre **Settings → Pages → Build and deployment**, elige **Deploy from a branch**, rama **main**, carpeta **/(root)** y guarda. GitHub mostrará la URL al completar el despliegue. No se necesita compilación. No se incluyen datos personales, credenciales ni los archivos 3D en el repositorio.
