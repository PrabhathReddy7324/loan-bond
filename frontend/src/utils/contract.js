import { ethers } from 'ethers';
import LoanBondArtifact from '../artifacts/contracts/LoanBond.sol/LoanBond.json';

// ⚠️ UPDATE THIS AFTER DEPLOYMENT
export const CONTRACT_ADDRESS = "0x5fbdb2315678afecb367f032d93f642f64180aa3";

export function getContract(signerOrProvider) {
  return new ethers.Contract(
    CONTRACT_ADDRESS,
    LoanBondArtifact.abi,
    signerOrProvider
  );
}

// Helper to get provider
export function getProvider() {
  if (window.ethereum) {
    return new ethers.BrowserProvider(window.ethereum);
  }
  throw new Error('No Web3 provider found');
}

// Helper to format address
export function formatAddress(address) {
  if (!address) return '';
  return `${address.substring(0, 6)}...${address.substring(38)}`;
}

// Helper to format ETH
export function formatEther(wei) {
  return ethers.formatEther(wei);
}

// Helper to format as INR (for display purposes)
export function formatINR(wei) {
  const value = parseFloat(ethers.formatEther(wei));
  return `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

// Helper to parse amount (same as parseEther for now)
export function parseAmount(amount) {
  return ethers.parseEther(amount.toString());
}

// Helper to parse ETH
export function parseEther(eth) {
  return ethers.parseEther(eth.toString());
}

// Helper to format mobile number
export function formatMobile(mobile) {
  if (!mobile) return 'Not registered';
  return mobile.replace(/(\d{5})(\d{5})/, '$1-$2');
}

// Validate mobile number (10 digits)
export function isValidMobile(mobile) {
  return /^\d{10}$/.test(mobile);
}

// Interest type mapping
export const InterestType = {
  SIMPLE: 0,
  COMPOUND: 1
};

// Bond status mapping
export const BondStatus = {
  PENDING: 0,
  ACTIVE: 1,
  REPAY_PENDING: 2,
  EXTEND_PENDING: 3,
  EXTENDED: 4,
  CLOSED: 5,
  CANCELLED: 6,
  EXPIRED: 7
};

// Get status name
export function getStatusName(status) {
  const names = {
    0: 'Pending',
    1: 'Active',
    2: 'Repay Pending',
    3: 'Extend Pending',
    4: 'Extended',
    5: 'Closed',
    6: 'Cancelled',
    7: 'Expired'
  };
  return names[status] || 'Unknown';
}

// Get status class
export function getStatusClass(status) {
  const classes = {
    0: 'status-pending',
    1: 'status-active',
    2: 'status-repay-pending',
    3: 'status-extend-pending',
    4: 'status-active',
    5: 'status-closed',
    6: 'status-cancelled',
    7: 'status-expired'
  };
  return classes[status] || '';
}
