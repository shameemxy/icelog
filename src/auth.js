import { createAuthClient } from '@neon/auth';

// Same-origin proxy (api/auth.js), so the session cookie is first-party.
export const authClient = createAuthClient(`${window.location.origin}/api/auth`);
