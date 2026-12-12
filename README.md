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

Abre la dirección local que muestre Vite en la terminal. Mantén esa terminal abierta mientras utilices la aplicación. Usa Node.js 24 (la versión indicada en `.nvmrc`) y npm.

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
| `/registro` | `Register.jsx` | Crear cuenta desde el acceso |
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

## Acceso y datos reales

El frontend se conecta al servidor GraphQL que está en `../graphql-auth-api/graphql-auth-api`, usando `VITE_GRAPHQL_URL` del archivo local `.env`. La sesión se guarda en el almacenamiento local del navegador con Zustand; las rutas `/dashboard`, perfil y administración requieren un token válido.

El dashboard obtiene la cuenta y el perfil desde `me`. El formulario de perfil guarda sus cambios en GraphQL. La sección de administración solo se muestra a cuentas con rol `ADMIN` y permite desactivar otras cuentas. Las contraseñas no se guardan en el frontend.

Para activar el backend, completa `MONGODB_URI`, `JWT_SECRET` y `ADMIN_PASSWORD` en el `.env` de la carpeta del servidor, inicia MongoDB y ejecuta allí `npm run seed:admin` y `npm run dev`. Luego, en otra terminal, inicia este frontend con `npm run dev`. La URL GraphQL por defecto es `http://localhost:4000/`.

## Correspondencia con la evaluación

| Criterio | Ponderación | Implementación a revisar |
| --- | --- | --- |
| Configuración base | 15 % | `react-router` en dependencias; `BrowserRouter` en `src/main.jsx`; vistas en `src/pages/` |
| Declaración de rutas | 20 % | Las seis rutas y el comodín en `src/App.jsx` |
| Enlaces en la landing | 25 % | `Link` hacia Login, Quiénes Somos, Términos y Condiciones |
| Login → Dashboard | 25 % | Login/registro GraphQL, Zustand y rutas protegidas |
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

La carpeta entrega/evidencias contiene capturas previas a la integración con GraphQL. Para nuevas evidencias, inicia primero el backend y el frontend, crea una cuenta de prueba y captura las pantallas con la barra de direcciones visible.
## Repositorio de GitHub

Nombre del repositorio: **proyecto-toledo**. La aplicación se llama **ParkSmart Campus**.

El proyecto incluye el código fuente, `package-lock.json` y las evidencias. Git excluye `node_modules/`, `dist/`, archivos `.env`, ZIP de entrega y la carpeta local `referencias/`. Las referencias originales permanecen en el equipo y no son necesarias para ejecutar la aplicación.

Para instalar exactamente las dependencias registradas después de clonar el repositorio:

```bash
npm ci
npm run dev
```

Antes de subir cambios:

```bash
npm run build
git status
git add .
git commit -m "Actualizar ParkSmart Campus"
git push -u origin main
```

Si ya tienes un commit preparado, basta con `git push -u origin main`. Estos comandos requieren Git instalado y acceso a la cuenta del repositorio. El remoto `origin` ya está configurado en la copia local; puedes comprobarlo con `git remote -v`.

Subir el código a GitHub no publica automáticamente la aplicación como sitio web. Para ejecutar la aplicación se usa Vite, como se explica arriba.

Las cuentas solo pueden registrarse e iniciar sesión con los dominios institucionales @cbtis122.edu.mx o @dgeti.sems.gob.mx; el backend aplica la misma regla. Configura ADMIN_EMAIL con uno de esos dominios antes de crear el administrador. La portada usa una fotografía del portal oficial y enlaza a la ubicación del plantel. No se encontró un plano oficial verificable del estacionamiento, así que no se muestran cajones ni disponibilidad inventados.

