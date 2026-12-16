/*
  app.js — LAS INSTALACIONES QUE HACEN FUNCIONAR LA CASA
  Si el HTML son los muros y el CSS los acabados, el JavaScript es lo que "se mueve":
  recibe lo que escribes, hace cálculos, guarda y vuelve a dibujar las pantallas.

  Orden del archivo (como las etapas de una obra):
    0. Conexión con Firebase (Fase 3): las tuberías hacia el tanque en la nube
    1. Tanque: guardar, borrar y escuchar los movimientos
    2. Herramientas: formatear dinero y fechas
    3. Cálculos: saldo, ingresos y gastos del mes
    4. Dibujo: mostrar los movimientos en pantalla
    5. Formulario: qué pasa al tocar "Guardar"
    6. Portería: entrar y salir (con Google o con correo y contraseña)
    7. Mudanza: subir los movimientos que estaban guardados en este navegador
    8. Arranque

  Fase 4: metas, patrimonio y proyección viven en sus propios archivos
  (js/metas.js, js/patrimonio.js, js/proyeccion.js) y los gráficos en js/graficos.js.
*/


/* ==================== 0. CONEXIÓN CON FIREBASE ====================
   "import" trae piezas de otro archivo. Las tres primeras vienen de los servidores
   de Google (gstatic.com): son las tuberías oficiales de Firebase.
   La versión (13.4.0) está fija para que la app no cambie sola de un día para otro. */
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
  getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut,
  signInWithEmailAndPassword, sendPasswordResetEmail,
  EmailAuthProvider, linkWithCredential, updatePassword
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  collection, doc, setDoc, deleteDoc, onSnapshot, writeBatch, increment
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";
import { formatearDinero, formatearFecha, fechaDeHoy, mesActual } from "./utilidades.js";
import { conectarMetas, desconectarMetas, prepararFormularioMetas, alCambiarMetas } from "./metas.js";
import { conectarPatrimonio, desconectarPatrimonio, prepararFormularioPatrimonio } from "./patrimonio.js";
import { prepararProyeccion } from "./proyeccion.js";
import { conectarRecordatorios, desconectarRecordatorios, prepararRecordatorios } from "./recordatorios.js";

// Encendemos Firebase con la dirección de tu proyecto
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);   // la portería

// El tanque. persistentLocalCache = guarda una copia en el dispositivo,
// así la app funciona SIN internet y sube los cambios cuando vuelve la señal.
const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
});


/* ==================== 1. TANQUE (Firestore) ====================
   Cada movimiento se guarda como una "ficha" en:
     usuarios / {tu id} / movimientos / {id del movimiento}
   Las reglas de seguridad que publicaste solo te dejan abrir TU carpeta. */

let usuarioActual = null;        // quién entró (null = nadie)
let movimientosActuales = [];    // copia en memoria de lo que hay en el tanque
let dejarDeEscuchar = null;      // para "cerrar la llave" al salir

// La "carpeta" de movimientos del usuario que entró
function carpetaMovimientos() {
  return collection(db, "usuarios", usuarioActual.uid, "movimientos");
}

// Devuelve los movimientos (una copia, para no desordenar la original)
function leerMovimientos() {
  return movimientosActuales.slice();
}

// Guarda UN movimiento en el tanque
function guardarMovimiento(mov) {
  // doc(carpeta, id) = "la ficha con este número dentro de la carpeta"
  setDoc(doc(carpetaMovimientos(), String(mov.id)), mov).catch(mostrarErrorTanque);
  // No esperamos la respuesta del servidor: Firebase lo muestra al instante
  // y lo sube por detrás (o cuando vuelva la señal).
}

// Borra UN movimiento del tanque
function borrarDelTanque(id) {
  deleteDoc(doc(carpetaMovimientos(), String(id))).catch(mostrarErrorTanque);
}

// "Escuchar" el tanque: cada vez que algo cambia (aquí o en otro dispositivo),
// Firebase nos avisa y volvemos a dibujar las pantallas.
function empezarAEscuchar() {
  dejarDeEscuchar = onSnapshot(carpetaMovimientos(), function (foto) {
    // "foto" es una fotografía del contenido actual de la carpeta
    movimientosActuales = foto.docs.map(function (ficha) {
      return ficha.data();
    });
    actualizarPantallas();
  }, mostrarErrorTanque);
}

function mostrarErrorTanque(error) {
  console.error(error);
  alert("No se pudo conectar con el tanque de datos: " + error.message);
}


/* ==================== 2. HERRAMIENTAS ====================
   formatearDinero, formatearFecha, fechaDeHoy y mesActual ahora viven en
   js/utilidades.js (la caja de herramientas compartida) y se traen con "import". */


/* ==================== 3. CÁLCULOS ====================
   Un movimiento se ve así:
   { id: 1732990000000, tipo: "gasto", monto: 4.5, categoria: "Comida",
     fecha: "2026-11-27", nota: "Almuerzo en la U" }
   Un ahorro (mejora del 16 dic) además dice a qué meta fue:
   { id: ..., tipo: "ahorro", monto: 150, categoria: "Inversión", metaId: "inicial-4", fecha, nota } */

// Saldo = todos los ingresos − todos los gastos − todo lo ahorrado (de siempre, no solo del mes).
// Lo ahorrado resta porque ya no está disponible para gastar (se fue a una meta).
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

// Suma lo que mandaste a tus metas este mes (tipo "ahorro": NO es gasto)
function calcularAhorradoDelMes(movimientos) {
  let total = 0;
  for (const mov of movimientos) {
    if (mov.tipo === "ahorro" && mov.fecha.startsWith(mesActual())) {
      total = total + mov.monto;
    }
  }
  return total;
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
  titulo.textContent = (mov.tipo === "ahorro" ? "💰 " : "") + mov.categoria;
  const detalle = document.createElement("p");
  detalle.className = "item-detalle";
  detalle.textContent = formatearFecha(mov.fecha) + (mov.nota ? " · " + mov.nota : "");
  info.append(titulo, detalle);

  // Columna derecha: el monto, verde si es ingreso y rojo si es gasto
  const monto = document.createElement("p");
  if (mov.tipo === "ingreso") {
    monto.className = "monto positivo";
    monto.textContent = "+" + formatearDinero(mov.monto);
  } else if (mov.tipo === "ahorro") {
    monto.className = "monto ahorro";          // azul: se guardó, no se gastó
    monto.textContent = "→ " + formatearDinero(mov.monto);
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
      borrarMovimiento(mov);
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
// Se llama cada vez que el tanque avisa que algo cambió.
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
  document.getElementById("ahorrado-mes").textContent = formatearDinero(calcularAhorradoDelMes(movimientos));

  // Listas: los 3 más recientes en Inicio, todos en el Historial
  dibujarLista("lista-ultimos", movimientos.slice(0, 3), false);
  dibujarLista("lista-historial", movimientos, true);
}

// Borra un movimiento (pregunta antes).
// Si era un ahorro, también le resta ese monto a su meta, para que todo cuadre.
function borrarMovimiento(mov) {
  const meta = mov.tipo === "ahorro" ? metasActuales.find(function (m) { return m.id === mov.metaId; }) : null;
  let pregunta = "¿Borrar este movimiento?";
  if (meta) {
    pregunta = "¿Borrar este ahorro?\nTambién se restará " + formatearDinero(mov.monto) + " de la meta \"" + meta.nombre + "\".";
  }
  if (!confirm(pregunta)) {
    return;
  }
  if (meta) {
    // Lote: se borra el movimiento Y se descuenta de la meta, las dos cosas juntas
    const lote = writeBatch(db);
    lote.delete(doc(carpetaMovimientos(), String(mov.id)));
    const resta = Math.min(mov.monto, meta.ahorrado); // nunca dejar la meta en negativo
    lote.update(doc(db, "usuarios", usuarioActual.uid, "metas", meta.id), { ahorrado: increment(-resta) });
    lote.commit().catch(mostrarErrorTanque);
    return;
  }
  borrarDelTanque(mov.id);
  // No hace falta redibujar aquí: el tanque avisa del cambio y se redibuja solo.
}


/* ==================== 5. FORMULARIO ==================== */

const formulario = document.getElementById("form-movimiento");

/* Categorías según el tipo: si eliges "Gasto" solo ves las de gastos, y si eliges
   "Ingreso" solo las de ingresos. Como un armario con dos cajones: guardamos los dos
   grupos aparte y en el menú ponemos solo el cajón que toca.
   (Se quitan y se ponen de verdad porque el iPhone no sabe esconder opciones con CSS.) */
const selectorCategoria = document.getElementById("categoria");
const gruposDeCategorias = {
  gasto: document.getElementById("grupo-gasto"),
  ingreso: document.getElementById("grupo-ingreso"),
  ahorro: document.getElementById("grupo-ahorro")     // tercer cajón: tus metas
};
const rotuloCategoria = document.getElementById("rotulo-categoria");
let metasActuales = [];   // copia de tus metas (la manda js/metas.js cada vez que cambian)

function mostrarCategoriasDe(tipo) {
  selectorCategoria.innerHTML = "";                        // vaciamos el menú
  selectorCategoria.appendChild(gruposDeCategorias[tipo]); // ponemos solo el grupo que toca
  selectorCategoria.selectedIndex = 0;                     // y elegimos la primera opción
  rotuloCategoria.textContent = tipo === "ahorro" ? "¿A qué meta va?" : "Categoría";
}

// Cada vez que cambian tus metas, rehacemos el cajón "Mis metas"
alCambiarMetas(function (metas) {
  metasActuales = metas;
  const grupo = gruposDeCategorias.ahorro;
  const elegida = selectorCategoria.value;
  grupo.innerHTML = "";
  for (const meta of metas) {
    const opcion = document.createElement("option");
    opcion.value = meta.id;            // guardamos el id para encontrar la meta exacta
    opcion.textContent = meta.nombre;
    grupo.append(opcion);
  }
  // Si estabas en "Ahorro", dejamos elegida la misma meta de antes
  if (document.getElementById("tipo-ahorro").checked) {
    selectorCategoria.value = elegida;
    if (selectorCategoria.selectedIndex < 0) selectorCategoria.selectedIndex = 0;
  }
});

for (const opcion of document.querySelectorAll('input[name="tipo"]')) {
  opcion.addEventListener("change", function () {
    mostrarCategoriasDe(opcion.value);
  });
}
mostrarCategoriasDe(document.querySelector('input[name="tipo"]:checked').value);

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

  if (nuevo.tipo === "ahorro") {
    // La "categoría" de un ahorro es la meta elegida
    const meta = metasActuales.find(function (m) { return m.id === nuevo.categoria; });
    if (!meta) {
      alert("Primero crea tus metas en 🎯 Metas para poder ahorrar en ellas.");
      return;
    }
    nuevo.metaId = meta.id;
    nuevo.categoria = meta.nombre;
    // Lote: se anota el movimiento Y se suma a la meta, las dos cosas juntas
    const lote = writeBatch(db);
    lote.set(doc(carpetaMovimientos(), String(nuevo.id)), nuevo);
    lote.update(doc(db, "usuarios", usuarioActual.uid, "metas", meta.id), { ahorrado: increment(nuevo.monto) });
    lote.commit().catch(mostrarErrorTanque);
  } else {
    guardarMovimiento(nuevo);
  }

  // Limpiamos el formulario para el siguiente (pero dejamos la fecha de hoy)
  document.getElementById("monto").value = "";
  document.getElementById("nota").value = "";
  document.getElementById("fecha").value = fechaDeHoy();
});


/* ==================== 6. PORTERÍA (entrar y salir) ==================== */

// Botón "Entrar con Google": abre la ventanita de Google para elegir tu cuenta
document.getElementById("boton-entrar").addEventListener("click", function () {
  signInWithPopup(auth, new GoogleAuthProvider()).catch(function (error) {
    // Si cierras la ventanita sin elegir cuenta, no es un error grave
    if (error.code !== "auth/popup-closed-by-user") {
      alert("No se pudo entrar: " + error.message);
    }
  });
});

// ✏️ Escrito por mí (Fase 3): el botón "Salir" cierra la sesión
document.getElementById("boton-salir").addEventListener("click", function () {
  signOut(auth);
});


/* ----- Segunda puerta: correo + contraseña -----
   En el iPhone, la ventanita de Google no funciona (Safari separa las "notas" entre sitios).
   Con correo y contraseña no hay ventanita: se entra directo. */

// Escribe un mensaje debajo de un formulario (verde si salió bien, rojo si no)
function mostrarMensaje(idMensaje, texto, tipo) {
  const p = document.getElementById(idMensaje);
  p.textContent = texto;
  p.className = "mensaje " + tipo;
}

// Traduce los códigos de error de Firebase a español claro
function explicarError(error) {
  const traducciones = {
    "auth/invalid-credential": "Correo o contraseña incorrectos.",
    "auth/wrong-password": "Correo o contraseña incorrectos.",
    "auth/user-not-found": "Correo o contraseña incorrectos.",
    "auth/invalid-email": "Ese correo no tiene un formato válido.",
    "auth/too-many-requests": "Demasiados intentos. Espera unos minutos y vuelve a probar.",
    "auth/network-request-failed": "No hay conexión a internet.",
    "auth/weak-password": "La contraseña es muy débil. Usa al menos 8 caracteres.",
    "auth/requires-recent-login": "Por seguridad, toca Salir, vuelve a entrar y repite este paso.",
    "auth/credential-already-in-use": "Ese correo ya tiene una cuenta separada. Avísale a Claude.",
    "auth/operation-not-allowed": "La entrada con correo no está activada en Firebase todavía."
  };
  return traducciones[error.code] || ("Error: " + error.message);
}

document.getElementById("form-entrar-correo").addEventListener("submit", function (evento) {
  evento.preventDefault();
  const correo = document.getElementById("correo-entrar").value.trim();
  const clave = document.getElementById("clave-entrar").value;
  mostrarMensaje("mensaje-porteria", "Entrando…", "");
  signInWithEmailAndPassword(auth, correo, clave)
    .then(function () {
      mostrarMensaje("mensaje-porteria", "", "");
    })
    .catch(function (error) {
      mostrarMensaje("mensaje-porteria", explicarError(error), "error");
    });
});

// "¿Olvidaste tu contraseña?": Firebase te manda un correo para crear una nueva
document.getElementById("boton-olvide").addEventListener("click", function () {
  const correo = document.getElementById("correo-entrar").value.trim();
  if (!correo) {
    mostrarMensaje("mensaje-porteria", "Escribe tu correo arriba y vuelve a tocar aquí.", "error");
    return;
  }
  sendPasswordResetEmail(auth, correo)
    .then(function () {
      mostrarMensaje("mensaje-porteria", "Si ese correo tiene contraseña, te llegará un mensaje para cambiarla.", "ok");
    })
    .catch(function (error) {
      mostrarMensaje("mensaje-porteria", explicarError(error), "error");
    });
});

/* ----- Mi cuenta: hacer una "copia de la llave" -----
   linkWithCredential agrega la contraseña a la MISMA cuenta con la que entraste con Google.
   Es como sacar una copia de la llave de tu departamento: dos llaves, una sola puerta.
   Por eso en el celular verás exactamente los mismos datos. */

// ¿Esta cuenta ya tiene contraseña? (revisamos sus "llaves")
function tieneContrasena(usuario) {
  return usuario.providerData.some(function (llave) {
    return llave.providerId === "password";
  });
}

// Ajusta el texto de la pantalla Mi cuenta según el usuario
function prepararPantallaCuenta(usuario) {
  document.getElementById("correo-usuario").textContent = usuario.email;
  document.getElementById("titulo-clave").textContent =
    tieneContrasena(usuario) ? "Cambiar contraseña" : "Crear contraseña para el celular";
}

document.getElementById("form-clave").addEventListener("submit", function (evento) {
  evento.preventDefault();
  const clave = document.getElementById("clave-nueva").value;
  const repetida = document.getElementById("clave-repetir").value;

  if (clave !== repetida) {
    mostrarMensaje("mensaje-clave", "Las dos contraseñas no coinciden.", "error");
    return;
  }

  const usuario = auth.currentUser;
  let promesa;
  if (tieneContrasena(usuario)) {
    // Ya tenía contraseña: la cambiamos
    promesa = updatePassword(usuario, clave);
  } else {
    // Primera vez: agregamos la llave de correo a la misma cuenta
    const llave = EmailAuthProvider.credential(usuario.email, clave);
    promesa = linkWithCredential(usuario, llave);
  }

  promesa
    .then(function () {
      document.getElementById("form-clave").reset();
      prepararPantallaCuenta(auth.currentUser);
      mostrarMensaje("mensaje-clave", "¡Listo! Ya puedes entrar en el celular con " + usuario.email + " y esta contraseña.", "ok");
    })
    .catch(function (error) {
      mostrarMensaje("mensaje-clave", explicarError(error), "error");
    });
});


// El portero avisa cada vez que alguien entra o sale (también al abrir la app)
onAuthStateChanged(auth, function (usuario) {
  usuarioActual = usuario;

  if (usuario) {
    // Entró alguien: mostramos la app y empezamos a escuchar su tanque
    document.body.dataset.estado = "dentro";
    prepararPantallaCuenta(usuario);
    empezarAEscuchar();
    conectarMetas(db, usuario.uid);        // Fase 4
    conectarPatrimonio(db, usuario.uid);   // Fase 4
    conectarRecordatorios(db, usuario.uid); // Fase 5
    ofrecerMudanza();
  } else {
    // Nadie adentro: cerramos la llave y mostramos la portería
    document.body.dataset.estado = "fuera";
    if (dejarDeEscuchar) {
      dejarDeEscuchar();
      dejarDeEscuchar = null;
    }
    movimientosActuales = [];
    desconectarMetas();
    desconectarPatrimonio();
    desconectarRecordatorios();
  }
});


/* ==================== 7. MUDANZA (de la bodega local al tanque) ====================
   En la Fase 2 los movimientos se guardaban en este navegador (localStorage).
   La primera vez que entras, la app te PREGUNTA si quieres subirlos a la nube. */

const CLAVE_BODEGA_ANTIGUA = "mis-finanzas-movimientos";
const CLAVE_MUDANZA_RESPONDIDA = "mis-finanzas-mudanza-respondida";

function ofrecerMudanza() {
  // Si ya respondiste antes en este navegador, no volvemos a preguntar
  if (localStorage.getItem(CLAVE_MUDANZA_RESPONDIDA)) {
    return;
  }
  const texto = localStorage.getItem(CLAVE_BODEGA_ANTIGUA);
  const antiguos = texto ? JSON.parse(texto) : [];
  if (antiguos.length === 0) {
    return;
  }

  const acepta = confirm(
    "En este dispositivo hay " + antiguos.length + " movimientos guardados de antes.\n" +
    "¿Quieres subirlos a la nube para verlos también en tus otros dispositivos?"
  );
  localStorage.setItem(CLAVE_MUDANZA_RESPONDIDA, "si");

  if (acepta) {
    // writeBatch = un "lote": sube todos juntos, o ninguno si algo falla
    const lote = writeBatch(db);
    for (const mov of antiguos) {
      lote.set(doc(carpetaMovimientos(), String(mov.id)), mov);
    }
    lote.commit().then(function () {
      localStorage.removeItem(CLAVE_BODEGA_ANTIGUA); // ya están en la nube
    }).catch(mostrarErrorTanque);
  }
}


/* ==================== 8. ARRANQUE ==================== */
document.getElementById("fecha").value = fechaDeHoy(); // la fecha viene puesta con hoy
prepararFormularioMetas();
prepararFormularioPatrimonio();
prepararProyeccion();
prepararRecordatorios();

/* ==================== 9. INSTALACIÓN COMO APP (Fase 5) ====================
   Registramos al "guardián de la bodega" (sw.js). Gracias a él la app se puede
   instalar en el celular y abre aunque no haya señal. */
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(function (error) {
    console.warn("No se pudo registrar el service worker:", error);
  });
}
