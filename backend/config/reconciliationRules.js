// Configurable reconciliation rules
module.exports = {
  rules: {
    exactMatch: {
      enabled: true,
      fields: ['transactionId', 'amount'],
      weight: 100
    },
    partialMatch: {
      enabled: true,
      fields: ['referenceNumber'],
      amountVariance: 0.02, // ±2%
      weight: 75
    },
    duplicateCheck: {
      enabled: true,
      field: 'transactionId',
      weight: 0
    }
  },
  
  // Calculate match score
  calculateMatchScore: (systemRecord, uploadedRecord) => {
    let score = 0;
    const details = [];
    
    // Exact match check
    if (systemRecord.transactionId === uploadedRecord.transactionId && 
        Math.abs(systemRecord.amount - uploadedRecord.amount) < 0.01) {
      score = 100;
      details.push({ type: 'exact_match', matched: true });
      return { score, details, status: 'MATCHED' };
    }
    
    // Partial match check
    if (systemRecord.referenceNumber === uploadedRecord.referenceNumber) {
      const amountDiff = Math.abs(systemRecord.amount - uploadedRecord.amount);
      const variance = amountDiff / systemRecord.amount;
      
      if (variance <= 0.02) {
        score = 75;
        details.push({ 
          type: 'partial_match', 
          matched: true, 
          variance: (variance * 100).toFixed(2) + '%',
          mismatchedFields: ['amount']
        });
        return { score, details, status: 'PARTIALLY_MATCHED' };
      }
    }
    
    return { score: 0, details: [], status: 'NOT_MATCHED' };
  },
  
  // Check for duplicates
  isDuplicate: (transactionId, existingRecords) => {
    const count = existingRecords.filter(r => r.transactionId === transactionId).length;
    return count > 1;
  }
};
