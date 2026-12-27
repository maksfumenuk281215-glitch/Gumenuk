const conversation = document.querySelector("#conversation");
const welcome = document.querySelector("#welcome");
const form = document.querySelector("#chatForm");
const input = document.querySelector("#chatInput");
const sendButton = document.querySelector("#sendButton");
const chatList = document.querySelector("#chatList");
let mode = "chat";
let chats = JSON.parse(localStorage.getItem("lumina-chats") || "[]");
chats = chats.filter((chat, index, all) =>
  all.findIndex((item) => item.id === chat.id) === index);
let activeChatId = null;
let apiBaseUrl = "";

async function loadApiConfig() {
  try {
    const response = await fetch("./config.json", { cache: "no-store" });
    const config = await response.json();
    apiBaseUrl = String(config.apiBaseUrl || "").replace(/\/$/, "");
  } catch {
    apiBaseUrl = "";
  }
}

async function askRealAi(prompt, chat) {
  if (!apiBaseUrl) return null;
  const response = await fetch(`${apiBaseUrl}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      prompt,
      messages: chat.messages.slice(-20).map((message) => ({
        role: message.role,
        content: message.content
      }))
    })
  });
  const data = await response.json();
  if (!response.ok) {
    if (data.demo) return null;
    throw new Error(data.error || "Не вдалося отримати відповідь");
  }
  return data.answer;
}
const suggestions = [
  ["Навчитися чогось", "🎓"],
  ["Створити зображення", "🖼"],
  ["Писати або редагувати", "✎"],
  ["Шукати в Інтернеті", "◎"]
];

function escapeHtml(value) {
  const element = document.createElement("div");
  element.textContent = value;
  return element.innerHTML;
}

function createPreview(prompt) {
  const hash = [...prompt].reduce((value, character) =>
    ((value << 5) - value + character.charCodeAt(0)) | 0, 0);
  const hue = Math.abs(hash) % 360;
  const text = escapeHtml(prompt.slice(0, 90));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="hsl(${hue},72%,56%)"/><stop offset="1" stop-color="#111329"/>
    </linearGradient></defs>
    <rect width="1024" height="1024" fill="url(#g)"/>
    <circle cx="${420 + Math.abs(hash % 180)}" cy="360" r="260" fill="#fff" opacity=".16"/>
    <path d="M0 780 C280 620 430 900 680 690 C840 560 930 650 1024 560V1024H0Z" fill="#090b18" opacity=".75"/>
    <text x="66" y="860" fill="#fff" font-family="Arial" font-size="38" font-weight="700">${text}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function localAnswer(prompt) {
  const text = prompt.trim();
  if (text.length < 2) return "Напишіть запит докладніше.";
  if (/привіт|вітаю/i.test(text)) return "Привіт! Я Lumina — готова допомогти з текстом, ідеями, фото та відео.";
  if (/хто ти|що ти/i.test(text)) return "Я Lumina — універсальний AI-помічник у цьому застосунку. Можу вести розмову й формувати запити для генерації фото чи відео.";
  if (/допомож|можеш/i.test(text)) return "Так. Опишіть ваше завдання — наприклад, тему тексту, ідею для фото або сценарій відео.";
  return `Розумію. Ось варіант продовження: «${text.replace(/[.!?]+$/, "")}». Можна уточнити формат, стиль, аудиторію й бажаний результат.`;
}

function saveChats() {
  localStorage.setItem("lumina-chats", JSON.stringify(chats));
  renderChatList();
}

function renderChatList() {
  chatList.innerHTML = "";
  for (const chat of chats.slice(0, 12)) {
    const button = document.createElement("button");
    button.className = `chat-item${chat.id === activeChatId ? " active" : ""}`;
    button.textContent = chat.title;
    button.addEventListener("click", () => openChat(chat.id));
    chatList.appendChild(button);
  }
}

function ensureChat(prompt) {
  if (!activeChatId) {
    const chat = {
      id: Date.now().toString(),
      title: prompt.slice(0, 38),
      messages: []
    };
    chats.unshift(chat);
    activeChatId = chat.id;
  }
  return chats.find((chat) => chat.id === activeChatId);
}

function addMessage(role, content, mediaUrl = null) {
  const row = document.createElement("article");
  row.className = `message ${role}`;
  const avatar = role === "assistant" ? '<div class="assistant-avatar">✦</div>' : '<div class="user-avatar">К</div>';
  const bubble = document.createElement("div");
  bubble.className = "message-bubble";
  bubble.innerHTML = escapeHtml(content).replace(/\n/g, "<br>");
  if (mediaUrl) {
    const media = mode === "video"
      ? `<video src="${mediaUrl}" controls muted loop playsinline></video>`
      : `<img src="${mediaUrl}" alt="${escapeHtml(content)}">`;
    bubble.innerHTML += `<div class="chat-media">${media}</div>`;
  }
  row.innerHTML = avatar;
  row.appendChild(bubble);
  conversation.appendChild(row);
  conversation.scrollTo({ top: conversation.scrollHeight, behavior: "smooth" });
  return bubble;
}

function openChat(id) {
  activeChatId = id;
  const chat = chats.find((item) => item.id === id);
  conversation.innerHTML = "";
  if (!chat) return;
  for (const message of chat.messages) addMessage(message.role, message.content, message.mediaUrl);
  renderChatList();
  input.focus();
}

function resetConversation() {
  activeChatId = null;
  conversation.innerHTML = "";
  conversation.appendChild(welcome.cloneNode(true));
  renderChatList();
  input.focus();
}

async function submitMessage(prompt) {
  if (!prompt.trim()) return;
  const chat = ensureChat(prompt);
  if (welcome?.isConnected) welcome.remove();
  addMessage("user", prompt);
  chat.messages.push({ role: "user", content: prompt, mediaUrl: null });
  saveChats();

  input.value = "";
  input.style.height = "auto";
  if (sendButton) sendButton.disabled = true;
  const typing = addMessage("assistant", "Обмірковую...");
  await new Promise((resolve) => setTimeout(resolve, 600));
  typing.innerHTML = "";

  let mediaUrl = null;
  let answer;
  if (mode === "image" || mode === "video") {
    mediaUrl = createPreview(prompt);
    answer = mode === "image"
      ? "Створила демонстраційне фото за вашим описом."
      : "Створила демонстраційну відеокартку за вашим описом.";
  } else {
    try {
      answer = await askRealAi(prompt, chat);
    } catch (error) {
      answer = null;
      console.error(error);
    }
    if (!answer) answer = localAnswer(prompt);
  }

  const bubble = typing.parentElement;
  bubble.className = "message assistant";
  bubble.innerHTML = '<div class="assistant-avatar">✦</div>';
  const content = document.createElement("div");
  content.className = "message-bubble";
  content.innerHTML = escapeHtml(answer).replace(/\n/g, "<br>");
  if (mediaUrl) {
    content.innerHTML += mode === "video"
      ? `<div class="chat-media"><video src="${mediaUrl}" controls muted loop playsinline></video></div>`
      : `<div class="chat-media"><img src="${mediaUrl}" alt="${escapeHtml(prompt)}"></div>`;
  }
  bubble.appendChild(content);
  chat.messages.push({ role: "assistant", content: answer, mediaUrl });
  saveChats();
  if (sendButton) sendButton.disabled = false;
  conversation.scrollTo({ top: conversation.scrollHeight, behavior: "smooth" });
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  submitMessage(input.value);
});

input.addEventListener("input", () => {
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, 180)}px`;
});
input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});

document.querySelectorAll(".mode-button").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".mode-button").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    mode = button.dataset.mode;
  });
});

document.querySelector("#mobileMenu").addEventListener("click", () =>
  document.querySelector("#sidebar").classList.toggle("open"));
document.querySelector("#themeButton").addEventListener("click", () => {
  resetConversation();
});
document.querySelector("#attachButton")?.addEventListener("click", () =>
  document.querySelector("#fileInput").click());

document.querySelectorAll("[data-prompt]").forEach((button) => {
  button.addEventListener("click", () => {
    input.value = button.dataset.prompt;
    input.focus();
  });
});

document.querySelectorAll("[data-suggestion]").forEach((button) => {
  button.addEventListener("click", () => {
    input.value = button.dataset.suggestion;
    document.querySelector("#sidebar").classList.remove("open");
    input.focus();
  });
});

document.querySelector("#drawerClose")?.addEventListener("click", () =>
  document.querySelector("#sidebar").classList.remove("open"));

if (localStorage.getItem("lumina-theme") === "light") document.body.classList.add("light");
renderChatList();
loadApiConfig();
