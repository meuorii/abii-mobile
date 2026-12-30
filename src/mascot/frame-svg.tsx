import { cloneElement, isValidElement, useMemo, type ReactNode } from "react";
import { Defs, parse, SvgAst, type SvgProps } from "react-native-svg";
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

/** SvgXml for drawings that change from frame to frame. */
export function FrameSvg({ xml, ...props }: SvgProps & { xml: string }) {
  const ast = useMemo(() => {
    const tree = parse(xml);
    return tree && { ...tree, children: stabilize(tree.children) as typeof tree.children };
  }, [xml]);
  return <SvgAst ast={ast} override={props} />;
}
