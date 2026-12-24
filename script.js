// Menu is data-driven: edit menu.json to add, remove, or update items.
const money = value => `₹${Number(value).toLocaleString("en-IN")}`;
let menuData = null;

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[char]));
}

const categoryImages = {
  "signature-cheesecake-jars": "photo-1533134242443-d4fd215305ad",
  "brownie-indulgence": "photo-1606313564200-e75d5e30476c",
  "waffle-special": "photo-1567620832903-9fc6debc209f",
  "shrikhand-and-celebration-cakes": "photo-1551024506-0bccd828d307"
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
      singlePrice.textContent = `${item.sizeLabel || "Single size"} · ${money(unitPrice)}`;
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
    const response = await fetch(`menu.json?v=${Date.now()}`, { cache: "no-store" });
    if (!response.ok) throw new Error(`Menu request failed (${response.status})`);
    const menu = await response.json();
    const restaurant = menu.restaurant || {};
    const sections = menu.categories.map(category => ({
      id: category.name.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
      title: category.name,
      subtitle: category.description,
      image: category.image,
      items: category.items.map(item => ({
        name: item.name,
        description: item.description,
        ...(Number.isFinite(item.bigPrice)
          ? { small: item.smallPrice, big: item.bigPrice }
          : { price: item.smallPrice, sizeLabel: "Small" })
      }))
    }));
    const data = {
      brand: {
        name: restaurant.name || "Crèmelia Desserts",
        vegetarian: "100% VEG",
        phone: restaurant.phone || "8018341861",
        instagram: restaurant.instagram || "@cremeliadesserts",
        gstNote: restaurant.gstNote || "All items are inclusive of 5% GST."
      },
      sections,
      features: menu.features || [
        "100% Pure Vegetarian",
        "No Bake Cheesecakes",
        "Made in Small Batches",
        "Premium Ingredients Only"
      ]
    };
    menuData = data;
    initializeOrderDialog(data.sections);

    renderHeroGallery(data.sections);
    document.querySelector("#features").innerHTML = data.features.map((feature, index) =>
      `<article class="promise-card"><span>0${index + 1}</span><p>${escapeHTML(feature)}</p></article>`
    ).join("");

    document.querySelector("#veg-label").textContent = data.brand.vegetarian;
    document.querySelector("#footer-gst").textContent = data.brand.gstNote;
    document.querySelector("#phone-link").textContent = data.brand.phone;
    const phoneDigits = data.brand.phone.replace(/\D/g, "");
    const whatsappNumber = phoneDigits.startsWith("91") ? phoneDigits : `91${phoneDigits}`;
    document.querySelector("#phone-link").href = `tel:${phoneDigits}`;
    const whatsapp = `https://wa.me/${whatsappNumber}`;
    document.querySelector("#contact-whatsapp").href = whatsapp;
    document.querySelector("#whatsapp-float").href = whatsapp;
    document.querySelector("#instagram-link").textContent = data.brand.instagram;
    const insta = `https://instagram.com/${data.brand.instagram.replace(/^@/, "")}`;
    document.querySelector("#instagram-link").href = insta;
    document.querySelector("#footer-instagram").href = insta;
    document.querySelector("#footer-whatsapp").href = whatsapp;
    if (status) status.textContent = `Local menu.json · ${data.sections.reduce((sum, section) => sum + section.items.length, 0)} items`;
  } catch (error) {
    if (status) status.textContent = "Local menu data unavailable";
    console.error(error);
  }
}

const menuFrame = document.querySelector("#menu-frame");
function fitMenuFrame() {
  requestAnimationFrame(() => {
    try {
      const contentHeight = menuFrame.contentDocument.body.scrollHeight;
      if (contentHeight) menuFrame.style.height = `${contentHeight}px`;
    } catch {
      // Cross-origin embeds use the responsive CSS height.
    }
  });
}

menuFrame.addEventListener("load", fitMenuFrame);
window.addEventListener("resize", fitMenuFrame);
fitMenuFrame();

document.querySelector("#year").textContent = new Date().getFullYear();
init();
