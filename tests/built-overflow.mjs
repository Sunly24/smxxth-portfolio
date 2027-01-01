import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const CASES = [];
for (const route of ["/", "/missing-overflow-route"]) {
  for (const width of [320, 390, 768, 1024]) {
    for (const font of ["100%", "200%"]) {
      for (const theme of ["light", "dark"]) {
        CASES.push({
          route,
          width,
          height: width === 320 ? 568 : 800,
          font,
          theme,
        });
      }
    }
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    process.env.GOOGLE_CHROME_BIN,
    "/opt/google/chrome/chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/snap/bin/chromium",
    "/usr/local/bin/google-chrome",
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (!fs.existsSync(candidate)) continue;
    try {
      const stat = fs.statSync(candidate);
      if (!stat.isFile()) continue;
      const fd = fs.openSync(candidate, "r");
      const header = Buffer.alloc(2);
      fs.readSync(fd, header, 0, 2, 0);
      fs.closeSync(fd);
      if (header.toString("utf8") === "#!") continue;
    } catch {
      continue;
    }
    return candidate;
  }
  return null;
}

async function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      server.close((error) => (error ? reject(error) : resolve(port)));
    });
    server.on("error", reject);
  });
}

async function waitFor(check, { timeoutMs = 15000, intervalMs = 100, label = "condition" } = {}) {
  const start = Date.now();
  let lastError;
  while (Date.now() - start < timeoutMs) {
    try {
      const value = await check();
      if (value) return value;
    } catch (error) {
      lastError = error;
    }
    await sleep(intervalMs);
  }
  const suffix = lastError ? `: ${lastError.message || lastError}` : "";
  throw new Error(`Timed out waiting for ${label}${suffix}`);
}

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.ws.addEventListener("message", (event) => {
      const message = JSON.parse(String(event.data));
      if (message.id && this.pending.has(message.id)) {
        const { resolve, reject, timer } = this.pending.get(message.id);
        this.pending.delete(message.id);
        clearTimeout(timer);
        if (message.error) reject(new Error(JSON.stringify(message.error)));
        else resolve(message.result);
      }
    });
  }

  send(method, params = {}, sessionId) {
    const id = ++this.id;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    this.ws.send(JSON.stringify(payload));
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP timeout: ${method}`));
      }, 15000);
      this.pending.set(id, { resolve, reject, timer });
    });
  }
}

function stopProcess(child) {
  if (!child?.pid) return;
  try {
    process.kill(-child.pid, "SIGKILL");
  } catch {
    try {
      child.kill("SIGKILL");
    } catch {
      // Process already exited.
    }
  }
}

async function evaluate(cdp, sessionId, expression) {
  const { result, exceptionDetails } = await cdp.send(
    "Runtime.evaluate",
    { returnByValue: true, expression },
    sessionId,
  );
  if (exceptionDetails) {
    throw new Error(exceptionDetails.text || "Runtime.evaluate failed");
  }
  return result.value;
}

async function waitForEval(cdp, sessionId, expression, label) {
  return waitFor(async () => evaluate(cdp, sessionId, expression), { label });
}

async function withChrome(chromePath, fn) {
  const debugPort = await getFreePort();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "chrome-overflow-"));
  let chromeLog = "";
  const chrome = spawn(
    chromePath,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--no-first-run",
      "--disable-extensions",
      "--remote-debugging-address=127.0.0.1",
      `--remote-debugging-port=${debugPort}`,
      `--user-data-dir=${userDataDir}`,
      "about:blank",
    ],
    { stdio: ["ignore", "pipe", "pipe"], detached: true },
  );
  chrome.stdout?.on("data", (chunk) => {
    chromeLog += chunk;
  });
  chrome.stderr?.on("data", (chunk) => {
    chromeLog += chunk;
  });

  let ws;
  try {
    const version = await waitFor(
      async () => {
        if (chrome.exitCode !== null) {
          throw new Error(`Chrome exited with ${chrome.exitCode}: ${chromeLog}`);
        }
        const response = await fetch(`http://127.0.0.1:${debugPort}/json/version`);
        if (!response.ok) return null;
        return response.json();
      },
      { timeoutMs: 30000, label: `Chrome debugger on port ${debugPort}` },
    );
    ws = new WebSocket(version.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Timed out opening the Chrome debugger socket")), 15000);
      ws.addEventListener("open", () => {
        clearTimeout(timer);
        resolve();
      });
      ws.addEventListener("error", (event) => {
        clearTimeout(timer);
        reject(event.error || new Error("Chrome debugger socket failed"));
      });
    });
    return await fn(new Cdp(ws));
  } catch (error) {
    if (chromeLog) console.error(chromeLog);
    throw error;
  } finally {
    try {
      ws?.close();
    } catch {
      // Ignore debugger shutdown errors.
    }
    stopProcess(chrome);
    fs.rmSync(userDataDir, { recursive: true, force: true });
  }
}

async function measureOverflow(cdp, { pageUrl, width, height, font, theme }) {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", {
    targetId,
    flatten: true,
  });

  try {
    await cdp.send("Page.enable", {}, sessionId);
    await cdp.send("Runtime.enable", {}, sessionId);
    await cdp.send(
      "Emulation.setDeviceMetricsOverride",
      {
        width,
        height,
        deviceScaleFactor: 1,
        mobile: width < 768,
      },
      sessionId,
    );
    await cdp.send(
      "Emulation.setEmulatedMedia",
      { features: [{ name: "prefers-color-scheme", value: theme }] },
      sessionId,
    );
    await cdp.send(
      "Page.addScriptToEvaluateOnNewDocument",
      {
        source: `
          try { localStorage.setItem("theme", ${JSON.stringify(theme)}); } catch (e) {}
          document.documentElement.style.fontSize = ${JSON.stringify(font)};
          document.documentElement.classList.toggle("dark", ${JSON.stringify(theme === "dark")});
        `,
      },
      sessionId,
    );
    await cdp.send("Page.navigate", { url: pageUrl }, sessionId);
    await waitForEval(
      cdp,
      sessionId,
      `document.readyState === "complete" && !!document.querySelector("header")`,
      `page load for ${pageUrl}`,
    );
    await evaluate(
      cdp,
      sessionId,
      `
        document.documentElement.style.fontSize = ${JSON.stringify(font)};
        document.documentElement.style.setProperty("font-size", ${JSON.stringify(font)}, "important");
        document.documentElement.classList.toggle("dark", ${JSON.stringify(theme === "dark")});
        true;
      `,
    );
    const expectedFont = font === "200%" ? "32px" : "16px";
    await waitForEval(
      cdp,
      sessionId,
      `getComputedStyle(document.documentElement).fontSize === ${JSON.stringify(expectedFont)}`,
      `root font ${expectedFont}`,
    );

    const metrics = await evaluate(
      cdp,
      sessionId,
      `(() => {
        const html = document.documentElement;
        const theme = document.querySelector('button[aria-label*="theme" i], button[aria-label*="mode" i]');
        const menu = document.querySelector('button[aria-label="Open menu"], button[aria-label="Close menu"]');
        const box = (el) => {
          if (!el) return null;
          const rect = el.getBoundingClientRect();
          return {
            left: rect.left,
            right: rect.right,
            width: rect.width,
            height: rect.height,
          };
        };
        return {
          fontSize: getComputedStyle(html).fontSize,
          scrollWidth: html.scrollWidth,
          clientWidth: html.clientWidth,
          theme: box(theme),
          menu: box(menu),
          chips: [...document.querySelectorAll("#about .tech-chip")].map((chip) => {
            const label = chip.querySelector(".tech-chip-label");
            const chipRect = chip.getBoundingClientRect();
            const labelRect = label?.getBoundingClientRect();
            const icon = chip.querySelector(".tech-chip-icon, svg");
            const iconRect = icon?.getBoundingClientRect();
            const style = getComputedStyle(chip);
            const padLeft = parseFloat(style.paddingLeft) || 0;
            const padRight = parseFloat(style.paddingRight) || 0;
            const padTop = parseFloat(style.paddingTop) || 0;
            const padBottom = parseFloat(style.paddingBottom) || 0;
            return {
              text: label?.textContent?.trim() || chip.textContent.trim(),
              labelScroll: label?.scrollWidth ?? chip.scrollWidth,
              labelClient: label?.clientWidth ?? chip.clientWidth,
              chipScroll: chip.scrollWidth,
              chipClient: chip.clientWidth,
              labelInside:
                !!labelRect &&
                labelRect.left >= chipRect.left + padLeft - 0.75 &&
                labelRect.right <= chipRect.right - padRight + 0.75 &&
                labelRect.top >= chipRect.top + padTop - 0.75 &&
                labelRect.bottom <= chipRect.bottom - padBottom + 0.75,
              iconInside:
                !iconRect ||
                (iconRect.left >= chipRect.left + padLeft - 0.75 &&
                  iconRect.right <= chipRect.right - padRight + 0.75 &&
                  iconRect.top >= chipRect.top + padTop - 0.75 &&
                  iconRect.bottom <= chipRect.bottom - padBottom + 0.75),
            };
          }),
          additional: [...document.querySelectorAll("#about .rounded-2xl")]
            .slice(1, 2)
            .flatMap((card) => {
              const cardRect = card.getBoundingClientRect();
              return [...card.querySelectorAll("li, li p, h3, span")].map((el) => {
                const rect = el.getBoundingClientRect();
                return {
                  text: el.textContent.trim().slice(0, 48),
                  scroll: el.scrollWidth,
                  client: el.clientWidth,
                  inside: rect.right <= cardRect.right - 1 && rect.left >= cardRect.left + 1,
                };
              });
            }),
        };
      })()`,
    );

    if (width < 768 && font === "200%") {
      await evaluate(cdp, sessionId, `document.querySelector('button[aria-label="Open menu"]').click(); true;`);
      await waitForEval(
        cdp,
        sessionId,
        `document.querySelector('button[aria-label="Close menu"]')?.getAttribute("aria-expanded") === "true"`,
        "mobile menu to open",
      );
      metrics.menuPanel = await evaluate(
        cdp,
        sessionId,
        `(() => {
          const button = document.querySelector('button[aria-controls]');
          const panel = document.getElementById(button.getAttribute("aria-controls"));
          const items = [...panel.querySelectorAll("a")].map((link) => {
            link.scrollIntoView({ block: "nearest" });
            const rect = link.getBoundingClientRect();
            const panelRect = panel.getBoundingClientRect();
            return {
              text: (link.getAttribute("aria-label") || link.textContent).trim(),
              top: rect.top,
              bottom: rect.bottom,
              visible: rect.top >= panelRect.top - 0.5 && rect.bottom <= window.innerHeight + 0.5 && rect.height > 0,
            };
          });
          panel.scrollTop = panel.scrollHeight;
          const last = items.at(-1);
          return {
            expanded: button.getAttribute("aria-expanded"),
            panelBottom: panel.getBoundingClientRect().bottom,
            viewportHeight: window.innerHeight,
            scrollWidth: document.documentElement.scrollWidth,
            clientWidth: document.documentElement.clientWidth,
            headerHeight: document.querySelector("header").getBoundingClientRect().height,
            items,
            last,
          };
        })()`,
      );
    }

    return metrics;
  } finally {
    await cdp.send("Target.closeTarget", { targetId }).catch(() => {});
  }
}

const chromePath = findChrome();
assert.ok(chromePath, "A Chrome/Chromium binary is required for the built overflow check");

assert.ok(
  fs.existsSync(path.join(rootDir, ".next", "BUILD_ID")),
  "Missing production build; run bun run build before bun run test:built",
);

const appPort = await getFreePort();
const nextBin = path.join(rootDir, "node_modules", ".bin", "next");
let serverLog = "";
const server = spawn(nextBin, ["start", "--port", String(appPort), "--hostname", "127.0.0.1"], {
  cwd: rootDir,
  stdio: ["ignore", "pipe", "pipe"],
  detached: true,
});
server.stdout?.on("data", (chunk) => {
  serverLog += chunk;
});
server.stderr?.on("data", (chunk) => {
  serverLog += chunk;
});

try {
  const origin = `http://127.0.0.1:${appPort}`;
  await waitFor(
    async () => {
      const response = await fetch(`${origin}/`);
      return response.ok;
    },
    { timeoutMs: 20000, intervalMs: 250, label: `production server at ${origin}` },
  );

  await withChrome(chromePath, async (cdp) => {
    for (const testCase of CASES) {
      const pageUrl = `${origin}${testCase.route}`;
      const metrics = await measureOverflow(cdp, { pageUrl, ...testCase });
      const expectedFont = testCase.font === "200%" ? "32px" : "16px";
      const label = `${testCase.route} ${testCase.width}px ${testCase.font} ${testCase.theme}`;

      assert.equal(
        metrics.fontSize,
        expectedFont,
        `${label}: root font size must be ${expectedFont}, got ${metrics.fontSize}`,
      );
      assert.equal(
        metrics.scrollWidth,
        metrics.clientWidth,
        `${label}: document scrollWidth ${metrics.scrollWidth} must equal clientWidth ${metrics.clientWidth}`,
      );

      if (testCase.width < 768) {
        assert.ok(metrics.theme, `${label}: theme button must be present`);
        assert.ok(metrics.menu, `${label}: menu button must be present`);
        assert.ok(
          metrics.theme.width >= 44 && metrics.theme.height >= 44,
          `${label}: theme button must keep a 44x44 tap target, got ${metrics.theme.width}x${metrics.theme.height}`,
        );
        assert.ok(
          metrics.menu.width >= 44 && metrics.menu.height >= 44,
          `${label}: menu button must keep a 44x44 tap target, got ${metrics.menu.width}x${metrics.menu.height}`,
        );
        assert.ok(
          metrics.theme.left >= 0 && metrics.theme.right <= metrics.clientWidth + 0.5,
          `${label}: theme button must be fully visible, right edge ${metrics.theme.right} vs clientWidth ${metrics.clientWidth}`,
        );
        assert.ok(
          metrics.menu.left >= 0 && metrics.menu.right <= metrics.clientWidth + 0.5,
          `${label}: menu button must be fully visible, right edge ${metrics.menu.right} vs clientWidth ${metrics.clientWidth}`,
        );
      }

      if (testCase.route === "/") {
        assert.equal(metrics.chips.length, 12, `${label}: expected 12 skill chips`);
        for (const chip of metrics.chips) {
          assert.ok(
            chip.labelScroll <= chip.labelClient + 0.5,
            `${label}: chip label "${chip.text}" scrollWidth ${chip.labelScroll} exceeds clientWidth ${chip.labelClient}`,
          );
          assert.ok(chip.labelInside, `${label}: chip label "${chip.text}" extends past the chip box`);
          assert.ok(chip.iconInside, `${label}: chip icon for "${chip.text}" extends past the chip box`);
        }
        assert.ok(metrics.additional.length > 0, `${label}: Additional Information items must be present`);
        for (const item of metrics.additional) {
          assert.ok(
            item.scroll <= item.client + 0.5,
            `${label}: Additional Information "${item.text}" scrollWidth ${item.scroll} exceeds clientWidth ${item.client}`,
          );
          assert.ok(item.inside, `${label}: Additional Information "${item.text}" overflows its card`);
        }
      }

      if (metrics.menuPanel) {
        assert.equal(metrics.menuPanel.expanded, "true", `${label}: mobile menu must open`);
        assert.equal(
          metrics.menuPanel.scrollWidth,
          metrics.menuPanel.clientWidth,
          `${label}: open mobile menu must not cause sideways overflow`,
        );
        assert.ok(
          metrics.menuPanel.panelBottom <= metrics.menuPanel.viewportHeight + 0.5,
          `${label}: open mobile menu bottom ${metrics.menuPanel.panelBottom} must be within viewport height ${metrics.menuPanel.viewportHeight}`,
        );
        for (const item of metrics.menuPanel.items) {
          assert.ok(
            item.visible,
            `${label}: menu item "${item.text}" must be fully visible after scrolling the open menu`,
          );
        }
      }
    }
  });
} catch (error) {
  if (serverLog) {
    console.error("Production server output:\n" + serverLog);
  }
  throw error;
} finally {
  stopProcess(server);
}
