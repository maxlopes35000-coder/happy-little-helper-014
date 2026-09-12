# Production access checklist

The application can only be accessed reliably after a production deployment is connected to the production Supabase project.

## Required before declaring public access ready

- Configure production environment variables for the Supabase URL and public key.
- Configure the server-only Supabase credentials in the deployment provider.
- Apply all database migrations to the production database.
- Add the production URL to Supabase Auth redirect URLs.
- Configure the production site's allowed origin/CORS settings where required.
- Deploy a staging build first and verify build, login, onboarding, dashboard, logout, and login again.
- Promote the verified build to production.
- Never place user passwords in repository files, environment examples, or commits.

## Acceptance flow

1. Open the production URL.
2. Create an account or sign in through Supabase Auth.
3. Complete onboarding.
4. Reload the browser and confirm the session remains valid.
5. Sign out and sign back in.
6. Confirm authenticated routes reject unauthenticated access.

A green CI build is not proof that the application is publicly deployed.
