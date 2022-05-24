"use strict";

var URLUtils = require("dw/web/URLUtils");
var Resource = require("dw/web/Resource");

/**
 * Get Current Brand ID from session
 * @returns {String}
 */
function getActiveBrandId() {
    return session.custom.brand ? session.custom.brand.toLowerCase() : null;
}

function isGAPBrand() {
    return session.custom.brand == Resource.msg("global.brand.gap", "common", null);
}

function getBrandStyleSheet() {
    return URLUtils.staticURL("css/" + getActiveBrandId() + ".css");
}

function getBrandScript() {
    return URLUtils.staticURL("js/" + getActiveBrandId() + ".js");
}

function getBrandPath(path) {
    var brandId = getActiveBrandId();
    if (path.indexOf(brandId) < 0) {
        path = path.replace("css/", "css/" + brandId + "/");
        path = path.replace("js/", "js/" + brandId + "/");
    }
    return path;
}

function getPageId(pageId) {
    var brandID = getActiveBrandId();
    if (!brandID) {
        return pageId;
    }
    return pageId + "-" + brandID;
}

module.exports = {
    getActiveBrandId: getActiveBrandId,
    getBrandStyleSheet: getBrandStyleSheet,
    getBrandScript: getBrandScript,
    getBrandPath: getBrandPath,
    isGAPBrand: isGAPBrand,
    getPageId: getPageId
};
