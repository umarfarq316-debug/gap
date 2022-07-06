"use strict";

/* API Includes */
var CustomObjectMgr = require("dw/object/CustomObjectMgr");

/**
 * Retrieve fake data from mock custom object instead of calling a real service
 * @param  {dw.svc.Service} svc Call-specific service instance
 * @return {String} Mock data
 */
function mock(svc) {
    var serviceID = svc.getConfiguration().getID();
    // Look for a custom object with the same ID as the service
    var customMockObject = CustomObjectMgr.getCustomObject("ServiceMock", serviceID);

    if (customMockObject) { // Return mock data if found
        return customMockObject.getCustom()["mockedData"];
    }

    return null; // Return null if no mock data found
}


module.exports = {
    mock: mock
};
