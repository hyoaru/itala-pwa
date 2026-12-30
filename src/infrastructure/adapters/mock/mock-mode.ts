import { appEnv } from "@/infrastructure/config/env";

// VITE_MOCK_EMPTY=true starts the mock adapters from a first-run empty state.
export const isMockEmpty = appEnv.mockEmpty;
