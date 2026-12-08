import { lazy, Suspense, type ReactNode } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import Layout from './components/Layout';

const HomePage = lazy(() => import('./pages/HomePage'));
const MedicalPage = lazy(() => import('./pages/MedicalPage'));
const HousingFundPage = lazy(() => import('./pages/HousingFundPage'));
const IncomeTaxPage = lazy(() => import('./pages/IncomeTaxPage'));
const SubsidyPage = lazy(() => import('./pages/SubsidyPage'));
const PensionPage = lazy(() => import('./pages/PensionPage'));
const YearEndBonusPage = lazy(() => import('./pages/YearEndBonusPage'));
const LongTermCarePage = lazy(() => import('./pages/LongTermCarePage'));
const SettlementPointsPage = lazy(() => import('./pages/SettlementPointsPage'));
const MortgagePrepayPage = lazy(() => import('./pages/MortgagePrepayPage'));
const HousingFundWithdrawPage = lazy(() => import('./pages/HousingFundWithdrawPage'));
const MortgageRatePage = lazy(() => import('./pages/MortgageRatePage'));
const MaternityAllowancePage = lazy(() => import('./pages/MaternityAllowancePage'));
const UnemploymentBenefitPage = lazy(() => import('./pages/UnemploymentBenefitPage'));
const WorkInjuryPage = lazy(() => import('./pages/WorkInjuryPage'));
const MedicalAccountPage = lazy(() => import('./pages/MedicalAccountPage'));
const CityParamsPage = lazy(() => import('./pages/CityParamsPage'));
const SourcesPage = lazy(() => import('./pages/SourcesPage'));
const HistoryPage = lazy(() => import('./pages/HistoryPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));

const BASENAME = import.meta.env.BASE_URL.replace(/\/$/, '');

export default function App(): ReactNode {
  return (
    <ErrorBoundary>
      <BrowserRouter basename={BASENAME}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Suspense fallback={<p>加载中…</p>}><HomePage /></Suspense>} />
            <Route path="medical" element={<Suspense fallback={<p>加载中…</p>}><MedicalPage /></Suspense>} />
            <Route path="housing-fund" element={<Suspense fallback={<p>加载中…</p>}><HousingFundPage /></Suspense>} />
            <Route path="income-tax" element={<Suspense fallback={<p>加载中…</p>}><IncomeTaxPage /></Suspense>} />
            <Route path="subsidy" element={<Suspense fallback={<p>加载中…</p>}><SubsidyPage /></Suspense>} />
            <Route path="pension" element={<Suspense fallback={<p>加载中…</p>}><PensionPage /></Suspense>} />
            <Route path="year-end-bonus" element={<Suspense fallback={<p>加载中…</p>}><YearEndBonusPage /></Suspense>} />
            <Route path="long-term-care" element={<Suspense fallback={<p>加载中…</p>}><LongTermCarePage /></Suspense>} />
            <Route path="settlement-points" element={<Suspense fallback={<p>加载中…</p>}><SettlementPointsPage /></Suspense>} />
            <Route path="mortgage-prepay" element={<Suspense fallback={<p>加载中…</p>}><MortgagePrepayPage /></Suspense>} />
            <Route path="housing-fund-withdraw" element={<Suspense fallback={<p>加载中…</p>}><HousingFundWithdrawPage /></Suspense>} />
            <Route path="mortgage-rate" element={<Suspense fallback={<p>加载中…</p>}><MortgageRatePage /></Suspense>} />
            <Route path="maternity-allowance" element={<Suspense fallback={<p>加载中…</p>}><MaternityAllowancePage /></Suspense>} />
            <Route path="unemployment-benefit" element={<Suspense fallback={<p>加载中…</p>}><UnemploymentBenefitPage /></Suspense>} />
            <Route path="work-injury" element={<Suspense fallback={<p>加载中…</p>}><WorkInjuryPage /></Suspense>} />
            <Route path="medical-account" element={<Suspense fallback={<p>加载中…</p>}><MedicalAccountPage /></Suspense>} />
            <Route path="cities" element={<Suspense fallback={<p>加载中…</p>}><CityParamsPage /></Suspense>} />
            <Route path="sources" element={<Suspense fallback={<p>加载中…</p>}><SourcesPage /></Suspense>} />
            <Route path="history" element={<Suspense fallback={<p>加载中…</p>}><HistoryPage /></Suspense>} />
            <Route path="about" element={<Suspense fallback={<p>加载中…</p>}><AboutPage /></Suspense>} />
            <Route path="*" element={<p style={{ padding: 24 }}>页面不存在</p>} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
