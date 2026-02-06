import React, { useState, useEffect } from 'react';
import { parseAmount, isValidMobile } from '../utils/contract';
import {
  calculateAmountAtExpiry,
  dateToTimestamp,
  getCompoundFrequencyName
} from '../utils/calculations';

function CreateBond({ contract, account }) {
  const [loading, setLoading] = useState(false);
  const [previewAmount, setPreviewAmount] = useState(null);

  const [formData, setFormData] = useState({
    borrowerMobile: '',
    amount: '',
    interestRate: '',
    interestType: '0', // Simple
    compoundFrequency: '12', // Monthly
    startDate: '',
    expiryDate: '',
    terms: ''
  });

  // Set default dates
  useEffect(() => {
    const today = new Date();
    const nextYear = new Date();
    nextYear.setFullYear(today.getFullYear() + 1);

    setFormData(prev => ({
      ...prev,
      startDate: today.toISOString().split('T')[0],
      expiryDate: nextYear.toISOString().split('T')[0]
    }));
  }, []);

  // Calculate preview whenever form changes
  useEffect(() => {
    if (formData.amount && formData.interestRate && formData.startDate && formData.expiryDate) {
      try {
        const principal = parseFloat(formData.amount);
        const rate = parseFloat(formData.interestRate) * 100; // Convert to basis points
        const startTs = dateToTimestamp(formData.startDate);
        const expiryTs = dateToTimestamp(formData.expiryDate);

        const result = calculateAmountAtExpiry(
          principal,
          rate,
          startTs,
          expiryTs,
          parseInt(formData.interestType),
          parseInt(formData.compoundFrequency)
        );

        setPreviewAmount(result);
      } catch (error) {
        console.error('Preview calculation error:', error);
      }
    }
  }, [formData]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);

      // Validation
      if (!formData.borrowerMobile || !formData.amount || !formData.interestRate) {
        alert('Please fill in all required fields');
        setLoading(false);
        return;
      }

      // Validate mobile number
      if (!isValidMobile(formData.borrowerMobile)) {
        alert('Please enter a valid 10-digit mobile number');
        setLoading(false);
        return;
      }

      // Convert data
      const principalWei = parseAmount(formData.amount);
      const rateBps = Math.floor(parseFloat(formData.interestRate) * 100);
      const startTs = dateToTimestamp(formData.startDate);
      const expiryTs = dateToTimestamp(formData.expiryDate);

      // Create bond using mobile number
      const tx = await contract.createBondByMobile(
        formData.borrowerMobile,
        principalWei,
        rateBps,
        parseInt(formData.interestType),
        parseInt(formData.compoundFrequency),
        startTs,
        expiryTs,
        formData.terms
      );

      console.log('Transaction sent:', tx.hash);
      await tx.wait();

      alert('Bond created successfully!');

      // Reset form
      setFormData({
        borrowerMobile: '',
        amount: '',
        interestRate: '',
        interestType: '0',
        compoundFrequency: '12',
        startDate: new Date().toISOString().split('T')[0],
        expiryDate: '',
        terms: ''
      });

    } catch (error) {
      console.error('Error creating bond:', error);
      alert('Failed to create bond: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1>📝 Create New Loan Bond</h1>
      <p className="text-muted mb-2">Create a new loan bond agreement</p>

      <div className="card">
        <form onSubmit={handleSubmit}>

          <div className="form-group">
            <label>Borrower Mobile Number *</label>
            <input
              type="text"
              name="borrowerMobile"
              value={formData.borrowerMobile}
              onChange={handleChange}
              placeholder="10-digit mobile number"
              maxLength="10"
              required
            />
          </div>

          <div className="form-group">
            <label>Loan Amount (₹) *</label>
            <input
              type="number"
              name="amount"
              value={formData.amount}
              onChange={handleChange}
              placeholder="10000"
              step="1"
              min="0"
              required
            />
          </div>

          <div className="form-group">
            <label>Annual Interest Rate (%) *</label>
            <input
              type="number"
              name="interestRate"
              value={formData.interestRate}
              onChange={handleChange}
              placeholder="5.0"
              step="0.01"
              min="0"
              required
            />
          </div>

          <div className="form-group">
            <label>Interest Type *</label>
            <div className="radio-group">
              <div className="radio-option">
                <input
                  type="radio"
                  id="simple"
                  name="interestType"
                  value="0"
                  checked={formData.interestType === '0'}
                  onChange={handleChange}
                />
                <label htmlFor="simple">Simple Interest</label>
              </div>
              <div className="radio-option">
                <input
                  type="radio"
                  id="compound"
                  name="interestType"
                  value="1"
                  checked={formData.interestType === '1'}
                  onChange={handleChange}
                />
                <label htmlFor="compound">Compound Interest</label>
              </div>
            </div>
          </div>

          {formData.interestType === '1' && (
            <div className="form-group">
              <label>Compound Frequency</label>
              <select
                name="compoundFrequency"
                value={formData.compoundFrequency}
                onChange={handleChange}
              >
                <option value="1">Yearly</option>
                <option value="2">Semi-Annually</option>
                <option value="4">Quarterly</option>
                <option value="12">Monthly</option>
                <option value="52">Weekly</option>
                <option value="365">Daily</option>
              </select>
            </div>
          )}

          <div className="form-group">
            <label>Start Date *</label>
            <input
              type="date"
              name="startDate"
              value={formData.startDate}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Expiry Date *</label>
            <input
              type="date"
              name="expiryDate"
              value={formData.expiryDate}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Terms/Description (Optional)</label>
            <textarea
              name="terms"
              value={formData.terms}
              onChange={handleChange}
              placeholder="Additional terms or notes..."
              rows="3"
            />
          </div>

          {/* Preview */}
          {previewAmount && (
            <div className="amount-highlight">
              <div className="text-muted">Estimated Amount at Expiry</div>
              <div className="amount">
                ₹{previewAmount.totalAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
              </div>
              <div className="text-muted" style={{ fontSize: '0.9rem', marginTop: '0.5rem' }}>
                Principal: ₹{previewAmount.principal.toLocaleString('en-IN')} +
                Interest: ₹{previewAmount.interest.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
              </div>
            </div>
          )}

          <button
            type="submit"
            className="btn-primary btn-large"
            disabled={loading}
            style={{ width: '100%' }}
          >
            {loading ? 'Creating Bond...' : 'Create Bond'}
          </button>

        </form>
      </div>
    </div>
  );
}

export default CreateBond;
