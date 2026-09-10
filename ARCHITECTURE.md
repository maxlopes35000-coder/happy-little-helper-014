# NINJA PROMAX Architecture

## Layering
UI → Components → Application Services → Domain Logic → API/Backend → Database → Providers → Analytics → Intelligence → Action.

## Incremental delivery
Changes follow Analyze → Plan → Implement → Test → Verify. Unrelated areas must not be changed.

## Tenancy
User → Organization → Workspace → Project. Backend authorization is required for every tenant-scoped resource.

## Data states
Observed, Estimated and Demo data are distinct and must never be silently mixed.
