/* ONE BLOCK PER DAY. Add new days to the list.
   date  : YYYY-MM-DD (the player's local date)
   ai    : path to the AI image
   real  : paths to the real photos (8 gives a 3x3 grid; 3, 5 or 11 also work)
   tell  : shown after the game (how you could have spotted it)
   The page shuffles the grid for you, so order never matters.            */
window.PUZZLES = [
  {
    date: "2026-12-12",
    ai: "images/s05.svg",
    real: ["images/s01.svg","images/s02.svg","images/s03.svg","images/s04.svg",
           "images/s06.svg","images/s07.svg","images/s08.svg","images/s09.svg"],
    tell: "Sample puzzle: the tile labelled sample 5 is standing in for the AI image."
  }
];
