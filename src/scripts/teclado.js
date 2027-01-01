const MINIMO = 120;

export function initTeclado() {
  const vista = window.visualViewport;
  if (!vista) return;
  const raiz = document.documentElement;
  let antes = "";

  const medir = () => {
    const ampliada = vista.scale > 1.01;
    const abierto = !ampliada && window.innerHeight - vista.height > MINIMO;
    const abajo = abierto ? Math.max(0, Math.round(window.innerHeight - vista.height - vista.offsetTop)) : 0;
    const ahora = abierto ? `${abajo}|${Math.round(vista.height)}` : "";
    if (ahora === antes) return;
    antes = ahora;
    if (abierto) {
      raiz.style.setProperty("--teclado", `${abajo}px`);
      raiz.style.setProperty("--arriba", `${Math.max(0, Math.round(vista.offsetTop))}px`);
      raiz.style.setProperty("--alto-visible", `${Math.round(vista.height)}px`);
    } else {
      raiz.style.removeProperty("--teclado");
      raiz.style.removeProperty("--arriba");
      raiz.style.removeProperty("--alto-visible");
    }
    window.dispatchEvent(new Event("teclado"));
    const campo = document.activeElement;
    if (abierto && campo?.matches("input, textarea, select") && campo.closest("dialog")) campo.scrollIntoView({ block: "nearest" });
  };

  vista.addEventListener("resize", medir);
  vista.addEventListener("scroll", medir);
}
