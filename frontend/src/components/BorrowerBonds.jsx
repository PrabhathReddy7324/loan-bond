import React, { useState, useEffect } from 'react';
import BondCard from './BondCard';

function BorrowerBonds({ contract, account }) {
  const [bonds, setBonds] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (contract && account) {
      loadBonds();
    }
  }, [contract, account]);

  const loadBonds = async () => {
    try {
      setLoading(true);

      // Get bond IDs where user is borrower
      const bondIds = await contract.getBorrowerBonds(account);

      // Load full bond details
      const bondDetails = await Promise.all(
        bondIds.map(id => contract.getBond(id))
      );

      setBonds(bondDetails);
      setLoading(false);
    } catch (error) {
      console.error('Error loading borrower bonds:', error);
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
      <h1>📥 My Bonds as Borrower</h1>
      <p className="text-muted mb-2">Bonds where you received the loan</p>

      {bonds.length === 0 ? (
        <div className="card text-center">
          <h3>No bonds found</h3>
          <p className="text-muted">You haven't received any loan bonds yet.</p>
          <p className="text-muted mt-1">
            Ask someone to create a bond with your address as the borrower.
          </p>
        </div>
      ) : (
        <div className="grid grid-2">
          {bonds.map((bond) => (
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
  );
}

export default BorrowerBonds;
