#!/usr/bin/env node
/**
 * merge.ts — объединяет все JSON-файлы из conversation_history
 * в один all_conversations.json в корне проекта.
 *
 * Использование:
 *   node dist/merge.js [inputDir]
 *
 * inputDir по умолчанию: conversation_history
 * Результат: all_conversations.json в текущей рабочей директории
 */

import { promises as fs } from "fs";
import path from "path";

async function merge(inputDir: string): Promise<void> {
  const allConversations: Record<string, unknown>[] = [];
  const outputFile = path.join(process.cwd(), "all_conversations.json");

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

  console.log(`Merging ${jsonFiles.length} JSON files from ${inputDir}...`);

  for (const file of jsonFiles) {
    const filePath = path.join(inputDir, file);
    try {
      const content = await fs.readFile(filePath, "utf-8");
      const parsed = JSON.parse(content);
      // Оборачиваем в объект с id для удобства поиска
      const id = path.basename(file, ".json");
      allConversations.push({ id, ...parsed });
    } catch (err) {
      console.warn(`Skipping ${file}: ${err}`);
    }
  }

  await fs.writeFile(outputFile, JSON.stringify(allConversations, null, 2));
  console.log(
    `Saved ${allConversations.length} conversations to ${outputFile}`
  );
}

// Запуск: аргумент 1 = inputDir, иначе дефолт
const inputDir = process.argv[2] || "conversation_history";
merge(inputDir).catch((err) => {
  console.error("Merge error:", err);
  process.exit(1);
});
