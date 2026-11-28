// Inicio de sesión con Clerk (clerk.com).
// Las dueñas de negocios inician sesión para registrar su local como zona segura.
// Reportar peligro sigue siendo anónimo, para proteger a quien reporta.

// Clave pública de Clerk (segura en el navegador). Nunca pongas aquí la sk_ secret key.
const CLERK_PUBLISHABLE_KEY = "pk_test_dXNhYmxlLWtvYWxhLTgyNDkuY2xlcmsuYWNjb3VudHMuZGV2JA";

const Auth = {
  clerk: null,
  ready: null,

  get user() { return Auth.clerk?.user || null; },
  get enabled() { return !!CLERK_PUBLISHABLE_KEY; },

  async token() {
    try { return (await Auth.clerk?.session?.getToken()) || null; } catch { return null; }
  },

  load() {
    if (!CLERK_PUBLISHABLE_KEY) return (Auth.ready = Promise.resolve(null));
    // El dominio de Clerk viene codificado dentro de la publishable key.
    const fapi = atob(CLERK_PUBLISHABLE_KEY.split("_")[2]).replace(/\$$/, "");
    const addScript = (src, attrs = {}) => new Promise((ok, fail) => {
      const s = document.createElement("script");
      s.src = src;
      s.crossOrigin = "anonymous";
      for (const [k, v] of Object.entries(attrs)) s.setAttribute(k, v);
      s.onload = ok;
      s.onerror = fail;
      document.head.appendChild(s);
    });
    Auth.ready = new Promise((resolve) => {
      // Clerk 6: las ventanas de inicio de sesión vienen en un paquete aparte (@clerk/ui).
      addScript(`https://${fapi}/npm/@clerk/ui@1/dist/ui.browser.js`)
        .then(() => addScript(`https://${fapi}/npm/@clerk/clerk-js@6/dist/clerk.browser.js`,
          { "data-clerk-publishable-key": CLERK_PUBLISHABLE_KEY }))
        .then(async () => {
        try {
          // La app vive en /Ruta-Naranja/, no en la raíz del dominio: hay que decirle a Clerk a dónde regresar.
          const home = location.origin + location.pathname;
          await window.Clerk.load({
            ui: { ClerkUI: window.__internal_ClerkUICtor },
            signInForceRedirectUrl: home,
            signUpForceRedirectUrl: home,
            signInFallbackRedirectUrl: home,
            signUpFallbackRedirectUrl: home,
            afterSignOutUrl: home,
            appearance: {
              layout: { unsafe_disableDevelopmentModeWarnings: true },
              variables: { colorPrimary: "#f97316" },
            },
          });
          Auth.clerk = window.Clerk;
          Auth.clerk.addListener(() => Auth.render());
          Auth.render();
        } catch (e) { console.error("Clerk", e); }
        resolve(Auth.clerk);
        })
        .catch(() => { console.error("No se pudo cargar Clerk"); resolve(null); });
    });
    return Auth.ready;
  },

  // Botón de la barra superior: "Iniciar sesión" o el avatar de la usuaria.
  render() {
    const box = document.querySelector("#auth-box");
    if (!box) return;
    if (!Auth.clerk) { box.innerHTML = ""; return; }
    if (Auth.user) {
      if (!box.querySelector(".cl-userButton-root, .cl-rootBox")) {
        box.innerHTML = `<span class="auth-name">Hola, ${esc(Auth.user.firstName || "")}</span><div id="user-btn"></div>`;
        Auth.clerk.mountUserButton(box.querySelector("#user-btn"));
      }
    } else {
      box.innerHTML = `<button class="btn ghost" id="btn-login">👤 Iniciar sesión</button>`;
      box.querySelector("#btn-login").addEventListener("click", () => Auth.clerk.openSignIn());
    }
  },

  // Pide iniciar sesión; regresa true si ya hay sesión.
  async require(msg) {
    if (!Auth.enabled) return true;
    await Auth.ready;
    if (!Auth.clerk) { toast("El inicio de sesión no está disponible ahora."); return false; }
    if (Auth.user) return true;
    toast(msg, 4000);
    Auth.clerk.openSignIn();
    return false;
  },
};
