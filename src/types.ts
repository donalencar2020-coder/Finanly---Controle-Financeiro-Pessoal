export enum TransactionType {
  INCOME = 'income',
  EXPENSE = 'expense'
}

export enum DebtType {
  SINGLE = 'single',
  INSTALLMENT = 'installment'
}

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  login: string;
  email: string;
  passwordHash: string;
  birthDate: string;
  profilePic?: string;
  connectedBanks?: string[]; // Pluggy Item IDs
}

export interface Transaction {
  id: string;
  userId: string;
  description: string;
  category: string;
  amount: number;
  date: string;
  type: TransactionType;
  isPaid: boolean;
  dueDate?: string;
  debtId?: string; // Reference if it's part of a debt
}

export interface Goal {
  id: string;
  userId: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string;
}

export interface Debt {
  id: string;
  userId: string;
  description: string;
  category: string;
  totalAmount: number;
  type: DebtType;
  installments: number;
  startDate: string;
  paidInstallments: number;
}

export interface AppData {
  users: User[];
  transactions: Transaction[];
  goals: Goal[];
  debts: Debt[];
}
