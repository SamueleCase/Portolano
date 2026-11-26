import {
  type FakeBackendState,
  type FakeDocument,
  type FakeNode,
  blankNode,
} from "./fakeBackendModel";

/** The path of the large document. */
export const LARGE_DOCUMENT_PATH = "/Users/utente-di-prova/infra/grande.json";

/**
 * The large document of the fake backend, for the map by systems (tavola
 * «3b Carta a sistemi»): `Clienti/ACME` with 40 hosts in 5 subfolders (Web
 * 12, Database 6, Windows 9 RDP, Rete 5 with the jump host, App 8), its
 * credential and a flat folder `Archivio` with 20 hosts, over the 16 the map
 * places (DEC-051.4). Invented data only (SPEC §1.3): hosts under
 * `example.com` and RFC 5737, fake users.
 */
export function largeDocument(state: FakeBackendState, path: string): FakeDocument {
  const node = (kind: FakeNode["kind"], name: string, fields: Partial<FakeNode> = {}): FakeNode =>
    Object.assign(blankNode(state, kind, name), fields);
  const hosts = (prefix: string, count: number, protocol: "ssh" | "rdp") =>
    Array.from({ length: count }, (_, position) => {
      const name = `${prefix}${String(position + 1).padStart(2, "0")}`;
      return node("connection", name, {
        protocol,
        host: protocol === "rdp" ? `192.0.2.${40 + position}` : `${name}.example.com`,
      });
    });

  const admin = node("credential", "Admin ACME", { username: "administrator", domain: "ACME" });
  const rete = hosts("net", 5, "ssh");
  const bastion = Object.assign(rete[0] as FakeNode, {
    name: "bastion",
    host: "bastion.example.com",
  });
  const web = hosts("web", 12, "ssh");
  Object.assign(web[0] as FakeNode, {
    favorite: true,
    settings: { jump_hosts: [{ $ref: bastion.id }] },
  });
  const folder = (name: string, children: FakeNode[]) => node("folder", name, { children });
  const acme = node("folder", "ACME", {
    credential: { mode: "byId", id: admin.id },
    children: [
      folder("Web", web),
      folder("Database", hosts("db", 6, "ssh")),
      folder("Windows", hosts("win", 9, "rdp")),
      folder("Rete", rete),
      folder("App", hosts("app", 8, "ssh")),
    ],
  });
  const ts01 = node("connection", "ts01", { protocol: "rdp", host: "192.0.2.20" });
  const clienti = folder("Clienti", [acme, admin, ts01]);
  const archivio = folder("Archivio", hosts("old", 20, "ssh"));
  const vnc = node("unsupported", "vnc-legacy", {
    unsupported: {
      sourceType: "RoyalVNCConnection",
      raw: '<RoyalVNCConnection Name="vnc-legacy" />',
    },
  });
  return { name: "Infrastruttura grande", path, nodes: [clienti, archivio, vnc] };
}
