/*
 * Service boundary for the future backend (🟡 proposed — no endpoints are approved).
 *
 * The UI reads through `useDemo()`, which is backed by `mockApi` below (in-browser, synthetic data, no network).
 * When the AI & Backend team publishes an approved contract, implement `TelSenseApi` with HTTP calls and swap
 * `api` — page components do not need to change. Entity shapes follow Master Context §16 (timestamps converted
 * from ISO 8601 to epoch ms at this boundary).
 */
import { COMPETITOR_OFFERS, PLANS } from '../store/reference';
import { DATA, DEFAULT_POLICY } from '../store/seed';
import type { Alert, CompetitorOffer, Customer, CustomerAnalysis, Policy, Recommendation, TelecomPlan } from '../store/types';
import { computeModel } from './engine';

export interface TelSenseApi {
  listCustomers(): Promise<Customer[]>;
  getAnalysis(customerId: string, policy?: Policy): Promise<CustomerAnalysis>;
  getRecommendation(customerId: string, policy?: Policy): Promise<Recommendation>;
  listAlerts(policy?: Policy): Promise<Alert[]>;
  listPlans(): Promise<TelecomPlan[]>;
  listCompetitorOffers(): Promise<CompetitorOffer[]>;
  /** Proposed: POST /recommendations/{id}/decision — not implemented server-side. */
  decide(recId: string, decision: 'approved' | 'modified' | 'rejected' | 'escalated'): Promise<{ ok: true; simulated: true }>;
}

export const mockApi: TelSenseApi = {
  listCustomers: async () => DATA.customers,
  getAnalysis: async (id, p = DEFAULT_POLICY) => computeModel(p).analyses[id],
  getRecommendation: async (id, p = DEFAULT_POLICY) => computeModel(p).recs[id],
  listAlerts: async (p = DEFAULT_POLICY) => computeModel(p).alerts,
  listPlans: async () => PLANS,
  listCompetitorOffers: async () => COMPETITOR_OFFERS,
  decide: async () => ({ ok: true, simulated: true }),
};

export const api: TelSenseApi = mockApi;
