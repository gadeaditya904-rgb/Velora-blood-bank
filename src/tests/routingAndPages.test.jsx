import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { VeloraProvider } from '../context/VeloraContext';
import { AppRoutes } from '../App';
import { setUseMockApi } from '../api/client';
import { setStoredUser } from '../api/services/authService';
import ErrorBoundary from '../components/ErrorBoundary';

function renderAtRoute(initialPath) {
  return render(
    <VeloraProvider>
      <MemoryRouter initialEntries={[initialPath]}>
        <AppRoutes />
      </MemoryRouter>
    </VeloraProvider>
  );
}

describe('Landing -> Login -> Dashboard flow, 404, Seed Mode, and Error States', () => {
  it('renders public LandingPage at / with Login to Dashboard CTA when logged out', async () => {
    setUseMockApi(true);
    renderAtRoute('/');

    expect(
      await screen.findByRole('heading', { name: /Find the right blood\./i })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Sign in to your account/i })).toHaveAttribute(
      'href',
      '/login'
    );
    expect(await screen.findByRole('heading', { name: 'Blood care, from people to hospitals' })).toBeInTheDocument();
  });

  it('redirects unauthenticated /dashboard visit to /login and opens /dashboard after login', async () => {
    setUseMockApi(true);
    renderAtRoute('/dashboard');

    expect(await screen.findByRole('heading', { name: /Sign In to Velora/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Sign In & Open Dashboard/i }));

    expect(await screen.findByRole('heading', { name: /Good (morning|afternoon|evening), Dr\./i })).toBeInTheDocument();
    expect(await screen.findByText('Component & Blood Group Inventory')).toBeInTheDocument();
    expect(screen.getByLabelText('Sidebar Navigation')).toBeInTheDocument();
  });

  it('renders all protected feature routes when authenticated', async () => {
    setUseMockApi(true);
    setStoredUser({ name: 'Dr. Velora Admin', email: 'admin@velora.org', role: 'Coordinator' });

    const routeChecks = [
      ['/donors', 'Donors & Appointments'],
      ['/inventory', 'Blood Banks & Inventory'],
      ['/donations', 'Donations & Lab Screening'],
      ['/hospitals', 'Hospitals & Recipients'],
      ['/requests', 'Blood Requests & Transactions'],
      ['/team', 'Doctors & Staff'],
      ['/api-config', 'API Endpoints & Backend Integration'],
    ];

    for (const [route, heading] of routeChecks) {
      const { unmount } = renderAtRoute(route);
      expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument();
      if (route === '/inventory') {
        expect(await screen.findByRole('heading', { name: 'Stock at a glance' })).toBeInTheDocument();
      }
      unmount();
    }
  });

  it('opens and closes the existing donor, inventory, and request forms', async () => {
    setUseMockApi(true);
    setStoredUser({ name: 'Dr. Velora Admin', email: 'admin@velora.org', role: 'Coordinator' });
    const createFlows = [
      ['/donors', 'Register Donor', 'Register New Donor'],
      ['/inventory', 'Add Stock Batch', 'Add Blood Stock'],
      ['/requests', 'New Blood Request', 'Create Blood Request'],
    ];

    for (const [route, trigger, dialogTitle] of createFlows) {
      const { unmount } = renderAtRoute(route);
      fireEvent.click(await screen.findByRole('button', { name: trigger }));
      expect(await screen.findByRole('heading', { name: dialogTitle })).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
      unmount();
    }
  });

  it('opens and closes the compact navigation menu', async () => {
    setUseMockApi(true);
    setStoredUser({ name: 'Dr. Velora Admin', email: 'admin@velora.org', role: 'Coordinator' });
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true, addListener: vi.fn(), removeListener: vi.fn() })));
    renderAtRoute('/dashboard');

    const menuButton = await screen.findByRole('button', { name: 'Hide navigation menu' });
    fireEvent.click(menuButton);
    expect(menuButton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByLabelText('Sidebar Navigation')).toHaveClass('mobile-open');
    fireEvent.click(screen.getByRole('button', { name: 'Close navigation sidebar' }));
    expect(screen.getByLabelText('Sidebar Navigation')).not.toHaveClass('mobile-open');
  });

  it('renders custom 404 NotFoundPage for unknown routes', async () => {
    setUseMockApi(true);
    renderAtRoute('/non-existent-route');

    expect(await screen.findByText('ERROR 404')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Page Not Found/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Return to Homepage/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Go Back/i })).toBeInTheDocument();
  });

  it('shows empty states and zero fake data when Seed Mode is disabled and backend returns []', async () => {
    setUseMockApi(false);
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => [],
      })
    );

    renderAtRoute('/');

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /A\+: 0 units, Unavailable/i })).toBeInTheDocument();
    });
    expect(screen.queryByText('Life Care Blood Bank')).not.toBeInTheDocument();
  });

  it('renders ErrorState gracefully when backend is unreachable on protected route', async () => {
    setUseMockApi(false);
    setStoredUser({ name: 'Dr. Velora Admin', email: 'admin@velora.org', role: 'Coordinator' });
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    renderAtRoute('/donors');

    expect(await screen.findByText(/Unable to load data from backend/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Retry Request/i })).toBeInTheDocument();
  });

  it('catches render errors in ErrorBoundary without blank screen', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    function BrokenChild() {
      throw new Error('Simulated render crash');
    }

    render(
      <ErrorBoundary>
        <BrokenChild />
      </ErrorBoundary>
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    expect(screen.getByText('Simulated render crash')).toBeInTheDocument();
    consoleSpy.mockRestore();
  });
});
