// Guide-13 fixture used only when live L3 account statement entries
// (`GET /accounts/{id}/entries`) are unavailable or empty.
export const mockAccountActivityCopy = (): Record<string, string> => ({
  "mock-cash": "Weekly groceries · Bus fare · Nov 12 split",
  "mock-groceries": "Weekly groceries · Nov 20 · Nov 12 split",
  "mock-transport": "Bus fare · Nov 15 · Nov 12 split",
  "mock-salary": "Payday · Nov 18",
});
