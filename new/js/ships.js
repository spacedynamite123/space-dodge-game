// The ships you can unlock with notes. They differ in looks only: every ship flies the same and has the same small part that can be hit.
// To add one, add a line. The outline is drawn around 0,0 and points up; keep it within 36 of the centre so the shots around it stay clear.
const SHIPS = [
  { id: 'needle', name: 'The Needle', price: 0, about: 'The one you started with.', line: '#ffffff', fill: '#04282c', flame: '#ff8a3c', jets: [[0, 19]], jet: 3.4,
    hull(g) { g.moveTo(0, -30); g.quadraticCurveTo(3, -10, 11, 7); g.lineTo(6, 18); g.lineTo(0, 12); g.lineTo(-6, 18); g.lineTo(-11, 7); g.quadraticCurveTo(-3, -10, 0, -30); g.closePath(); },
    seat: [0, 0, 2.4, 4.6, '#ff8a3c'] },
  { id: 'original', name: 'The Original', price: 40, about: 'The blue ship from your first Space Dodge.', line: '#5cc4ff', fill: '#0a4aa0', flame: '#ff5a1f', jets: [[-4.5, 23], [4.5, 23]], jet: 5,
    hull(g) { g.moveTo(0, -27); g.lineTo(18, -13); g.lineTo(18, 9); g.lineTo(0, 21); g.lineTo(-18, 9); g.lineTo(-18, -13); g.closePath(); },
    seat: [0, -9, 8, 6.5, '#c4ecff'] },
  { id: 'fork', name: 'Tuning Fork', price: 100, about: 'Two prongs, perfectly in tune.', line: '#ffd24a', fill: '#5a3a00', flame: '#ff8a3c', jets: [[0, 25]], jet: 4,
    hull(g) { g.moveTo(-14, -29); g.lineTo(-7, -29); g.lineTo(-7, -7); g.quadraticCurveTo(-7, 0, 0, 0); g.quadraticCurveTo(7, 0, 7, -7); g.lineTo(7, -29); g.lineTo(14, -29); g.lineTo(14, -5); g.quadraticCurveTo(14, 7, 4, 9); g.lineTo(5, 23); g.lineTo(-5, 23); g.lineTo(-4, 9); g.quadraticCurveTo(-14, 7, -14, -5); g.closePath(); },
    seat: [0, 5, 2.6, 2.6, '#fff1b8'] },
  { id: 'manta', name: 'Manta', price: 200, about: 'All wing, gliding on the bass.', line: '#ff8ad8', fill: '#4a0f44', flame: '#b98cff', jets: [[-10, 13], [10, 13]], jet: 3.2, life: 0.7, // drawn smaller in the row of lives, because it is wide
    hull(g) { g.moveTo(0, -22); g.quadraticCurveTo(9, -19, 13, -10); g.quadraticCurveTo(24, -4, 31, 14); g.quadraticCurveTo(18, 7, 9, 11); g.lineTo(0, 26); g.lineTo(-9, 11); g.quadraticCurveTo(-18, 7, -31, 14); g.quadraticCurveTo(-24, -4, -13, -10); g.quadraticCurveTo(-9, -19, 0, -22); g.closePath(); },
    mark(g) { g.moveTo(-15, 1); g.quadraticCurveTo(0, -7, 15, 1); }, seat: [0, -12, 3, 4.4, '#ffd3f1'] },
  { id: 'diamond', name: 'Diamond Stylus', price: 350, about: 'The finest needle a record can have.', line: '#d6f4ff', fill: '#1b57a8', flame: '#7dffcf', jets: [[0, 25]], jet: 4.6,
    hull(g) { g.moveTo(0, -33); g.lineTo(17, -2); g.lineTo(10, 14); g.lineTo(0, 22); g.lineTo(-10, 14); g.lineTo(-17, -2); g.closePath(); },
    mark(g) { g.moveTo(-17, -2); g.lineTo(-6, 2); g.lineTo(6, 2); g.lineTo(17, -2); g.moveTo(0, -33); g.lineTo(-6, 2); g.lineTo(0, 22); g.lineTo(6, 2); g.lineTo(0, -33); }, seat: null },
];
const shipOf = id => SHIPS.find(q => q.id === id) || SHIPS[0];
const ownsShip = (save, q) => !q.price || !!save.owned[q.id];
// pays for a ship and puts you in it; false if it is already yours or you cannot afford it
function buyShip(save, id) {
  const q = SHIPS.find(s => s.id === id); if (!q || ownsShip(save, q) || save.notes < q.price) return false;
  save.notes -= q.price; save.owned[id] = 1; save.ship = id; return true;
}
