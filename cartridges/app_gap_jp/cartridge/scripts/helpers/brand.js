"use strict";
/* global request */

var URLUtils = require("dw/web/URLUtils");
var Resource = require("dw/web/Resource");
var Site = require("dw/system/Site");

/**
 * Get Current Brand ID from session
 * @returns {String}
 */
function getActiveBrandId() {
    var brHostName = Site.current.preferences.custom.brHostName;
    if (session.custom.brand) {
        return session.custom.brand.toLowerCase();
    } else if (!empty(brHostName) && request.httpHost == brHostName) {
        return Resource.msg("global.brand.bananarepublic", "common", null);
    } else {
        return Resource.msg("global.brand.gap", "common", null);
    }
}

function isGAPBrand() {
    return session.custom.brand == Resource.msg("global.brand.gap", "common", null);
}

function getResourceMsg(key, bundleName) {
    return Resource.msg(key + "." + getActiveBrandId(), bundleName, null);
}

function getResourceMsgf(key, bundleName, param1, param2, param3) {
    return Resource.msgf(key + "." + getActiveBrandId(), bundleName, null, param1, param2, param3);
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

function getContentId(contentID) {
    var brandID = getActiveBrandId();
    if (!brandID) {
        return contentID;
    }
    var cid = contentID;
    var content = require("dw/content/ContentMgr").getContent(contentID + "-" + brandID);
    if (content && content.online) {
        cid = contentID + "-" + brandID;
    }
    return cid;
}

function getPageId(pageId) {
    var brandID = getActiveBrandId();
    if (!brandID) {
        return pageId;
    }
    return pageId + "-" + brandID;
}
/**
 * sets brand name with the help of host attribute from the request object
 */
function setBrandWithRequestHost() {
    var Site = require("dw/system/Site");
    var gapBrandName = Resource.msg("global.brand.gap", "common", null);
    var brBrandName = Resource.msg("global.brand.bananarepublic", "common", null);

    // Get whitelisted hostnames from site preferences
    // and split them into array
    // e.g. "www.gap.com,www.gap.eu,www.gapcanada.ca" => ["www.gap.com", "www.gap.eu", "www.gapcanada.ca"]
    var whitelistedHostnamesBR = Site.current.preferences.custom.whitelistedHostnamesBR;
    whitelistedHostnamesBR = whitelistedHostnamesBR && whitelistedHostnamesBR.replace(/\s/g, "").split(",");

    // Setting brand flag in session on hostname match
    if (Site.current.preferences.custom.enableBrandSwitchByHostname) {
        if (whitelistedHostnamesBR && whitelistedHostnamesBR.indexOf(request.httpHost) > -1) {
            session.custom.brand = brBrandName;
        } else {
            session.custom.brand = gapBrandName;
        }
    }
}

function setBrandInPageDesigner(context) {
    var renderParams = context.renderParameters;
    var renderParamsObj = renderParams ? require("*/cartridge/scripts/helpers/json").parse(renderParams) : null;
    var qString = renderParamsObj ? renderParamsObj.queryString : null;
    var brand = null;
    if (qString && qString.indexOf("&") == -1 && qString.indexOf("brand=") > -1) {
        brand = qString.split("brand=")[1];
    } else if (qString) {
        var elements = qString.split("&");
        elements.forEach(element => {
            if (element.indexOf("brand=") > -1) {
                brand = element.split("brand=")[1];
            }
        });
    }

    if (brand) {
        session.custom.brand = brand;
    } else if (!session.custom.brand) {
        session.custom.brand = Resource.msg("global.brand.gap", "common", null);
    }
    setBrandWithRequestHost();
}

function getBrandSpecificURL() {
    var Site = require("dw/system/Site");
    var activeBrand = getActiveBrandId();
    var argsArray = Array.prototype.slice.call(arguments);

    if (Site.current.preferences.custom.enableBrandSwitchByHostname) {
        return URLUtils.url.apply(null, argsArray);
    } else {
        argsArray = argsArray.concat(["brand", activeBrand]);

        return URLUtils.url.apply(null, argsArray);
    }
}

module.exports = {
    getActiveBrandId: getActiveBrandId,
    getResourceMsg: getResourceMsg,
    getResourceMsgf: getResourceMsgf,
    getBrandStyleSheet: getBrandStyleSheet,
    getBrandScript: getBrandScript,
    getBrandPath: getBrandPath,
    isGAPBrand: isGAPBrand,
    getContentId: getContentId,
    getPageId: getPageId,
    setBrandInPageDesigner: setBrandInPageDesigner,
    setBrandWithRequestHost: setBrandWithRequestHost,
    getBrandSpecificURL: getBrandSpecificURL
};
