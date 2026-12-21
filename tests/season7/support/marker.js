import { expect } from '@playwright/test';

// Distinct magenta border makes a shifted marker observable in the canvas
// and the decoded PNG without matching text, watermarks or font antialiasing.
export async function putMarker(map, col = 40, row = 40) {
  await map.tool('marker');
  await map.frame.locator('#tMarkerText').fill('집결');
  await map.frame.locator('#tMarkerColor').evaluate(input => {
    input.value = '#ff00ff';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await map.click(map.frame.locator('#tMarkerPresets [data-mw="4"]'));
  await map.tap(col + 0.5, row + 0.5);
  const field = await map.field();
  const marker = field.structures.find(s => s.kind === 'marker');
  expect(marker).toMatchObject({
    name: '집결', color: '#ff00ff', w: 4, h: 2,
    x: Math.min(field.cols - 4, Math.max(0, col - 2)),
    y: Math.min(field.rows - 2, Math.max(0, row - 1)),
  });
  await map.tool('pan');
  return marker;
}

export function bounds({ data, width, height }) {
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i] < 205 || data[i+1] > 45 || data[i+2] < 205) continue;
    const x = (i / 4) % width, y = Math.floor(i / 4 / width);
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  if (x1 < 0) throw new Error('PNG has no magenta marker');
  return { x: (x0 + x1 + 1) / 2, y: (y0 + y1 + 1) / 2, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

export async function assertMarkerPixels(map, marker) {
  const { x, y, pitch } = await map.layout();
  const observed = await map.frame.locator('#cv').evaluate(canvas => {
    const ctx = canvas.getContext('2d');
    const {width, height} = canvas;
    const data = ctx.getImageData(0, 0, width, height).data;
    let x0 = width, y0 = height, x1 = -1, y1 = -1;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] < 205 || data[i+1] > 45 || data[i+2] < 205) continue;
      const x = (i / 4) % width, y = Math.floor(i / 4 / width);
      x0 = Math.min(x0, x); x1 = Math.max(x1, x);
      y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    return { x: (x0 + x1 + 1) / 2, y: (y0 + y1 + 1) / 2,
      found: x1 >= 0, ratio: ctx.getTransform().a };
  });
  expect(observed.found).toBe(true);
  for (const [axis, start, center] of [['x', x, marker.x + marker.w/2], ['y', y, marker.y + marker.h/2]]) {
    const delta = Math.abs(observed[axis] - (start + center * pitch) * observed.ratio);
    // Raster edges may round to the next device pixel. Never allow even
    // half a cell, and check the exact integer model separately.
    expect(delta, axis + ' marker center in device pixels').toBeLessThanOrEqual(1);
    expect(delta / (observed.ratio * pitch)).toBeLessThan(0.5);
  }
}
