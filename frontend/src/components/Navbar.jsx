import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { formatAddress } from '../utils/contract';

function Navbar({ account, user, connectWallet, disconnectWallet, onLogout, loading }) {
  const location = useLocation();

  const isActive = (path) => {
    return location.pathname === path ? 'active' : '';
  };

  return (
    <nav className="navbar">
      <div className="navbar-content">
        <Link to="/" className="navbar-brand">
          🏦 LoanBond
        </Link>

        {user && account && (
          <ul className="navbar-links">
            <li>
              <Link to="/" className={isActive('/')}>
                Dashboard
              </Link>
            </li>
            <li>
              <Link to="/create" className={isActive('/create')}>
                Create Bond
              </Link>
            </li>
            <li>
              <Link to="/lender-bonds" className={isActive('/lender-bonds')}>
                As Lender
              </Link>
            </li>
            <li>
              <Link to="/borrower-bonds" className={isActive('/borrower-bonds')}>
                As Borrower
              </Link>
            </li>
            <li>
              <Link to="/pending" className={isActive('/pending')}>
                Pending
              </Link>
            </li>
          </ul>
        )}

        <div className="wallet-info">
          {user ? (
            <>
              <span className="user-name">👤 {user.fullName}</span>
              {account && (
                <span className="wallet-address">{formatAddress(account)}</span>
              )}
              <button
                className="btn-secondary"
                onClick={onLogout}
              >
                Logout
              </button>
            </>
          ) : (
            <Link to="/login" className="btn-primary">
              Login
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}

export default Navbar;

