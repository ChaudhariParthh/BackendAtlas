import { readFile } from "node:fs/promises";
import { buildKnowledge, type Source } from "./knowledge";

let index: Promise<Source[]> | undefined;
let refreshAt = 0;
export function knowledgeIndex() {
  if (!index || (import.meta.env.DEV && Date.now() >= refreshAt)) {
    refreshAt = Date.now() + 30_000;
    const loading = import.meta.env.DEV
      ? buildKnowledge()
      : readFile("dist/client/atlas-knowledge.json", "utf8")
          .then((text) => JSON.parse(text) as Source[])
          .catch(buildKnowledge);
    index = loading;
    loading.catch(() => {
      if (index === loading) index = undefined;
    });
  }
  return index;
}
