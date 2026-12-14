/*
  sw.js — EL GUARDIÁN DE LA BODEGA (service worker)
  Es un pequeño ayudante que el navegador instala junto a la app. Se para en la puerta
  y, cada vez que la app pide un archivo, decide de dónde traerlo:
    • Archivos de la app (HTML, CSS, JS, íconos): primero intenta traer la versión nueva
      de internet; si no hay señal, entrega la copia guardada. Así nunca te quedas con
      una versión vieja, pero la app abre aunque estés sin datos.
    • Piezas de Firebase (gstatic.com): nunca cambian (tienen número de versión),
      así que se entregan directo de la bodega.
  Los DATOS (movimientos, metas…) no pasan por aquí: Firestore tiene su propia copia local.
*/
const BODEGA = "mis-finanzas-v1";

const ARCHIVOS_APP = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "css/estilos.css",
  "js/app.js",
  "js/firebase-config.js",
  "js/utilidades.js",
  "js/graficos.js",
  "js/metas.js",
  "js/patrimonio.js",
  "js/proyeccion.js",
  "js/recordatorios.js",
  "iconos/icono-192.png",
  "iconos/apple-touch-icon.png"
];

// 1. Al instalarse: llena la bodega con los archivos de la app
self.addEventListener("install", function (evento) {
  evento.waitUntil(
    caches.open(BODEGA).then(function (bodega) { return bodega.addAll(ARCHIVOS_APP); })
  );
  self.skipWaiting(); // empieza a trabajar sin esperar a que cierres la app
});

// 2. Al activarse: bota bodegas de versiones anteriores
self.addEventListener("activate", function (evento) {
  evento.waitUntil(
    caches.keys().then(function (nombres) {
      return Promise.all(nombres.filter(function (n) { return n !== BODEGA; })
        .map(function (n) { return caches.delete(n); }));
    }).then(function () { return self.clients.claim(); })
  );
});

// 3. Cada pedido de archivo pasa por aquí
self.addEventListener("fetch", function (evento) {
  const pedido = evento.request;
  if (pedido.method !== "GET") return; // solo copiamos lecturas
  const url = new URL(pedido.url);

  // Piezas de Firebase con versión fija → bodega primero
  if (url.hostname === "www.gstatic.com" && url.pathname.startsWith("/firebasejs/")) {
    evento.respondWith(
      caches.match(pedido).then(function (copia) {
        return copia || fetch(pedido).then(function (respuesta) {
          const duplicado = respuesta.clone();
          caches.open(BODEGA).then(function (bodega) { bodega.put(pedido, duplicado); });
          return respuesta;
        });
      })
    );
    return;
  }

  // Archivos de la propia app → internet primero, bodega si no hay señal
  if (url.origin === self.location.origin) {
    evento.respondWith(
      fetch(pedido).then(function (respuesta) {
        if (respuesta.ok) {
          const duplicado = respuesta.clone();
          caches.open(BODEGA).then(function (bodega) { bodega.put(pedido, duplicado); });
        }
        return respuesta;
      }).catch(function () {
        return caches.match(pedido, { ignoreSearch: true }).then(function (copia) {
          return copia || caches.match("index.html");
        });
      })
    );
  }
  // Todo lo demás (Firestore, inicio de sesión de Google) pasa directo, sin tocarlo.
});
