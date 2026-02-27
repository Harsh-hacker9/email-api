import { useEffect, useState } from 'react';
import React from 'react';
import { Key, Copy, Check, Trash2, Plus, Shield, Mail, Server, QrCode } from 'lucide-react';
import { format } from 'date-fns';
import { useAuth } from '../context/AuthContext';

interface ApiKey {
  id: string;
  name: string;
  apiKey: string;
  plan: string;
  status: string;
  createdAt: string;
  lastUsed: string | null;
  permissions?: string[];
}

export default function Settings() {
  const { user } = useAuth();
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newKeyForm, setNewKeyForm] = useState<{
    name: string;
    plan: string;
    permissions: string[];
  }>({ 
    name: '', 
    plan: 'free',
    permissions: ['email:send', 'otp:send', 'otp:verify'] 
  });

  // 2FA State
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [show2FAModal, setShow2FAModal] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [twoFactorToken, setTwoFactorToken] = useState('');
  const [twoFactorSecret, setTwoFactorSecret] = useState('');

  // SMTP State
  const [smtpSettings, setSmtpSettings] = useState({
    host: '',
    port: 587,
    user: '',
    pass: '',
    secure: false
  });
  const [smtpTestEmail, setSmtpTestEmail] = useState('');
  const [smtpLoading, setSmtpLoading] = useState(false);

  useEffect(() => {
    fetchKeys();
    fetch2FAStatus();
    fetchSmtpSettings();
  }, []);

  const fetch2FAStatus = async () => {
    try {
      const res = await fetch('/api/security/2fa/status', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      setTwoFactorEnabled(data.enabled);
    } catch (error) {
      console.error(error);
    }
  };

  const fetchSmtpSettings = async () => {
    try {
      const res = await fetch('/api/security/smtp', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      if (data.smtpHost) {
        setSmtpSettings({
          host: data.smtpHost,
          port: data.smtpPort,
          user: data.smtpUser,
          pass: '', // Don't show password
          secure: !!data.smtpSecure
        });
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleSetup2FA = async () => {
    try {
      const res = await fetch('/api/security/2fa/setup', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      setQrCodeUrl(data.imageUrl);
      setTwoFactorSecret(data.secret);
      setShow2FAModal(true);
    } catch (error) {
      console.error(error);
    }
  };

  const handleEnable2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/security/2fa/enable', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}` 
        },
        body: JSON.stringify({ token: twoFactorToken })
      });
      
      if (res.ok) {
        setTwoFactorEnabled(true);
        setShow2FAModal(false);
        setTwoFactorToken('');
        alert('2FA Enabled Successfully');
      } else {
        alert('Invalid Token');
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleDisable2FA = async () => {
    if (!confirm('Are you sure you want to disable 2FA?')) return;
    try {
      await fetch('/api/security/2fa/disable', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}` 
        },
        body: JSON.stringify({})
      });
      setTwoFactorEnabled(false);
    } catch (error) {
      console.error(error);
    }
  };

  const handleSaveSmtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSmtpLoading(true);
    try {
      const res = await fetch('/api/security/smtp', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}` 
        },
        body: JSON.stringify(smtpSettings)
      });
      if (res.ok) {
        alert('SMTP Settings Saved');
      } else {
        alert('Failed to save settings');
      }
    } catch (error) {
      console.error(error);
    } finally {
      setSmtpLoading(false);
    }
  };

  const handleTestSmtp = async () => {
    if (!smtpTestEmail) return alert('Please enter a recipient email');
    setSmtpLoading(true);
    try {
      const res = await fetch('/api/security/smtp/test', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}` 
        },
        body: JSON.stringify({ ...smtpSettings, to: smtpTestEmail })
      });
      const data = await res.json();
      if (res.ok) {
        alert('Test Email Sent!');
      } else {
        alert('Test Failed: ' + data.error);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setSmtpLoading(false);
    }
  };

  const fetchKeys = () => {
    fetch('/api/api-keys', {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    })
      .then(res => res.json())
      .then(data => {
        setKeys(data);
        setLoading(false);
      })
      .catch(console.error);
  };

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetch('/api/api-keys', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}` 
        },
        body: JSON.stringify(newKeyForm)
      });
      setShowCreateModal(false);
      setNewKeyForm({ name: '', plan: 'free', permissions: ['email:send', 'otp:send', 'otp:verify'] });
      fetchKeys();
    } catch (error) {
      console.error(error);
    }
  };

  const handleRevoke = async (id: string) => {
    if (!confirm('Are you sure you want to revoke this API key? It will stop working immediately.')) return;
    try {
      await fetch(`/api/api-keys/${id}/revoke`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      fetchKeys();
    } catch (error) {
      console.error(error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this API key?')) return;
    try {
      await fetch(`/api/api-keys/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      fetchKeys();
    } catch (error) {
      console.error(error);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(text);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-zinc-900">Settings & API Keys</h1>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-zinc-200 p-6">
        <h2 className="text-lg font-semibold text-zinc-900 mb-4">Account Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-zinc-700">Display Name</label>
            <div className="mt-1 p-2 bg-zinc-50 border border-zinc-200 rounded-md text-zinc-900">
              {user?.displayName || 'N/A'}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700">Email Address</label>
            <div className="mt-1 p-2 bg-zinc-50 border border-zinc-200 rounded-md text-zinc-900">
              {user?.email}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700">User ID (for Contact Form)</label>
            <div className="mt-1 flex rounded-md shadow-sm">
              <div className="relative flex-grow focus-within:z-10">
                <div className="p-2 bg-zinc-50 border border-zinc-200 rounded-l-md text-zinc-900 font-mono text-sm truncate">
                  {user?.id}
                </div>
              </div>
              <button
                onClick={() => copyToClipboard(user?.id || '')}
                className="-ml-px relative inline-flex items-center space-x-2 px-4 py-2 border border-zinc-300 text-sm font-medium rounded-r-md text-zinc-700 bg-zinc-50 hover:bg-zinc-100 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
              >
                {copied === user?.id ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4 text-zinc-400" />}
              </button>
            </div>
            <p className="mt-2 text-xs text-zinc-500">
              Use this ID in your portfolio contact form integration.
            </p>
          </div>
        </div>
      </div>

      {/* 2FA Section */}
      <div className="bg-white rounded-xl shadow-sm border border-zinc-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <Shield className="w-5 h-5 text-zinc-500 mr-2" />
            <h2 className="text-lg font-semibold text-zinc-900">Two-Factor Authentication</h2>
          </div>
          <span className={`px-2 py-1 text-xs font-medium rounded-full ${twoFactorEnabled ? 'bg-emerald-100 text-emerald-800' : 'bg-zinc-100 text-zinc-600'}`}>
            {twoFactorEnabled ? 'Enabled' : 'Disabled'}
          </span>
        </div>
        <p className="text-sm text-zinc-500 mb-4">
          Add an extra layer of security to your account by enabling 2FA.
        </p>
        {twoFactorEnabled ? (
          <button
            onClick={handleDisable2FA}
            className="px-4 py-2 border border-red-300 text-red-700 bg-red-50 hover:bg-red-100 rounded-md text-sm font-medium"
          >
            Disable 2FA
          </button>
        ) : (
          <button
            onClick={handleSetup2FA}
            className="px-4 py-2 bg-indigo-600 text-white hover:bg-indigo-700 rounded-md text-sm font-medium"
          >
            Enable 2FA
          </button>
        )}
      </div>

      {/* SMTP Section */}
      <div className="bg-white rounded-xl shadow-sm border border-zinc-200 p-6">
        <div className="flex items-center mb-4">
          <Mail className="w-5 h-5 text-zinc-500 mr-2" />
          <h2 className="text-lg font-semibold text-zinc-900">SMTP Configuration</h2>
        </div>
        <p className="text-sm text-zinc-500 mb-6">
          Configure your own SMTP server to send emails using your email address.
        </p>
        <form onSubmit={handleSaveSmtp} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700">SMTP Host</label>
              <input
                type="text"
                value={smtpSettings.host}
                onChange={(e) => setSmtpSettings({ ...smtpSettings, host: e.target.value })}
                className="mt-1 block w-full rounded-md border-zinc-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border py-2 px-3"
                placeholder="smtp.example.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700">Port</label>
              <input
                type="number"
                value={smtpSettings.port}
                onChange={(e) => setSmtpSettings({ ...smtpSettings, port: parseInt(e.target.value) })}
                className="mt-1 block w-full rounded-md border-zinc-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border py-2 px-3"
                placeholder="587"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700">Username</label>
              <input
                type="text"
                value={smtpSettings.user}
                onChange={(e) => setSmtpSettings({ ...smtpSettings, user: e.target.value })}
                className="mt-1 block w-full rounded-md border-zinc-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border py-2 px-3"
                placeholder="user@example.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700">Password</label>
              <input
                type="password"
                value={smtpSettings.pass}
                onChange={(e) => setSmtpSettings({ ...smtpSettings, pass: e.target.value })}
                className="mt-1 block w-full rounded-md border-zinc-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border py-2 px-3"
                placeholder="••••••••"
              />
            </div>
          </div>
          <div className="flex items-center">
            <input
              id="secure"
              type="checkbox"
              checked={smtpSettings.secure}
              onChange={(e) => setSmtpSettings({ ...smtpSettings, secure: e.target.checked })}
              className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-zinc-300 rounded"
            />
            <label htmlFor="secure" className="ml-2 block text-sm text-zinc-900">
              Use Secure Connection (SSL/TLS)
            </label>
          </div>
          <div className="flex justify-between items-center pt-4 border-t border-zinc-100">
            <div className="flex space-x-2">
              <input
                type="email"
                value={smtpTestEmail}
                onChange={(e) => setSmtpTestEmail(e.target.value)}
                placeholder="Test recipient email"
                className="rounded-md border-zinc-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border py-2 px-3 w-64"
              />
              <button
                type="button"
                onClick={handleTestSmtp}
                disabled={smtpLoading}
                className="px-4 py-2 border border-zinc-300 shadow-sm text-sm font-medium rounded-md text-zinc-700 bg-white hover:bg-zinc-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                Test
              </button>
            </div>
            <button
              type="submit"
              disabled={smtpLoading}
              className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              {smtpLoading ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-zinc-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-200">
          <h2 className="text-lg font-semibold text-zinc-900">Contact Form Integration</h2>
          <p className="text-sm text-zinc-500 mt-1">Share this link or embed the code on your portfolio.</p>
        </div>
        <div className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-2">Public Link</label>
            <div className="flex rounded-md shadow-sm">
              <div className="relative flex-grow focus-within:z-10">
                <div className="p-2 bg-zinc-50 border border-zinc-200 rounded-l-md text-zinc-900 text-sm truncate">
                  {`${window.location.origin}/public/contact?user=${user?.id}`}
                </div>
              </div>
              <button
                onClick={() => copyToClipboard(`${window.location.origin}/public/contact?user=${user?.id}`)}
                className="-ml-px relative inline-flex items-center space-x-2 px-4 py-2 border border-zinc-300 text-sm font-medium rounded-r-md text-zinc-700 bg-zinc-50 hover:bg-zinc-100 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
              >
                {copied === `${window.location.origin}/public/contact?user=${user?.id}` ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4 text-zinc-400" />}
              </button>
            </div>
            <a 
              href={`/public/contact?user=${user?.id}`} 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-xs text-indigo-600 hover:text-indigo-500 mt-2 inline-block"
            >
              View public page &rarr;
            </a>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-2">Embed Code</label>
            <div className="relative">
              <pre className="bg-zinc-900 text-zinc-100 p-4 rounded-lg overflow-x-auto text-sm font-mono">
{`<form action="${window.location.origin}/api/contact/submit" method="POST">
  <input type="hidden" name="userId" value="${user?.id}" />
  <input type="text" name="name" placeholder="Name" required />
  <input type="email" name="email" placeholder="Email" required />
  <textarea name="message" placeholder="Message" required></textarea>
  <button type="submit">Send Message</button>
</form>`}
              </pre>
              <button 
                onClick={() => copyToClipboard(`<form action="${window.location.origin}/api/contact/submit" method="POST">
  <input type="hidden" name="userId" value="${user?.id}" />
  <input type="text" name="name" placeholder="Name" required />
  <input type="email" name="email" placeholder="Email" required />
  <textarea name="message" placeholder="Message" required></textarea>
  <button type="submit">Send Message</button>
</form>`)}
                className="absolute top-4 right-4 text-zinc-400 hover:text-white"
              >
                {copied?.startsWith('<form') ? <Check className="w-5 h-5 text-emerald-500" /> : <Copy className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-zinc-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between bg-zinc-50">
          <h2 className="text-lg font-semibold text-zinc-900">API Keys</h2>
          <button 
            onClick={() => setShowCreateModal(true)}
            className="flex items-center px-3 py-1.5 bg-white border border-zinc-300 rounded-md text-sm font-medium text-zinc-700 hover:bg-zinc-50 shadow-sm"
          >
            <Plus className="w-4 h-4 mr-2 text-zinc-500" />
            Create New Key
          </button>
        </div>
        
        {loading ? (
          <div className="p-8 text-center text-zinc-500">Loading keys...</div>
        ) : keys.length === 0 ? (
          <div className="p-8 text-center text-zinc-500">
            <Key className="w-8 h-8 mx-auto mb-2 text-zinc-300" />
            <p>No API keys generated yet.</p>
          </div>
        ) : (
          <ul className="divide-y divide-zinc-200">
            {keys.map((key) => (
              <li key={key.id} className={`px-6 py-4 flex items-center justify-between transition-colors ${key.status === 'revoked' ? 'bg-zinc-50 opacity-75' : 'hover:bg-zinc-50'}`}>
                <div className="flex-1 min-w-0 mr-4">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center space-x-2">
                      <p className="text-sm font-medium text-zinc-900 truncate">{key.name}</p>
                      <span className={`px-2 py-0.5 rounded text-xs font-medium uppercase ${
                        key.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-zinc-200 text-zinc-600'
                      }`}>
                        {key.status}
                      </span>
                      <span className="px-2 py-0.5 rounded text-xs font-medium bg-indigo-100 text-indigo-800 uppercase">
                        {key.plan || 'free'}
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs text-zinc-500">Created {format(new Date(key.createdAt), 'MMM d, yyyy')}</span>
                      <span className="text-xs text-zinc-400">
                        Last used: {key.lastUsed ? format(new Date(key.lastUsed), 'MMM d, yyyy HH:mm') : 'Never'}
                      </span>
                      {key.permissions && key.permissions.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {key.permissions.map(p => (
                            <span key={p} className="text-[10px] px-1.5 py-0.5 bg-zinc-100 text-zinc-600 rounded border border-zinc-200">
                              {p}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center">
                    <code className="text-xs font-mono bg-zinc-100 px-2 py-1 rounded text-zinc-600 truncate max-w-md">
                      {key.apiKey}
                    </code>
                    <button
                      onClick={() => copyToClipboard(key.apiKey)}
                      className="ml-2 p-1 text-zinc-400 hover:text-zinc-600 rounded-full hover:bg-zinc-200 transition-colors"
                      title="Copy API Key"
                    >
                      {copied === key.apiKey ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                    </button>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  {key.status === 'active' && (
                    <button
                      onClick={() => handleRevoke(key.id)}
                      className="px-3 py-1 text-xs font-medium text-amber-600 bg-amber-50 hover:bg-amber-100 rounded border border-amber-200 transition-colors"
                    >
                      Revoke
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(key.id)}
                    className="p-2 text-red-400 hover:text-red-600 rounded-full hover:bg-red-50 transition-colors"
                    title="Delete Key"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      {show2FAModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-zinc-200">
              <h2 className="text-lg font-semibold text-zinc-900">Enable 2FA</h2>
              <button onClick={() => setShow2FAModal(false)} className="text-zinc-400 hover:text-zinc-500">
                <Plus className="w-5 h-5 rotate-45" />
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div className="text-center">
                <p className="text-sm text-zinc-500 mb-4">
                  Scan this QR code with your authenticator app (e.g. Google Authenticator).
                </p>
                {qrCodeUrl && (
                  <img src={qrCodeUrl} alt="2FA QR Code" className="mx-auto w-48 h-48 border border-zinc-200 rounded-lg" />
                )}
                <p className="text-xs text-zinc-400 mt-2 font-mono break-all">
                  Secret: {twoFactorSecret}
                </p>
              </div>
              <form onSubmit={handleEnable2FA} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700">Verification Code</label>
                  <input
                    type="text"
                    required
                    value={twoFactorToken}
                    onChange={(e) => setTwoFactorToken(e.target.value)}
                    className="mt-1 block w-full rounded-md border-zinc-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border py-2 px-3 text-center tracking-widest text-lg"
                    placeholder="123456"
                    maxLength={6}
                  />
                </div>
                <button
                  type="submit"
                  className="w-full px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
                >
                  Verify & Enable
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-zinc-200">
              <h2 className="text-lg font-semibold text-zinc-900">Create New API Key</h2>
              <button onClick={() => setShowCreateModal(false)} className="text-zinc-400 hover:text-zinc-500">
                <Plus className="w-5 h-5 rotate-45" />
              </button>
            </div>
            <form onSubmit={handleCreateKey} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700">App Name</label>
                <input
                  type="text"
                  required
                  value={newKeyForm.name}
                  onChange={(e) => setNewKeyForm({ ...newKeyForm, name: e.target.value })}
                  className="mt-1 block w-full rounded-md border-zinc-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border py-2 px-3"
                  placeholder="e.g. My Production App"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700">Subscription Plan</label>
                <select
                  value={newKeyForm.plan}
                  onChange={(e) => setNewKeyForm({ ...newKeyForm, plan: e.target.value })}
                  className="mt-1 block w-full rounded-md border-zinc-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border py-2 px-3"
                >
                  <option value="free">Free Tier</option>
                  <option value="pro">Pro Plan</option>
                  <option value="enterprise">Enterprise</option>
                </select>
                <p className="mt-1 text-xs text-zinc-500">
                  Plans determine rate limits and feature access.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2">Permissions</label>
                <div className="space-y-2">
                  {['email:send', 'otp:send', 'otp:verify'].map(perm => (
                    <div key={perm} className="flex items-center">
                      <input
                        type="checkbox"
                        id={`perm-${perm}`}
                        checked={newKeyForm.permissions.includes(perm)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setNewKeyForm({ ...newKeyForm, permissions: [...newKeyForm.permissions, perm] });
                          } else {
                            setNewKeyForm({ ...newKeyForm, permissions: newKeyForm.permissions.filter(p => p !== perm) });
                          }
                        }}
                        className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-zinc-300 rounded"
                      />
                      <label htmlFor={`perm-${perm}`} className="ml-2 block text-sm text-zinc-900">
                        {perm}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
              <div className="pt-4 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 border border-zinc-300 rounded-md shadow-sm text-sm font-medium text-zinc-700 bg-white hover:bg-zinc-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
                >
                  Create Key
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
