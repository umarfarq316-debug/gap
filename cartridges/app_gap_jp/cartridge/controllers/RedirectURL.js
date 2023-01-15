"use strict";

var server = require("server");
server.extend(module.superModule);

server.append("Start", function (req, res, next) {
    var seoHelper = require("*/cartridge/scripts/helpers/seoHelper");
    seoHelper.getSeoPageTitle(req.pageMetaData, "notFound.404error");

    return next();
});

module.exports = server.exports();
