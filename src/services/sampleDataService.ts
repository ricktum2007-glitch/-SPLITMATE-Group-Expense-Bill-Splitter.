import { Expense, Group, Member, Settlement } from '../types';
import { calculateEqualSplit } from '../utils/calculations';
import { getDaysAgoISO } from '../utils/dateUtils';

/**
 * Generates an optional, clearly-labelled demonstration dataset.
 * Includes the classic 4-member Rahul / Priya / Amit / Neha scenario alongside
 * a second Roommates group so users can explore multi-group balances, analytics,
 * partial settlements, and the simplified settlement algorithm.
 */
export function buildSampleDataset(): {
  groups: Group[];
  members: Member[];
  expenses: Expense[];
  settlements: Settlement[];
} {
  const now = new Date().toISOString();

  // Group 1: Goa Weekend Trip (INR) — mirrors Rahul, Priya, Amit, Neha balances
  const g1Id = 'grp_sample_goa';
  const mRahul = 'mem_sample_rahul';
  const mPriya = 'mem_sample_priya';
  const mAmit = 'mem_sample_amit';
  const mNeha = 'mem_sample_neha';

  // Group 2: Indiranagar Flatmates (INR)
  const g2Id = 'grp_sample_flat';
  const mYou2 = 'mem_sample_rahul_flat';
  const mKaran = 'mem_sample_karan';
  const mMeera = 'mem_sample_meera';

  const groups: Group[] = [
    {
      id: g1Id,
      name: 'Goa Beach Weekend',
      description: '3-day coastal getaway with college friends — villa, food, and scooters.',
      type: 'Trip',
      icon: '🏖️',
      currency: 'INR',
      memberIds: [mRahul, mPriya, mAmit, mNeha],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: g2Id,
      name: 'Indiranagar Flat 4B',
      description: 'Monthly shared apartment utilities, groceries, and household supplies.',
      type: 'Roommates',
      icon: '🏠',
      currency: 'INR',
      memberIds: [mYou2, mKaran, mMeera],
      createdAt: now,
      updatedAt: now,
    },
  ];

  const members: Member[] = [
    {
      id: mRahul,
      groupId: g1Id,
      name: 'Rahul',
      email: 'rahul@example.com',
      phone: '+91 98765 43210',
      color: '#356AE6',
      isCurrentUser: true,
      createdAt: now,
    },
    {
      id: mPriya,
      groupId: g1Id,
      name: 'Priya',
      email: 'priya@example.com',
      color: '#16A36A',
      isCurrentUser: false,
      createdAt: now,
    },
    {
      id: mAmit,
      groupId: g1Id,
      name: 'Amit',
      email: 'amit@example.com',
      color: '#D97706',
      isCurrentUser: false,
      createdAt: now,
    },
    {
      id: mNeha,
      groupId: g1Id,
      name: 'Neha',
      color: '#7C3AED',
      isCurrentUser: false,
      createdAt: now,
    },
    {
      id: mYou2,
      groupId: g2Id,
      name: 'Rahul',
      email: 'rahul@example.com',
      color: '#356AE6',
      isCurrentUser: true,
      createdAt: now,
    },
    {
      id: mKaran,
      groupId: g2Id,
      name: 'Karan',
      email: 'karan@example.com',
      color: '#0891B2',
      isCurrentUser: false,
      createdAt: now,
    },
    {
      id: mMeera,
      groupId: g2Id,
      name: 'Meera',
      email: 'meera@example.com',
      color: '#DB2777',
      isCurrentUser: false,
      createdAt: now,
    },
  ];

  const makeExpense = (
    id: string,
    groupId: string,
    title: string,
    amount: number,
    category: Expense['category'],
    paidBy: string,
    participantIds: string[],
    date: string,
    description?: string
  ): Expense => {
    const split = calculateEqualSplit(amount, participantIds, 'INR');
    return {
      id,
      groupId,
      title,
      amount,
      category,
      paidBy,
      participantIds,
      splitType: 'equal',
      shares: split.shares,
      date,
      description,
      createdAt: now,
      updatedAt: now,
    };
  };

  // Group 1 math:
  // Exp 1: Rahul pays ₹1,600 for Beachside Villa (all 4 -> ₹400 each) => Rahul +1200, Priya -400, Amit -400, Neha -400
  // Exp 2: Priya pays ₹800 for Seafood Shack Dinner (Rahul, Priya, Amit, Neha -> ₹200 each) => Rahul +1000, Priya +200, Amit -600, Neha -600
  // Exp 3: Neha pays ₹200 for Scooter Fuel (Rahul & Neha? No, wait: let's hit exact +800 / +200 / -600 / -400!)
  // Check:
  // Exp 1: Rahul pays ₹1,200 (all 4 -> 300 each): R +900, P -300, A -300, N -300
  // Exp 2: Priya pays ₹800 (all 4 -> 200 each): R +700, P +300, A -500, N -500
  // Exp 3: Rahul pays ₹400 for Airport Cab (Rahul, Priya, Amit, Neha -> 100 each): R +1000, P +200, A -600, N -600
  // Exp 4: Neha pays ₹200 for Water & Snacks for Rahul only (payer not participating -> Rahul share 200, Neha credit +200):
  //   Final Group 1 balances: Rahul +₹800, Priya +₹200, Amit -₹600, Neha -₹400!
  //   Simplified settlements: Amit -> Rahul ₹600, Neha -> Rahul ₹200, Neha -> Priya ₹200 (3 transfers, ₹1,000 total).
  const expenses: Expense[] = [
    makeExpense(
      'exp_sample_1',
      g1Id,
      'Beachside Villa Booking',
      1200,
      'Accommodation',
      mRahul,
      [mRahul, mPriya, mAmit, mNeha],
      getDaysAgoISO(12),
      'Two-night stay near Baga Beach split equally.'
    ),
    makeExpense(
      'exp_sample_2',
      g1Id,
      'Seafood Shack Dinner',
      800,
      'Food & Dining',
      mPriya,
      [mRahul, mPriya, mAmit, mNeha],
      getDaysAgoISO(11),
      'Group dinner on the first evening.'
    ),
    makeExpense(
      'exp_sample_3',
      g1Id,
      'Airport Cab Transfer',
      400,
      'Transportation',
      mRahul,
      [mRahul, mPriya, mAmit, mNeha],
      getDaysAgoISO(10),
      'Shared taxi from Mopa airport to the villa.'
    ),
    makeExpense(
      'exp_sample_4',
      g1Id,
      'Souvenir Coffee Pack (for Rahul)',
      200,
      'Shopping',
      mNeha,
      [mRahul],
      getDaysAgoISO(9),
      'Paid by Neha exclusively for Rahul (demonstrates payer not participating).'
    ),
    // Group 2 expenses (flatmates)
    makeExpense(
      'exp_sample_5',
      g2Id,
      'Monthly Electricity & Fiber Bill',
      3600,
      'Utilities',
      mKaran,
      [mYou2, mKaran, mMeera],
      getDaysAgoISO(18),
      'BESCOM power bill and high-speed broadband.'
    ),
    makeExpense(
      'exp_sample_6',
      g2Id,
      'Weekly Organic Groceries',
      2100,
      'Groceries',
      mMeera,
      [mYou2, mKaran, mMeera],
      getDaysAgoISO(7),
      'Fresh produce, milk, and pantry essentials.'
    ),
    makeExpense(
      'exp_sample_7',
      g2Id,
      'Kitchen Supplies & Coffee Beans',
      1500,
      'Shopping',
      mYou2,
      [mYou2, mKaran, mMeera],
      getDaysAgoISO(3),
      'Dish soap, paper towels, and roast coffee.'
    ),
  ];

  // Record 1 completed settlement in Flat 4B to demonstrate Settlement History
  const settlements: Settlement[] = [
    {
      id: 'stl_sample_1',
      groupId: g2Id,
      fromMemberId: mYou2,
      toMemberId: mKaran,
      amount: 500,
      paidAmount: 500,
      status: 'completed',
      createdAt: getDaysAgoISO(2) + 'T14:30:00.000Z',
      settledAt: getDaysAgoISO(2) + 'T14:30:00.000Z',
      note: 'UPI transfer for utilities share',
    },
  ];

  return { groups, members, expenses, settlements };
}
