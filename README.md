# NotesFlashCards

Generate study flashcards from lecture notes with the Groq API in a simple static frontend.

The app is a static browser UI in [index.html](C:/Users/dorob/OneDrive/Desktop/Projects/NotesFlashCards/index.html) with its logic in [app.js](C:/Users/dorob/OneDrive/Desktop/Projects/NotesFlashCards/app.js) and styles in [styles.css](C:/Users/dorob/OneDrive/Desktop/Projects/NotesFlashCards/styles.css).

## Setup

Put your Groq key in [.env](C:/Users/dorob/OneDrive/Desktop/Projects/NotesFlashCards/.env) as `API=` or `API_KEY=`.

Open [index.html](C:/Users/dorob/OneDrive/Desktop/Projects/NotesFlashCards/index.html) through a local web server so the page can load `.env` automatically.

## Usage

Paste your lecture notes into the textarea and click `Make flashcards`.

## Output

- Preview cards directly in the browser
- Download `flashcards.json`
- Download `flashcards.csv`

JSON format:

```json
{
  "flashcards": [
    {
      "question": "What is photosynthesis?",
      "answer": "The process plants use to convert light energy into chemical energy.",
      "tags": ["biology", "plants"]
    }
  ]
}
```

## Note

This frontend calls Groq directly from the browser, so any key that the page can load is still exposed to anyone who can load the page. For a real deployment, move the key behind a small backend proxy.
