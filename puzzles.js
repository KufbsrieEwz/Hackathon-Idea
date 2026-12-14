/* ONE BLOCK PER DAY.
   date   : dd-mm-yyyy. Put that day's pictures in images/dd-mm-yyyy/
   real   : file names of the real photos (15 minimum, 26 means none repeats)
   levels : three AI images, in order 2x2, 3x3, 4x4.
            "tell" is shown after the level (how you could have spotted it).
   Write file names only. The page adds the folder for you.
   Future dates stay locked until that day.                              */

// the sample days share one list; give each real day its own list
const REAL = ["img01.png", "img02.png", "img03.png", "img04.png", "img05.png", "img06.png", "img08.png", "img09.png", "img10.png", "img11.png", "img12.png", "img13.png", "img14.png", "img16.png", "img17.png", "img18.png", "img19.png", "img20.png", "img21.png", "img22.png", "img24.png", "img25.png", "img26.png", "img27.png", "img28.png", "img29.png"];

window.PUZZLES = [
  {
    date: "12-12-2026",            // pictures are in images/12-12-2026/
    real: REAL,
    levels: [
      { ai: "img07.png", tell: "Sample level 1." },
      { ai: "img15.png", tell: "Sample level 2." },
      { ai: "img23.png", tell: "Sample level 3." }
    ]
  },
  {
    date: "13-12-2026",            // pictures are in images/13-12-2026/
    real: REAL,
    levels: [
      { ai: "img07.png", tell: "Sample level 1." },
      { ai: "img15.png", tell: "Sample level 2." },
      { ai: "img23.png", tell: "Sample level 3." }
    ]
  },
  {
    date: "14-12-2026",            // pictures are in images/14-12-2026/
    real: REAL,
    levels: [
      { ai: "img07.png", tell: "Sample level 1." },
      { ai: "img15.png", tell: "Sample level 2." },
      { ai: "img23.png", tell: "Sample level 3." }
    ]
  }
];
