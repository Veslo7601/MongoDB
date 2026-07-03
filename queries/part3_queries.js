// mongosh "ВАШ_URI" --file queries/part3_queries.js
db = db.getSiblingDB("spotify");

// --- Завдання 1. Топ-10 виконавців за середньою популярністю ---
print("\n=== 1. Топ-10 виконавців за середньою популярністю (мін. 5 треків) ===");
const topArtists = db.tracks.aggregate([
  { $unwind: "$artists" },
  {
    $group: {
      _id: "$artists",
      track_count: { $sum: 1 },
      avg_popularity: { $avg: "$popularity" },
    },
  },
  { $match: { track_count: { $gte: 5 } } },
  {
    $project: {
      _id: 0,
      artist: "$_id",
      avg_popularity: { $round: ["$avg_popularity", 1] },
    },
  },
  { $sort: { avg_popularity: -1 } },
  { $limit: 10 },
]).toArray();
printjson(topArtists);

// --- Завдання 2. Розподіл треків за настроєм ---
// Поріг "високий/низький" для valence та energy взято на середині шкали (0.5),
// оскільки обидва поля нормалізовані у діапазон [0, 1].
print("\n=== 2. Розподіл треків за настроєм ===");
const moodDistribution = db.tracks.aggregate([
  {
    $addFields: {
      mood: {
        $switch: {
          branches: [
            {
              case: { $and: [{ $gte: ["$audio_features.valence", 0.5] }, { $gte: ["$audio_features.energy", 0.5] }] },
              then: "happy",
            },
            {
              case: { $and: [{ $lt: ["$audio_features.valence", 0.5] }, { $gte: ["$audio_features.energy", 0.5] }] },
              then: "angry",
            },
            {
              case: { $and: [{ $gte: ["$audio_features.valence", 0.5] }, { $lt: ["$audio_features.energy", 0.5] }] },
              then: "calm",
            },
          ],
          default: "sad",
        },
      },
    },
  },
  { $group: { _id: "$mood", track_count: { $sum: 1 } } },
  { $project: { _id: 0, mood: "$_id", track_count: 1 } },
  { $sort: { track_count: -1 } },
]).toArray();
printjson(moodDistribution);

// --- Завдання 3. Найбільш "танцювальний" жанр ---
print("\n=== 3. Жанри за середньою танцювальністю (мін. 100 треків) ===");
const danceableGenres = db.tracks.aggregate([
  {
    $group: {
      _id: "$track_genre",
      avg_danceability: { $avg: "$audio_features.danceability" },
      avg_energy: { $avg: "$audio_features.energy" },
      avg_valence: { $avg: "$audio_features.valence" },
      track_count: { $sum: 1 },
    },
  },
  { $match: { track_count: { $gte: 100 } } },
  {
    $project: {
      _id: 0,
      genre: "$_id",
      avg_danceability: { $round: ["$avg_danceability", 3] },
      avg_energy: { $round: ["$avg_energy", 3] },
      avg_valence: { $round: ["$avg_valence", 3] },
      track_count: 1,
    },
  },
  { $sort: { avg_danceability: -1 } },
]).toArray();
printjson(danceableGenres);
