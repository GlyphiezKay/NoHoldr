import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import { chromium } from "playwright-core";
import { aiWorkflows } from "../../src/lib/ai-workflows.ts";

const hook = registerHooks({
  resolve(specifier, context, next) {
    if (
      context.parentURL?.endsWith("/data-workshops.ts") &&
      ["./csv-utils", "./text-number-workshops"].includes(specifier)
    )
      return next(specifier + ".ts", context);
    return next(specifier, context);
  },
});
const { workshops } = await import("../../src/lib/data-workshops.ts");
hook.deregister();

const base = process.env.NOHOLDR_TEST_URL ?? "http://localhost:3000";
let browser;
before(async () => {
  browser = await chromium.launch({ channel: "chrome" });
});
after(async () => {
  await browser?.close();
});

async function download(page, label) {
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: label, exact: true }).click(),
  ]);
  return readFile(await file.path(), "utf8");
}

test("directories expose 200 unique tool destinations", async () => {
  const page = await browser.newPage();
  try {
    const paths = new Set(["/convert"]);
    for (const group of ["pdf", "image", "media", "files", "data", "ai", "convert"]) {
      await page.goto(base + "/" + group);
      for (const path of await page
        .locator("main a[href]")
        .evaluateAll((links) => links.map((link) => new URL(link.href).pathname))) {
        if (/^\/(pdf|image|media|files|data|ai|convert)\/[^/]+$/.test(path)) paths.add(path);
      }
    }
    assert.equal(paths.size, 200);
    await page.goto(base);
    await page.getByRole("heading", { name: "Browse 200 tools by category" }).waitFor();
  } finally {
    await page.close();
  }
});

test("all 44 local workflows export their computed result", async () => {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  try {
    for (const op of workshops) {
      await p.goto(base + "/data/" + op.slug);
      await p.getByRole("button", { name: "Use example" }).click();
      await p.getByRole("button", { name: "Run tool" }).click();
      assert.equal(await download(p, "Download result"), op.run(op.sample, 0), op.slug);
    }
  } finally {
    await p.close();
  }
});

const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aAqkAAAAASUVORK5CYII=",
  "base64",
);

test("all 55 AI workflows send the right schema and export edited rows", async () => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await context.addInitScript(() => localStorage.setItem("noholdr_gemini_api_key", "test-only"));
  const p = await context.newPage();
  let current, request;
  await context.route("https://generativelanguage.googleapis.com/**", async (route) => {
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({ status: 204 });
      return;
    }
    request = route.request().postDataJSON();
    const row = Object.fromEntries(current.columns.map((c, i) => ["column" + (i + 1), c]));
    await route.fulfill({
      json: {
        candidates: [
          { content: { role: "model", parts: [{ text: JSON.stringify([row]) }] }, finishReason: "STOP" },
        ],
      },
    });
  });
  try {
    for (const tool of aiWorkflows) {
      current = tool;
      request = undefined;
      await p.goto(base + "/ai/" + tool.slug);
      if (tool.image)
        await p
          .locator("input[type=file]")
          .setInputFiles({ name: "pixel.png", mimeType: "image/png", buffer: png });
      else await p.getByRole("button", { name: "Use example" }).click();
      assert.equal(request, undefined);
      await p.getByRole("button", { name: "Generate", exact: true }).click();
      const cell = p.getByRole("textbox", { name: tool.columns[0] + " row 1", exact: true });
      await cell.waitFor();
      assert.equal(await cell.inputValue(), tool.columns[0]);
      assert.deepEqual(
        Object.values(request.generationConfig.responseSchema.items.properties).map((c) => c.description),
        tool.columns,
      );
      assert.equal(
        request.contents[0].parts.some((part) => !!part.inlineData),
        tool.image,
      );
      await cell.fill("=edited, value");
      const result = JSON.parse(await download(p, "Download JSON"));
      assert.equal(result[0][tool.columns[0]], "=edited, value");
      assert.ok((await download(p, "Download CSV")).includes('"\'=edited, value"'), tool.slug);
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), tool.slug);
    }
  } finally {
    await context.close();
  }
});
