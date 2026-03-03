"use strict";

var Logger = require("dw/system/Logger");
var Resource = require("dw/web/Resource");
function MarigoldPointsList() {
    this.allPoints = [];
    this.sortedPointsList = [];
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
                return point;
            });

            var sortedPointsList = this.sortPoints();
            this.sortedPointsList = sortedPointsList.allPoints;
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
    // @property {Array} temp.inactiveBrandPoints the list of inactive points sorted by brand
    sortPoints: function () {
        try {
            var sortedPoints = this.sortPointsByEligibility()
                .sortPointsByBrand();

            this.activePoints = sortedPoints.allPoints.filter(function (point) {
                return !point.empty;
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

            var activeBrandPoints = [], bothBrandsPoints = [], inactiveBrandPoints = [];
            this.allPoints.forEach(function (point) {
                var brands = point.brandIDs || [];
                var hasActive = brands.indexOf(activeBrand) !== -1;
                if (hasActive && brands.length === 1) {
                    activeBrandPoints.push(point);
                } else if (hasActive && brands.length > 1) {
                    bothBrandsPoints.push(point);
                } else {
                    inactiveBrandPoints.push(point);
                }
            });

            this.allPoints = activeBrandPoints.concat(bothBrandsPoints).concat(inactiveBrandPoints);

        } catch (error) {
            this.logError(error);
        }

        return this;
    },

    // Sorts the points list by applying the point eligibility sort rule (Redeemable/Non-Redeemable)
    sortPointsByEligibility: function () {
        try {
            var collections = require('*/cartridge/scripts/util/collections');
            var redeemable = [], nonRedeemable = [];

            for (var point of this.allPoints) {
                if (point.isRedeemable) {
                    redeemable.push(point);
                } else {
                    nonRedeemable.push(point);
                }
            }

            // Redeemable → DESC by points
            redeemable = collections.arraySort(redeemable, function (a, b) {
                return parseInt(b.requiredPoints, 10) > parseInt(a.requiredPoints, 10);
            });

            // Non-Redeemable → ASC by points
            nonRedeemable = collections.arraySort(nonRedeemable, function (a, b) {
                return parseInt(a.requiredPoints, 10) > parseInt(b.requiredPoints, 10);
            });

            this.allPoints = redeemable.concat(nonRedeemable);
        } catch (error) {
            this.logError(error);
        }

        return this;
    },
};

// exports
module.exports = MarigoldPointsList;
