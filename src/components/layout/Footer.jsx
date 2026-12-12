import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="w-full bg-gray-50 border-t border-gray-200">
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Company Info */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              AgriConnect
            </h3>
            <p className="text-gray-600 text-sm mb-4">
              Connecting farmers directly to markets with AI-powered insights
              and tools.
            </p>
          </div>

          {/* Platform Links */}
          <div>
            <h4 className="text-base font-semibold text-gray-900 mb-4">
              Platform
            </h4>
            <ul className="space-y-2">
              <li>
                <Link
                  to="/produce-market"
                  className="text-gray-600 hover:text-green-600 text-sm"
                >
                  Produce Market
                </Link>
              </li>
              <li>
                <Link
                  to="/ai-consultation"
                  className="text-gray-600 hover:text-green-600 text-sm"
                >
                  AI Consultation
                </Link>
              </li>
              <li>
                <Link
                  to="/equipment"
                  className="text-gray-600 hover:text-green-600 text-sm"
                >
                  Equipment Exchange
                </Link>
              </li>
              <li>
                <Link
                  to="/agri-blog"
                  className="text-gray-600 hover:text-green-600 text-sm"
                >
                  Agri-Blog
                </Link>
              </li>
            </ul>
          </div>

          {/* Support Links */}
          <div>
            <h4 className="text-base font-semibold text-gray-900 mb-4">
              Support
            </h4>
            <ul className="space-y-2">
              <li>
                <Link
                  to="/help"
                  className="text-gray-600 hover:text-green-600 text-sm"
                >
                  Help Center
                </Link>
              </li>
              <li>
                <Link
                  to="/contact"
                  className="text-gray-600 hover:text-green-600 text-sm"
                >
                  Contact Us
                </Link>
              </li>
              <li>
                <Link
                  to="/guidelines"
                  className="text-gray-600 hover:text-green-600 text-sm"
                >
                  Farmer Guidelines
                </Link>
              </li>
              <li>
                <Link
                  to="/safety"
                  className="text-gray-600 hover:text-green-600 text-sm"
                >
                  Safety Tips
                </Link>
              </li>
            </ul>
          </div>

          {/* Company Links */}
          <div>
            <h4 className="text-base font-semibold text-gray-900 mb-4">
              Company
            </h4>
            <ul className="space-y-2">
              <li>
                <Link
                  to="/about"
                  className="text-gray-600 hover:text-green-600 text-sm"
                >
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  to="/privacy"
                  className="text-gray-600 hover:text-green-600 text-sm"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  to="/terms"
                  className="text-gray-600 hover:text-green-600 text-sm"
                >
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link
                  to="/careers"
                  className="text-gray-600 hover:text-green-600 text-sm"
                >
                  Careers
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Copyright */}
        <div className="border-t border-gray-200 mt-8 pt-8 text-center">
          <p className="text-gray-600 text-sm">
            © 2025 AgriConnect. All rights reserved. Empowering farmers,
            connecting markets.
          </p>
        </div>
      </div>
    </footer>
  );
}
