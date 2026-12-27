import {
  LayoutBounds,
  LayoutDirection,
  LayoutEdge,
  LayoutNode,
  LayoutResult,
  LayoutType,
  MindNode,
  NodeLevelStyle,
  ThemeConfig,
  WrappedLine,
} from "../types";
import { TextMeasurer, wrapSegments } from "./textMeasure";

interface MeasuredSubtree {
  node: MindNode;
  style: NodeLevelStyle;
  lines: WrappedLine[];
  lineHeight: number;
  width: number;
  height: number;
  branchColor: string;
  isCollapsed: boolean;
  hiddenDescendantCount: number;
  hasChildren: boolean;
  visibleChildren: MeasuredSubtree[];
  subtreeHeight: number;
  x: number;
  y: number;
  direction: LayoutDirection;
}

function countDescendants(node: MindNode): number {
  let total = node.children.length;
  for (const child of node.children) {
    total += countDescendants(child);
  }
  return total;
}

function getLevelStyle(depth: number, theme: ThemeConfig): NodeLevelStyle {
  if (depth === 0) return theme.root;
  if (depth === 1) return theme.level1;
  return theme.level2;
}

function getVerticalGap(depth: number): number {
  if (depth === 0) return 24;
  if (depth === 1) return 18;
  return 12;
}

function getHorizontalGap(parentDepth: number): number {
  return parentDepth === 0 ? 52 : 36;
}

function num(n: number): string {
  return Number(n.toFixed(2)).toString();
}

function buildEdgePath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  edgeStyle: ThemeConfig["edgeStyle"]
): string {
  if (edgeStyle === "polyline") {
    const midX = x1 + (x2 - x1) * 0.5;
    const dy = y2 - y1;
    if (Math.abs(dy) < 1) {
      return `M ${num(x1)} ${num(y1)} L ${num(x2)} ${num(y2)}`;
    }
    const r = Math.min(8, Math.abs(x2 - x1) / 4, Math.abs(dy) / 2);
    const sx = x2 >= x1 ? 1 : -1;
    const sy = dy >= 0 ? 1 : -1;
    return [
      `M ${num(x1)} ${num(y1)}`,
      `L ${num(midX - sx * r)} ${num(y1)}`,
      `Q ${num(midX)} ${num(y1)} ${num(midX)} ${num(y1 + sy * r)}`,
      `L ${num(midX)} ${num(y2 - sy * r)}`,
      `Q ${num(midX)} ${num(y2)} ${num(midX + sx * r)} ${num(y2)}`,
      `L ${num(x2)} ${num(y2)}`,
    ].join(" ");
  }

  // Smooth cubic bezier
  const dx = x2 - x1;
  const cx1 = x1 + dx * 0.48;
  const cx2 = x1 + dx * 0.52;
  return `M ${num(x1)} ${num(y1)} C ${num(cx1)} ${num(y1)}, ${num(cx2)} ${num(y2)}, ${num(x2)} ${num(y2)}`;
}

function measureTree(
  node: MindNode,
  theme: ThemeConfig,
  collapsedIds: Set<string>,
  measurer: TextMeasurer,
  branchColor: string
): MeasuredSubtree {
  const style = getLevelStyle(node.depth, theme);
  const checkboxWidth = node.checked != null ? style.fontSize + 6 : 0;
  const maxTextWidth = Math.max(
    40,
    style.maxWidth - style.paddingX * 2 - checkboxWidth
  );

  const lines = wrapSegments(
    node.segments,
    maxTextWidth,
    style.fontSize,
    theme.fontFamily,
    style.fontWeight,
    measurer
  );

  const lineHeight = Math.round(style.fontSize * 1.45);
  let maxLineWidth = 0;
  for (const line of lines) {
    if (line.width > maxLineWidth) maxLineWidth = line.width;
  }

  const width = Math.max(
    40,
    Math.ceil(maxLineWidth + checkboxWidth + style.paddingX * 2)
  );
  const height = Math.max(
    lineHeight + style.paddingY * 2,
    lines.length * lineHeight + style.paddingY * 2
  );

  const hasChildren = node.children.length > 0;
  // Keep root always expanded so the canvas is never empty
  const isCollapsed = node.depth > 0 && hasChildren && collapsedIds.has(node.id);
  const hiddenDescendantCount = isCollapsed ? countDescendants(node) : 0;

  const visibleChildren: MeasuredSubtree[] = [];
  if (!isCollapsed) {
    for (let i = 0; i < node.children.length; i++) {
      const child = node.children[i];
      const childColor =
        node.depth === 0
          ? theme.branchColors[i % theme.branchColors.length]
          : branchColor;
      visibleChildren.push(
        measureTree(child, theme, collapsedIds, measurer, childColor)
      );
    }
  }

  let subtreeHeight = height;
  if (visibleChildren.length > 0) {
    const vGap = getVerticalGap(node.depth);
    let childrenSum = 0;
    for (const c of visibleChildren) {
      childrenSum += c.subtreeHeight;
    }
    childrenSum += (visibleChildren.length - 1) * vGap;
    subtreeHeight = Math.max(height, childrenSum);
  }

  return {
    node,
    style,
    lines,
    lineHeight,
    width,
    height,
    branchColor,
    isCollapsed,
    hiddenDescendantCount,
    hasChildren,
    visibleChildren,
    subtreeHeight,
    x: 0,
    y: 0,
    direction: "root",
  };
}

function layoutChildrenSide(
  parent: MeasuredSubtree,
  children: MeasuredSubtree[],
  direction: "right" | "left"
): void {
  if (children.length === 0) return;

  const hGap = getHorizontalGap(parent.node.depth);
  const vGap = getVerticalGap(parent.node.depth);
  const parentCenterY = parent.y + parent.height / 2;

  let totalH = 0;
  for (const child of children) {
    totalH += child.subtreeHeight;
  }
  totalH += (children.length - 1) * vGap;

  let cursorY = parentCenterY - totalH / 2;

  for (const child of children) {
    child.direction = direction;
    child.x =
      direction === "right"
        ? parent.x + parent.width + hGap
        : parent.x - hGap - child.width;
    child.y = cursorY + (child.subtreeHeight - child.height) / 2;

    layoutChildrenSide(child, child.visibleChildren, direction);
    cursorY += child.subtreeHeight + vGap;
  }
}

function getAnchorY(item: MeasuredSubtree): number {
  return item.style.shape === "underline"
    ? item.y + item.height
    : item.y + item.height / 2;
}

function collectNodesAndEdges(
  item: MeasuredSubtree,
  theme: ThemeConfig,
  nodes: LayoutNode[],
  edges: LayoutEdge[]
): void {
  nodes.push({
    id: item.node.id,
    node: item.node,
    x: item.x,
    y: item.y,
    width: item.width,
    height: item.height,
    lines: item.lines,
    lineHeight: item.lineHeight,
    fontSize: item.style.fontSize,
    fontWeight: item.style.fontWeight,
    shape: item.style.shape,
    style: item.style,
    branchColor: item.branchColor,
    direction: item.direction,
    isCollapsed: item.isCollapsed,
    hiddenDescendantCount: item.hiddenDescendantCount,
    hasChildren: item.hasChildren,
  });

  for (const child of item.visibleChildren) {
    const dir = child.direction === "left" ? "left" : "right";
    const x1 = dir === "right" ? item.x + item.width : item.x;
    const y1 = getAnchorY(item);
    const x2 = dir === "right" ? child.x : child.x + child.width;
    const y2 = getAnchorY(child);

    edges.push({
      id: `${item.node.id}->${child.node.id}`,
      fromId: item.node.id,
      toId: child.node.id,
      path: buildEdgePath(x1, y1, x2, y2, theme.edgeStyle),
      color: child.branchColor,
      strokeWidth: theme.edgeWidth,
    });

    collectNodesAndEdges(child, theme, nodes, edges);
  }
}

function computeBounds(nodes: LayoutNode[]): LayoutBounds {
  if (nodes.length === 0) {
    return { minX: 0, minY: 0, maxX: 100, maxY: 60, width: 100, height: 60 };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const n of nodes) {
    const badgePadRight =
      n.hasChildren && n.node.depth >= 1 && n.direction !== "left" ? 28 : 0;
    const badgePadLeft =
      n.hasChildren && n.node.depth >= 1 && n.direction === "left" ? 28 : 0;
    minX = Math.min(minX, n.x - badgePadLeft);
    minY = Math.min(minY, n.y);
    maxX = Math.max(maxX, n.x + n.width + badgePadRight);
    maxY = Math.max(maxY, n.y + n.height + 6);
  }

  return {
    minX,
    minY,
    maxX,
    maxY,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY),
  };
}

/**
 * Computes full node positions, connector edge paths, and bounding box
 * for either a right-expanding logic chart or a balanced left/right mind map.
 */
export function computeMindMapLayout(
  root: MindNode,
  theme: ThemeConfig,
  layoutType: LayoutType,
  collapsedIds: Set<string>,
  measurer: TextMeasurer
): LayoutResult {
  const defaultBranchColor = theme.branchColors[0] ?? "#3B82F6";
  const measuredRoot = measureTree(
    root,
    theme,
    collapsedIds,
    measurer,
    defaultBranchColor
  );

  measuredRoot.direction = "root";
  measuredRoot.x = 0;
  measuredRoot.y = -measuredRoot.height / 2;

  if (
    layoutType === "mindmap-balanced" &&
    measuredRoot.visibleChildren.length > 1
  ) {
    const rightCount = Math.ceil(measuredRoot.visibleChildren.length / 2);
    const rightChildren = measuredRoot.visibleChildren.slice(0, rightCount);
    const leftChildren = measuredRoot.visibleChildren.slice(rightCount);
    layoutChildrenSide(measuredRoot, rightChildren, "right");
    layoutChildrenSide(measuredRoot, leftChildren, "left");
  } else {
    layoutChildrenSide(measuredRoot, measuredRoot.visibleChildren, "right");
  }

  const nodes: LayoutNode[] = [];
  const edges: LayoutEdge[] = [];
  collectNodesAndEdges(measuredRoot, theme, nodes, edges);

  const bounds = computeBounds(nodes);
  return { nodes, edges, bounds };
}
