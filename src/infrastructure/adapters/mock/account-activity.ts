// Local preview copy fixture from guide 13. Ticket 04 replaces this behind the
// account preview seam when the L3 account statement read is wired.
export const mockAccountActivityCopy = (): Record<string, string> => ({
  "mock-cash": "Weekly groceries · Bus fare · Nov 12 split",
  "mock-groceries": "Weekly groceries · Nov 20 · Nov 12 split",
  "mock-transport": "Bus fare · Nov 15 · Nov 12 split",
  "mock-salary": "Payday · Nov 18",
});
