import { lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import Layout from './components/Layout.jsx'
import { ACCOUNTS_ENABLED, PAYMENTS_ENABLED } from './config/features.js'
import HomePage from './pages/HomePage.jsx'
import LeadersLayout from './pages/leaders/LeadersLayout.jsx'
import LeadersIndex from './pages/leaders/LeadersIndex.jsx'
import LeaderDetail from './pages/leaders/LeaderDetail.jsx'
import LeaderOverview from './pages/leaders/LeaderOverview.jsx'
import LeaderMatchups from './pages/leaders/LeaderMatchups.jsx'
import LeaderBuilds from './pages/leaders/LeaderBuilds.jsx'
import LeaderStrategy from './pages/leaders/LeaderStrategy.jsx'
import PlayersSearch from './pages/players/PlayersSearch.jsx'
import PlayerProfile from './pages/players/PlayerProfile.jsx'
import PlayerOverview from './pages/players/PlayerOverview.jsx'
import PlayerHistory from './pages/players/PlayerHistory.jsx'
import RankingsLayout, { RankingsTop, RankingsDistribution, RankingsRecords } from './pages/rankings/RankingsPages.jsx'
import StatsLayout, { StatsLeaders, StatsMaps, StatsPowers, StatsModes } from './pages/stats/StatsPages.jsx'
import NotFound from './pages/NotFound.jsx'
import LegalPage from './legal/LegalPage.jsx'

// Páginas pesadas o de uso ocasional: se descargan al abrirlas (el inicio carga más rápido).
const MatchDetailPage = lazy(() => import('./pages/matchDetail/MatchDetailPage.jsx'))
const IntegrityPage = lazy(() => import('./pages/IntegrityPage.jsx'))
const SynergyPage = lazy(() => import('./pages/SynergyPage.jsx'))
const guides = (name) => lazy(() => import('./pages/guides/GuidesPages.jsx').then((m) => ({ default: m[name] })))
const GuidesLayout = guides('GuidesLayout')
const PlanPage = guides('PlanPage')
const AskPage = guides('AskPage')
const AiMetaPage = guides('AiMetaPage')
const AiModelPage = guides('AiModelPage')
const account = (name) => lazy(() => import('./pages/account/AccountPages.jsx').then((m) => ({ default: m[name] })))
const AccountPage = account('AccountPage')
const LoginPage = account('LoginPage')
const RegisterPage = account('RegisterPage')
const VerifyPage = account('VerifyPage')
const ForgotPage = account('ForgotPage')
const ResetPage = account('ResetPage')
const PremiumPage = account('PremiumPage')
const SandboxCheckoutPage = account('SandboxCheckoutPage')

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />

        <Route path="leaders" element={<LeadersLayout />}>
          <Route index element={<LeadersIndex />} />
          <Route path=":leaderKey" element={<LeaderDetail />}>
            <Route index element={<Navigate to="overview" replace />} />
            <Route path="overview" element={<LeaderOverview />} />
            <Route path="matchups" element={<LeaderMatchups />} />
            <Route path="builds" element={<LeaderBuilds />} />
            <Route path="strategy" element={<LeaderStrategy />} />
          </Route>
        </Route>

        <Route path="players" element={<PlayersSearch />} />
        <Route path="players/:gamertag" element={<PlayerProfile />}>
          <Route index element={<Navigate to="overview" replace />} />
          <Route path="overview" element={<PlayerOverview />} />
          <Route path="history" element={<PlayerHistory />} />
        </Route>
        <Route path="players/:gamertag/matches/:matchId" element={<MatchDetailPage />} />
        <Route path="matches/:matchId" element={<MatchDetailPage />} />

        <Route path="rankings" element={<RankingsLayout />}>
          <Route index element={<Navigate to="top" replace />} />
          <Route path="top" element={<RankingsTop />} />
          <Route path="distribution" element={<RankingsDistribution />} />
          <Route path="records" element={<RankingsRecords />} />
        </Route>

        <Route path="stats" element={<StatsLayout />}>
          <Route index element={<Navigate to="leaders" replace />} />
          <Route path="leaders" element={<StatsLeaders />} />
          <Route path="maps" element={<StatsMaps />} />
          <Route path="powers" element={<StatsPowers />} />
          <Route path="units" element={<Navigate to="/stats/powers" replace />} />
          <Route path="modes" element={<StatsModes />} />
        </Route>

        <Route path="synergy" element={<SynergyPage />} />
        <Route path="integrity" element={<IntegrityPage />} />
        <Route path="guides" element={<GuidesLayout />}>
          <Route index element={<Navigate to="plan" replace />} />
          <Route path="plan" element={<PlanPage />} />
          <Route path="ask" element={<AskPage />} />
          <Route path="meta" element={<AiMetaPage />} />
          <Route path="model" element={<AiModelPage />} />
        </Route>
        {ACCOUNTS_ENABLED ? (
          <>
          <Route path="account" element={<AccountPage />} />
          <Route path="account/login" element={<LoginPage />} />
          <Route path="account/register" element={<RegisterPage />} />
          <Route path="account/verify" element={<VerifyPage />} />
          <Route path="account/forgot" element={<ForgotPage />} />
          <Route path="account/reset" element={<ResetPage />} />
          <Route path="account/premium" element={PAYMENTS_ENABLED ? <PremiumPage /> : <Navigate to="/account" replace />} />
          <Route path="account/checkout/sandbox" element={PAYMENTS_ENABLED ? <SandboxCheckoutPage /> : <Navigate to="/account" replace />} />
          </>
        ) : (
          <Route path="account/*" element={<Navigate to="/" replace />} />
        )}
        <Route path="legal/:doc" element={<LegalPage />} />
        <Route path="legal" element={<Navigate to="/legal/privacy" replace />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
