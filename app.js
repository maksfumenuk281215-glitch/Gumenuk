const form = document.querySelector("#generatorForm");
const promptInput = document.querySelector("#prompt");
const generateButton = document.querySelector("#generateButton");
const status = document.querySelector("#status");
const resultShell = document.querySelector("#resultShell");
const resultContent = document.querySelector("#resultContent");
const downloadButton = document.querySelector("#downloadButton");
const galleryGrid = document.querySelector("#galleryGrid");
let selectedType = "image";
let currentUrl = "";

const ideas = [
  ["Футуристичний автомобіль на вулиці Токіо серед неону", "linear-gradient(135deg,#f06d9b,#7028e4 55%,#181c4a)"],
  ["Космонавт у квітковому саду на Марсі, кінематографічне світло", "linear-gradient(135deg,#ffb45e,#9b5de5 55%,#1b1937)"],
  ["Мініатюрний будинок всередині прозорої капсули в лісі", "linear-gradient(135deg,#55c2ad,#235f8a 50%,#101326)"],
  ["Скатертина з какао, краплі, макросвітло, тепла палітра", "linear-gradient(135deg,#b67a51,#40291e 60%,#171014)"],
  ["Променисте місто серед хмар на зорі, CGI-постер", "linear-gradient(135deg,#73c5ff,#7956b9 55%,#1b1732)"],
  ["Жіночий портрет у стилі напівтіньового кіно, зернистість плёнки", "linear-gradient(135deg,#d8a98b,#7e5264 55%,#17151c)"]
];

function renderIdeas() {
  const container = document.querySelector("#ideas");
  container.innerHTML = "";
  const shuffled = [...ideas].sort(() => Math.random() - .5).slice(0, 3);
  for (const [text, art] of shuffled) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "idea";
    button.innerHTML = `<span class="idea-art" style="background:${art}"></span><strong>${text}</strong>`;
    button.addEventListener("click", () => {
      promptInput.value = text;
      promptInput.focus();
    });
    container.appendChild(button);
  }
}

function saveResult(item) {
  const items = JSON.parse(localStorage.getItem("lumina-gallery") || "[]");
  items.unshift(item);
  localStorage.setItem("lumina-gallery", JSON.stringify(items.slice(0, 30)));
  renderGallery();
}

function renderGallery() {
  const items = JSON.parse(localStorage.getItem("lumina-gallery") || "[]");
  galleryGrid.innerHTML = "";
  if (!items.length) {
    galleryGrid.innerHTML = '<p style="color:var(--muted)">Створені фото та відео з’являться тут.</p>';
    return;
  }
  for (const item of items) {
    const card = document.createElement("article");
    card.className = "gallery-card";
    card.innerHTML = item.type === "video"
      ? `<video src="${item.url}" muted controls playsinline></video><p>${item.prompt}</p>`
      : `<img src="${item.url}" alt="${item.prompt}"><p>${item.prompt}</p>`;
    galleryGrid.appendChild(card);
  }
}

function createLocalPreview(prompt) {
  const hash = [...prompt].reduce((value, character) =>
    ((value << 5) - value + character.charCodeAt(0)) | 0, 0);
  const hue = Math.abs(hash) % 360;
  const safePrompt = prompt.slice(0, 90)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024">
    <defs>
      <linearGradient id="b" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="hsl(${hue},78%,58%)"/>
        <stop offset=".55" stop-color="hsl(${(hue + 62) % 360},72%,42%)"/>
        <stop offset="1" stop-color="#090b18"/>
      </linearGradient>
    </defs>
    <rect width="1024" height="1024" fill="url(#b)"/>
    <circle cx="${420 + Math.abs(hash % 180)}" cy="${320 + Math.abs(hash % 130)}" r="300" fill="#fff" opacity=".18"/>
    <path d="M0 780 C240 620 410 880 640 700 C800 570 930 650 1024 560 V1024 H0Z" fill="#090b18" opacity=".72"/>
    <text x="66" y="852" fill="#fff" font-family="Arial" font-size="38" font-weight="700">${safePrompt}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

document.querySelectorAll(".mode").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".mode").forEach((item) => {
      item.classList.remove("active");
      item.setAttribute("aria-checked", "false");
    });
    button.classList.add("active");
    button.setAttribute("aria-checked", "true");
    selectedType = button.dataset.type;
  });
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const prompt = promptInput.value.trim();
  if (!prompt) {
    status.textContent = "Спочатку опишіть, що потрібно створити.";
    promptInput.focus();
    return;
  }

  generateButton.disabled = true;
  generateButton.querySelector("span").textContent = "Створюємо";
  status.textContent = "AI обробляє запит...";
  resultShell.hidden = true;

  try {
    let data;
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, type: selectedType })
      });
      data = await response.json();
      if (!response.ok) throw new Error(data.error || "Не вдалося створити результат");
    } catch {
      data = {
        type: selectedType,
        demo: true,
        url: createLocalPreview(prompt),
        message: "Демо-режим: сервер генерації ще не підключено"
      };
    }

    currentUrl = data.url;
    resultShell.hidden = false;
    resultContent.innerHTML = selectedType === "video"
      ? `<video src="${data.url}" controls autoplay muted loop playsinline></video>`
      : `<img src="${data.url}" alt="${prompt.replace(/"/g, "&quot;")}">`;
    status.textContent = data.message || "Готово!";
    saveResult({ prompt, type: selectedType, url: data.url });
  } catch (error) {
    status.textContent = error.message;
  } finally {
    generateButton.disabled = false;
    generateButton.querySelector("span").textContent = "Створити";
  }
});

downloadButton.addEventListener("click", () => {
  if (!currentUrl) return;
  const link = document.createElement("a");
  link.href = currentUrl;
  link.download = `lumina-${selectedType}-${Date.now()}`;
  link.target = "_blank";
  link.click();
});

document.querySelector("#shuffleIdeas").addEventListener("click", renderIdeas);
document.querySelector("#themeButton").addEventListener("click", () => {
  document.body.classList.toggle("light");
  localStorage.setItem("lumina-theme", document.body.classList.contains("light") ? "light" : "dark");
});

document.querySelector("#mobileMenu").addEventListener("click", () => {
  document.querySelector(".sidebar").classList.toggle("open");
});

document.querySelectorAll(".nav-item").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    const create = button.dataset.view === "create";
    document.querySelector("#createView").hidden = !create;
    document.querySelector("#galleryView").hidden = create;
    document.querySelector(".sidebar").classList.remove("open");
  });
});

if (localStorage.getItem("lumina-theme") === "light") document.body.classList.add("light");

renderIdeas();
renderGallery();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}
