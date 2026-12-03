(() => {
  'use strict';

  const focalDistance = 1600;
  const edgeTolerance = 1e-6;
  const depthTolerance = 1e-7;

  function cross(a, b, p) {
    return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
  }

  function intersect(subject, clip) {
    let output = subject;
    const orientation = Math.sign(cross(clip[0], clip[1], clip[2]));
    for (let i = 0; i < clip.length && output.length; i++) {
      const a = clip[i];
      const b = clip[(i + 1) % clip.length];
      const input = output;
      output = [];
      let previous = input[input.length - 1];
      let previousSide = orientation * cross(a, b, previous) + edgeTolerance;
      for (const point of input) {
        const side = orientation * cross(a, b, point) + edgeTolerance;
        const inside = side >= 0;
        const previousInside = previousSide >= 0;
        if (inside !== previousInside) {
          const fraction = previousSide / (previousSide - side);
          output.push({
            x: previous.x + (point.x - previous.x) * fraction,
            y: previous.y + (point.y - previous.y) * fraction
          });
        }
        if (inside) output.push(point);
        previous = point;
        previousSide = side;
      }
    }
    return output;
  }

  function describe(face, index) {
    const { points } = face;
    const [origin, b, c] = points;
    const det = cross(origin, b, c);
    const bounds = {
      left: Math.min(...points.map(point => point.x)),
      right: Math.max(...points.map(point => point.x)),
      top: Math.min(...points.map(point => point.y)),
      bottom: Math.max(...points.map(point => point.y))
    };
    const depth = points.reduce((sum, point) => sum + point.depth, 0) / points.length;
    if (Math.abs(det) <= edgeTolerance) return { face, index, depth, bounds };

    // Reciprocal projection distance is affine on a projected plane.
    const reciprocalDistance = (point) => 1 / (1 - point.depth / focalDistance);
    const reciprocal = reciprocalDistance(origin);
    const db = reciprocalDistance(b) - reciprocal;
    const dc = reciprocalDistance(c) - reciprocal;
    const dx = (db * (c.y - origin.y) - dc * (b.y - origin.y)) / det;
    const dy = ((b.x - origin.x) * dc - (c.x - origin.x) * db) / det;
    const at = (point) => reciprocal + (point.x - origin.x) * dx + (point.y - origin.y) * dy;
    return { face, index, depth, bounds, at };
  }

  function overlapOrder(a, b) {
    if (!a.at || !b.at
      || a.bounds.right <= b.bounds.left || b.bounds.right <= a.bounds.left
      || a.bounds.bottom <= b.bounds.top || b.bounds.bottom <= a.bounds.top) return 0;
    const patch = intersect(a.face.points, b.face.points);
    if (patch.length < 3) return 0;

    // Integrate the affine depth difference over the overlap. For disjoint
    // surfaces its sign is constant. Intersecting faces use the dominant mean.
    const origin = patch[0];
    const initialDifference = a.at(origin) - b.at(origin);
    let totalArea = 0;
    let weightedDifference = 0;
    for (let i = 1; i + 1 < patch.length; i++) {
      const p = patch[i];
      const q = patch[i + 1];
      const area = Math.abs(cross(origin, p, q)) / 2;
      totalArea += area;
      weightedDifference += area * (initialDifference + a.at(p) - b.at(p) + a.at(q) - b.at(q)) / 3;
    }
    if (totalArea <= edgeTolerance || Math.abs(weightedDifference) <= totalArea * depthTolerance) return 0;
    return Math.sign(weightedDifference);
  }

  function sortFaces(faces) {
    const byDepth = faces.map(describe).sort((a, b) => a.depth - b.depth || a.index - b.index);
    const nodes = byDepth.map(face => ({ face, after: [], incoming: 0, visited: false }));
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const order = overlapOrder(a.face, b.face);
        if (order < 0) {
          a.after.push(b);
          b.incoming++;
        } else if (order > 0) {
          b.after.push(a);
          a.incoming++;
        }
      }
    }

    const result = [];
    while (result.length < nodes.length) {
      // Break any painter cycle deterministically with the same stable depth
      // order. A crossing/cyclic surface needs splitting or a depth buffer.
      const next = nodes.find(node => !node.visited && node.incoming === 0)
        || nodes.find(node => !node.visited);
      next.visited = true;
      result.push(next.face.face);
      for (const node of next.after) node.incoming--;
    }
    return result;
  }

  window.TVDepth = { sortFaces };
})();
