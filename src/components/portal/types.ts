export type PortalCommittee = {
  id: string;
  code: string;
  name: string;
  topics: string[];
  delegations: { id: string; name: string }[];
  /** `operative` lets the amendment form offer the resolution's clauses to pick from. */
  resolutions: { id: string; label: string; operative: string }[];
};
