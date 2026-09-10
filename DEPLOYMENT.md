# Deployment

Pipeline: Development → Testing → Staging → Production.

## Release checklist
- Build
- TypeScript consistency
- Lint
- Available tests
- Security review
- Mobile verification from 375px
- Console error review
- API/database migration review

Use rollback-capable version history and never publish known-breaking changes.
