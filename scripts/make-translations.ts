/**
 * Translates the menus, phrases and all library topics ahead of time, so they open instantly.
 *   npm run translate -- --dry          count the work, no paid calls
 *   npm run translate -- hi-IN ta-IN    only these languages
 *   npm run translate                   every language
 * Safe to re-run: text that is already translated is skipped. Review the result in
 * lib/generated/translations.json with a fluent speaker; edits there are kept.
 */
import { writeFile } from "node:fs/promises";
import { LIBRARY } from "../lib/library";
import { localeSources, localeText, localizedTopic, topicSources } from "../lib/server/localize";
import { memory, recall } from "../lib/server/memory";
import { chosenLanguages } from "./languages-arg";

const { languages, dry } = chosenLanguages();
for (const language of languages.filter((l) => l !== "en-IN")) {
  const todo = [...localeSources(language), ...LIBRARY.flatMap(topicSources)].filter((s) => !recall(language, s.kind, s.text));
  console.log(`${language}: ${todo.length} texts, ${todo.reduce((n, s) => n + s.text.length, 0)} characters to translate`);
  if (dry || !todo.length) continue;
  const save = () => writeFile("lib/generated/translations.json", `${JSON.stringify(memory, null, 1)}\n`);
  try {
    await localeText(language);
    for (const topic of LIBRARY) { await localizedTopic(topic, language); await save(); }
  } finally {
    await save();
  }
}
