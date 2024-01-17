/**
 * Tealium
 *
 * @module controllers/Tealium_utag
 */

var server = require("server");

var consentTracking = require("*/cartridge/scripts/middleware/consentTracking");
var tealiumHelper = require("*/cartridge/scripts/helpers/tealiumHelper");

/*
 * This code below is invoked from Commerce Cloud footer.isml via URLUtils call to the "RenderTealium" function.
 *
 *  <isinclude url="${URLUtils.url('Tealium_utag-RenderTealium',
 *   'title', request.pageMetaData.title,
 *   'pagecontexttype', ('pageContext' in this && !empty(pageContext)) ? ''+pageContext.type : null,
 *   'pagecontexttitle', ('pageContext' in this && !empty(pageContext)) ? ''+pageContext.title : null,
 *   'searchterm', request.httpParameterMap.q.stringValue,
 *   'searchresultscount', (!empty(pdict.ProductSearchResult) ? ''+pdict.ProductSearchResult.count : null),
 *   'productid', (!empty(pdict.Product) ? pdict.Product.ID : null),
 *   'pagecgid',  request.httpParameterMap.cgid.stringValue,
 *   'orderno', (!empty(pdict.Order) ? pdict.Order.orderNo : null)
 *  )}"/>
 *
 */
server.get("RenderTealium", consentTracking.consent, function (req, res, next) {
    var Site = require("dw/system/Site");
    var URLUtils = require("dw/web/URLUtils");

    var preferenceHelper = require("*/cartridge/scripts/helpers/preference");
    var JSONHelper = require("*/cartridge/scripts/helpers/json");

    var tealiumEnabledFlag = Site.getCurrent().getCustomPreferenceValue("tealium_enabled_flag");
    var tealiumAccount = preferenceHelper.getValue("tealium_account");
    var tealiumProfile = preferenceHelper.getValue("tealium_profile");
    var tealiumEnv = preferenceHelper.getValue("tealium_env");
    var tealiumCookiePreferences =  {
        CROSS_DOMAIN_URLS: preferenceHelper.getValue("tealium_cross_domain_urls"),
        REFERRERS: preferenceHelper.getBrandValueFromJson("tealium_referrers"),
        COOKIE_SYNC_HEADER_ENABLED: preferenceHelper.getValue("tealium_cookie_sync_header_enabled"),
        COOKIE_SYNC_HEADER_VALUE: preferenceHelper.getValue("tealium_cookie_sync_header"),
        PARTNER_COOKIE_URL: URLUtils.https("Tealium_utag-SetPartnerCookie").toString(),
        CROSS_DOMAIN_COOKIE_URL: URLUtils.url("Tealium_utag-SetCrossDomainCookie").toString(),
    };

    if (tealiumEnabledFlag && tealiumAccount && tealiumProfile) {
        var params = req.httpParameterMap;
        var tealiumDataLayer = tealiumHelper.buildDataLayer(params);
        var token = tealiumDataLayer.jwtToken;

        res.render("tealium/tealium_utag", {
            tealiumDataLayer : JSONHelper.stringify(tealiumDataLayer),
            tealiumAccount: tealiumAccount,
            tealiumProfile: tealiumProfile,
            tealiumEnv: tealiumEnv,
            cookiePreferences: tealiumCookiePreferences,
            jwtToken: token
        });
    } else {
        res.setContentType("text/html");
        res.print("<!-- Tealium not enabled -->");
    }

    return next();
});

/**
 * Tealium_utag-SetPartnerCookie : This endpoint is used to set the PARTNER cookie
 * @name Tealium/Tealium_utag-SetPartnerCookie
 * @function
 * @memberof Tealium_utag
 * @param {renders} - json
 * @param {serverfunction} - post
 */
server.post("SetPartnerCookie", function (req, res, next) {
    var cookieResponse = tealiumHelper.setPartnerCookie(req);
    res.json(cookieResponse);

    return next();
});

/**
 * Tealium_utag-SetCrossDomainCookie : This endpoint is used to set the other brand domain PARTNER cookie
 * @name Tealium/Tealium_utag-SetCrossDomainCookie
 * @function
 * @memberof Tealium_utag
 * @param {renders} - json
 * @param {serverfunction} - post
 */
server.post("SetCrossDomainCookie", function (req, res, next) {
    var params = req.httpParameterMap;
    var cookieResponse = { success: false };

    if (params != null && !empty(params) && params.url && params.url.stringValue) {
        var domainURL = params.url.submitted ? params.url.stringValue : "*";
        var sfResponse = res.base;

        sfResponse.addHttpHeader(sfResponse.ACCESS_CONTROL_ALLOW_ORIGIN, domainURL);
        sfResponse.addHttpHeader(sfResponse.ACCESS_CONTROL_ALLOW_CREDENTIALS, "true");
        sfResponse.addHttpHeader(sfResponse.ACCESS_CONTROL_ALLOW_METHODS, "POST");
        sfResponse.addHttpHeader(sfResponse.ACCESS_CONTROL_ALLOW_HEADERS, "content-type, *");

        // set the PARTNER cookie
        cookieResponse = tealiumHelper.setPartnerCookie(req);
    }

    res.json(cookieResponse);

    return next();
});

module.exports = server.exports();
