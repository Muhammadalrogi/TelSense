export type Lang = 'ar' | 'en';
export type Theme = 'light' | 'dark';
export type L10n = { ar: string; en: string };
/** Free text typed by a user is kept as-is; seeded/system text is bilingual. */
export type Text = L10n | string;

export type Role = 'admin' | 'employee' | 'customer';
export type TicketType = 'complaint' | 'suggestion' | 'general';
export type Priority = 'critical' | 'high' | 'medium' | 'low';
export type Source = 'customer_portal' | 'external_platforms' | 'calls' | 'surveys' | 'manual_import';
export type TicketStatus = 'new' | 'processing' | 'pending_approval' | 'in_progress' | 'resolved';
export type CustomerStatus = 'received' | 'in_progress' | 'resolved';
export type Sentiment = 'negative' | 'neutral' | 'positive';
export type RegionId =
  | 'riyadh' | 'makkah' | 'madinah' | 'eastern' | 'qassim' | 'asir' | 'tabuk'
  | 'hail' | 'northern' | 'jazan' | 'najran' | 'bahah' | 'jawf';
export type CategoryId =
  | 'mobile_data' | 'coverage' | 'fiber' | 'billing' | 'customer_care' | 'roaming' | 'digital' | 'sim';
export type DeptId = 'network' | 'field' | 'billing' | 'care' | 'digital' | 'product';
export type StageId = 's1' | 's2' | 's3';
export type RunStatus = 'queued' | 'running' | 'success' | 'failed' | 'skipped';
export type SkipReason = 'duplicate' | 'spam' | 'no_reasoning' | 'below_threshold' | 'existing_plan';
export type PlanStatus = 'pending' | 'approved' | 'modified' | 'rejected';
export type TaskStatus = 'todo' | 'in_progress' | 'on_hold' | 'done';

export interface StageRun {
  stage: StageId;
  model: string;
  status: RunStatus;
  tokensIn: number;
  tokensOut: number;
  cost: number;
  durationMs: number;
  skipReason?: SkipReason;
  startedAt?: number;
  /** simulated duration used while running */
  plannedMs?: number;
  error?: L10n;
}

export interface Run {
  id: string;
  ticketId: string;
  createdAt: number;
  stages: StageRun[];
  status: 'running' | 'success' | 'failed';
  /** why S3 was (not) triggered, rendered in routing gate */
  gate?: { clusterSize?: number; threshold?: number; confidence?: number; priority?: Priority };
  retried?: boolean;
}

export interface HistoryEntry {
  at: number;
  status: TicketStatus;
  note?: Text;
}

export interface Ticket {
  id: string;
  type: TicketType;
  priority: Priority;
  source: Source;
  region: RegionId;
  district: L10n;
  status: TicketStatus;
  createdAt: number;
  updatedAt: number;
  customerId: string;
  customerName: L10n;
  phone: string;
  title: Text;
  body: Text;
  sentiment: Sentiment;
  category: CategoryId;
  clusterId?: string;
  planId?: string;
  runId: string;
  aiSummary: L10n;
  entities: { label: L10n; value: Text }[];
  resolution?: Text;
  history: HistoryEntry[];
  isDemo?: boolean;
}

export interface Cluster {
  id: string;
  title: L10n;
  category: CategoryId;
  region: RegionId;
  ticketIds: string[];
}

export interface PlanAction {
  id: string;
  text: L10n;
  dept: DeptId;
  priority: Priority;
  enabled: boolean;
}

export interface Plan {
  id: string;
  clusterId?: string;
  ticketIds: string[];
  title: L10n;
  summary: L10n;
  rootCauses: { text: L10n; confidence: number }[];
  evidence: L10n[];
  actions: PlanAction[];
  confidence: number;
  status: PlanStatus;
  createdAt: number;
  decidedAt?: number;
  rejectReason?: string;
  region: RegionId;
  runId: string;
  tasksAssigned: boolean;
  isDemo?: boolean;
}

export interface TaskNote {
  at: number;
  by: string; // employee id or 'admin'
  text: Text;
}

export interface Task {
  id: string;
  planId?: string;
  ticketIds: string[];
  title: L10n;
  description: L10n;
  dept: DeptId;
  assigneeId: string;
  priority: Priority;
  status: TaskStatus;
  progress: number;
  createdAt: number;
  due: number;
  updatedAt: number;
  notes: TaskNote[];
  resolution?: Text;
  resolvesTickets?: boolean;
  isDemo?: boolean;
}

export interface Employee {
  id: string;
  name: L10n;
  dept: DeptId;
  title: L10n;
}

export type ActivityKind =
  | 'ticket_submitted' | 'run_started' | 'run_completed' | 'plan_generated' | 'plan_approved'
  | 'plan_modified' | 'plan_rejected' | 'tasks_assigned' | 'task_started' | 'task_done'
  | 'ticket_resolved' | 'run_failed' | 'source_synced';

export interface Activity {
  id: string;
  at: number;
  kind: ActivityKind;
  params: Record<string, string | number>;
  actor?: string;
}

export interface Notification {
  id: string;
  at: number;
  role: Role;
  kind: 'plan_pending' | 'task_assigned' | 'status_update' | 'run_failed' | 'ticket_resolved';
  params: Record<string, string | number>;
  target?: Route;
  read: boolean;
}

export interface DataSource {
  id: Source;
  status: 'connected' | 'syncing' | 'error' | 'not_connected';
  lastSync: number;
  volume: number;
  provisional?: boolean;
}

export interface Route {
  role: Role;
  page: string;
  id?: string;
}

export interface DemoState {
  version: number;
  seededAt: number;
  route: Route;
  tickets: Ticket[];
  runs: Run[];
  clusters: Cluster[];
  plans: Plan[];
  tasks: Task[];
  activity: Activity[];
  notifications: Notification[];
  sources: DataSource[];
  permissions: Record<string, Record<Role, boolean>>;
  /** ids created by the demo journey */
  demo: { ticketId?: string; planId?: string };
  counters: { ticket: number; plan: number; task: number; run: number };
}
