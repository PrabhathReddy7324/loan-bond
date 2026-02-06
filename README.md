# Loan Bond - Blockchain-Based Loan Management DApp

A full-stack decentralized application for creating and managing loan bonds on the Ethereum blockchain.

## Features

- **Smart Contracts**: Solidity contracts with mutual consent workflows for bond creation, acceptance, repayment, and extensions
- **Interest Calculations**: Support for both simple and compound interest
- **User Authentication**: JWT-based authentication with mobile number registration
- **Wallet Integration**: MetaMask wallet connection with automatic network switching
- **INR Display**: Indian Rupee currency formatting for all amounts

## Tech Stack

### Frontend
- React.js
- Ethers.js
- CSS (Dark Theme)

### Backend
- Node.js / Express.js
- MySQL
- JWT Authentication
- bcrypt for password hashing

### Blockchain
- Solidity Smart Contracts
- Hardhat development environment
- Ethereum (Localhost/Sepolia)

## Project Structure

```
Loan_bond/
├── contracts/          # Solidity smart contracts
│   └── LoanBond.sol
├── frontend/           # React frontend
│   └── src/
│       ├── components/ # UI components
│       ├── pages/      # Login, Register pages
│       └── utils/      # Contract utilities
├── backend/            # Express.js API
│   ├── routes/         # API routes
│   ├── config/         # Database config
│   └── middleware/     # Auth middleware
├── database/           # MySQL schema
│   └── schema.sql
└── scripts/            # Deployment scripts
```

## Setup Instructions

### 1. Clone the repository
```bash
git clone https://github.com/PrabhathReddy7324/loan-bond.git
cd loan-bond
```

### 2. Install dependencies
```bash
# Install contract dependencies
npm install

# Install frontend dependencies
cd frontend && npm install

# Install backend dependencies
cd ../backend && npm install
```

### 3. Configure environment

Create `.env` file in the backend directory:
```
PORT=3001
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=loan_bond_db
JWT_SECRET=your_secret_key
FRONTEND_URL=http://localhost:3000
```

### 4. Setup MySQL database
```sql
CREATE DATABASE loan_bond_db;
USE loan_bond_db;
SOURCE database/schema.sql;
```

### 5. Start local blockchain (Hardhat)
```bash
npx hardhat node
```

### 6. Deploy contracts
```bash
npx hardhat run scripts/deploy.js --network localhost
```

### 7. Start the application
```bash
# Terminal 1 - Backend
cd backend && npm start

# Terminal 2 - Frontend
cd frontend && npm start
```

## Usage

1. Register with your mobile number and password
2. Login to your account
3. Connect MetaMask wallet
4. Create bonds, accept/reject proposals, manage repayments

## License

MIT
