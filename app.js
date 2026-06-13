const yardPerMeter = 1.0936132983377078;

const els = {
  rate: document.querySelector("#rateInput"),
  pieceWeight: document.querySelector("#pieceWeightInput"),
  kg: document.querySelector("#kgInput"),
  meter: document.querySelector("#meterInput"),
  yard: document.querySelector("#yardInput"),
  pieceCount: document.querySelector("#pieceCountInput"),
  priceType: document.querySelector("#priceTypeInput"),
  price: document.querySelector("#priceInput"),
  kgPrice: document.querySelector("#kgPriceInput"),
  meterPrice: document.querySelector("#meterPriceInput"),
  yardPrice: document.querySelector("#yardPriceInput"),
  copy: document.querySelector("#copyButton"),
  clear: document.querySelector("#clearButton"),
  status: document.querySelector("#status"),
  tabs: document.querySelectorAll(".tab"),
  quantityPanel: document.querySelector("#quantityPanel"),
  pricePanel: document.querySelector("#pricePanel"),
};

let activeTab = "quantity";
let lastQuantityUnit = "kg";
let isUpdating = false;

function toNumber(value) {
  if (!value || !String(value).trim()) return null;
  const normalized = String(value).trim().replace(",", ".");
  const match = normalized.match(/[+-]?(?:\d+(?:\.\d*)?|\.\d+)/);
  if (!match) return null;
  const number = Number.parseFloat(match[0]);
  return Number.isFinite(number) ? number : null;
}

function formatNumber(value) {
  if (!Number.isFinite(value)) return "";
  return Number.parseFloat(value.toFixed(6)).toString();
}

function setStatus(message) {
  els.status.value = message || "";
}

function getRate() {
  const rate = toNumber(els.rate.value);
  return rate && rate > 0 ? rate : null;
}

function getQuantitySource() {
  const focused = document.activeElement;
  if (focused === els.kg && els.kg.value.trim()) return { unit: "kg", value: toNumber(els.kg.value) };
  if (focused === els.meter && els.meter.value.trim()) return { unit: "meter", value: toNumber(els.meter.value) };
  if (focused === els.yard && els.yard.value.trim()) return { unit: "yard", value: toNumber(els.yard.value) };

  const lastEl = { kg: els.kg, meter: els.meter, yard: els.yard }[lastQuantityUnit];
  if (lastEl && lastEl.value.trim()) return { unit: lastQuantityUnit, value: toNumber(lastEl.value) };

  if (els.kg.value.trim()) return { unit: "kg", value: toNumber(els.kg.value) };
  if (els.meter.value.trim()) return { unit: "meter", value: toNumber(els.meter.value) };
  if (els.yard.value.trim()) return { unit: "yard", value: toNumber(els.yard.value) };
  return null;
}

function updatePieceCount(kg) {
  const pieceWeight = toNumber(els.pieceWeight.value);
  els.pieceCount.value = pieceWeight && pieceWeight > 0 ? formatNumber(kg / pieceWeight) : "";
}

function calculateQuantity({ quiet = true } = {}) {
  const rate = getRate();
  if (!rate) {
    if (!quiet) setStatus("请填写大于 0 的量化值。");
    return;
  }

  const source = getQuantitySource();
  if (!source || source.value === null) {
    if (!quiet) setStatus("请在 KG、Meter 或 Yard 中填写任意一个数值。");
    return;
  }

  let kg;
  let meter;
  let yard;

  if (source.unit === "kg") {
    kg = source.value;
    meter = kg * rate;
    yard = meter * yardPerMeter;
  } else if (source.unit === "meter") {
    meter = source.value;
    kg = meter / rate;
    yard = meter * yardPerMeter;
  } else {
    yard = source.value;
    meter = yard / yardPerMeter;
    kg = meter / rate;
  }

  isUpdating = true;
  if (source.unit !== "kg") els.kg.value = formatNumber(kg);
  if (source.unit !== "meter") els.meter.value = formatNumber(meter);
  if (source.unit !== "yard") els.yard.value = formatNumber(yard);
  updatePieceCount(kg);
  isUpdating = false;
  setStatus("数量已换算。");
}

function calculatePrice({ quiet = true } = {}) {
  const rate = getRate();
  if (!rate) {
    if (!quiet) setStatus("请填写大于 0 的量化值。");
    return;
  }

  const price = toNumber(els.price.value);
  if (price === null) {
    if (!quiet) setStatus("请填写需要换算的价格。");
    return;
  }

  let kgPrice;
  let meterPrice;
  let yardPrice;

  if (els.priceType.value === "netMeter") {
    meterPrice = price;
    kgPrice = meterPrice * rate;
    yardPrice = meterPrice / yardPerMeter;
  } else {
    kgPrice = price;
    meterPrice = kgPrice / rate;
    yardPrice = meterPrice / yardPerMeter;
  }

  els.kgPrice.value = formatNumber(kgPrice);
  els.meterPrice.value = formatNumber(meterPrice);
  els.yardPrice.value = formatNumber(yardPrice);
  setStatus("价格已换算。");
}

function recalculate() {
  if (activeTab === "price") {
    calculatePrice();
  } else {
    calculateQuantity();
  }
}

function copyResults() {
  const text = activeTab === "price"
    ? [
        `价格类型: ${els.priceType.options[els.priceType.selectedIndex].text}`,
        `输入价格: ${els.price.value}`,
        `KG价: ${els.kgPrice.value}`,
        `米价: ${els.meterPrice.value}`,
        `码价: ${els.yardPrice.value}`,
      ].join("\n")
    : [
        `KG: ${els.kg.value}`,
        `Meter: ${els.meter.value}`,
        `Yard: ${els.yard.value}`,
        `理论条数: ${els.pieceCount.value}`,
      ].join("\n");

  navigator.clipboard.writeText(text).then(() => setStatus("结果已复制。"));
}

function clearActiveTab() {
  isUpdating = true;
  if (activeTab === "price") {
    els.price.value = "";
    els.kgPrice.value = "";
    els.meterPrice.value = "";
    els.yardPrice.value = "";
    els.price.focus();
  } else {
    els.kg.value = "";
    els.meter.value = "";
    els.yard.value = "";
    els.pieceCount.value = "";
    lastQuantityUnit = "kg";
    els.kg.focus();
  }
  isUpdating = false;
  setStatus("已清空当前页。");
}

els.tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    activeTab = tab.dataset.tab;
    els.tabs.forEach((item) => item.classList.toggle("is-active", item === tab));
    els.quantityPanel.classList.toggle("is-active", activeTab === "quantity");
    els.pricePanel.classList.toggle("is-active", activeTab === "price");
    setStatus("");
    recalculate();
  });
});

[els.rate, els.pieceWeight].forEach((input) => input.addEventListener("input", recalculate));

[
  [els.kg, "kg"],
  [els.meter, "meter"],
  [els.yard, "yard"],
].forEach(([input, unit]) => {
  input.addEventListener("focus", () => {
    lastQuantityUnit = unit;
  });
  input.addEventListener("input", () => {
    if (isUpdating || !input.value.trim()) return;
    lastQuantityUnit = unit;
    calculateQuantity();
  });
});

els.priceType.addEventListener("change", () => calculatePrice());
els.price.addEventListener("input", () => calculatePrice());
els.copy.addEventListener("click", copyResults);
els.clear.addEventListener("click", clearActiveTab);

document.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    activeTab === "price" ? calculatePrice({ quiet: false }) : calculateQuantity({ quiet: false });
  }
});
