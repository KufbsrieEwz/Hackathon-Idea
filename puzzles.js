/* ONE BLOCK PER DAY.
   date   : YYYY-MM-DD (the player's local date)
   real   : your real photos for the day. 48 is the minimum for no repeats inside
            a grid. 133 means no photo appears twice in a day.
   levels : six AI images, in order 2x2, 3x3, 4x4, 5x5, 6x6, 7x7.
            "tell" is shown after the level (how you could have spotted it).
   The page picks and shuffles the grids for you.                          */
const samples = n => Array.from({length:n}, (_, i) => "images/real" + String(i + 1).padStart(2, "0") + ".svg");

window.PUZZLES = [
  {
    date: "2026-12-12",
    real: samples(48),   // replace with a list: ["images/a1.jpg", "images/a2.jpg", ...]
    levels: [
      { ai: "images/ai1.svg", tell: "Sample level 1." },
      { ai: "images/ai2.svg", tell: "Sample level 2." },
      { ai: "images/ai3.svg", tell: "Sample level 3." },
      { ai: "images/ai4.svg", tell: "Sample level 4." },
      { ai: "images/ai5.svg", tell: "Sample level 5." },
      { ai: "images/ai6.svg", tell: "Sample level 6." }
    ]
  }
];
