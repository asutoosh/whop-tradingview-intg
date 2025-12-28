'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface Step {
  id: string;
  label: string;
  status: 'pending' | 'loading' | 'success' | 'error';
  message?: string;
}

export default function ConnectPage() {
  const [username, setUsername] = useState('');
  const [steps, setSteps] = useState<Step[]>([
    { id: 'subscription', label: 'Checking WHOP subscription', status: 'pending' },
    { id: 'username', label: 'Verifying TradingView username', status: 'pending' },
    { id: 'access', label: 'Granting indicator access', status: 'pending' },
  ]);
  const [isStarted, setIsStarted] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateStep = (id: string, update: Partial<Step>) => {
    setSteps((prev) =>
      prev.map((step) => (step.id === id ? { ...step, ...update } : step))
    );
  };

  const simulateProcess = async () => {
    setIsStarted(true);
    setError(null);

    // Step 1: Check subscription
    updateStep('subscription', { status: 'loading' });
    await new Promise((r) => setTimeout(r, 1500));
    updateStep('subscription', { status: 'success', message: 'Active subscription found' });

    // Step 2: Verify username
    updateStep('username', { status: 'loading' });
    await new Promise((r) => setTimeout(r, 1200));
    
    if (!username.trim()) {
      updateStep('username', { status: 'error', message: 'Username is required' });
      setError('Please enter your TradingView username');
      return;
    }
    
    // Basic validation
    if (username.length < 3) {
      updateStep('username', { status: 'error', message: 'Invalid username format' });
      setError('Username must be at least 3 characters');
      return;
    }
    
    updateStep('username', { status: 'success', message: `Username: ${username}` });

    // Step 3: Grant access
    updateStep('access', { status: 'loading' });
    await new Promise((r) => setTimeout(r, 2000));
    updateStep('access', { status: 'success', message: 'Access granted successfully!' });

    setIsComplete(true);
  };

  const resetProcess = () => {
    setSteps([
      { id: 'subscription', label: 'Checking WHOP subscription', status: 'pending' },
      { id: 'username', label: 'Verifying TradingView username', status: 'pending' },
      { id: 'access', label: 'Granting indicator access', status: 'pending' },
    ]);
    setIsStarted(false);
    setIsComplete(false);
    setError(null);
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-8">
      {/* Background decoration */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/3 left-1/3 w-96 h-96 bg-primary-500/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/3 right-1/3 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl"></div>
      </div>

      <div className="relative z-10 w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-block mb-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center shadow-lg glow mx-auto">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
          </Link>
          <h1 className="text-2xl font-bold text-white mb-2">Connect Your Access</h1>
          <p className="text-gray-400">Link your TradingView account to receive indicator access</p>
        </div>

        {/* Main card */}
        <div className="glass rounded-2xl p-6">
          {/* Username input */}
          {!isStarted && (
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-300 mb-2">
                TradingView Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your TradingView username"
                className="w-full px-4 py-3 bg-dark-800/50 border border-dark-600 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
              />
              <p className="text-xs text-gray-500 mt-2">
                This is the username visible on your TradingView profile
              </p>
            </div>
          )}

          {/* Steps */}
          <div className="space-y-4">
            {steps.map((step, index) => (
              <div
                key={step.id}
                className={`flex items-center gap-4 p-4 rounded-xl transition-all duration-300 ${
                  step.status === 'loading'
                    ? 'bg-primary-500/10 border border-primary-500/30'
                    : step.status === 'success'
                    ? 'bg-emerald-500/10 border border-emerald-500/30'
                    : step.status === 'error'
                    ? 'bg-red-500/10 border border-red-500/30'
                    : 'bg-dark-800/30 border border-dark-700/50'
                }`}
              >
                {/* Status icon */}
                <div className="flex-shrink-0">
                  {step.status === 'pending' && (
                    <div className="w-8 h-8 rounded-full bg-dark-700 flex items-center justify-center">
                      <span className="text-gray-500 text-sm font-medium">{index + 1}</span>
                    </div>
                  )}
                  {step.status === 'loading' && (
                    <div className="w-8 h-8 rounded-full bg-primary-500/20 flex items-center justify-center">
                      <svg className="w-5 h-5 text-primary-400 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                      </svg>
                    </div>
                  )}
                  {step.status === 'success' && (
                    <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center">
                      <svg className="w-5 h-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                  )}
                  {step.status === 'error' && (
                    <div className="w-8 h-8 rounded-full bg-red-500/20 flex items-center justify-center">
                      <svg className="w-5 h-5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </div>
                  )}
                </div>

                {/* Step content */}
                <div className="flex-1 min-w-0">
                  <p className={`font-medium ${
                    step.status === 'success' ? 'text-emerald-400' :
                    step.status === 'error' ? 'text-red-400' :
                    step.status === 'loading' ? 'text-primary-400' :
                    'text-gray-400'
                  }`}>
                    {step.label}
                  </p>
                  {step.message && (
                    <p className="text-sm text-gray-500 mt-0.5 truncate">{step.message}</p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Error message */}
          {error && (
            <div className="mt-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl">
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          {/* Action buttons */}
          <div className="mt-6">
            {!isStarted && (
              <button
                onClick={simulateProcess}
                disabled={!username.trim()}
                className="w-full py-3 px-6 bg-gradient-to-r from-primary-500 to-primary-600 text-white font-semibold rounded-xl hover:from-primary-400 hover:to-primary-500 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:from-primary-500 disabled:hover:to-primary-600"
              >
                Connect Account
              </button>
            )}
            
            {isComplete && (
              <div className="text-center">
                <div className="mb-4 p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl">
                  <p className="text-emerald-400 font-medium">🎉 Access Granted Successfully!</p>
                  <p className="text-sm text-gray-400 mt-1">
                    You can now access the indicator in TradingView
                  </p>
                </div>
                <button
                  onClick={resetProcess}
                  className="text-primary-400 hover:text-primary-300 text-sm font-medium transition-colors"
                >
                  Connect another account
                </button>
              </div>
            )}

            {error && !isComplete && (
              <button
                onClick={resetProcess}
                className="w-full py-3 px-6 glass text-white font-semibold rounded-xl hover:bg-white/10 transition-all duration-300 mt-3"
              >
                Try Again
              </button>
            )}
          </div>
        </div>

        {/* Back link */}
        <div className="text-center mt-6">
          <Link href="/" className="text-gray-400 hover:text-white text-sm transition-colors">
            ← Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}
