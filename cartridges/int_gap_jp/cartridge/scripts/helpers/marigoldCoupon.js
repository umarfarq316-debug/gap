"use strict";

// dw scripts
var Resource = require("dw/web/Resource");
var BasketMgr = require("dw/order/BasketMgr");
var Logger = require("dw/system/Logger").getLogger("GapTech", "MarigoldProfile");

// script modules
var urlHelper = require("*/cartridge/scripts/helpers/url");

var cache = {
    basket: BasketMgr.getCurrentOrNewBasket(),
    appliedCoupons: null,
    applicableBrands: null
};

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


function MarigoldCoupon(obj, eventIdCounts) {
    this.empty = false;
    this.raw = obj || null;
    this.eventIdCounts = eventIdCounts;
    this.init();
}

MarigoldCoupon.prototype.init = function () {
    try {
        var activeBrand = session.custom.brand.toUpperCase();
        var coupon = this.raw;
        this.empty = coupon == null;

        if (coupon == null) {
            return this;
        }

        var applicableBrands = getApplicableBrands();
        var appliedCoupons = getAppliedCoupons();
        var availableStoreTypes = coupon.offer ? coupon.offer.subheading : [];
        var storeTypeArray = availableStoreTypes.split(",").map(storeType => storeType.trim());
        var hasOnlineCoupon = availableStoreTypes.toLowerCase()
            .split(",")
            .some(storeType => storeType.trim().includes("online"));

        this.id = coupon.offer.id;
        this.name = coupon.offer.label;
        this.notes = coupon.offer.details;
        this.content = coupon.offer.body;
        this.brandID = coupon.offer.extra_json.brand.toUpperCase() === activeBrand ? activeBrand : coupon.offer.extra_json.brand.toUpperCase();

        this.applicableOnCurrentBasket = applicableBrands.indexOf(this.brandID) != -1;

        this.active = new Date(coupon.usage_end_date) > new Date();
        this.expiryDate = coupon.usage_end_date.split("T")[0].replace(/-/g, "/");

        // Use eventIdCounts to determine multiCoupon
        this.multiCoupon = this.eventIdCounts[this.id] > 1;

        this.hybrid = hasOnlineCoupon && storeTypeArray.length > 1;
        this.inStore = !hasOnlineCoupon && storeTypeArray.length > 0;
        this.online = hasOnlineCoupon && !this.hybrid;
        this.couponCode = coupon.offer.extra_json.event_id ? coupon.offer.extra_json.event_id.toString().replace(/,/g, "") : "";
        this.applied = appliedCoupons.indexOf(coupon.offer.extra_json.event_id) != -1;
        this.bannerImg = !empty(coupon.offer.image_url) ? urlHelper.toHttps(coupon.offer.image_url) : null;
        this.qrImg = !empty(coupon.sqrcImageUrl) ? urlHelper.toHttps(coupon.sqrcImageUrl) : null;

        var couponType = Resource.msg("label.coupons.type." + (this.multiCoupon ? "multiple" : "single"), "account", null);
        var typeResource = this.hybrid ? "hybrid" : (this.online ? "online" : "store");

        this.type = Resource.msgf("coupons.type." + typeResource, "account", null, couponType);
    } catch (error) {
        Logger.error("Error in MarigoldCoupon.init: {0}", error);
    }

    return this;
};

// MarigoldCoupon.prototype.getCoupon = function (couponID) {
//     //var CRMProfileHelper = require("*/cartridge/scripts/helpers/CRMProfileHelper");
//     var marigold = require("*/cartridge/scripts/api/marigoldLoyaltyAPI");
//     try {
//         // var couponDetail = CRMProfileHelper.getCouponDetails(couponID);
//         var marigoldAuthResponse = marigold.getOAuthMarigoldAPI();
//         var couponDetail = marigold.getCouponDetails(marigoldAuthResponse.access_token, couponID);
//         this.raw = !couponDetail.error && !empty(couponDetail.data.offers) ? couponDetail.data.offers[0] : null;

//         return this.init();
//     } catch (error) {
//         Logger.error("Error in MarigoldCoupon.get: {0}", error);

//         return this;
//     }
// };


module.exports = MarigoldCoupon;
