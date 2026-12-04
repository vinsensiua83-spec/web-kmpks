import { useCallback, useEffect, useState } from 'react';
import { AdminPage } from './components/AdminPage';
import { BerandaPage } from './components/BerandaPage';
import { KegiatanPage } from './components/KegiatanPage';
import { Navbar, type ActivePage } from './components/Navbar';
import { ProfilPage } from './components/ProfilPage';
import type { AuthStatusPayload, PublicBootstrapPayload } from './types';
import { apiClient } from './utils/apiClient';
import { ResilientImage } from './components/ResilientImage';

export default function App() {
  const [activePage, setActivePage] = useState<ActivePage>('beranda');
  const [publicData, setPublicData] = useState<PublicBootstrapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Admin auth token held strictly in memory (never localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatusPayload>({
    configured: true,
    authenticated: false,
    envConfigured: false,
  });

  const fetchPublicData = useCallback(async () => {
    try {
      const payload = await apiClient.getPublicBootstrap();
      setPublicData(payload);
      setLoadError(null);
    } catch {
      setLoadError('Tidak dapat memuat data organisasi. Silakan muat ulang halaman.');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchAuthStatus = useCallback(async (token: string | null) => {
    try {
      const status = await apiClient.getAuthStatus(token);
      setAuthStatus(status);
      if (token && !status.authenticated) {
        setAuthToken(null);
      }
    } catch {
      // Ignore transient auth check error
    }
  }, []);

  useEffect(() => {
    fetchPublicData();
    fetchAuthStatus(null);
  }, [fetchPublicData, fetchAuthStatus]);

  const handleNavigate = (page: ActivePage, sectionId?: string) => {
    setActivePage(page);
    if (sectionId) {
      window.setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleAuthSuccess = (token: string) => {
    setAuthToken(token);
    setAuthStatus((prev) => ({ ...prev, configured: true, authenticated: true }));
  };

  const handleLogout = () => {
    setAuthToken(null);
    fetchAuthStatus(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F9F8F5] text-zinc-600 text-sm">
        Memuat portal organisasi...
      </div>
    );
  }

  if (loadError || !publicData) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F9F8F5] px-4 text-center">
        <p className="text-zinc-700 text-sm mb-4">{loadError}</p>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            fetchPublicData();
          }}
          className="px-4 py-2 rounded-lg bg-[#1E3A8A] text-white text-xs font-semibold"
        >
          Muat Ulang
        </button>
      </div>
    );
  }

  const { orgProfile, pengurus, alumni, activities } = publicData;

  return (
    <div className="min-h-screen flex flex-col bg-[#F9F8F5] text-zinc-900">
      <Navbar
        orgName={orgProfile.name}
        logoUrl={orgProfile.logoUrl}
        activePage={activePage}
        isAdminAuthenticated={Boolean(authToken)}
        onNavigate={handleNavigate}
      />

      <main className="flex-1">
        {activePage === 'beranda' && (
          <BerandaPage
            orgProfile={orgProfile}
            pengurus={pengurus}
            alumni={alumni}
            activities={activities}
            onNavigate={handleNavigate}
            onRefreshPublic={fetchPublicData}
          />
        )}

        {activePage === 'profil' && (
          <ProfilPage orgProfile={orgProfile} pengurus={pengurus} />
        )}

        {activePage === 'kegiatan' && <KegiatanPage activities={activities} />}

        {activePage === 'admin' && (
          <AdminPage
            authToken={authToken}
            authStatus={authStatus}
            onAuthSuccess={handleAuthSuccess}
            onLogout={handleLogout}
            onPublicDataChanged={fetchPublicData}
          />
        )}
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="border-t border-zinc-200 bg-white mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-12 gap-8 text-sm">
          <div className="md:col-span-5 space-y-2">
            <div className="flex items-center gap-3">
              {orgProfile.logoUrl && (
                <div className="w-10 h-10 rounded-full overflow-hidden border border-zinc-200 bg-white shrink-0">
                  <ResilientImage
                    src={orgProfile.logoUrl}
                    alt={`Logo ${orgProfile.name}`}
                    className="w-full h-full object-cover"
                    fallbackLabel={orgProfile.name}
                    isPortrait
                  />
                </div>
              )}
              <p className="font-serif text-lg font-semibold text-zinc-900">{orgProfile.fullName}</p>
            </div>
            <p className="text-xs text-zinc-600 leading-relaxed">{orgProfile.address}</p>
            <p className="text-xs text-zinc-500">
              {orgProfile.email} · {orgProfile.instagram}
            </p>
          </div>

          <div className="md:col-span-4 flex flex-col gap-2 text-xs text-zinc-600">
            <p className="font-semibold text-zinc-900 mb-1">Navigasi</p>
            <button
              type="button"
              onClick={() => handleNavigate('beranda')}
              className="text-left hover:text-[#1E3A8A]"
            >
              Beranda & Direktori Alumni
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('profil')}
              className="text-left hover:text-[#1E3A8A]"
            >
              Profil Kepengurusan Lengkap
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('kegiatan')}
              className="text-left hover:text-[#1E3A8A]"
            >
              Dokumentasi Kegiatan
            </button>
          </div>

          <div className="md:col-span-3 flex flex-col justify-between items-start md:items-end text-xs text-zinc-500">
            <button
              type="button"
              onClick={() => handleNavigate('admin')}
              className="font-semibold text-zinc-700 hover:text-[#1E3A8A]"
            >
              {authToken ? 'Dashboard Admin' : 'Portal Admin'}
            </button>
            <p className="mt-4 md:mt-0">
              &copy; {new Date().getFullYear()} {orgProfile.name}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
