// mongosh "ВАШ_URI" --file queries/part2_queries.js
db = db.getSiblingDB("spotify");

// --- Завдання 1. Треки для вечірки ---
print("\n=== 1. Треки для вечірки ===");
const partyTracks = db.tracks.find({
  "audio_features.danceability": { $gt: 0.7 },
  "audio_features.energy": { $gt: 0.7 },
  duration_ms: { $gte: 180000, $lte: 300000 },
}).limit(5).toArray();
print("Знайдено (перші 5):");
printjson(partyTracks);

// --- Завдання 2. Виконавці, у яких усі треки популярні ---
print("\n=== 2. Топ-20 стабільно популярних артистів ===");
const popularArtists = db.tracks.aggregate([
  { $unwind: "$artists" },
  {
    $group: {
      _id: "$artists",
      track_count: { $sum: 1 },
      min_popularity: { $min: "$popularity" },
      avg_popularity: { $avg: "$popularity" },
    },
  },
  { $match: { track_count: { $gte: 3 }, min_popularity: { $gte: 60 } } },
  {
    $project: {
      _id: 0,
      artist: "$_id",
      track_count: 1,
      min_popularity: 1,
      avg_popularity: { $round: ["$avg_popularity", 1] },
    },
  },
  { $sort: { track_count: -1, avg_popularity: -1 } },
  { $limit: 20 },
]).toArray();
printjson(popularArtists);

// --- Завдання 3. Нетипові треки (outliers за темпом у межах жанру) ---
print("\n=== 3. Нетипові треки за темпом ===");
const tempoOutliers = db.tracks.aggregate([
  {
    $group: {
      _id: "$track_genre",
      avg_tempo: { $avg: "$audio_features.tempo" },
      stddev_tempo: { $stdDevPop: "$audio_features.tempo" },
    },
  },
  {
    $addFields: {
      outlier_threshold: { $add: ["$avg_tempo", { $multiply: [2, "$stddev_tempo"] }] },
    },
  },
  {
    $lookup: {
      from: "tracks",
      let: { genre: "$_id", threshold: "$outlier_threshold" },
      pipeline: [
        {
          $match: {
            $expr: {
              $and: [
                { $eq: ["$track_genre", "$$genre"] },
                { $gt: ["$audio_features.tempo", "$$threshold"] },
              ],
            },
          },
        },
        { $project: { track_name: 1, popularity: 1, artists: 1, "audio_features.tempo": 1 } },
      ],
      as: "outlier_tracks",
    },
  },
  { $match: { "outlier_tracks.0": { $exists: true } } },
  {
    $project: {
      _id: 0,
      genre: "$_id",
      avg_tempo: { $round: ["$avg_tempo", 1] },
      outlier_threshold: { $round: ["$outlier_threshold", 1] },
      outlier_tracks: 1,
    },
  },
]).toArray();
printjson(tempoOutliers);

// --- Завдання 4. Треки для фонової роботи ---
print("\n=== 4. Треки для фонової роботи ===");
const backgroundTracks = db.tracks.find({
  "audio_features.loudness": { $lt: -10 },
  "audio_features.speechiness": { $lt: 0.1 },
  "audio_features.instrumentalness": { $gt: 0.5 },
  explicit: false,
}).limit(5).toArray();
print("Знайдено (перші 5):");
printjson(backgroundTracks);
