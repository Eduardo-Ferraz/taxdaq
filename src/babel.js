// Adapted from Tokens4Humanity/Babel public/correlation.js under Apache 2.0. TAXDAQ uses continuous fiscal axes.
export function pearson(a, b) {
  const mean = (v) => v.reduce((s, n) => s + n, 0) / v.length;
  if (a.length < 3) return null;
  const x = mean(a),
    y = mean(b);
  let xy = 0,
    xx = 0,
    yy = 0;
  for (let i = 0; i < a.length; i++) {
    const dx = a[i] - x,
      dy = b[i] - y;
    xy += dx * dy;
    xx += dx * dx;
    yy += dy * dy;
  }
  return xx && yy ? xy / Math.sqrt(xx * yy) : null;
}
export function position(field, groups) {
  const w = field.clientWidth,
    h = field.clientHeight;
  if (!w || !h) return;
  const dots = Array.from(field.querySelectorAll(".dot"), (el, i) => {
    const { x, y } = groups[i][0];
    const radius =
      el.offsetWidth / 2 + (el.classList.contains("current") ? 3 : 0);
    return {
      el,
      radius,
      x: (x * w) / 100,
      y: ((100 - y) * h) / 100,
      dx: 0,
      dy: 0,
    };
  });
  const placed = [];
  let stems = "";
  for (const d of dots.sort((a, b) => b.radius - a.radius)) {
    // Place larger targets first, then search outwards in pixel rings.
    search: for (let radius = 0; radius < 100; radius += 2) {
      const count = Math.max(1, Math.ceil(radius * 2));
      for (let j = 0; j < count; j++) {
        const angle = (j * 2 * Math.PI) / count;
        const dx = radius * Math.cos(angle),
          dy = radius * Math.sin(angle);
        const x = d.x + dx,
          y = d.y + dy;
        if (x < 0 || x > w || y < 0 || y > h) continue;
        if (
          placed.some(
            (p) =>
              (p.x + p.dx - x) ** 2 + (p.y + p.dy - y) ** 2 <
              (p.radius + d.radius + 2) ** 2,
          )
        )
          continue;
        d.dx = dx;
        d.dy = dy;
        break search;
      }
    }
    placed.push(d);
    d.el.style.translate = `${d.dx}px ${d.dy}px`;
    if (d.dx || d.dy)
      stems += `<path d="M${d.x} ${d.y}l${d.dx} ${d.dy}"/><circle cx="${d.x}" cy="${d.y}" r="1.7"/>`;
  }
  field.querySelector("svg").innerHTML = stems;
}
