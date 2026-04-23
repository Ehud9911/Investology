import { Link, useLocation } from "wouter";
import { LayoutDashboard, Wallet, Target, Lightbulb, Activity, BarChart2, LineChart, Bot } from "lucide-react";
import { useState } from "react";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const links = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/holdings", label: "Holdings", icon: Wallet },
    { href: "/research", label: "Research", icon: LineChart },
    { href: "/bot", label: "Bot", icon: Bot },
    { href: "/goals", label: "Targets", icon: Target },
    { href: "/insights", label: "Insights", icon: Lightbulb },
  ];

  return (
    <div className="min-h-[100dvh] flex flex-col md:flex-row bg-background text-foreground selection:bg-primary/30">
      {/* Desktop Sidebar (Left Rail) */}
      <div className="hidden md:flex flex-col w-20 border-r border-border bg-card/50">
        <div className="h-16 flex items-center justify-center border-b border-border">
          <Activity className="text-primary h-6 w-6" />
        </div>
        <nav className="flex-1 py-4 flex flex-col items-center gap-4">
          {links.map((link) => {
            const Icon = link.icon;
            const active = location === link.href || (link.href !== "/" && location.startsWith(link.href));
            return (
              <Link 
                key={link.href} 
                href={link.href}
                className={`
                  p-3 rounded-lg transition-colors flex flex-col items-center gap-1
                  ${active 
                    ? "bg-primary/10 text-primary" 
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }
                `}
                title={link.label}
              >
                <Icon size={20} strokeWidth={active ? 2.5 : 2} />
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Top Header for Mobile */}
      <div className="md:hidden flex items-center justify-between p-4 border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <Activity className="text-primary h-5 w-5" />
          <span className="font-sans font-bold tracking-widest text-sm uppercase">Investments</span>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden pb-16 md:pb-0">
        {/* Desktop Header */}
        <header className="hidden md:flex h-16 items-center px-8 border-b border-border bg-card/30 backdrop-blur-sm sticky top-0 z-40">
          <span className="font-sans font-bold tracking-widest text-sm uppercase tracking-[0.2em]">Investments</span>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-[1400px] mx-auto">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-card border-t border-border flex items-center justify-around px-2 z-50 pb-safe">
        {links.map((link) => {
          const Icon = link.icon;
          const active = location === link.href || (link.href !== "/" && location.startsWith(link.href));
          return (
            <Link 
              key={link.href} 
              href={link.href}
              className={`
                flex flex-col items-center justify-center w-full h-full gap-1 text-[10px] uppercase font-medium tracking-wider
                ${active 
                  ? "text-primary" 
                  : "text-muted-foreground hover:text-foreground"
                }
              `}
            >
              <Icon size={18} strokeWidth={active ? 2.5 : 2} />
              <span>{link.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
