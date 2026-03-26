import { AppData, User, Transaction, Goal, Debt } from './types';

const STORAGE_KEY = 'finanly_data';

const getInitialData = (): AppData => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch (e) {
      console.error('Error parsing local storage data', e);
    }
  }
  return {
    users: [],
    transactions: [],
    goals: [],
    debts: []
  };
};

export const storage = {
  getData: getInitialData,
  
  saveData: (data: AppData) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  },

  getUsers: () => getInitialData().users,
  
  addUser: (user: User) => {
    const data = getInitialData();
    data.users.push(user);
    storage.saveData(data);
  },

  updateUser: (updatedUser: User) => {
    const data = getInitialData();
    data.users = data.users.map(u => u.id === updatedUser.id ? updatedUser : u);
    storage.saveData(data);
  },

  getTransactions: (userId: string) => 
    getInitialData().transactions.filter(t => t.userId === userId),

  addTransaction: (transaction: Transaction) => {
    const data = getInitialData();
    data.transactions.push(transaction);
    storage.saveData(data);
  },

  updateTransaction: (transaction: Transaction) => {
    const data = getInitialData();
    data.transactions = data.transactions.map(t => t.id === transaction.id ? transaction : t);
    storage.saveData(data);
  },

  deleteTransaction: (id: string) => {
    const data = getInitialData();
    data.transactions = data.transactions.filter(t => t.id !== id);
    storage.saveData(data);
  },

  getGoals: (userId: string) => 
    getInitialData().goals.filter(g => g.userId === userId),

  addGoal: (goal: Goal) => {
    const data = getInitialData();
    data.goals.push(goal);
    storage.saveData(data);
  },

  updateGoal: (goal: Goal) => {
    const data = getInitialData();
    data.goals = data.goals.map(g => g.id === goal.id ? goal : g);
    storage.saveData(data);
  },

  deleteGoal: (id: string) => {
    const data = getInitialData();
    data.goals = data.goals.filter(g => g.id !== id);
    storage.saveData(data);
  },

  getDebts: (userId: string) => 
    getInitialData().debts.filter(d => d.userId === userId),

  addDebt: (debt: Debt) => {
    const data = getInitialData();
    data.debts.push(debt);
    storage.saveData(data);
  },

  updateDebt: (debt: Debt) => {
    const data = getInitialData();
    data.debts = data.debts.map(d => d.id === debt.id ? debt : d);
    storage.saveData(data);
  },

  deleteDebt: (id: string) => {
    const data = getInitialData();
    data.debts = data.debts.filter(d => d.id !== id);
    // Also cleanup associated transactions if needed, or keep them as history
    storage.saveData(data);
  }
};
