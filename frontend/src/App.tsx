import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/auth.store';

// Layouts
import AuthLayout from './layouts/AuthLayout';
import DashboardLayout from './layouts/DashboardLayout';

// Auth pages
import LoginPage from './pages/auth/LoginPage';
import SetupAdminPage from './pages/auth/SetupAdminPage';

// Dashboard
import DashboardPage from './pages/dashboard/DashboardPage';

// Products & Inventory
import ProductsPage from './pages/products/ProductsPage';
import ProductFormPage from './pages/products/ProductFormPage';
import CategoriesPage from './pages/products/CategoriesPage';
import StockMovementsPage from './pages/inventory/StockMovementsPage';
import StockAdjustPage from './pages/inventory/StockAdjustPage';

// Kool-Aid
import KoolaidPurchasesPage from './pages/koolaid/KoolaidPurchasesPage';
import KoolaidProductionPage from './pages/koolaid/KoolaidProductionPage';
import KoolaidInventoryPage from './pages/koolaid/KoolaidInventoryPage';

// POS / Sales
import POSPage from './pages/pos/POSPage';
import SalesPage from './pages/sales/SalesPage';
import SaleDetailPage from './pages/sales/SaleDetailPage';

// Customers
import CustomersPage from './pages/customers/CustomersPage';
import CustomerDetailPage from './pages/customers/CustomerDetailPage';

// Suppliers & Purchases
import SuppliersPage from './pages/suppliers/SuppliersPage';
import PurchasesPage from './pages/purchases/PurchasesPage';

// Expenses
import ExpensesPage from './pages/expenses/ExpensesPage';

// Refunds
import RefundsPage from './pages/refunds/RefundsPage';

// Shifts
import ShiftsPage from './pages/shifts/ShiftsPage';

// Reports
import ReportsPage from './pages/reports/ReportsPage';

// Settings
import SettingsPage from './pages/settings/SettingsPage';
import UsersPage from './pages/settings/UsersPage';

// Audit
import AuditPage from './pages/audit/AuditPage';

function RequireAuth({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore(s => s.isAuthenticated);
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />;
}

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const user = useAuthStore(s => s.user);
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'ADMIN') return <Navigate to="/pos" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      {/* Auth routes */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/setup" element={<SetupAdminPage />} />
      </Route>

      {/* Protected routes */}
      <Route element={<RequireAuth><DashboardLayout /></RequireAuth>}>
        {/* Dashboard — admin only */}
        <Route path="/dashboard" element={<RequireAdmin><DashboardPage /></RequireAdmin>} />

        {/* POS — cashiers and admins */}
        <Route path="/pos" element={<POSPage />} />

        {/* Sales */}
        <Route path="/sales" element={<SalesPage />} />
        <Route path="/sales/:id" element={<SaleDetailPage />} />

        {/* Customers */}
        <Route path="/customers" element={<CustomersPage />} />
        <Route path="/customers/:id" element={<CustomerDetailPage />} />

        {/* Refunds */}
        <Route path="/refunds" element={<RefundsPage />} />

        {/* Shifts */}
        <Route path="/shifts" element={<ShiftsPage />} />

        {/* Admin-only routes */}
        <Route path="/products" element={<RequireAdmin><ProductsPage /></RequireAdmin>} />
        <Route path="/products/new" element={<RequireAdmin><ProductFormPage /></RequireAdmin>} />
        <Route path="/products/:id/edit" element={<RequireAdmin><ProductFormPage /></RequireAdmin>} />
        <Route path="/categories" element={<RequireAdmin><CategoriesPage /></RequireAdmin>} />
        <Route path="/inventory/movements" element={<RequireAdmin><StockMovementsPage /></RequireAdmin>} />
        <Route path="/inventory/adjust" element={<RequireAdmin><StockAdjustPage /></RequireAdmin>} />
        <Route path="/koolaid/purchases" element={<RequireAdmin><KoolaidPurchasesPage /></RequireAdmin>} />
        <Route path="/koolaid/production" element={<RequireAdmin><KoolaidProductionPage /></RequireAdmin>} />
        <Route path="/koolaid/inventory" element={<RequireAdmin><KoolaidInventoryPage /></RequireAdmin>} />
        <Route path="/suppliers" element={<RequireAdmin><SuppliersPage /></RequireAdmin>} />
        <Route path="/purchases" element={<RequireAdmin><PurchasesPage /></RequireAdmin>} />
        <Route path="/expenses" element={<RequireAdmin><ExpensesPage /></RequireAdmin>} />
        <Route path="/reports" element={<RequireAdmin><ReportsPage /></RequireAdmin>} />
        <Route path="/settings" element={<RequireAdmin><SettingsPage /></RequireAdmin>} />
        <Route path="/users" element={<RequireAdmin><UsersPage /></RequireAdmin>} />
        <Route path="/audit" element={<RequireAdmin><AuditPage /></RequireAdmin>} />
      </Route>

      {/* Default redirects */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
