import type { JsonValue, NodeDetailsView_Serialize } from "../../bindings";

/**
 * What the detail of the selected node links on the map (handoff, «La carta
 * a orbite»): the nodes its lines join, by id.
 */
export interface MapLinks {
  /** The jump hosts of a connection that are nodes of the tree, in order (the route). */
  jumps: readonly string[];
  /**
   * Where the credential a node inherits comes from: the credential node, or
   * the folder holding it inline (the line «Credenziale ereditata»).
   */
  inheritedCredential: string | null;
  /** The credential a folder gives its nodes, its own (S7, «Credenziale predefinita»). */
  folderCredential: string | null;
  /** Who uses a credential (S10, «Utilizzi»): by reference, and by inheriting it. */
  usage: { direct: readonly string[]; inherited: readonly string[] } | null;
}

/** No links: nothing selected, or its detail not here yet. */
export const NO_LINKS: MapLinks = {
  jumps: [],
  inheritedCredential: null,
  folderCredential: null,
  usage: null,
};

function isRecord(value: JsonValue | undefined): value is { [key in string]: JsonValue } {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * The jump hosts of `settings` that point to a node: `jump_hosts` holds
 * `{ "$ref": id }` or `{ "address": … }` (as the editor reads it); a free
 * address is no node of the map.
 */
function jumpIds(settings: { [key in string]: JsonValue } | undefined): string[] {
  const jumps = settings?.["jump_hosts"];
  if (!Array.isArray(jumps)) return [];
  return jumps.flatMap((jump) => {
    const ref = isRecord(jump) ? jump["$ref"] : undefined;
    return typeof ref === "string" ? [ref] : [];
  });
}

/** The links of the node `details` describes; `NO_LINKS` without its detail. */
export function linksOf(details: NodeDetailsView_Serialize | undefined): MapLinks {
  if (details === undefined) return NO_LINKS;
  if (details.kind === "credential") {
    return {
      ...NO_LINKS,
      usage: {
        direct: details.usage.direct.map((user) => user.id),
        inherited: details.usage.inherited.map((user) => user.id),
      },
    };
  }
  const trace = details.trace;
  const end = trace?.end;
  // The node holding the credential the chain ends at, if a node holds it.
  const holder = end?.kind === "credential" || end?.kind === "inline" ? end.node.id : null;
  const inherited = trace !== null && trace.steps.length > 1;
  const own = holder !== null && !inherited && holder !== details.id;
  return {
    jumps: jumpIds(details.connection?.settings),
    inheritedCredential: inherited && holder !== details.id ? holder : null,
    folderCredential: details.kind === "folder" && own ? holder : null,
    usage: null,
  };
}
