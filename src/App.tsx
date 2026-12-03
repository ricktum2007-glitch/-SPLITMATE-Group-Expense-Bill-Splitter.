import React, { useState } from 'react';
import { Expense, Group, NavSection } from './types';
import { SplitmateProvider, useSplitmate } from './hooks/useSplitmate';
import { AppLayout } from './components/layout/AppLayout';
import { ConfirmDialog } from './components/common/ConfirmDialog';
import { ToastContainer } from './components/common/ToastContainer';
import { GroupFormModal } from './components/groups/GroupFormModal';
import { ExpenseFormModal } from './components/expenses/ExpenseFormModal';
import { ExpenseDetailModal } from './components/expenses/ExpenseDetailModal';
import { WelcomeSetup } from './components/onboarding/WelcomeSetup';
import { Dashboard } from './pages/Dashboard';
import { Groups } from './pages/Groups';
import { GroupDetails } from './pages/GroupDetails';
import { Expenses } from './pages/Expenses';
import { Settlements } from './pages/Settlements';
import { Analytics } from './pages/Analytics';
import { Settings } from './pages/Settings';

const SplitmateAppShell: React.FC = () => {
  const {
    groups,
    settings,
    isDemoMode,
    deleteExpense,
    startFreshSession,
  } = useSplitmate();

  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [freshConfirmOpen, setFreshConfirmOpen] = useState(false);

  // Shared modals
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<Group | null>(null);

  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [expenseModalGroupId, setExpenseModalGroupId] = useState<string | undefined>(
    undefined
  );
  const [expenseModalLockGroup, setExpenseModalLockGroup] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  const [viewingExpense, setViewingExpense] = useState<Expense | null>(null);
  const [expensePendingDelete, setExpensePendingDelete] = useState<Expense | null>(
    null
  );

  const selectedGroup = selectedGroupId
    ? groups.find((g) => g.id === selectedGroupId) ?? null
    : null;

  const handleOpenGroup = (groupId: string) => {
    setSelectedGroupId(groupId);
    setActiveSection('group-details');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (section: NavSection) => {
    setActiveSection(section);
    if (section !== 'group-details') {
      setSelectedGroupId(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCreateGroupModal = () => {
    setEditingGroup(null);
    setGroupModalOpen(true);
  };

  const openEditGroupModal = (group: Group) => {
    setEditingGroup(group);
    setGroupModalOpen(true);
  };

  const openAddExpenseModal = (groupId?: string, lock = false) => {
    setEditingExpense(null);
    setExpenseModalGroupId(groupId);
    setExpenseModalLockGroup(lock);
    setExpenseModalOpen(true);
  };

  const openEditExpenseModal = (expense: Expense) => {
    setEditingExpense(expense);
    setExpenseModalGroupId(expense.groupId);
    setExpenseModalLockGroup(true);
    setExpenseModalOpen(true);
  };

  const breadcrumbInfo = (() => {
    switch (activeSection) {
      case 'dashboard':
        return { title: 'Dashboard' };
      case 'groups':
        return { title: 'My Groups' };
      case 'group-details':
        return {
          title: selectedGroup ? `${selectedGroup.icon} ${selectedGroup.name}` : 'Group Details',
          parent: {
            label: 'My Groups',
            onClick: () => handleNavigate('groups'),
          },
        };
      case 'expenses':
        return { title: 'All Expenses' };
      case 'settlements':
        return { title: 'Settlements' };
      case 'analytics':
        return { title: 'Analytics' };
      case 'settings':
        return { title: 'Settings' };
    }
  })();

  // Show clean new-user setup screen before entering the workspace
  if (!settings.hasCompletedOnboarding && !isDemoMode && groups.length === 0) {
    return (
      <>
        <WelcomeSetup
          onStartWithFirstGroup={() => {
            setActiveSection('dashboard');
            setSelectedGroupId(null);
            openCreateGroupModal();
          }}
        />
        <ToastContainer />
      </>
    );
  }

  return (
    <>
      <AppLayout
        activeSection={activeSection}
        onNavigate={handleNavigate}
        breadcrumbTitle={breadcrumbInfo.title}
        breadcrumbParent={breadcrumbInfo.parent}
        onOpenNewGroup={openCreateGroupModal}
        onOpenNewExpense={() =>
          openAddExpenseModal(
            activeSection === 'group-details' && selectedGroup
              ? selectedGroup.id
              : undefined,
            activeSection === 'group-details' && Boolean(selectedGroup)
          )
        }
        onStartFresh={() => {
          if (groups.length === 0 && !isDemoMode) {
            startFreshSession();
            setActiveSection('dashboard');
            setSelectedGroupId(null);
          } else {
            setFreshConfirmOpen(true);
          }
        }}
      >
        {activeSection === 'dashboard' && (
          <Dashboard
            onNavigate={handleNavigate}
            onOpenGroup={handleOpenGroup}
            onOpenNewGroup={openCreateGroupModal}
            onOpenExpenseDetail={(exp) => setViewingExpense(exp)}
          />
        )}

        {activeSection === 'groups' && (
          <Groups
            onOpenGroup={handleOpenGroup}
            onCreateGroup={openCreateGroupModal}
            onEditGroup={openEditGroupModal}
          />
        )}

        {activeSection === 'group-details' && selectedGroupId && (
          <GroupDetails
            groupId={selectedGroupId}
            onBack={() => handleNavigate('groups')}
            onEditGroup={openEditGroupModal}
            onAddExpense={(gid) => openAddExpenseModal(gid, true)}
            onEditExpense={openEditExpenseModal}
            onViewExpense={(exp) => setViewingExpense(exp)}
          />
        )}

        {activeSection === 'expenses' && (
          <Expenses
            onAddExpense={() => openAddExpenseModal(undefined, false)}
            onEditExpense={openEditExpenseModal}
            onViewExpense={(exp) => setViewingExpense(exp)}
            onOpenGroup={handleOpenGroup}
            onCreateGroup={openCreateGroupModal}
          />
        )}

        {activeSection === 'settlements' && (
          <Settlements
            onOpenGroup={handleOpenGroup}
            onCreateGroup={openCreateGroupModal}
          />
        )}

        {activeSection === 'analytics' && (
          <Analytics
            onCreateGroup={openCreateGroupModal}
            onAddExpense={() => openAddExpenseModal(undefined, false)}
          />
        )}

        {activeSection === 'settings' && <Settings />}
      </AppLayout>

      {/* Shared Modals */}
      <GroupFormModal
        open={groupModalOpen}
        onClose={() => {
          setGroupModalOpen(false);
          setEditingGroup(null);
        }}
        editingGroup={editingGroup}
        onCreated={(newGroup) => {
          handleOpenGroup(newGroup.id);
        }}
      />

      <ExpenseFormModal
        open={expenseModalOpen}
        onClose={() => {
          setExpenseModalOpen(false);
          setEditingExpense(null);
        }}
        defaultGroupId={expenseModalGroupId}
        lockGroup={expenseModalLockGroup}
        editingExpense={editingExpense}
      />

      <ExpenseDetailModal
        expense={viewingExpense}
        onClose={() => setViewingExpense(null)}
        onEdit={(exp) => openEditExpenseModal(exp)}
        onDelete={(exp) => setExpensePendingDelete(exp)}
      />

      <ConfirmDialog
        open={Boolean(expensePendingDelete)}
        onClose={() => setExpensePendingDelete(null)}
        onConfirm={() => {
          if (expensePendingDelete) deleteExpense(expensePendingDelete.id);
        }}
        title="Delete Expense?"
        message={`Delete "${expensePendingDelete?.title ?? ''}"?`}
        details="All member balances, group totals, charts, and simplified settlement suggestions will be recalculated automatically."
        confirmLabel="Delete Expense"
        variant="danger"
      />

      <ConfirmDialog
        open={freshConfirmOpen}
        onClose={() => setFreshConfirmOpen(false)}
        onConfirm={() => {
          startFreshSession();
          setActiveSection('dashboard');
          setSelectedGroupId(null);
        }}
        title="Start a Fresh Session?"
        message="This will clear all local SPLITMATE groups, expenses, settlements, and settings in this browser and return to the new-user welcome screen."
        details="If you want to keep your current records, export a JSON backup from Settings first."
        confirmLabel="Yes, Start Fresh"
        variant="danger"
      />

      <ToastContainer />
    </>
  );
};

export default function App() {
  return (
    <SplitmateProvider>
      <SplitmateAppShell />
    </SplitmateProvider>
  );
}
