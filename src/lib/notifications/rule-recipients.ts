import {Tables} from "@/api/db/tables.ts";
import {recordIdToString} from "@/api/reports/shared/records.ts";
import type {ImportDbLike} from "@/lib/data-import/types.ts";

export type RecipientUserRow = {
  id: unknown;
  login?: string;
  email?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  first_name?: string;
  last_name?: string;
  user_role?: unknown;
  role_name?: string;
  role_id?: unknown;
};

export type RecipientRoleRow = {
  id: unknown;
  name?: string;
};

const unwrapRows = <T>(result: unknown): T[] => {
  if (!Array.isArray(result) || result.length === 0) return [];
  if (Array.isArray(result[0])) return result[0] as T[];
  if (result[0] && typeof result[0] === "object" && "result" in (result[0] as object)) {
    const nested = (result[0] as {result?: T[]}).result;
    return Array.isArray(nested) ? nested : [];
  }
  return result as T[];
};

export const normalizeRecordToken = (token: string, table: string): string => {
  const value = String(token ?? "").trim();
  if (!value) return "";
  return value.includes(":") ? value : `${table}:${value}`;
};

export const userDisplayName = (user: RecipientUserRow): string => {
  const name = `${user.first_name ?? ""} ${user.last_name ?? ""}`.trim();
  return name || recordIdToString(user.id);
};

export const userMatchesRecipientToken = (token: string, user: RecipientUserRow): boolean => {
  const lookup = String(token ?? "").trim();
  if (!lookup) return false;
  const id = recordIdToString(user.id);
  if (lookup === id || normalizeRecordToken(lookup, Tables.users) === id) return true;
  if (String(user.login ?? "").toLowerCase() === lookup.toLowerCase()) return true;
  return userDisplayName(user).toLowerCase() === lookup.toLowerCase();
};

export const roleMatchesRecipientToken = (token: string, role: RecipientRoleRow): boolean => {
  const lookup = String(token ?? "").trim();
  if (!lookup) return false;
  const id = recordIdToString(role.id);
  if (lookup === id || normalizeRecordToken(lookup, Tables.user_roles) === id) return true;
  return String(role.name ?? "").toLowerCase() === lookup.toLowerCase();
};

export async function loadRecipientUsers(db: ImportDbLike): Promise<RecipientUserRow[]> {
  return unwrapRows<RecipientUserRow>(
    await db.query(
      `SELECT id, login, email, phone, whatsapp, first_name, last_name, user_role, user_role.name AS role_name
       FROM ${Tables.users}
       WHERE deleted_at = none
       FETCH user_role`,
    ),
  );
}

export async function loadRecipientRoles(db: ImportDbLike): Promise<RecipientRoleRow[]> {
  return unwrapRows<RecipientRoleRow>(
    await db.query(
      `SELECT id, name FROM ${Tables.user_roles}
       WHERE deleted_at = none`,
    ),
  );
}

export function resolveUserIdsFromRows(tokens: string[], users: RecipientUserRow[]): string[] {
  const resolved: string[] = [];
  for (const token of tokens) {
    const match = users.find((user) => userMatchesRecipientToken(token, user));
    if (!match) {
      throw new Error(`User not found: ${token}`);
    }
    const id = recordIdToString(match.id);
    if (id && !resolved.includes(id)) resolved.push(id);
  }
  return resolved;
}

export function resolveRoleIdsFromRows(tokens: string[], roles: RecipientRoleRow[]): string[] {
  const resolved: string[] = [];
  for (const token of tokens) {
    const match = roles.find((role) => roleMatchesRecipientToken(token, role));
    if (!match) {
      throw new Error(`Role not found: ${token}`);
    }
    const id = recordIdToString(match.id);
    if (id && !resolved.includes(id)) resolved.push(id);
  }
  return resolved;
}

export async function resolveRecipientUserIds(db: ImportDbLike, tokens: string[]): Promise<string[]> {
  if (!tokens.length) return [];
  return resolveUserIdsFromRows(tokens, await loadRecipientUsers(db));
}

export async function resolveRecipientRoleIds(db: ImportDbLike, tokens: string[]): Promise<string[]> {
  if (!tokens.length) return [];
  return resolveRoleIdsFromRows(tokens, await loadRecipientRoles(db));
}

export function userMatchesRuleRecipients(
  user: RecipientUserRow,
  recipientUsers: string[],
  recipientRoles: string[],
): boolean {
  if (recipientUsers.some((token) => userMatchesRecipientToken(token, user))) {
    return true;
  }
  const roleId = recordIdToString(user.role_id ?? user.user_role);
  const roleName = String(user.role_name ?? "").trim();
  return recipientRoles.some((token) => {
    const lookup = String(token ?? "").trim();
    if (!lookup) return false;
    if (roleId && (lookup === roleId || normalizeRecordToken(lookup, Tables.user_roles) === roleId)) {
      return true;
    }
    return Boolean(roleName) && roleName.toLowerCase() === lookup.toLowerCase();
  });
}
