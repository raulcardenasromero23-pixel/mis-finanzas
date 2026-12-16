# CLAUDE.md — Mi app de finanzas personales

> Este archivo es el **plano maestro** del proyecto. Claude lo lee al empezar cada sesión,
> así como un maestro de obra revisa los planos antes de empezar la jornada.

---

## 👤 Quién soy
- Estudiante de arquitectura en Ecuador.
- Nunca he programado en serio: **estoy aprendiendo mientras construyo**.
- Idioma de trabajo: **español**.

---

## 🏠 Qué es la app
Una app de finanzas **solo para mí**, que uso en el celular y en la compu, como **PWA**
(una página web que se puede instalar como si fuera una app).

- **Moneda:** dólares (USD). Formato: punto para decimales y coma para miles → `$1,234.56`.
- **Usuario:** solo yo (no hace falta registro de varios usuarios).

### Funciones
1. **Movimientos:** anotar ingresos y gastos con monto, categoría, fecha y nota.
2. **Metas** con barra de progreso. Yo defino el monto objetivo de cada una:
   - Fondo de emergencia
   - Pago de ortodoncia
   - Seguro médico
   - Inversión
3. **Patrimonio mensual:** activos − pasivos, y su evolución en un gráfico.
   - Activos (lo que tengo): banco, efectivo, inversiones.
   - Pasivos (lo que debo): tarjeta de crédito, préstamos, otras deudas.
### Categorías iniciales (propuestas por Claude, se pueden editar)
- **Ingresos:** Sueldo / trabajo, Freelance / proyectos, Regalos / mesada, Rendimientos de inversión, Otros ingresos.
- **Gastos:** Comida, Transporte, Vivienda y servicios, Universidad y materiales, Salud (incluye ortodoncia), Seguros, Ropa y cuidado personal, Entretenimiento, Suscripciones, Deudas (pago de tarjeta o préstamo), Otros gastos.
- **Ahorro** (tercer tipo, no es gasto): va a una de mis metas.

4. **Proyección de inversión** a 8 años o más: yo pongo el aporte mensual y la tasa
   que quiero simular, y la app muestra el gráfico.
5. **Recordatorios:** transferir a mis cuentas de inversión y pagos del mes.

---

## 🧱 Plan por fases (no saltarse ninguna)

| Fase | Analogía de obra | Qué se hace | Estado |
|------|------------------|-------------|--------|
| 1. Cimientos | Planos y maqueta | HTML y CSS: las pantallas, sin funcionar todavía | ✅ Terminada |
| 2. Estructura | Columnas y vigas | JavaScript: anotar movimientos y calcular saldos (guardado local en el navegador) | ✅ Terminada |
| 3. Instalaciones | Agua y electricidad | Base de datos en la nube para sincronizar celular y compu. **Antes de elegir, Claude explica las opciones gratuitas y yo decido.** | ✅ Terminada |
| 4. Acabados | Pintura y mobiliario | Metas, patrimonio y proyección con gráficos | ✅ Terminada |
| 5. Entrega | Entrega de llaves | Publicarla gratis, instalarla como PWA y agregar recordatorios | ✅ Terminada |

**Fase actual:** ✅ Las 5 fases terminadas (14 dic 2026). La app está en uso; desde aquí solo mejoras y arreglos.

### Decisiones de la Fase 3
- Sincronización probada y funcionando en celular (iPhone) y compu (13 dic 2026).
- **Decisión (30 nov 2026):** base de datos en la nube = **Firebase** (Firestore + inicio de sesión con Google), plan gratuito Spark.
  Motivos: funciona sin internet, no se pausa por inactividad, guarda los datos con la misma forma que los movimientos de la Fase 2.
- **Decisión (13 dic 2026):** al entrar por primera vez, la app PREGUNTA antes de subir los movimientos guardados en el navegador.
- **Decisión (13 dic 2026):** publicar ya en **GitHub Pages** (repo público) para poder probar el inicio de sesión con Google.
  Solo se adelanta la publicación; la instalación como PWA y los recordatorios siguen en la Fase 5.
- **Decisión (13 dic 2026):** en el iPhone la ventana de Google falla (Safari separa el almacenamiento entre sitios:
  "missing initial state"). Solución elegida: **correo + contraseña** como segunda puerta. La contraseña se
  agrega a la MISMA cuenta de Google desde "👤 Mi cuenta" (linkWithCredential), así los datos son los mismos.
- Datos en Firestore: `usuarios/{uid}/movimientos/{id}`. Reglas: cada usuario solo lee/escribe su carpeta.
> Claude actualiza esta tabla cuando yo confirmo con "ok" que una fase terminó.

### Decisiones de la Fase 4 (tomadas por Claude, 13 dic 2026)
- **Gráficos sin librerías externas:** se dibujan con SVG propio (`js/graficos.js`). Así no se conecta ningún servicio nuevo.
- **Código dividido en archivos** por tema (metas, patrimonio, proyección, gráficos, utilidades) para que `app.js` no crezca sin control.
- **Metas** en Firestore `usuarios/{uid}/metas/{id}` = { id, nombre, objetivo, ahorrado, orden }.
  - No se crean solas: la pantalla vacía ofrece el botón "Crear mis 4 metas" (objetivo en $0 para que yo lo defina).
  - Aportar/Retirar usa `increment()` (suma en el servidor: no se pierde nada si uso dos dispositivos a la vez). No se puede retirar más de lo ahorrado.
  - Los aportes a metas NO crean movimientos automáticamente (son "apartados", no gastos). Se puede cambiar más adelante.
  - Se puede pasar del 100%: la barra se llena en verde y dice "¡Meta cumplida!".
- **Patrimonio** en `usuarios/{uid}/patrimonio/{AAAA-MM}` = { mes, banco, efectivo, inversiones, tarjeta, prestamos, otrasDeudas }.
  - Un registro por mes (el id es el mes: guardar dos veces el mismo mes lo actualiza).
  - El gráfico muestra neto, activos y pasivos desde que hay 2 meses. Muestra el cambio vs el mes anterior.
- **Proyección:** interés compuesto mensual con tasa mensual equivalente: (1 + tasa anual)^(1/12) − 1, aporte al final de cada mes.
  - Se agregó "Monto inicial". Años entre 1 y 50 (por defecto 8). Tabla año por año + gráfico de valor vs lo aportado.
  - No se guarda en la nube; los últimos números se recuerdan en el navegador.
- Las reglas de Firestore ya cubren `metas` y `patrimonio` (regla `usuarios/{uid}/{documento=**}`): no hubo que cambiar nada en Firebase.
- Probado con un Firebase simulado en memoria (la sesión de Claude no llega a los servidores de Google).

### Decisiones de la Fase 5 (tomadas por Claude, 14 dic 2026)
- **PWA:** `manifest.webmanifest` (nombre "Mis Finanzas", ícono verde con "$", pantalla completa) + `sw.js` (service worker).
  - Archivos de la app: **primero internet, si no hay señal la copia guardada** → nunca se queda pegada una versión vieja.
  - Piezas de Firebase (gstatic, versión fija 13.4.0): se guardan en la bodega y se entregan desde ahí. Los datos no pasan por el service worker.
  - Si se agrega un archivo JS nuevo, sumarlo a la lista `ARCHIVOS_APP` de `sw.js` y subir la versión de `BODEGA`.
- **iPhone:** la app instalada guarda su sesión aparte de Safari → hay que entrar UNA vez dentro de la app con correo + contraseña.
- **Recordatorios** en Firestore `usuarios/{uid}/recordatorios/{id}` = { id, titulo, dia (1–31), monto (0 = sin monto), ultimoHecho ("AAAA-MM" o null), orden }.
  - Se repiten cada mes: marcar la casilla guarda el mes actual; al cambiar de mes vuelven a "pendiente" solos.
  - Día 29–31 en meses más cortos → se usa el último día del mes.
  - Estados: hecho / toca hoy / toca mañana / faltan N días (amarillo si faltan ≤ 3) / atrasado N días (rojo).
  - 🔔 muestra un numerito rojo con los atrasados + los que tocan en ≤ 3 días. Inicio muestra el más urgente.
  - No se crean solos: botón "Crear los sugeridos" (Transferir a inversión día 1, Pagar tarjeta día 15, Cuota de ortodoncia día 20, sin montos).
- **Avisos:** las notificaciones push reales necesitan un servidor (Cloud Functions = plan Blaze de pago) y en iPhone son poco confiables.
  En su lugar: botón **"📅 Agregar a mi calendario"** que descarga un archivo `.ics` con repetición mensual y alarma a las 9:00.
  Gratis, sin servicios nuevos, y el aviso lo da el calendario del celular. Si se edita un recordatorio, hay que volver a agregarlo.
- Las reglas de Firestore ya cubren `recordatorios`: no hubo que cambiar nada en Firebase.
- Probado con el Firebase simulado: estados, numerito, casilla, edición, día 31, archivo .ics y service worker activo (14 archivos guardados).

- Probado por mí: instalada en el iPhone desde Safari y funcionando (14 dic 2026).

### Mejoras después de la entrega
- **16 dic 2026 — Categorías según el tipo:** al elegir "Gasto" el menú muestra solo categorías de gastos; al elegir "Ingreso", solo las de ingresos.
  Los grupos se quitan y se ponen del menú con JavaScript (el iPhone no esconde opciones con CSS). `sw.js` pasó a `mis-finanzas-v2`.
- **16 dic 2026 — Tercer tipo de movimiento "💰 Ahorro"** (mover plata a una meta: no es gasto).
  - En ✏️ Anotar: Gasto · Ingreso · 💰 Ahorro. Con Ahorro, el menú dice "¿A qué meta va?" y muestra mis metas.
  - Se guarda como `{ tipo: "ahorro", monto, categoria: nombre de la meta, metaId, fecha, nota }` y en el mismo lote (`writeBatch`) le suma el monto a la meta con `increment()`.
  - Baja el **Saldo disponible**, NO suma a **Gastos**. Inicio tiene una tercera tarjeta azul **Ahorrado** (del mes).
  - Borrar un ahorro le resta ese monto a su meta (sin dejarla en negativo). Si no hay metas, avisa que primero se creen.
  - Se quitó "Ahorro e inversión" de las categorías de gastos (los movimientos viejos con ese nombre se quedan como estaban).
  - Patrimonio no cambia: al final del mes se actualiza banco (−) e inversiones (+), como siempre. `sw.js` pasó a `mis-finanzas-v3`.
- **16 dic 2026 — `.nojekyll`:** la publicación del "Ahorro" falló por un error temporal de GitHub (503) en el paso Jekyll.
  Con el archivo vacío `.nojekyll`, GitHub Pages publica los archivos tal cual, sin ese paso (más rápido y con menos cosas que fallen).
  Si algo no aparece en el celular: revisar en GitHub → pestaña **Actions** que la última publicación esté en verde.

### 🚀 Modo de trabajo desde la Fase 4 (pedido mío, 13 dic 2026)
- **Sin modo enseñanza:** Claude construye por su cuenta, sin esperar mis respuestas ni dejarme partes para escribir.
- Toma decisiones razonables y las **anota** en "Decisiones de la Fase N".
- Solo me pregunta lo urgente: credenciales, gastar dinero, borrar datos, o pasos que solo yo puedo hacer en mis cuentas.
- Este modo reemplaza a "Cómo enseñar" y "Cómo avanzar" mientras siga vigente. Las reglas de privacidad siguen igual.

---

## 📐 Reglas para trabajar conmigo

### Cómo enseñar
- Explícame **en español**, con **analogías de arquitectura**, qué hace cada archivo
  y cada bloque de código importante.
- Cuando me des instrucciones de cómo hacer algo (instalar, publicar, configurar),
  haz una **guía visual paso a paso**.
- Si mi pedido es ambiguo o pobre, **dímelo y hazme preguntas** antes de actuar.

### Cómo avanzar
- Trabaja **una sola fase a la vez**.
- **Espera mi "ok"** antes de pasar a la siguiente fase.
- En cada fase, **deja una pequeña parte para que yo la escriba**:
  - Dime exactamente qué parte me toca y dónde va.
  - Si me trabo, dame **pistas graduales** (primero una pista suave, luego más concreta),
    no la solución completa de golpe.
  - **Revisa lo que hice**: qué está bien, qué corregir y por qué.
- Al terminar cada fase, dame un **resumen corto de lo que aprendí**
  (y guárdalo en la sección "Bitácora de aprendizaje" de abajo).

### Cómo escribir el código
- Código **simple** y **comentado en español**.
- **Nada de frameworks** (React, Vue, etc.) hasta que haga falta.
  Si hace falta uno, **explícame por qué** antes de usarlo.
- Preferir HTML, CSS y JavaScript "puros" (vanilla).
- Nombres de archivos y carpetas claros y en minúsculas.

### Privacidad y seguridad (no negociable)
- **Nunca subas mis datos** a ningún lado sin preguntarme primero.
- **Nunca conectes servicios externos** (bases de datos, APIs, hosting, librerías de internet)
  sin preguntarme primero y explicarme qué implica.
- Mis datos financieros reales no se escriben en el código ni en ejemplos;
  usar datos de prueba inventados.

---

## 🗂️ Estructura de archivos
> Se irá llenando a medida que avancen las fases. Claude explica cada archivo nuevo.

```
mis-finanzas/
├── README.md         ← la placa de la obra: nombre y descripción del proyecto
├── CLAUDE.md         ← este plano maestro
├── index.html        ← la estructura: muros y ambientes (portería + 7 pantallas)
├── manifest.webmanifest ← la ficha técnica para instalarla como app (nombre, ícono, colores)
├── sw.js             ← el guardián de la bodega: permite instalarla y abrirla sin señal
├── iconos/           ← íconos de la app (192, 512, maskable y el del iPhone)
├── css/
│   └── estilos.css   ← el cuadro de acabados: colores, tamaños, espacios
└── js/
    ├── app.js              ← el tablero principal: portería, movimientos y arranque
    ├── firebase-config.js  ← la dirección del tanque en Firebase (no es secreta)
    ├── utilidades.js       ← la caja de herramientas: dinero, fechas, mensajes
    ├── graficos.js         ← el dibujante: gráficos de líneas en SVG
    ├── metas.js            ← metas de ahorro con barra de progreso
    ├── patrimonio.js       ← balance mensual (activos − pasivos) y su gráfico
    ├── proyeccion.js       ← simulador de inversión a N años
    └── recordatorios.js    ← pagos y transferencias del mes + archivo de calendario
```

---

## 📒 Bitácora de aprendizaje
> Resumen de lo aprendido al cerrar cada fase.

### Fase 1 — Cimientos (HTML y CSS)
1. HTML es la estructura (muros y ambientes); CSS son los acabados. Cada uno en su archivo.
2. Las etiquetas se abren y se cierran, como un muro con inicio y final: `<p>...</p>`.
3. Las clases son tipos repetibles, como las ventanas V1 y V2 de un plano.
4. El CSS necesita medidas exactas, como una cota (`30%`, `12px`), no palabras como "grande".
5. Los datos de una pantalla deben coincidir entre sí, como la planta con el corte.
6. Git guarda versiones con fecha y nota (commit) y las lleva a GitHub (push).
- Mi parte: la tarjeta de la meta "Seguro médico" (lo logré en el 3er intento, con 2 pistas).

### Fase 2 — Estructura (JavaScript)
1. JavaScript es lo que hace que las cosas pasen: recibe datos, calcula y vuelve a dibujar.
2. El `id` en el HTML es como el número de ambiente en un plano: así JS sabe dónde escribir.
3. `localStorage` es una bodega dentro del navegador: guarda texto, sobrevive al cerrar y no sale a internet.
4. El bucle `for` revisa una lista elemento por elemento, como revisar facturas una por una.
5. `if` toma decisiones; `&&` exige dos condiciones a la vez.
6. `return` entrega el resultado y termina la función: lo que va después no se ejecuta.
7. JavaScript solo entiende instrucciones exactas, como un plano necesita cotas.
- Mi parte: la función `calcularGastosDelMes` (lo logré en el 2do intento, con 2 pistas).

### Fase 3 — Instalaciones (Firebase)
1. Una base de datos en la nube es un tanque elevado común: el celular y la compu se conectan al mismo.
2. `import` trae piezas de otros archivos o servidores (las "tuberías" de Firebase desde gstatic.com).
3. La portería (Authentication) dice quién eres; las reglas de Firestore dicen qué puertas abres. El `firebaseConfig` es solo la dirección: no es secreto.
4. `onSnapshot` es un sensor de nivel: Firebase avisa solo cuando algo cambia, aunque sea en otro dispositivo.
5. Firestore guarda una copia local: la app funciona sin señal y sube los cambios después.
6. Publicar en GitHub Pages da una dirección `https://`; el navegador guarda copias viejas (recarga forzada: Ctrl+Shift+R).
7. Safari separa el almacenamiento entre sitios y rompe la ventanita de Google → se agregó una segunda llave (correo + contraseña) a la misma cuenta.
8. Los nombres en código deben ser exactos, letra por letra (`signOut`, no `signoffWithPopup`).
- Mi parte: el botón "Salir" (lo logré en el 3er intento, con 3 pistas).

### Fase 4 — Acabados (metas, patrimonio, proyección)
1. El código se separa en archivos por tema, como los planos por especialidad (estructural, eléctrico, sanitario).
2. Un gráfico SVG es un dibujo con coordenadas, como un plano a escala: se calcula dónde va cada punto.
3. `increment()` suma en el servidor: dos dispositivos aportando a la vez no se pisan.
4. El interés compuesto mensual usa la tasa equivalente (1 + tasa anual)^(1/12) − 1.
- Construida por Claude sin modo enseñanza (pedido mío).

### Fase 5 — Entrega (PWA y recordatorios)
1. El `manifest` es la ficha técnica de la app: nombre, ícono y colores para instalarla.
2. El service worker es un bodeguero en la puerta: trae lo nuevo de internet y, sin señal, entrega la copia guardada.
3. En el iPhone, la app instalada tiene su propia sesión, aparte de Safari: hay que entrar una vez dentro de ella.
4. Las notificaciones push necesitan un servidor de pago; un archivo `.ics` deja que el calendario del celular haga los avisos gratis.
5. Un recordatorio mensual no se borra: guarda el último mes en que se hizo y vuelve a "pendiente" solo.
- Construida por Claude sin modo enseñanza. Instalada y probada por mí en el iPhone.
