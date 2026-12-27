import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";

/**
 * Gives the app a copy of the Quran text and word meanings from Quran Foundation.
 *
 * Their service needs a secret key, which must never reach the app itself, so this runs on
 * the server. Its terms allow saved copies only through Content Sync, refreshed at least
 * every 7 days. Every answer here comes from a complete, current Content Sync snapshot and
 * is kept for 3 days at most. The app asks again well within the week.
 */
export interface QuranSettings {
  clientId?: string;
  clientSecret?: string;
  /** "prelive" is their test service, which only has surahs 1 and 2. */
  environment?: string;
}

const VERSE_COUNT = 6236;
const TIMEOUT_MS = 50_000;
/** Quran.com's English word-by-word translation. */
const ENGLISH_MEANINGS = 59;
const SNAPSHOTS = {
  text: "quran_core/1",
  meanings: `word_by_word_translations/${ENGLISH_MEANINGS}`,
};
type Part = keyof typeof SNAPSHOTS;

interface SnapshotRecord {
  record_type?: string;
  id: number;
  word_id?: number;
  verse_key?: string | null;
  position?: number | null;
  char_type_name?: string | null;
  text_qpc_hafs?: string | null;
  text_imlaei?: string | null;
  text?: string | null;
}

let savedToken: { value: string; expiresAt: number; clientId: string } | null = null;

function getHosts(environment: string | undefined) {
  const prefix = environment === "prelive" ? "-prelive" : "";
  return {
    auth: `https://${environment === "prelive" ? "prelive-" : ""}oauth2.quran.foundation`,
    api: `https://apis${prefix}.quran.foundation/content/api/v4`,
  };
}

async function requestToken(settings: QuranSettings, scope: string): Promise<Response> {
  const key = Buffer.from(`${settings.clientId}:${settings.clientSecret}`).toString("base64");
  return fetch(`${getHosts(settings.environment).auth}/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${key}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ grant_type: "client_credentials", scope }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

async function getToken(settings: QuranSettings, isRetry: boolean): Promise<string> {
  const clientId = settings.clientId ?? "";
  if (!isRetry && savedToken?.clientId === clientId && savedToken.expiresAt > Date.now()) {
    return savedToken.value;
  }
  let res = await requestToken(settings, "content.sync.read");
  // Older accounts have one permission for everything
  if (res.status === 400) res = await requestToken(settings, "content");
  if (!res.ok) throw new Error(`Sign-in failed (${res.status}).`);
  const data = (await res.json()) as { access_token: string; expires_in: number };
  savedToken = {
    value: data.access_token,
    expiresAt: Date.now() + (data.expires_in - 60) * 1000,
    clientId,
  };
  return data.access_token;
}

async function fetchSnapshot(
  part: Part,
  settings: QuranSettings,
  isRetry = false
): Promise<SnapshotRecord[]> {
  const res = await fetch(
    `${getHosts(settings.environment).api}/resources/snapshots/${SNAPSHOTS[part]}`,
    {
      headers: {
        "x-auth-token": await getToken(settings, isRetry),
        "x-client-id": settings.clientId ?? "",
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }
  );
  if (res.status === 401 && !isRetry) return fetchSnapshot(part, settings, true);
  if (!res.ok) throw new Error(`Snapshot request failed (${res.status}).`);
  return ((await res.json()) as { records: SnapshotRecord[] }).records;
}

/** The app hides words in Latin letters, so one here would go missing from the page. */
const isArabic = (text: string | null | undefined): boolean =>
  Boolean(text && /[\u0600-\u06ff]/.test(text) && !/[A-Za-z]/.test(text));

/**
 * Only what the app shows, as { "1:1": [...] } with one entry per word in reading order.
 * Text: [id, standard, simple]. The verse's end marker comes last. Meanings: the English.
 */
function toVerses(part: Part, records: SnapshotRecord[]): Record<string, unknown[]> {
  const byVerse = new Map<string, SnapshotRecord[]>();
  for (const record of records) {
    if (part === "text" && record.record_type !== "word") continue;
    if (part === "meanings" && record.char_type_name !== "word") continue;
    if (!record.verse_key || !record.position) continue;
    const words = byVerse.get(record.verse_key);
    if (words) words.push(record);
    else byVerse.set(record.verse_key, [record]);
  }

  // A verse that is missing, out of order or blank must never reach the app
  if (byVerse.size !== VERSE_COUNT) throw new Error(`Got ${byVerse.size} verses.`);
  const verses: Record<string, unknown[]> = {};
  for (const [verseKey, words] of byVerse) {
    words.sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
    const isComplete = words.every((word, i) => {
      if (word.position !== i + 1) return false;
      if (part === "meanings") return Boolean(word.text);
      const isEnd = word.char_type_name === "end";
      return (
        isEnd === (i === words.length - 1) &&
        isArabic(word.text_qpc_hafs) &&
        isArabic(word.text_imlaei)
      );
    });
    if (!isComplete) throw new Error(`Verse ${verseKey} is incomplete.`);
    verses[verseKey] = words.map((word) =>
      part === "meanings"
        ? word.text
        : [word.id, word.text_qpc_hafs?.trim(), word.text_imlaei?.trim()]
    );
  }
  return verses;
}

function reply(status: number, error: string): Response {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function answer(request: Request, settings: QuranSettings): Promise<Response> {
  const part = new URL(request.url).searchParams.get("part");
  if (part !== "text" && part !== "meanings") return reply(400, "unknown-part");
  if (!settings.clientId || !settings.clientSecret) return reply(503, "not-set-up");

  try {
    const body = JSON.stringify(toVerses(part, await fetchSnapshot(part, settings)));
    const etag = `"${createHash("sha256").update(body).digest("hex").slice(0, 32)}"`;
    const headers = {
      ETag: etag,
      "Cache-Control": "public, max-age=0, must-revalidate",
      "Vercel-CDN-Cache-Control": "max-age=86400, stale-while-revalidate=172800",
    };
    if (request.headers.get("if-none-match")?.replace(/^W\//, "") === etag) {
      return new Response(null, { status: 304, headers });
    }
    return new Response(new Uint8Array(gzipSync(body)), {
      headers: {
        ...headers,
        "Content-Type": "application/json; charset=utf-8",
        "Content-Encoding": "gzip",
      },
    });
  } catch (error) {
    console.error("[quran]", part, error instanceof Error ? error.message : error);
    return reply(502, "unavailable");
  }
}

export function GET(request: Request): Promise<Response> {
  return answer(request, {
    clientId: process.env.QF_CLIENT_ID,
    clientSecret: process.env.QF_CLIENT_SECRET,
    environment: process.env.QF_ENV,
  });
}
