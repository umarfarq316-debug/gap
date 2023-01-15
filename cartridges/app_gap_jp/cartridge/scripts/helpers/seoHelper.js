"use strict";

function getSeoPageTitle(pageMetaData, pageTitle) {
    var Resource = require("dw/web/Resource");
    var brandHelper = require("*/cartridge/scripts/helpers/brand");
    var pageMetaHelper = require("*/cartridge/scripts/helpers/pageMetaHelper");

    var seoPageTitle = {};
    var activeBrandID = brandHelper.getActiveBrandId();
    var brandName = Resource.msg(activeBrandID ? "global.page.title." + activeBrandID : "global.page.title.gap", "common", null);
    var routeName = Resource.msg("global.page.title." + pageTitle, "common", null);
    seoPageTitle.pageTitle = brandName + " | " + routeName;
    pageMetaHelper.setPageMetaData(pageMetaData, seoPageTitle);
}

module.exports = {
    getSeoPageTitle : getSeoPageTitle
};
