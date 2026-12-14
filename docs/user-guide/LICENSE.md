# License

POSR licensing activates the venue against the CRM license service. Activate on /license or from Settings; a grace banner or lock appears when the license is missing or expired.

### License Settings card

1. Open Settings → License.
2. Review status (active, grace, locked) and expiry when shown.
3. Enter license key and secret from your CRM, then Activate.
4. If the gateway LICENSE_API_BASE_URL is unset, activation may be unavailable in this environment.

**Fields**

- **License key** — Venue key issued by CRM.
- **Secret** — Paired secret for activation.
- **Activate** — Calls the license API and stores status locally for enforcement.

![License card on Settings.](images/en/license-settings.png)

*License card on Settings.*

### License screen and lock

When enforcement blocks the app, /license (or the lock overlay) is the only path until activation succeeds.

1. Open /license or follow the lock overlay prompt.
2. Enter key and secret, then activate.
3. After success, continue to the normal POS routes.

![License activation screen / lock overlay.](images/en/license-screen.png)

*License activation screen / lock overlay.*
