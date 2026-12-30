// Guide-13 fixture used only when live per-account entries are unavailable or
// empty. Replace behind the account-activity hook once L3 `/accounts/{id}/entries`
// (backend ticket 04) lands.
export const mockAccountActivityCopy = (): Record<string, string> => ({
  "mock-cash": "Weekly groceries · Bus fare · Nov 12 split",
  "mock-groceries": "Weekly groceries · Nov 20 · Nov 12 split",
  "mock-transport": "Bus fare · Nov 15 · Nov 12 split",
  "mock-salary": "Payday · Nov 18",
});
