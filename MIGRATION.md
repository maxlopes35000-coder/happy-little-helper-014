# Migration Safety

Before schema changes: analyze dependencies, create a migration, preserve backward compatibility where required, test, and do not automatically delete data.

Public API versioning starts at /api/v1. Future versions must avoid silently breaking existing clients.
