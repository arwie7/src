#!/usr/bin/env node
/**
 * rerender-all.ts — перечитывает все JSON из conversation_history
 * и заново генерирует .md файлы через текущую версию renderConversation.
 *
 * Используется когда renderConversation.ts изменился и надо обновить все .md
 */

import { promises as fs } from "fs";
import path from "path";
import renderConversation from "./renderConversation";

async function rerenderAll(inputDir: string): Promise<void> {
  let entries: string[];
  try {
    entries = await fs.readdir(inputDir);
  } catch {
    console.error(`Cannot read directory: ${inputDir}`);
    process.exit(1);
  }

  const jsonFiles = entries.filter(
    (f) => f.endsWith(".json") && f !== "all_conversations.json"
  );

  console.log(`Re-rendering ${jsonFiles.length} conversations from ${inputDir}...`);

  for (const file of jsonFiles) {
    const filePath = path.join(inputDir, file);
    const id = path.basename(file, ".json");
    try {
      const content = await fs.readFile(filePath, "utf-8");
      const parsed = JSON.parse(content);
      const markdown = renderConversation(parsed);
      await fs.writeFile(path.join(inputDir, `${id}.md`), markdown);
      console.log(`Re-rendered: ${id}.md`);
    } catch (err) {
      console.warn(`Skipping ${file}: ${err}`);
    }
  }

  console.log("Done re-rendering.");
}

const inputDir = process.argv[2] || "conversation_history";
rerenderAll(inputDir).catch((err) => {
  console.error("Rerender error:", err);
  process.exit(1);
});
