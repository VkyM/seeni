// Menu is data-driven: edit menu.json to add, remove, or update items.
const money = value => `₹${Number(value).toLocaleString("en-IN")}`;
let menuData = null;

function priceMarkup(item) {
  if (Number.isFinite(item.price)) return money(item.price);
  const small = money(item.small);
  const big = money(item.big);
  return `${small} <span aria-hidden="true">/</span> ${big}<small>${item.priceLabel || "Small / Big"}</small>`;
}

function renderItem(item) {
  return `<div class="menu-item">
    <span class="item-name">${escapeHTML(item.name)}</span>
    <span class="item-prices">${priceMarkup(item)}</span>
  </div>`;
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[char]));
}

function renderGroup(section) {
  const items = section.items.map(renderItem).join("");
  const image = section.image || `https://images.unsplash.com/${categoryImages[section.id] || categoryImages["cheesecake-jars"]}?auto=format&fit=crop&w=1000&q=90`;
  let addon = "";
  if (section.addOn) {
    const a = section.addOn;
    addon = `<div class="addon"><strong>${escapeHTML(a.title)}</strong>
      ${a.choices.map(escapeHTML).join(" · ")}
      <div class="addon-price">Small pack ${money(a.smallPack)} &nbsp; | &nbsp; Big pack ${money(a.bigPack)}</div>
    </div>`;
  }
  return `<article class="menu-group${section.id === "cheesecake-jars" ? " menu-group--featured" : ""}" id="${escapeHTML(section.id)}">
    <img class="menu-group-image" src="${escapeHTML(image)}" alt="">
    <div class="menu-group-content">
      <h3>${escapeHTML(section.title)}</h3>
      ${section.subtitle ? `<p class="group-subtitle">${escapeHTML(section.subtitle)}</p>` : ""}
      ${items}${addon}
    </div>
  </article>`;
}

const categoryImages = {
  "cheesecake-jars": "photo-1488477181946-6428a0291777",
  "signature-dessert": "photo-1571877227200-a0d98ea607e9",
  "brownie-indulgence": "photo-1606313564200-e75d5e30476c",
  "melt-in-mouth": "photo-1571877227200-a0d98ea607e9",
  "shrikhand-special": "photo-1488477181946-6428a0291777",
  "premium-special": "photo-1578985545062-69928b1d9587"
};

function renderHeroGallery(sections) {
  const gallery = document.querySelector("#hero-gallery");
  const gallerySections = sections.filter(section => section.items.length);
  const slides = gallerySections.map((section, index) => {
    const item = section.items[0];
    const image = section.image || `https://images.unsplash.com/${categoryImages[section.id] || categoryImages["cheesecake-jars"]}?auto=format&fit=crop&w=1000&q=85`;
    const price = Number.isFinite(item.price)
      ? money(item.price)
      : `${money(item.small)} / ${money(item.big)}`;
    return `<article class="hero-feature-card${index === 0 ? " is-active" : ""}" aria-hidden="${index !== 0}">
      <img src="${escapeHTML(image)}" alt="${escapeHTML(item.name)}"${index === 0 ? "" : " loading=\"lazy\""}>
      <div class="hero-feature-shade"></div>
      <div class="hero-feature-copy">
        <p>${escapeHTML(section.title)}</p>
        <h2>${escapeHTML(item.name)}</h2>
        <span>${price}</span>
      </div>
      <span class="hero-feature-index">0${index + 1}</span>
    </article>`;
  }).join("");
  gallery.innerHTML = slides;
  if (!gallerySections.length) return;
  const cards = [...gallery.querySelectorAll(".hero-feature-card")];
  let activeIndex = 0;

  function showSlide(nextIndex) {
    activeIndex = (nextIndex + cards.length) % cards.length;
    cards.forEach((card, index) => {
      const active = index === activeIndex;
      card.classList.toggle("is-active", active);
      card.setAttribute("aria-hidden", String(!active));
    });
    document.querySelector("#hero-gallery-count").textContent =
      `${String(activeIndex + 1).padStart(2, "0")} / ${String(cards.length).padStart(2, "0")}`;
  }

  document.querySelector("#hero-previous").addEventListener("click", () => showSlide(activeIndex - 1));
  document.querySelector("#hero-next").addEventListener("click", () => showSlide(activeIndex + 1));
  showSlide(0);
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    window.setInterval(() => showSlide(activeIndex + 1), 4500);
  }
}

function initializeOrderDialog(sections) {
  const dialog = document.querySelector("#order-dialog");
  const form = document.querySelector("#order-form");
  const productSelect = document.querySelector("#order-product");
  const sizeFieldset = document.querySelector("#order-sizes");
  const singlePrice = document.querySelector("#order-single-price");
  const quantityInput = document.querySelector("#order-quantity");
  const totalLabel = document.querySelector("#order-total");

  sections.forEach((section, sectionIndex) => {
    if (!section.items.length) return;
    const group = document.createElement("optgroup");
    group.label = section.title;
    section.items.forEach((item, itemIndex) => {
      const option = document.createElement("option");
      option.value = `${sectionIndex}:${itemIndex}`;
      option.textContent = item.name;
      group.append(option);
    });
    productSelect.append(group);
  });

  function getSelection() {
    const [sectionIndex, itemIndex] = productSelect.value.split(":").map(Number);
    const section = sections[sectionIndex];
    return { section, item: section?.items[itemIndex] };
  }

  function updateOrderPrice() {
    const { section, item } = getSelection();
    if (!item) return;
    const hasSizes = !Number.isFinite(item.price);
    sizeFieldset.hidden = !hasSizes;
    singlePrice.hidden = hasSizes;

    let size = "Single";
    let unitPrice = item.price;
    if (hasSizes) {
      const sizeChoice = form.elements["order-size"].value;
      const smallPrice = document.querySelector("#small-price");
      const bigPrice = document.querySelector("#big-price");
      smallPrice.textContent = money(item.small);
      bigPrice.textContent = money(item.big);
      size = sizeChoice === "big" ? "Big" : "Small";
      unitPrice = sizeChoice === "big" ? item.big : item.small;
    } else {
      singlePrice.textContent = `Single size · ${money(unitPrice)}`;
    }

    const quantity = Math.max(1, Math.floor(Number(quantityInput.value) || 1));
    totalLabel.textContent = `Total: ${money(unitPrice * quantity)}`;
    return { section, item, size, unitPrice, quantity };
  }

  productSelect.addEventListener("change", () => {
    form.elements["order-size"].value = "small";
    updateOrderPrice();
  });
  form.elements["order-size"].forEach(input => input.addEventListener("change", updateOrderPrice));
  quantityInput.addEventListener("input", updateOrderPrice);

  document.querySelectorAll("#contact-whatsapp, #footer-whatsapp, #whatsapp-float").forEach(button => {
    button.addEventListener("click", event => {
      if (!menuData || !productSelect.options.length) return;
      event.preventDefault();
      updateOrderPrice();
      dialog.showModal();
    });
  });

  document.querySelector("#order-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const order = updateOrderPrice();
    const message = [
      "Hello, I would like to place an order:",
      `Item: ${order.item.name}`,
      `Category: ${order.section.title}`,
      `Size: ${order.size}`,
      `Quantity: ${order.quantity}`,
      `Unit price: ${money(order.unitPrice)}`,
      `Total: ${money(order.unitPrice * order.quantity)}`
    ].join("\n");
    const digits = menuData.brand.phone.replace(/\D/g, "");
    const number = digits.startsWith("91") ? digits : `91${digits}`;
    const url = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    dialog.close();
  });

  productSelect.value = productSelect.options[0]?.value || "";
  updateOrderPrice();
}

async function init() {
  const status = document.querySelector("#menu-status");
  try {
    // Fetch works when served through a local web server or hosted website.
    const response = await fetch(`menu.json?v=${Date.now()}`, { cache: "no-store" });
    if (!response.ok) throw new Error(`Menu request failed (${response.status})`);
    const data = await response.json();
    menuData = data;
    initializeOrderDialog(data.sections);

    document.querySelector("#menu-catalog").innerHTML = data.sections.map(renderGroup).join("");
    renderHeroGallery(data.sections);
    document.querySelector("#features").innerHTML = data.features.map((feature, index) =>
      `<article class="promise-card"><span>0${index + 1}</span><p>${escapeHTML(feature)}</p></article>`
    ).join("");

    document.querySelector("#veg-label").textContent = data.brand.vegetarian;
    document.querySelector("#print-gst").textContent = data.brand.gstNote;
    document.querySelector("#print-phone").textContent = data.brand.phone;
    document.querySelector("#print-instagram").textContent = data.brand.instagram;
    document.querySelector("#print-whatsapp").textContent = data.brand.phone;
    document.querySelector("#footer-gst").textContent = data.brand.gstNote;
    document.querySelector("#phone-link").textContent = data.brand.phone;
    document.querySelector("#phone-link").href = `tel:${data.brand.phone.replace(/\D/g, "")}`;
    const whatsapp = `https://wa.me/91${data.brand.phone.replace(/\D/g, "")}`;
    document.querySelector("#contact-whatsapp").href = whatsapp;
    document.querySelector("#whatsapp-float").href = whatsapp;
    document.querySelector("#instagram-link").textContent = data.brand.instagram;
    const insta = `https://instagram.com/${data.brand.instagram.replace(/^@/, "")}`;
    document.querySelector("#instagram-link").href = insta;
    document.querySelector("#footer-instagram").href = insta;
    document.querySelector("#footer-whatsapp").href = `https://wa.me/91${data.brand.phone.replace(/\D/g, "")}`;
    document.querySelector("#print-menu").disabled = false;
    status.textContent = `${data.sections.reduce((sum, section) => sum + section.items.length, 0)} menu items`;
  } catch (error) {
    status.textContent = "Could not load menu data";
    document.querySelector("#menu-catalog").innerHTML =
      `<p class="load-error">Menu data could not be loaded. Run this site through a local web server and ensure menu.json is beside index.html.</p>`;
    console.error(error);
  }
}

document.querySelector("#print-menu").addEventListener("click", () => window.print());

document.querySelector("#year").textContent = new Date().getFullYear();
init();
