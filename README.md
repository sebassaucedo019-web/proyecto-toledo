# ParkSmart Campus · React Router

Proyecto académico de React y Vite inspirado en los diseños de ParkSmart Campus para el CBTis 122. Conecta una landing page, páginas informativas, un formulario de acceso y un dashboard mediante React Router.

## Ejecutar el proyecto

En Windows puedes abrir `INICIAR.bat` desde la carpeta `project` para arrancar la aplicación. Mantén abierta la ventana que se inicia.

También puedes iniciarla desde una terminal:

Abre una terminal en la carpeta `project` y ejecuta:

```bash
npm install
npm run dev
```

Abre la dirección local que muestre Vite en la terminal. Mantén esa terminal abierta mientras utilices la aplicación. Se requiere una versión de Node.js compatible con la versión de Vite indicada en `package.json`.

Para generar y revisar la compilación de producción:

```bash
npm run build
npm run preview
```

`npm run build` genera `dist/`. `npm run preview` sirve esa compilación para revisarla localmente; no publica el proyecto en Internet.

## Rutas de la actividad

| URL | Componente | Cómo llegar |
| --- | --- | --- |
| `/` | `LandingPage.jsx` | Ruta inicial y enlaces de regreso |
| `/login` | `Login.jsx` | Iniciar sesión desde la landing |
| `/quienes-somos` | `QuienesSomos.jsx` | Navegación de la landing |
| `/terminos` | `Terminos.jsx` | Pie de la landing |
| `/condiciones` | `Condiciones.jsx` | Pie de la landing |
| `/dashboard` | `Dashboard.jsx` | Envío del formulario de acceso |
| Cualquier URL inexistente | `NotFound.jsx` | Ruta comodín `*` |

## Estructura principal

```text
project/
├── public/                  Recursos estáticos
├── src/
│   ├── components/          Elementos compartidos, encabezado y pie
│   ├── pages/               Una vista por archivo
│   │   ├── LandingPage.jsx
│   │   ├── Login.jsx
│   │   ├── Dashboard.jsx
│   │   ├── QuienesSomos.jsx
│   │   ├── Terminos.jsx
│   │   ├── Condiciones.jsx
│   │   ├── NotFound.jsx
│   │   └── InfoPages.css
│   ├── App.jsx              Declaración de rutas
│   └── main.jsx             Raíz de React y BrowserRouter
├── entrega/
│   ├── evidencias/          Capturas del recorrido
│   └── project-parksmart.zip
├── index.html
├── package.json
├── package-lock.json
└── vite.config.js
```

Los diseños originales sirven como referencia visual; las vistas están implementadas como componentes de React.

## Acceso de demostración

Esta actividad no implementa autenticación. El formulario evita la recarga con `event.preventDefault()` y utiliza `useNavigate()` para pasar a `/dashboard`. Usa datos ficticios para probarlo: no se envían ni se almacenan contraseñas. También puedes abrir `/dashboard` directamente.

Los nombres, lugares de estacionamiento, horarios y estadísticas son datos de ejemplo. La aplicación no consulta disponibilidad real ni controla accesos físicos. El enlace **Cerrar sesión** regresa al inicio mediante navegación interna.

## Correspondencia con la evaluación

| Criterio | Ponderación | Implementación a revisar |
| --- | --- | --- |
| Configuración base | 15 % | `react-router` en dependencias; `BrowserRouter` en `src/main.jsx`; vistas en `src/pages/` |
| Declaración de rutas | 20 % | Las seis rutas y el comodín en `src/App.jsx` |
| Enlaces en la landing | 25 % | `Link` hacia Login, Quiénes Somos, Términos y Condiciones |
| Login → Dashboard | 25 % | Formulario con `preventDefault()` y `useNavigate()` |
| Regreso y 404 | 15 % | Volver al inicio, Cerrar sesión y `NotFound.jsx` |

## Verificación y evidencias

1. Inicia el proyecto y abre `/`.
2. Entra a **Quiénes Somos** y vuelve con **← Volver al inicio**.
3. Repite el recorrido con **Términos** y **Condiciones** desde el pie de página.
4. Abre **Iniciar sesión**, completa el formulario con datos ficticios y envíalo. La URL debe cambiar a `/dashboard`.
5. Usa **Atrás** en el navegador: debes volver a `/login`; usa **Adelante** para regresar al dashboard.
6. Usa **Cerrar sesión** para volver a `/`.
7. Escribe una ruta inventada, por ejemplo `/cualquier-cosa`, y comprueba el 404 y el enlace de regreso.
8. En las herramientas de desarrollo, abre **Red / Network**, filtra por **Doc** y limpia el registro tras cargar la página. Navega mediante los enlaces y el formulario: no debe aparecer otra solicitud de documento. Recargar o escribir una URL sí genera una solicitud y es normal.
9. Comprueba la página en una ventana estrecha o con la vista móvil del navegador.

Guarda capturas o un vídeo de 30–60 segundos en `entrega/evidencias/`. Las capturas deben incluir la barra de direcciones para mostrar cada ruta. Un recorrido sugerido para el vídeo es `/` → `/quienes-somos` → `/` → `/login` → `/dashboard` → `/` → `/cualquier-cosa`.

Para entregar, utiliza `entrega/project-parksmart.zip`, que contiene el proyecto sin `node_modules`. Al extraerlo en otro equipo, ejecuta `npm install` antes de `npm run dev`. Si modificas el código después de generar el ZIP, vuelve a comprimir los archivos fuente y sus recursos, excluyendo `node_modules`, `dist`, `.git` y el propio archivo ZIP.

## Publicación y rutas directas

La app usa `BrowserRouter`. Un hosting que sirva `dist/` debe devolver `index.html` para rutas de aplicación como `/login`, `/dashboard` o `/quienes-somos` cuando no corresponden a un archivo estático. Sin ese fallback, abrir o recargar una ruta interna puede mostrar un 404 del servidor antes de que React se ejecute. Los recursos estáticos deben seguir sirviéndose normalmente.

## Documentación oficial

- [React Router: declaración de rutas](https://reactrouter.com/start/declarative/routing)
- [React Router: navegación con enlaces y useNavigate](https://reactrouter.com/start/declarative/navigating)
- [Vite: guía de inicio](https://vite.dev/guide/)

## Evidencias incluidas

La carpeta entrega/evidencias contiene siete capturas del navegador integrado y verificacion.json con las comprobaciones realizadas y sus limites. Estas capturas no incluyen la barra de direcciones. Para cumplir ese detalle de la actividad, abre INICIAR.bat y toma las capturas finales en tu navegador mostrando la URL. La compilacion de produccion se verifico correctamente.

