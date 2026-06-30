import { Page } from "puppeteer";
import { ConversationResponse } from "./types/conversation";

interface ThreadData {
  id: string;
  conversation: ConversationResponse;
}

export class ConversationSaver {
  private page: Page;
  private resolve: (data: ThreadData) => void = (_) => {};

  constructor(page: Page) {
    this.page = page;
  }

  async initialize(): Promise<void> {
    this.page.on("response", async (response) => {
      const url = response.url();
      if (
        response.request().method() === "GET" &&
        url.includes("/rest/thread/") &&
        url.includes("limit=100")
      ) {
        const threadId = url.split("/rest/thread/")[1].split("?")[0];
        if (threadId === "list_recent") {
          return;
        }
        try {
          const data = (await response.json()) as ConversationResponse;
          if (this.resolve) {
            this.resolve({
              id: threadId,
              conversation: data,
            });
          }
        } catch (error) {
          console.error("Error parsing JSON:", error);
        }
      }
    });
  }

  async loadThreadFromURL(url: string): Promise<ThreadData> {
    const pagePromise = new Promise<ThreadData>((resolve) => {
      this.resolve = resolve;
    });
    await this.page.goto(url);
    const threadData = await pagePromise;
    this.resolve = (_) => {};
    return threadData;
  }
}
