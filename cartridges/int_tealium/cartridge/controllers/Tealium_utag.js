/**
 * Tealium
 *
 * @module controllers/Tealium_utag
 */

var server = require("server");

var consentTracking = require("*/cartridge/scripts/middleware/consentTracking");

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
    var preferenceHelper = require("*/cartridge/scripts/helpers/preference");
    var JSONHelper = require("*/cartridge/scripts/helpers/json");
    var tealiumHelper = require("*/cartridge/scripts/helpers/tealiumHelper");

    var tealiumEnabledFlag = Site.getCurrent().getCustomPreferenceValue("tealium_enabled_flag");
    var tealiumAccount = preferenceHelper.getValue("tealium_account");
    var tealiumProfile = preferenceHelper.getValue("tealium_profile");
    var tealiumEnv = preferenceHelper.getValue("tealium_env");

    if (tealiumEnabledFlag && tealiumAccount && tealiumProfile) {
        var params = req.httpParameterMap;
        var tealiumDataLayer = tealiumHelper.buildDataLayer(params);

        res.render("tealium/tealium_utag", {
            tealiumDataLayer : JSONHelper.stringify(tealiumDataLayer),
            tealiumAccount: tealiumAccount,
            tealiumProfile: tealiumProfile,
            tealiumEnv: tealiumEnv
        });
    } else {
        res.setContentType("text/html");
        res.print("<!-- Tealium not enabled -->");
    }

    return next();
});

module.exports = server.exports();
