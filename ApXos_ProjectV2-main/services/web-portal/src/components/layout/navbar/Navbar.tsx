import React, { useState } from "react";
import { Menu, X } from "lucide-react";

const Navbar: React.FC = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  return (
  <nav className="fixed top-0 left-0 right-0 z-50 w-full navbar-blur bg-white/80 backdrop-blur-md border-b border-gray-200">
    <div className="mx-auto w-full px-2 sm:px-2 md:px-6 lg:px-8">
      <div className="flex h-16 items-center justify-between">
        {/* Logo */}
        <div className="flex-shrink-0">
  <a className="flex items-center gap-3" href="/">
    <div className="relative flex-shrink-0">
      <img
        src="/assets/logo-redsys.png"
        alt="Logo"
        className="h-12 w-12 rounded-lg object-cover"
      />
    </div>
    <div className="flex items-center">
      <span className="select-none font-mono font-bold text-2xl leading-none tracking-wider transition-colors duration-200 text-black">
        AP
        <span className="text-red-600">X</span>
        OS
      </span>
    </div>
  </a>
</div>

        {/* Desktop Navigation */}
        <div className="hidden md:block">
          <ul className="flex items-center">
            <li>
              <a
                className="flex items-center gap-2 px-4 py-4 font-semibold text-white text-lg transition-colors hover:text-gray-200 cursor-pointer"
                href="#"
                onClick={(e) => e.preventDefault()}
              >
                Contact
              </a>
            </li>
            <li>
              <a
                className="flex items-center gap-2 px-4 py-4 font-semibold text-white text-lg transition-colors hover:text-gray-200 cursor-pointer"
                href="#"
                onClick={(e) => e.preventDefault()}
              >
                Docs
              </a>
            </li>
            <li>
              <a
                className="flex items-center gap-2 px-4 py-4 font-semibold text-white text-lg transition-colors hover:text-gray-200"
                href="/dashboard"
              >
                Dashboard
              </a>
            </li>
          </ul>
        </div>

        {/* Mobile Menu Button */}
        <button
          aria-label="Toggle mobile menu"
          className="group relative rounded-lg border border-transparent p-2.5 transition-all duration-200 hover:border-gray-300 hover:bg-gray-100 active:bg-gray-200 md:hidden"
          type="button"
          onClick={toggleMobileMenu}
        >
          <div className="relative h-6 w-6">
            <Menu
              className={`absolute inset-0 h-6 w-6 transition-all duration-300 ease-out ${
                isMobileMenuOpen
                  ? "-rotate-90 scale-90 opacity-0"
                  : "rotate-0 scale-100 opacity-100"
              }`}
              aria-hidden="true"
            />
            <X
              className={`absolute inset-0 h-6 w-6 transition-all duration-300 ease-out ${
                isMobileMenuOpen
                  ? "rotate-0 scale-100 opacity-100"
                  : "-rotate-90 scale-90 opacity-0"
              }`}
              aria-hidden="true"
            />
          </div>
        </button>
      </div>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden">
          <div className="px-2 pt-2 pb-3 space-y-1 border-t border-gray-200">
            <a
              className="block px-3 py-3 text-lg font-semibold text-white hover:text-gray-200 hover:bg-gray-100/10 rounded-md transition-colors cursor-pointer"
              href="#"
              onClick={(e) => {
                e.preventDefault();
                setIsMobileMenuOpen(false);
              }}
            >
              Contact
            </a>
            <a
              className="block px-3 py-3 text-lg font-semibold text-white hover:text-gray-200 hover:bg-gray-100/10 rounded-md transition-colors cursor-pointer"
              href="#"
              onClick={(e) => {
                e.preventDefault();
                setIsMobileMenuOpen(false);
              }}
            >
              Docs
            </a>
            <a
              className="block px-3 py-3 text-lg font-semibold text-white hover:text-gray-200 hover:bg-gray-100/10 rounded-md transition-colors"
              href="/dashboard"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Dashboard
            </a>
          </div>
        </div>
      )}
    </div>
  </nav>
);
};

export default Navbar;
