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
- **Gastos:** Comida, Transporte, Vivienda y servicios, Universidad y materiales, Salud (incluye ortodoncia), Seguros, Ropa y cuidado personal, Entretenimiento, Suscripciones, Deudas (pago de tarjeta o préstamo), Ahorro e inversión, Otros gastos.

4. **Proyección de inversión** a 8 años o más: yo pongo el aporte mensual y la tasa
   que quiero simular, y la app muestra el gráfico.
5. **Recordatorios:** transferir a mis cuentas de inversión y pagos del mes.

---

## 🧱 Plan por fases (no saltarse ninguna)

| Fase | Analogía de obra | Qué se hace | Estado |
|------|------------------|-------------|--------|
| 1. Cimientos | Planos y maqueta | HTML y CSS: las pantallas, sin funcionar todavía | ✅ Terminada |
| 2. Estructura | Columnas y vigas | JavaScript: anotar movimientos y calcular saldos (guardado local en el navegador) | ✅ Terminada |
| 3. Instalaciones | Agua y electricidad | Base de datos en la nube para sincronizar celular y compu. **Antes de elegir, Claude explica las opciones gratuitas y yo decido.** | 🚧 En curso |
| 4. Acabados | Pintura y mobiliario | Metas, patrimonio y proyección con gráficos | ⏳ Pendiente |
| 5. Entrega | Entrega de llaves | Publicarla gratis, instalarla como PWA y agregar recordatorios | ⏳ Pendiente |

**Fase actual:** 3 — Instalaciones (en curso).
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
├── index.html        ← la estructura: muros y ambientes (las 6 pantallas)
├── css/
│   └── estilos.css   ← el cuadro de acabados: colores, tamaños, espacios
└── js/
    ├── app.js              ← las instalaciones: portería, tanque, cálculos y dibujo
    └── firebase-config.js  ← la dirección del tanque en Firebase (no es secreta)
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
