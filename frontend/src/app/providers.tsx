'use client';

import type { ReactNode } from 'react';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter';
import rtlPlugin from "@mui/stylis-plugin-rtl";
import { prefixer } from "stylis";
import { ThemeProvider } from 'src/theme';

export function Providers({ children }: { children: ReactNode }) {
  return <AppRouterCacheProvider options={{ key: "mui-rtl", stylisPlugins: [prefixer, rtlPlugin] }}><ThemeProvider>{children}</ThemeProvider></AppRouterCacheProvider>;
}
