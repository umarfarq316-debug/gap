"use strict";
var Logger = require("dw/system/Logger").getLogger("Marigold", "AppliedCouponBrands");
var BasketMgr = require("dw/order/BasketMgr");
var cache = {
    basket: BasketMgr.getCurrentOrNewBasket(),
    appliedCoupons: null,
    applicableBrands: null
};
var preferences = require("*/cartridge/scripts/helpers/preference");
var JSONHelper = require("*/cartridge/scripts/helpers/json");

/**
 * Get the applied coupons from the basket.
 *
 * @returns {Array} The applied coupons.
 */
function getAppliedCoupons() {
    try {
        var appliedCoupons = [];
        if (cache.appliedCoupons) {
            appliedCoupons = cache.appliedCoupons;
        } else {
            appliedCoupons = cache.basket.couponLineItems.toArray()
                .filter(function (coupon) { return coupon.applied; })
                .map(function (coupon) { return coupon.couponCode; });

            cache.appliedCoupons = appliedCoupons;
        }

        return appliedCoupons;
    } catch (error) {
        Logger.error("Error in MarigoldCoupon.getAppliedCoupons: {0}", error);

        return [];
    }
}

/**
 * Returns an array of product brands that are added to the current basket.
 *
 * @returns {Array}
 */
function getApplicableBrands() {
    try {
        var applicableBrands = [];
        if (cache.applicableBrands) {
            applicableBrands = cache.applicableBrands;
        } else {
            cache.basket.productLineItems.toArray()
                .forEach(function (pli) {
                    if (pli && pli.product) {
                        var brand = (pli.product.brand || session.custom.brand);

                        if (!empty(brand) && applicableBrands.indexOf(brand) === -1) {
                            applicableBrands.push(brand.toUpperCase());
                        }
                    }
                });

            cache.applicableBrands = applicableBrands;
        }

        return applicableBrands;
    } catch (e) {
        Logger.error("Error in MarigoldCoupon.getApplicableBrands: {0}", e);

        return [];
    }
}

function getValidCouponBrands(categories) {
    if (!categories || !categories.length) {
        return [];
    }
    var allowedBrands = ["br","gap"];
    return categories
        .map(function(cat) { return cat.toLowerCase(); })
        .filter(function(cat) { return allowedBrands.includes(cat); });
}

module.exports = {
    getApplicableBrands : getApplicableBrands,
    getAppliedCoupons : getAppliedCoupons,
    getValidCouponBrands : getValidCouponBrands
};
