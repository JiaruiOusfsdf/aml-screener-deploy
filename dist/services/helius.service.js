"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getWalletTransactions = getWalletTransactions;
exports.analyzeTransactionPattern = analyzeTransactionPattern;
const axios_1 = __importDefault(require("axios"));
const logger_1 = __importDefault(require("../utils/logger"));
const config_1 = require("../config");
const HELIUS_API = 'https://api.helius.xyz/v0';
const KNOWN_EXCHANGE_ADDRESSES = new Set(['5tzFkiKscXHK5ZXCGbBmmZ78r9zLLCnhNxJGGLdXCXTx','H8sMJSCQxfKiFTCfDR3DUMLPwcRbM61LGFJ8N4dK3WjS','2ojv9BAiHUrvsm9gxDe7fJSzbNZSJcxZvf8dqmWGHG8S','BtcQEKADPRFuQmgHqdMww9WDRZ7zXjLmK3PsZPwbgBWd','FWznbcNXWQuHTawe9RxvQ2LdCENssh12dsznf4RiouN5']);
const KNOWN_MIXER_ADDRESSES = new Set([]);
async function getWalletTransactions(address, limit = 50) {
    if (!config_1.config.helius.apiKey) { logger_1.default.warn('Helius: No API key configured'); return []; }
    try {
        const response = await axios_1.default.get(HELIUS_API + '/addresses/' + address + '/transactions', {
            params: { 'api-key': config_1.config.helius.apiKey, limit, type: 'TRANSFER' }, timeout: 10000
        });
        return Array.isArray(response.data) ? response.data : [];
    } catch (error) { logger_1.default.error('Helius: Failed to fetch transactions: ' + error.message); return []; }
}
async function analyzeTransactionPattern(address) {
    const transactions = await getWalletTransactions(address);
    if (transactions.length === 0) { return { totalTransactions: 0, uniqueCounterparties: 0, suspiciousPatterns: [], knownExchangeInteractions: false, mixerInteractions: false }; }
    const counterparties = new Set();
    const suspiciousPatterns = [];
    let knownExchangeInteractions = false;
    let mixerInteractions = false;
    const amounts = [];
    const timestamps = [];
    for (const tx of transactions) {
        if (tx.timestamp) timestamps.push(tx.timestamp);
        const transfers = tx.nativeTransfers || [];
        for (const transfer of transfers) {
            const peer = transfer.fromUserAccount !== address ? transfer.fromUserAccount : transfer.toUserAccount;
            if (peer) counterparties.add(peer);
            if (transfer.amount > 0) amounts.push(transfer.amount);
            if (KNOWN_EXCHANGE_ADDRESSES.has(transfer.fromUserAccount) || KNOWN_EXCHANGE_ADDRESSES.has(transfer.toUserAccount)) knownExchangeInteractions = true;
            if (KNOWN_MIXER_ADDRESSES.has(transfer.fromUserAccount) || KNOWN_MIXER_ADDRESSES.has(transfer.toUserAccount)) {
                mixerInteractions = true;
                if (!suspiciousPatterns.includes('MIXER_INTERACTION_DETECTED')) suspiciousPatterns.push('MIXER_INTERACTION_DETECTED');
            }
        }
    }
    const smallTxCount = amounts.filter((a) => a < 1000000000).length;
    if (smallTxCount > amounts.length * 0.8 && amounts.length > 15) suspiciousPatterns.push('HIGH_FREQUENCY_SMALL_TRANSACTIONS');
    if (counterparties.size > 25 && transactions.length < 50) suspiciousPatterns.push('EXCESSIVE_COUNTERPARTY_DIVERSITY');
    const roundAmounts = amounts.filter((a) => a % 1000000000 === 0);
    if (roundAmounts.length > amounts.length * 0.7 && amounts.length > 10) suspiciousPatterns.push('ROUND_AMOUNT_STRUCTURING');
    if (timestamps.length >= 2) {
        const timeSpanSeconds = Math.max(...timestamps) - Math.min(...timestamps);
        const txPerHour = (transactions.length / timeSpanSeconds) * 3600;
        if (txPerHour > 20 && transactions.length > 10) suspiciousPatterns.push('RAPID_TRANSACTION_BURST');
    }
    return { totalTransactions: transactions.length, uniqueCounterparties: counterparties.size, suspiciousPatterns, knownExchangeInteractions, mixerInteractions };
}
