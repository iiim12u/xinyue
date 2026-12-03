// 当前仅做前端展示，不会上传表单数据或向客户发送消息。
(() => {
  "use strict";

  // 所有规格只在 products.js 中维护，页面上的各处都读取同一份数据。
  const catalog = window.XINYUE_CATALOG || { unit: "mm", examples: true, series: [] };
  const productName = "防水轻触开关（微动贴片）";
  const unit = catalog.unit;
  const products = catalog.series.flatMap((series) =>
    series.heights.map((height) => ({
      id: `${series.id}:${height}`,
      seriesId: series.id,
      size: series.size.join(" × "),
      height: String(height),
      heightKey: String(Number(height)),
      spec: [...series.size, height].join(" × "),
      details: (series.details && series.details[String(height)]) || null,
      example: Boolean(catalog.examples) && !(series.details && series.details[String(height)]),
    }))
  );
  const productById = new Map(products.map((product) => [product.id, product]));

  const menuToggle = document.querySelector(".menu-toggle");
  const nav = document.getElementById("main-nav");
  function closeMenu() {
    nav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  }
  menuToggle.addEventListener("click", () => {
    const expanded = menuToggle.getAttribute("aria-expanded") !== "true";
    menuToggle.setAttribute("aria-expanded", String(expanded));
    nav.classList.toggle("open", expanded);
  });
  nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("open")) {
      closeMenu();
      menuToggle.focus();
    }
  });
  window.matchMedia("(min-width: 761px)").addEventListener("change", closeMenu);

  const navLinks = [...nav.querySelectorAll("a")];
  const sections = [...document.querySelectorAll("main section[id]")];
  function updateActiveNav() {
    let active = sections[0].id;
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= 145) active = section.id;
    }
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 8) {
      active = "contact";
    }
    navLinks.forEach((link) => {
      const current = link.getAttribute("href") === `#${active}`;
      link.classList.toggle("active", current);
      if (current) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  let scrollPending = false;
  window.addEventListener("scroll", () => {
    if (scrollPending) return;
    scrollPending = true;
    window.requestAnimationFrame(() => { updateActiveNav(); scrollPending = false; });
  }, { passive: true });
  window.addEventListener("resize", updateActiveNav);
  updateActiveNav();

  const sizeFilters = document.getElementById("size-filters");
  const heightFilter = document.getElementById("height-filter");
  const productGrid = document.getElementById("product-grid");
  let selectedSize = "all";

  function makeOption(value, label) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    return option;
  }

  // 从数据自动生成尺寸与高度选项，避免以后改规格时漏改筛选器。
  const sizes = [
    { id: "all", label: "全部尺寸" },
    ...catalog.series.map((series) => ({ id: series.id, label: `${series.size.join(" × ")} ${unit}` })),
  ];
  sizes.forEach((size) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "filter-button";
    button.dataset.size = size.id;
    button.textContent = size.label;
    button.classList.toggle("active", size.id === selectedSize);
    button.setAttribute("aria-pressed", String(size.id === selectedSize));
    sizeFilters.append(button);
  });

  products.forEach((product) => {
    const card = document.createElement("article");
    card.className = "product-card";
    card.dataset.product = product.id;
    // 此模板只包含固定标记。规格文字通过 textContent 填入。
    card.innerHTML = `
      <button class="product-visual" type="button">
        <span class="visual-corner">TACTILE SWITCH / SMD</span>
        <span class="schematic-switch" aria-hidden="true"><span class="pin pin-a"></span><span class="pin pin-b"></span><span class="pin pin-c"></span><span class="pin pin-d"></span><span class="switch-body"><span class="switch-cap"></span></span></span>
        <span class="photo-pending">产品图片待补充 · 外形仅为示意</span>
      </button>
      <div class="product-body">
        <div class="product-label"></div>
        <h3><span></span> <small></small></h3>
        <p>防水轻触开关 · 微动贴片</p>
        <div class="product-specs"><span>产品高度 <b class="card-height"></b></span><span>报价 <b>联系询价</b></span></div>
        <p class="example-label">示例规格 · 待核对</p>
        <button class="detail-button" type="button">查看此规格 <span aria-hidden="true">↗</span></button>
      </div>`;
    card.querySelector(".product-label").textContent = `${product.size} ${unit} 系列`;
    card.querySelector("h3 > span").textContent = product.spec;
    card.querySelector("h3 > small").textContent = unit;
    card.querySelector(".card-height").textContent = `${product.height} ${unit}`;
    const status = card.querySelector(".example-label");
    status.hidden = !product.example && !product.details;
    if (product.details) {
      card.classList.add("has-document");
      status.textContent = "已按资料整理 · 部分参数待核对";
      const image = document.createElement("img");
      image.className = "product-source-image";
      image.src = product.details.image;
      image.alt = product.details.imageAlt;
      image.width = 605;
      image.height = 645;
      image.loading = "lazy";
      card.querySelector(".schematic-switch").replaceWith(image);
      card.querySelector(".photo-pending").textContent = "规格承认书原图 · 非产品实拍";
      const modelCaption = document.createElement("p");
      modelCaption.className = "model-caption";
      modelCaption.textContent = product.details.model;
      card.querySelector(".product-specs").before(modelCaption);
    }
    card.querySelectorAll("button").forEach((button) => {
      button.dataset.detail = product.id;
      button.setAttribute("aria-label", `查看 ${product.spec} ${unit} 防水轻触开关`);
    });
    productGrid.append(card);
  });

  const cards = [...productGrid.querySelectorAll(".product-card")];
  function updateHeightOptions() {
    const previous = heightFilter.value;
    const heights = new Map();
    products.filter((product) => selectedSize === "all" || product.seriesId === selectedSize)
      .forEach((product) => heights.set(product.heightKey, product.height));
    const options = [...heights.entries()].sort(([a], [b]) => Number(a) - Number(b));
    heightFilter.replaceChildren(
      makeOption("all", "全部高度"),
      ...options.map(([value, height]) => makeOption(value, `${height} ${unit}`))
    );
    // 换尺寸时保留仍然存在的高度；不存在则回到全部高度。
    heightFilter.value = heights.has(previous) ? previous : "all";
  }

  function filterProducts() {
    let count = 0;
    cards.forEach((card) => {
      const product = productById.get(card.dataset.product);
      card.hidden = (selectedSize !== "all" && product.seriesId !== selectedSize)
        || (heightFilter.value !== "all" && product.heightKey !== heightFilter.value);
      if (!card.hidden) count += 1;
    });
    const documentedCount = cards.filter((card) => !card.hidden && productById.get(card.dataset.product).details).length;
    document.getElementById("result-count").textContent = `展示 ${count} 个规格${documentedCount ? ` · ${documentedCount} 款有资料` : ""}`;
    document.getElementById("empty-products").hidden = count > 0;
    updateActiveNav();
  }

  sizeFilters.addEventListener("click", (event) => {
    const button = event.target.closest("[data-size]");
    if (!button) return;
    selectedSize = button.dataset.size;
    sizeFilters.querySelectorAll("button").forEach((item) => {
      const selected = item === button;
      item.classList.toggle("active", selected);
      item.setAttribute("aria-pressed", String(selected));
    });
    updateHeightOptions();
    filterProducts();
  });
  heightFilter.addEventListener("change", filterProducts);
  updateHeightOptions();
  filterProducts();
  document.getElementById("catalog-note").textContent =
    `尺寸与高度按规格品名筛选，单位：${unit}；实际安装尺寸请核对图纸。`
    + (catalog.examples ? "标注“示例”的规格仍待补充核对。" : "")
    + "原图只对应有资料的型号，其他图形为占位示意。";

  const form = document.getElementById("inquiry-form");
  const specSelect = document.getElementById("inquiry-spec");
  const customFields = document.getElementById("custom-spec-fields");
  const copyStatus = document.getElementById("copy-status");
  const copyLabel = document.getElementById("copy-label");
  const fallbackPanel = document.getElementById("copy-fallback");
  const generatedText = document.getElementById("generated-inquiry");

  catalog.series.forEach((series) => {
    const group = document.createElement("optgroup");
    group.label = `${series.size.join(" × ")} ${unit} 系列`;
    products.filter((product) => product.seriesId === series.id).forEach((product) => {
      const suffix = product.example ? "（示例）" : product.details ? ` · ${product.details.model}` : "";
      group.append(makeOption(product.id, `${product.spec} ${unit}${suffix}`));
    });
    specSelect.append(group);
  });
  function clearCopyStatus() {
    copyStatus.textContent = "";
    copyLabel.textContent = "复制询价内容";
    fallbackPanel.hidden = true;
  }
  function updateInquiryFields() {
    const hasSelectedSpec = productById.has(specSelect.value);
    customFields.hidden = hasSelectedSpec;
    customFields.querySelectorAll("input").forEach((input) => { input.disabled = hasSelectedSpec; });
    clearCopyStatus();
  }
  specSelect.addEventListener("change", updateInquiryFields);
  form.addEventListener("input", clearCopyStatus);
  updateInquiryFields();

  const dialog = document.getElementById("product-dialog");
  let activeProduct = "";
  let dialogOpener = null;

  function fillSpecifications(list, rows) {
    list.replaceChildren();
    rows.forEach(([label, value]) => {
      const row = document.createElement("div");
      const term = document.createElement("dt");
      const description = document.createElement("dd");
      term.textContent = label;
      description.textContent = value;
      row.append(term, description);
      list.append(row);
    });
  }

  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-detail]");
    if (!button) return;
    const product = productById.get(button.dataset.detail);
    if (!product) return;
    activeProduct = product.id;
    dialogOpener = button;
    const details = product.details;
    document.getElementById("dialog-title").textContent = `${product.spec} ${unit}`;
    document.getElementById("dialog-category").textContent = details ? "防水轻触开关 · 铜按钮款" : "防水轻触开关 · 微动贴片";
    document.getElementById("dialog-description").textContent = details ? details.description
      : "按规格尺寸与产品高度选型。不同铜钉高度对应不同高度需求，具体铜钉规格可进一步沟通。";
    const rows = [
      ["产品型号", details ? details.model : "待补充"],
      ["规格尺寸（品名）", `${product.size} ${unit}`],
      ["名义高度（品名）", `${product.height} ${unit}`],
      ["安装方式", "贴片式"],
    ];
    if (details) rows.push(...details.parameters);
    else rows.push(["铜钉自身高度", "待确认"], ["电气参数", "待补充"], ["IP 防护等级", "待确认"]);
    rows.push(["产品报价", "价格实惠，按规格与需求询价"]);
    fillSpecifications(document.getElementById("dialog-specs"), rows);
    document.getElementById("dialog-photo-placeholder").hidden = Boolean(details);
    const drawingLink = document.getElementById("dialog-drawing-link");
    const sourceFile = document.getElementById("dialog-source-file");
    const sourceCaption = document.getElementById("dialog-source");
    const materialSection = document.getElementById("dialog-material-section");
    const reviewSection = document.getElementById("dialog-review");
    [drawingLink, sourceFile, sourceCaption, materialSection, reviewSection].forEach((item) => { item.hidden = !details; });
    document.getElementById("dialog-review-list").replaceChildren();
    fillSpecifications(document.getElementById("dialog-materials"), details ? details.materials : []);
    if (details) {
      drawingLink.href = details.drawing;
      document.getElementById("dialog-product-image").src = details.image;
      document.getElementById("dialog-product-image").alt = details.imageAlt;
      sourceFile.href = details.sourceFile;
      sourceCaption.textContent = `资料来源：${details.source}`;
      details.reviewNotes.forEach((note) => {
        const item = document.createElement("li");
        item.textContent = note;
        document.getElementById("dialog-review-list").append(item);
      });
    }
    document.getElementById("dialog-note").textContent = details
      ? "以上为所提供资料中的参数与试验要求，不代表新增检测或认证。实际安装尺寸与存在差异的参数请在选型时确认。"
      : `${product.example ? "示例规格与单位待核对。" : ""}产品高度与铜钉自身高度分别确认，具体参数以实际产品为准。`;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    dialog.scrollTop = 0;
  });
  dialog.querySelector(".dialog-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
      dialog.close();
    }
  });
  dialog.addEventListener("close", () => {
    document.body.style.overflow = "";
    if (dialogOpener) dialogOpener.focus({ preventScroll: true });
  });
  document.getElementById("dialog-inquiry").addEventListener("click", () => {
    const product = productById.get(activeProduct);
    if (!product) return;
    specSelect.value = product.id;
    updateInquiryFields();
    dialogOpener = null;
    dialog.close();
    window.location.hash = "contact";
    document.getElementById("contact").scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
    specSelect.focus({ preventScroll: true });
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const values = new FormData(form);
    const selectedProduct = productById.get(specSelect.value);
    const specLines = selectedProduct
      ? `规格（品名尺寸 × 高度）：${selectedProduct.spec} ${unit}`
        + (selectedProduct.example ? "\n规格状态：示例，待确认" : "")
        + (selectedProduct.details ? `\n型号：${selectedProduct.details.model}\n参数状态：按压力与图纸尺寸待核对` : "")
      : `外形尺寸（长 × 宽）：${String(values.get("size") || "").trim() || "待沟通"}\n产品高度：${String(values.get("height") || "").trim() || "待沟通"}`;
    const quantity = String(values.get("quantity") || "").trim() || "待沟通";
    const note = String(values.get("note") || "").trim() || "暂无";
    const inquiry = `芯跃电子询价需求\n产品：${productName}\n${specLines}\n采购数量：${quantity}\n其他需求：${note}\n请协助确认具体规格及优惠报价，谢谢。`;
    generatedText.value = inquiry;
    clearCopyStatus();
    try {
      if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(inquiry);
      copyLabel.textContent = "已复制询价内容";
      copyStatus.textContent = "已复制，可粘贴到微信。此页面未发送任何信息。";
    } catch (error) {
      fallbackPanel.hidden = false;
      generatedText.focus();
      generatedText.select();
      copyStatus.textContent = "请手动复制下方内容。此页面未发送任何信息。";
    }
  });
})();
