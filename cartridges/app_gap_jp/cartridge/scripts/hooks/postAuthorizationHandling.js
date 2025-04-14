'use strict';
var constants = require("*/cartridge/scripts/APIConstants");

/**
 * This function is to handle the post payment authorization customizations
 * @param {Object} result - Authorization Result
 */
function postAuthorization(paymentResponse) { // eslint-disable-line no-unused-vars
    var acceptedResultCodes = [constants.RESULTCODES.AUTHORISED, constants.RESULTCODES.SOFTDECLINE];
    var presentToShopperResultCodes = [constants.RESULTCODES.IDENTIFYSHOPPER, constants.RESULTCODES.CHALLENGESHOPPER];
    var refusedResultCodes = [constants.RESULTCODES.ERROR, constants.RESULTCODES.REFUSED, constants.RESULTCODES.DECLINED,];
    var resultCode = "rescode" in paymentResponse ? paymentResponse.rescode : null;
    // Check the response object from payment call
    if (acceptedResultCodes.indexOf(resultCode) !== -1) {
        return {
            isFinal: true,
            paymentResponse: paymentResponse
        }
    } else if (presentToShopperResultCodes.indexOf(resultCode) !== -1) {
        return {
            isFinal: false,
            paymentResponse: paymentResponse
        }
    } else {
        return {
            isFinal: false,
            error: true,
            paymentResponse: paymentResponse
        }
    }
    return paymentResponse;
}

exports.postAuthorization = postAuthorization;
