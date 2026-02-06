// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title LoanBond
 * @dev Decentralized Loan Bond System with Mutual Consent
 */
contract LoanBond {
    
    // ========== ENUMS ==========
    
    enum InterestType { SIMPLE, COMPOUND }
    
    enum BondStatus { 
        PENDING,         // Created, awaiting acceptance
        ACTIVE,          // Accepted and ongoing
        REPAY_PENDING,   // Repayment proposed
        EXTEND_PENDING,  // Extension proposed
        EXTENDED,        // Extension confirmed
        CLOSED,          // Completed
        CANCELLED,       // Cancelled by mutual consent
        EXPIRED          // Past expiry date
    }
    
    // ========== STRUCTS ==========
    
    struct Bond {
        uint256 id;
        address lender;
        address borrower;
        
        // Financial terms
        uint256 principalAmount;
        uint256 interestRate;        // Basis points (500 = 5%)
        InterestType interestType;
        uint256 compoundFrequency;   // Compounds per year
        
        // Dates
        uint256 startDate;
        uint256 expiryDate;
        
        // Status
        BondStatus status;
        uint256 extensionCount;
        
        // Pending actions
        address extensionProposer;
        uint256 proposedNewExpiry;
        uint256 proposedNewRate;
        
        // Additional
        string termsDescription;
    }
    
    // ========== STATE VARIABLES ==========
    
    mapping(uint256 => Bond) public bonds;
    uint256 public bondCounter;
    
    mapping(address => uint256[]) public lenderBonds;
    mapping(address => uint256[]) public borrowerBonds;
    
    // Mobile number registration
    mapping(address => string) public mobileNumbers;
    mapping(string => address) public mobileToAddress;
    
    // ========== EVENTS ==========
    
    event BondCreated(uint256 indexed bondId, address indexed lender, address indexed borrower, uint256 amount);
    event BondAccepted(uint256 indexed bondId);
    event BondRejected(uint256 indexed bondId);
    event RepaymentProposed(uint256 indexed bondId);
    event RepaymentConfirmed(uint256 indexed bondId);
    event RepaymentDisputed(uint256 indexed bondId);
    event ExtensionProposed(uint256 indexed bondId, uint256 newExpiry, uint256 newRate);
    event ExtensionConfirmed(uint256 indexed bondId);
    event ExtensionRejected(uint256 indexed bondId);
    event BondCancelled(uint256 indexed bondId);
    event MobileRegistered(address indexed user, string mobile);
    
    // ========== MODIFIERS ==========
    
    modifier onlyLender(uint256 bondId) {
        require(bonds[bondId].lender == msg.sender, "Only lender can call this");
        _;
    }
    
    modifier onlyBorrower(uint256 bondId) {
        require(bonds[bondId].borrower == msg.sender, "Only borrower can call this");
        _;
    }
    
    modifier onlyParties(uint256 bondId) {
        require(
            bonds[bondId].lender == msg.sender || bonds[bondId].borrower == msg.sender,
            "Only lender or borrower can call this"
        );
        _;
    }
    
    modifier bondExists(uint256 bondId) {
        require(bondId > 0 && bondId <= bondCounter, "Bond does not exist");
        _;
    }
    
    // ========== CORE FUNCTIONS ==========
    
    /**
     * @dev Create a new loan bond
     */
    function createBond(
        address _borrower,
        uint256 _principalAmount,
        uint256 _interestRate,
        InterestType _interestType,
        uint256 _compoundFrequency,
        uint256 _startDate,
        uint256 _expiryDate,
        string memory _termsDescription
    ) external returns (uint256) {
        require(_borrower != address(0), "Invalid borrower address");
        require(_borrower != msg.sender, "Cannot create bond with yourself");
        require(_principalAmount > 0, "Principal must be greater than 0");
        require(_expiryDate > _startDate, "Expiry must be after start date");
        require(_startDate >= block.timestamp, "Start date must be in future");
        
        bondCounter++;
        uint256 bondId = bondCounter;
        
        Bond storage newBond = bonds[bondId];
        newBond.id = bondId;
        newBond.lender = msg.sender;
        newBond.borrower = _borrower;
        newBond.principalAmount = _principalAmount;
        newBond.interestRate = _interestRate;
        newBond.interestType = _interestType;
        newBond.compoundFrequency = _compoundFrequency;
        newBond.startDate = _startDate;
        newBond.expiryDate = _expiryDate;
        newBond.status = BondStatus.PENDING;
        newBond.termsDescription = _termsDescription;
        
        lenderBonds[msg.sender].push(bondId);
        borrowerBonds[_borrower].push(bondId);
        
        emit BondCreated(bondId, msg.sender, _borrower, _principalAmount);
        
        return bondId;
    }
    
    /**
     * @dev Borrower accepts the bond
     */
    function acceptBond(uint256 bondId) 
        external 
        bondExists(bondId) 
        onlyBorrower(bondId) 
    {
        Bond storage bond = bonds[bondId];
        require(bond.status == BondStatus.PENDING, "Bond is not pending");
        require(block.timestamp <= bond.expiryDate, "Bond has expired");
        
        bond.status = BondStatus.ACTIVE;
        
        emit BondAccepted(bondId);
    }
    
    /**
     * @dev Borrower rejects the bond
     */
    function rejectBond(uint256 bondId) 
        external 
        bondExists(bondId) 
        onlyBorrower(bondId) 
    {
        Bond storage bond = bonds[bondId];
        require(bond.status == BondStatus.PENDING, "Bond is not pending");
        
        bond.status = BondStatus.CANCELLED;
        
        emit BondRejected(bondId);
    }
    
    // ========== REPAYMENT FLOW ==========
    
    /**
     * @dev Borrower proposes repayment
     */
    function proposeRepayment(uint256 bondId) 
        external 
        bondExists(bondId) 
        onlyBorrower(bondId) 
    {
        Bond storage bond = bonds[bondId];
        require(bond.status == BondStatus.ACTIVE, "Bond is not active");
        
        bond.status = BondStatus.REPAY_PENDING;
        
        emit RepaymentProposed(bondId);
    }
    
    /**
     * @dev Lender confirms repayment
     */
    function confirmRepayment(uint256 bondId) 
        external 
        bondExists(bondId) 
        onlyLender(bondId) 
    {
        Bond storage bond = bonds[bondId];
        require(bond.status == BondStatus.REPAY_PENDING, "Repayment not proposed");
        
        bond.status = BondStatus.CLOSED;
        
        emit RepaymentConfirmed(bondId);
    }
    
    /**
     * @dev Lender disputes repayment claim
     */
    function disputeRepayment(uint256 bondId) 
        external 
        bondExists(bondId) 
        onlyLender(bondId) 
    {
        Bond storage bond = bonds[bondId];
        require(bond.status == BondStatus.REPAY_PENDING, "Repayment not proposed");
        
        bond.status = BondStatus.ACTIVE;
        
        emit RepaymentDisputed(bondId);
    }
    
    // ========== EXTENSION FLOW ==========
    
    /**
     * @dev Propose bond extension with new terms
     */
    function proposeExtension(
        uint256 bondId,
        uint256 newExpiryDate,
        uint256 newInterestRate
    ) 
        external 
        bondExists(bondId) 
        onlyParties(bondId) 
    {
        Bond storage bond = bonds[bondId];
        require(bond.status == BondStatus.ACTIVE, "Bond is not active");
        require(newExpiryDate > bond.expiryDate, "New expiry must be later");
        
        bond.status = BondStatus.EXTEND_PENDING;
        bond.extensionProposer = msg.sender;
        bond.proposedNewExpiry = newExpiryDate;
        bond.proposedNewRate = newInterestRate;
        
        emit ExtensionProposed(bondId, newExpiryDate, newInterestRate);
    }
    
    /**
     * @dev Confirm extension (other party)
     */
    function confirmExtension(uint256 bondId) 
        external 
        bondExists(bondId) 
        onlyParties(bondId) 
    {
        Bond storage bond = bonds[bondId];
        require(bond.status == BondStatus.EXTEND_PENDING, "Extension not proposed");
        require(bond.extensionProposer != msg.sender, "Cannot confirm own proposal");
        
        bond.expiryDate = bond.proposedNewExpiry;
        bond.interestRate = bond.proposedNewRate;
        bond.extensionCount++;
        bond.status = BondStatus.ACTIVE;
        
        // Reset proposal fields
        bond.extensionProposer = address(0);
        bond.proposedNewExpiry = 0;
        bond.proposedNewRate = 0;
        
        emit ExtensionConfirmed(bondId);
    }
    
    /**
     * @dev Reject extension
     */
    function rejectExtension(uint256 bondId) 
        external 
        bondExists(bondId) 
        onlyParties(bondId) 
    {
        Bond storage bond = bonds[bondId];
        require(bond.status == BondStatus.EXTEND_PENDING, "Extension not proposed");
        require(bond.extensionProposer != msg.sender, "Cannot reject own proposal");
        
        bond.status = BondStatus.ACTIVE;
        bond.extensionProposer = address(0);
        bond.proposedNewExpiry = 0;
        bond.proposedNewRate = 0;
        
        emit ExtensionRejected(bondId);
    }
    
    // ========== CANCELLATION FLOW ==========
    
    /**
     * @dev Cancel bond (requires mutual consent)
     */
    function cancelBond(uint256 bondId) 
        external 
        bondExists(bondId) 
        onlyParties(bondId) 
    {
        Bond storage bond = bonds[bondId];
        require(
            bond.status == BondStatus.PENDING || bond.status == BondStatus.ACTIVE,
            "Cannot cancel bond in this state"
        );
        
        bond.status = BondStatus.CANCELLED;
        
        emit BondCancelled(bondId);
    }
    
    // ========== INTEREST CALCULATIONS ==========
    
    /**
     * @dev Calculate simple interest
     */
    function calculateSimpleInterest(
        uint256 principal,
        uint256 annualRateBps,
        uint256 timeInSeconds
    ) public pure returns (uint256) {
        // A = P × (1 + r × t)
        uint256 timeInYears = (timeInSeconds * 1e18) / (365 days);
        uint256 interest = (principal * annualRateBps * timeInYears) / (10000 * 1e18);
        
        return principal + interest;
    }
    
    /**
     * @dev Calculate compound interest
     */
    function calculateCompoundInterest(
        uint256 principal,
        uint256 annualRateBps,
        uint256 timeInSeconds,
        uint256 compoundsPerYear
    ) public pure returns (uint256) {
        // A = P × (1 + r/n)^(n×t)
        if (compoundsPerYear == 0) compoundsPerYear = 1;
        
        uint256 periods = (timeInSeconds * compoundsPerYear) / (365 days);
        uint256 ratePerPeriod = (annualRateBps * 1e18) / (compoundsPerYear * 10000);
        
        uint256 amount = principal;
        for (uint256 i = 0; i < periods; i++) {
            amount = amount + (amount * ratePerPeriod / 1e18);
        }
        
        return amount;
    }
    
    /**
     * @dev Get current amount owed for a bond
     */
    function calculateCurrentAmount(uint256 bondId) 
        external 
        view 
        bondExists(bondId) 
        returns (uint256) 
    {
        Bond storage bond = bonds[bondId];
        
        uint256 timeElapsed = block.timestamp - bond.startDate;
        if (timeElapsed <= 0) return bond.principalAmount;
        
        if (bond.interestType == InterestType.SIMPLE) {
            return calculateSimpleInterest(
                bond.principalAmount,
                bond.interestRate,
                timeElapsed
            );
        } else {
            return calculateCompoundInterest(
                bond.principalAmount,
                bond.interestRate,
                timeElapsed,
                bond.compoundFrequency
            );
        }
    }
    
    // ========== VIEW FUNCTIONS ==========
    
    /**
     * @dev Get bond details
     */
    function getBond(uint256 bondId) 
        external 
        view 
        bondExists(bondId) 
        returns (Bond memory) 
    {
        return bonds[bondId];
    }
    
    /**
     * @dev Get all bonds where user is lender
     */
    function getLenderBonds(address lender) 
        external 
        view 
        returns (uint256[] memory) 
    {
        return lenderBonds[lender];
    }
    
    /**
     * @dev Get all bonds where user is borrower
     */
    function getBorrowerBonds(address borrower) 
        external 
        view 
        returns (uint256[] memory) 
    {
        return borrowerBonds[borrower];
    }
    
    /**
     * @dev Check if bond has expired
     */
    function isExpired(uint256 bondId) 
        external 
        view 
        bondExists(bondId) 
        returns (bool) 
    {
        return block.timestamp > bonds[bondId].expiryDate;
    }
    
    // ========== MOBILE NUMBER FUNCTIONS ==========
    
    /**
     * @dev Register mobile number for caller's address
     */
    function registerMobile(string memory mobile) external {
        require(bytes(mobile).length == 10, "Mobile must be 10 digits");
        require(bytes(mobileNumbers[msg.sender]).length == 0, "Mobile already registered");
        require(mobileToAddress[mobile] == address(0), "Mobile already used");
        
        mobileNumbers[msg.sender] = mobile;
        mobileToAddress[mobile] = msg.sender;
        
        emit MobileRegistered(msg.sender, mobile);
    }
    
    /**
     * @dev Get mobile number for an address
     */
    function getMobile(address user) external view returns (string memory) {
        return mobileNumbers[user];
    }
    
    /**
     * @dev Get address from mobile number
     */
    function getAddressFromMobile(string memory mobile) external view returns (address) {
        return mobileToAddress[mobile];
    }
    
    /**
     * @dev Create bond using borrower's mobile number
     */
    function createBondByMobile(
        string memory _borrowerMobile,
        uint256 _principalAmount,
        uint256 _interestRate,
        InterestType _interestType,
        uint256 _compoundFrequency,
        uint256 _startDate,
        uint256 _expiryDate,
        string memory _termsDescription
    ) external returns (uint256) {
        address borrowerAddress = mobileToAddress[_borrowerMobile];
        require(borrowerAddress != address(0), "Borrower mobile not registered");
        require(borrowerAddress != msg.sender, "Cannot create bond with yourself");
        require(_principalAmount > 0, "Principal must be greater than 0");
        require(_expiryDate > _startDate, "Expiry must be after start date");
        require(_startDate >= block.timestamp, "Start date must be in future");
        
        bondCounter++;
        uint256 bondId = bondCounter;
        
        Bond storage newBond = bonds[bondId];
        newBond.id = bondId;
        newBond.lender = msg.sender;
        newBond.borrower = borrowerAddress;
        newBond.principalAmount = _principalAmount;
        newBond.interestRate = _interestRate;
        newBond.interestType = _interestType;
        newBond.compoundFrequency = _compoundFrequency;
        newBond.startDate = _startDate;
        newBond.expiryDate = _expiryDate;
        newBond.status = BondStatus.PENDING;
        newBond.termsDescription = _termsDescription;
        
        lenderBonds[msg.sender].push(bondId);
        borrowerBonds[borrowerAddress].push(bondId);
        
        emit BondCreated(bondId, msg.sender, borrowerAddress, _principalAmount);
        
        return bondId;
    }
}
