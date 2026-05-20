"use strict";

// dw scripts
var Resource = require("dw/web/Resource");
var Logger = require("dw/system/Logger").getLogger("MarigoldCouponDetails", "CouponDetails");
// script modules
var urlHelper = require("*/cartridge/scripts/helpers/url");

var barcodeCountMap = {};
var seenInstanceMap = {};
var deduplicatedCoupons = [];
var brandMap = {};
var brandArray = [];
function MarigoldCouponDetails(obj) {
    this.empty = false;
    this.raw = obj || null;
    this.init();
}

MarigoldCouponDetails.prototype.init = function () {
    try {
        var activeBrand = session.custom.brand.toUpperCase();
        var coupon = this.raw;
        this.empty = coupon == null;

        if (coupon == null) {
            return this;
        }

        if (!empty(coupon.coupon.barcode)) {
            const barcode = coupon.coupon.barcode;

            barcodeCountMap[barcode] = (barcodeCountMap[barcode] || 0) + 1;

            if (seenInstanceMap[barcode]) {
                // Duplicate
                this.empty = true;
            } else {
                // First time seeing this barcode
                seenInstanceMap[barcode] = this; // <-- store reference to this instance
                deduplicatedCoupons.push(barcode);
                this.empty = false;
            }

            // Always set usesLeft to the current total so far
            this.usesLeft = barcodeCountMap[barcode];

            // But if it's the first seen coupon, update its usesLeft again to final count
            if (seenInstanceMap[barcode] && seenInstanceMap[barcode] !== true) {
                seenInstanceMap[barcode].usesLeft = barcodeCountMap[barcode];
            }
        }

        var applicableCouponBrands = require("*/cartridge/scripts/helpers/brandCouponHelper");
        var couponBrandIDs=require("*/cartridge/scripts/helpers/brandCouponHelper").getValidCouponBrands(coupon.offer.categories);
        var applicableBrands = applicableCouponBrands.getApplicableBrands();
        var appliedCoupons = applicableCouponBrands.getAppliedCoupons();
        var availableStoreTypes = coupon ? coupon.offer.subheading : [];
        var availableCouponCategories = coupon ? coupon.offer.categories : [];
        var hasStoreCoupon = availableStoreTypes.toLowerCase().split(",").some(storeType => (storeType.trim().includes("destination") || storeType.trim().includes("neighborhood") || storeType.trim().includes("outlet") || storeType.trim().includes("specialty") || storeType.trim().includes("factory")));
        var hasOnlineCoupon = availableStoreTypes.toLowerCase()
            .split(",")
            .some(storeType => storeType.trim().includes("online"));    
            
        var items = availableStoreTypes.split(",");

        items.forEach(function(item) {
            var brand = item.trim().split(" ")[0].toUpperCase();
            if (!brandMap[brand]) {
                brandMap[brand] = true;
                brandArray.push(brand);
            }
        });

        this.id = coupon.offer.integration_id;
        this.offerResponseId = coupon.id;
        this.name = coupon.offer.label;
        this.notes = coupon.offer.details;
        this.content = coupon.offer.body;
        this.brandIDs = brandArray;
        this.brandIDsJSON = JSON.stringify(couponBrandIDs);
        this.applicableOnCurrentBasket = applicableBrands.some(brand => availableCouponCategories.map(couponCategory => couponCategory.toUpperCase()).includes(brand));
        this.active = new Date(coupon.usage_end_date) > new Date();
        this.expiryDate = coupon.usage_end_date.split("T")[0].replace(/-/g, "/");
        this.hybrid = hasOnlineCoupon && hasStoreCoupon;
        this.inStore = !hasOnlineCoupon && hasStoreCoupon;
        this.online = hasOnlineCoupon && !this.hybrid;
        this.couponCode = !empty(coupon.coupon.barcode) ? coupon.coupon.barcode : (coupon && coupon.certificate && coupon.certificate.code ? coupon.certificate.code : null);
        this.applied = appliedCoupons.indexOf(coupon.coupon.barcode) != -1;
        this.bannerImg = !empty(coupon.offer.image_url) ? urlHelper.toHttps(coupon.offer.image_url) : null;
        this.multiCoupon = availableCouponCategories.some(couponCategory => couponCategory.includes("unlimited"));

        this.couponType = Resource.msg("label.coupons.type." + (this.multiCoupon ? "multiple" : "single"), "account", null);
        var typeResource = this.hybrid ? "hybrid" : (this.online ? "online" : "store");

        this.type = Resource.msgf("coupons.type." + typeResource, "account", null);
    } catch (error) {
        Logger.error("Error in MarigoldCoupon.init: {0}", error);
    }

    return this;
};

MarigoldCouponDetails.prototype.getCoupon = function (couponID) {
    var marigold = require("*/cartridge/scripts/api/marigoldLoyaltyAPI");
    var Logger = require("dw/system/Logger");

    try {
        var couponDetail = marigold.getCouponDetails(couponID);

        this.raw = couponDetail && !couponDetail.error && !empty(couponDetail.data) ? couponDetail.data : null;

        return this.init();
    } catch (error) {
        Logger.error("Error in MarigoldCouponDetails.getCoupon for Coupon ID {0}: {1}", couponID, error.toString());
        return this;
    }
};

module.exports = MarigoldCouponDetails;
