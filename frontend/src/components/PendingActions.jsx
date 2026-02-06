import React, { useState, useEffect } from 'react';
import BondCard from './BondCard';

function PendingActions({ contract, account }) {
  const [pendingBonds, setPendingBonds] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (contract && account) {
      loadPendingBonds();
    }
  }, [contract, account]);

  const loadPendingBonds = async () => {
    try {
      setLoading(true);

      // Get all bonds (both lender and borrower)
      const lenderBondIds = await contract.getLenderBonds(account);
      const borrowerBondIds = await contract.getBorrowerBonds(account);
      
      const allBondIds = [...lenderBondIds, ...borrowerBondIds];

      // Load full bond details
      const allBonds = await Promise.all(
        allBondIds.map(id => contract.getBond(id))
      );

      // Filter for bonds requiring action
      const pending = allBonds.filter(bond => {
        const status = Number(bond.status);
        const isLender = bond.lender.toLowerCase() === account.toLowerCase();
        const isBorrower = bond.borrower.toLowerCase() === account.toLowerCase();

        // PENDING: Borrower needs to accept/reject
        if (status === 0 && isBorrower) return true;

        // REPAY_PENDING: Lender needs to confirm/dispute
        if (status === 2 && isLender) return true;

        // EXTEND_PENDING: Other party needs to confirm/reject
        if (status === 3) {
          const proposer = bond.extensionProposer.toLowerCase();
          return proposer !== account.toLowerCase();
        }

        return false;
      });

      setPendingBonds(pending);
      setLoading(false);
    } catch (error) {
      console.error('Error loading pending bonds:', error);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <p>Loading pending actions...</p>
      </div>
    );
  }

  return (
    <div>
      <h1>⚠️ Pending Actions</h1>
      <p className="text-muted mb-2">Bonds requiring your attention</p>

      {pendingBonds.length === 0 ? (
        <div className="card text-center">
          <h3>✅ All caught up!</h3>
          <p className="text-muted">No pending actions at the moment.</p>
        </div>
      ) : (
        <>
          <div className="card mb-2" style={{borderColor: 'var(--warning)'}}>
            <div className="card-header">
              <h3>Action Required</h3>
              <span className="status-badge status-pending">
                {pendingBonds.length} pending
              </span>
            </div>
            <p>The following bonds require your action to proceed.</p>
          </div>

          <div className="grid grid-2">
            {pendingBonds.map((bond) => (
              <BondCard
                key={bond.id}
                bond={bond}
                account={account}
                contract={contract}
                onUpdate={loadPendingBonds}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default PendingActions;
