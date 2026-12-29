import {beforeEach, describe, expect, it, vi} from "vitest";
import {confirmInboxWriteProposal} from "@/lib/notifications/inbox-proposal.ts";
import {commitWriteProposal} from "@/lib/ai/write-executor.ts";
import {buildWriteProposal} from "@/lib/ai/tools/write-tools.ts";

vi.mock("@/lib/ai/write-executor.ts", () => ({
  commitWriteProposal: vi.fn(),
}));

vi.mock("@/lib/ai/tools/write-tools.ts", async () => {
  const actual = await vi.importActual<typeof import("@/lib/ai/tools/write-tools.ts")>("@/lib/ai/tools/write-tools.ts");
  return {
    ...actual,
    buildWriteProposal: vi.fn(),
  };
});

const t = (key: string, options?: any) => options?.defaultValue ?? key;

const item = {
  id: "user_notification:1",
  payload: {
    kind: "write_proposal",
    status: "pending",
    toolName: "propose_create_purchases",
    args: {purchases: [{item: "Salt"}]},
  },
} as any;

describe("confirmInboxWriteProposal", () => {
  beforeEach(() => {
    vi.mocked(buildWriteProposal).mockResolvedValue({
      proposalId: "wp_1",
      toolName: "propose_create_purchases",
      configId: "inventory_purchases",
      entityLabel: "Purchase",
      mode: "create",
      records: [],
      fieldNames: [],
      hasBlockingErrors: false,
    });
    vi.mocked(commitWriteProposal).mockResolvedValue({
      total: 1,
      imported: 1,
      skipped: 0,
      failed: 0,
      errors: [],
    });
  });

  it("passes the confirming user into the write executor", async () => {
    const db = {query: vi.fn(async () => [])} as any;

    await confirmInboxWriteProposal({
      db,
      t,
      item,
      allowedModules: ["inventory.purchases"],
      userId: "user:manager",
    });

    expect(commitWriteProposal).toHaveBeenCalledWith(
      db,
      t,
      expect.objectContaining({toolName: "propose_create_purchases"}),
      {context: {userId: "user:manager", user: {id: "user:manager"}}},
    );
  });

  it("does not mark the proposal applied when every row fails", async () => {
    vi.mocked(commitWriteProposal).mockResolvedValue({
      total: 1,
      imported: 0,
      skipped: 0,
      failed: 1,
      errors: [{index: 0, message: "Expected `record<user>` but found `NONE`"}],
    });
    const db = {query: vi.fn(async () => [])} as any;

    await expect(confirmInboxWriteProposal({
      db,
      t,
      item,
      allowedModules: ["inventory.purchases"],
      userId: "user:manager",
    })).rejects.toThrow("Expected `record<user>` but found `NONE`");
    expect(db.query).not.toHaveBeenCalled();
  });
});
