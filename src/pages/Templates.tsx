import { useEffect, useState } from 'react';
import React from 'react';
import { Plus, Edit2, Trash2, Mail, X, Send, Eye, Smartphone, Monitor } from 'lucide-react';
import { format } from 'date-fns';
import RichTextEditor from '../components/RichTextEditor';

interface Template {
  id: string;
  name: string;
  subject: string;
  category: string;
  createdAt: string;
  body: string;
}

export default function Templates() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [newTemplate, setNewTemplate] = useState({ name: '', subject: '', category: 'custom', body: '' });
  const [broadcasting, setBroadcasting] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [previewContent, setPreviewContent] = useState('');

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = () => {
    fetch('/api/templates', {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    })
      .then(res => res.json())
      .then(data => {
        setTemplates(data);
        setLoading(false);
      })
      .catch(console.error);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this template?')) return;
    try {
      await fetch(`/api/templates/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      fetchTemplates();
    } catch (error) {
      console.error(error);
    }
  };

  const handleBroadcast = async (templateId: string) => {
    if (!confirm('Are you sure you want to send this template to ALL active subscribers?')) return;
    setBroadcasting(templateId);
    try {
      const res = await fetch('/api/emails/send-bulk', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}` 
        },
        body: JSON.stringify({ templateId })
      });
      const data = await res.json();
      if (res.ok) {
        alert(`Successfully sent to ${data.count} subscribers!`);
      } else {
        alert(`Error: ${data.error}`);
      }
    } catch (error) {
      console.error(error);
      alert('Failed to broadcast email');
    } finally {
      setBroadcasting(null);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetch('/api/templates', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}` 
        },
        body: JSON.stringify(newTemplate)
      });
      setShowModal(false);
      setNewTemplate({ name: '', subject: '', category: 'custom', body: '' });
      fetchTemplates();
    } catch (error) {
      console.error(error);
    }
  };

  const handlePreview = (content: string) => {
    setPreviewContent(content);
    setShowPreview(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-zinc-900">Email Templates</h1>
        <button 
          onClick={() => setShowModal(true)}
          className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 font-medium text-sm transition-colors"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Template
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-zinc-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-zinc-500">Loading templates...</div>
        ) : templates.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 bg-zinc-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Mail className="w-8 h-8 text-zinc-400" />
            </div>
            <h3 className="text-lg font-medium text-zinc-900">No templates yet</h3>
            <p className="text-zinc-500 mt-1">Create your first email template to get started.</p>
          </div>
        ) : (
          <table className="min-w-full divide-y divide-zinc-200">
            <thead className="bg-zinc-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-zinc-500 uppercase tracking-wider">Name</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-zinc-500 uppercase tracking-wider">Subject</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-zinc-500 uppercase tracking-wider">Category</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-zinc-500 uppercase tracking-wider">Created At</th>
                <th scope="col" className="relative px-6 py-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-zinc-200">
              {templates.map((template) => (
                <tr key={template.id} className="hover:bg-zinc-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-zinc-900">{template.name}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-zinc-500">{template.subject}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-indigo-100 text-indigo-800">
                      {template.category}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-500">
                    {format(new Date(template.createdAt), 'MMM d, yyyy')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button 
                      onClick={() => handlePreview(template.body)}
                      className="text-zinc-600 hover:text-zinc-900 mr-4"
                      title="Preview"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => handleBroadcast(template.id)} 
                      disabled={broadcasting === template.id}
                      className="text-indigo-600 hover:text-indigo-900 mr-4 disabled:opacity-50"
                      title="Broadcast to all subscribers"
                    >
                      {broadcasting === template.id ? 'Sending...' : <Send className="w-4 h-4" />}
                    </button>
                    <button onClick={() => handleDelete(template.id)} className="text-red-600 hover:text-red-900">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-zinc-200">
              <h2 className="text-lg font-semibold text-zinc-900">Create Template</h2>
              <button onClick={() => setShowModal(false)} className="text-zinc-400 hover:text-zinc-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <form id="create-template-form" onSubmit={handleCreate} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700">Template Name</label>
                    <input
                      type="text"
                      required
                      value={newTemplate.name}
                      onChange={(e) => setNewTemplate({ ...newTemplate, name: e.target.value })}
                      className="mt-1 block w-full rounded-md border-zinc-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border py-2 px-3"
                      placeholder="e.g. Welcome Email"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700">Category</label>
                    <select
                      value={newTemplate.category}
                      onChange={(e) => setNewTemplate({ ...newTemplate, category: e.target.value })}
                      className="mt-1 block w-full rounded-md border-zinc-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border py-2 px-3"
                    >
                      <option value="custom">Custom</option>
                      <option value="welcome">Welcome</option>
                      <option value="newsletter">Newsletter</option>
                      <option value="otp">OTP</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700">Subject Line</label>
                  <input
                    type="text"
                    required
                    value={newTemplate.subject}
                    onChange={(e) => setNewTemplate({ ...newTemplate, subject: e.target.value })}
                    className="mt-1 block w-full rounded-md border-zinc-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border py-2 px-3"
                    placeholder="Welcome to {{company}}!"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-medium text-zinc-700">HTML Body</label>
                    <button
                      type="button"
                      onClick={() => handlePreview(newTemplate.body)}
                      className="text-sm text-indigo-600 hover:text-indigo-500 flex items-center"
                    >
                      <Eye className="w-3 h-3 mr-1" />
                      Preview
                    </button>
                  </div>
                  <RichTextEditor
                    value={newTemplate.body}
                    onChange={(val) => setNewTemplate({ ...newTemplate, body: val })}
                    className="min-h-[300px]"
                  />
                  <p className="mt-1 text-xs text-zinc-500">
                    Supported variables: {'{{name}}'}, {'{{email}}'}, {'{{company}}'}
                  </p>
                </div>
              </form>
            </div>
            <div className="p-6 border-t border-zinc-200 bg-zinc-50 flex justify-end space-x-3">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 border border-zinc-300 rounded-md shadow-sm text-sm font-medium text-zinc-700 bg-white hover:bg-zinc-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="create-template-form"
                className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
              >
                Save Template
              </button>
            </div>
          </div>
        </div>
      )}

      {showPreview && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center z-[60]">
          <div className="bg-zinc-100 rounded-xl shadow-2xl w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden">
            <div className="bg-white border-b border-zinc-200 p-4 flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <h3 className="text-lg font-semibold text-zinc-900">Preview</h3>
                <div className="flex bg-zinc-100 rounded-lg p-1 border border-zinc-200">
                  <button
                    onClick={() => setPreviewMode('desktop')}
                    className={`p-2 rounded-md transition-all ${
                      previewMode === 'desktop' 
                        ? 'bg-white shadow text-indigo-600' 
                        : 'text-zinc-500 hover:text-zinc-700'
                    }`}
                    title="Desktop View"
                  >
                    <Monitor className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => setPreviewMode('mobile')}
                    className={`p-2 rounded-md transition-all ${
                      previewMode === 'mobile' 
                        ? 'bg-white shadow text-indigo-600' 
                        : 'text-zinc-500 hover:text-zinc-700'
                    }`}
                    title="Mobile View"
                  >
                    <Smartphone className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <button 
                onClick={() => setShowPreview(false)}
                className="text-zinc-400 hover:text-zinc-600 p-2 hover:bg-zinc-100 rounded-full transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="flex-1 overflow-auto p-8 flex justify-center bg-zinc-100">
              <div 
                className={`bg-white shadow-lg transition-all duration-300 overflow-hidden flex flex-col ${
                  previewMode === 'mobile' 
                    ? 'w-[375px] h-[667px] rounded-[3rem] border-[8px] border-zinc-800' 
                    : 'w-full max-w-4xl h-full rounded-lg border border-zinc-200'
                }`}
              >
                {previewMode === 'mobile' && (
                  <div className="h-6 bg-zinc-800 w-full flex justify-center items-center">
                    <div className="w-16 h-4 bg-black rounded-b-xl"></div>
                  </div>
                )}
                
                <div className="flex-1 overflow-y-auto bg-white">
                  <div 
                    className="prose max-w-none p-4"
                    dangerouslySetInnerHTML={{ __html: previewContent || '<p class="text-zinc-400 italic text-center mt-10">No content to preview</p>' }} 
                  />
                </div>

                {previewMode === 'mobile' && (
                  <div className="h-2 bg-zinc-800 w-full"></div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
