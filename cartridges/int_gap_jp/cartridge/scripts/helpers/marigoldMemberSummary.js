"use strict";

var Logger = require("dw/system/Logger");
var Resource = require("dw/web/Resource");
var StringUtils = require("dw/util/StringUtils");
var Money = require("dw/value/Money");

function MarigoldMemberSummary() {
    this.currentTier = "REGULAR";
    this.badgeClass = "";
    this.annualAmount = 0;

    // 4 tiers
    this.tiers = [];

    // 3 progress segments
    this.segments = [];

    this.currentTier = "REGULAR";
    this.annualAmount = 0;

    // Rank message properties
    this.requiredAmount = 0;
    this.nextTierName = null;
    this.rankMessageType = null;

    this.empty = true;
    this.error = false;
    this.errorMessage = "";
}

// extended methods/properties
MarigoldMemberSummary.prototype = {
    // Holds the temp data
    // @private
    temp: {},

    // Handles the error message
    // @private
    logError: function (error) {
        var errorText =  error.message + " : " + error.stack;

        this.error = true;
        this.errorMessage = !empty(this.errorMessage) ? (this.errorMessage + " | ") : "";
        this.errorMessage += errorText;

        Logger.error(errorText);
    },

    // Gets the list of coupons from Marigold API
    getMemberSummary: function () {
        try {
            var AuthHelper = require("*/cartridge/scripts/login/auth");
            var marigoldAPI = require("*/cartridge/scripts/api/marigoldLoyaltyAPI");
            var integration_id = AuthHelper.getExternalCustomerID();

            var apiMemberSummaryObj = marigoldAPI.getMemberSummary(integration_id);
                     
            if (apiMemberSummaryObj && !apiMemberSummaryObj.error) {
                var tierData  = apiMemberSummaryObj.data.tier;
                var metrics = apiMemberSummaryObj.data.metrics;
                this.currentTier = tierData.current_tier ? tierData.current_tier.label.toUpperCase() : "REGULAR";
                this.badgeClass = tierData.current_tier.name;

                this.annualAmount = metrics.total_purchase_amount ? Number(metrics.total_purchase_amount.balance) : 0;
                var sortedTiers = tierData.tiers.sort(function (a, b) {
                    return a.metric_thresholds.total_purchase_amount -
                        b.metric_thresholds.total_purchase_amount;
                });

                for (var i = 0; i < sortedTiers.length; i++) {

                    var thresholdValue = sortedTiers[i].metric_thresholds.total_purchase_amount;

                    this.tiers.push({
                        label: sortedTiers[i].label.toUpperCase(),
                        threshold: thresholdValue,
                        formattedThreshold: StringUtils.formatMoney(new Money(thresholdValue, session.currency.currencyCode))
                    });
                }

                for (var j = 0; j < this.tiers.length - 1; j++) {
                    var min = this.tiers[j].threshold;
                    var max = this.tiers[j + 1].threshold;
                    var progress = 0;

                    if (this.annualAmount >= max) {
                        progress = 100;
                    } else if (this.annualAmount > min) {
                        progress = ((this.annualAmount - min) / (max - min)) * 100;
                    } else {
                        progress = 0;
                    }

                    this.segments.push({
                        from: this.tiers[j].label,
                        to: this.tiers[j + 1].label,
                        progress: Math.min(progress, 100)
                    });
                }

                var currentIndex = -1;

                for (var k = 0; k < this.tiers.length; k++) {
                    if (this.tiers[k].label === this.currentTier) {
                        currentIndex = k;
                        break;
                    }
                }

                if (currentIndex !== -1) {

                    var currentThreshold = this.tiers[currentIndex].threshold;

                    // REGULAR special case
                    if (this.currentTier === "REGULAR") {

                        var nextTier = this.tiers[currentIndex + 1];

                        this.requiredAmount = nextTier.threshold - this.annualAmount;
                        this.nextTierName = nextTier.label;
                        this.rankMessageType = "UPGRADE";
                    } else {
                        // If below minimum of current tier → maintain
                        if (this.annualAmount < currentThreshold) {

                            this.requiredAmount = currentThreshold - this.annualAmount;
                            this.nextTierName = this.currentTier;
                            this.rankMessageType = "MAINTAIN";
                        } else {
                            // Upgrade case
                            if (this.tiers[currentIndex + 1]) {

                                var next = this.tiers[currentIndex + 1];

                                this.requiredAmount = next.threshold - this.annualAmount;
                                this.nextTierName = next.label;
                                this.rankMessageType = "UPGRADE";
                            } else {
                                // Platinum (top tier)
                                this.requiredAmount = 0;
                                this.nextTierName = null;
                                this.rankMessageType = "TOP";
                            }
                        }
                    }
                }

                if (this.requiredAmount < 0) {
                    this.requiredAmount = 0;
                }
            } else {
                var contentHelper = require("*/cartridge/scripts/helpers/content");

                this.error = true;
                this.serviceErrorMessage = Resource.msgf("service.coupon.unavailable.message", "common", null, contentHelper.getCustomerServiceURL());
                this.logError(apiMemberSummaryObj.errorMessage);
            }

            return this;
        } catch (error) {
            this.logError(error);

            return [];
        }
    },
};

module.exports = MarigoldMemberSummary;
