import {describe, expect, it} from "vitest";
import {
  resolveRoleIdsFromRows,
  resolveUserIdsFromRows,
  userMatchesRuleRecipients,
} from "@/lib/notifications/rule-recipients.ts";

const users = [
  {
    id: "user:manager",
    login: "5555",
    first_name: "Manager",
    last_name: "1",
    user_role: "user_role:admin",
    role_name: "Admin",
  },
];

const roles = [{id: "user_role:admin", name: "Admin"}];

describe("rule recipients", () => {
  it("stores user ids when given a login, name, or id", () => {
    expect(resolveUserIdsFromRows(["5555"], users)).toEqual(["user:manager"]);
    expect(resolveUserIdsFromRows(["Manager 1"], users)).toEqual(["user:manager"]);
    expect(resolveUserIdsFromRows(["user:manager"], users)).toEqual(["user:manager"]);
  });

  it("stores role ids when given a name or id", () => {
    expect(resolveRoleIdsFromRows(["Admin"], roles)).toEqual(["user_role:admin"]);
    expect(resolveRoleIdsFromRows(["user_role:admin"], roles)).toEqual(["user_role:admin"]);
  });

  it("matches delivery by id and still accepts legacy login or role name", () => {
    expect(userMatchesRuleRecipients(users[0], ["user:manager"], [])).toBe(true);
    expect(userMatchesRuleRecipients(users[0], ["5555"], [])).toBe(true);
    expect(userMatchesRuleRecipients(users[0], [], ["user_role:admin"])).toBe(true);
    expect(userMatchesRuleRecipients(users[0], [], ["Admin"])).toBe(true);
    expect(userMatchesRuleRecipients(users[0], ["user:other"], ["Cashier"])).toBe(false);
  });
});
