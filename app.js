const form = document.querySelector("#flashcard-form");
const countInput = document.querySelector("#count");
const notesInput = document.querySelector("#notes");
const statusMessage = document.querySelector("#status-message");
const flashcardGrid = document.querySelector("#flashcard-grid");
const emptyState = document.querySelector("#empty-state");
const template = document.querySelector("#flashcard-template");
const clearButton = document.querySelector("#clear-button");
const DEFAULT_MODEL = "llama-3.3-70b-versatile";
let apiKey = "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"; // this is bad practice, but good for example app
let currentFlashcards = [];
const configReady = loadConfig();

const promptTemplate = (notes, count) => `You are a study assistant.

Convert the lecture notes below into concise study flashcards.

Requirements:
- Return valid JSON only.
- Return an object with a single top-level key named "flashcards".
- "flashcards" must be an array of objects.
- Each object must contain:
  - "question": a clear question
  - "answer": a concise answer
  - "tags": an array of 1 to 3 short tags
- Prefer conceptual understanding over trivia.
- Avoid duplicate cards.
- If the notes are thin, produce fewer but higher-quality cards.
- Generate exactly ${count} flashcards unless the notes do not support that many, in which case generate fewer.

Lecture notes:
"""
${notes}
"""`;

form.addEventListener("submit", handleSubmit);
clearButton.addEventListener("click", clearForm);

async function loadConfig() {
  try {
    const response = await fetch(`./.env?ts=${Date.now()}`, { cache: "no-store" });
    if (!response.ok) {
      throw new Error("Could not load .env");
    }

    const envText = await response.text();
    const env = parseEnv(envText);
    apiKey = env.API_KEY || env.API || "";

    if (!apiKey) {
      throw new Error("Missing API key in .env");
    }

    setStatus('Paste notes and click "Make flashcards".', "idle");
  } catch (error) {
    setStatus("App setup could not be loaded automatically.", "error");
  }
}

function parseEnv(envText) {
  const entries = {};
  for (const rawLine of envText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }

    const separatorIndex = line.indexOf("=");
    if (separatorIndex === -1) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    const value = line.slice(separatorIndex + 1).trim().replace(/^['"]|['"]$/g, "");
    entries[key] = value;
  }
  return entries;
}

async function handleSubmit(event) {
  event.preventDefault();
  await configReady;

  const count = Number.parseInt(countInput.value, 10);
  const notes = notesInput.value.trim();

  if (!apiKey) {
    setStatus("App setup could not be loaded automatically.", "error");
    return;
  }

  if (!notes || !Number.isFinite(count)) {
    setStatus("Enter lecture notes and a valid card count.", "error");
    return;
  }

  toggleBusy(true);
  setStatus("Generating flashcards from Groq...", "loading");

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: DEFAULT_MODEL,
        messages: [
          { role: "system", content: "You create accurate study flashcards." },
          { role: "user", content: promptTemplate(notes, count) },
        ],
        temperature: 0.4,
        response_format: { type: "json_object" },
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      const message = data?.error?.message || "Groq request failed.";
      throw new Error(message);
    }

    const cards = extractFlashcards(data);
    renderFlashcards(cards);
    setStatus(`Generated ${cards.length} flashcards. Click any card to flip it.`, "success");
  } catch (error) {
    currentFlashcards = [];
    renderFlashcards([]);
    setStatus(error.message || "Failed to generate flashcards.", "error");
  } finally {
    toggleBusy(false);
  }
}

function extractFlashcards(responseJson) {
  const content = responseJson?.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new Error("Groq returned an empty response.");
  }

  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch (error) {
    throw new Error("Groq did not return valid JSON.");
  }

  const flashcards = parsed.flashcards;
  if (!Array.isArray(flashcards) || flashcards.length === 0) {
    throw new Error("No flashcards were returned.");
  }

  return flashcards.map((card, index) => {
    const question = String(card.question || "").trim();
    const answer = String(card.answer || "").trim();
    const tags = Array.isArray(card.tags)
      ? card.tags.map((tag) => String(tag).trim()).filter(Boolean)
      : [];

    if (!question || !answer) {
      throw new Error(`Flashcard ${index + 1} is missing required content.`);
    }

    return { question, answer, tags };
  });
}

function renderFlashcards(cards) {
  currentFlashcards = cards;
  flashcardGrid.innerHTML = "";
  emptyState.classList.toggle("is-visible", cards.length === 0);

  for (const card of cards) {
    const fragment = template.content.cloneNode(true);
    const flashcard = fragment.querySelector(".flashcard");
    fragment.querySelector(".card-question").textContent = card.question;
    fragment.querySelector(".card-answer").textContent = card.answer;

    const tagsContainer = fragment.querySelector(".card-tags");
    for (const tag of card.tags) {
      const pill = document.createElement("span");
      pill.className = "card-tag";
      pill.textContent = tag;
      tagsContainer.appendChild(pill);
    }

    flashcard.addEventListener("click", () => {
      flashcard.classList.toggle("is-flipped");
    });

    flashcardGrid.appendChild(fragment);
  }
}

function setStatus(message, variant) {
  statusMessage.textContent = message;
  statusMessage.className = `status ${variant}`;
}

function toggleBusy(isBusy) {
  document.querySelector("#generate-button").disabled = isBusy;
}

function clearForm() {
  notesInput.value = "";
  countInput.value = "12";
  flashcardGrid.innerHTML = "";
  currentFlashcards = [];
  emptyState.classList.add("is-visible");
  setStatus(apiKey ? 'Paste notes and click "Make flashcards".' : "App setup could not be loaded automatically.", apiKey ? "idle" : "error");
}
