"use strict";

// dw scripts
var Resource = require("dw/web/Resource");
var Logger = require("dw/system/Logger").getLogger("GapTech", "MarigoldProfile");

// script modules
var urlHelper = require("*/cartridge/scripts/helpers/url");

var barcodeCountMap = {};
var seenInstanceMap = {};
var deduplicatedCoupons = [];
var brandMap = {};
var brandArray = [];
function MarigoldCoupon(obj) {
    this.empty = false;
    this.raw = obj || null;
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


        var applicableBrands = require("*/cartridge/scripts/helpers/brandCouponHelper").getApplicableBrands();
        var appliedCoupons = require("*/cartridge/scripts/helpers/brandCouponHelper").getAppliedCoupons();
        var availableStoreTypes = coupon.offer ? coupon.offer.subheading : [];
        var availableCouponCategories = coupon ? coupon.offer.categories : [];
        var hasStoreCoupon = availableStoreTypes.toLowerCase().split(",").some(storeType => (storeType.trim().includes("destination") || storeType.trim().includes("neighborhood") || storeType.trim().includes("outlet") || storeType.trim().includes("specialty") || storeType.trim().includes("factory")));
        var hasOnlineCoupon = availableStoreTypes.toLowerCase().split(",").some(storeType => storeType.trim().includes("online"));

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
        this.brandIDs = brandArray.reverse();
        this.applicableOnCurrentBasket = applicableBrands.some(brand => availableCouponCategories.map(couponCategory => couponCategory.toUpperCase()).includes(brand));
        this.active = new Date(coupon.usage_end_date) > new Date();
        this.expiryDate = coupon.usage_end_date.split("T")[0].replace(/-/g, "/");

        // Use eventIdCounts to determine multiCoupon
        this.multiCoupon = availableCouponCategories.some(couponCategory => couponCategory.includes("unlimited"));
        this.hybrid = hasOnlineCoupon && hasStoreCoupon;
        this.inStore = !hasOnlineCoupon && hasStoreCoupon;
        this.online = hasOnlineCoupon && !this.hybrid;
        this.couponCode = !empty(coupon.coupon.barcode) ? coupon.coupon.barcode : (coupon && coupon.certificate && coupon.certificate.code ? coupon.certificate.code : null);
        this.applied = appliedCoupons.indexOf(coupon.coupon.barcode) != -1;
        this.bannerImg = !empty(coupon.offer.image_url) ? urlHelper.toHttps(coupon.offer.image_url) : null;

        this.couponType = Resource.msg("label.coupons.type." + (this.multiCoupon ? "multiple" : "single"), "account", null);
        var typeResource = this.hybrid ? "hybrid" : (this.online ? "online" : "store");

        this.type = Resource.msgf("coupons.type." + typeResource, "account", null);
    } catch (error) {
        Logger.error("Error in MarigoldCoupon.init: {0}", error);
    }

    return this;
};

module.exports = MarigoldCoupon;
