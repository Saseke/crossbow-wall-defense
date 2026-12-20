// 统一以中心为原点，在 24 × 24 坐标系绘制，可直接用于微信 Canvas。
export function drawIcon(ctx, name, cx, cy, size, color = '#ffdc86') {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(size / 24, size / 24);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const ink = '#392116';
  const light = '#fff5c7';

  function path(points) {
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  }
  function fill(paint) {
    ctx.fillStyle = paint;
    ctx.fill();
  }
  function stroke(paint, width) {
    ctx.strokeStyle = paint;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function line(points, paint = color, width = 2) {
    path(points);
    stroke(paint, width);
  }
  function facet(points, paint = color) {
    path(points);
    ctx.closePath();
    fill(paint);
  }
  function disk(x, y, r, paint) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    fill(paint);
  }
  function bolt() {
    line([0, -6, 0, 9]);
    facet([-4, -3, 0, -11, 4, -3, 0, -5]);
    facet([0, -11, 0, -5, -4, -3], light);
    facet([-3.5, 4, 0, 7, 3.5, 4, 3.5, 8, 0, 11, -3.5, 8]);
  }

  switch (name) {
    case 'coin': {
      const gold = ctx.createLinearGradient(-5, -10, 4, 9);
      gold.addColorStop(0, '#fffac2');
      gold.addColorStop(0.42, '#ffdf58');
      gold.addColorStop(1, '#e5820d');
      disk(0, 0.6, 11, '#703307');
      disk(0, -0.4, 10.4, gold);
      disk(0, -0.4, 7.6, '#ac550e');
      disk(0, 0, 6.5, gold);
      facet([0, -5, 3.5, 0, 0, 5, -3.5, 0], '#af570a');
      facet([0, -5, 3.5, 0, 0, 1], light);
      break;
    }
    case 'shield':
      facet([0, -11, 10, -7, 8, 4, 0, 11, -8, 4, -10, -7]);
      facet([0, -8, 7, -5.5, 5.5, 3, 0, 8, -5.5, 3, -7, -5.5], '#314869');
      facet([0, -8, 0, 8, -5.5, 3, -7, -5.5], '#7194b2');
      line([0, -5, 0, 4], light, 1.6);
      line([-3, -2, 3, -2], light, 1.6);
      break;
    case 'sword':
      ctx.rotate(0.72);
      line([0, 4, 0, 11], '#c7803b', 3);
      facet([-2.7, 4, -2.7, -7, 0, -12, 2.7, -7, 2.7, 4], '#a0bdd2');
      facet([-2.7, 4, -2.7, -7, 0, -12, 0, 4], '#ffffff');
      line([-5.5, 5, -4, 3.5, 4, 3.5, 5.5, 5], color, 2.5);
      disk(0, 10.5, 2, color);
      break;
    case 'rapid':
      for (const x of [-10, 0]) facet([x, -8, x + 5, -8, x + 10, 0, x + 5, 8, x, 8, x + 5, 0]);
      break;
    case 'crit':
      ctx.beginPath();
      ctx.arc(0, 0, 7.6, 0, Math.PI * 2);
      stroke(color, 1.7);
      for (let i = 0; i < 4; i++) {
        line([0, -11, 0, -5]);
        ctx.rotate(Math.PI / 2);
      }
      facet([0, -4, 1, -1, 4, 0, 1, 1, 0, 4, -1, 1, -4, 0, -1, -1], light);
      break;
    case 'quiver':
      ctx.rotate(0.38);
      for (const x of [-5, 0, 5]) {
        line([x, -9, x / 2, 0], light, 1.5);
        line([x - 1, -10, x, -7, x + 1, -10], color, 1.5);
      }
      facet([-6, -3, 6, -3, 4, 10, 0, 11, -4, 10], '#bb6535');
      line([-6, -3, 6, -3], color, 3);
      line([-4, 8, 4, 8]);
      facet([0, 0, 2, 3, 0, 6, -2, 3]);
      break;
    case 'snowflake':
      for (let i = 0; i < 6; i++) {
        line([0, 0, 0, -11]);
        line([-3, -8, 0, -5.5, 3, -8], color, 1.6);
        ctx.rotate(Math.PI / 3);
      }
      disk(0, 0, 2.2, '#efffff');
      break;
    case 'flame':
      ctx.beginPath();
      ctx.moveTo(-1, -11);
      ctx.bezierCurveTo(7, -7, 3, -2, 6, -1);
      ctx.lineTo(8, -5);
      ctx.bezierCurveTo(15, 15, -13, 16, -8, 0);
      ctx.lineTo(-5, 2);
      ctx.bezierCurveTo(-6, -4, 0, -4, -1, -11);
      fill(color);
      ctx.beginPath();
      ctx.moveTo(0, -3);
      ctx.bezierCurveTo(-1, 2, -8, 6, 0, 10);
      ctx.bezierCurveTo(6, 9, 5, 2, 0, -3);
      fill('#ffdc61');
      break;
    case 'lightning':
      facet([1, -11, 9, -11, 2, -2, 9, -2, -5, 12, -2, 2, -9, 2]);
      facet([1, -11, 4, -11, -5, 1, -9, 2], light);
      break;
    case 'arrow':
      bolt();
      break;
    case 'pause':
      for (const x of [-8, 3]) {
        facet([x, -9, x + 5, -9, x + 5, 9, x, 9]);
        line([x, 8, x, -9, x + 4, -9], light, 1.2);
      }
      break;
    case 'play':
      facet([-7, -10, 10, 0, -7, 10]);
      break;
    case 'trophy':
      line([-6, -7, -10, -7, -9, -2, -5, 1, 5, 1, 9, -2, 10, -7, 6, -7]);
      facet([-7, -10, 7, -10, 5, 0, 1, 4, 1, 7, 6, 8, 6, 10, -6, 10, -6, 8, -1, 7, -1, 4, -5, 0]);
      line([-6, -9, 6, -9], light);
      facet([-5, -7, -2, -7, -2, 0, -4, -2], light);
      break;
    case 'share':
      line([7, -7, -7, 0, 7, 7], color, 2.5);
      for (const [x, y] of [[7, -7], [-7, 0], [7, 7]]) disk(x, y, 3.5, color);
      break;
    case 'lock':
      ctx.beginPath();
      ctx.arc(0, -4, 5, Math.PI, 2 * Math.PI);
      stroke(color, 2.5);
      line([-5, -4, -5, 0, 5, 0, 5, -4]);
      facet([-8, -2, 8, -2, 8, 10, -8, 10]);
      disk(0, 3, 2, ink);
      line([0, 3, 0, 7], ink);
      break;
    case 'skull':
      disk(0, -2, 9.5, color);
      facet([-5, 3, 5, 3, 5, 10, -5, 10]);
      for (const dir of [-1, 1]) {
        disk(4 * dir, -1, 2.7, ink);
        line([dir * 2, 7, dir * 2, 10], ink, 1.3);
      }
      facet([0, 1, -1.7, 5, 1.7, 5], ink);
      break;
    case 'back':
      line([-9, 0, 9, 0], color, 3);
      line([-2, -7, -9, 0, -2, 7], color, 3);
      break;
    case 'soundOn':
    case 'soundOff':
      facet([-11, -4, -6, -4, 0, -9, 0, 9, -6, 4, -11, 4]);
      if (name === 'soundOn') {
        for (const r of [5, 10]) {
          ctx.beginPath();
          ctx.arc(0, 0, r, -0.8, 0.8);
          stroke(color, 2.2);
        }
      } else {
        line([4, -3, 10, 3]);
        line([4, 3, 10, -3]);
      }
      break;
    case 'adVideo':
      facet([-10, -4, 10, -4, 10, 9, -10, 9]);
      line([-10, -6, 9, -10], color, 3.5);
      for (const x of [-6, 0, 6]) line([x, -6 - x / 5, x + 2, -10 - x / 5], ink, 1.5);
      facet([-3, -2, 5, 2.5, -3, 7], ink);
      break;
    case 'chevronLeft':
    case 'chevronRight':
      if (name === 'chevronRight') ctx.scale(-1, 1);
      line([5, -8, -4, 0, 5, 8], color, 5);
      line([4, -9, -6, 0, 4, 9], light, 1.2);
      break;
  }
  ctx.restore();
}
