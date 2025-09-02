
'use strict';

var server = require('server');
var OrderMgr = require('dw/order/OrderMgr');
var URLUtils = require('dw/web/URLUtils');
var orderCancelHelper = require('*/cartridge/scripts/helpers/orderCancelHelper');
var Resource = require("dw/web/Resource");
var URLUtils = require("dw/web/URLUtils");
var csrfProtection = require("*/cartridge/scripts/middleware/csrf");
var consentTracking = require("*/cartridge/scripts/middleware/consentTracking");
var userLoggedIn = require("*/cartridge/scripts/middleware/userLoggedIn");
var Site = require('dw/system/Site');

server.get('Show', function (req, res, next) {
    var orderHelpers = require("*/cartridge/scripts/order/orderHelpers");

    var breadcrumbs = [
        {
            htmlValue: Resource.msg("dashboard.header.title", "account", null),
            url: URLUtils.url("Account-Show").toString()
        },
        {
            htmlValue: Resource.msg("link.header.order.history", "account", null),
            url: URLUtils.url("Order-History").toString()
        },
        {
            htmlValue: Resource.msg("page.title.order", "account", null),
            url: URLUtils.url("Account-Show").toString()
        }
    ];

    if (req.querystring.orderID) {
        var cancelReasonsPref = Site.current.getCustomPreferenceValue('cancelReasons');
        cancelReasonsPref = cancelReasonsPref ? JSON.parse(cancelReasonsPref) : [];

        var orderModel = orderHelpers.getOrderDetails(req);

        res.render("account/orderCancelDetails", {
            order: orderModel,
            breadcrumbs: breadcrumbs,
            cancelReasons:cancelReasonsPref
        });
    } else {
        res.redirect(URLUtils.url("Account-Show"));
    }
    next();
});


server.append(
    "Show",
    server.middleware.https,
    userLoggedIn.validateLoggedIn,
    function (req, res, next) {
        var viewData = res.getViewData();
        var order = viewData.order;
        var all = [];
        var unique = [];
        if (order && order.shipping && order.shipping.length > 0) {
            order.shipping.forEach(function (ship) {
                ship.packages.forEach(function (pack) {
                    pack.items.forEach(function (lineItem) {
                        lineItem.promotions.forEach(function (promo) {
                            all.push(promo);
                        });
                    });
                });
            });
        }
        if (all.length > 0) {
            unique = all.filter((item, index, ar) => ar.indexOf(item) === index);
        }
        viewData.promos = unique;
        res.setViewData(viewData.promos);
        next();
    }
);

server.get('Submit', function (req, res, next) {
    var orderNo = req.querystring.orderNo ? req.querystring.orderNo : null;
    var lineItems = req.querystring.line_items ? JSON.parse(req.querystring.line_items) : null;
    if (!empty(orderNo) && !empty(lineItems)) {
        var orderCancelservice= orderCancelHelper.cancelOrdeItems(orderNo, lineItems);

        if (orderCancelservice.responseCode === 200) {
            var order = OrderMgr.getOrder(orderNo);
            res.json({
                success: true,
                redirectUrl: URLUtils.https('Order-Details', 'orderID', order.orderNo, 'email', order.customerEmail).toString(),	
                response: orderCancelservice.object
            });
        } else {
            res.json({
                success: false,
                errorMsg: orderCancelservice.error.message,
                redirectUrl: URLUtils.https('Account-Show')
            });
        }
    } else {
        res.json({
            success: false,
            redirectUrl: URLUtils.https('Account-Show')
        });
    }

    return next();
});

module.exports = server.exports();