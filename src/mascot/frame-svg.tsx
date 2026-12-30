import { cloneElement, isValidElement, memo, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { Defs, parse, SvgAst, SvgXml, type SvgProps } from "react-native-svg";
import { clock, PERF, stats } from "@/perf";
import { createFrameCache, sameProps } from "./pacing";
import { ANIMATED_DEFAULTS, identify } from "./svg-keys";

type NodeProps = Record<string, unknown> & { children?: ReactNode };

function stabilize(nodes: ReactNode, inDefs = false): ReactNode {
  const seen = new Map<string, number>();
  return (Array.isArray(nodes) ? (nodes as ReactNode[]) : [nodes]).map((node) => {
    if (!isValidElement<NodeProps>(node)) return node;
    const { children, ...props } = node.props;
    const type = node.type as { displayName?: string; name?: string };
    const identity = identify(type.displayName ?? type.name ?? "", props);
    const copy = seen.get(identity) ?? 0;
    seen.set(identity, copy + 1);
    const defs = inDefs || node.type === Defs;
    const defaults = defs ? {} : { transform: props.transform ?? ANIMATED_DEFAULTS.transform, opacity: props.opacity ?? ANIMATED_DEFAULTS.opacity };
    return cloneElement(node, { key: `${identity}#${copy}`, ...defaults, children: stabilize(children, defs) } as Partial<NodeProps>);
  });
}

function parseFrame(xml: string) {
  const tree = parse(xml);
  return tree && { ...tree, children: stabilize(tree.children) as typeof tree.children };
}

// Short loops draw the same frames again and again. About 1.5 million characters of SVG text is kept;
// the parsed trees take several times that in memory, which is why there is a limit.
const parsedFrames = createFrameCache<ReturnType<typeof parseFrame>>(1_500_000);

/** The parsed tree for a frame, reused when this loop has drawn it before. */
function cachedFrame(xml: string) {
  const now = performance.now();
  let result = parsedFrames.get(xml, now);
  if (result === undefined) {
    result = parseFrame(xml);
    parsedFrames.set(xml, result, now);
  }
  return result;
}

/** A drawing that does not change. It is left alone when its parent redraws for a new frame. */
export const StillSvg = memo(SvgXml, sameProps);

/** Name and target rate, for the performance readout. */
type Measure = { name: string; fps: number };

type FrameProps = SvgProps & { xml: string; perf?: Measure; /** For short loops: keep the parsed frame. */ cache?: boolean };

function Frame({ xml, perf, cache = false, ...props }: FrameProps) {
  const { ast, parsed, parseTime } = useMemo(() => {
    const start = clock();
    const result = cache ? cachedFrame(xml) : parseFrame(xml);
    const end = clock();
    return { ast: result, parsed: end, parseTime: end - start };
  }, [xml, cache]);

  const drawn = useRef<number | undefined>(undefined);
  const name = perf?.name;
  const target = perf?.fps ?? 0;
  useLayoutEffect(() => {
    if (!PERF || !name) return;
    const now = performance.now();
    // Every tag that opens is one node.
    const nodes = xml.match(/<[a-zA-Z]/g)?.length ?? 0;
    stats.frame(name, { target, parse: parseTime, commit: now - parsed, chars: xml.length, nodes, gap: drawn.current === undefined ? undefined : now - drawn.current });
    drawn.current = now;
  }, [xml, name, target, parsed, parseTime]);

  return <SvgAst ast={ast} override={props} />;
}

/** SvgXml for drawings that change from frame to frame. A frame identical to the last one is skipped. */
export const FrameSvg = memo(Frame, sameProps);
