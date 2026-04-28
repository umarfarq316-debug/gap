var Resource = require("dw/web/Resource");
var Logger = require("dw/system/Logger").getLogger("GapTech", "MarigoldProfile");

// script modules
var urlHelper = require("*/cartridge/scripts/helpers/url");
var MarigoldMemberAvailablePoint = require("*/cartridge/scripts/helpers/marigoldMemberPoint");

var brandMap = {};
var brandArray = [];

function MarigoldPoint(obj) {
    this.empty = false;
    this.raw = obj || null;
    this.init();
}

MarigoldPoint.prototype.init = function () {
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

        var availablePointsModel = new MarigoldMemberAvailablePoint();
        var availablePoints = availablePointsModel.getAvailablePoints();
        var availablePoint = parseInt(availablePoints.availablePoint, 10);

        this.offerResponseId = point.id;
        this.name = point.heading;
        this.brandIDs = brandArray;
        // Use eventIdCounts to determine multiCoupon
        this.hybrid = hasOnlineCoupon && hasStoreCoupon;
        this.inStore = !hasOnlineCoupon && hasStoreCoupon;
        this.online = hasOnlineCoupon && !this.hybrid;
        this.bannerImg = !empty(point.image_url) ? urlHelper.toHttps(point.image_url) : null;
        this.requiredPoints = point.points;
        this.isRedeemable = availablePoint >= parseInt(this.requiredPoints, 10);

        var typeResource = this.hybrid ? "hybrid" : (this.online ? "online" : "store");

        this.type = Resource.msgf("points.type." + typeResource, "account", null);
    } catch (error) {
        Logger.error("Error in MarigoldPoint.init: {0}", error);
    }

    return this;
};

module.exports = MarigoldPoint;
