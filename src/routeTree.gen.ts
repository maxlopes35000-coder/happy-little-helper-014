/* eslint-disable */
// @ts-nocheck
import { Route as rootRouteImport } from './routes/__root'
import { Route as IndexRouteImport } from './routes/index'
import { Route as AuthenticatedRouteRouteImport } from './routes/_authenticated/route'
import { Route as AnalyticsRouteImport } from './routes/analytics'
import { Route as AuthRouteImport } from './routes/auth'
import { Route as AutomationRouteImport } from './routes/automation'
import { Route as CampaignsRouteImport } from './routes/campaigns'
import { Route as CommerceRouteImport } from './routes/commerce'
import { Route as CoreRouteImport } from './routes/core'
import { Route as CreatorRouteImport } from './routes/creator'
import { Route as CrmRouteImport } from './routes/crm'
import { Route as DataRouteImport } from './routes/data'
import { Route as FinanceRouteImport } from './routes/finance'
import { Route as IntegrationsRouteImport } from './routes/integrations'
import { Route as IntelligenceRouteImport } from './routes/intelligence'
import { Route as OfferMiningRouteImport } from './routes/offer-mining'
import { Route as RadarRouteImport } from './routes/radar'
import { Route as ReportsRouteImport } from './routes/reports'
import { Route as TrackRouteImport } from './routes/track'
import { Route as AuthenticatedDashboardRouteImport } from './routes/_authenticated/dashboard'
import { Route as AuthenticatedOnboardingRouteImport } from './routes/_authenticated/onboarding'

const IndexRoute = IndexRouteImport.update({ id: '/', path: '/', getParentRoute: () => rootRouteImport } as any)
const AuthenticatedRouteRoute = AuthenticatedRouteRouteImport.update({ id: '/_authenticated', getParentRoute: () => rootRouteImport } as any)
const AnalyticsRoute = AnalyticsRouteImport.update({ id: '/analytics', path: '/analytics', getParentRoute: () => rootRouteImport } as any)
const AuthRoute = AuthRouteImport.update({ id: '/auth', path: '/auth', getParentRoute: () => rootRouteImport } as any)
const AutomationRoute = AutomationRouteImport.update({ id: '/automation', path: '/automation', getParentRoute: () => rootRouteImport } as any)
const CampaignsRoute = CampaignsRouteImport.update({ id: '/campaigns', path: '/campaigns', getParentRoute: () => rootRouteImport } as any)
const CommerceRoute = CommerceRouteImport.update({ id: '/commerce', path: '/commerce', getParentRoute: () => rootRouteImport } as any)
const CoreRoute = CoreRouteImport.update({ id: '/core', path: '/core', getParentRoute: () => rootRouteImport } as any)
const CreatorRoute = CreatorRouteImport.update({ id: '/creator', path: '/creator', getParentRoute: () => rootRouteImport } as any)
const CrmRoute = CrmRouteImport.update({ id: '/crm', path: '/crm', getParentRoute: () => rootRouteImport } as any)
const DataRoute = DataRouteImport.update({ id: '/data', path: '/data', getParentRoute: () => rootRouteImport } as any)
const FinanceRoute = FinanceRouteImport.update({ id: '/finance', path: '/finance', getParentRoute: () => rootRouteImport } as any)
const IntegrationsRoute = IntegrationsRouteImport.update({ id: '/integrations', path: '/integrations', getParentRoute: () => rootRouteImport } as any)
const IntelligenceRoute = IntelligenceRouteImport.update({ id: '/intelligence', path: '/intelligence', getParentRoute: () => rootRouteImport } as any)
const OfferMiningRoute = OfferMiningRouteImport.update({ id: '/offer-mining', path: '/offer-mining', getParentRoute: () => rootRouteImport } as any)
const RadarRoute = RadarRouteImport.update({ id: '/radar', path: '/radar', getParentRoute: () => rootRouteImport } as any)
const ReportsRoute = ReportsRouteImport.update({ id: '/reports', path: '/reports', getParentRoute: () => rootRouteImport } as any)
const TrackRoute = TrackRouteImport.update({ id: '/track', path: '/track', getParentRoute: () => rootRouteImport } as any)
const AuthenticatedDashboardRoute = AuthenticatedDashboardRouteImport.update({ id: '/dashboard', path: '/dashboard', getParentRoute: () => AuthenticatedRouteRoute } as any)
const AuthenticatedOnboardingRoute = AuthenticatedOnboardingRouteImport.update({ id: '/onboarding', path: '/onboarding', getParentRoute: () => AuthenticatedRouteRoute } as any)
const AuthenticatedRouteRouteWithChildren = AuthenticatedRouteRoute._addFileChildren({ AuthenticatedDashboardRoute, AuthenticatedOnboardingRoute })

export interface FileRoutesByFullPath {
  '/': typeof IndexRoute
  '/analytics': typeof AnalyticsRoute
  '/auth': typeof AuthRoute
  '/automation': typeof AutomationRoute
  '/campaigns': typeof CampaignsRoute
  '/commerce': typeof CommerceRoute
  '/core': typeof CoreRoute
  '/creator': typeof CreatorRoute
  '/crm': typeof CrmRoute
  '/data': typeof DataRoute
  '/finance': typeof FinanceRoute
  '/integrations': typeof IntegrationsRoute
  '/intelligence': typeof IntelligenceRoute
  '/offer-mining': typeof OfferMiningRoute
  '/radar': typeof RadarRoute
  '/reports': typeof ReportsRoute
  '/track': typeof TrackRoute
  '/dashboard': typeof AuthenticatedDashboardRoute
  '/onboarding': typeof AuthenticatedOnboardingRoute
}
export interface FileRoutesByTo extends FileRoutesByFullPath {}
export interface FileRoutesById {
  __root__: typeof rootRouteImport
  '/': typeof IndexRoute
  '/_authenticated': typeof AuthenticatedRouteRouteWithChildren
  '/analytics': typeof AnalyticsRoute
  '/auth': typeof AuthRoute
  '/automation': typeof AutomationRoute
  '/campaigns': typeof CampaignsRoute
  '/commerce': typeof CommerceRoute
  '/core': typeof CoreRoute
  '/creator': typeof CreatorRoute
  '/crm': typeof CrmRoute
  '/data': typeof DataRoute
  '/finance': typeof FinanceRoute
  '/integrations': typeof IntegrationsRoute
  '/intelligence': typeof IntelligenceRoute
  '/offer-mining': typeof OfferMiningRoute
  '/radar': typeof RadarRoute
  '/reports': typeof ReportsRoute
  '/track': typeof TrackRoute
  '/_authenticated/dashboard': typeof AuthenticatedDashboardRoute
  '/_authenticated/onboarding': typeof AuthenticatedOnboardingRoute
}
export interface FileRouteTypes {
  fileRoutesByFullPath: FileRoutesByFullPath
  fullPaths: keyof FileRoutesByFullPath
  fileRoutesByTo: FileRoutesByTo
  toPaths: keyof FileRoutesByTo
  id: keyof FileRoutesById
  fileRoutesById: FileRoutesById
}

export const routeTree = rootRouteImport._addFileChildren({
  IndexRoute,
  AuthenticatedRoute: AuthenticatedRouteRouteWithChildren,
  AnalyticsRoute,
  AuthRoute,
  AutomationRoute,
  CampaignsRoute,
  CommerceRoute,
  CoreRoute,
  CreatorRoute,
  CrmRoute,
  DataRoute,
  FinanceRoute,
  IntegrationsRoute,
  IntelligenceRoute,
  OfferMiningRoute,
  RadarRoute,
  ReportsRoute,
  TrackRoute,
})

declare module '@tanstack/react-router' {
  interface FileRoutesByPath extends FileRoutesByFullPath {}
}
