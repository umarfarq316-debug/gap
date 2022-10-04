"use strict";

/**
 * @namespace ContactUs
 */

var server = require("server");

server.extend(module.superModule);

/**
 * ContactUs-Landing : This endpoint is called to load contact us landing page
 * @name Base/ContactUs-Landing
 * @function
 * @memberof ContactUs
 * @param {renders} - isml
 * @param {serverfunction} - get
 */
server.append("Landing", function (req, res, next) {
    var BreadcrumbHelper = require("*/cartridge/scripts/helpers/breadcrumb");
    var BrandHelper = require("*/cartridge/scripts/helpers/brand");
    var ContentMgr = require("dw/content/ContentMgr");

    var viewData = res.getViewData();
    var contactUsContentAssetID = BrandHelper.getContentId("contact-us");
    var contactUsContentAsset = ContentMgr.getContent(contactUsContentAssetID);

    viewData.contactUsConfig = JSON.parse(contactUsContentAsset.custom.body);
    viewData.breadcrumbs = BreadcrumbHelper.getContactUsBreadcrumbs().reverse();
    res.setViewData(viewData);

    return next();
});

module.exports = server.exports();
