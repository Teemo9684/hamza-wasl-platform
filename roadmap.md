# Pilot release 1.2.70

- [x] Inspect uploaded ZIP and confirm pilot update endpoint and bundled version.
- [x] Upload ZIP under a dedicated pilot storage path and verify anonymous Android download and SHA-256.
- [x] Activate 1.2.70 only in pilot_app_versions, without forcing the update.
- [x] Check Android 1.2.69 receives hasUpdate=true, version 1.2.70 and the exact uploaded URL.
- [x] Verify parent app_versions rows remain unchanged; do not publish the parent app.
- [x] Run saved read-only release tests (3 passed).

# Admin password recovery

- [x] Authorize the specific admin account and collect its new password securely.
- [x] Reset only that account and verify password authentication and the admin dashboard (no runtime errors).
- [x] Remove the temporary recovery function and secret.

# Parent premium presentation

- [x] Refine parent login and registration surfaces, typography, icons and transitions.
- [x] Apply coordinated parent dashboard cards and navigation styling without changing behavior.
- [x] Verify phone and desktop auth presentation, tab interactions and reduced motion; authenticated dashboard presentation not exercised.

# Selected security findings

- [x] Restrict public countdown reads to enabled rows while preserving administrator access.
- [x] Replace both open schedule-file read policies with account-scoped authorization.
- [x] Run database regression tests (4 passed), confirm the three findings are absent on rescan, and update only their statuses.