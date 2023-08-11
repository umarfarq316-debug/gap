"use strict";

// dw scripts
var Resource = require("dw/web/Resource");
var StringUtils = require("dw/util/StringUtils");
var BasketMgr = require("dw/order/BasketMgr");
var Logger = require("dw/system/Logger").getLogger("GapTech", "CRMProfile");

// script modules
var Enum = require("*/cartridge/scripts/helpers/enum");
var urlHelper = require("*/cartridge/scripts/helpers/url");
var CalndarUtil = require("*/cartridge/scripts/util/calendarUtil");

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
        Logger.error("Error in CRMCoupon.getAppliedCoupons: {0}", error);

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
        Logger.error("Error in CRMCoupon.getApplicableBrands: {0}", e);

        return [];
    }
}


function CRMCoupon(obj) {
    this.empty = false;
    this.raw = obj || null;
    this.init();
}

CRMCoupon.prototype.init = function () {
    try {
        var activeBrand = session.custom.brand.toUpperCase();
        var coupon = this.raw;
        this.empty = coupon == null;

        if (coupon == null) {
            return this;
        }

        var appliedCoupons = getAppliedCoupons();
        var applicableBrands = getApplicableBrands();
        var availableStoreTypes = coupon.availableStoreTypes || [];
        var hasOnlineCoupon = availableStoreTypes.some(function (storeType) {
            return storeType.name.toLowerCase().indexOf("online") !== -1;
        });

        this.id = coupon.id;
        this.name = coupon.name;
        this.notes = coupon.notes;
        this.content = coupon.content;
        this.brandID = coupon.availableBrands.indexOf(activeBrand) != -1
            ? activeBrand : Enum.Brand.NAMESPACE[coupon.availableBrands[0]];
        this.applicableOnCurrentBasket = applicableBrands.indexOf(this.brandID) != -1;

        var currentSiteCalendar = CalndarUtil.convertUTCDateToSiteCalendar(new Date());
        var availableEndAtCalendar = CalndarUtil.convertUTCDateToSiteCalendar(new Date(coupon.availableEndAt));

        this.active = currentSiteCalendar.before(availableEndAtCalendar);
        this.redeemed = !empty(coupon.availableCount) && coupon.availableCount == 0;
        this.expiryDate = StringUtils.formatCalendar(availableEndAtCalendar, "yyyy/MM/dd");
        this.multiCoupon = (empty(coupon.availableCount) || coupon.availableCount == null);
        this.hybrid = hasOnlineCoupon && availableStoreTypes.length > 1;
        this.inStore = !hasOnlineCoupon && availableStoreTypes.length > 0;
        this.online = hasOnlineCoupon && !this.hybrid;
        this.couponCode = coupon.ecCouponCode;
        this.applied = appliedCoupons.indexOf(coupon.ecCouponCode) != -1;
        this.bannerImg = !empty(coupon.bannerImageUrl) ? urlHelper.toHttps(coupon.bannerImageUrl) : null;
        this.qrImg = !empty(coupon.sqrcImageUrl) ? urlHelper.toHttps(coupon.sqrcImageUrl) : null;

        var couponType = Resource.msg("label.coupons.type." + (this.multiCoupon ? "multiple" : "single"), "account", null);
        var typeResource = this.hybrid ? "hybrid" : (this.online ? "online" : "store");

        this.type = Resource.msgf("coupons.type." + typeResource, "account", null, couponType);
    } catch (error) {
        Logger.error("Error in CRMCoupon.init: {0}", error);
    }

    return this;
};

CRMCoupon.prototype.getCoupon = function (couponID) {
    var CRMProfileHelper = require("*/cartridge/scripts/helpers/CRMProfileHelper");
    try {
        var AuthHelper = require("*/cartridge/scripts/login/auth");
        var memberID = AuthHelper.getExternalCustomerID();

        var couponDetail = CRMProfileHelper.getCouponDetails(memberID, couponID);

        this.raw = !couponDetail.error && !empty(couponDetail.message) ? couponDetail.message : null;

        return this.init();
    } catch (error) {
        Logger.error("Error in CRMCoupon.get: {0}", error);

        return this;
    }
};


module.exports = CRMCoupon;
