"use strict";

/**
 * @namespace Account
 */

var server = require("server");
server.extend(module.superModule);

/**
 * Account-Header : The Account-Header endpoint is used as a remote include to include the login/account menu in the header
 * @name Base/Account-Header
 * @function
 * @memberof Account
 * @param {middleware} - server.middleware.include
 * @param {querystringparameter} - mobile - a flag determining whether or not the shopper is on a mobile sized screen this determines what isml template to render
 * @param {category} - sensitive
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.prepend("Header", function (req, res, next) {
    if (req.querystring.mobile) {
        var viewData = res.getViewData();
        var brandHelper = require("*/cartridge/scripts/helpers/brand");
        viewData.brandId = brandHelper.getActiveBrandId();
        viewData.mobileMenuContentID = req.currentCustomer.profile ? brandHelper.getContentId("hamburger-menu-registered") : brandHelper.getContentId("hamburger-menu-unregistered");
        res.setViewData(viewData);
    }
    next();
});

module.exports = server.exports();
