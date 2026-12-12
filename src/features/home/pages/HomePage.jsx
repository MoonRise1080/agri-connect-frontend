import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import Button from "@/components/Button";
import HeroCarousel from "../components/HeroCarousel";

const Home = () => {
  return (
    <div className="flex flex-col items-center">
      <Navbar />
      <main className="flex-1 w-full">
        <div className="bg-gradient-to-br from-blue-50 to-green-50 py-16 lg:py-24">
          <div className="max-w-6xl mx-auto px-4">
            <div className="text-center mb-12">
              {/* Badge */}
              <div className="inline-flex items-center bg-green-100 text-green-800 px-4 py-2 rounded-full text-sm font-medium mb-6">
                <span className="mr-2">🌾</span>
                Connecting Farmers to Markets
              </div>

              {/* Main Heading */}
              <h1 className="text-4xl lg:text-6xl font-bold text-gray-900 mb-6">
                From Farm to Market,{" "}
                <span className="text-green-600">Directly Connected</span>
              </h1>

              {/* Subheading */}
              <p className="text-lg lg:text-xl text-gray-600 max-w-3xl mx-auto mb-8">
                AgriConnect eliminates middlemen, empowers farmers with
                AI-driven insights, and creates direct connections between
                producers and buyers for fair trade.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button
                  className="bg-green-600 hover:bg-brand-700 text-white px-8 py-3 rounded-lg text-lg font-medium"
                  to="/login"
                >
                  Start Selling Today
                </Button>
                <Button
                  className="bg-surface border border-green-600 text-green-600 hover:bg-green-50 px-8 py-3 rounded-lg text-lg font-medium"
                  to="/produce"
                >
                  Browse Fresh Produce
                </Button>
              </div>
            </div>

            {/* Hero Image */}
            <div className="relative max-w-6xl mx-auto">
              <HeroCarousel />
            </div>
          </div>
        </div>

        <div className="max-w-6xl mx-auto border border-gray-200 mt-8 mb-8 pt-8 pb-8 grid grid-cols-2 md:grid-cols-4 gap-8 text-center rounded-2xl">
          <div>
            <div className="text-3xl font-bold text-green-600">10,000+</div>
            <div className="text-sm text-gray-600">Active Farmers</div>
          </div>
          <div>
            <div className="text-3xl font-bold text-green-600">50,000+</div>
            <div className="text-sm text-gray-600">Products Listed</div>
          </div>
          <div>
            <div className="text-3xl font-bold text-green-600">100,000+</div>
            <div className="text-sm text-gray-600">Successful Trades</div>
          </div>
          <div>
            <div className="text-3xl font-bold text-green-600">25,000+</div>
            <div className="text-sm text-gray-600">AI Consultations</div>
          </div>
        </div>

        {/* Features Section */}
        <div className="py-16 lg:py-24 bg-surface">
          <div className="max-w-6xl mx-auto px-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {/* Feature 1 */}
              <div className="text-center p-6 rounded-xl bg-green-50 border border-green-100">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg
                    className="w-8 h-8 text-green-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                    />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Direct Market Access
                </h3>
                <p className="text-sm text-gray-600">
                  Sell your produce directly to consumers and wholesalers
                  without middlemen
                </p>
              </div>

              {/* Feature 2 */}
              <div className="text-center p-6 rounded-xl bg-green-50 border border-green-100">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg
                    className="w-8 h-8 text-green-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                    />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  AI Consultation
                </h3>
                <p className="text-sm text-gray-600">
                  Get instant advice on crop diseases, soil issues, and farming
                  techniques
                </p>
              </div>

              {/* Feature 3 */}
              <div className="text-center p-6 rounded-xl bg-green-50 border border-green-100">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg
                    className="w-8 h-8 text-green-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                    />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Market Insights
                </h3>
                <p className="text-sm text-gray-600">
                  Stay informed with real-time pricing trends and agricultural
                  updates
                </p>
              </div>

              {/* Feature 4 */}
              <div className="text-center p-6 rounded-xl bg-green-50 border border-green-100">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg
                    className="w-8 h-8 text-green-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                    />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Community Hub
                </h3>
                <p className="text-sm text-gray-600">
                  Connect with other farmers and share knowledge and equipment
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Home;
