import { CanvasNode } from '@/types/canvas';

interface Point {
  x: number;
  y: number;
}

interface ConnectionPoints {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

// Check intersection between line segment (p1-p2) and line segment (p3-p4)
function getLineIntersection(p1: Point, p2: Point, p3: Point, p4: Point): Point | null {
  const x1 = p1.x, y1 = p1.y, x2 = p2.x, y2 = p2.y;
  const x3 = p3.x, y3 = p3.y, x4 = p4.x, y4 = p4.y;

  const denom = (y4 - y3) * (x2 - x1) - (x4 - x3) * (y2 - y1);
  if (denom === 0) return null; // Parallel

  const ua = ((x4 - x3) * (y1 - y3) - (y4 - y3) * (x1 - x3)) / denom;
  const ub = ((x2 - x1) * (y1 - y3) - (y2 - y1) * (x1 - x3)) / denom;

  if (ua >= 0 && ua <= 1 && ub >= 0 && ub <= 1) {
    return {
      x: x1 + ua * (x2 - x1),
      y: y1 + ua * (y2 - y1),
    };
  }
  return null;
}

// Get the intersection point between the line (from center to target) and the node's bounding box
function getNodeIntersection(node: CanvasNode, targetPoint: Point): Point {
  const { x, y, width, height } = node;
  const center = { x: x + width / 2, y: y + height / 2 };

  const corners = [
    { x, y }, // Top-left
    { x: x + width, y }, // Top-right
    { x: x + width, y: y + height }, // Bottom-right
    { x, y: y + height }, // Bottom-left
  ];

  // Check intersection with each of the 4 edges
  // Top: 0-1, Right: 1-2, Bottom: 2-3, Left: 3-0
  for (let i = 0; i < 4; i++) {
    const p1 = corners[i];
    const p2 = corners[(i + 1) % 4];
    
    // We extend the ray slightly beyond center to ensure we catch it if start is inside (though theoretically center is inside)
    // Actually, we just check segment from Center to Target against Edge
    const intersection = getLineIntersection(center, targetPoint, p1, p2);
    if (intersection) {
      return intersection;
    }
  }

  // Fallback (shouldn't happen if logic is correct): return center or closest point
  return center;
}

export const getContinuousConnectionPoints = (source: CanvasNode, target: CanvasNode): ConnectionPoints => {
  const sourceCenter = { x: source.x + source.width / 2, y: source.y + source.height / 2 };
  const targetCenter = { x: target.x + target.width / 2, y: target.y + target.height / 2 };

  // For source, the ray goes from SourceCenter towards TargetCenter
  const startPoint = getNodeIntersection(source, targetCenter);
  
  // For target, the ray goes from TargetCenter towards SourceCenter
  const endPoint = getNodeIntersection(target, sourceCenter);

  return {
    x1: startPoint.x,
    y1: startPoint.y,
    x2: endPoint.x,
    y2: endPoint.y,
  };
};

export const getConstraintConnectionPoint = (source: CanvasNode, mousePoint: Point): Point => {
  // During draft, snap source point to the edge closest to the mouse
  return getNodeIntersection(source, mousePoint);
};
