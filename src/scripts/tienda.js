const $categoryButtons = document.getElementById("category-buttons");
const $searchInput = document.getElementById("search-input");
const listProductHTML = document.querySelector(".listProduct");
const listCartHTML = document.querySelector(".listCart");

const iconCart = document.querySelector(".icon-cart");
const iconCartSpan = document.querySelector(".icon-cart span");
const body = document.querySelector("body");
const $viewProduct = document.getElementById("v-product");

let selectedCategory = "TODOS";
let allProductsByCategory = {};
let products = [];
let cart = [];
let searchTerm = "";
let currentProductIndex = null;

const cleanImagePath = (path) => (path ? path.trim() : "") || "/img/branding/sin-foto.webp";
const ponerFoto = (img, path) => {
  const url = cleanImagePath(path);
  if (url.includes("googleusercontent.com")) img.referrerPolicy = "no-referrer";
  img.onerror = () => {
    img.onerror = null;
    img.src = cleanImagePath("");
  };
  img.src = url;
};
const buscarProducto = (clave) => products.find((p) => p.clave === clave);
const normalizeText = (text) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/(\d)[.,](?=\d{3})/g, "$1");
const conPuntos = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const pesos = (n) => `$${conPuntos(n)}`;
const textoPrecio = (n) => (n > 0 ? pesos(n) : "Consultar precio");

const partirNombre = (name) => {
  let resto = name.replace(/aire\s+acondicionado/i, " ");
  const tomar = (patron) => {
    const hallado = resto.match(patron);
    if (!hallado) return "";
    resto = resto.replace(hallado[0], " ");
    return hallado[1];
  };
  const btu = tomar(/(\d[\d.]*(?:\s*\+\s*\d[\d.]*)?)\s*BTU/i);
  const voltaje = tomar(/\b(\d{3})\s*V\b/i);
  const marca = tomar(/\b(Mabe|LG|Hisense)\b/i);
  const tipo = resto.replace(/\s+/g, " ").trim();
  return {
    titulo: btu
      ? `${btu.replace(/\d[\d.]*/g, (n) => conPuntos(n.replace(/\./g, "")))} BTU`
      : tipo || name,
    tipo: btu ? tipo : "",
    datos: [voltaje && `${voltaje}V`, marca].filter(Boolean).join(" · "),
  };
};

const ponerPrecio = (caja, product) => {
  const precio = caja.querySelector(".price");
  const anterior = caja.querySelector(".original-price");
  precio.textContent = textoPrecio(product.price);
  precio.classList.toggle("price-consultar", !(product.price > 0));
  anterior.textContent = product.originalPrice ? pesos(product.originalPrice) : "";
  anterior.hidden = !product.originalPrice;
};

const nombreCategoria = (category) =>
  category
    .replace(/^#/, "")
    .replace(/\p{L}+/gu, (w) =>
      ["LG", "AI"].includes(w) ? w : w[0].toUpperCase() + w.slice(1).toLowerCase(),
    );

const renderCategoryButtons = () => {
  $categoryButtons.innerHTML = "";
  ["TODOS", ...Object.keys(allProductsByCategory)].forEach((category) => {
    const btn = document.createElement("button");
    const activo = category === selectedCategory;
    btn.type = "button";
    btn.textContent = nombreCategoria(category);
    btn.dataset.categoria = category;
    btn.className = activo ? "button2 active" : "button2";
    btn.setAttribute("aria-pressed", activo);
    $categoryButtons.appendChild(btn);
  });
};

$categoryButtons.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  selectedCategory = btn.dataset.categoria;
  $categoryButtons.querySelectorAll("button").forEach((b) => {
    b.classList.toggle("active", b === btn);
    b.setAttribute("aria-pressed", b === btn);
  });
  btn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  addDataToHTML();
});

const abrirProducto = (product) => {
  const { titulo, tipo, datos } = partirNombre(product.name);
  const fotos = $viewProduct.querySelector(".images");
  fotos.replaceChildren(
    ...(product.images.length ? product.images : [""]).map((ruta) => {
      const img = document.createElement("img");
      ponerFoto(img, ruta);
      img.alt = product.name;
      return img;
    }),
  );
  $viewProduct.querySelector("h2").textContent = titulo;
  $viewProduct.querySelector(".vp-tipo").textContent = [tipo, datos].filter(Boolean).join(" · ");
  ponerPrecio($viewProduct, product);
  $viewProduct.querySelector(".details").replaceChildren(
    ...String(product.details || "")
      .split("\n")
      .filter((linea) => linea.trim())
      .map((linea) => {
        const corte = linea.indexOf(":");
        const fila = document.createElement("div");
        const nombre = document.createElement("dt");
        const valor = document.createElement("dd");
        nombre.textContent = corte > 0 ? linea.slice(0, corte).trim() : linea.trim();
        valor.textContent = corte > 0 ? linea.slice(corte + 1).trim() : "";
        fila.append(nombre, valor);
        return fila;
      }),
  );
  currentProductIndex = product.clave;
  $viewProduct.showModal();
  $viewProduct.scrollTop = 0;
};

const avisar = (texto) => {
  const aviso = document.createElement("p");
  aviso.className = "no-results";
  aviso.innerHTML = texto;
  listProductHTML.replaceChildren(aviso);
};

const addDataToHTML = () => {
  const baseList =
    selectedCategory === "TODOS"
      ? Object.values(allProductsByCategory).flat()
      : allProductsByCategory[selectedCategory] || [];
  const palabras = normalizeText(searchTerm).split(/\s+/).filter(Boolean);
  const lista = baseList.filter((product) => {
    const nombre = normalizeText(product.name);
    return palabras.every((palabra) => nombre.includes(palabra));
  });

  if (!lista.length) {
    avisar("No encontramos equipos con esa búsqueda.");
    return;
  }

  const tpl = document.getElementById("product-card-tpl");
  listProductHTML.replaceChildren(
    ...lista.map((product) => {
      const node = tpl.content.firstElementChild.cloneNode(true);
      const { titulo, tipo, datos } = partirNombre(product.name);
      node.dataset.id = product.clave;
      ponerFoto(node.querySelector("img"), product.images[0]);
      node.querySelector(".pc-titulo").textContent = titulo;
      node.querySelector(".pc-tipo").textContent = tipo;
      node.querySelector(".pc-datos").textContent = datos;
      node.querySelector(".pc-abrir").setAttribute("aria-label", product.name);
      node.querySelector(".addCart").setAttribute("aria-label", `Agregar ${product.name}`);
      node.querySelector(".pc-abrir").addEventListener("click", () => abrirProducto(product));
      ponerPrecio(node, product);
      return node;
    }),
  );
};

$searchInput?.addEventListener("input", (e) => {
  searchTerm = e.target.value;
  addDataToHTML();
});

const confirmarAgregado = (btn) => {
  btn.classList.add("agregado");
  clearTimeout(btn.espera);
  btn.espera = setTimeout(() => btn.classList.remove("agregado"), 1400);
  animateCartIcon();
};

listProductHTML.addEventListener("click", (event) => {
  const btn = event.target.closest(".addCart");
  if (!btn) return;
  addToCart(btn.closest(".product-card").dataset.id);
  confirmarAgregado(btn);
});

$viewProduct.querySelector(".addCart").addEventListener("click", (event) => {
  if (currentProductIndex === null) return;
  addToCart(currentProductIndex);
  confirmarAgregado(event.currentTarget);
});

const addToCart = (product_id) => {
  const index = cart.findIndex((item) => item.product_id == product_id);
  if (index === -1) {
    cart.push({ product_id, quantity: 1 });
  } else {
    cart[index].quantity++;
  }
  addCartToHTML();
  addCartToMemory();
};

const addCartToMemory = () => {
  localStorage.setItem("cart", JSON.stringify(cart));
};

const addCartToHTML = () => {
  let totalQuantity = 0;
  let totalPrice = 0;
  let porCotizar = 0;
  const items = [];

  cart.forEach((item) => {
    const product = buscarProducto(item.product_id);
    if (!product) return;
    const { titulo, tipo, datos } = partirNombre(product.name);
    const itemTotal = product.price * item.quantity;
    totalQuantity += item.quantity;
    totalPrice += itemTotal;
    if (!(product.price > 0)) porCotizar += item.quantity;

    const newItem = document.createElement("div");
    newItem.className = "item";
    newItem.dataset.id = item.product_id;
    newItem.innerHTML = `
      <img alt="" width="72" height="72">
      <div>
        <p class="name"></p>
        <p class="datos"></p>
        <div class="linea">
          <span class="totalPrice">${textoPrecio(itemTotal)}</span>
          <div class="quantity">
            <button class="minus" type="button" aria-label="Quitar uno"><i class="bi bi-dash" aria-hidden="true"></i></button>
            <span>${item.quantity}</span>
            <button class="plus" type="button" aria-label="Agregar uno"><i class="bi bi-plus" aria-hidden="true"></i></button>
          </div>
        </div>
      </div>`;
    ponerFoto(newItem.querySelector("img"), product.images[0]);
    newItem.querySelector(".name").textContent = titulo;
    newItem.querySelector(".datos").textContent = [tipo, datos].filter(Boolean).join(" · ");
    items.push(newItem);
  });

  listCartHTML.replaceChildren(...items);
  document.querySelector(".cartTab").classList.toggle("vacio", !items.length);
  document.querySelector(".cart-total strong").textContent = pesos(totalPrice);
  document.querySelector(".cart-total span").textContent = porCotizar
    ? `Total (falta cotizar ${porCotizar})`
    : "Total";
  if (iconCartSpan) {
    iconCartSpan.innerText = totalQuantity;
    iconCartSpan.hidden = totalQuantity === 0;
  }
};

listCartHTML.addEventListener("click", (event) => {
  const btn = event.target.closest(".minus, .plus");
  if (!btn) return;
  const product_id = btn.closest(".item").dataset.id;
  changeQuantityCart(product_id, btn.classList.contains("minus") ? "minus" : "plus");
});

const changeQuantityCart = (product_id, type) => {
  const index = cart.findIndex((item) => item.product_id == product_id);
  if (index === -1) return;
  if (type === "plus") cart[index].quantity++;
  if (type === "minus") {
    cart[index].quantity--;
    if (cart[index].quantity === 0) cart.splice(index, 1);
  }
  addCartToHTML();
  addCartToMemory();
};

const animateCartIcon = () => {
  iconCart?.classList.add("animate-cart");
  setTimeout(() => iconCart?.classList.remove("animate-cart"), 300);
};

const PRECIOS_CSV_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vTLng3XkAb9JG896pidqqMlH_q46Za3anbgs8cH72NeFGJ4hJZtZraaoW2addA4witXsiFvihNVDN1J/pub?gid=1664189234&single=true&output=csv";

const normNombre = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

const parseCSV = (text) => {
  const rows = [];
  let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
};

const aNumero = (s) => {
  const d = String(s || "").replace(/[^\d]/g, "");
  return d ? Number(d) : null;
};

const leerCatalogo = (head, rows, iNom, iPre, iAnt) => {
  const iCat = head.findIndex((h) => h.includes("categoria"));
  const iDet = head.findIndex((h) => h.includes("detalle"));
  const iFot = head.findIndex((h) => h.includes("foto"));
  if (iCat < 0 || iDet < 0 || iFot < 0) return null;
  const catalogo = {};
  rows.forEach((r) => {
    const name = String(r[iNom] || "").trim();
    if (!name) return;
    const categoria = String(r[iCat] || "").trim() || "#OTROS";
    (catalogo[categoria] ||= []).push({
      name,
      price: aNumero(r[iPre]) ?? 0,
      originalPrice: iAnt >= 0 ? aNumero(r[iAnt]) : null,
      details: String(r[iDet] || "").trim(),
      images: String(r[iFot] || "").split(/\s+/).filter(Boolean),
    });
  });
  return Object.keys(catalogo).length ? catalogo : null;
};

const ponerClaves = (lista) => {
  const vistos = {};
  lista.forEach((p) => {
    const base = normNombre(p.name);
    vistos[base] = (vistos[base] || 0) + 1;
    p.clave = vistos[base] > 1 ? `${base} #${vistos[base]}` : base;
  });
};

const cargarPrecios = async () => {
  if (!PRECIOS_CSV_URL) return null;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 10000);
  try {
    const sep = PRECIOS_CSV_URL.includes("?") ? "&" : "?";
    const res = await fetch(`${PRECIOS_CSV_URL}${sep}rand=${Date.now()}`, { signal: ctrl.signal });
    if (!res.ok) return null;
    const rows = parseCSV(await res.text());
    const head = (rows.shift() || []).map((h) => normNombre(h));
    const iNom = head.findIndex((h) => h.includes("producto") || h.includes("nombre"));
    const iAnt = head.findIndex((h) => h.includes("anterior") || h.includes("antes"));
    const iPre = head.findIndex((h, i) => h.includes("precio") && i !== iAnt);
    if (iNom < 0 || iPre < 0) return null;
    const mapa = new Map();
    rows.forEach((r) => {
      const nom = normNombre(r[iNom]);
      if (nom) mapa.set(nom, { price: aNumero(r[iPre]), originalPrice: iAnt >= 0 ? aNumero(r[iAnt]) : null });
    });
    return { mapa, catalogo: leerCatalogo(head, rows, iNom, iPre, iAnt) };
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
};

const aplicarPrecios = (data, mapa) => {
  if (!mapa) return;
  Object.values(data).flat().forEach((p) => {
    const nuevo = mapa.get(normNombre(p.name));
    if (!nuevo) return;
    p.price = nuevo.price ?? 0;
    p.originalPrice = nuevo.originalPrice ?? null;
  });
};

$viewProduct.querySelector(".close-v-product").addEventListener("click", () => $viewProduct.close());
$viewProduct.addEventListener("click", (e) => {
  if (e.target === $viewProduct) $viewProduct.close();
});

const cerrarCarrito = () => {
  if (!body.classList.contains("showCart")) return;
  body.classList.remove("showCart");
  iconCart?.focus();
};

document.querySelector(".cart-btn-close").addEventListener("click", cerrarCarrito);
document.querySelector(".cart-fondo").addEventListener("click", cerrarCarrito);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") cerrarCarrito();
});

document.querySelector(".cart-btn-clean").addEventListener("click", () => {
  cart = [];
  addCartToHTML();
  localStorage.removeItem("cart");
});

document.querySelector(".cart-btn-buy").addEventListener("click", () => {
  if (!cart.length) return;
  let total = 0;
  let mensaje = `Hola AC FRIOSYSTEM!, quiero hacer un pedido:\n\n`;
  cart.forEach((item) => {
    const p = buscarProducto(item.product_id);
    if (!p) return;
    total += p.price * item.quantity;
    mensaje += `- ${p.name} - ${textoPrecio(p.price)} x ${item.quantity} = ${textoPrecio(p.price * item.quantity)}\n`;
  });
  mensaje += `\n*TOTAL: ${pesos(total)}*`;
  window.open(
    `https://wa.me/573222887148?text=${encodeURIComponent(mensaje)}`,
    "_blank",
  );
});

const leerGuardado = (clave) => {
  try {
    return JSON.parse(localStorage.getItem(clave));
  } catch {
    return null;
  }
};

let catalogoVisible = "";

const mostrarCatalogo = (data) => {
  const texto = JSON.stringify(data);
  if (texto === catalogoVisible) return;
  catalogoVisible = texto;
  allProductsByCategory = data;
  products = Object.values(data).flat();
  ponerClaves(products);
  if (!data[selectedCategory]) selectedCategory = "TODOS";
  renderCategoryButtons();
  addDataToHTML();
  addCartToHTML();
};

const initApp = async () => {
  cart = leerGuardado("cart") || [];
  const guardado = leerGuardado("catalogo");
  if (guardado) mostrarCatalogo(guardado);
  if (new URLSearchParams(window.location.search).get("cart") === "open") {
    body.classList.add("showCart");
  }

  try {
    const hoja = await cargarPrecios();
    if (hoja?.catalogo) {
      const texto = JSON.stringify(hoja.catalogo);
      mostrarCatalogo(hoja.catalogo);
      cart = cart.filter((item) => buscarProducto(item.product_id));
      addCartToHTML();
      addCartToMemory();
      localStorage.setItem("catalogo", texto);
    } else if (!guardado) {
      const data = await fetch("/JSON/products.json").then((response) => response.json());
      aplicarPrecios(data, hoja?.mapa);
      mostrarCatalogo(data);
    }
  } catch (error) {
    console.error("Error cargando productos:", error);
    if (!catalogoVisible) {
      avisar(
        'No pudimos cargar los productos. <a href="https://wa.link/o7aqgt" target="_blank" rel="noopener noreferrer">Escríbenos por WhatsApp</a>.',
      );
    }
  }
};

initApp();
