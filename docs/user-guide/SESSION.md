# Session lock, logout, and clock

Use the sidebar bottom controls to lock the terminal, log out, open your clock/session screen, or open Settings. Idle lock/logout can also run from session security settings.

### Sidebar session controls

1. Wrench opens Settings.
2. User icon opens Clock (session and sale summary).
3. Lock keeps your user but returns to the login screen.
4. Power logout ends the session and returns to open login.

> _Screenshot pending: `session-sidebar-controls.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Lock terminal

Lock is for short breaks so only the same user can unlock.

1. Tap Lock on the sidebar.
2. The login screen returns with a locked banner naming who locked it.
3. Enter the same user’s PIN or password to unlock.

> _Screenshot pending: `session-locked.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Clock screen

Clock shows your active time entry, shift, elapsed time, and sale metrics for this session.

1. Open Clock from the user icon on the sidebar.
2. You need an open clock-in (some venues require clock-in after login).
3. Review sale summary widgets and clock-in time before clock-out.

> _Screenshot pending: `session-clock.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### User, shift, and clock-out

1. Confirm signed-in user and optional shift hours.
2. Watch live elapsed time since clock-in.
3. Tap Clock Out only when your shift work is finished — this signs you out of the POS.

> _Screenshot pending: `session-clock-detail.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Session sale summary

1. Metrics cover sales, refunds, service charges, discounts, taxes, extras, voids, and tips for the current clock-in session.
2. Use this before clock-out for a quick performance check.

> _Screenshot pending: `session-clock-sales.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Idle lock or logout (settings)

On Settings, Session security can automatically lock or log out after idle minutes.

1. Open Settings → Session security.
2. Enable the idle timer, set minutes, and choose Lock or Logout.
3. Save. When idle limit is hit, the POS locks or logs out and shows a toast.

> _Screenshot pending: `session-idle-settings.png` (run `DOCS_GUIDE_LANG=en npm run docs:guide:capture`)_

### Clock performance notes

Managers can record performance notes tied to a clock session for coaching and HR follow-up.

1. Open Clock for the user/session.
2. Add a performance note when the control is available.
3. Save — notes appear in HR performance views when linked.

**Fields**

- **Note** — Free-text coaching or incident note stored against the time entry / session.

![Performance notes on the clock screen.](images/en/session-performance-notes.png)

*Performance notes on the clock screen.*
