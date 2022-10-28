"use strict";

var server = require("server");

server.get("Show", function (req, res, next) {
    var system = require("dw/system/System");

    if (system.getInstanceType() === system.PRODUCTION_SYSTEM) {
        res.setStatusCode(404);
        res.render("error/notFound", {
            pageType: "Styleguide"
        });
    } else {
        const viewData = res.getViewData();
        const template = "/styleguide/styleguide";

        res.render(template, viewData);
    }

    next();
});

module.exports = server.exports();
