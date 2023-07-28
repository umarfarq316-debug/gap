"use strict";

/* API Includes */
var CustomObjectMgr = require("dw/object/CustomObjectMgr");

var ApiConstants = require("*/cartridge/scripts/APIConstants");

/**
 * Retrieve fake data from mock custom object instead of calling a real service
 * @param  {dw.svc.Service} svc Call-specific service instance
 * @return {String} Mock data
 */
function mock(svc) {
    var serviceID = svc.getConfiguration().getID();

    if (serviceID == ApiConstants.CRM_PROFILE_SERVICE) {
        serviceID = getCRMMockDataObjectID(svc);
    }

    // Look for a custom object with the same ID as the service
    var customMockObject = CustomObjectMgr.getCustomObject("ServiceMock", serviceID);

    if (customMockObject) { // Return mock data if found
        return customMockObject.getCustom()["mockedData"];
    }

    return null; // Return null if no mock data found
}

function getCRMMockDataObjectID(svc) {
    var httpMethod = svc.getRequestMethod();
    var svcID = svc.getConfiguration().getID();
    var isCouponCodeCall = svc.URL.indexOf("coupons/") != -1;
    var isCouponsListCall = !isCouponCodeCall && svc.URL.indexOf("coupons") != -1;
    var objID = "";

    switch (httpMethod) {
        case ApiConstants.HTTPMethodGET:
            objID = isCouponsListCall ? ".coupons.list" : (isCouponCodeCall ? ".coupon.detail" : ".member.get");
            break;
        case ApiConstants.HTTPMethodPOST:
            objID = ".coupon.redeem";
            break;
        case ApiConstants.HTTPMethodPATCH:
            objID = ".member.create";
            break;
        default:
            break;
    }

    return svcID + objID;
}


module.exports = {
    mock: mock
};
