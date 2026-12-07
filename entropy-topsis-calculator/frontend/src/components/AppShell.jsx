import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Sidebar, { NAV_ITEMS } from './Sidebar';
import { useCalculation } from '../context/CalculationContext';
import { useApiHealth } from '../hooks/useApiHealth';
import { useTheme } from '../hooks/useTheme';

/** Kerangka halaman: latar ambient + sidebar + top bar (sama pada semua halaman Stitch). */
export default function AppShell() {
  const { pathname } = useLocation();
  const { form } = useCalculation();
  const { isDark, toggle } = useTheme();
  const apiStatus = useApiHealth();
  const [menuOpen, setMenuOpen] = useState(false);
  const isDashboard = pathname === '/';
  const title = NAV_ITEMS.find((n) => (n.end ? pathname === n.to : pathname.startsWith(n.to)))?.label ?? 'Entropy-TOPSIS';

  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <div className="relative min-h-screen flex overflow-x-hidden">
      {/* Ambient Background */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-32 -left-24 w-96 h-96 rounded-full bg-electric/15 blur-3xl" />
        <div className={`absolute ${isDashboard ? 'top-1/3' : 'bottom-0'} right-0 w-96 h-96 rounded-full bg-cyan-accent/10 blur-3xl`} />
        {isDashboard && <div className="absolute bottom-0 left-1/3 w-80 h-80 rounded-full bg-violet-accent/15 blur-3xl" />}
      </div>

      <Sidebar apiStatus={apiStatus} mobileOpen={menuOpen} onClose={() => setMenuOpen(false)} />

      <div className="relative z-10 flex-1 flex flex-col min-w-0">
        <Navbar pageTitle={title} datasetName={form.datasetName} isDark={isDark} onToggleTheme={toggle} onOpenMenu={() => setMenuOpen(true)} />
        <Outlet />
      </div>
    </div>
  );
}
