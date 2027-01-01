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
for (const width of [320, 390, 768, 1024]) {
  for (const font of ["100%", "200%"]) {
    for (const theme of ["light", "dark"]) {
      CASES.push({
        width,
        height: width === 320 ? 568 : 800,
        font,
        theme,
      });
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

async function waitForHttp(url, tries = 80) {
  for (let i = 0; i < tries; i += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // Server is still starting.
    }
    await sleep(250);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function waitForJson(url, tries = 50) {
  for (let i = 0; i < tries; i += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) return await response.json();
    } catch {
      // Debugger is still starting.
    }
    await sleep(100);
  }
  throw new Error(`Timed out waiting for ${url}`);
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

async function withChrome(chromePath, fn) {
  const debugPort = await getFreePort();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "chrome-overflow-"));
  const chrome = spawn(
    chromePath,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--disable-dev-shm-usage",
      `--remote-debugging-port=${debugPort}`,
      `--user-data-dir=${userDataDir}`,
      "about:blank",
    ],
    { stdio: "ignore", detached: true },
  );

  let ws;
  try {
    const version = await waitForJson(`http://127.0.0.1:${debugPort}/json/version`);
    ws = new WebSocket(version.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener("open", resolve);
      ws.addEventListener("error", reject);
    });
    return await fn(new Cdp(ws));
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
    await sleep(1200);
    await cdp.send(
      "Runtime.evaluate",
      {
        expression: `
          document.documentElement.style.fontSize = ${JSON.stringify(font)};
          document.documentElement.style.setProperty("font-size", ${JSON.stringify(font)}, "important");
          document.documentElement.classList.toggle("dark", ${JSON.stringify(theme === "dark")});
        `,
      },
      sessionId,
    );
    await sleep(400);

    const { result } = await cdp.send(
      "Runtime.evaluate",
      {
        returnByValue: true,
        expression: `(() => {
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
          };
        })()`,
      },
      sessionId,
    );

    if (width === 320 && font === "200%") {
      await cdp.send(
        "Runtime.evaluate",
        {
          expression: `document.querySelector('button[aria-label="Open menu"]').click()`,
        },
        sessionId,
      );
      await sleep(250);
      const menuCheck = await cdp.send(
        "Runtime.evaluate",
        {
          returnByValue: true,
          expression: `(() => {
            const button = document.querySelector('button[aria-controls]');
            const panel = document.getElementById(button.getAttribute("aria-controls"));
            panel.scrollTop = panel.scrollHeight;
            const socials = [...panel.querySelectorAll("a[aria-label]")].map((link) => {
              const rect = link.getBoundingClientRect();
              return {
                label: link.getAttribute("aria-label"),
                top: rect.top,
                bottom: rect.bottom,
              };
            });
            return {
              expanded: button.getAttribute("aria-expanded"),
              panelBottom: panel.getBoundingClientRect().bottom,
              viewportHeight: window.innerHeight,
              socials,
            };
          })()`,
        },
        sessionId,
      );
      result.value.menuPanel = menuCheck.result.value;
    }

    return result.value;
  } finally {
    await cdp.send("Target.closeTarget", { targetId }).catch(() => {});
  }
}

const chromePath = findChrome();
assert.ok(
  chromePath,
  "A Chrome/Chromium binary is required for the built overflow check",
);

assert.ok(
  fs.existsSync(path.join(rootDir, ".next", "BUILD_ID")),
  "Missing production build; run bun run build before bun run test:built",
);

const appPort = await getFreePort();
const nextBin = path.join(rootDir, "node_modules", ".bin", "next");
const server = spawn(nextBin, ["start", "--port", String(appPort), "--hostname", "127.0.0.1"], {
  cwd: rootDir,
  stdio: "ignore",
  detached: true,
});

try {
  const pageUrl = `http://127.0.0.1:${appPort}/`;
  await waitForHttp(pageUrl);
  await withChrome(chromePath, async (cdp) => {
    for (const testCase of CASES) {
      const metrics = await measureOverflow(cdp, { pageUrl, ...testCase });
      const expectedFont = testCase.font === "200%" ? "32px" : "16px";
      const label = `${testCase.width}px ${testCase.font} ${testCase.theme}`;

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

      if (metrics.menuPanel) {
        assert.equal(metrics.menuPanel.expanded, "true", `${label}: mobile menu must open`);
        assert.ok(
          metrics.menuPanel.panelBottom <= metrics.menuPanel.viewportHeight + 0.5,
          `${label}: open mobile menu must stay inside the viewport`,
        );
        for (const social of metrics.menuPanel.socials) {
          assert.ok(
            social.top >= 0 && social.bottom <= metrics.menuPanel.viewportHeight + 0.5,
            `${label}: ${social.label} must be reachable after scrolling the open menu`,
          );
        }
      }
    }
  });
} finally {
  stopProcess(server);
}
