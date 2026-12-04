// Maestro runScript (#201): today's Mini, from the site's own files, for the Play store
// shots. `start` is the first two across answers, letter by letter, typed from the board's
// first square (each full word moves the cursor on to the next across clue), so the board is
// a few words in but not finished. `cells`/`letters` are every square and its answer, in
// reading order, to finish the grid by tapping each square and typing its letter.
/* global http, json, output */
const SITE = 'https://dailynoodle.co.uk/';
const list = json(http.get(SITE + 'puzzles-today.json').body);
const item = list.items.filter(function (it) {
  return it.type === 'mini';
})[0];
const file = json(http.get(SITE + item.path.replace(/\.html$/, '.json')).body);
const g = file.data.grid;
const start = [];
let words = 0;
for (let r = 0; r < 5 && words < 2; r++) {
  let c = 0;
  while (c < 5 && words < 2) {
    if (g[r][c] === '#') {
      c++;
      continue;
    }
    let e = c;
    while (e < 5 && g[r][e] !== '#') e++;
    if (e - c >= 2) {
      for (let k = c; k < e; k++) start.push(String(g[r][k]).toUpperCase());
      words++;
    }
    c = e;
  }
}
const cells = [];
const letters = [];
for (let r = 0; r < 5; r++)
  for (let c = 0; c < 5; c++)
    if (g[r][c] !== '#') {
      cells.push('cell-' + r + '-' + c);
      letters.push(String(g[r][c]).toUpperCase());
    }
output.start = start;
output.s = start.length;
output.cells = cells;
output.letters = letters;
output.n = cells.length;
output.i = 0;
