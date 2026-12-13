/*
  firebase-config.js — LA DIRECCIÓN DEL TANQUE
  Estos datos le dicen a la app DÓNDE está tu base de datos en Firebase.
  No son una contraseña: son como la dirección de un edificio.
  Lo que protege tus datos es el inicio de sesión + las reglas de seguridad de Firestore.
*/
export const firebaseConfig = {
  apiKey: "AIzaSyCk4FJ5z821v4x0CUyuKbVemPQkxZxXAYA",
  authDomain: "mis-finanzas-43eda.firebaseapp.com",
  projectId: "mis-finanzas-43eda",
  storageBucket: "mis-finanzas-43eda.firebasestorage.app",
  messagingSenderId: "471036018047",
  appId: "1:471036018047:web:4d964f2590e8ee6f20ae4a"
  // measurementId (Analytics) no se incluye a propósito: no recopilamos estadísticas.
};
