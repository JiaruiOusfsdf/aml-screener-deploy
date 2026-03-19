"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const ofac_service_1 = require("../services/ofac.service");
const blacklist_service_1 = require("../services/blacklist.service");
const router = (0, express_1.Router)();
router.get('/health', (_req, res) => {
    const sanctions = (0, ofac_service_1.getSanctionsListInfo)();
    const blacklist = (0, blacklist_service_1.getBlacklistInfo)();
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        version: '1.0.0',
        data: {
            sanctionedAddresses: sanctions.size,
            sanctionsLastUpdated: sanctions.lastUpdated,
            blacklistedAddresses: blacklist.size,
        },
    });
});
exports.default = router;
