export const LOADING_COPY = {
  home: "Loading home",
  browseActivity: "Loading activity",
  browseAccounts: "Loading accounts",
  detail: "Loading transaction",
  accountPreview: "Loading account preview",
} as const;

export const SAVE_FAILED_NOTICE = {
  title: "Couldn't save",
  message: "You're offline. Your entry is still here — slide to try again.",
} as const;

export const NOT_FOUND_COPY = {
  title: "Not found",
  transactionTitle: "We couldn't find that transaction.",
  accountTitle: "We couldn't find that account.",
  message: "It may have been removed, or the link is out of date.",
  backAction: "Back to Browse",
} as const;
