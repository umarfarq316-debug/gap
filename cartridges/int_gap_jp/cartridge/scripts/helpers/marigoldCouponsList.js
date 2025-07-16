"use strict";

/**
 * @module marigoldCouponsList
 * @description This module is used to get the list of coupons from CRM
 */

// dw scripts
var BasketMgr = require("dw/order/BasketMgr");
var Transaction = require("dw/system/Transaction");
var Logger = require("dw/system/Logger").getLogger("MarigoldCouponList", "CouponList");
var Resource = require("dw/web/Resource");

var JSONHelper = require("*/cartridge/scripts/helpers/json");

/**
 * @constructor
 * @description This is the constructor for CouponsList
 * @returns {Object} CouponsList
 * @example
 * var CouponsList = require("int_gap_jp/cartridge/scripts/helpers/marigoldCouponsList");
 * var couponsList = new CouponsList();
 * @alias module:marigoldCouponsList
 */
function MarigoldCouponsList() {
    this.allCoupons = [];
    this.sortedCouponsList = [];
    this.empty = true;
    this.error = false;
    this.serviceErrorMessage = "";
}

// extended methods/properties
MarigoldCouponsList.prototype = {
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
    getAllCoupons: function () {
        try {
            var AuthHelper = require("*/cartridge/scripts/login/auth");
            var integration_id = AuthHelper.getExternalCustomerID();
            var couponList = [];
            var marigoldAPI = require("*/cartridge/scripts/api/marigoldLoyaltyAPI");
            var filteredCouponList = [];
            var barcodeList = [];

            var marigoldAuthToken = session.privacy.marigoldAuthToken;
            var ssoToken = session.privacy.ssoToken;
            var apiCouponsObj = null;
            
            // If both tokens are missing, fetch a new token and create an account
            if (!marigoldAuthToken && !ssoToken) {
                var authResponse = marigoldAPI.getOAuthMarigoldAPI();
                
                if (authResponse && authResponse.access_token) {
                    var marigoldAccount = marigoldAPI.createMarigoldMemberSSO(null, integration_id, authResponse.access_token);
                    
                    if (marigoldAccount && marigoldAccount.data && marigoldAccount.data.access_token) {
                        apiCouponsObj = marigoldAPI.getMarigoldMemberSummary(marigoldAccount.data.access_token);
                    }
                }
            } else {
                apiCouponsObj = marigoldAPI.getMarigoldMemberSummary(ssoToken);
            
                if (apiCouponsObj && apiCouponsObj.error && (apiCouponsObj.error.message.name)) {
                    var newSSOToken = marigoldAPI.refreshSSOToken(apiCouponsObj.error.message.name);
                    
                    if (newSSOToken && newSSOToken.access_token) {
                        apiCouponsObj = marigoldAPI.getMarigoldMemberSummary(newSSOToken.access_token);
                    }
                }
            }            
            
            if (apiCouponsObj && !apiCouponsObj.error) {
                couponList = !empty(apiCouponsObj) ? apiCouponsObj.data.responses : [];

                if (couponList.length > 0) {
                    for (var i = 0; i < couponList.length; i++) {
                        var couponData = couponList[i];
                        if (barcodeList.indexOf(couponData.coupon.barcode)===-1) {
                            if (!empty(couponData.coupon.barcode)) {
                                barcodeList.push(couponData.coupon.barcode);
                                filteredCouponList.push(couponData);
                            } else {
                                filteredCouponList.push(couponData);
                            }
                        }
                    }
                    var marigoldCouponModel = require("*/cartridge/scripts/helpers/marigoldCoupon");

                    this.allCoupons = filteredCouponList.map(function (coupon) {
                        return new marigoldCouponModel(coupon);
                    });
                    this.empty = false;
                }
            } else {
                var contentHelper = require("*/cartridge/scripts/helpers/content");

                this.error = true;
                this.serviceErrorMessage = Resource.msgf("service.coupon.unavailable.message", "common", null, contentHelper.getCustomerServiceURL());
                this.logError(apiCouponsObj.errorMessage);
            }

            return this.allCoupons;
        } catch (error) {
            this.logError(error);

            return [];
        }
    },

    // @return {Array} the coupons list sorted by brand, type, store and expiry date
    getSortedCouponList: function () {
        try {
            var couponsList = this.allCoupons.length > 0 ? this.allCoupons : this.getAllCoupons();
            if (couponsList.length == 0) {
                return [];
            }
            // filters out the redeemed coupons
            this.allCoupons = this.allCoupons.filter(function (coupon) {
                return !coupon.redeemed;
            });

            var sortedCouponsList = this.sortCoupons();

            var basket = BasketMgr.getCurrentOrNewBasket();
            var appliedCoupons = sortedCouponsList.allCoupons
                .filter(function (reward) { return reward.applied; })
                .map(function (reward) { return reward.offerResponseId; });    

            Transaction.wrap(function () {
                basket.custom.appliedCouponIDs = JSONHelper.stringify(appliedCoupons);
            });

            this.sortedCouponsList = sortedCouponsList.activeCoupons.concat(sortedCouponsList.expiredCoupons);
        } catch (error) {
            this.logError(error);
        }

        return this.sortedCouponsList;
    },

    // Sorts the coupons list by applying the custom rules
    // @name marigoldCouponsList#sortCoupons
    // @property {Array} activeCoupons the list of active coupons
    // @property {Array} expiredCoupons the list of expired coupons
    // @property {Object} temp the temporary object used to store the sorted coupons
    // @property {Array} temp.activeBrandCoupons the list of active coupons sorted by brand
    // @property {Array} temp.inactiveBrandCoupons the list of inactive coupons sorted by
    sortCoupons: function () {
        try {
            var sortedCoupons = this.sortCouponsByType()
                .sortCouponsByExpiryDate()
                .sortCouponsByStore()
                .sortCouponsByBrand();

            this.activeCoupons = sortedCoupons.allCoupons.filter(function (coupon) {
                return coupon.active;
            });

            this.expiredCoupons = sortedCoupons.allCoupons.filter(function (coupon) {
                return !coupon.active;
            });
        } catch (error) {
            this.logError(error);
        }

        return this;
    },

    // Sorts the coupons list by applying the brand sort rule and stores the outcome in temp
    sortCouponsByBrand: function () {
        try {
            var activeBrand = session.custom.brand.toUpperCase();

            var activeBrandCoupons = [], inactiveBrandCoupons = [];
            this.allCoupons.forEach(function (coupon) {
                if (coupon.brandID == activeBrand) {
                    activeBrandCoupons.push(coupon);
                } else {
                    inactiveBrandCoupons.push(coupon);
                }
            });

            this.allCoupons = activeBrandCoupons.concat(inactiveBrandCoupons);

        } catch (error) {
            this.logError(error);
        }

        return this;
    },

    // Sorts the coupons list by applying the coupon type sort rule (multiple/single-use)
    sortCouponsByType: function () {
        try {
            var singleUseCoupons = [], multiUseCoupons = [];

            for (var coupon of this.allCoupons) {
                if (coupon.multiCoupon) {
                    multiUseCoupons.push(coupon);
                } else {
                    singleUseCoupons.push(coupon);
                }
            }

            this.allCoupons = singleUseCoupons.concat(multiUseCoupons);
        } catch (error) {
            this.logError(error);
        }

        return this;
    },

    // Sorts the coupons list by applying the coupon type sort rule (online, in-store, online|in-store)
    sortCouponsByStore: function () {
        try {
            var onlineCoupons = [], storeCoupons = [], hybridCoupons = [];
            this.allCoupons.forEach(function (coupon) {

                if (coupon.hybrid) {
                    hybridCoupons.push(coupon);
                } else if (coupon.online) {
                    onlineCoupons.push(coupon);
                } else {
                    storeCoupons.push(coupon);
                }
            });

            this.allCoupons = hybridCoupons.concat(storeCoupons).concat(onlineCoupons);
        } catch (error) {
            this.logError(error);
        }

        return this;
    },

    // Sorts the coupons by expiry date
    sortCouponsByExpiryDate: function () {
        try {
            var collection = require("*/cartridge/scripts/util/collections");
            var sortedByDate = collection.arraySort(this.allCoupons, function (a, b) {
                var aDate = new Date(a.raw.usage_end_date);
                var bDate = new Date(b.raw.usage_end_date);

                return aDate > bDate;
            });

            this.allCoupons = sortedByDate;
        } catch (error) {
            this.logError(error);
        }

        return this;
    }
};

// exports
module.exports = MarigoldCouponsList;
