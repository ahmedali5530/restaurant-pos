import { Tables } from '@/api/db/tables.ts';
import type { User } from '@/api/model/user.ts';
import { moduleMatchCandidates, normalizeModules } from '@/lib/access.rules.ts';
import { getCatalogTable } from '@/infrastructure/pos-store/catalog.ts';

const RIDER_MODULE = 'riders';

function refId(value: unknown): string | null {
  if (value == null) return null;
  if (typeof value === 'object' && value !== null && 'id' in value) {
    return refId((value as { id: unknown }).id);
  }
  const raw = String(value);
  return raw && raw !== 'undefined' && raw !== '[object Object]' ? raw : null;
}

/** Exported for unit tests — role row or embedded user_role object. */
export function roleLooksLikeRider(
  role: { name?: unknown; roles?: unknown } | null | undefined,
): boolean {
  if (!role) return false;
  const modules = normalizeModules(
    Array.isArray(role.roles) ? (role.roles as string[]) : [],
  );
  if (modules.includes(RIDER_MODULE)) return true;
  const name = String(role.name ?? '').trim().toLowerCase();
  return name === 'riders' || name === 'rider';
}

export function userLooksLikeRider(
  user: any,
  roleById: Map<string, any> = new Map(),
): boolean {
  const embedded = user?.user_role;
  if (embedded && typeof embedded === 'object' && !Array.isArray(embedded)) {
    if (roleLooksLikeRider(embedded)) return true;
  }
  const roleId = refId(embedded);
  if (roleId && roleLooksLikeRider(roleById.get(roleId))) return true;
  const direct = normalizeModules(Array.isArray(user?.roles) ? user.roles : []);
  return direct.includes(RIDER_MODULE);
}

function sortRiders(a: User, b: User): number {
  const byFirst = String(a.first_name ?? '').localeCompare(String(b.first_name ?? ''));
  if (byFirst !== 0) return byFirst;
  return String(a.last_name ?? '').localeCompare(String(b.last_name ?? ''));
}

/** Riders from PosStore catalog (user + user_role). */
export async function listRidersFromCatalog(): Promise<User[]> {
  const [users, roles] = await Promise.all([
    getCatalogTable<any>('user'),
    getCatalogTable<any>('user_role'),
  ]);
  const roleById = new Map<string, any>();
  for (const role of roles) {
    const id = refId(role?.id);
    if (id) roleById.set(id, role);
  }

  return users
    .filter((user) => !user?.deleted_at && userLooksLikeRider(user, roleById))
    .map((user) => {
      const roleId = refId(user.user_role);
      const role = (user.user_role && typeof user.user_role === 'object')
        ? user.user_role
        : (roleId ? roleById.get(roleId) : null);
      return {
        ...user,
        user_role: role ?? user.user_role,
      } as User;
    })
    .sort(sortRiders);
}

/**
 * Online fallback: FETCH user_role and filter in JS.
 * Matches canonical `riders` plus legacy `Riders` label / role name.
 */
export async function listRidersFromSurreal(db: any): Promise<User[]> {
  if (!db?.query) return [];
  const modules = moduleMatchCandidates(RIDER_MODULE);
  try {
    const [rows] = await db.query(
      `SELECT * FROM ${Tables.users}
       WHERE deleted_at = none
       FETCH user_role`,
    );
    const list = Array.isArray(rows) ? rows : [];
    return list
      .filter((user: any) => {
        if (roleLooksLikeRider(user?.user_role)) return true;
        const direct = normalizeModules([
          ...(Array.isArray(user?.roles) ? user.roles : []),
          ...(Array.isArray(user?.user_role?.roles) ? user.user_role.roles : []),
        ]);
        return modules.some((m) => direct.includes(m)) || direct.includes(RIDER_MODULE);
      })
      .sort(sortRiders) as User[];
  } catch (error) {
    console.warn('Surreal rider list failed:', error);
    return [];
  }
}

/** Prefer local catalog; fall back to Surreal when online catalog has no riders. */
export async function listRiders(db?: any): Promise<User[]> {
  const local = await listRidersFromCatalog();
  if (local.length > 0) return local;
  return listRidersFromSurreal(db);
}
