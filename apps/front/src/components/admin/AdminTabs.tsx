import type { ReactNode } from 'react';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';

export type AdminTab<T extends string> = { value: T; label: string; icon: ReactNode };

type AdminTabsProps<T extends string> = {
  value: T;
  tabs: AdminTab<T>[];
  onChange: (value: T) => void;
  /** Content of the current tab. */
  children: ReactNode;
};

/** Phones show the text of the current tab only, so that every tab fits. */
export const AdminTabs = <T extends string>({ value, tabs, onChange, children }: AdminTabsProps<T>) => (
  <Tabs value={value} onValueChange={next => onChange(next as T)}>
    <TabsList className="mb-4 max-sm:gap-0 md:mb-6">
      {tabs.map(tab => (
        <TabsTrigger key={tab.value} value={tab.value} className="group relative max-sm:min-w-11 max-sm:px-2.5">
          {tab.icon}
          <span className="max-sm:group-data-[state=inactive]:sr-only">{tab.label}</span>
        </TabsTrigger>
      ))}
    </TabsList>
    <TabsContent value={value} className="outline-none">
      {children}
    </TabsContent>
  </Tabs>
);
