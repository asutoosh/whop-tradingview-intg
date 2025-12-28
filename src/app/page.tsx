import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-8">
      {/* Background decoration */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-500/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl"></div>
      </div>

      {/* Main content */}
      <div className="relative z-10 text-center max-w-2xl">
        {/* Logo/Icon */}
        <div className="mb-8 flex justify-center">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center shadow-lg glow">
            <svg
              className="w-10 h-10 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 10V3L4 14h7v7l9-11h-7z"
              />
            </svg>
          </div>
        </div>

        {/* Title */}
        <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
          WHOP × TradingView
        </h1>
        <h2 className="text-xl md:text-2xl text-gray-400 mb-8">
          Automatic Indicator Access Manager
        </h2>

        {/* Description */}
        <p className="text-gray-300 mb-12 leading-relaxed">
          Seamlessly grant and revoke TradingView indicator access for your customers 
          when they purchase or cancel their WHOP subscriptions.
        </p>

        {/* Action buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/connect"
            className="px-8 py-4 bg-gradient-to-r from-primary-500 to-primary-600 text-white font-semibold rounded-xl hover:from-primary-400 hover:to-primary-500 transition-all duration-300 shadow-lg hover:shadow-primary-500/25 hover:scale-105"
          >
            Connect Your Account
          </Link>
          <Link
            href="/admin"
            className="px-8 py-4 glass text-white font-semibold rounded-xl hover:bg-white/10 transition-all duration-300"
          >
            Admin Dashboard
          </Link>
        </div>

        {/* Features */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: "🔐",
              title: "Secure Webhooks",
              desc: "WHOP-verified event handling",
            },
            {
              icon: "⚡",
              title: "Instant Access",
              desc: "Real-time indicator grants",
            },
            {
              icon: "🔄",
              title: "Multi-Account",
              desc: "Multiple TradingView accounts",
            },
          ].map((feature, i) => (
            <div key={i} className="glass rounded-xl p-6 text-left">
              <div className="text-3xl mb-3">{feature.icon}</div>
              <h3 className="font-semibold text-white mb-1">{feature.title}</h3>
              <p className="text-sm text-gray-400">{feature.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
