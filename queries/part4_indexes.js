// mongosh "ВАШ_URI" --file queries/part4_indexes.js
db = db.getSiblingDB("spotify");

// --- Завдання 1. Аналіз запиту та індексація ---
print("\n=== 1a. explain() ДО створення індексу ===");
printjson(
  db.tracks
    .find({ track_genre: "pop", "audio_features.danceability": { $gte: 0.7 } })
    .sort({ popularity: -1 })
    .explain("executionStats")
);

// Індекс побудований за правилом ESR (Equality, Sort, Range):
// рівність (track_genre) -> сортування (popularity) -> діапазон (danceability).
// Це дозволяє використати індекс і для фільтра, і для сортування без стадії SORT в пам'яті.
print("\n=== 1b. Створення індексу ===");
printjson(db.tracks.createIndex({ track_genre: 1, popularity: -1, "audio_features.danceability": 1 }));

print("\n=== 1c. explain() ПІСЛЯ створення індексу ===");
printjson(
  db.tracks
    .find({ track_genre: "pop", "audio_features.danceability": { $gte: 0.7 } })
    .sort({ popularity: -1 })
    .explain("executionStats")
);

// --- Завдання 2. Індекс для пошуку фонової музики ---
// explicit — рівність, тому ставимо першим полем (ESR: Equality перед Range).
print("\n=== 2a. Створення складеного індексу ===");
printjson(
  db.tracks.createIndex({
    explicit: 1,
    "audio_features.instrumentalness": 1,
    "audio_features.speechiness": 1,
  })
);

print("\n=== 2b. explain() запиту з використанням цього індексу ===");
printjson(
  db.tracks
    .find({
      explicit: false,
      "audio_features.instrumentalness": { $gt: 0.5 },
      "audio_features.speechiness": { $lt: 0.1 },
    })
    .explain("executionStats")
);

// --- Завдання 3. Покривний запит ---
// Використовує індекс із завдання 1: { track_genre: 1, popularity: -1, "audio_features.danceability": 1 }
print("\n=== 3. explain() запиту без проєкції (перевірка на covered query) ===");
printjson(
  db.tracks.find({ track_genre: "pop", popularity: { $gte: 70 } }).explain("executionStats")
);

print("\n=== 3b. Той самий запит, але з проєкцією лише полів індексу (справді covered) ===");
printjson(
  db.tracks
    .find(
      { track_genre: "pop", popularity: { $gte: 70 } },
      { _id: 0, track_genre: 1, popularity: 1, "audio_features.danceability": 1 }
    )
    .explain("executionStats")
);
