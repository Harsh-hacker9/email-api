import { useEffect, useState } from 'react';
import { Mail, MessageSquare, Clock, User, Copy, Check } from 'lucide-react';
import { format } from 'date-fns';
import { useAuth } from '../context/AuthContext';

interface Submission {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
}

export default function ContactSubmissions() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    fetch('/api/contact/submissions', {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    })
      .then(res => res.json())
      .then(data => {
        setSubmissions(data);
        setLoading(false);
      })
      .catch(console.error);
  }, []);

  const publicLink = `${window.location.origin}/public/contact?user=${user?.id}`;

  const copyLink = () => {
    navigator.clipboard.writeText(publicLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-zinc-900">Contact Submissions</h1>
        <button 
          onClick={copyLink}
          className="flex items-center px-4 py-2 bg-white border border-zinc-200 text-zinc-700 rounded-md hover:bg-zinc-50 font-medium text-sm transition-colors"
        >
          {copied ? <Check className="w-4 h-4 mr-2 text-emerald-500" /> : <Copy className="w-4 h-4 mr-2" />}
          {copied ? 'Copied!' : 'Copy Public Form Link'}
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-zinc-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-zinc-500">Loading submissions...</div>
        ) : submissions.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 bg-zinc-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <MessageSquare className="w-8 h-8 text-zinc-400" />
            </div>
            <h3 className="text-lg font-medium text-zinc-900">No messages yet</h3>
            <p className="text-zinc-500 mt-1">Messages from your portfolio contact form will appear here.</p>
          </div>
        ) : (
          <div className="divide-y divide-zinc-200">
            {submissions.map((submission) => (
              <div key={submission.id} className="p-6 hover:bg-zinc-50 transition-colors">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-3">
                    <div className="bg-indigo-100 rounded-full p-2">
                      <User className="w-4 h-4 text-indigo-600" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-zinc-900">{submission.name}</h3>
                      <p className="text-xs text-zinc-500">{submission.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center text-xs text-zinc-400">
                    <Clock className="w-3 h-3 mr-1" />
                    {format(new Date(submission.createdAt), 'MMM d, yyyy HH:mm')}
                  </div>
                </div>
                <div className="mt-2 pl-11">
                  <p className="text-sm text-zinc-700 whitespace-pre-wrap">{submission.message}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
