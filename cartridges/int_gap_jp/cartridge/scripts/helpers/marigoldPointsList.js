"use strict";

var Logger = require("dw/system/Logger");
var Resource = require("dw/web/Resource");
function MarigoldPointsList() {
    this.allCoupons = [];
    this.sortedCouponsList = [];
    this.empty = true;
    this.error = false;
    this.serviceErrorMessage = "";
}

// extended methods/properties
MarigoldPointsList.prototype = {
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

    // Gets the list of points from Marigold API
    getAllPoints: function () {
        try {
            var AuthHelper = require("*/cartridge/scripts/login/auth");
            var integration_id = AuthHelper.getExternalCustomerID();
            var pointsList = [];
            var marigoldAPI = require("*/cartridge/scripts/api/marigoldLoyaltyAPI");

            var apiPointsObj = marigoldAPI.getMarigoldRewards(integration_id);           
            
            if (apiPointsObj && !apiPointsObj.error) {
                pointsList = !empty(apiPointsObj) ? apiPointsObj.data.rewards : [];

                if (pointsList.length > 0) {
                    var marigoldPointsModel = require("*/cartridge/scripts/helpers/marigoldPoint");

                    this.allPoints = pointsList.map(function (point) {
                        return new marigoldPointsModel(point);
                    }).filter(function (pointModel) {
                        return !pointModel.empty;
                    });
                    this.empty = false;
                }
            } else {
                var contentHelper = require("*/cartridge/scripts/helpers/content");

                this.error = true;
                this.serviceErrorMessage = Resource.msgf("service.points.unavailable.message", "common", null, contentHelper.getCustomerServiceURL());
                this.logError(apiPointsObj.errorMessage);
            }

            return this.allPoints;
        } catch (error) {
            this.logError(error);

            return [];
        }
    },

    // @return {Array} the points list sorted by brand, type, store and expiry date
    getSortedPointList: function () {
        try {
            var pointsList = this.allPoints.length > 0 ? this.allPoints : this.getAllPoints();
            if (pointsList.length == 0) {
                return [];
            }
            // filters out the redeemed points
            this.allPoints = this.allPoints.filter(function (point) {
                return !point.redeemed;
            });

            this.sortedPointsList = this.sortPoints();
        } catch (error) {
            this.logError(error);
        }

        return this.sortedPointsList;
    },

    // Sorts the points list by applying the custom rules
    // @name marigoldPointsList#sortPoints
    // @property {Array} activePoints the list of active points
    // @property {Array} expiredPoints the list of expired points
    // @property {Object} temp the temporary object used to store the sorted points
    // @property {Array} temp.activeBrandPoints the list of active points sorted by brand
    // @property {Array} temp.inactiveBrandPoints the list of inactive points sorted by
    sortPoints: function () {
        try {
            var sortedPoints = this.sortPointsByType()
                .sortPointsByStore()
                .sortPointsByExpiryDate()
                .sortPointsByRank()
                .sortPointsByName()
                .sortPointsByBrand();

            this.activePoints = sortedPoints.allPoints.filter(function (point) {
                return point.active;
            });

            this.expiredPoints = sortedPoints.allPoints.filter(function (point) {
                return !point.active;
            });
        } catch (error) {
            this.logError(error);
        }

        return this;
    },

    // Sorts the points list by applying the brand sort rule and stores the outcome in temp
    sortPointsByBrand: function () {
        try {
            var activeBrand = session.custom.brand.toUpperCase();

            var activeBrandPoints = [], inactiveBrandPoints = [];
            this.allPoints.forEach(function (point) {
                if (point.brandID == activeBrand) {
                    activeBrandPoints.push(point);
                } else {
                    inactiveBrandPoints.push(point);
                }
            });

            this.allPoints = activeBrandPoints.concat(inactiveBrandPoints);

        } catch (error) {
            this.logError(error);
        }

        return this;
    },

    // Sorts the points list by applying the point type sort rule (multiple/single-use)
    sortPointsByType: function () {
        try {
            var singleUsePoints = [], multiUsePoints = [];

            for (var point of this.allPoints) {
                if (point.multiCoupon) {
                    multiUsePoints.push(point);
                } else {
                    singleUsePoints.push(point);
                }
            }

            this.allPoints = singleUsePoints.concat(multiUsePoints);
        } catch (error) {
            this.logError(error);
        }

        return this;
    },

    // Sorts the points list by applying the point type sort rule (online, in-store, online|in-store)
    sortPointsByStore: function () {
        try {
            var onlinePoints = [], storePoints = [], hybridPoints = [];
            this.allPoints.forEach(function (point) {

                if (point.hybrid) {
                    hybridPoints.push(point);
                } else if (point.online) {
                    onlinePoints.push(point);
                } else {
                    storePoints.push(point);
                }
            });

            this.allPoints = hybridPoints.concat(storePoints).concat(onlinePoints);
        } catch (error) {
            this.logError(error);
        }

        return this;
    },

    // Sorts the points by rank
    sortPointsByRank: function () {
        try {
            var collection = require("*/cartridge/scripts/util/collections");
            var rankedPoints = this.allPoints.filter(function (p) {
                return !empty(p.raw.offer.rank);
            });

            var unrankedPoints = this.allPoints.filter(function (p) {
                return empty(p.raw.offer.rank);
            });

            var sortedByRank = collection.arraySort(rankedPoints, function (a, b) {
                var aRank = a.raw.offer.rank;
                var bRank = b.raw.offer.rank;

                return aRank - bRank;
            });

            this.allPoints = sortedByRank.concat(unrankedPoints);
        } catch (error) {
            this.logError(error);
        }

        return this;
    },

    sortPointsByName: function () {
        try {
            var collection = require("*/cartridge/scripts/util/collections");

            this.allPoints = collection.arraySort(this.allPoints, function (a, b) {
                var nameA = (a.name || "").trim();
                var nameB = (b.name || "").trim();

                if (!nameA && !nameB) {
                    return 0;
                }
                if (!nameA) {
                    return 1;
                }
                if (!nameB) {
                    return -1;
                }

                var charCodeA = nameA.charCodeAt(0);
                var charCodeB = nameB.charCodeAt(0);

                // Alphabet (A–Z, a–z)
                var isAlphaA = (charCodeA >= 65 && charCodeA <= 90) || (charCodeA >= 97 && charCodeA <= 122);
                var isAlphaB = (charCodeB >= 65 && charCodeB <= 90) || (charCodeB >= 97 && charCodeB <= 122);

                if (isAlphaA !== isAlphaB) {
                    return isAlphaA ? -1 : 1;
                }

                // Hiragana / Katakana
                var isKanaA = (charCodeA >= 0x3041 && charCodeA <= 0x3096) ||
                            (charCodeA >= 0x30A1 && charCodeA <= 0x30FA);
                var isKanaB = (charCodeB >= 0x3041 && charCodeB <= 0x3096) ||
                            (charCodeB >= 0x30A1 && charCodeB <= 0x30FA);

                if (isKanaA !== isKanaB) {
                    return isKanaA ? -1 : 1;
                }

                // Numbers (0–9)
                var isNumA = charCodeA >= 48 && charCodeA <= 57;
                var isNumB = charCodeB >= 48 && charCodeB <= 57;

                if (isNumA !== isNumB) {
                    return isNumA ? -1 : 1;
                }

                // Same category → lexicographical compare
                if (nameA < nameB) {
                    return -1;
                }
                if (nameA > nameB) {
                    return 1;
                }

                return 0;
            });
        } catch (error) {
            this.logError(error);
        }
        return this;
    },

    // Sorts the points by expiry date
    sortPointsByExpiryDate: function () {
        try {
            var collection = require("*/cartridge/scripts/util/collections");
            var sortedByDate = collection.arraySort(this.allPoints, function (a, b) {
                var aDate = new Date(a.raw.usage_end_date);
                var bDate = new Date(b.raw.usage_end_date);

                return aDate - bDate;
            });

            this.allPoints = sortedByDate;
        } catch (error) {
            this.logError(error);
        }

        return this;
    }
};

// exports
module.exports = MarigoldPointsList;
