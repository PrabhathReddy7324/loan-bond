import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import { ethers } from 'ethers';
import './App.css';

// Import components
import Navbar from './components/Navbar';
import Dashboard from './components/Dashboard';
import CreateBond from './components/CreateBond';
import LenderBonds from './components/LenderBonds';
import BorrowerBonds from './components/BorrowerBonds';
import PendingActions from './components/PendingActions';

// Import pages
import Login from './pages/Login';
import Register from './pages/Register';

// Import contract utilities
import { getContract } from './utils/contract';

function App() {
  const [account, setAccount] = useState('');
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [contract, setContract] = useState(null);
  const [loading, setLoading] = useState(false);
  const [networkError, setNetworkError] = useState('');
  const [user, setUser] = useState(null);

  // Check for existing login on mount
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const storedToken = localStorage.getItem('token');
    if (storedUser && storedToken) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    disconnectWallet();
  };

  // Connect wallet
  const connectWallet = async () => {
    try {
      if (!window.ethereum) {
        alert('Please install MetaMask!');
        return;
      }

      setLoading(true);
      setNetworkError('');

      // Request account access
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts'
      });

      // Get provider and signer
      const web3Provider = new ethers.BrowserProvider(window.ethereum);

      // Get network
      const network = await web3Provider.getNetwork();

      // Check if on Hardhat network, if not, try to switch
      if (network.chainId !== 31337n) {
        try {
          // Try to switch to Hardhat network
          await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: '0x7A69' }], // 31337 in hex
          });
        } catch (switchError) {
          // If the network doesn't exist, add it
          if (switchError.code === 4902) {
            try {
              await window.ethereum.request({
                method: 'wallet_addEthereumChain',
                params: [{
                  chainId: '0x7A69',
                  chainName: 'Hardhat Local',
                  nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 },
                  rpcUrls: ['http://127.0.0.1:8545'],
                }],
              });
            } catch (addError) {
              setNetworkError('Failed to add Hardhat network. Please add it manually.');
              setLoading(false);
              return;
            }
          } else {
            setNetworkError('Please switch to Hardhat Local network (Chain ID: 31337)');
            setLoading(false);
            return;
          }
        }

        // Get updated provider after network switch
        const updatedProvider = new ethers.BrowserProvider(window.ethereum);
        const updatedSigner = await updatedProvider.getSigner();
        const contractInstance = getContract(updatedSigner);

        setAccount(accounts[0]);
        setProvider(updatedProvider);
        setSigner(updatedSigner);
        setContract(contractInstance);
        setNetworkError('');
        setLoading(false);
        console.log('Connected:', accounts[0]);
        return;
      }

      const web3Signer = await web3Provider.getSigner();

      // Get contract instance
      const contractInstance = getContract(web3Signer);

      setAccount(accounts[0]);
      setProvider(web3Provider);
      setSigner(web3Signer);
      setContract(contractInstance);

      console.log('Connected:', accounts[0]);
      setLoading(false);

    } catch (error) {
      console.error('Error connecting wallet:', error);
      setNetworkError('Failed to connect wallet');
      setLoading(false);
    }
  };

  // Disconnect wallet
  const disconnectWallet = () => {
    setAccount('');
    setProvider(null);
    setSigner(null);
    setContract(null);
  };

  // Protected Route component
  const ProtectedRoute = ({ children }) => {
    if (!user) {
      return <Navigate to="/login" replace />;
    }
    return children;
  };


  // Handle account changes and auto-reconnect on page load
  useEffect(() => {
    const checkConnection = async () => {
      if (window.ethereum) {
        try {
          // Check if already connected
          const accounts = await window.ethereum.request({ method: 'eth_accounts' });
          if (accounts.length > 0) {
            // Auto-reconnect if already authorized
            connectWallet();
          }
        } catch (error) {
          console.error('Error checking connection:', error);
        }
      }
    };

    checkConnection();

    if (window.ethereum) {
      window.ethereum.on('accountsChanged', (accounts) => {
        if (accounts.length > 0) {
          setAccount(accounts[0]);
          connectWallet();
        } else {
          disconnectWallet();
        }
      });

      window.ethereum.on('chainChanged', () => {
        window.location.reload();
      });
    }

    return () => {
      if (window.ethereum) {
        window.ethereum.removeAllListeners('accountsChanged');
        window.ethereum.removeAllListeners('chainChanged');
      }
    };
  }, []);

  return (
    <Router>
      <div className="App">
        <Navbar
          account={account}
          user={user}
          connectWallet={connectWallet}
          disconnectWallet={disconnectWallet}
          onLogout={handleLogout}
          loading={loading}
        />

        {networkError && (
          <div className="error-banner">
            ⚠️ {networkError}
          </div>
        )}

        <div className="container">
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={
              user ? <Navigate to="/" replace /> : <Login onLogin={handleLogin} />
            } />
            <Route path="/register" element={
              user ? <Navigate to="/" replace /> : <Register onLogin={handleLogin} />
            } />

            {/* Protected routes - require login */}
            <Route path="/" element={
              <ProtectedRoute>
                {!account ? (
                  <div className="connect-prompt">
                    <h1>🏦 Loan Bond System</h1>
                    <p>Welcome, {user?.fullName}! Connect your wallet to continue.</p>
                    <button
                      className="btn-primary btn-large"
                      onClick={connectWallet}
                      disabled={loading}
                    >
                      {loading ? 'Connecting...' : 'Connect Wallet'}
                    </button>
                  </div>
                ) : (
                  <Dashboard contract={contract} account={account} provider={provider} />
                )}
              </ProtectedRoute>
            } />
            <Route path="/create" element={
              <ProtectedRoute>
                <CreateBond contract={contract} account={account} />
              </ProtectedRoute>
            } />
            <Route path="/lender-bonds" element={
              <ProtectedRoute>
                <LenderBonds contract={contract} account={account} />
              </ProtectedRoute>
            } />
            <Route path="/borrower-bonds" element={
              <ProtectedRoute>
                <BorrowerBonds contract={contract} account={account} />
              </ProtectedRoute>
            } />
            <Route path="/pending" element={
              <ProtectedRoute>
                <PendingActions contract={contract} account={account} />
              </ProtectedRoute>
            } />
          </Routes>
        </div>

        <footer className="footer">
          <p>Built with ❤️ on Ethereum</p>
        </footer>
      </div>
    </Router>
  );
}

export default App;

