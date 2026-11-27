/** Script inline (no <head>): guarda o pedido de instalação do Chrome antes
 * de o React carregar - o evento costuma disparar cedo e se perderia. */
export const SCRIPT_CAPTURA_INSTALACAO = `window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__gfInstall=e;window.dispatchEvent(new Event("gf-install"))});window.addEventListener("appinstalled",function(){window.__gfInstall=null;window.dispatchEvent(new Event("gf-install"))});`;
