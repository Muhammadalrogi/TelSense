import { useEffect } from 'react';
import { parseHash, useDemo } from './store/demo';
import { AppShell } from './layout/Shell';
import { Overview } from './pages/Overview';
import { Customers } from './pages/Customers';
import { Customer360 } from './pages/Customer360';
import { Segments } from './pages/Segments';
import { Pipelines } from './pages/Pipelines';
import { Market } from './pages/Market';
import { Recommendations } from './pages/Recommendations';
import { Alerts } from './pages/Alerts';
import { Regions } from './pages/Regions';
import { Reports } from './pages/Reports';
import { Sources } from './pages/Sources';
import { Settings } from './pages/Settings';
import { EmployeeHome } from './pages/EmployeeHome';
import { Roi } from './pages/Roi';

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
  return <AppShell>{body}</AppShell>;
}
