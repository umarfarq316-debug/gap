"use strict";

var server = require("server");
server.extend(module.superModule);

server.append("Start", function (req, res, next) {
    var pageMetaHelper = require("*/cartridge/scripts/helpers/pageMetaHelper");
    var Resource = require("dw/web/Resource");

    var errorPageTitle = {};
    errorPageTitle.pageTitle = Resource.msg("page.not.found.error", "error", null);
    pageMetaHelper.setPageMetaData(req.pageMetaData, errorPageTitle);
    res.setViewData({errorPageTitle: errorPageTitle});

    return next();
});

module.exports = server.exports();
