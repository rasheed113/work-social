import { createSupabaseUniversalEyesRepository, searchUniversalEyes } from "./universalEyes.ts";

Deno.test("UniversalEyes Team Work reads through the authenticated authorization RPC", async () => {
  let rpcName = "";
  let rpcArgs: Record<string, unknown> = {};
  const client = {
    rpc: async (name: string, args: Record<string, unknown>) => {
      rpcName = name;
      rpcArgs = args;
      return {
        data: [{
          id: "123e4567-e89b-42d3-a456-426614174000",
          team_id: 77,
          team_number: 7001,
          team_name: "Stitching",
          worker_profile_id: "123e4567-e89b-42d3-a456-426614174001",
          worker_display_name: "Abdul",
          worker_username: "abdul",
          item_name: "Shirt",
          size: ["M"],
          quantity: 10,
          rate: 8,
          total: 80,
          special_note: null,
          occurred_at: "2026-12-14T10:00:00.000Z",
        }],
        error: null,
      };
    },
  };
  const repository = createSupabaseUniversalEyesRepository(client);
  const rows = await repository.searchTeamWork("user-id", "Abdul", { limit: 20 });
  if (rpcName !== "get_authorized_team_work_history") throw new Error("Search bypassed the authorization-aware RPC.");
  if (rpcArgs.p_team_ids !== null || rpcArgs.p_query !== "Abdul") throw new Error("Search did not pass all-Team scope and query.");
  if (rows.length !== 1 || rows[0].metadata.team_id !== 77 || !rows[0].snippet.includes("10 pieces")) {
    throw new Error("Team Work search result mapping failed.");
  }
});

Deno.test("UniversalEyes routes Team Work module searches through the same repository", async () => {
  const client = {
    rpc: async () => ({
      data: [{
        id: "123e4567-e89b-42d3-a456-426614174000",
        team_id: 77,
        team_number: 7001,
        team_name: "Stitching",
        worker_profile_id: "123e4567-e89b-42d3-a456-426614174001",
        worker_display_name: "Abdul",
        worker_username: "abdul",
        item_name: "Shirt",
        size: ["M"],
        quantity: 10,
        rate: 8,
        total: 80,
        special_note: null,
        occurred_at: "2026-12-14T10:00:00.000Z",
      }],
      error: null,
    }),
  };
  const result = await searchUniversalEyes(createSupabaseUniversalEyesRepository(client), "user-id", "team worker", { modules: ["team_work"] });
  if (result.modules[0] !== "team_work" || result.results[0]?.record_id !== "123e4567-e89b-42d3-a456-426614174000") {
    throw new Error("UniversalEyes Team Work module routing failed.");
  }
});


Deno.test("UniversalEyes includes Contractor Personal Work even without a Worker identity", async () => {
  const client = {
    from: (table: string) => {
      const builder: any = {
        select: () => builder,
        eq: () => builder,
        order: () => builder,
        limit: () => builder,
        or: () => builder,
        gte: () => builder,
        lt: () => builder,
        maybeSingle: async () => ({ data: null, error: null }),
        then: (resolve: (value: unknown) => unknown) => Promise.resolve({
          data: table === "contractor_work_entries" ? [{
            id: "123e4567-e89b-42d3-a456-426614174002",
            item_name: "Trouser",
            size: "M",
            pieces: 25,
            rate_per_piece: 12,
            commission_per_piece: 2,
            actual_rate_per_piece: 14,
            total: 350,
            special_note: "Contractor personal",
            occurred_at: "2026-12-14T11:00:00.000Z",
          }] : [],
          error: null,
        }).then(resolve),
      };
      return builder;
    },
  };
  const repository = createSupabaseUniversalEyesRepository(client);
  const rows = await repository.searchWork("contractor-user", "Trouser", { limit: 10 });
  if (rows.length !== 1 || rows[0].metadata.work_type !== "contractor_personal") {
    throw new Error("Contractor Personal Work was not included in UniversalEyes.");
  }
  if (rows[0].metadata.quantity !== 25 || rows[0].metadata.actual_rate_per_piece !== 14) {
    throw new Error("Contractor Personal Work fields were not mapped correctly.");
  }
});
