import { useEffect, useState } from 'react';
import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Mail, CheckCircle, XCircle, TrendingUp, X } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ total: 0, sent: 0, failed: 0, opened: 0, clicked: 0, chartData: [] });
  const [showModal, setShowModal] = useState(false);
  const [emailForm, setEmailForm] = useState({ to: '', subject: '', body: '', templateId: '' });
  const [templates, setTemplates] = useState<{id: string, name: string}[]>([]);
  const [sending, setSending] = useState(false);
  
  // Filter State
  const [dateRange, setDateRange] = useState('7d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState('');

  useEffect(() => {
    fetchStats();
    fetchTemplates();
  }, [dateRange, customStart, customEnd, selectedTemplate]);

  const fetchStats = () => {
    let query = '?';
    
    if (dateRange === '7d') {
      const end = new Date();
      const start = new Date();
      start.setDate(start.getDate() - 6);
      query += `startDate=${start.toISOString().split('T')[0]}&endDate=${end.toISOString().split('T')[0]}`;
    } else if (dateRange === '30d') {
      const end = new Date();
      const start = new Date();
      start.setDate(start.getDate() - 29);
      query += `startDate=${start.toISOString().split('T')[0]}&endDate=${end.toISOString().split('T')[0]}`;
    } else if (dateRange === 'custom' && customStart && customEnd) {
      query += `startDate=${customStart}&endDate=${customEnd}`;
    }

    if (selectedTemplate) {
      query += `&templateId=${selectedTemplate}`;
    }

    fetch(`/api/emails/stats${query}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    })
      .then(res => res.json())
      .then(data => setStats(data))
      .catch(console.error);
  };

  const fetchTemplates = () => {
    fetch('/api/templates', {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    })
      .then(res => res.json())
      .then(data => setTemplates(data))
      .catch(console.error);
  };

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await fetch('/api/emails/send', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}` 
        },
        body: JSON.stringify(emailForm)
      });
      setShowModal(false);
      setEmailForm({ to: '', subject: '', body: '', templateId: '' });
      fetchStats();
    } catch (error) {
      console.error(error);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-zinc-900">Welcome back, {user?.displayName || 'User'}</h1>
        <button 
          onClick={() => setShowModal(true)}
          className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 font-medium text-sm transition-colors"
        >
          Send Email
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-zinc-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-zinc-500">Total Emails</p>
              <p className="text-3xl font-bold text-zinc-900 mt-1">{stats.total}</p>
            </div>
            <div className="w-12 h-12 bg-indigo-50 rounded-full flex items-center justify-center">
              <Mail className="w-6 h-6 text-indigo-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <TrendingUp className="w-4 h-4 text-emerald-500 mr-1" />
            <span className="text-emerald-500 font-medium">12%</span>
            <span className="text-zinc-500 ml-2">from last month</span>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-zinc-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-zinc-500">Delivered</p>
              <p className="text-3xl font-bold text-zinc-900 mt-1">{stats.sent}</p>
            </div>
            <div className="w-12 h-12 bg-emerald-50 rounded-full flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-emerald-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <span className="text-zinc-500">Delivery rate:</span>
            <span className="text-zinc-900 font-medium ml-2">
              {stats.total > 0 ? Math.round((stats.sent / stats.total) * 100) : 0}%
            </span>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-zinc-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-zinc-500">Failed</p>
              <p className="text-3xl font-bold text-zinc-900 mt-1">{stats.failed}</p>
            </div>
            <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center">
              <XCircle className="w-6 h-6 text-red-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <span className="text-zinc-500">Bounce rate:</span>
            <span className="text-zinc-900 font-medium ml-2">
              {stats.total > 0 ? Math.round((stats.failed / stats.total) * 100) : 0}%
            </span>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-zinc-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-zinc-500">Opened</p>
              <p className="text-3xl font-bold text-zinc-900 mt-1">{stats.opened}</p>
            </div>
            <div className="w-12 h-12 bg-blue-50 rounded-full flex items-center justify-center">
              <Mail className="w-6 h-6 text-blue-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <span className="text-zinc-500">Open rate:</span>
            <span className="text-zinc-900 font-medium ml-2">
              {stats.sent > 0 ? Math.round((stats.opened / stats.sent) * 100) : 0}%
            </span>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-zinc-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-zinc-500">Clicked</p>
              <p className="text-3xl font-bold text-zinc-900 mt-1">{stats.clicked}</p>
            </div>
            <div className="w-12 h-12 bg-purple-50 rounded-full flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-purple-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <span className="text-zinc-500">Click rate:</span>
            <span className="text-zinc-900 font-medium ml-2">
              {stats.opened > 0 ? Math.round((stats.clicked / stats.opened) * 100) : 0}%
            </span>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-zinc-200">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
          <h2 className="text-lg font-semibold text-zinc-900">Email Performance</h2>
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedTemplate}
              onChange={(e) => setSelectedTemplate(e.target.value)}
              className="rounded-md border-zinc-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border py-1.5 px-3"
            >
              <option value="">All Templates</option>
              {templates.map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
            
            <div className="flex items-center bg-zinc-100 rounded-md p-1">
              <button
                onClick={() => setDateRange('7d')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${dateRange === '7d' ? 'bg-white shadow-sm text-zinc-900' : 'text-zinc-500 hover:text-zinc-700'}`}
              >
                7 Days
              </button>
              <button
                onClick={() => setDateRange('30d')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${dateRange === '30d' ? 'bg-white shadow-sm text-zinc-900' : 'text-zinc-500 hover:text-zinc-700'}`}
              >
                30 Days
              </button>
              <button
                onClick={() => setDateRange('custom')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${dateRange === 'custom' ? 'bg-white shadow-sm text-zinc-900' : 'text-zinc-500 hover:text-zinc-700'}`}
              >
                Custom
              </button>
            </div>

            {dateRange === 'custom' && (
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="rounded-md border-zinc-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-xs border py-1 px-2"
                />
                <span className="text-zinc-400">-</span>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="rounded-md border-zinc-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-xs border py-1 px-2"
                />
              </div>
            )}
          </div>
        </div>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={stats.chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorSent" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorFailed" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorOpened" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#71717a' }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: '#71717a' }} allowDecimals={false} />
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e4e7" />
              <Tooltip 
                contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #e4e4e7', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              />
              <Area type="monotone" dataKey="sent" stroke="#4f46e5" strokeWidth={2} fillOpacity={1} fill="url(#colorSent)" />
              <Area type="monotone" dataKey="opened" stroke="#2563eb" strokeWidth={2} fillOpacity={1} fill="url(#colorOpened)" />
              <Area type="monotone" dataKey="failed" stroke="#ef4444" strokeWidth={2} fillOpacity={1} fill="url(#colorFailed)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-zinc-200">
              <h2 className="text-lg font-semibold text-zinc-900">Send Quick Email</h2>
              <button onClick={() => setShowModal(false)} className="text-zinc-400 hover:text-zinc-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSendEmail} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700">Recipient (To)</label>
                <input
                  type="email"
                  required
                  value={emailForm.to}
                  onChange={(e) => setEmailForm({ ...emailForm, to: e.target.value })}
                  className="mt-1 block w-full rounded-md border-zinc-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border py-2 px-3"
                  placeholder="user@example.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700">Template (Optional)</label>
                <select
                  value={emailForm.templateId}
                  onChange={(e) => setEmailForm({ ...emailForm, templateId: e.target.value })}
                  className="mt-1 block w-full rounded-md border-zinc-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border py-2 px-3"
                >
                  <option value="">-- No Template --</option>
                  {templates.map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
              {!emailForm.templateId && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700">Subject</label>
                    <input
                      type="text"
                      required={!emailForm.templateId}
                      value={emailForm.subject}
                      onChange={(e) => setEmailForm({ ...emailForm, subject: e.target.value })}
                      className="mt-1 block w-full rounded-md border-zinc-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border py-2 px-3"
                      placeholder="Email Subject"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700">Body</label>
                    <textarea
                      required={!emailForm.templateId}
                      rows={6}
                      value={emailForm.body}
                      onChange={(e) => setEmailForm({ ...emailForm, body: e.target.value })}
                      className="mt-1 block w-full rounded-md border-zinc-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border py-2 px-3"
                      placeholder="Type your message here..."
                    />
                  </div>
                </>
              )}
              <div className="pt-4 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-zinc-300 rounded-md shadow-sm text-sm font-medium text-zinc-700 bg-white hover:bg-zinc-50"
                  disabled={sending}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sending}
                  className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
                >
                  {sending ? 'Sending...' : 'Send Email'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
