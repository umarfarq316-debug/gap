"use strict";

// dw scripts
var Resource = require("dw/web/Resource");
var Logger = require("dw/system/Logger").getLogger("GapTech", "MarigoldProfile");

// script modules
var urlHelper = require("*/cartridge/scripts/helpers/url");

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
        var applicableBrands = require("*/cartridge/scripts/helpers/brandCouponHelper").getApplicableBrands();
        var appliedCoupons = require("*/cartridge/scripts/helpers/brandCouponHelper").getAppliedCoupons();
        var availableStoreTypes = coupon.offer ? coupon.offer.subheading : [];
        var storeTypeArray = availableStoreTypes.split(",").map(storeType => storeType.trim());
        var hasOnlineCoupon = availableStoreTypes.toLowerCase().split(",").some(storeType => storeType.trim().includes("online"));
        
        this.id = coupon.offer.integration_id;
        this.offerResponseId = coupon.id;
        this.name = coupon.offer.label;
        this.notes = coupon.offer.details;
        this.content = coupon.offer.body;
        this.brandID = coupon.offer.categories[0].toUpperCase() === activeBrand ? activeBrand : coupon.offer.categories[0].toUpperCase();
        this.applicableOnCurrentBasket = applicableBrands.indexOf(this.brandID) != -1;
        this.active = new Date(coupon.usage_end_date) > new Date();
        this.expiryDate = coupon.usage_end_date.split("T")[0].replace(/-/g, "/");

        // Use eventIdCounts to determine multiCoupon
        this.multiCoupon = this.eventIdCounts[this.id] > 1;
        this.hybrid = hasOnlineCoupon && storeTypeArray.length > 1;
        this.inStore = !hasOnlineCoupon && storeTypeArray.length > 0;
        this.online = hasOnlineCoupon && !this.hybrid;
        this.couponCode = coupon.coupon.barcode;
        this.applied = appliedCoupons.indexOf(coupon.coupon.barcode) != -1;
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

module.exports = MarigoldCoupon;
