/* ONE BLOCK PER DAY.
   date   : YYYY-MM-DD (the player's local date)
   real   : your real photos for the day. 15 is the minimum for no repeats inside
            a grid. 26 means no photo appears twice in a day.
   levels : three AI images, in order 2x2, 3x3, 4x4.
            "tell" is shown after the level (how you could have spotted it).
   The page picks and shuffles the grids for you.                          */
const samples = n => Array.from({length:n}, (_, i) => "images/real" + String(i + 1).padStart(2, "0") + ".png");

window.PUZZLES = [
  {
    date: "2026-12-12",
    real: samples(26),   // replace with a list: ["images/a1.png", "images/a2.png", ...]
    levels: [
      { ai: "images/ai1.png", tell: "Sample level 1." },
      { ai: "images/ai2.png", tell: "Sample level 2." },
      { ai: "images/ai3.png", tell: "Sample level 3." }
    ]
  }
];
