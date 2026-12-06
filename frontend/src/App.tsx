import { useEffect } from 'react';
import { parseHash, useDemo } from './store/demo';
import { AppShell, PortalShell, ROLE_HOME } from './layout/Shell';
import { Overview } from './pages/admin/Overview';
import { Tickets, TicketDetail } from './pages/admin/Tickets';
import { Pipelines } from './pages/admin/Pipelines';
import { Plans } from './pages/admin/Plans';
import { Regions } from './pages/admin/Regions';
import { Reports } from './pages/admin/Reports';
import { Sources } from './pages/admin/Sources';
import { Tasks } from './pages/Tasks';
import { Settings } from './pages/Settings';
import { EmployeeDashboard, EmployeeTickets } from './pages/employee/Employee';
import { MyTickets, Profile, Submit, TrackTicket } from './pages/customer/Customer';

export default function App() {
  const { state, nav } = useDemo();
  const { role, page, id } = state.route;

  // honour a deep link / reload (#/admin/tickets/TS-123)
  useEffect(() => {
    const r = parseHash();
    if (r) nav(r);
    const onHash = () => { const h = parseHash(); if (h) nav(h); };
    window.addEventListener('popstate', onHash);
    return () => window.removeEventListener('popstate', onHash);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (role === 'customer') {
    const body = page === 'submit' ? <Submit /> : page === 'ticket' ? <TrackTicket id={id} /> : page === 'profile' ? <Profile /> : <MyTickets />;
    return <PortalShell key={`${page}`}>{body}</PortalShell>;
  }

  let body: JSX.Element;
  if (role === 'employee') {
    body = page === 'tasks' ? <Tasks id={id} mine /> : page === 'tickets' ? <EmployeeTickets id={id} /> : page === 'settings' ? <Settings limited /> : <EmployeeDashboard />;
  } else {
    switch (page) {
      case 'tickets': body = <Tickets />; break;
      case 'ticket': body = id ? <TicketDetail id={id} /> : <Tickets />; break;
      case 'sources': body = <Sources />; break;
      case 'pipelines': body = <Pipelines id={id} />; break;
      case 'plans': body = <Plans id={id} />; break;
      case 'tasks': body = <Tasks id={id} />; break;
      case 'regions': body = <Regions id={id} />; break;
      case 'reports': body = <Reports />; break;
      case 'settings': body = <Settings />; break;
      default: body = <Overview />;
    }
  }
  void ROLE_HOME;
  return <AppShell>{body}</AppShell>;
}
