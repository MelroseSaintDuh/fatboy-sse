import { getSessionUser } from "@/lib/auth";
import { query } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const POLL_MS = 2500;
const PING_MS = 15000;
const MAX_STREAM_MS = 280000;

/**
 * Authenticated admin live stream (Server-Sent Events).
 *
 * Admin accounts use the site's own cookie session, not Supabase Auth, so
 * private changes (bookings, drafts, settings, media, users, activity) are
 * streamed from the private `live_changes` table only after a valid session is
 * verified. Unauthenticated requests get 401 and no stream.
 */
export async function GET(request: Request) {
  let user = null;
  try {
    user = await getSessionUser();
  } catch {
    user = null;
  }
  if (!user) {
    return Response.json(
      { error: "Unauthorized" },
      { status: 401, headers: { "cache-control": "no-store" } }
    );
  }

  const encoder = new TextEncoder();
  let stop = () => {};

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      let polling = false;
      const timers: {
        poll?: ReturnType<typeof setInterval>;
        ping?: ReturnType<typeof setInterval>;
        end?: ReturnType<typeof setTimeout>;
      } = {};
      let cursor = 0;

      const write = (chunk: string) => {
        if (closed) return false;
        try {
          controller.enqueue(encoder.encode(chunk));
          return true;
        } catch {
          return false;
        }
      };
      const send = (event: string, data: unknown) => write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      const cleanup = () => {
        if (closed) return;
        closed = true;
        if (timers.poll) clearInterval(timers.poll);
        if (timers.ping) clearInterval(timers.ping);
        if (timers.end) clearTimeout(timers.end);
        request.signal.removeEventListener("abort", cleanup);
        try {
          controller.close();
        } catch {
          // Already closed.
        }
      };
      stop = cleanup;
      request.signal.addEventListener("abort", cleanup);

      try {
        await query("delete from live_changes where created_at < now() - interval '2 days'");
        const initial = await query<{ seq: string }>("select coalesce(max(seq), 0)::text as seq from live_changes");
        cursor = Number(initial.rows[0]?.seq ?? 0);
      } catch {
        cleanup();
        return;
      }

      write("retry: 2500\n\n");
      send("hello", { cursor, at: new Date().toISOString() });

      timers.poll = setInterval(async () => {
        if (closed || polling) return;
        polling = true;
        try {
          const res = await query<{ seq: string; table_name: string; op: string; row_id: string | null }>(
            "select seq::text, table_name, op, row_id from live_changes where seq > $1 order by seq asc limit 100",
            [cursor]
          );
          if (!closed && res.rows.length > 0) {
            const last = res.rows[res.rows.length - 1];
            cursor = Number(last.seq);
            const tables = Array.from(new Set(res.rows.map((r) => r.table_name)));
            send("change", { cursor, tables, count: res.rows.length });
          }
        } catch {
          // Transient database error: keep the stream open; the next poll catches up.
        } finally {
          polling = false;
        }
      }, POLL_MS);

      timers.ping = setInterval(() => {
        write(": ping\n\n");
      }, PING_MS);

      // Close cleanly before the platform function limit so EventSource rotates.
      timers.end = setTimeout(() => {
        send("bye", { cursor });
        cleanup();
      }, MAX_STREAM_MS);
    },
    cancel() {
      stop();
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
      "x-accel-buffering": "no",
    },
  });
}
