"use client";

import { useEffect, useMemo, useState } from "react";

const CHAR_DELAY_MS = 80;
const LOOP_PAUSE_MS = 2500;

function tokenizeLine(text, startIndex) {
  const parts = text.split(/( +)/);
  const tokens = [];
  let cursor = startIndex;

  for (let p = 0; p < parts.length; p += 1) {
    const part = parts[p];
    if (!part) continue;
    const isSpace = part[0] === " ";
    const chars = Array.from(part).map((ch, idx) => ({
      ch,
      index: cursor + idx,
    }));
    cursor += chars.length;
    tokens.push({ key: `${p}-${cursor}`, isSpace, chars });
  }

  return { tokens, nextIndex: cursor };
}

function TypedLine({ tokens, visibleCount, text }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" aria-live="off">
        {tokens.map((token) =>
          token.isSpace ? (
            <span key={token.key}>
              {token.chars.map(({ ch, index }) => (
                <span
                  key={index}
                  className={index < visibleCount ? "opacity-100" : "opacity-0"}
                >
                  {ch}
                </span>
              ))}
            </span>
          ) : (
            <span key={token.key} className="inline-block whitespace-nowrap">
              {token.chars.map(({ ch, index }) => (
                <span
                  key={index}
                  className={`inline-block whitespace-pre ${
                    index < visibleCount ? "opacity-100" : "opacity-0"
                  }`}
                >
                  {ch}
                </span>
              ))}
            </span>
          ),
        )}
      </span>
    </>
  );
}

export default function HeroTypewriter({ greeting, name, headline }) {
  const { greetingTokens, nameTokens, headlineTokens, totalChars } = useMemo(() => {
    const l1 = tokenizeLine(greeting, 0);
    const l2 = tokenizeLine(name, l1.nextIndex);
    const l3 = tokenizeLine(headline, l2.nextIndex);
    return {
      greetingTokens: l1.tokens,
      nameTokens: l2.tokens,
      headlineTokens: l3.tokens,
      totalChars: l3.nextIndex,
    };
  }, [greeting, name, headline]);

  const [visibleCount, setVisibleCount] = useState(totalChars);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer = 0;

    const clear = () => {
      window.clearTimeout(timer);
      timer = 0;
    };

    const startLoop = () => {
      clear();
      if (reduceMotion.matches) {
        setVisibleCount(totalChars);
        return;
      }
      if (document.hidden) return;

      let index = 0;
      setVisibleCount(0);

      const step = () => {
        if (index < totalChars) {
          index += 1;
          setVisibleCount(index);
          timer = window.setTimeout(step, CHAR_DELAY_MS);
        } else {
          timer = window.setTimeout(startLoop, LOOP_PAUSE_MS);
        }
      };

      timer = window.setTimeout(step, CHAR_DELAY_MS);
    };

    const onVisibilityChange = () => {
      if (document.hidden) clear();
      else startLoop();
    };

    reduceMotion.addEventListener("change", startLoop);
    document.addEventListener("visibilitychange", onVisibilityChange);
    startLoop();

    return () => {
      clear();
      reduceMotion.removeEventListener("change", startLoop);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [totalChars]);

  return (
    <>
      <p className="font-[family-name:var(--font-mono)] text-sm text-[var(--fg-muted)]">
        <TypedLine tokens={greetingTokens} visibleCount={visibleCount} text={greeting} />
      </p>
      <h1 className="mt-3 text-4xl font-bold tracking-tight text-[var(--fg)] sm:text-6xl">
        <TypedLine tokens={nameTokens} visibleCount={visibleCount} text={name} />
      </h1>
      <h2 className="mt-3 max-w-2xl text-2xl font-semibold tracking-tight text-[var(--fg-muted)] sm:text-4xl">
        <TypedLine tokens={headlineTokens} visibleCount={visibleCount} text={headline} />
      </h2>
    </>
  );
}
