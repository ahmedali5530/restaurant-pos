export function groupRecordId(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "object") {
    const rec = value as { tb?: unknown; table?: unknown; id?: unknown };
    const table = rec.tb ?? rec.table;
    if (table != null && rec.id != null) return `${String(table)}:${String(rec.id)}`;
    if (rec.id != null) return groupRecordId(rec.id);
  }
  const text = String(value);
  return text === "[object Object]" ? "" : text;
}

export function qualifiedRecordId(table: string, value: unknown): string {
  const raw = groupRecordId(value);
  if (!raw) return "";
  return raw.includes(":") ? raw : `${table}:${raw}`;
}

export function customerGroupIds(customer: { groups?: unknown } | null | undefined): string[] {
  const groups = Array.isArray(customer?.groups) ? customer!.groups : [];
  return groups.map((group) => qualifiedRecordId("customer_group", group)).filter(Boolean);
}

export function customerInGroup(customer: { groups?: unknown } | null | undefined, groupId: string): boolean {
  const wanted = qualifiedRecordId("customer_group", groupId);
  return customerGroupIds(customer).includes(wanted) || customerGroupIds(customer).some((id) => id.endsWith(`:${wanted}`) || wanted.endsWith(`:${id}`));
}

export function nextCustomerGroupMembership(
  customer: { groups?: unknown; tags?: unknown } | null | undefined,
  groupId: string,
  slug: string,
  include: boolean,
  previousSlug?: string,
): { groups: string[]; tags: string[] } {
  const wanted = qualifiedRecordId("customer_group", groupId);
  const groups = customerGroupIds(customer);
  const tags = Array.isArray(customer?.tags) ? customer!.tags.map(String) : [];
  const same = (id: string) => id === wanted || id.endsWith(`:${wanted}`) || wanted.endsWith(`:${id}`);
  const nextGroups = include
    ? Array.from(new Set([...groups.filter((id) => !same(id)), wanted]))
    : groups.filter((id) => !same(id));
  const drop = new Set([slug, previousSlug].filter(Boolean) as string[]);
  const withoutGroupTags = tags.filter((tag) => !drop.has(tag));
  const nextTags = include ? Array.from(new Set([...withoutGroupTags, slug])) : withoutGroupTags;
  return { groups: nextGroups, tags: nextTags };
}
