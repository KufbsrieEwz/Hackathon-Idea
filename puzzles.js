/* ONE BLOCK PER DAY.
   date   : dd-mm-yyyy. Put that day's pictures in images/dd-mm-yyyy/
   real   : how many real photos, named real01.png, real02.png and so on
            (15 minimum, 26 means none repeats)
   levels : ai1.png, ai2.png, ai3.png for the 2x2, 3x3 and 4x4 grids.
            "tell" is shown after the level (how you could have spotted it).
   The page adds the folder for you.
   Future dates stay locked until that day.                              */

// reals(26) means real01.png, real02.png ... real26.png
const reals = n => Array.from({length:n}, (_, i) => "real" + String(i + 1).padStart(2, "0") + ".png");

window.PUZZLES = [
  {
    date: "12-12-2026",            // pictures are in images/12-12-2026/
    real: reals(26),
    levels: [
      { ai: "ai1.png", tell: "Sample level 1." },
      { ai: "ai2.png", tell: "Sample level 2." },
      { ai: "ai3.png", tell: "Sample level 3." }
    ]
  },
  {
    date: "13-12-2026",            // pictures are in images/13-12-2026/
    real: reals(26),
    levels: [
      { ai: "ai1.png", tell: "Sample level 1." },
      { ai: "ai2.png", tell: "Sample level 2." },
      { ai: "ai3.png", tell: "Sample level 3." }
    ]
  },
  {
    date: "14-12-2026",            // pictures are in images/14-12-2026/
    real: reals(26),
    levels: [
      { ai: "ai1.png", tell: "Sample level 1." },
      { ai: "ai2.png", tell: "Sample level 2." },
      { ai: "ai3.png", tell: "Sample level 3." }
    ]
  }
];
