"use strict";

var Logger = require("dw/system/Logger");
var Resource = require("dw/web/Resource");
var Calendar = require("dw/util/Calendar");
var StringUtils = require("dw/util/StringUtils");

function MarigoldMemberAvailablePoint() {
    this.availablePoint = 0;
    this.pointExpirationDate = null;
    this.empty = true;
    this.error = false;
    this.serviceErrorMessage = "";
}

// extended methods/properties
MarigoldMemberAvailablePoint.prototype = {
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

    // Gets the list of coupons from Marigold API
    getAvailablePoints: function () {
        try {
            var AuthHelper = require("*/cartridge/scripts/login/auth");
            var marigoldAPI = require("*/cartridge/scripts/api/marigoldLoyaltyAPI");

            var integration_id = AuthHelper.getExternalCustomerID();
            var apiPointsObj = marigoldAPI.getAvailablePoints(integration_id);        
            
            if (apiPointsObj && !apiPointsObj.error) {
                var pointExpirationDateObject = new Calendar(new Date(apiPointsObj.data.metric_expiration["Point Expiration Rule"].point.next_expiration_date));
                this.availablePoint = apiPointsObj.data.metrics.point.balance;
                this.pointExpirationDate = StringUtils.formatCalendar(pointExpirationDateObject, "yyyy/MM/dd");
            } else {
                var contentHelper = require("*/cartridge/scripts/helpers/content");

                this.error = true;
                this.serviceErrorMessage = Resource.msgf("service.coupon.unavailable.message", "common", null, contentHelper.getCustomerServiceURL());
                this.logError(apiPointsObj.errorMessage);
            }

            return this;
        } catch (error) {
            this.logError(error);

            return [];
        }
    },
};

module.exports = MarigoldMemberAvailablePoint;
