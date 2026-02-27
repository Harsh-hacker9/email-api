import React, { useEffect, useState } from 'react';
import { Check, CreditCard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface Plan {
  id: string;
  name: string;
  price: string;
  features: string[];
  recommended?: boolean;
}

const plans: Plan[] = [
  {
    id: 'free',
    name: 'Free Tier',
    price: '$0/mo',
    features: [
      'Up to 1,000 emails/month',
      'Basic templates',
      'Community support',
      '1 API Key'
    ]
  },
  {
    id: 'pro',
    name: 'Pro Plan',
    price: '$29/mo',
    recommended: true,
    features: [
      'Up to 50,000 emails/month',
      'Advanced templates & analytics',
      'Priority email support',
      '5 API Keys',
      'Custom domain tracking'
    ]
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 'Custom',
    features: [
      'Unlimited emails',
      'Dedicated account manager',
      'SLA & 24/7 phone support',
      'Unlimited API Keys',
      'SSO & Advanced Security'
    ]
  }
];

export default function Billing() {
  const { user } = useAuth();
  const [currentPlan, setCurrentPlan] = useState<string>('free');
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);

  useEffect(() => {
    fetchCurrentPlan();
  }, []);

  const fetchCurrentPlan = async () => {
    try {
      const res = await fetch('/api/billing/current-plan', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      if (res.ok) {
        setCurrentPlan(data.plan);
      }
    } catch (error) {
      console.error('Failed to fetch plan', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpgrade = async (planId: string) => {
    if (planId === currentPlan) return;
    
    setProcessing(planId);
    
    // Simulate payment processing
    setTimeout(async () => {
      try {
        const res = await fetch('/api/billing/upgrade', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('token')}` 
          },
          body: JSON.stringify({ plan: planId })
        });
        
        if (res.ok) {
          setCurrentPlan(planId);
          alert(`Successfully upgraded to ${plans.find(p => p.id === planId)?.name}!`);
        } else {
          alert('Failed to upgrade plan.');
        }
      } catch (error) {
        console.error(error);
        alert('An error occurred.');
      } finally {
        setProcessing(null);
      }
    }, 1500);
  };

  if (loading) {
    return <div className="p-8 text-center text-zinc-500">Loading billing info...</div>;
  }

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <h1 className="text-3xl font-bold text-zinc-900">Upgrade your plan</h1>
        <p className="mt-4 text-lg text-zinc-600">
          Choose the perfect plan for your needs. Upgrade or downgrade at any time.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {plans.map((plan) => {
          const isCurrent = currentPlan === plan.id;
          const isProcessing = processing === plan.id;
          
          return (
            <div 
              key={plan.id} 
              className={`relative bg-white rounded-2xl shadow-sm border ${
                plan.recommended ? 'border-indigo-500 ring-1 ring-indigo-500' : 'border-zinc-200'
              } p-8 flex flex-col`}
            >
              {plan.recommended && (
                <div className="absolute top-0 right-0 -mt-3 mr-3 px-3 py-1 bg-indigo-500 text-white text-xs font-bold uppercase tracking-wide rounded-full">
                  Recommended
                </div>
              )}
              
              <h3 className="text-xl font-semibold text-zinc-900">{plan.name}</h3>
              <div className="mt-4 flex items-baseline text-zinc-900">
                <span className="text-4xl font-extrabold tracking-tight">{plan.price}</span>
              </div>
              <p className="mt-1 text-sm text-zinc-500">Billed monthly</p>

              <ul className="mt-6 space-y-4 flex-1">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex">
                    <Check className="flex-shrink-0 w-5 h-5 text-emerald-500" />
                    <span className="ml-3 text-sm text-zinc-700">{feature}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() => handleUpgrade(plan.id)}
                disabled={isCurrent || !!processing}
                className={`mt-8 w-full py-3 px-4 rounded-lg text-sm font-semibold shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 transition-colors ${
                  isCurrent
                    ? 'bg-zinc-100 text-zinc-400 cursor-default'
                    : plan.recommended
                    ? 'bg-indigo-600 text-white hover:bg-indigo-700 focus:ring-indigo-500'
                    : 'bg-white text-indigo-600 border border-indigo-200 hover:bg-indigo-50 focus:ring-indigo-500'
                } ${processing ? 'opacity-75 cursor-wait' : ''}`}
              >
                {isProcessing ? 'Processing...' : isCurrent ? 'Current Plan' : 'Upgrade'}
              </button>
            </div>
          );
        })}
      </div>

      <div className="mt-16 bg-zinc-50 rounded-2xl p-8 border border-zinc-200">
        <div className="flex items-center mb-6">
          <CreditCard className="w-6 h-6 text-zinc-400 mr-3" />
          <h2 className="text-lg font-semibold text-zinc-900">Payment Method</h2>
        </div>
        <div className="flex items-center justify-between bg-white p-4 rounded-lg border border-zinc-200">
          <div className="flex items-center">
            <div className="w-10 h-6 bg-zinc-800 rounded flex items-center justify-center text-white text-xs font-bold mr-3">
              VISA
            </div>
            <div>
              <p className="text-sm font-medium text-zinc-900">•••• •••• •••• 4242</p>
              <p className="text-xs text-zinc-500">Expires 12/28</p>
            </div>
          </div>
          <button className="text-sm font-medium text-indigo-600 hover:text-indigo-500">
            Edit
          </button>
        </div>
        <p className="mt-4 text-xs text-zinc-500">
          This is a secure 256-bit SSL encrypted payment. Your card information is never stored on our servers.
        </p>
      </div>
    </div>
  );
}
