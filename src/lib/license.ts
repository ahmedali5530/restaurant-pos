import { getGatewayBaseUrl } from '@/lib/session.ts';

export type LicenseState = 'ok' | 'grace' | 'locked' | 'missing' | 'invalid';

export type LicenseClockStatus = {
  ok: boolean;
  reason?: string | null;
  skew_ms?: number;
  local_now?: string;
  watermark_utc?: string | null;
  trusted_utc?: string | null;
  tolerance_ms?: number;
};

export type LicenseStatus = {
  enforcement: boolean;
  state: LicenseState | string;
  reason: string | null;
  stale_refresh?: boolean;
  expires_at?: string | null;
  grace_ends_at?: string | null;
  not_after?: string | null;
  product?: string | null;
  features?: string[];
  status?: string | null;
  activated?: boolean;
  error?: string;
  message?: string;
  clock?: LicenseClockStatus;
};

export function isLicenseBlocking(status: LicenseStatus | null | undefined): boolean {
  // Clock rollback locks POS even when CRM license enforcement is off
  // (prevents backdated sales when CMOS battery dies / clock is wound back).
  if (status?.clock && status.clock.ok === false) return true;
  if (!status?.enforcement) return false;
  return status.state === 'locked' || status.state === 'invalid' || status.state === 'missing';
}

export function isLicenseGrace(status: LicenseStatus | null | undefined): boolean {
  if (!status?.enforcement) return false;
  if (status.state === 'grace') return true;
  return status.state === 'ok' && status.stale_refresh === true;
}

async function parseJson(res: Response): Promise<any> {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { error: 'invalid_response', message: text };
  }
}

function licenseUrl(path: string): string {
  return `${getGatewayBaseUrl()}/license${path}`;
}

export async function fetchLicenseStatus(): Promise<LicenseStatus> {
  const res = await fetch(licenseUrl('/status'), {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  const data = await parseJson(res);
  if (!res.ok) {
    throw Object.assign(new Error(data.message || 'Failed to load license status'), {
      code: data.error,
      status: res.status,
    });
  }
  return data as LicenseStatus;
}

export async function activateLicense(input: {
  license_key: string;
  license_secret: string;
  label?: string;
}): Promise<LicenseStatus> {
  const res = await fetch(licenseUrl('/activate'), {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  });
  const data = await parseJson(res);
  if (!res.ok) {
    throw Object.assign(new Error(data.message || 'Activation failed'), {
      code: data.error,
      status: res.status,
    });
  }
  return data as LicenseStatus;
}

export async function renewLicense(): Promise<LicenseStatus> {
  const res = await fetch(licenseUrl('/renew'), {
    method: 'POST',
    headers: { Accept: 'application/json' },
  });
  const data = await parseJson(res);
  if (!res.ok) {
    throw Object.assign(new Error(data.message || 'Renew failed'), {
      code: data.error,
      status: res.status,
    });
  }
  return data as LicenseStatus;
}

export async function heartbeatLicense(): Promise<LicenseStatus> {
  const res = await fetch(licenseUrl('/heartbeat'), {
    method: 'POST',
    headers: { Accept: 'application/json' },
  });
  const data = await parseJson(res);
  if (!res.ok) {
    throw Object.assign(new Error(data.message || 'Heartbeat failed'), {
      code: data.error,
      status: res.status,
    });
  }
  return data as LicenseStatus;
}
