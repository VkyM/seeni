// Menu is data-driven: edit menu.json to add, remove, or update items.
const money = value => `₹${Number(value).toLocaleString("en-IN")}`;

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
  const image = categoryImages[section.id] || categoryImages["cheesecake-jars"];
  let addon = "";
  if (section.addOn) {
    const a = section.addOn;
    addon = `<div class="addon"><strong>${escapeHTML(a.title)}</strong>
      ${a.choices.map(escapeHTML).join(" · ")}
      <div class="addon-price">Small pack ${money(a.smallPack)} &nbsp; | &nbsp; Big pack ${money(a.bigPack)}</div>
    </div>`;
  }
  return `<article class="menu-group${section.id === "cheesecake-jars" ? " menu-group--featured" : ""}" id="${escapeHTML(section.id)}">
    <img class="menu-group-image" src="https://images.unsplash.com/${image}?auto=format&fit=crop&w=700&q=80" alt="" loading="lazy">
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
  const slides = sections.map((section, index) => {
    const item = section.items[0];
    const image = categoryImages[section.id] || categoryImages["cheesecake-jars"];
    const price = Number.isFinite(item.price)
      ? money(item.price)
      : `${money(item.small)} / ${money(item.big)}`;
    return `<article class="hero-feature-card${index === 0 ? " is-active" : ""}" aria-hidden="${index !== 0}">
      <img src="https://images.unsplash.com/${image}?auto=format&fit=crop&w=1000&q=85" alt="${escapeHTML(item.name)}"${index === 0 ? "" : " loading=\"lazy\""}>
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
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    window.setInterval(() => showSlide(activeIndex + 1), 4500);
  }
}

async function init() {
  const status = document.querySelector("#menu-status");
  try {
    // Fetch works when served through a local web server or hosted website.
    const response = await fetch("menu.json");
    if (!response.ok) throw new Error(`Menu request failed (${response.status})`);
    const data = await response.json();

    document.querySelector("#menu-catalog").innerHTML = data.sections.map(renderGroup).join("");
    renderHeroGallery(data.sections);
    document.querySelector("#features").innerHTML = data.features.map((feature, index) =>
      `<article class="promise-card"><span>0${index + 1}</span><p>${escapeHTML(feature)}</p></article>`
    ).join("");

    document.querySelector("#veg-label").textContent = data.brand.vegetarian;
    document.querySelector("#print-gst").textContent = data.brand.gstNote;
    document.querySelector("#footer-gst").textContent = data.brand.gstNote;
    document.querySelector("#phone-link").textContent = data.brand.phone;
    document.querySelector("#phone-link").href = `tel:${data.brand.phone.replace(/\D/g, "")}`;
    document.querySelector("#instagram-link").textContent = data.brand.instagram;
    const insta = `https://instagram.com/${data.brand.instagram.replace(/^@/, "")}`;
    document.querySelector("#instagram-link").href = insta;
    document.querySelector("#footer-instagram").href = insta;
    document.querySelector("#footer-whatsapp").href = `https://wa.me/91${data.brand.phone.replace(/\D/g, "")}`;
    status.textContent = `${data.sections.reduce((sum, section) => sum + section.items.length, 0)} menu items`;
  } catch (error) {
    status.textContent = "Could not load menu data";
    document.querySelector("#menu-catalog").innerHTML =
      `<p class="load-error">Menu data could not be loaded. Run this site through a local web server and ensure menu.json is beside index.html.</p>`;
    console.error(error);
  }
}

document.querySelector("#print-menu").addEventListener("click", () => window.print());

document.querySelector("#contact-form").addEventListener("submit", event => {
  event.preventDefault();
  const form = event.currentTarget;
  const name = form.elements.name.value.trim();
  const email = form.elements.email.value.trim();
  const message = form.elements.message.value.trim();
  const subject = encodeURIComponent(`Dessert enquiry from ${name}`);
  const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\n${message}`);
  // Replace with your business email address to enable mailto enquiries.
  const businessEmail = "hello@cremeliadesserts.example";
  document.querySelector("#form-note").textContent =
    "Your email app will open. Update the businessEmail value in script.js to your real email.";
  window.location.href = `mailto:${businessEmail}?subject=${subject}&body=${body}`;
});

document.querySelector("#year").textContent = new Date().getFullYear();
init();
