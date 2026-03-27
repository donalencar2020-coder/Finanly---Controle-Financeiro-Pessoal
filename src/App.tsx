import React, { useState, useEffect, useMemo } from 'react';
import { 
  LayoutDashboard, 
  ArrowUpCircle, 
  ArrowDownCircle, 
  Target, 
  CreditCard, 
  History, 
  Settings, 
  Plus, 
  LogOut, 
  Moon, 
  Sun, 
  User as UserIcon,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Clock,
  Trash2,
  Edit2,
  Filter,
  X,
  Camera,
  Search,
  Download,
  TrendingUp,
  TrendingDown,
  Home,
  Zap,
  Barcode,
  Repeat,
  Utensils,
  Car,
  Gamepad2,
  Activity,
  BookOpen,
  Tag
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { storage } from './storage';
import { User, Transaction, TransactionType, Goal, Debt, DebtType } from './types';

// --- Components ---

interface CardProps {
  children: React.ReactNode;
  className?: string;
  key?: string | number;
}

const Card = ({ children, className = "" }: CardProps) => (
  <div className={`card p-5 ${className}`}>
    {children}
  </div>
);

const Button = ({ 
  children, 
  onClick, 
  variant = 'primary', 
  className = "",
  type = "button",
  disabled = false
}: any) => {
  const variants = {
    primary: 'bg-primary text-white hover:bg-primary-dark shadow-sm',
    secondary: 'bg-secondary text-white hover:bg-secondary/90 shadow-sm',
    danger: 'bg-red-500 text-white hover:bg-red-600 shadow-sm',
    success: 'bg-emerald-500 text-white hover:bg-emerald-600 shadow-sm',
    ghost: 'bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'
  };

  return (
    <motion.button
      whileTap={{ scale: 0.98 }}
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`px-6 py-3 rounded-lg font-bold transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${className}`}
    >
      {children}
    </motion.button>
  );
};

const Input = ({ label, ...props }: any) => (
  <div className="flex flex-col gap-1.5 w-full">
    {label && <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider ml-1">{label}</label>}
    <input 
      {...props}
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-3 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all w-full text-sm placeholder:text-slate-400"
    />
  </div>
);

const Select = ({ label, options, ...props }: any) => (
  <div className="flex flex-col gap-1.5 w-full">
    {label && <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider ml-1">{label}</label>}
    <select 
      {...props}
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-3 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all w-full appearance-none text-sm"
    >
      {options.map((opt: any) => (
        <option key={opt.value} value={opt.value} className="bg-white dark:bg-slate-900">{opt.label}</option>
      ))}
    </select>
  </div>
);

const Modal = ({ isOpen, onClose, title, children }: any) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-white dark:bg-slate-900 rounded-xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200/50 dark:border-slate-800/50"
      >
        <div className="px-6 pt-6 pb-4 flex justify-between items-center border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors text-slate-400">
            <X size={20} />
          </button>
        </div>
        <div className="px-6 pb-6 pt-4 max-h-[75vh] overflow-y-auto no-scrollbar">
          {children}
        </div>
      </motion.div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<'dashboard' | 'movements' | 'history' | 'goals' | 'debts' | 'settings'>('dashboard');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isAuthMode, setIsAuthMode] = useState<'login' | 'signup'>('login');
  
  // Data States
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [debts, setDebts] = useState<Debt[]>([]);
  
  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'income' | 'expense' | 'goal' | 'debt' | null>(null);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);

  // Load Pluggy Connect script
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://cdn.pluggy.ai/connect-widget/v2/sdk.js';
    script.async = true;
    document.body.appendChild(script);
    return () => {
      document.body.removeChild(script);
    };
  }, []);

  const syncBankData = async (itemId: string) => {
    if (!user) return;
    setIsSyncing(true);
    try {
      // 1. Fetch accounts
      const accountsRes = await fetch(`/api/pluggy/accounts/${itemId}`);
      const accounts = await accountsRes.json();
      
      if (accounts.results) {
        // Get latest transactions from storage to check for duplicates correctly
        const currentTransactions = storage.getTransactions(user.id);
        const existingIds = new Set(currentTransactions.map(t => t.id));

        for (const account of accounts.results) {
          // 2. Fetch transactions for each account
          const transactionsRes = await fetch(`/api/pluggy/transactions/${account.id}`);
          const bankTransactions = await transactionsRes.json();
          
          if (bankTransactions.results) {
            bankTransactions.results.forEach((bt: any) => {
              const transactionId = `bank-${bt.id}`;
              
              // Check if already exists to avoid duplicates
              if (!existingIds.has(transactionId)) {
                // Map Pluggy transaction to our app's Transaction type
                const newTransaction: Transaction = {
                  id: transactionId,
                  userId: user.id,
                  description: bt.description,
                  category: bt.category || 'Outros',
                  amount: Math.abs(bt.amount),
                  date: bt.date,
                  type: bt.amount > 0 ? TransactionType.INCOME : TransactionType.EXPENSE,
                  isPaid: true,
                };
                
                storage.addTransaction(newTransaction);
                existingIds.add(transactionId); // Update local set to prevent duplicates in same loop
              }
            });
          }
        }
        setTransactions(storage.getTransactions(user.id));
      }
    } catch (error) {
      console.error("Error syncing bank data:", error);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleConnectBank = async () => {
    if (isConnecting) return;
    
    try {
      setIsConnecting(true);
      console.log("Iniciando conexão bancária...");
      
      // @ts-ignore
      const PluggyConnectClass = window.PluggyConnect;
      
      if (!PluggyConnectClass) {
        console.error("PluggyConnect SDK não encontrado no window");
        alert("O serviço de conexão bancária ainda está carregando. Por favor, aguarde 5 segundos e tente novamente.");
        setIsConnecting(false);
        return;
      }

      console.log("Buscando token de conexão...");
      const res = await fetch('/api/pluggy/connect-token');
      const data = await res.json();
      
      if (data.error) {
        console.error("Erro na API de token:", data.error);
        throw new Error(data.error);
      }

      const { accessToken } = data;
      console.log("Token recebido, inicializando widget...");

      // @ts-ignore
      const pluggyConnect = new PluggyConnectClass({
        connectToken: accessToken,
        includeSandbox: true,
        onSuccess: (itemData: any) => {
          console.log('Success!', itemData);
          const itemId = itemData.item.id;
          
          if (user) {
            const updatedUser = { 
              ...user, 
              connectedBanks: [...(user.connectedBanks || []), itemId] 
            };
            setUser(updatedUser);
            storage.updateUser(updatedUser);
            localStorage.setItem('finanly_current_user', JSON.stringify(updatedUser));
            syncBankData(itemId);
          }
          setIsConnecting(false);
        },
        onError: (error: any) => {
          console.error('Error!', error);
          alert("Ocorreu um erro na conexão com o banco. Tente novamente.");
          setIsConnecting(false);
        },
        onClose: () => {
          setIsConnecting(false);
        }
      });

      if (typeof pluggyConnect.init === 'function') {
        pluggyConnect.init();
      } else if (typeof pluggyConnect.open === 'function') {
        pluggyConnect.open();
      } else {
        throw new Error("Não foi possível encontrar o método de inicialização do widget.");
      }
      
    } catch (error: any) {
      console.error("Error opening Pluggy Connect:", error);
      setIsConnecting(false);
      if (error.message.includes("Pluggy credentials not configured")) {
        alert("Configuração Pendente: Você precisa adicionar as chaves PLUGGY_CLIENT_ID e PLUGGY_CLIENT_SECRET nas configurações do AI Studio (Segredos) e clicar em 'Aplicar alterações'.");
      } else {
        alert("Erro ao conectar com o banco: " + (error.message || "Verifique sua conexão."));
      }
    }
  };

  // History Filter States
  const [historySearch, setHistorySearch] = useState('');
  const [historyStartDate, setHistoryStartDate] = useState('');
  const [historyEndDate, setHistoryEndDate] = useState('');

  // Helper for category icons
  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'Salário': return <TrendingUp size={20} />;
      case 'Investimento': return <TrendingUp size={20} />;
      case 'Moradia': return <Home size={20} />;
      case 'Alimentação': return <Utensils size={20} />;
      case 'Transporte': return <Car size={20} />;
      case 'Lazer': return <Gamepad2 size={20} />;
      case 'Saúde': return <Activity size={20} />;
      case 'Educação': return <BookOpen size={20} />;
      default: return <Tag size={20} />;
    }
  };

  // Auth Logic
  useEffect(() => {
    const loggedInUser = localStorage.getItem('finanly_current_user');
    if (loggedInUser) {
      setUser(JSON.parse(loggedInUser));
    }
    
    const savedTheme = localStorage.getItem('finanly_theme');
    if (savedTheme === 'dark') {
      setIsDarkMode(true);
      document.body.classList.add('dark');
    }
  }, []);

  useEffect(() => {
    if (user) {
      setTransactions(storage.getTransactions(user.id));
      setGoals(storage.getGoals(user.id));
      setDebts(storage.getDebts(user.id));
    }
  }, [user]);

  const toggleTheme = () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    if (newMode) {
      document.body.classList.add('dark');
      localStorage.setItem('finanly_theme', 'dark');
    } else {
      document.body.classList.remove('dark');
      localStorage.setItem('finanly_theme', 'light');
    }
  };

  const handleLogin = (e: any) => {
    e.preventDefault();
    const login = e.target.login.value;
    const password = e.target.password.value;
    
    const users = storage.getUsers();
    const foundUser = users.find(u => (u.login === login || u.email === login) && u.passwordHash === password);
    
    if (foundUser) {
      setUser(foundUser);
      localStorage.setItem('finanly_current_user', JSON.stringify(foundUser));
    } else {
      alert('Login ou senha incorretos');
    }
  };

  const handleSignup = (e: any) => {
    e.preventDefault();
    const newUser: User = {
      id: Math.random().toString(36).substr(2, 9),
      firstName: e.target.firstName.value,
      lastName: e.target.lastName.value,
      login: e.target.login.value,
      email: e.target.email.value,
      passwordHash: e.target.password.value,
      birthDate: e.target.birthDate.value,
      profilePic: profilePicPreview
    };
    
    storage.addUser(newUser);
    setUser(newUser);
    localStorage.setItem('finanly_current_user', JSON.stringify(newUser));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('finanly_current_user');
  };

  const [profilePicPreview, setProfilePicPreview] = useState<string | undefined>(undefined);
  const handleFileChange = (e: any) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setProfilePicPreview(base64);
        if (user) {
          const updatedUser = { ...user, profilePic: base64 };
          setUser(updatedUser);
          storage.updateUser(updatedUser);
          localStorage.setItem('finanly_current_user', JSON.stringify(updatedUser));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // --- Calculations ---
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();

  const monthTransactions = useMemo(() => {
    return transactions.filter(t => {
      const d = new Date(t.date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });
  }, [transactions, currentMonth, currentYear]);

  const stats = useMemo(() => {
    const income = monthTransactions
      .filter(t => t.type === TransactionType.INCOME)
      .reduce((acc, t) => acc + t.amount, 0);
    
    const expenses = monthTransactions
      .filter(t => t.type === TransactionType.EXPENSE)
      .reduce((acc, t) => acc + t.amount, 0);
    
    const paidExpenses = monthTransactions
      .filter(t => t.type === TransactionType.EXPENSE && t.isPaid)
      .reduce((acc, t) => acc + t.amount, 0);

    const goalReserve = goals.reduce((acc, g) => {
      const monthsLeft = Math.max(1, (new Date(g.targetDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24 * 30));
      return acc + (g.targetAmount - g.currentAmount) / monthsLeft;
    }, 0);

    const activeDebts = debts.reduce((acc, d) => {
      if (d.type === DebtType.SINGLE) return acc + d.totalAmount;
      return acc + (d.totalAmount / d.installments);
    }, 0);

    return {
      income,
      expenses,
      paidExpenses,
      balance: income - expenses,
      projectedBalance: income - expenses - goalReserve,
      goalReserve,
      activeDebts
    };
  }, [monthTransactions, goals, debts]);

  const filteredHistory = useMemo(() => {
    return transactions.filter(t => {
      const matchesSearch = t.description.toLowerCase().includes(historySearch.toLowerCase());
      const tDate = new Date(t.date);
      const start = historyStartDate ? new Date(historyStartDate) : null;
      const end = historyEndDate ? new Date(historyEndDate) : null;
      
      const matchesStart = !start || tDate >= start;
      const matchesEnd = !end || tDate <= end;
      
      return matchesSearch && matchesStart && matchesEnd;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions, historySearch, historyStartDate, historyEndDate]);

  const recentTransactions = useMemo(() => {
    return [...transactions]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5);
  }, [transactions]);

  // --- CRUD Handlers ---
  const saveTransaction = (e: any) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const newTransaction: Transaction = {
      id: editingItem?.id || Math.random().toString(36).substr(2, 9),
      userId: user!.id,
      description: formData.get('description') as string,
      category: formData.get('category') as string,
      amount: parseFloat(formData.get('amount') as string),
      date: formData.get('date') as string,
      type: modalType === 'income' ? TransactionType.INCOME : TransactionType.EXPENSE,
      isPaid: modalType === 'income' ? true : formData.get('isPaid') === 'on',
      dueDate: formData.get('dueDate') as string || undefined
    };

    if (editingItem) {
      storage.updateTransaction(newTransaction);
    } else {
      storage.addTransaction(newTransaction);
    }
    
    setTransactions(storage.getTransactions(user!.id));
    setIsModalOpen(false);
    setEditingItem(null);
  };

  const saveGoal = (e: any) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const newGoal: Goal = {
      id: editingItem?.id || Math.random().toString(36).substr(2, 9),
      userId: user!.id,
      title: formData.get('title') as string,
      targetAmount: parseFloat(formData.get('targetAmount') as string),
      currentAmount: parseFloat(formData.get('currentAmount') as string) || 0,
      targetDate: formData.get('targetDate') as string
    };

    if (editingItem) {
      storage.updateGoal(newGoal);
    } else {
      storage.addGoal(newGoal);
    }

    setGoals(storage.getGoals(user!.id));
    setIsModalOpen(false);
    setEditingItem(null);
  };

  const saveDebt = (e: any) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const type = formData.get('type') as DebtType;
    const installments = parseInt(formData.get('installments') as string) || 1;
    const totalAmount = parseFloat(formData.get('totalAmount') as string);
    
    const newDebt: Debt = {
      id: editingItem?.id || Math.random().toString(36).substr(2, 9),
      userId: user!.id,
      description: formData.get('description') as string,
      category: formData.get('category') as string,
      totalAmount,
      type,
      installments,
      startDate: formData.get('startDate') as string,
      paidInstallments: 0
    };

    if (editingItem) {
      storage.updateDebt(newDebt);
    } else {
      storage.addDebt(newDebt);
      
      // Auto-generate transactions for installments
      if (type === DebtType.INSTALLMENT) {
        const installmentAmount = totalAmount / installments;
        const startDate = new Date(newDebt.startDate);
        for (let i = 0; i < installments; i++) {
          const dueDate = new Date(startDate);
          dueDate.setMonth(startDate.getMonth() + i);
          storage.addTransaction({
            id: Math.random().toString(36).substr(2, 9),
            userId: user!.id,
            description: `${newDebt.description} (${i + 1}/${installments})`,
            category: newDebt.category,
            amount: installmentAmount,
            date: dueDate.toISOString().split('T')[0],
            type: TransactionType.EXPENSE,
            isPaid: false,
            dueDate: dueDate.toISOString().split('T')[0],
            debtId: newDebt.id
          });
        }
      } else {
        storage.addTransaction({
          id: Math.random().toString(36).substr(2, 9),
          userId: user!.id,
          description: newDebt.description,
          category: newDebt.category,
          amount: totalAmount,
          date: newDebt.startDate,
          type: TransactionType.EXPENSE,
          isPaid: false,
          dueDate: newDebt.startDate,
          debtId: newDebt.id
        });
      }
    }

    setDebts(storage.getDebts(user!.id));
    setTransactions(storage.getTransactions(user!.id));
    setIsModalOpen(false);
    setEditingItem(null);
  };

  const deleteItem = (id: string, type: 'transaction' | 'goal' | 'debt') => {
    if (confirm('Tem certeza que deseja excluir?')) {
      if (type === 'transaction') storage.deleteTransaction(id);
      if (type === 'goal') storage.deleteGoal(id);
      if (type === 'debt') storage.deleteDebt(id);
      
      setTransactions(storage.getTransactions(user!.id));
      setGoals(storage.getGoals(user!.id));
      setDebts(storage.getDebts(user!.id));
    }
  };

  const togglePaid = (t: Transaction) => {
    const updated = { ...t, isPaid: !t.isPaid };
    storage.updateTransaction(updated);
    setTransactions(storage.getTransactions(user!.id));
  };

  // --- Auth View ---
  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-slate-50 dark:bg-slate-950">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <div className="flex flex-col items-center mb-12">
            <div className="w-24 h-24 itau-gradient rounded-[2rem] flex items-center justify-center shadow-2xl shadow-primary/30 mb-8 transform -rotate-6">
              <div className="bg-white/20 w-16 h-16 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                <CreditCard className="text-white" size={36} />
              </div>
            </div>
            <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter italic">Itaú <span className="text-primary not-italic font-light">Uniclass</span></h1>
            <p className="text-slate-500 dark:text-slate-400 mt-3 font-semibold text-sm uppercase tracking-[0.2em]">Sua conta, seu estilo</p>
          </div>
          
          <div className="flex flex-col gap-8 bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] shadow-xl border border-slate-100 dark:border-slate-800">
            <div className="flex bg-slate-100 dark:bg-slate-800 p-1.5 rounded-[2rem]">
              <button 
                onClick={() => setIsAuthMode('login')}
                className={`flex-1 py-3 rounded-[1.5rem] font-bold text-sm transition-all ${isAuthMode === 'login' ? 'bg-white dark:bg-slate-700 text-primary shadow-md' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
              >
                ACESSAR
              </button>
              <button 
                onClick={() => setIsAuthMode('signup')}
                className={`flex-1 py-3 rounded-[1.5rem] font-bold text-sm transition-all ${isAuthMode === 'signup' ? 'bg-white dark:bg-slate-700 text-primary shadow-md' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
              >
                ABRIR CONTA
              </button>
            </div>

            {isAuthMode === 'login' ? (
              <form onSubmit={handleLogin} className="flex flex-col gap-6">
                <Input name="login" label="CPF ou Usuário" placeholder="000.000.000-00" required />
                <Input name="password" label="Senha Eletrônica" type="password" placeholder="••••••••" required />
                <Button type="submit" className="h-14 text-base font-bold mt-4 rounded-2xl">ENTRAR</Button>
                <button type="button" className="text-xs font-bold text-primary hover:underline self-center tracking-wider uppercase">Esqueci minha senha</button>
              </form>
            ) : (
              <form onSubmit={handleSignup} className="flex flex-col gap-6">
                <div className="flex justify-center mb-2">
                  <label className="relative cursor-pointer group">
                    <div className="w-24 h-24 rounded-[2rem] bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-primary transition-colors">
                      {profilePicPreview ? (
                        <img src={profilePicPreview} className="w-full h-full object-cover" />
                      ) : (
                        <Camera className="text-slate-400" size={32} />
                      )}
                    </div>
                    <input type="file" className="hidden" onChange={handleFileChange} accept="image/*" />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Input name="firstName" label="Nome" placeholder="João" required />
                  <Input name="lastName" label="Sobrenome" placeholder="Silva" required />
                </div>
                <Input name="login" label="Usuário" placeholder="joaosilva" required />
                <Input name="email" label="Email" type="email" placeholder="joao@exemplo.com" required />
                <Input name="password" label="Senha" type="password" placeholder="••••••••" required />
                <Input name="birthDate" label="Nascimento" type="date" required />
                <Button type="submit" className="h-14 text-base font-bold mt-4 rounded-2xl">CRIAR MINHA CONTA</Button>
              </form>
            )}
          </div>
          
          <p className="text-center mt-12 text-[10px] text-slate-400 dark:text-slate-600 font-bold uppercase tracking-widest">
            Segurança Itaú Uniclass • 2026
          </p>
        </motion.div>
      </div>
    );
  }

  // --- Main Layout ---
  return (
    <div className="min-h-screen pb-24 bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
      {/* Header */}
      <header className="px-6 py-5 uniclass-gradient flex justify-between items-center sticky top-0 z-40 shadow-lg shadow-primary/10">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center overflow-hidden border border-white/20 shadow-inner">
            {user.profilePic ? (
              <img src={user.profilePic} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <div className="bg-white/20 w-full h-full flex items-center justify-center text-white font-black text-xl italic">
                {user.firstName[0]}
              </div>
            )}
          </div>
          <div>
            <p className="text-[9px] font-black text-white/60 uppercase tracking-[0.2em] mb-0.5">Uniclass</p>
            <h2 className="text-lg font-black text-white leading-none tracking-tight italic">{user.firstName}</h2>
          </div>
        </div>
        <div className="flex gap-1.5">
          <button onClick={toggleTheme} className="w-10 h-10 rounded-xl flex items-center justify-center text-white/80 hover:bg-white/10 transition-all active:scale-90">
            {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <button onClick={handleLogout} className="w-10 h-10 rounded-xl flex items-center justify-center text-white/80 hover:bg-white/10 transition-all active:scale-90">
            <LogOut size={20} />
          </button>
        </div>
      </header>

      {/* Content */}
      <main className="px-6 max-w-2xl mx-auto">
        <AnimatePresence mode="wait">
          {view === 'dashboard' && (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col gap-10"
            >
              {/* Balance Card */}
              <section>
                <Card className="p-0 overflow-hidden border-none shadow-md">
                  <div className="uniclass-gradient p-6 text-white">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-widest opacity-80 mb-1">Saldo em conta</p>
                        <h1 className="text-3xl font-bold tracking-tight">
                          <span className="text-lg font-medium opacity-70 mr-1">R$</span>
                          {stats.projectedBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </h1>
                      </div>
                      <button className="p-2 bg-white/10 rounded-lg hover:bg-white/20 transition-colors">
                        <ChevronRight size={20} />
                      </button>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] font-bold bg-white/10 w-fit px-3 py-1 rounded-full">
                      <TrendingUp size={14} />
                      <span>Seu dinheiro rendeu R$ 12,50 hoje</span>
                    </div>
                  </div>
                  <div className="bg-white dark:bg-slate-900 p-4 flex justify-between items-center border-t border-slate-100 dark:border-slate-800">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Ver extrato completo</span>
                    <ChevronRight size={16} className="text-primary" />
                  </div>
                </Card>
              </section>

              {/* Bank Connection (Open Finance) */}
              <section>
                <Card className="p-5 bg-white dark:bg-slate-900 border-none shadow-sm rounded-2xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16 blur-2xl" />
                  
                  <div className="flex flex-col gap-4 relative z-10">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-inner">
                          <Activity size={24} className={isSyncing ? 'animate-spin' : ''} />
                        </div>
                        <div>
                          <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider italic">Finanças Abertas</h3>
                          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-tight">
                            {user.connectedBanks?.length 
                              ? `${user.connectedBanks.length} banco(s) sincronizado(s)` 
                              : 'Conecte suas contas reais do Itaú, BB, etc.'}
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex gap-2">
                        {user.connectedBanks?.length ? (
                          <Button 
                            onClick={() => user.connectedBanks?.forEach(syncBankData)} 
                            className="!px-4 !py-2 text-[10px] font-black uppercase tracking-widest rounded-xl shadow-md shadow-primary/20"
                            disabled={isSyncing}
                          >
                            {isSyncing ? 'Sincronizando...' : 'Sincronizar'}
                          </Button>
                        ) : (
                          <Button 
                            onClick={handleConnectBank} 
                            className="!px-6 !py-2 text-[10px] font-black uppercase tracking-widest rounded-xl shadow-md shadow-primary/20"
                            disabled={isSyncing || isConnecting}
                          >
                            {isConnecting ? 'Carregando...' : 'Conectar Agora'}
                          </Button>
                        )}
                      </div>
                    </div>

                    {!user.connectedBanks?.length && (
                      <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
                        <p className="text-[10px] text-slate-600 dark:text-slate-400 font-medium leading-relaxed">
                          <span className="text-primary font-bold">Dica:</span> Use o banco <span className="font-bold">"Pluggy (Sandbox)"</span> para testar com dados fictícios agora mesmo.
                        </p>
                      </div>
                    )}
                  </div>
                </Card>
              </section>

              {/* Quick Actions */}
              <section className="grid grid-cols-4 gap-2">
                {[
                  { label: 'Pix', icon: Zap, color: 'bg-primary/10 text-primary', type: 'income' },
                  { label: 'Pagar', icon: Barcode, color: 'bg-primary/10 text-primary', type: 'expense' },
                  { label: 'Transferir', icon: Repeat, color: 'bg-primary/10 text-primary', type: 'goal' },
                  { label: 'Cartões', icon: CreditCard, color: 'bg-primary/10 text-primary', type: 'debt' },
                ].map((action, idx) => (
                  <button 
                    key={idx}
                    onClick={() => {
                      setModalType(action.type as any);
                      setIsModalOpen(true);
                    }}
                    className="flex flex-col items-center gap-2 p-2"
                  >
                    <div className={`w-14 h-14 rounded-full ${action.color} flex items-center justify-center transition-transform active:scale-90`}>
                      <action.icon size={24} />
                    </div>
                    <span className="text-[10px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider text-center leading-tight">{action.label}</span>
                  </button>
                ))}
              </section>

              <div className="flex flex-col gap-6">
                {/* Recent Activity */}
                <section>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">Últimos lançamentos</h3>
                    <button 
                      onClick={() => setView('history')}
                      className="text-[10px] font-bold uppercase tracking-widest text-primary hover:underline"
                    >
                      Ver todos
                    </button>
                  </div>
                  
                  <div className="space-y-1">
                    {recentTransactions.length === 0 ? (
                      <div className="p-8 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-800 text-center">
                        <p className="text-sm font-medium text-slate-400">Sem lançamentos recentes</p>
                      </div>
                    ) : (
                      recentTransactions.map(t => (
                        <div key={t.id} className="p-4 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between active:bg-slate-50 transition-colors">
                          <div className="flex items-center gap-4">
                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                              t.type === TransactionType.INCOME ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
                            }`}>
                              {getCategoryIcon(t.category)}
                            </div>
                            <div>
                              <p className="text-sm font-bold text-slate-900 dark:text-white">{t.description}</p>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium uppercase">{t.category} • {new Date(t.date).toLocaleDateString()}</p>
                            </div>
                          </div>
                          <p className={`text-sm font-bold ${t.type === TransactionType.INCOME ? 'text-emerald-500' : 'text-slate-900 dark:text-white'}`}>
                            {t.type === TransactionType.INCOME ? '+' : '-'} R$ {t.amount.toLocaleString()}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </section>

                {/* Metrics */}
                <section className="grid grid-cols-2 gap-4">
                  <Card className="p-4 flex flex-col gap-3">
                    <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-500/10 rounded-lg flex items-center justify-center text-emerald-500">
                      <ArrowUpCircle size={20} />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Entradas</span>
                      <p className="text-lg font-bold text-emerald-500">R$ {stats.income.toLocaleString()}</p>
                    </div>
                  </Card>

                  <Card className="p-4 flex flex-col gap-3">
                    <div className="w-10 h-10 bg-red-50 dark:bg-red-500/10 rounded-lg flex items-center justify-center text-red-500">
                      <ArrowDownCircle size={20} />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Saídas</span>
                      <p className="text-lg font-bold text-red-500">R$ {stats.expenses.toLocaleString()}</p>
                    </div>
                  </Card>
                </section>
              </div>
            </motion.div>
          )}

          {view === 'movements' && (
            <motion.div 
              key="movements"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col gap-6 pt-8"
            >
              <div className="flex flex-col gap-1">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Nova Transação</h2>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Selecione o tipo de lançamento</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button 
                  onClick={() => { setModalType('income'); setIsModalOpen(true); }}
                  className="flex flex-col items-center gap-3 p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm active:scale-95 transition-transform"
                >
                  <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center">
                    <ArrowUpCircle size={28} />
                  </div>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-widest">Entrada</span>
                </button>
                <button 
                  onClick={() => { setModalType('expense'); setIsModalOpen(true); }}
                  className="flex flex-col items-center gap-3 p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-sm active:scale-95 transition-transform"
                >
                  <div className="w-12 h-12 rounded-full bg-red-50 text-red-500 flex items-center justify-center">
                    <ArrowDownCircle size={28} />
                  </div>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-widest">Saída</span>
                </button>
              </div>

              <div className="flex flex-col gap-4 mt-4">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-widest">Lançamentos Pendentes</h3>
                <div className="flex flex-col gap-2">
                  {transactions.filter(t => !t.isPaid).length === 0 ? (
                    <div className="p-8 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-800 text-center">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Tudo em dia</p>
                    </div>
                  ) : (
                    transactions.filter(t => !t.isPaid).map(t => (
                      <div key={t.id} className="p-4 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl flex items-center justify-between shadow-sm">
                        <div className="flex items-center gap-3">
                          <button 
                            onClick={() => togglePaid(t)}
                            className="w-8 h-8 rounded-lg bg-slate-50 dark:bg-slate-800 flex items-center justify-center border border-slate-200 dark:border-slate-700 text-slate-300 hover:text-emerald-500"
                          >
                            <CheckCircle2 size={16} />
                          </button>
                          <div>
                            <p className="text-sm font-bold text-slate-900 dark:text-white">{t.description}</p>
                            <p className="text-[10px] text-slate-500 font-bold uppercase">Vence em {new Date(t.dueDate || t.date).toLocaleDateString()}</p>
                          </div>
                        </div>
                        <p className="text-sm font-bold text-red-500">R$ {t.amount.toLocaleString()}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {view === 'history' && (
            <motion.div 
              key="history"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col gap-6 pt-8"
            >
              <div className="flex flex-col gap-1">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Extrato</h2>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Histórico de lançamentos</p>
              </div>

              <div className="flex flex-col gap-4">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input 
                    placeholder="Buscar no extrato..."
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg pl-12 pr-4 py-3 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all font-bold text-sm"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  {filteredHistory.length === 0 ? (
                    <div className="p-12 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-800 text-center">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Nenhum lançamento</p>
                    </div>
                  ) : (
                    filteredHistory.map(t => (
                      <div key={t.id} className="p-4 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between active:bg-slate-50 transition-colors">
                        <div className="flex items-center gap-4">
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                            t.type === TransactionType.INCOME ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
                          }`}>
                            {getCategoryIcon(t.category)}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-900 dark:text-white">{t.description}</p>
                            <p className="text-[10px] text-slate-500 font-bold uppercase">{t.category} • {new Date(t.date).toLocaleDateString()}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <p className={`text-sm font-bold ${t.type === TransactionType.INCOME ? 'text-emerald-500' : 'text-slate-900 dark:text-white'}`}>
                            {t.type === TransactionType.INCOME ? '+' : '-'} R$ {t.amount.toLocaleString()}
                          </p>
                          <button 
                            onClick={() => deleteItem(t.id, 'transaction')}
                            className="p-2 text-slate-300 hover:text-red-500 transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {view === 'goals' && (
            <motion.div 
              key="goals"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col gap-6 pt-8"
            >
              <div className="flex items-center justify-between">
                <div className="flex flex-col gap-1">
                  <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Metas</h2>
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Planeje seu futuro</p>
                </div>
                <Button onClick={() => { setModalType('goal'); setIsModalOpen(true); }} className="!px-4 !py-2 !rounded-lg text-xs">
                  <Plus size={18} />
                  Nova Meta
                </Button>
              </div>

              <div className="grid gap-4">
                {goals.length === 0 ? (
                  <div className="p-12 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-800 text-center">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Nenhuma meta</p>
                  </div>
                ) : (
                  goals.map(g => {
                    const progress = (g.currentAmount / g.targetAmount) * 100;
                    const monthsLeft = Math.max(1, (new Date(g.targetDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24 * 30));
                    const monthlyNeeded = (g.targetAmount - g.currentAmount) / monthsLeft;

                    return (
                      <Card key={g.id} className="p-5 group">
                        <div className="flex justify-between items-start mb-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center text-primary">
                              <Target size={20} />
                            </div>
                            <div>
                              <h4 className="text-base font-bold text-slate-900 dark:text-white">{g.title}</h4>
                              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Alvo: R$ {g.targetAmount.toLocaleString()}</p>
                            </div>
                          </div>
                          <div className="flex gap-1">
                            <button onClick={() => { setEditingItem(g); setModalType('goal'); setIsModalOpen(true); }} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-primary transition-colors">
                              <Edit2 size={14} />
                            </button>
                            <button onClick={() => deleteItem(g.id, 'goal')} className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 text-red-400 hover:text-red-500 transition-colors">
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                        
                        <div className="mb-4">
                          <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest mb-2">
                            <span className="text-primary">Progresso</span>
                            <span className="text-slate-500">{progress.toFixed(0)}%</span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: `${progress}%` }}
                              className="h-full bg-primary rounded-full"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                          <div>
                            <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-1">Aporte Mensal</p>
                            <p className="text-base font-bold text-primary">R$ {monthlyNeeded.toLocaleString()}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-1">Tempo Restante</p>
                            <p className="text-base font-bold text-slate-900 dark:text-white">{Math.ceil(monthsLeft)} MESES</p>
                          </div>
                        </div>
                      </Card>
                    );
                  })
                )}
              </div>
            </motion.div>
          )}

          {view === 'debts' && (
            <motion.div 
              key="debts"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col gap-8 pt-8"
            >
              <div className="flex flex-col gap-1">
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Contas</h2>
                <p className="text-sm font-medium text-slate-500">Acompanhe suas dívidas e parcelamentos</p>
              </div>

              <Button onClick={() => { setModalType('debt'); setIsModalOpen(true); }} className="h-20 text-lg shadow-lg shadow-amber-500/20 bg-amber-500 hover:bg-amber-600">
                <Plus size={24} className="mr-2" /> Nova Conta
              </Button>

              <div className="grid gap-6">
                {debts.length === 0 ? (
                  <div className="p-20 rounded-[2.5rem] border-2 border-dashed border-slate-200 dark:border-slate-800 text-center">
                    <p className="text-sm font-medium text-slate-400">Você não tem dívidas pendentes!</p>
                  </div>
                ) : (
                  debts.map(d => (
                    <Card key={d.id} className="p-8 group">
                      <div className="flex justify-between items-start mb-8">
                        <div className="flex items-center gap-4">
                          <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-500/10 flex items-center justify-center text-amber-500">
                            <CreditCard size={28} />
                          </div>
                          <div>
                            <h4 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">{d.description}</h4>
                            <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">{d.category} • {d.type === DebtType.INSTALLMENT ? `${d.installments}X PARCELADO` : 'À VISTA'}</p>
                          </div>
                        </div>
                        <button onClick={() => deleteItem(d.id, 'debt')} className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 text-red-400 hover:text-red-500 transition-colors">
                          <Trash2 size={16} />
                        </button>
                      </div>
                      <div className="flex justify-between items-end pt-6 border-t border-slate-100 dark:border-slate-800">
                        <div>
                          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Total Devido</p>
                          <p className="text-3xl font-bold text-slate-900 dark:text-white">R$ {d.totalAmount.toLocaleString()}</p>
                        </div>
                        {d.type === DebtType.INSTALLMENT && (
                          <div className="text-right">
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Valor da Parcela</p>
                            <p className="text-xl font-bold text-primary">R$ {(d.totalAmount / d.installments).toLocaleString()}</p>
                          </div>
                        )}
                      </div>
                    </Card>
                  ))
                )}
              </div>
            </motion.div>
          )}

          {view === 'settings' && (
            <motion.div 
              key="settings"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col gap-6 pt-8"
            >
              <div className="flex flex-col gap-1">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Perfil</h2>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Configurações da conta</p>
              </div>
              
              <div className="flex flex-col gap-6">
                <Card className="p-6 flex items-center gap-6">
                  <div className="relative group">
                    <div className="w-24 h-24 rounded-xl overflow-hidden bg-slate-50 dark:bg-slate-800 flex items-center justify-center border-2 border-primary/20">
                      {user.profilePic ? (
                        <img src={user.profilePic} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="bg-primary w-full h-full flex items-center justify-center text-white font-bold text-3xl">
                          {user.name[0]}
                        </div>
                      )}
                      <div className="absolute inset-0 bg-primary/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm">
                        <Camera size={24} className="text-white" />
                      </div>
                    </div>
                    <input type="file" className="hidden" onChange={handleFileChange} accept="image/*" />
                  </div>

                  <div className="flex flex-col gap-1">
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white">{user.name}</h3>
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">{user.email}</p>
                    <div className="mt-2 inline-flex items-center gap-1.5 bg-primary/10 text-primary text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider w-fit">
                      Cliente Uniclass
                    </div>
                  </div>
                </Card>

                <div className="space-y-4">
                  <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1">Preferências</h3>
                  <Card className="p-0 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
                    {[
                      { label: 'Dados Pessoais', icon: UserIcon },
                      { label: 'Segurança', icon: AlertCircle },
                      { label: 'Notificações', icon: AlertTriangle },
                      { label: 'Privacidade', icon: Settings },
                    ].map((item, idx) => (
                      <button key={idx} className="w-full p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-lg bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-500 group-hover:text-primary transition-colors">
                            <item.icon size={20} />
                          </div>
                          <span className="text-sm font-bold text-slate-700 dark:text-slate-300">{item.label}</span>
                        </div>
                        <ChevronRight size={18} className="text-slate-300" />
                      </button>
                    ))}
                  </Card>
                </div>

                <Card className="p-6 bg-red-50/50 dark:bg-red-500/5 border-red-100 dark:border-red-500/20">
                  <div className="flex items-center gap-3 mb-4 text-red-600 dark:text-red-400">
                    <AlertTriangle size={20} />
                    <h3 className="text-sm font-bold uppercase tracking-widest">Zona de Perigo</h3>
                  </div>
                  <p className="text-xs text-red-600/70 dark:text-red-400/70 mb-6 leading-relaxed">Esta ação é irreversível e apagará todos os seus dados locais. Tenha certeza antes de prosseguir.</p>
                  <Button variant="danger" className="w-full" onClick={() => { if(confirm('Tem certeza? Isso apagará todos os seus dados.')) { localStorage.clear(); window.location.reload(); } }}>
                    Apagar Todos os Dados
                  </Button>
                </Card>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <nav className="fixed bottom-6 left-6 right-6 z-50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-2xl border border-slate-200/50 dark:border-slate-800/50 rounded-[2.5rem] shadow-2xl shadow-slate-900/10 dark:shadow-black/20">
        <div className="max-w-lg mx-auto flex justify-between items-center px-4 py-2">
          {[
            { id: 'dashboard', icon: Home, label: 'Início' },
            { id: 'movements', icon: Repeat, label: 'Transações' },
            { id: 'history', icon: History, label: 'Extrato' },
            { id: 'goals', icon: Target, label: 'Metas' },
            { id: 'settings', icon: Settings, label: 'Perfil' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setView(item.id as any)}
              className={`flex-1 flex flex-col items-center py-2 transition-all relative ${view === item.id ? 'text-primary' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'}`}
            >
              <div className={`p-2 rounded-2xl transition-all ${view === item.id ? 'bg-primary/10 scale-110' : ''}`}>
                <item.icon size={20} />
              </div>
              <span className={`text-[8px] font-black mt-1 uppercase tracking-widest transition-all ${view === item.id ? 'opacity-100' : 'opacity-0 h-0'}`}>{item.label}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* Modals */}
      <AnimatePresence>
        {isModalOpen && (
          <Modal 
            isOpen={isModalOpen} 
            onClose={() => { setIsModalOpen(false); setEditingItem(null); }}
            title={
              modalType === 'income' ? (editingItem ? 'Editar Receita' : 'Nova Receita') :
              modalType === 'expense' ? (editingItem ? 'Editar Despesa' : 'Nova Despesa') :
              modalType === 'goal' ? (editingItem ? 'Editar Meta' : 'Nova Meta') :
              modalType === 'debt' ? (editingItem ? 'Editar Conta' : 'Nova Conta') : ''
            }
          >
            {(modalType === 'income' || modalType === 'expense') && (
              <form onSubmit={saveTransaction} className="flex flex-col gap-4">
                <Input name="description" label="Descrição" defaultValue={editingItem?.description} required />
                <Input name="category" label="Categoria" defaultValue={editingItem?.category} required />
                <Input name="amount" label="Valor" type="number" step="0.01" defaultValue={editingItem?.amount} required />
                <Input name="date" label="Data" type="date" defaultValue={editingItem?.date || new Date().toISOString().split('T')[0]} required />
                {modalType === 'expense' && (
                  <>
                    <Input name="dueDate" label="Vencimento" type="date" defaultValue={editingItem?.dueDate} />
                    <div className="flex items-center gap-2 px-1">
                      <input type="checkbox" name="isPaid" id="isPaid" defaultChecked={editingItem?.isPaid} className="w-5 h-5 rounded-lg border-none bg-slate-100 dark:bg-slate-800 text-blue-600 focus:ring-blue-500" />
                      <label htmlFor="isPaid" className="text-sm font-medium">Já está pago?</label>
                    </div>
                  </>
                )}
                <Button type="submit" className="mt-4 py-4">{editingItem ? 'Salvar Alterações' : 'Adicionar'}</Button>
              </form>
            )}

            {modalType === 'goal' && (
              <form onSubmit={saveGoal} className="flex flex-col gap-4">
                <Input name="title" label="Nome do Objetivo" defaultValue={editingItem?.title} required />
                <Input name="targetAmount" label="Valor Total" type="number" step="0.01" defaultValue={editingItem?.targetAmount} required />
                <Input name="currentAmount" label="Valor Já Guardado" type="number" step="0.01" defaultValue={editingItem?.currentAmount} />
                <Input name="targetDate" label="Data Alvo" type="date" defaultValue={editingItem?.targetDate} required />
                <Button type="submit" className="mt-4 py-4">{editingItem ? 'Salvar Alterações' : 'Criar Meta'}</Button>
              </form>
            )}

            {modalType === 'debt' && (
              <form onSubmit={saveDebt} className="flex flex-col gap-4">
                <Input name="description" label="Descrição" defaultValue={editingItem?.description} required />
                <Input name="category" label="Categoria" defaultValue={editingItem?.category} required />
                <Input name="totalAmount" label="Valor Total" type="number" step="0.01" defaultValue={editingItem?.totalAmount} required />
                <Select 
                  name="type" 
                  label="Tipo de Conta" 
                  defaultValue={editingItem?.type || DebtType.SINGLE}
                  options={[
                    { value: DebtType.SINGLE, label: 'Avulsa' },
                    { value: DebtType.INSTALLMENT, label: 'Parcelada' }
                  ]} 
                />
                <Input name="installments" label="Quantidade de Parcelas" type="number" defaultValue={editingItem?.installments || 1} />
                <Input name="startDate" label="Data do Primeiro Vencimento" type="date" defaultValue={editingItem?.startDate || new Date().toISOString().split('T')[0]} required />
                <Button type="submit" className="mt-4 py-4">{editingItem ? 'Salvar Alterações' : 'Cadastrar Conta'}</Button>
              </form>
            )}
          </Modal>
        )}
      </AnimatePresence>
    </div>
  );
}
