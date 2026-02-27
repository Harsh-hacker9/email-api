import { useState } from 'react';
import { Copy, Check, Terminal, Server } from 'lucide-react';

export default function DeveloperDocs() {
  const [copied, setCopied] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'curl' | 'node' | 'python'>('curl');

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(text);
    setTimeout(() => setCopied(null), 2000);
  };

  const baseUrl = window.location.origin;

  const endpoints = [
    {
      title: 'Send Email',
      method: 'POST',
      path: '/api/emails/send',
      description: 'Send a transactional email to a recipient.',
      params: [
        { name: 'to', type: 'string', required: true, desc: 'Recipient email address' },
        { name: 'subject', type: 'string', required: true, desc: 'Email subject line' },
        { name: 'body', type: 'string', required: true, desc: 'HTML content of the email' },
      ],
      examples: {
        curl: `curl -X POST ${baseUrl}/api/emails/send \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: YOUR_API_KEY" \\
  -d '{
    "to": "user@example.com",
    "subject": "Welcome!",
    "body": "<h1>Hello World</h1>"
  }'`,
        node: `const response = await fetch('${baseUrl}/api/emails/send', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-api-key': 'YOUR_API_KEY'
  },
  body: JSON.stringify({
    to: 'user@example.com',
    subject: 'Welcome!',
    body: '<h1>Hello World</h1>'
  })
});

const data = await response.json();
console.log(data);`,
        python: `import requests

url = "${baseUrl}/api/emails/send"
headers = {
    "Content-Type": "application/json",
    "x-api-key": "YOUR_API_KEY"
}
data = {
    "to": "user@example.com",
    "subject": "Welcome!",
    "body": "<h1>Hello World</h1>"
}

response = requests.post(url, json=data, headers=headers)
print(response.json())`
      }
    },
    {
      title: 'Send OTP',
      method: 'POST',
      path: '/api/otp/send',
      description: 'Send a One-Time Password (OTP) to an email address.',
      params: [
        { name: 'email', type: 'string', required: true, desc: 'Recipient email address' },
      ],
      examples: {
        curl: `curl -X POST ${baseUrl}/api/otp/send \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: YOUR_API_KEY" \\
  -d '{
    "email": "user@example.com"
  }'`,
        node: `const response = await fetch('${baseUrl}/api/otp/send', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-api-key': 'YOUR_API_KEY'
  },
  body: JSON.stringify({
    email: 'user@example.com'
  })
});

const data = await response.json();
console.log(data);`,
        python: `import requests

url = "${baseUrl}/api/otp/send"
headers = {
    "Content-Type": "application/json",
    "x-api-key": "YOUR_API_KEY"
}
data = {
    "email": "user@example.com"
}

response = requests.post(url, json=data, headers=headers)
print(response.json())`
      }
    },
    {
      title: 'Verify OTP',
      method: 'POST',
      path: '/api/otp/verify',
      description: 'Verify a One-Time Password (OTP).',
      params: [
        { name: 'email', type: 'string', required: true, desc: 'User email address' },
        { name: 'code', type: 'string', required: true, desc: 'The 6-digit OTP code' },
      ],
      examples: {
        curl: `curl -X POST ${baseUrl}/api/otp/verify \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: YOUR_API_KEY" \\
  -d '{
    "email": "user@example.com",
    "code": "123456"
  }'`,
        node: `const response = await fetch('${baseUrl}/api/otp/verify', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-api-key': 'YOUR_API_KEY'
  },
  body: JSON.stringify({
    email: 'user@example.com',
    code: '123456'
  })
});

const data = await response.json();
console.log(data);`,
        python: `import requests

url = "${baseUrl}/api/otp/verify"
headers = {
    "Content-Type": "application/json",
    "x-api-key": "YOUR_API_KEY"
}
data = {
    "email": "user@example.com",
    "code": "123456"
}

response = requests.post(url, json=data, headers=headers)
print(response.json())`
      }
    }
  ];

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Developer API</h1>
          <p className="text-zinc-500 mt-1">Integrate email and OTP functionality into your applications.</p>
        </div>
        <div className="flex space-x-2 bg-white p-1 rounded-lg border border-zinc-200">
          {(['curl', 'node', 'python'] as const).map((lang) => (
            <button
              key={lang}
              onClick={() => setActiveTab(lang)}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                activeTab === lang
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-zinc-600 hover:bg-zinc-50'
              }`}
            >
              {lang === 'curl' ? 'cURL' : lang === 'node' ? 'Node.js' : 'Python'}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-6">
        <div className="flex items-start">
          <div className="flex-shrink-0">
            <Server className="h-6 w-6 text-indigo-600" />
          </div>
          <div className="ml-4">
            <h3 className="text-lg font-medium text-indigo-900">Authentication</h3>
            <p className="mt-1 text-indigo-700">
              All API requests must include your API Key in the <code className="bg-indigo-100 px-1 py-0.5 rounded text-indigo-900 font-mono text-sm">x-api-key</code> header.
            </p>
            <div className="mt-4">
              <a href="/settings" className="text-sm font-medium text-indigo-600 hover:text-indigo-500">
                Manage API Keys &rarr;
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-6">
        <div className="flex items-start">
          <div className="flex-shrink-0">
            <Server className="h-6 w-6 text-emerald-600" />
          </div>
          <div className="ml-4">
            <h3 className="text-lg font-medium text-emerald-900">Custom SMTP Configuration</h3>
            <p className="mt-1 text-emerald-700">
              To send emails using your own provider (e.g., Gmail, Outlook), you need to configure SMTP settings in the <a href="/settings" className="underline">Settings</a> page.
            </p>
            <div className="mt-4 space-y-2 text-sm text-emerald-800">
              <p className="font-semibold">For Gmail Users:</p>
              <ul className="list-disc list-inside space-y-1 ml-2">
                <li>Go to your Google Account Security settings.</li>
                <li>Enable <strong>2-Step Verification</strong> if not already enabled.</li>
                <li>Search for <strong>App Passwords</strong>.</li>
                <li>Create a new App Password (select "Mail" and your device).</li>
                <li>Use your Gmail address as the username and the 16-character App Password as the password in our SMTP settings.</li>
              </ul>
              <p className="mt-2 text-xs text-emerald-600">
                Note: Do not use your regular Gmail password. It will not work if 2FA is enabled.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-12">
        {endpoints.map((endpoint, index) => (
          <div key={index} className="border-t border-zinc-200 pt-8 first:border-0 first:pt-0">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div>
                <div className="flex items-center space-x-3 mb-4">
                  <span className={`px-2 py-1 text-xs font-bold rounded uppercase ${
                    endpoint.method === 'GET' ? 'bg-blue-100 text-blue-700' :
                    endpoint.method === 'POST' ? 'bg-emerald-100 text-emerald-700' :
                    endpoint.method === 'DELETE' ? 'bg-red-100 text-red-700' :
                    'bg-zinc-100 text-zinc-700'
                  }`}>
                    {endpoint.method}
                  </span>
                  <h2 className="text-xl font-semibold text-zinc-900">{endpoint.title}</h2>
                </div>
                
                <code className="block bg-zinc-100 p-3 rounded-md text-sm font-mono text-zinc-700 mb-4 break-all">
                  {endpoint.path}
                </code>

                <p className="text-zinc-600 mb-6">{endpoint.description}</p>

                <h3 className="text-sm font-semibold text-zinc-900 mb-3 uppercase tracking-wider">Parameters</h3>
                <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
                  <table className="min-w-full divide-y divide-zinc-200">
                    <thead className="bg-zinc-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase tracking-wider">Name</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase tracking-wider">Type</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase tracking-wider">Description</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-zinc-200">
                      {endpoint.params.map((param, i) => (
                        <tr key={i}>
                          <td className="px-4 py-3 text-sm font-mono text-indigo-600">
                            {param.name}
                            {param.required && <span className="ml-1 text-red-500">*</span>}
                          </td>
                          <td className="px-4 py-3 text-sm text-zinc-500">{param.type}</td>
                          <td className="px-4 py-3 text-sm text-zinc-700">{param.desc}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <div className="bg-zinc-900 rounded-xl overflow-hidden shadow-lg">
                  <div className="flex items-center justify-between px-4 py-3 bg-zinc-800 border-b border-zinc-700">
                    <div className="flex items-center space-x-2">
                      <Terminal className="w-4 h-4 text-zinc-400" />
                      <span className="text-xs font-medium text-zinc-400 uppercase">{activeTab} Example</span>
                    </div>
                    <button
                      onClick={() => copyToClipboard(endpoint.examples[activeTab])}
                      className="text-zinc-400 hover:text-white transition-colors"
                    >
                      {copied === endpoint.examples[activeTab] ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                  <div className="p-4 overflow-x-auto">
                    <pre className="text-sm font-mono text-zinc-300 leading-relaxed">
                      {endpoint.examples[activeTab]}
                    </pre>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
