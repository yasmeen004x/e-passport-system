// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title E-Passport Smart Contract (BNB Testnet)
 * @dev Stores passport core data and photo URL in ONE transaction
 */
contract EPassportBNB {

    address public owner;

    constructor() {
        owner = msg.sender;
    }

    modifier onlyOwner() {
        require(msg.sender == owner, "Not authorized");
        _;
    }

    struct Passport {
        string fullName;
        string motherName;
        string idNumber;
        string passportNumber;
        // string nationalityId;
        string gender;
        string dateOfBirth;
        string placeOfBirth;
        string issueDate;
        string expiryDate;
        string fingerprintHash;
        uint256 sensorId;
        string photoUrl;
        bool active;
    }

    mapping(string => Passport) private passports;
    mapping(string => bool) private exists;

    event PassportAdded(string idNumber, string passportNumber);
    event PassportStatusChanged(string idNumber, bool active);

    // ✅ STACK-SAFE
    function addPassport(Passport memory p) public onlyOwner {
        require(!exists[p.idNumber], "Passport already exists");

        passports[p.idNumber] = Passport({
            fullName: p.fullName,
            motherName: p.motherName,
            idNumber: p.idNumber,
            passportNumber: p.passportNumber,
            gender: p.gender,
            dateOfBirth: p.dateOfBirth,
            placeOfBirth: p.placeOfBirth,
            issueDate: p.issueDate,
            expiryDate: p.expiryDate,
            fingerprintHash: p.fingerprintHash,
            sensorId: p.sensorId,
            photoUrl: p.photoUrl,
            active: true
        });

        exists[p.idNumber] = true;
        emit PassportAdded(p.idNumber, p.passportNumber);
    }

    function setActive(string memory _idNumber, bool _active) public onlyOwner {
        require(exists[_idNumber], "Passport not found");
        passports[_idNumber].active = _active;
        emit PassportStatusChanged(_idNumber, _active);
    }

    // ✅ getPassport مع تاريخ الميلاد كـ parameter
    function getPassport(
        string memory _idNumber,
        string memory _dateOfBirth
    )
        public
        view
        returns (
            string memory fullName,
            string memory motherName,
            string memory passportNumber,
            string memory gender,
            string memory dateOfBirth,
            string memory placeOfBirth,
            string memory issueDate,
            string memory expiryDate,
            string memory fingerprintHash,
            uint256 sensorId,
            string memory photoUrl,
            bool active
        )
    {
        require(exists[_idNumber], "Passport not found");

        Passport storage p = passports[_idNumber];

        // ✅ تحقق من تاريخ الميلاد
        require(
            keccak256(bytes(p.dateOfBirth)) == keccak256(bytes(_dateOfBirth)),
            "Date of birth mismatch"
        );

        return (
            p.fullName,
            p.motherName,
            p.passportNumber,
            p.gender,
            p.dateOfBirth,
            p.placeOfBirth,
            p.issueDate,
            p.expiryDate,
            p.fingerprintHash,
            p.sensorId,
            p.photoUrl,
            p.active
        );
    }
}