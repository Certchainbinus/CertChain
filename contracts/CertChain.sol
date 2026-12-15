// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title CertChain
/// @notice Registri hash ijazah dan transkrip untuk verifikasi keaslian.
/// Data on-chain: ID sertifikat, hash dokumen (SHA-256), wallet penerbit,
/// status, waktu terbit, dan waktu pencabutan. Nama, NIM, file PDF, dan
/// alasan pencabutan disimpan di luar blockchain.
contract CertChain {
    enum Status { None, Valid, Revoked }

    struct Certificate {
        bytes32 docHash;   // SHA-256 dari file PDF
        address issuer;    // wallet staf kampus yang menerbitkan
        Status status;
        uint64 issuedAt;   // block.timestamp saat terbit
        uint64 revokedAt;  // 0 jika belum dicabut
    }

    address public owner;  // wallet admin platform
    bool public paused;    // jeda penerbitan oleh admin

    mapping(address => bool) public isIssuer;
    mapping(string => Certificate) private certs;   // ID -> data
    mapping(bytes32 => string) private idByHash;    // hash -> ID

    event IssuerAdded(address indexed issuer);
    event IssuerRemoved(address indexed issuer);
    event CertificateIssued(string id, bytes32 indexed docHash, address indexed issuer, uint64 issuedAt);
    event CertificateRevoked(string id, address indexed issuer, uint64 revokedAt);
    event PausedSet(bool value);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    error NotOwner();
    error NotIssuer();
    error IssuingPaused();
    error EmptyId();
    error EmptyHash();
    error IdAlreadyUsed();
    error HashAlreadyUsed();
    error NotFound();
    error AlreadyRevoked();
    error NotOriginalIssuer();
    error ZeroAddress();

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    modifier onlyIssuer() {
        if (!isIssuer[msg.sender]) revert NotIssuer();
        _;
    }

    /// @notice Wallet yang men-deploy menjadi admin sekaligus penerbit pertama,
    /// supaya bisa langsung menerbitkan tanpa transaksi addIssuer terpisah.
    constructor() {
        owner = msg.sender;
        isIssuer[msg.sender] = true;
        emit IssuerAdded(msg.sender);
    }

    // ---------- Registri penerbit (admin) ----------

    function transferOwnership(address newOwner) external onlyOwner {
        if (newOwner == address(0)) revert ZeroAddress();
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }

    function addIssuer(address issuer) external onlyOwner {
        if (issuer == address(0)) revert ZeroAddress();
        isIssuer[issuer] = true;
        emit IssuerAdded(issuer);
    }

    /// @notice Sertifikat yang sudah terbit dari wallet ini tetap Valid.
    function removeIssuer(address issuer) external onlyOwner {
        isIssuer[issuer] = false;
        emit IssuerRemoved(issuer);
    }

    function setPaused(bool value) external onlyOwner {
        paused = value;
        emit PausedSet(value);
    }

    // ---------- Penerbitan dan pencabutan (staf kampus) ----------

    /// @param id ID sertifikat yang sudah disiapkan sebelum transaksi, contoh "CERT-2026-001".
    /// @param docHash hash SHA-256 dari file PDF.
    function issueCertificate(string calldata id, bytes32 docHash) external onlyIssuer {
        if (paused) revert IssuingPaused();
        if (bytes(id).length == 0) revert EmptyId();
        if (docHash == bytes32(0)) revert EmptyHash();
        if (certs[id].status != Status.None) revert IdAlreadyUsed();
        if (bytes(idByHash[docHash]).length != 0) revert HashAlreadyUsed();

        uint64 nowTs = uint64(block.timestamp);
        certs[id] = Certificate(docHash, msg.sender, Status.Valid, nowTs, 0);
        idByHash[docHash] = id;
        emit CertificateIssued(id, docHash, msg.sender, nowTs);
    }

    /// @notice Hanya wallet penerbit asli yang bisa mencabut, termasuk jika wallet itu
    /// sudah dinonaktifkan sebagai penerbit. Pencabutan tetap bisa dilakukan saat
    /// penerbitan dijeda. Alasan pencabutan disimpan off-chain.
    function revokeCertificate(string calldata id) external {
        Certificate storage c = certs[id];
        if (c.status == Status.None) revert NotFound();
        if (c.status == Status.Revoked) revert AlreadyRevoked();
        if (c.issuer != msg.sender) revert NotOriginalIssuer();

        c.status = Status.Revoked;
        c.revokedAt = uint64(block.timestamp);
        emit CertificateRevoked(id, msg.sender, c.revokedAt);
    }

    // ---------- Verifikasi (siapa saja, tanpa wallet) ----------

    /// @return status 0 = tidak ditemukan, 1 = Valid, 2 = Dicabut.
    function getCertificate(string calldata id)
        external
        view
        returns (Status status, bytes32 docHash, address issuer, uint64 issuedAt, uint64 revokedAt)
    {
        Certificate storage c = certs[id];
        return (c.status, c.docHash, c.issuer, c.issuedAt, c.revokedAt);
    }

    /// @return id string kosong jika hash tidak terdaftar.
    function findByHash(bytes32 docHash) external view returns (string memory id, Status status) {
        id = idByHash[docHash];
        status = certs[id].status;
    }
}
