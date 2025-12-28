'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface Credential {
  id: number;
  name: string;
  session_id_preview: string;
  created_at: string;
  updated_at: string;
}

interface Mapping {
  id: number;
  whop_product_id: string;
  tv_pub_id: string;
  cred_set: string;
  created_at: string;
}

interface AccessLog {
  id: number;
  action: string;
  tv_username: string;
  tv_pub_id: string;
  cred_set: string;
  whop_event_id: string | null;
  success: number;
  error_message: string | null;
  created_at: string;
}

type TabType = 'credentials' | 'mappings' | 'logs';

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<TabType>('credentials');
  const [creds, setCreds] = useState<Credential[]>([]);
  const [mappings, setMappings] = useState<Mapping[]>([]);
  const [logs, setLogs] = useState<AccessLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Form states
  const [credForm, setCredForm] = useState({ name: '', session_id: '', session_secret: '' });
  const [mappingForm, setMappingForm] = useState({ whop_product_id: '', tv_pub_id: '', cred_set: '' });
  const [cookieForm, setCookieForm] = useState({ name: '', username: '', password: '', twoFACode: '' });
  const [cookieLoading, setCookieLoading] = useState(false);


  const fetchData = async () => {
    setLoading(true);
    try {
      const [credsRes, mappingsRes, logsRes] = await Promise.all([
        fetch('/api/admin/creds'),
        fetch('/api/admin/mapping'),
        fetch('/api/admin/logs'),
      ]);
      
      const credsData = await credsRes.json();
      const mappingsData = await mappingsRes.json();
      const logsData = await logsRes.json();

      setCreds(credsData.creds || []);
      setMappings(mappingsData.mappings || []);
      setLogs(logsData.logs || []);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      setMessage({ type: 'error', text: 'Failed to load data' });
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 3000);
  };

  const handleSaveCred = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/creds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credForm),
      });
      const data = await res.json();
      if (res.ok) {
        showMessage('success', data.message);
        setCredForm({ name: '', session_id: '', session_secret: '' });
        fetchData();
      } else {
        showMessage('error', data.error);
      }
    } catch (error) {
      showMessage('error', 'Failed to save credentials');
    }
  };

  const handleDeleteCred = async (name: string) => {
    if (!confirm(`Delete credential set "${name}"?`)) return;
    try {
      const res = await fetch(`/api/admin/creds?name=${name}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) {
        showMessage('success', data.message);
        fetchData();
      } else {
        showMessage('error', data.error);
      }
    } catch (error) {
      showMessage('error', 'Failed to delete credentials');
    }
  };

  const handleGetCookie = async (e: React.FormEvent) => {
    e.preventDefault();
    setCookieLoading(true);
    try {
      const res = await fetch('/api/admin/get-cookie', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cookieForm.name,
          username: cookieForm.username,
          password: cookieForm.password,
          twoFACode: cookieForm.twoFACode || undefined,
          autoSave: true,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showMessage('success', data.message || 'Credentials retrieved and saved!');
        setCookieForm({ name: '', username: '', password: '', twoFACode: '' });
        fetchData();
      } else {
        showMessage('error', data.error || 'Failed to get credentials');
      }
    } catch (error) {
      showMessage('error', 'Failed to get credentials from TradingView');
    }
    setCookieLoading(false);
  };


  const handleSaveMapping = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/mapping', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mappingForm),
      });
      const data = await res.json();
      if (res.ok) {
        showMessage('success', data.message);
        setMappingForm({ whop_product_id: '', tv_pub_id: '', cred_set: '' });
        fetchData();
      } else {
        showMessage('error', data.error);
      }
    } catch (error) {
      showMessage('error', 'Failed to save mapping');
    }
  };

  const handleDeleteMapping = async (productId: string) => {
    if (!confirm(`Delete mapping for "${productId}"?`)) return;
    try {
      const res = await fetch(`/api/admin/mapping?whop_product_id=${productId}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) {
        showMessage('success', data.message);
        fetchData();
      } else {
        showMessage('error', data.error);
      }
    } catch (error) {
      showMessage('error', 'Failed to delete mapping');
    }
  };

  const tabs: { id: TabType; label: string; icon: string }[] = [
    { id: 'credentials', label: 'Credentials', icon: '🔐' },
    { id: 'mappings', label: 'Mappings', icon: '🔗' },
    { id: 'logs', label: 'Logs', icon: '📋' },
  ];

  return (
    <main className="min-h-screen p-8">
      {/* Background decoration */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 left-1/4 w-96 h-96 bg-primary-500/5 rounded-full blur-3xl"></div>
      </div>

      <div className="relative z-10 max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <Link href="/" className="text-gray-400 hover:text-white text-sm transition-colors mb-2 inline-block">
              ← Back to home
            </Link>
            <h1 className="text-3xl font-bold text-white">Admin Dashboard</h1>
            <p className="text-gray-400 mt-1">Manage TradingView credentials and product mappings</p>
          </div>
          <button
            onClick={fetchData}
            className="px-4 py-2 glass text-white rounded-lg hover:bg-white/10 transition-all"
          >
            🔄 Refresh
          </button>
        </div>

        {/* Message toast */}
        {message && (
          <div className={`mb-6 p-4 rounded-xl ${
            message.type === 'success' 
              ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400' 
              : 'bg-red-500/10 border border-red-500/30 text-red-400'
          }`}>
            {message.text}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                activeTab === tab.id
                  ? 'bg-primary-500 text-white'
                  : 'glass text-gray-400 hover:text-white'
              }`}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="glass rounded-2xl p-12 text-center">
            <div className="w-10 h-10 border-2 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-gray-400 mt-4">Loading...</p>
          </div>
        ) : (
          <>
            {/* Credentials Tab */}
            {activeTab === 'credentials' && (
              <div className="space-y-6">
                {/* Add credential form */}
                <div className="glass rounded-2xl p-6">
                  <h2 className="text-lg font-semibold text-white mb-4">Add Credential Set</h2>
                  <form onSubmit={handleSaveCred} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <input
                      type="text"
                      placeholder="Name (e.g., tv_primary)"
                      value={credForm.name}
                      onChange={(e) => setCredForm({ ...credForm, name: e.target.value })}
                      className="px-4 py-3 bg-dark-800/50 border border-dark-600 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
                    />
                    <input
                      type="text"
                      placeholder="Session ID"
                      value={credForm.session_id}
                      onChange={(e) => setCredForm({ ...credForm, session_id: e.target.value })}
                      className="px-4 py-3 bg-dark-800/50 border border-dark-600 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
                    />
                    <input
                      type="password"
                      placeholder="Session Secret"
                      value={credForm.session_secret}
                      onChange={(e) => setCredForm({ ...credForm, session_secret: e.target.value })}
                      className="px-4 py-3 bg-dark-800/50 border border-dark-600 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
                    />
                    <button
                      type="submit"
                      className="md:col-span-3 py-3 bg-gradient-to-r from-primary-500 to-primary-600 text-white font-semibold rounded-xl hover:from-primary-400 hover:to-primary-500 transition-all"
                    >
                      Save Credential Set
                    </button>
                  </form>
                </div>

                {/* Auto-Login from TradingView */}
                <div className="glass rounded-2xl p-6 border-l-4 border-primary-500">
                  <h2 className="text-lg font-semibold text-white mb-2">🔑 Auto-Login from TradingView</h2>
                  <p className="text-gray-400 text-sm mb-4">
                    Automatically retrieve session credentials by logging into TradingView via RapidAPI.
                  </p>
                  <form onSubmit={handleGetCookie} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input
                      type="text"
                      placeholder="Credential Set Name (e.g., tv_main)"
                      value={cookieForm.name}
                      onChange={(e) => setCookieForm({ ...cookieForm, name: e.target.value })}
                      className="px-4 py-3 bg-dark-800/50 border border-dark-600 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
                      required
                    />
                    <input
                      type="text"
                      placeholder="TradingView Username"
                      value={cookieForm.username}
                      onChange={(e) => setCookieForm({ ...cookieForm, username: e.target.value })}
                      className="px-4 py-3 bg-dark-800/50 border border-dark-600 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
                      required
                    />
                    <input
                      type="password"
                      placeholder="TradingView Password"
                      value={cookieForm.password}
                      onChange={(e) => setCookieForm({ ...cookieForm, password: e.target.value })}
                      className="px-4 py-3 bg-dark-800/50 border border-dark-600 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
                      required
                    />
                    <input
                      type="text"
                      placeholder="2FA Backup Code (optional)"
                      value={cookieForm.twoFACode}
                      onChange={(e) => setCookieForm({ ...cookieForm, twoFACode: e.target.value })}
                      className="px-4 py-3 bg-dark-800/50 border border-dark-600 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
                    />
                    <button
                      type="submit"
                      disabled={cookieLoading}
                      className="md:col-span-2 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-semibold rounded-xl hover:from-emerald-400 hover:to-emerald-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {cookieLoading ? (
                        <>
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          Logging in...
                        </>
                      ) : (
                        '🔐 Login & Save Credentials'
                      )}
                    </button>
                  </form>
                </div>

                {/* Credentials list */}

                <div className="glass rounded-2xl p-6">
                  <h2 className="text-lg font-semibold text-white mb-4">Saved Credentials</h2>
                  {creds.length === 0 ? (
                    <p className="text-gray-500 text-center py-8">No credentials configured yet</p>
                  ) : (
                    <div className="space-y-3">
                      {creds.map((cred) => (
                        <div key={cred.id} className="flex items-center justify-between p-4 bg-dark-800/30 rounded-xl">
                          <div>
                            <p className="font-medium text-white">{cred.name}</p>
                            <p className="text-sm text-gray-500">ID: {cred.session_id_preview}</p>
                          </div>
                          <button
                            onClick={() => handleDeleteCred(cred.name)}
                            className="px-3 py-1 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                          >
                            Delete
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Mappings Tab */}
            {activeTab === 'mappings' && (
              <div className="space-y-6">
                {/* Add mapping form */}
                <div className="glass rounded-2xl p-6">
                  <h2 className="text-lg font-semibold text-white mb-4">Add Product Mapping</h2>
                  <form onSubmit={handleSaveMapping} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <input
                      type="text"
                      placeholder="WHOP Product ID (e.g., prod_xxx)"
                      value={mappingForm.whop_product_id}
                      onChange={(e) => setMappingForm({ ...mappingForm, whop_product_id: e.target.value })}
                      className="px-4 py-3 bg-dark-800/50 border border-dark-600 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
                    />
                    <input
                      type="text"
                      placeholder="TradingView Pub ID (e.g., PUB-xxx)"
                      value={mappingForm.tv_pub_id}
                      onChange={(e) => setMappingForm({ ...mappingForm, tv_pub_id: e.target.value })}
                      className="px-4 py-3 bg-dark-800/50 border border-dark-600 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
                    />
                    <select
                      value={mappingForm.cred_set}
                      onChange={(e) => setMappingForm({ ...mappingForm, cred_set: e.target.value })}
                      className="px-4 py-3 bg-dark-800/50 border border-dark-600 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                    >
                      <option value="">Select Credential Set</option>
                      {creds.map((cred) => (
                        <option key={cred.name} value={cred.name}>{cred.name}</option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      className="md:col-span-3 py-3 bg-gradient-to-r from-primary-500 to-primary-600 text-white font-semibold rounded-xl hover:from-primary-400 hover:to-primary-500 transition-all"
                    >
                      Save Mapping
                    </button>
                  </form>
                </div>

                {/* Mappings list */}
                <div className="glass rounded-2xl p-6">
                  <h2 className="text-lg font-semibold text-white mb-4">Product Mappings</h2>
                  {mappings.length === 0 ? (
                    <p className="text-gray-500 text-center py-8">No mappings configured yet</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="text-left text-gray-400 text-sm">
                            <th className="pb-3">WHOP Product</th>
                            <th className="pb-3">TV Indicator</th>
                            <th className="pb-3">Credential Set</th>
                            <th className="pb-3"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-dark-700">
                          {mappings.map((mapping) => (
                            <tr key={mapping.id}>
                              <td className="py-3 text-white">{mapping.whop_product_id}</td>
                              <td className="py-3 text-gray-300">{mapping.tv_pub_id}</td>
                              <td className="py-3">
                                <span className="px-2 py-1 bg-primary-500/20 text-primary-400 rounded text-sm">
                                  {mapping.cred_set}
                                </span>
                              </td>
                              <td className="py-3 text-right">
                                <button
                                  onClick={() => handleDeleteMapping(mapping.whop_product_id)}
                                  className="text-red-400 hover:text-red-300 text-sm"
                                >
                                  Delete
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Logs Tab */}
            {activeTab === 'logs' && (
              <div className="glass rounded-2xl p-6">
                <h2 className="text-lg font-semibold text-white mb-4">Access Logs</h2>
                {logs.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">No access logs yet</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-gray-400">
                          <th className="pb-3">Time</th>
                          <th className="pb-3">Action</th>
                          <th className="pb-3">Username</th>
                          <th className="pb-3">Indicator</th>
                          <th className="pb-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-dark-700">
                        {logs.map((log) => (
                          <tr key={log.id}>
                            <td className="py-3 text-gray-400">
                              {new Date(log.created_at).toLocaleString()}
                            </td>
                            <td className="py-3">
                              <span className={`px-2 py-1 rounded text-xs ${
                                log.action === 'grant' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-orange-500/20 text-orange-400'
                              }`}>
                                {log.action}
                              </span>
                            </td>
                            <td className="py-3 text-white">{log.tv_username}</td>
                            <td className="py-3 text-gray-300">{log.tv_pub_id}</td>
                            <td className="py-3">
                              {log.success ? (
                                <span className="text-emerald-400">✓ Success</span>
                              ) : (
                                <span className="text-red-400" title={log.error_message || ''}>✗ Failed</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
