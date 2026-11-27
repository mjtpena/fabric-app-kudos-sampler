import type { ReactNode } from 'react';
import {
  Activity,
  Bell,
  CircleDot,
  FileText,
  Info,
  Send,
  UserCheck,
} from 'lucide-react';
import { mountApp } from '@x10/shared/runtime';

import { App } from './App';
import { config } from './app.config';
import './index.css';

const icons: Record<string, ReactNode> = {
  '/': <CircleDot className="h-4 w-4" />,
  '/shuttle': <Send className="h-4 w-4" />,
  '/selvedge': <UserCheck className="h-4 w-4" />,
  '/tension': <Activity className="h-4 w-4" />,
  '/nudges': <Bell className="h-4 w-4" />,
  '/pattern': <FileText className="h-4 w-4" />,
  '/about': <Info className="h-4 w-4" />,
};

mountApp(
  {
    ...config,
    nav: config.nav.map((item) => ({ ...item, icon: icons[item.to] })),
  },
  <App />,
);
