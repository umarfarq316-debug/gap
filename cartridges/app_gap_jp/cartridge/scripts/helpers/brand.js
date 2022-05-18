"use strict";

/**
 * Get Current Brand ID from session
 * @returns {String}
 */
function getActiveBrandId() {
    return session.custom.brand ? session.custom.brand.toLowerCase() : null;
}

function getBrandStyleSheet() {
    return require("dw/web/URLUtils").staticURL("css/" + getActiveBrandId() + ".css");
}

function getBrandScript() {
    return require("dw/web/URLUtils").staticURL("js/" + getActiveBrandId() + ".js");
}

function getBrandPath(path) {
    var brandId = getActiveBrandId();
    if (path.indexOf(brandId) < 0) {
        path = path.replace("css/", "css/" + brandId + "/");
        path = path.replace("js/", "js/" + brandId + "/");
    }
    return path;
}

module.exports = {
    getActiveBrandId: getActiveBrandId,
    getBrandStyleSheet: getBrandStyleSheet,
    getBrandScript: getBrandScript,
    getBrandPath: getBrandPath
};
