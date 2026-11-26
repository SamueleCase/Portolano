/**
 * The texts of the orbit map (handoff, «La carta a orbite»; DEC-051.18): the
 * legend of its lines and the count of a search. «Rotta» is the route of the
 * components, «SSH» and «RDP» the filters of the tree.
 */
export const map = {
  legend: {
    credential: "Credenziale ereditata",
    folderCredential: "Credenziale predefinita",
    usage: "Utilizzi",
  },
  /** At the centre during a search (S8): «1 risultato su 4». */
  results: { one: "{n} risultato su {total}", other: "{n} risultati su {total}" },
} as const;
