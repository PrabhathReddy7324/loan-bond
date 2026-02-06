import React, { useState, useEffect } from 'react';
import {
  formatAddress,
  formatEther,
  formatINR,
  formatMobile,
  getStatusName,
  getStatusClass
} from '../utils/contract';
import {
  formatDate,
  formatTimeRemaining,
  getCompoundFrequencyName,
  dateToTimestamp
} from '../utils/calculations';

function BondCard({ bond, account, contract, onUpdate }) {
  const [currentAmount, setCurrentAmount] = useState('0');
  const [lenderMobile, setLenderMobile] = useState('');
  const [borrowerMobile, setBorrowerMobile] = useState('');
  const [loading, setLoading] = useState(false);
  const [showExtensionModal, setShowExtensionModal] = useState(false);
  const [extensionData, setExtensionData] = useState({
    newExpiryDate: '',
    newInterestRate: ''
  });

  useEffect(() => {
    loadCurrentAmount();
    loadMobileNumbers();
  }, [bond]);

  // Set default extension date
  useEffect(() => {
    if (showExtensionModal) {
      const currentExpiry = new Date(Number(bond.expiryDate) * 1000);
      currentExpiry.setMonth(currentExpiry.getMonth() + 1);
      setExtensionData({
        newExpiryDate: currentExpiry.toISOString().split('T')[0],
        newInterestRate: (Number(bond.interestRate) / 100).toFixed(2)
      });
    }
  }, [showExtensionModal, bond]);

  const loadCurrentAmount = async () => {
    try {
      const amount = await contract.calculateCurrentAmount(bond.id);
      setCurrentAmount(formatINR(amount));
    } catch (error) {
      console.error('Error calculating amount:', error);
    }
  };

  const loadMobileNumbers = async () => {
    try {
      const lMobile = await contract.getMobile(bond.lender);
      const bMobile = await contract.getMobile(bond.borrower);
      setLenderMobile(lMobile);
      setBorrowerMobile(bMobile);
    } catch (error) {
      console.error('Error loading mobile numbers:', error);
    }
  };

  const handleAction = async (action, ...args) => {
    try {
      setLoading(true);
      const tx = await contract[action](bond.id, ...args);
      await tx.wait();
      alert('Transaction successful!');
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error('Transaction failed:', error);
      alert('Transaction failed: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleExtensionSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const newExpiryTs = dateToTimestamp(extensionData.newExpiryDate);
      const newRateBps = Math.floor(parseFloat(extensionData.newInterestRate) * 100);

      const tx = await contract.proposeExtension(bond.id, newExpiryTs, newRateBps);
      await tx.wait();

      alert('Extension proposed successfully!');
      setShowExtensionModal(false);
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error('Extension proposal failed:', error);
      alert('Failed to propose extension: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelBond = async () => {
    if (window.confirm('Are you sure you want to cancel this bond?')) {
      await handleAction('cancelBond');
    }
  };

  const isLender = bond.lender.toLowerCase() === account.toLowerCase();
  const isBorrower = bond.borrower.toLowerCase() === account.toLowerCase();
  const isActive = bond.status === 1n;
  const isPending = bond.status === 0n;

  return (
    <>
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Bond #{bond.id.toString()}</h3>
            <div className="text-muted">
              {isLender ? '📤 You are the Lender' : '📥 You are the Borrower'}
            </div>
          </div>
          <span className={`status-badge ${getStatusClass(Number(bond.status))}`}>
            {getStatusName(Number(bond.status))}
          </span>
        </div>

        <div className="card-body">
          <div className="info-row">
            <span className="info-label">Lender:</span>
            <span className="info-value">{lenderMobile ? formatMobile(lenderMobile) : formatAddress(bond.lender)}</span>
          </div>

          <div className="info-row">
            <span className="info-label">Borrower:</span>
            <span className="info-value">{borrowerMobile ? formatMobile(borrowerMobile) : formatAddress(bond.borrower)}</span>
          </div>

          <div className="info-row">
            <span className="info-label">Principal:</span>
            <span className="info-value">{formatINR(bond.principalAmount)}</span>
          </div>

          <div className="info-row">
            <span className="info-label">Interest Rate:</span>
            <span className="info-value">
              {(Number(bond.interestRate) / 100).toFixed(2)}%
              ({bond.interestType === 0n ? 'Simple' : `Compound, ${getCompoundFrequencyName(Number(bond.compoundFrequency))}`})
            </span>
          </div>

          <div className="info-row">
            <span className="info-label">Start Date:</span>
            <span className="info-value">{formatDate(Number(bond.startDate))}</span>
          </div>

          <div className="info-row">
            <span className="info-label">Expiry Date:</span>
            <span className="info-value">{formatDate(Number(bond.expiryDate))}</span>
          </div>

          <div className="info-row">
            <span className="info-label">Time Remaining:</span>
            <span className="info-value">{formatTimeRemaining(Number(bond.expiryDate))}</span>
          </div>

          {bond.extensionCount > 0n && (
            <div className="info-row">
              <span className="info-label">Extensions:</span>
              <span className="info-value">{bond.extensionCount.toString()} time(s)</span>
            </div>
          )}

          {isActive && (
            <div className="amount-highlight">
              <div className="text-muted">Current Amount Owed</div>
              <div className="amount">{currentAmount}</div>
            </div>
          )}

          {bond.termsDescription && (
            <div className="info-row">
              <span className="info-label">Terms:</span>
              <span className="info-value">{bond.termsDescription}</span>
            </div>
          )}

          {/* Extension Pending Info */}
          {bond.status === 3n && (
            <div className="amount-highlight" style={{ background: 'var(--info-light)', borderColor: 'var(--info)' }}>
              <div className="text-muted">Proposed Extension</div>
              <div style={{ marginTop: '0.5rem' }}>
                <div>New Expiry: {formatDate(Number(bond.proposedNewExpiry))}</div>
                <div>New Rate: {(Number(bond.proposedNewRate) / 100).toFixed(2)}%</div>
                <div className="text-muted" style={{ fontSize: '0.85rem', marginTop: '0.5rem' }}>
                  Proposed by: {formatAddress(bond.extensionProposer)}
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>

            {/* Borrower can accept pending bonds */}
            {isPending && isBorrower && (
              <>
                <button
                  className="btn-success"
                  onClick={() => handleAction('acceptBond')}
                  disabled={loading}
                >
                  ✓ Accept
                </button>
                <button
                  className="btn-danger"
                  onClick={() => handleAction('rejectBond')}
                  disabled={loading}
                >
                  ✗ Reject
                </button>
              </>
            )}

            {/* Borrower can propose repayment for active bonds */}
            {isActive && isBorrower && (
              <button
                className="btn-primary"
                onClick={() => handleAction('proposeRepayment')}
                disabled={loading}
              >
                💰 Propose Repayment
              </button>
            )}

            {/* Either party can propose extension for active bonds */}
            {isActive && (
              <button
                className="btn-secondary"
                onClick={() => setShowExtensionModal(true)}
                disabled={loading}
              >
                📅 Propose Extension
              </button>
            )}

            {/* Either party can cancel pending or active bonds */}
            {(isPending || isActive) && (
              <button
                className="btn-danger"
                onClick={handleCancelBond}
                disabled={loading}
              >
                ✗ Cancel Bond
              </button>
            )}

            {/* Lender can confirm/dispute repayment */}
            {bond.status === 2n && isLender && (
              <>
                <button
                  className="btn-success"
                  onClick={() => handleAction('confirmRepayment')}
                  disabled={loading}
                >
                  ✓ Confirm Repayment
                </button>
                <button
                  className="btn-danger"
                  onClick={() => handleAction('disputeRepayment')}
                  disabled={loading}
                >
                  ✗ Dispute
                </button>
              </>
            )}

            {/* Extension actions */}
            {bond.status === 3n && (
              <>
                {bond.extensionProposer.toLowerCase() !== account.toLowerCase() && (
                  <>
                    <button
                      className="btn-success"
                      onClick={() => handleAction('confirmExtension')}
                      disabled={loading}
                    >
                      ✓ Confirm Extension
                    </button>
                    <button
                      className="btn-danger"
                      onClick={() => handleAction('rejectExtension')}
                      disabled={loading}
                    >
                      ✗ Reject Extension
                    </button>
                  </>
                )}
                {bond.extensionProposer.toLowerCase() === account.toLowerCase() && (
                  <span className="text-muted">Waiting for other party to respond...</span>
                )}
              </>
            )}

          </div>
        </div>
      </div>

      {/* Extension Modal */}
      {showExtensionModal && (
        <div className="modal-overlay" onClick={() => setShowExtensionModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">📅 Propose Extension</h3>
              <button
                className="modal-close"
                onClick={() => setShowExtensionModal(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleExtensionSubmit}>
              <div className="form-group">
                <label>Current Expiry Date</label>
                <input
                  type="text"
                  value={formatDate(Number(bond.expiryDate))}
                  disabled
                />
              </div>

              <div className="form-group">
                <label>New Expiry Date *</label>
                <input
                  type="date"
                  value={extensionData.newExpiryDate}
                  onChange={(e) => setExtensionData(prev => ({
                    ...prev,
                    newExpiryDate: e.target.value
                  }))}
                  min={new Date(Number(bond.expiryDate) * 1000 + 86400000).toISOString().split('T')[0]}
                  required
                />
              </div>

              <div className="form-group">
                <label>Current Interest Rate</label>
                <input
                  type="text"
                  value={`${(Number(bond.interestRate) / 100).toFixed(2)}%`}
                  disabled
                />
              </div>

              <div className="form-group">
                <label>New Interest Rate (%) *</label>
                <input
                  type="number"
                  value={extensionData.newInterestRate}
                  onChange={(e) => setExtensionData(prev => ({
                    ...prev,
                    newInterestRate: e.target.value
                  }))}
                  step="0.01"
                  min="0"
                  required
                />
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowExtensionModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={loading}
                >
                  {loading ? 'Proposing...' : 'Propose Extension'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export default BondCard;
