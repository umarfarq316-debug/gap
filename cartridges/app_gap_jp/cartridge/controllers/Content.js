"use strict";

/**
 * @namespace Content
 */

var server = require("server");

/**
 * Content-GetAssetContent : This endpoint is called to get brand specific content asset for querystring cid
 */
server.get("GetAssetContent", function (req, res, next) {
    var content = require("*/cartridge/scripts/helpers/content").getAsset(req.querystring.cid);
    res.json({
        markup: content && content.custom.body ? content.custom.body.markup : null
    });
    return next();
});

module.exports = server.exports();
