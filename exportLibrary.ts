import { promises as fs } from "fs";
import path from "path";
import { execFile } from "child_process";
import { promisify } from "util";

// CommonJS-совместимый импорт stealth — единственный надёжный способ
// избежать "default is not a function" при компиляции в CommonJS
import puppeteer from "puppeteer-extra";
import { Browser } from "puppeteer";
// eslint-disable-next-line @typescript-eslint/no-var-requires
const StealthPlugin = require("puppeteer-extra-plugin-stealth");

import { ConversationSaver } from "./ConversationSaver";
import { getConversations } from "./listConversations";
import { login } from "./login";
import renderConversation from "./renderConversation";
import { loadDoneFile, saveDoneFile, sleep } from "./utils";


const execFileAsync = promisify(execFile);

export interface ExportLibraryOptions {
  outputDir: string;
  doneFilePath: string;
  email: string;
}

export default async function exportLibrary(options: ExportLibraryOptions) {
  // Регистрируем stealth один раз — через require(), не через TS default import
  puppeteer.use(StealthPlugin());

  // Создаём папку conversation_history если её нет
  await fs.mkdir(options.outputDir, { recursive: true });

  // Загружаем done.json
  const doneFile = await loadDoneFile(options.doneFilePath);
  console.log(
    `Loaded ${doneFile.processedUrls.length} processed URLs from done file`
  );

  const browser: Browser = await puppeteer.launch({
    headless: false,
  });

  try {
    const page = await browser.newPage();
    await login(page, options.email);

    const conversations = await getConversations(page, doneFile);
    console.log(`Found ${conversations.length} new conversations to process`);

    const conversationSaver = new ConversationSaver(page);
    await conversationSaver.initialize();

    for (const conversation of conversations) {
      console.log(`Processing conversation ${conversation.url}`);

      const threadData = await conversationSaver.loadThreadFromURL(
        conversation.url
      );

      // Сохраняем JSON диалога в conversation_history
      await fs.writeFile(
        path.join(options.outputDir, `${threadData.id}.json`),
        JSON.stringify(threadData.conversation, null, 2)
      );

      // Рендерим и сохраняем markdown
      const markdown = renderConversation(threadData.conversation);
      await fs.writeFile(
        path.join(options.outputDir, `${threadData.id}.md`),
        markdown
      );

      doneFile.processedUrls.push(conversation.url);

      // Сохраняем done.json после каждого диалога (на случай прерывания)
      await saveDoneFile(doneFile, options.doneFilePath);

      await sleep(2000);
    }

    console.log("Done processing conversations");
  } catch (error) {
    console.error("An error occurred:", error);
  } finally {
    await browser.close();
  }

  // Автозапуск merge после завершения экспорта
  console.log("Running merge...");
  try {
    // Определяем путь к merge-скрипту относительно dist/
    const mergeScript = path.join(__dirname, "merge.js");
    await execFileAsync("node", [mergeScript, options.outputDir]);
    console.log("Merge completed: all_conversations.json updated");
  } catch (mergeError) {
    console.error("Merge failed (non-fatal):", mergeError);
  }
}
