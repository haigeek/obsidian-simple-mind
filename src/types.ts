export interface TextSegment {
  text: string;
  bold?: boolean;
  italic?: boolean;
  code?: boolean;
  strikethrough?: boolean;
  link?: string;
  isWikiLink?: boolean;
}

export type NodeSourceType = "root" | "heading" | "list";

export interface MindNode {
  id: string;
  text: string;
  segments: TextSegment[];
  depth: number;
  sourceType: NodeSourceType;
  headingLevel?: number;
  line: number;
  checked?: boolean | null;
  children: MindNode[];
}

export type LayoutType = "logic-right" | "mindmap-balanced";

export type ThemeId =
  | "mubu-classic"
  | "business-blue"
  | "warm-paper"
  | "minimal-mono"
  | "dark-night";

export type NodeShape = "card" | "underline";

export type EdgeStyle = "bezier" | "polyline";

export interface NodeLevelStyle {
  shape: NodeShape;
  useBranchColor?: boolean;
  fill: string;
  stroke: string;
  strokeWidth: number;
  textColor: string;
  fontSize: number;
  fontWeight: number;
  paddingX: number;
  paddingY: number;
  borderRadius: number;
  maxWidth: number;
}

export interface CollapseBadgeStyle {
  fill: string;
  stroke: string;
  textColor: string;
}

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  isDark: boolean;
  background: string;
  fontFamily: string;
  branchColors: string[];
  edgeStyle: EdgeStyle;
  edgeWidth: number;
  root: NodeLevelStyle;
  level1: NodeLevelStyle;
  level2: NodeLevelStyle;
  collapseBadge: CollapseBadgeStyle;
  codeBg: string;
  codeColor: string;
  linkColor: string;
  checkboxStroke: string;
  checkboxCheckedFill: string;
  checkboxCheckColor: string;
}

export interface WrappedSegment extends TextSegment {
  width: number;
}

export interface WrappedLine {
  segments: WrappedSegment[];
  width: number;
}

export type LayoutDirection = "root" | "right" | "left";

export interface LayoutNode {
  id: string;
  node: MindNode;
  x: number;
  y: number;
  width: number;
  height: number;
  lines: WrappedLine[];
  lineHeight: number;
  fontSize: number;
  fontWeight: number;
  shape: NodeShape;
  style: NodeLevelStyle;
  branchColor: string;
  direction: LayoutDirection;
  isCollapsed: boolean;
  hiddenDescendantCount: number;
  hasChildren: boolean;
}

export interface LayoutEdge {
  id: string;
  fromId: string;
  toId: string;
  path: string;
  color: string;
  strokeWidth: number;
}

export interface LayoutBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
}

export interface LayoutResult {
  nodes: LayoutNode[];
  edges: LayoutEdge[];
  bounds: LayoutBounds;
}

export type LanguagePreference = "auto" | "en" | "zh";

export interface SimpleMindSettings {
  language: LanguagePreference;
  defaultTheme: ThemeId;
  defaultLayout: LayoutType;
  autoOpenFromFrontmatter: boolean;
  exportPngScale: number;
  tabSize: number;
  enableMubuMarkdownStyle: boolean;
}
