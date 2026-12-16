import type { OutboxItem, RemoteState } from "@/lib/api";

/** Stands in for the TakeHealth server in tests, holding accounts in memory. */
export function fakeServer() {
  const accounts = new Map<
    string,
    { name: string; phone: string; password: string; items: OutboxItem[] }
  >();
  const server = {
    online: true,
    accounts,
    status: "PENDING" as "PENDING" | "APPROVED" | "REJECTED",
    /** Bodies of every request, to check what leaves the phone. */
    calls: [] as { path: string; body: unknown }[],
    /** Answers for the facility marketplace, such as "GET /api/directory/meta". An Error is a refusal. */
    routes: {} as Record<string, unknown>,
    /** Added to what GET /api/app/state answers, such as visits made on the website. */
    state: {} as Partial<RemoteState>,
  };

  const reply = (status: number, body: unknown) =>
    ({ ok: status < 400, status, json: async () => body }) as Response;

  const handle = async (url: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    if (!server.online) throw new TypeError("Network request failed");
    const path = String(url).replace(/^https?:\/\/[^/]+/, "");
    const body = init?.body ? JSON.parse(init.body as string) : undefined;
    server.calls.push({ path, body });

    if (path === "/api/app/register") {
      if (accounts.has(body.email))
        return reply(409, {
          message: "An account with this email already exists. Sign in instead.",
        });
      const { fullName: name, phone, password } = body;
      accounts.set(body.email, { name, phone, password, items: [] });
      return reply(201, { token: body.email, user: { name, email: body.email } });
    }
    if (path === "/api/auth/sign-in/email") {
      const found = accounts.get(body.email);
      return found && found.password === body.password
        ? reply(200, { token: body.email, user: { name: found.name, email: body.email } })
        : reply(401, { message: "Invalid email or password" });
    }

    const market = () => {
      const route = `${init?.method ?? "GET"} ${path.split("?")[0]}`;
      const answer = server.routes[route];
      if (answer instanceof Error) return reply(404, { message: answer.message });
      return answer ? reply(200, answer) : reply(404, { message: "Route not found" });
    };
    if (path.startsWith("/api/directory/") || path === "/api/services") return market();

    const auth = (init?.headers as Record<string, string>).Authorization?.slice("Bearer ".length);
    const account = auth ? accounts.get(auth) : undefined;
    if (!auth || !account) return reply(401, { message: "Sign in first" });
    if (/^\/api\/(client\/|me\/|app\/plan-orders)/.test(path)) return market();
    if (path === "/api/app/sync") {
      for (const item of body.items as OutboxItem[]) {
        account.items = account.items.filter((i) => i.kind !== item.kind || i.ref !== item.ref);
        account.items.push(item);
      }
      return reply(200, {});
    }
    if (path === "/api/app/state") {
      const state: RemoteState = {
        user: { id: auth, name: account.name, email: auth },
        registration: { status: server.status, phone: account.phone },
        submissions: account.items
          .filter((i) => i.kind !== "DELETION_REQUEST")
          .map(({ kind, ref, data }) => ({ kind, ref, data, message: null })) as never,
        activity: [],
        ...server.state,
      };
      return reply(200, state);
    }
    return reply(200, {});
  };

  globalThis.fetch = jest.fn(handle) as typeof fetch;
  return server;
}
