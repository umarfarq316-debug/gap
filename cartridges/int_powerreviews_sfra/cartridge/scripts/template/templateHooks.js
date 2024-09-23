"use strict";

/* global request */

var ISML = require("dw/template/ISML");
var PowerReviews = require("*/cartridge/scripts/lib/libPowerReviews");

/**
 * Should be executed after page footer
 * Renders a powerreviews/include template. No value return is expected.
 */
function afterFooter(pdict) {
    var libPR = new PowerReviews(request.locale);

    if (libPR.getOnlineStatus()) {
        if (libPR.isPageAllowed(pdict.action) || (!empty(pdict.page) && libPR.isPageAllowed(pdict.page.ID))) {
            ISML.renderTemplate("powerreviews/include", {
                libPR: libPR
            });
        }
    }
}

exports.afterFooter = afterFooter;
