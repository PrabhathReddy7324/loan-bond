import React, { useState, useEffect } from 'react';
import BondCard from './BondCard';

function Dashboard({ contract, account, provider }) {
  const [lenderBonds, setLenderBonds] = useState([]);
  const [borrowerBonds, setBorrowerBonds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalAsLender: 0,
    totalAsBorrower: 0,
    activeBonds: 0,
    pendingActions: 0
  });

  useEffect(() => {
    if (contract && account) {
      loadBonds();
    }
  }, [contract, account]);

  const loadBonds = async () => {
    try {
      setLoading(true);

      // Get bond IDs
      const lenderBondIds = await contract.getLenderBonds(account);
      const borrowerBondIds = await contract.getBorrowerBonds(account);

      // Load full bond details
      const lenderBondDetails = await Promise.all(
        lenderBondIds.map(id => contract.getBond(id))
      );

      const borrowerBondDetails = await Promise.all(
        borrowerBondIds.map(id => contract.getBond(id))
      );

      setLenderBonds(lenderBondDetails);
      setBorrowerBonds(borrowerBondDetails);

      // Calculate stats
      const allBonds = [...lenderBondDetails, ...borrowerBondDetails];
      const activeBonds = allBonds.filter(b => b.status === 1n).length;
      const pendingActions = allBonds.filter(b => 
        b.status === 0n || b.status === 2n || b.status === 3n
      ).length;

      setStats({
        totalAsLender: lenderBondDetails.length,
        totalAsBorrower: borrowerBondDetails.length,
        activeBonds,
        pendingActions
      });

      setLoading(false);
    } catch (error) {
      console.error('Error loading bonds:', error);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <p>Loading your bonds...</p>
      </div>
    );
  }

  return (
    <div>
      <h1>📊 Dashboard</h1>
      <p className="text-muted mb-2">Overview of your loan bonds</p>

      {/* Stats Grid */}
      <div className="grid grid-3 mb-2">
        <div className="card">
          <div className="card-body">
            <div className="text-muted">Bonds as Lender</div>
            <h2 className="mt-1">{stats.totalAsLender}</h2>
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <div className="text-muted">Bonds as Borrower</div>
            <h2 className="mt-1">{stats.totalAsBorrower}</h2>
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <div className="text-muted">Active Bonds</div>
            <h2 className="mt-1">{stats.activeBonds}</h2>
          </div>
        </div>
      </div>

      {/* Pending Actions */}
      {stats.pendingActions > 0 && (
        <div className="card mb-2" style={{borderColor: 'var(--warning)'}}>
          <div className="card-header">
            <h3>⚠️ Pending Actions</h3>
            <span className="status-badge status-pending">
              {stats.pendingActions} action{stats.pendingActions !== 1 ? 's' : ''} required
            </span>
          </div>
          <p>You have bonds that require your attention.</p>
        </div>
      )}

      {/* Recent Bonds */}
      <div className="mb-2">
        <h2>Recent Bonds</h2>
        {lenderBonds.length === 0 && borrowerBonds.length === 0 ? (
          <div className="card text-center">
            <p>No bonds yet. Create your first bond!</p>
            <a href="/create" className="btn-primary mt-1">
              Create Bond
            </a>
          </div>
        ) : (
          <div className="grid grid-2">
            {[...lenderBonds, ...borrowerBonds]
              .slice(0, 6)
              .map((bond) => (
                <BondCard
                  key={bond.id}
                  bond={bond}
                  account={account}
                  contract={contract}
                  onUpdate={loadBonds}
                />
              ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;
