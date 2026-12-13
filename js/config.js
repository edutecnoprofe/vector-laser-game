/* Configuración de la conexión con Google (cuenta del alumnado y notas en Classroom).
   Si APPS_SCRIPT_URL está vacío, el juego funciona como siempre: sin cuenta y con el
   progreso solo en este navegador. Aquí no va nada secreto. */
window.HYC_CONFIG = {
  // ID de cliente OAuth (Google Cloud, proyecto 884696239332). Tiene autorizado el origen
  // https://edutecnoprofe.github.io
  GOOGLE_CLIENT_ID: '884696239332-71uou3nk3hec8r2sj75hdnh40oibsmle.apps.googleusercontent.com',
  // URL de la aplicación web de apps-script/Code.gs (termina en /exec).
  APPS_SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbyc5r76rTLe40IVqDEbc32cQtFDYx8vZEybAY6ZLgYur38pwB-B4jpy87GuBd-1-IaFaA/exec',
};
