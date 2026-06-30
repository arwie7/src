import { Page } from "puppeteer";

export async function login(page: Page, email: string): Promise<void> {
  console.log("Navigating to Perplexity...");
  await page.goto("https://www.perplexity.ai/");

  // Принимаем cookies если баннер появился (не у всех и не всегда)
  try {
    await page.waitForSelector("button::-p-text('Accept All Cookies')", {
      timeout: 5000,
    });
    await page.click("button::-p-text('Accept All Cookies')");
  } catch {
    console.log("No cookie banner found, continuing...");
  }

  await page.waitForSelector('input[type="email"]', { timeout: 30000 });
  await page.type('input[type="email"]', email);

  await page.click("button::-p-text('Continue with email')");
  await page.waitForNavigation({ timeout: 30000 });

  await page.waitForSelector('input', {
    timeout: 30000,
  });
  console.log(
    "Check your email and enter code in the window.\nWaiting for you to enter the email code and login to succeed..."
  );

  await page.waitForNavigation({ timeout: 120000 });

  await page.waitForSelector("#ask-input", { timeout: 120000 });
  console.log("Successfully logged in");
}
