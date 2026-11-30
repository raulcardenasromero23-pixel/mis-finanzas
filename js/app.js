/*
  app.js — LAS INSTALACIONES QUE HACEN FUNCIONAR LA CASA
  Si el HTML son los muros y el CSS los acabados, el JavaScript es lo que "se mueve":
  recibe lo que escribes, hace cálculos, guarda y vuelve a dibujar las pantallas.

  Orden del archivo (como las etapas de una obra):
    1. Bodega: guardar y leer los movimientos
    2. Herramientas: formatear dinero y fechas
    3. Cálculos: saldo, ingresos y gastos del mes
    4. Dibujo: mostrar los movimientos en pantalla
    5. Formulario: qué pasa al tocar "Guardar"
    6. Arranque: lo que se hace al abrir la app
*/


/* ==================== 1. BODEGA (guardado local) ====================
   localStorage es una pequeña bodega DENTRO de tu navegador.
   Lo que guardas ahí sigue ahí aunque cierres la página.
   No sale a internet: solo existe en este navegador de este dispositivo. */

// El nombre de la "estantería" donde guardamos los movimientos
const CLAVE_BODEGA = "mis-finanzas-movimientos";

// Lee los movimientos guardados. Si no hay nada, devuelve una lista vacía [].
function leerMovimientos() {
  const texto = localStorage.getItem(CLAVE_BODEGA);
  if (texto === null) {
    return [];
  }
  // La bodega solo guarda TEXTO. JSON.parse convierte ese texto de vuelta en una lista.
  return JSON.parse(texto);
}

// Guarda la lista completa de movimientos.
function guardarMovimientos(movimientos) {
  // JSON.stringify convierte la lista en texto para poder guardarla.
  localStorage.setItem(CLAVE_BODEGA, JSON.stringify(movimientos));
}


/* ==================== 2. HERRAMIENTAS ==================== */

// Convierte un número en dinero: 1234.5 → "$1,234.50"
const formatoDolares = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
function formatearDinero(numero) {
  return formatoDolares.format(numero);
}

// Convierte "2026-11-27" en "27 nov"
function formatearFecha(textoFecha) {
  const partes = textoFecha.split("-");            // ["2026", "11", "27"]
  const fecha = new Date(partes[0], partes[1] - 1, partes[2]); // en JS los meses van de 0 a 11
  return fecha.toLocaleDateString("es-EC", { day: "numeric", month: "short" }).replace(".", "");
}

// Devuelve la fecha de hoy como "2026-11-30" (el formato que usa el campo de fecha)
function fechaDeHoy() {
  const hoy = new Date();
  const anio = hoy.getFullYear();
  const mes = String(hoy.getMonth() + 1).padStart(2, "0"); // 3 → "03"
  const dia = String(hoy.getDate()).padStart(2, "0");
  return anio + "-" + mes + "-" + dia;
}

// Devuelve el mes actual como "2026-11" (sirve para saber si un movimiento es de este mes)
function mesActual() {
  return fechaDeHoy().slice(0, 7); // los primeros 7 caracteres
}


/* ==================== 3. CÁLCULOS ====================
   Un movimiento se ve así:
   { id: 1732990000000, tipo: "gasto", monto: 4.5, categoria: "Comida",
     fecha: "2026-11-27", nota: "Almuerzo en la U" }                        */

// Saldo = todos los ingresos − todos los gastos (de siempre, no solo del mes)
function calcularSaldo(movimientos) {
  let saldo = 0;
  for (const mov of movimientos) {        // "para cada movimiento de la lista..."
    if (mov.tipo === "ingreso") {
      saldo = saldo + mov.monto;
    } else {
      saldo = saldo - mov.monto;
    }
  }
  return saldo;
}

// Suma solo los INGRESOS de este mes
function calcularIngresosDelMes(movimientos) {
  let total = 0;
  for (const mov of movimientos) {
    // Dos condiciones a la vez (&& significa "y"): que sea ingreso Y que sea de este mes
    if (mov.tipo === "ingreso" && mov.fecha.startsWith(mesActual())) {
      total = total + mov.monto;
    }
  }
  return total;
}

// ✏️ Función escrita por mí (Fase 2): suma solo los GASTOS de este mes
function calcularGastosDelMes(movimientos) {
  let total = 0;                                  // empezamos la cuenta en cero
  for (const mov of movimientos) {                // revisamos cada movimiento, uno por uno
    if (mov.tipo === "gasto" && mov.fecha.startsWith(mesActual())) {   // ¿es gasto Y de este mes?
      total = total + mov.monto;                  // si sí, lo sumamos
    }
  }
  return total;                                   // entregamos el resultado (al final)
}


/* ==================== 4. DIBUJO EN PANTALLA ==================== */

// Fabrica UNA fila (<li>) de la lista a partir de un movimiento.
// Es como una prefabricada: siempre la misma forma, distinto contenido.
function crearFila(mov, conBotonBorrar) {
  const fila = document.createElement("li");
  fila.className = "item";

  // Columna izquierda: categoría y detalle
  const info = document.createElement("div");
  const titulo = document.createElement("p");
  titulo.className = "item-titulo";
  titulo.textContent = mov.categoria;
  const detalle = document.createElement("p");
  detalle.className = "item-detalle";
  detalle.textContent = formatearFecha(mov.fecha) + (mov.nota ? " · " + mov.nota : "");
  info.append(titulo, detalle);

  // Columna derecha: el monto, verde si es ingreso y rojo si es gasto
  const monto = document.createElement("p");
  if (mov.tipo === "ingreso") {
    monto.className = "monto positivo";
    monto.textContent = "+" + formatearDinero(mov.monto);
  } else {
    monto.className = "monto negativo";
    monto.textContent = "−" + formatearDinero(mov.monto);
  }

  const derecha = document.createElement("div");
  derecha.className = "item-derecha";
  derecha.append(monto);

  // Botón para borrar (solo en el historial), por si te equivocas al anotar
  if (conBotonBorrar) {
    const boton = document.createElement("button");
    boton.className = "boton-borrar";
    boton.textContent = "×";
    boton.setAttribute("aria-label", "Borrar movimiento");
    boton.addEventListener("click", function () {
      borrarMovimiento(mov.id);
    });
    derecha.append(boton);
  }

  fila.append(info, derecha);
  return fila;
}

// Llena una lista (<ul>) con varios movimientos
function dibujarLista(idLista, movimientos, conBotonBorrar) {
  const lista = document.getElementById(idLista);
  lista.innerHTML = ""; // primero la vaciamos (demolemos lo anterior)

  if (movimientos.length === 0) {
    const vacio = document.createElement("li");
    vacio.className = "vacio";
    vacio.textContent = "Aún no hay movimientos. Anota el primero en ✏️ Anotar.";
    lista.append(vacio);
    return;
  }

  for (const mov of movimientos) {
    lista.append(crearFila(mov, conBotonBorrar));
  }
}

// Vuelve a dibujar TODO lo que depende de los movimientos.
// Se llama al abrir la app y cada vez que algo cambia.
function actualizarPantallas() {
  const movimientos = leerMovimientos();

  // Ordenamos del más reciente al más antiguo
  movimientos.sort(function (a, b) {
    return b.fecha.localeCompare(a.fecha) || b.id - a.id;
  });

  // Título con el nombre del mes: "Resumen de noviembre"
  const nombreMes = new Date().toLocaleDateString("es-EC", { month: "long" });
  document.getElementById("titulo-resumen").textContent = "Resumen de " + nombreMes;

  // Números del Inicio
  document.getElementById("saldo").textContent = formatearDinero(calcularSaldo(movimientos));
  document.getElementById("ingresos-mes").textContent = "+" + formatearDinero(calcularIngresosDelMes(movimientos));
  document.getElementById("gastos-mes").textContent = "−" + formatearDinero(calcularGastosDelMes(movimientos));

  // Listas: los 3 más recientes en Inicio, todos en el Historial
  dibujarLista("lista-ultimos", movimientos.slice(0, 3), false);
  dibujarLista("lista-historial", movimientos, true);
}

// Borra un movimiento por su id
function borrarMovimiento(id) {
  if (!confirm("¿Borrar este movimiento?")) {
    return;
  }
  const movimientos = leerMovimientos();
  // filter = "quédate solo con los que NO tengan ese id"
  const restantes = movimientos.filter(function (mov) {
    return mov.id !== id;
  });
  guardarMovimientos(restantes);
  actualizarPantallas();
}


/* ==================== 5. FORMULARIO ==================== */

const formulario = document.getElementById("form-movimiento");

// "Escuchar" el envío: cuando tocas Guardar, se ejecuta esta función
formulario.addEventListener("submit", function (evento) {
  // Sin esto, el navegador recargaría la página (comportamiento antiguo de los formularios)
  evento.preventDefault();

  // Leemos lo que escribiste en cada casilla
  const nuevo = {
    id: Date.now(), // número único: los milisegundos desde 1970
    tipo: document.querySelector('input[name="tipo"]:checked').value,
    monto: Number(document.getElementById("monto").value),
    categoria: document.getElementById("categoria").value,
    fecha: document.getElementById("fecha").value,
    nota: document.getElementById("nota").value.trim()
  };

  // Lo agregamos a la lista guardada
  const movimientos = leerMovimientos();
  movimientos.push(nuevo);
  guardarMovimientos(movimientos);

  // Limpiamos el formulario para el siguiente (pero dejamos la fecha de hoy)
  document.getElementById("monto").value = "";
  document.getElementById("nota").value = "";
  document.getElementById("fecha").value = fechaDeHoy();

  actualizarPantallas();
});


/* ==================== 6. ARRANQUE ==================== */
document.getElementById("fecha").value = fechaDeHoy(); // la fecha viene puesta con hoy
actualizarPantallas();
