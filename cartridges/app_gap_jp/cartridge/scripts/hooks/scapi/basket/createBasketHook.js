var Status = require('dw/system/Status');
var Logger = require('dw/system/Logger');
var basketResponseHelper = require("*/cartridge/scripts/helpers/basketResponseHelper");

// dw.ocapi.shop.basket.afterPOST
exports.afterPOST = function (basket) {
    if (request.isSCAPI()) {
        try {
            var externalCustomerID = null;
            if (basket && basket.customer && basket.customer.profile && basket.customer.profile.credentials && basket.customer.profile.credentials.externalID) {
                externalCustomerID = basket.customer.profile.credentials.externalID;
            }
            if (externalCustomerID) {
               basket.custom.externalCustomerID = externalCustomerID; 
            }
        } catch (error) {
            Logger.error('Error in  dw.ocapi.shop.basket.afterPOST hook: ' + error.message);
            return new Status(Status.ERROR);
        }
    }
}