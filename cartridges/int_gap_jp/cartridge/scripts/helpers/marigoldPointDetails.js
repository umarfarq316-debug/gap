"use strict";

// dw scripts
var Resource = require("dw/web/Resource");
var Logger = require("dw/system/Logger");
// script modules
var urlHelper = require("*/cartridge/scripts/helpers/url");

var brandMap = {};
var brandArray = [];
function MarigoldPointDetails(obj) {
    this.empty = false;
    this.raw = obj || null;
    this.init();
}

MarigoldPointDetails.prototype.init = function () {
    try {
        var point = this.raw;
        this.empty = point == null;

        if (point == null) {
            return this;
        }
        var availableStoreTypes = point ? point.subheading : [];
        var hasStoreCoupon = availableStoreTypes.toLowerCase().split(",").some(storeType => (storeType.trim().includes("destination") || storeType.trim().includes("neighborhood") || storeType.trim().includes("outlet") || storeType.trim().includes("specialty") || storeType.trim().includes("factory")));
        var hasOnlineCoupon = availableStoreTypes.toLowerCase().split(",").some(storeType => storeType.trim().includes("online"));
        var items = point.subheading.split(",");
        items.forEach(function(item) {
            var brand = item.trim().split(" ")[0].toUpperCase();
            if (!brandMap[brand]) {
                brandMap[brand] = true;
                brandArray.push(brand);
            }
        }); 
        
        this.offerResponseId = point.id;
        this.name = point.heading;
        this.brandIDs = brandArray.reverse();
        this.hybrid = hasOnlineCoupon && hasStoreCoupon;
        this.inStore = !hasOnlineCoupon && hasStoreCoupon;
        this.online = hasOnlineCoupon && !this.hybrid;
        this.bannerImg = !empty(point.image_url) ? urlHelper.toHttps(point.image_url) : null;
        this.requiredPoints = point.points;
        this.content = point.body;
        
        var typeResource = this.hybrid ? "hybrid" : (this.online ? "online" : "store");

        this.type = Resource.msgf("points.type." + typeResource, "account", null);
    } catch (error) {
        Logger.error("Error in MarigoldPointDetails.init: {0}", error);
    }

    return this;
};

MarigoldPointDetails.prototype.getPoint = function (rewardID) {
    var marigold = require("*/cartridge/scripts/api/marigoldLoyaltyAPI");
    var Logger = require("dw/system/Logger");

    try {
        var rewardDetail = marigold.getRewardDetails(rewardID);
        
        this.raw = rewardDetail && !rewardDetail.error && !empty(rewardDetail.data) ? rewardDetail.data : null;
        return this.init();
    } catch (error) {
        Logger.error("Error in MarigoldPointDetails.getPoint for Reward ID {0}: {1}", rewardID, error.toString());
        return this;
    }
};

module.exports = MarigoldPointDetails;
