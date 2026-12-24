/* Turns smooth drawings into pixel art. data is a list of colors: red, green, blue and alpha for every dot. */
const Pixels = (() => {
  const SOLID = 200, STEP = 16;                                   // SOLID: less alpha than this is a shadow or a glow
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; // the classic pattern for mixing two colors

  /* How big one pixel is on the screen, and the zoom that makes it fit. detail: pixels per drawing unit. */
  const fit = (zoom, detail, screen) => {
    const pixel = Math.max(1, Math.round(zoom / detail * screen)) / screen;
    return { pixel, zoom: pixel * detail };
  };

  /* Gives a shape sharp edges, an outline, light from the top left and shade at the bottom right. */
  const sculpt = (data, w, h) => {
    const solid = new Uint8Array(w * h), old = new Uint8ClampedArray(data);
    for (let i = 0; i < solid.length; i++) solid[i] = data[i * 4 + 3] >= SOLID ? 1 : 0;
    const at = (x, y) => x >= 0 && y >= 0 && x < w && y < h ? solid[y * w + x] : 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, p = i * 4;
      if (!solid[i]) {
        const side = at(x - 1, y) ? i - 1 : at(x + 1, y) ? i + 1 : at(x, y - 1) ? i - w : at(x, y + 1) ? i + w : -1;
        if (side < 0) continue;
        for (let k = 0; k < 3; k++) data[p + k] = old[side * 4 + k] * .3 + (k === 2 ? 14 : 5);
        data[p + 3] = 255;
        continue;
      }
      const mixed = (x + y) & 1;
      let light = 1;
      if (!at(x - 1, y - 1) || !at(x, y - 1)) light = 1.24;
      else if (!at(x - 2, y - 2) && mixed) light = 1.12;
      if (!at(x + 1, y + 1) || !at(x + 1, y)) light = .7;
      else if (!at(x + 2, y + 2) || (!at(x + 3, y + 3) && mixed)) light *= .82;
      for (let k = 0; k < 3; k++) data[p + k] = old[p + k] * light;
      data[p + 3] = 255;
    }
  };

  /* A little more contrast, and only a few steps of each color. left and top keep the pattern still when the camera moves. */
  const TABLE = Array.from(BAYER, spot => Uint8ClampedArray.from({ length: 256 }, (_, v) => {
    const strong = v + (v - 118) * .08;
    return Math.floor((strong + (spot + .5) / 16 * STEP) / STEP) * STEP;
  }));
  const fewerColors = (data, w, left = 0, top = 0) => {
    for (let i = 0, x = 0, y = 0; i < data.length; i += 4) {
      const table = TABLE[((y + top) & 3) * 4 + ((x + left) & 3)];
      data[i] = table[data[i]]; data[i + 1] = table[data[i + 1]]; data[i + 2] = table[data[i + 2]];
      if (++x === w) { x = 0; y++; }
    }
  };

  /* Rough patches and grains, so the ground looks like grass, stone or snow. */
  const roughen = (data, w, amount) => {
    const hash = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
    const smooth = (x, y, size) => {
      const a = Math.floor(x / size), b = Math.floor(y / size), u = x / size - a, v = y / size - b;
      return (hash(a, b) * (1 - u) + hash(a + 1, b) * u) * (1 - v) + (hash(a, b + 1) * (1 - u) + hash(a + 1, b + 1) * u) * v;
    };
    for (let i = 0, x = 0, y = 0; i < data.length; i += 4) {
      const patch = Math.round((smooth(x, y, 11) - .5) * 5) / 5, grain = hash(x, y), change = (patch * 1.6 + (grain > .93 ? .8 : grain < .06 ? -.8 : 0)) * amount;
      data[i] += change; data[i + 1] += change; data[i + 2] += change;
      if (++x === w) { x = 0; y++; }
    }
  };

  /* Tiny letters for the signs on the houses: 3 wide and 5 high, one number per row. */
  const LETTERS = { A: [2, 5, 7, 5, 5], D: [6, 5, 5, 5, 6], E: [7, 4, 6, 4, 7], F: [7, 4, 6, 4, 4], G: [3, 4, 5, 5, 3], H: [5, 5, 7, 5, 5], I: [7, 2, 2, 2, 7], J: [1, 1, 1, 5, 2], N: [6, 5, 5, 5, 5], O: [2, 5, 5, 5, 2], P: [6, 5, 6, 4, 4], R: [6, 5, 6, 5, 5], S: [3, 4, 2, 1, 6], T: [7, 2, 2, 2, 2] };
  const write = (word, dot) => {
    const letters = [...word.toUpperCase()];
    letters.forEach((letter, i) => LETTERS[letter]?.forEach((row, y) => { for (let x = 0; x < 3; x++) if (row & (4 >> x)) dot(i * 4 + x - (letters.length * 4 - 1) / 2, y); }));
  };

  return { fit, sculpt, fewerColors, roughen, write };
})();
