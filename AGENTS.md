# Architecture rules

- Release verification scripts perform read-only HTTP checks against an explicitly configured backend origin; they must never activate or publish releases, so testing cannot change rollout state.
- One-off admin recovery must validate both the caller's identity and server-side admin role, consume a securely collected password only on the backend, and remove the deployed recovery function and temporary secret after verification to avoid a lasting recovery surface.
- Scope parent presentation tokens and surface effects to `.parent-premium` so shared teacher and administrator screens retain their own styling.
- Fit parent authentication screens with viewport-height spacing breakpoints and safe-area insets, retaining natural overflow for keyboards and accessibility rather than clipping controls.
- Authorize schedule file reads through the existing class-schedule row policies and exact file-path matching, with an admin exception for uploads before publication; this keeps file access aligned with pupil and teacher assignments.