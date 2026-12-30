import { useQuery } from "@tanstack/react-query";
import { container } from "../container";

// Account names/icons for Detail flow lines join the existing A2 account list
// until backend ticket 10 display metadata lands on L4 detail responses.
export const useDetailAccounts = () =>
  useQuery({
    queryKey: ["accounts", "detail"],
    queryFn: () => container.account.find.execute(),
  });
