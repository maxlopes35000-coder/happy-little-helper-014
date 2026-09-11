/* eslint-disable */
// @ts-nocheck

import { Route as rootRouteImport } from './routes/__root'
import { Route as IndexRouteImport } from './routes/index'
import { Route as AutomationRouteImport } from './routes/automation'
import { Route as CampaignsRouteImport } from './routes/campaigns'
import { Route as CommerceRouteImport } from './routes/commerce'
import { Route as CoreRouteImport } from './routes/core'
import { Route as CrmRouteImport } from './routes/crm'
import { Route as DataRouteImport } from './routes/data'
import { Route as IntegrationsRouteImport } from './routes/integrations'
import { Route as IntelligenceRouteImport } from './routes/intelligence'
import { Route as RadarRouteImport } from './routes/radar'
import { Route as ReportsRouteImport } from './routes/reports'
import { Route as TrackRouteImport } from './routes/track'

const IndexRoute = IndexRouteImport.update({ id: '/', path: '/', getParentRoute: () => rootRouteImport } as any)
const AutomationRoute = AutomationRouteImport.update({ id: '/automation', path: '/automation', getParentRoute: () => rootRouteImport } as any)
const CampaignsRoute = CampaignsRouteImport.update({ id: '/campaigns', path: '/campaigns', getParentRoute: () => rootRouteImport } as any)
const CommerceRoute = CommerceRouteImport.update({ id: '/commerce', path: '/commerce', getParentRoute: () => rootRouteImport } as any)
const CoreRoute = CoreRouteImport.update({ id: '/core', path: '/core', getParentRoute: () => rootRouteImport } as any)
const CrmRoute = CrmRouteImport.update({ id: '/crm', path: '/crm', getParentRoute: () => rootRouteImport } as any)
const DataRoute = DataRouteImport.update({ id: '/data', path: '/data', getParentRoute: () => rootRouteImport } as any)
const IntegrationsRoute = IntegrationsRouteImport.update({ id: '/integrations', path: '/integrations', getParentRoute: () => rootRouteImport } as any)
const IntelligenceRoute = IntelligenceRouteImport.update({ id: '/intelligence', path: '/intelligence', getParentRoute: () => rootRouteImport } as any)
const RadarRoute = RadarRouteImport.update({ id: '/radar', path: '/radar', getParentRoute: () => rootRouteImport } as any)
const ReportsRoute = ReportsRouteImport.update({ id: '/reports', path: '/reports', getParentRoute: () => rootRouteImport } as any)
const TrackRoute = TrackRouteImport.update({ id: '/track', path: '/track', getParentRoute: () => rootRouteImport } as any)

const rootRouteChildren = { IndexRoute, AutomationRoute, CampaignsRoute, CommerceRoute, CoreRoute, CrmRoute, DataRoute, IntegrationsRoute, IntelligenceRoute, RadarRoute, ReportsRoute, TrackRoute }
export const routeTree = rootRouteImport._addFileChildren(rootRouteChildren)

import type { getRouter } from './router.tsx'
import type { startInstance } from './start.ts'
declare module '@tanstack/react-start' { interface Register { ssr: true; router: Awaited<ReturnType<typeof getRouter>>; config: Awaited<ReturnType<typeof startInstance.getOptions>> } }
