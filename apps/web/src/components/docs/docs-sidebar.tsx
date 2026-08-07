"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import { Link, usePathname } from "@saas/i18n/navigation";
import { Button } from "@saas/ui/button";
import { ScrollArea } from "@saas/ui/scroll-area";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@saas/ui/sheet";
import { cn } from "@saas/ui/lib/utils";

export type DocsSidebarItem = {
  slug: string;
  title: string;
};

export type DocsSidebarGroup = {
  group: string;
  items: DocsSidebarItem[];
};

export function DocsSidebar({ groups }: { groups: DocsSidebarGroup[] }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-6">
      {groups.map((section) => (
        <div key={section.group}>
          <p className="text-muted-foreground px-3 text-xs font-medium uppercase tracking-wider">
            {section.group}
          </p>
          <ul className="mt-2 space-y-1">
            {section.items.map((item) => {
              const href = `/docs/${item.slug}`;
              const isActive = pathname === href || pathname.startsWith(`${href}/`);

              return (
                <li key={item.slug}>
                  <Link
                    href={href}
                    className={cn(
                      "text-muted-foreground hover:bg-accent hover:text-foreground block rounded-md px-3 py-1.5 text-sm transition-colors",
                      isActive && "bg-accent text-foreground font-medium",
                    )}
                  >
                    {item.title}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function DocsSidebarSheet({ groups, title }: { groups: DocsSidebarGroup[]; title: string }) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="icon" aria-label="Toggle docs navigation">
          <Menu className="size-4" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-72 p-4">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        <ScrollArea className="h-full pr-4">
          <div onClick={() => setOpen(false)}>
            <DocsSidebar groups={groups} />
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
