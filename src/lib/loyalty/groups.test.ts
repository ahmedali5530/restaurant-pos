import { describe, expect, it } from "vitest";
import { customerInGroup, nextCustomerGroupMembership, qualifiedRecordId } from "@/lib/loyalty/groups.ts";

describe("loyalty groups", () => {
  it("detects membership from record ids or objects", () => {
    expect(customerInGroup({ groups: ["customer_group:vip"] }, "customer_group:vip")).toBe(true);
    expect(customerInGroup({ groups: [{ id: "customer_group:vip" }] }, "customer_group:staff")).toBe(false);
    expect(customerInGroup({ groups: [{ tb: "customer_group", id: "vip" }] }, "customer_group:vip")).toBe(true);
    expect(qualifiedRecordId("customer_group", "vip")).toBe("customer_group:vip");
  });

  it("adds and removes a group plus its tag", () => {
    const added = nextCustomerGroupMembership(
      { groups: ["customer_group:staff"], tags: ["staff"] },
      "customer_group:vip",
      "vip",
      true,
    );
    expect(added.groups).toEqual(["customer_group:staff", "customer_group:vip"]);
    expect(added.tags).toEqual(["staff", "vip"]);

    const removed = nextCustomerGroupMembership(added, "customer_group:vip", "vip", false);
    expect(removed.groups).toEqual(["customer_group:staff"]);
    expect(removed.tags).toEqual(["staff"]);
  });

  it("rewrites the tag when the group slug changes", () => {
    const next = nextCustomerGroupMembership(
      { groups: ["customer_group:vip"], tags: ["vip", "walk-in"] },
      "customer_group:vip",
      "gold",
      true,
      "vip",
    );
    expect(next.tags).toEqual(["walk-in", "gold"]);
  });
});
