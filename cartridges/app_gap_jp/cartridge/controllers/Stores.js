"use strict";

var server = require("server");

server.extend(module.superModule);

server.append("Find", function (req, res, next) {
    var seoHelper = require("*/cartridge/scripts/helpers/seoHelper");
    seoHelper.getSeoPageTitle(req.pageMetaData, "stores.find");

    next();
});

module.exports = server.exports();
