"use strict";

var server = require("server");

server.extend(module.superModule);

server.append("RemoveProductLineItem", function (req, res, next) {
    var Resource = require("dw/web/Resource");
    var toastMessage = Resource.msg("product.removed.toast", "cart", null);

    res.json({
        message:toastMessage,
        success: true
    });

    return next();
});

module.exports = server.exports();
