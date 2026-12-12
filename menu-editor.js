const state = { data: null, folder: null, imageNames: [] };
const sectionsList = document.querySelector("#sections-list");
const statusMessage = document.querySelector("#save-status");
const saveButton = document.querySelector("#save-menu");
const bottomSaveButton = document.querySelector("#save-menu-bottom");
const addCategoryButton = document.querySelector("#add-category");
const newCategories = new WeakSet();

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
}

function setStatus(message, type = "") {
  statusMessage.textContent = message;
  statusMessage.dataset.state = type;
}

function setEnabled(enabled) {
  saveButton.disabled = !enabled;
  bottomSaveButton.disabled = !enabled;
  addCategoryButton.disabled = !enabled;
}

function loadMenu(data) {
  if (!data || !Array.isArray(data.sections)) {
    throw new Error("This JSON must contain a sections list.");
  }
  data.sections.forEach(section => { section.items ||= []; });
  state.data = data;
  render();
  setEnabled(true);
  setStatus("Menu loaded. Choose a category photo, then save changes.");
}

function renderSection(section, sectionIndex) {
  const title = section.title || section.id || `Category ${sectionIndex + 1}`;
  const currentImage = section.image || "";
  const imageOptions = state.imageNames.map(name => {
    const path = `images/${name}`;
    return `<option value="${escapeHTML(path)}"${currentImage === path ? " selected" : ""}>${escapeHTML(name)}</option>`;
  }).join("");
  const currentImageOption = currentImage && !state.imageNames.some(name => `images/${name}` === currentImage)
    ? `<option value="${escapeHTML(currentImage)}" selected>Current image</option>`
    : "";
  const preview = currentImage
    ? `<img src="${escapeHTML(currentImage)}" alt="Current image for ${escapeHTML(title)}">`
    : `<span>${escapeHTML(title.slice(0, 1))}</span>`;
  const items = section.items || [];

  return `<article class="category-card">
    <div class="category-heading">
      <label class="field category-name"><span>Category name</span><input value="${escapeHTML(section.title || "")}" data-kind="section" data-field="title" data-section="${sectionIndex}"></label>
      <span class="category-id">ID: ${escapeHTML(section.id || "")}</span>
      <button class="button button-outline remove-category" type="button" data-action="remove-section" data-section="${sectionIndex}">Remove category</button>
    </div>
    <label class="field subtitle-field"><span>Subtitle (optional)</span><input value="${escapeHTML(section.subtitle || "")}" data-kind="section" data-field="subtitle" data-section="${sectionIndex}"></label>
    <div class="image-row">
      <div class="category-preview">${preview}</div>
      <div class="category-controls">
        <span class="field-label">Category photo</span>
        <select aria-label="Choose saved image for ${escapeHTML(title)}" data-action="select-image" data-section="${sectionIndex}">
          <option value=""${!currentImage ? " selected" : ""}>Use default photo</option>
          ${currentImageOption}${imageOptions}
        </select>
        <label class="button button-outline upload-button">Upload photo<input type="file" accept="image/*" aria-label="Upload photo for ${escapeHTML(title)}" data-action="upload-image" data-section="${sectionIndex}"${state.folder ? "" : " disabled"}></label>
      </div>
    </div>
    <div class="items-heading"><strong>Products (${items.length})</strong><button class="button button-outline small-button" type="button" data-action="add-item" data-section="${sectionIndex}">+ Add product</button></div>
    <div class="item-list">${items.map((item, itemIndex) => renderItem(item, sectionIndex, itemIndex)).join("")}</div>
  </article>`;
}

function renderItem(item, sectionIndex, itemIndex) {
  const singlePrice = Number.isFinite(item.price);
  const prices = singlePrice
    ? `<label class="field price-field"><span>Price (₹)</span><input type="number" min="0" step="1" value="${escapeHTML(item.price)}" data-kind="item" data-field="price" data-section="${sectionIndex}" data-item="${itemIndex}"></label>`
    : `<label class="field price-field"><span>Small (₹)</span><input type="number" min="0" step="1" value="${escapeHTML(item.small ?? "")}" data-kind="item" data-field="small" data-section="${sectionIndex}" data-item="${itemIndex}"></label>
       <label class="field price-field"><span>Big (₹)</span><input type="number" min="0" step="1" value="${escapeHTML(item.big ?? "")}" data-kind="item" data-field="big" data-section="${sectionIndex}" data-item="${itemIndex}"></label>`;

  return `<div class="item-row">
    <label class="field product-name"><span>Product name</span><input value="${escapeHTML(item.name || "")}" data-kind="item" data-field="name" data-section="${sectionIndex}" data-item="${itemIndex}"></label>
    <label class="field price-mode"><span>Price format</span><select data-action="price-mode" data-section="${sectionIndex}" data-item="${itemIndex}"><option value="sizes"${singlePrice ? "" : " selected"}>Two sizes</option><option value="single"${singlePrice ? " selected" : ""}>One price</option></select></label>
    ${prices}
    <button class="button button-outline remove-product" type="button" data-action="remove-item" data-section="${sectionIndex}" data-item="${itemIndex}">Remove</button>
  </div>`;
}

function render() {
  if (!state.data) return;
  sectionsList.innerHTML = state.data.sections.length
    ? state.data.sections.map(renderSection).join("")
    : '<div class="empty-state">No menu categories yet. Add a category to start building the menu.</div>';
  const productCount = state.data.sections.reduce((total, section) => total + (section.items || []).length, 0);
  document.querySelector("#menu-summary").textContent = `${state.data.sections.length} categories · ${productCount} products`;
}

function slugify(value) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "new-category";
}

function createCategoryId(title, ignoreCategory = null) {
  const base = slugify(title);
  const usedIds = new Set(state.data.sections.filter(section => section !== ignoreCategory).map(section => section.id));
  let id = base;
  let suffix = 2;
  while (usedIds.has(id)) id = `${base}-${suffix++}`;
  return id;
}

function validateMenu() {
  for (const section of state.data.sections) {
    if (!section.title?.trim()) throw new Error("Every category needs a name.");
    for (const item of section.items || []) {
      if (!item.name?.trim()) throw new Error(`Add a name for each product in ${section.title}.`);
      const prices = Number.isFinite(item.price) ? [item.price] : [item.small, item.big];
      if (prices.some(price => !Number.isFinite(price) || price < 0)) {
        throw new Error(`Check the price for ${item.name} in ${section.title}.`);
      }
    }
  }
}

function serializeMenu() {
  return `${JSON.stringify(state.data, null, 2)}\n`;
}

function downloadJSON() {
  const url = URL.createObjectURL(new Blob([serializeMenu()], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "menu.json";
  link.click();
  URL.revokeObjectURL(url);
}

async function saveMenu() {
  try {
    if (!state.data) return;
    validateMenu();
    if (!state.folder) {
      downloadJSON();
      setStatus("Downloaded menu.json. Replace the website's existing file with this copy.", "saved");
      return;
    }
    const fileHandle = await state.folder.getFileHandle("menu.json", { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(serializeMenu());
    await writable.close();
    setStatus("Saved menu.json in your website folder.", "saved");
  } catch (error) {
    setStatus(error.message || "Could not save the menu.", "error");
  }
}

async function listImages() {
  state.imageNames = [];
  try {
    const images = await state.folder.getDirectoryHandle("images");
    for await (const [name, handle] of images.entries()) {
      if (handle.kind === "file" && /\.(avif|gif|jpe?g|png|webp)$/i.test(name)) state.imageNames.push(name);
    }
    state.imageNames.sort((first, second) => first.localeCompare(second));
  } catch (error) {
    if (error.name !== "NotFoundError") throw error;
  }
}

async function openFolder() {
  if (!window.showDirectoryPicker) {
    setStatus("Folder access is unavailable in this browser. Import menu.json and download your edits instead.", "error");
    document.querySelector("#import-menu").click();
    return;
  }
  try {
    const folder = await window.showDirectoryPicker({ mode: "readwrite" });
    const fileHandle = await folder.getFileHandle("menu.json");
    const file = await fileHandle.getFile();
    const data = JSON.parse(await file.text());
    state.folder = folder;
    await listImages();
    loadMenu(data);
    setStatus("Website folder connected. Changes can be saved directly.", "saved");
  } catch (error) {
    if (error.name !== "AbortError") setStatus(error.message || "Could not open menu.json from that folder.", "error");
  }
}

async function saveImage(input) {
  const file = input.files[0];
  if (!file) return;
  if (!state.folder) {
    setStatus("Open the website folder before adding an image.", "error");
    input.value = "";
    return;
  }
  try {
    const images = await state.folder.getDirectoryHandle("images", { create: true });
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+/, "") || "menu-image";
    const extension = safeName.match(/\.[^.]+$/)?.[0] || ".jpg";
    const baseName = safeName.replace(/\.[^.]+$/, "") || "menu-image";
    let name = `${baseName}${extension}`;
    let suffix = 2;
    while (state.imageNames.includes(name)) name = `${baseName}-${suffix++}${extension}`;
    const imageHandle = await images.getFileHandle(name, { create: true });
    const writable = await imageHandle.createWritable();
    await writable.write(file);
    await writable.close();
    state.imageNames.push(name);
    state.imageNames.sort((first, second) => first.localeCompare(second));
    state.data.sections[input.dataset.section].image = `images/${name}`;
    render();
    setStatus(`Added images/${name}. Save changes to keep the image path.`, "saved");
  } catch (error) {
    setStatus(error.message || "Could not save this image.", "error");
  }
}

document.querySelector("#open-folder").addEventListener("click", openFolder);
saveButton.addEventListener("click", saveMenu);
bottomSaveButton.addEventListener("click", saveMenu);
addCategoryButton.addEventListener("click", () => {
  const title = "New category";
  const category = { id: createCategoryId(title), title, items: [] };
  newCategories.add(category);
  state.data.sections.push(category);
  render();
  setStatus("Category added. Add products, then save changes.");
});
document.querySelector("#import-menu").addEventListener("change", async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    state.folder = null;
    state.imageNames = [];
    loadMenu(JSON.parse(await file.text()));
    setStatus("Menu imported. Save menu downloads an updated menu.json file.");
  } catch (error) {
    setStatus(error.message || "That file is not valid menu JSON.", "error");
  }
  event.target.value = "";
});

sectionsList.addEventListener("input", event => {
  const control = event.target;
  const { kind, field, section, item } = control.dataset;
  if (kind === "section") {
    const category = state.data.sections[section];
    category[field] = control.value;
    if (field === "title" && newCategories.has(category)) {
      category.id = createCategoryId(control.value, category);
      control.closest(".category-card").querySelector(".category-id").textContent = `ID: ${category.id}`;
    }
  }
  if (kind === "item") {
    state.data.sections[section].items[item][field] = control.type === "number"
      ? (control.value === "" ? "" : Number(control.value))
      : control.value;
  }
  if (kind === "section" || kind === "item") setStatus("Unsaved changes.");
});

sectionsList.addEventListener("change", event => {
  const control = event.target;
  const sectionIndex = Number(control.dataset.section);
  if (control.dataset.action === "upload-image") {
    saveImage(control);
    return;
  }
  if (control.dataset.action === "select-image") {
    const image = control.value;
    state.data.sections[sectionIndex].image = image;
    render();
    setStatus(image ? "Category image selected. Save changes to update the menu." : "Default category photo selected. Save changes to update the menu.");
    return;
  }
  if (control.dataset.action === "price-mode") {
    const item = state.data.sections[sectionIndex].items[Number(control.dataset.item)];
    if (control.value === "single") {
      item.price = Number.isFinite(item.small) ? item.small : 0;
      delete item.small;
      delete item.big;
      delete item.priceLabel;
    } else {
      const currentPrice = Number.isFinite(item.price) ? item.price : 0;
      item.small = currentPrice;
      item.big = currentPrice;
      item.priceLabel = "Small / Big";
      delete item.price;
    }
    render();
    setStatus("Price format changed. Save changes to update the menu.");
  }
});

sectionsList.addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const sectionIndex = Number(button.dataset.section);
  const section = state.data.sections[sectionIndex];
  if (button.dataset.action === "remove-section") {
    state.data.sections.splice(sectionIndex, 1);
  } else if (button.dataset.action === "add-item") {
    section.items.push({ name: "", price: 0 });
  } else if (button.dataset.action === "remove-item") {
    section.items.splice(Number(button.dataset.item), 1);
  } else {
    return;
  }
  render();
  setStatus("Menu updated. Save changes to keep it.");
});

setEnabled(false);