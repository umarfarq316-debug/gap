"use strict";

/**
 * @namespace NGCC
 */

var server = require("server");

/**
 * NGCC-renderNGCCScript
 */
server.get("renderNGCCScript", function (req, res, next) {
    var NGCCConfig = require("*/cartridge/scripts/helpers/chatbotNGCCHelper").getNGCCConfigData(req.querystring);

    res.render("/chatbot/chatbotNGCCScript", {
        NGCCConfig : NGCCConfig
    });

    next();
});

module.exports = server.exports();
