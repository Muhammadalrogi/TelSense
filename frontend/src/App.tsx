import { lazy, Suspense, useEffect, type ComponentType } from 'react';
import { parseHash, useDemo } from './store/demo';
import { AppShell } from './layout/Shell';
import { Overview } from './pages/Overview';

// Route-level code splitting: the landing page ships in the main bundle, every other page loads on demand.
const named = <K extends string>(load: () => Promise<Record<K, ComponentType<any>>>, key: K) => lazy(() => load().then((m) => ({ default: m[key] })));
const Customers = named(() => import('./pages/Customers'), 'Customers');
const Customer360 = named(() => import('./pages/Customer360'), 'Customer360');
const Segments = named(() => import('./pages/Segments'), 'Segments');
const Pipelines = named(() => import('./pages/Pipelines'), 'Pipelines');
const Market = named(() => import('./pages/Market'), 'Market');
const Recommendations = named(() => import('./pages/Recommendations'), 'Recommendations');
const Alerts = named(() => import('./pages/Alerts'), 'Alerts');
const Regions = named(() => import('./pages/Regions'), 'Regions');
const Reports = named(() => import('./pages/Reports'), 'Reports');
const Sources = named(() => import('./pages/Sources'), 'Sources');
const Settings = named(() => import('./pages/Settings'), 'Settings');
const EmployeeHome = named(() => import('./pages/EmployeeHome'), 'EmployeeHome');
const Roi = named(() => import('./pages/Roi'), 'Roi');

/** Pages each role may open; anything else falls back to the role's home. */
const ADMIN = ['overview', 'customers', 'segments', 'pipelines', 'market', 'recommendations', 'alerts', 'regions', 'reports', 'roi', 'sources', 'settings'];
const EMPLOYEE = ['home', 'customers', 'recommendations', 'alerts', 'market', 'settings'];

export default function App() {
  const { state, nav } = useDemo();
  const { role, page, id, tab } = state.route;

  // honour deep links and back/forward (#/admin/customers/CUS-000123/usage)
  useEffect(() => {
    const r = parseHash();
    if (r) nav(r); else nav(state.route);
    const onHash = () => { const h = parseHash(); if (h) nav(h); };
    window.addEventListener('popstate', onHash);
    return () => window.removeEventListener('popstate', onHash);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const allowed = role === 'admin' ? ADMIN : EMPLOYEE;
  const p = allowed.includes(page) ? page : role === 'admin' ? 'overview' : 'home';
  let body: JSX.Element;
  switch (p) {
    case 'customers': body = id ? <Customer360 key={id} id={id} tab={tab} /> : <Customers key={role} />; break;
    case 'segments': body = <Segments />; break;
    case 'pipelines': body = <Pipelines id={id} />; break;
    case 'market': body = <Market />; break;
    case 'recommendations': body = <Recommendations key={`${role}-${id ?? ''}`} id={id} />; break;
    case 'alerts': body = <Alerts key={role} />; break;
    case 'regions': body = <Regions id={id} />; break;
    case 'reports': body = <Reports />; break;
    case 'roi': body = <Roi />; break;
    case 'sources': body = <Sources />; break;
    case 'settings': body = <Settings key={role} />; break;
    case 'home': body = <EmployeeHome />; break;
    default: body = <Overview />;
  }
  return <AppShell><Suspense fallback={<div className="page-loading" role="status" aria-live="polite"><span className="spinner" aria-hidden /></div>}>{body}</Suspense></AppShell>;
}
