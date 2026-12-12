# E-Passport System

![React](https://img.shields.io/badge/React-Frontend-61DAFB?logo=react&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Backend-339933?logo=node.js&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-Database-4479A1?logo=mysql&logoColor=white)
![Solidity](https://img.shields.io/badge/Solidity-Blockchain-363636?logo=solidity&logoColor=white)
![ESP32](https://img.shields.io/badge/ESP32-IoT-E7352C)
![Cloud Computing](https://img.shields.io/badge/Cloud-Citizen%20Portal-blue)

A full-stack graduation project that provides a secure electronic passport management system using biometric authentication, blockchain technology, cloud computing, and IoT.

---

# Overview

The **E-Passport System** was developed as a graduation project to modernize passport issuance and border management by integrating biometric authentication, blockchain technology, cloud computing, and IoT technologies.

The system consists of three main portals:

- **Civil Registry Portal** for passport issuance and management.
- **Border Authority Portal** for recording passport entry and exit movements.
- **Citizen Portal**, deployed using cloud computing, allowing citizens to securely access their passport information remotely.

To improve security, the system integrates fingerprint authentication using an ESP32 with an R307S fingerprint sensor. It also uses blockchain-based verification of passport records to ensure data integrity and tamper resistance.

---

# Features

- Civil Registry Staff Login
- Border Authority Staff Login
- Citizen Login
- Cloud-Based Citizen Portal
- Passport Registration
- Passport Approval & Rejection
- Fingerprint Authentication
- Passport Photo Management
- Passport Movement Tracking
- Blockchain Based Passport Record Verification
- RESTful APIs
- MySQL Database Integration

---

# Technologies Used

## Frontend

- React
- Vite
- React Router
- Axios
- CSS

## Backend

- Node.js
- Express.js
- MySQL
- Multer
- dotenv

## Blockchain

- Solidity
- Ethers.js
- BNB Smart Chain Testnet

## Cloud

- Cloud Computing (Citizen Portal)

## Hardware

- ESP32
- R307S Fingerprint Sensor

---

# Project Structure

```text
EPassport-System
│
├── backend/
├── database/
│   └── epassport.sql
├── esp32/
│   └── esp32_fingerprint_server.ino
├── smart-contract/
│   └── EPassportBNB.sol
├── screenshots/
├── src/
├── public/
├── uploads/
├── user-page/
├── package.json
├── vite.config.js
├── .env.example
├── .env.local.example
├── .gitignore
└── README.md
```

---

# Installation

Clone the repository

```bash
git clone <repository-url>
cd e-passport-system
```

Install frontend dependencies

```bash
npm install
```

Install backend dependencies

```bash
cd backend
npm install
```

---

# Environment Variables

Create the following files before running the project.

### backend/.env

```env
DB_HOST=
DB_USER=
DB_PASS=
DB_NAME=
PORT=5000
DEVICE_URL=
FRONTEND_ORIGIN=http://localhost:5173
```

### .env.local

```env
VITE_API_BASE=http://localhost:5000
VITE_BSC_RPC_URL=
VITE_CONTRACT_ADDRESS=
VITE_ESP_IP=
```

---

# Running the Project

Start the backend

```bash
npm run backend
```

Start the frontend

```bash
npm run frontend
```

Frontend

```
http://localhost:5173
```

Backend

```
http://localhost:5000
```

---

# Database

The MySQL database dump is included in:

```text
database/epassport.sql
```

Import the SQL file into MySQL before running the backend.

---

# Smart Contract

The Solidity smart contract is located in:

```text
smart-contract/EPassportBNB.sol
```

---

# ESP32

The ESP32 fingerprint server source code is available in:

```text
esp32/esp32_fingerprint_server.ino
```

---

# Screenshots

## Civil Registry Portal
The Civil Registry Portal allows authorized staff to register, manage, approve, and reject passport applications.
![Civil Registry Dashboard](screenshots/civil-registry/dashboard.png)

## Border Authority Portal
The Border Authority Portal allows staff to verify passports and record entry and exit movements.
![Border Authority Dashboard](screenshots/border-authority/dashboard.png)

## Citizen Portal

The Citizen Portal allows citizens to securely access their passport information remotely.
![Citizen Portal Dashboard](screenshots/citizen-portal/dashboard.png)

Project screenshots are available inside the **screenshots** folder.

Examples include:

- Civil Registry Portal
- Border Authority Portal
- Citizen Portal
- Passport Registration
- Fingerprint Authentication
- Passport Details

---

# Notes

- Environment configuration files are excluded from this repository for security reasons.
- Configure the required environment variables before running the project.
- The project depends on MySQL, blockchain configuration, ESP32 hardware, and local environment settings.
- Cloud computing is used only for the **Citizen Portal**, allowing citizens to access passport information remotely.
- Network configuration such as API URLs and ESP32 IP addresses may need to be updated according to the local environment before deployment.

---

# Project Team

This graduation project was developed by:

- Yasmeen Lahloub: Team Leader
- Rama Awad
- Raghad Habayeb

---

# Repository Maintainer

This GitHub repository is maintained and documented by:

**Yasmeen Lahloub**

---

# License

This project was developed for academic purposes as a graduation project.
