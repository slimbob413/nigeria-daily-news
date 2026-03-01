import { fetchRequestHandler } from "@trpc/server/adapters/fetch";

import { createTRPCContext } from "../../../../lib/trpc/server";
import { appRouter } from "../../../../server/routers";

function handler(req: Request) {
  return fetchRequestHandler({
    endpoint: "/api/trpc",
    req,
    router: appRouter,
    createContext: () => createTRPCContext(),
  });
}

export { handler as GET, handler as POST };
