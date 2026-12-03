import React, { useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  Menu,
  Moon,
  Plus,
  Receipt,
  RotateCcw,
  Settings,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { NavSection } from '../../types';
import { useSplitmate } from '../../hooks/useSplitmate';

interface AppLayoutProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  breadcrumbTitle: string;
  breadcrumbParent?: { label: string; onClick: () => void };
  onOpenNewGroup: () => void;
  onOpenNewExpense: () => void;
  onStartFresh: () => void;
  children: React.ReactNode;
}

interface NavItem {
  id: Exclude<NavSection, 'group-details'>;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'groups', label: 'My Groups', shortLabel: 'Groups', icon: Users },
  { id: 'expenses', label: 'All Expenses', shortLabel: 'Expenses', icon: Receipt },
  { id: 'settlements', label: 'Settlements', shortLabel: 'Settle', icon: ArrowLeftRight },
  { id: 'analytics', label: 'Analytics', shortLabel: 'Charts', icon: BarChart3 },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

export const AppLayout: React.FC<AppLayoutProps> = ({
  activeSection,
  onNavigate,
  breadcrumbTitle,
  breadcrumbParent,
  onOpenNewGroup,
  onOpenNewExpense,
  onStartFresh,
  children,
}) => {
  const { groups, settings, isDemoMode, updateSettings, clearSampleData } =
    useSplitmate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const effectiveNavId =
    activeSection === 'group-details' ? 'groups' : activeSection;

  const toggleTheme = () => {
    updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' });
  };

  const handleNavClick = (id: Exclude<NavSection, 'group-details'>) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-[#F5F7FB] dark:bg-[#0B1120] text-[#1E293B] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-[#14213D] text-white border-r border-slate-800/60 transition-[width] duration-200 sticky top-0 h-screen ${
          sidebarCollapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="flex items-center gap-2.5 text-left min-w-0 focus-visible:outline-2 focus-visible:outline-blue-400 rounded-lg"
          >
            <span className="w-9 h-9 rounded-lg bg-[#356AE6] flex items-center justify-center font-bold text-base tracking-tight text-white shrink-0">
              SM
            </span>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <p className="text-base font-bold tracking-tight text-white leading-tight whitespace-nowrap">
                  SPLITMATE
                </p>
                <p className="text-[11px] text-slate-300/80 leading-tight truncate">
                  Split Fair. Settle Easy.
                </p>
              </div>
            )}
          </button>

          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              aria-label="Collapse sidebar"
              className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = effectiveNavId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#356AE6] text-white'
                    : 'text-slate-300 hover:text-white hover:bg-white/10'
                } ${sidebarCollapsed ? 'justify-center' : ''}`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                {!sidebarCollapsed && <span>{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Bottom Collapse Toggle & Theme Control */}
        <div className="p-3 border-t border-white/10 space-y-1.5 shrink-0">
          {sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              aria-label="Expand sidebar"
              className="w-full flex items-center justify-center p-2.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            title={settings.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap ${
              sidebarCollapsed ? 'justify-center' : ''
            }`}
          >
            {settings.theme === 'dark' ? (
              <Sun className="w-[18px] h-[18px] shrink-0" />
            ) : (
              <Moon className="w-[18px] h-[18px] shrink-0" />
            )}
            {!sidebarCollapsed && (
              <span>{settings.theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
            )}
          </button>
          <button
            type="button"
            onClick={onStartFresh}
            title="Start fresh as a new user"
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap ${
              sidebarCollapsed ? 'justify-center' : ''
            }`}
          >
            <RotateCcw className="w-[18px] h-[18px] shrink-0" />
            {!sidebarCollapsed && <span>Start Fresh</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#14213D]/60 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[82vw] bg-[#14213D] text-white flex flex-col h-full shadow-2xl">
            <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-[#356AE6] flex items-center justify-center font-bold text-sm text-white">
                  SM
                </span>
                <div>
                  <p className="text-sm font-bold text-white leading-tight">SPLITMATE</p>
                  <p className="text-[11px] text-slate-300/80 leading-tight">
                    Split Fair. Settle Easy.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = effectiveNavId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#356AE6] text-white'
                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px] shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-white/10 space-y-1">
              <button
                type="button"
                onClick={toggleTheme}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-white/10"
              >
                {settings.theme === 'dark' ? (
                  <Sun className="w-[18px] h-[18px]" />
                ) : (
                  <Moon className="w-[18px] h-[18px]" />
                )}
                <span>{settings.theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onStartFresh();
                }}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-white/10"
              >
                <RotateCcw className="w-[18px] h-[18px]" />
                <span>Start Fresh</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Wrapper */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="h-14 sm:h-16 sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 min-w-0 text-sm sm:text-base">
              {breadcrumbParent && (
                <>
                  <button
                    type="button"
                    onClick={breadcrumbParent.onClick}
                    className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 font-medium whitespace-nowrap transition-colors"
                  >
                    {breadcrumbParent.label}
                  </button>
                  <span className="text-slate-300 dark:text-slate-700">/</span>
                </>
              )}
              <h1 className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                {breadcrumbTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {groups.length > 0 ? (
              <button
                type="button"
                onClick={onOpenNewExpense}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg bg-[#356AE6] hover:bg-[#2956C4] text-white transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>Add Expense</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenNewGroup}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg bg-[#356AE6] hover:bg-[#2956C4] text-white transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>Create Group</span>
              </button>
            )}
          </div>
        </header>

        {isDemoMode && (
          <div className="bg-[#EAF1FF] dark:bg-blue-950/60 border-b border-blue-200 dark:border-blue-900 px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <span className="text-slate-800 dark:text-slate-200">
              <strong>Temporary Demo Mode</strong> · Sample data is not saved to your browser. Refresh or exit anytime for a fresh workspace.
            </span>
            <button
              type="button"
              onClick={clearSampleData}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              Exit Demo & Start Fresh
            </button>
          </div>
        )}

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Compact Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 grid grid-cols-5"
      >
        {NAV_ITEMS.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const isActive = effectiveNavId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                isActive
                  ? 'text-[#356AE6] dark:text-blue-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
