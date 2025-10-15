
'use strict';

var server = require('server');
var URLUtils = require('dw/web/URLUtils');
var orderCancelHelper = require('*/cartridge/scripts/helpers/orderCancelHelper');
var Resource = require("dw/web/Resource");
var userLoggedIn = require("*/cartridge/scripts/middleware/userLoggedIn");
var Site = require('dw/system/Site');
 var Logger = require('dw/system/Logger');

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

    try {
        if (req.querystring.orderID) {
            var cancelReasonsPref = Site.current.getCustomPreferenceValue('cancelReasons');
            cancelReasonsPref = cancelReasonsPref ? JSON.parse(cancelReasonsPref) : [];

            var orderModel = orderHelpers.getOrderDetails(req);
            var email = customer.profile ? customer.profile.email : orderModel.customerEmail;
            if (empty(email)) {
                email = req.querystring.email || null;
            }
            res.render("account/orderCancelDetails", {
                order: orderModel,
                breadcrumbs: breadcrumbs,
                cancelReasons: cancelReasonsPref,
                email: email
            });
        } else {
            res.redirect(URLUtils.url("Order-Details", "orderID", req.querystring.orderID, 'email', email).toString());
        }
    } catch (error) {
        Logger.error("Error in cancelling the order: " + error.toString());
        res.redirect(URLUtils.url("Order-Details", "err", "01").toString());
        return next();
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
    var email = req.querystring.email || null;
    var release_id = "";

    try {
        if (!empty(orderNo) && !empty(lineItems)) {
            var orderCancelservice= orderCancelHelper.cancelOrdeItems(orderNo, lineItems,release_id);

            if (orderCancelservice.responseCode === 200) {
                res.json({
                    success: true,
                    redirectUrl: URLUtils.https('Order-Details', 'orderID', orderNo, 'email', email).toString(),	
                    response: orderCancelservice.object
                });
            } else {
                res.json({
                    success: false,
                    errorMsg: orderCancelservice.error.message,
                    redirectUrl: URLUtils.https('Order-Details', 'orderID', orderNo, 'email', email).toString()
                });
            }
        } else {
            res.json({
                success: false,
                redirectUrl: URLUtils.https('Order-Details', 'orderID', orderNo, 'email', email).toString()
            });
        }
    } catch (error) {
        Logger.error("Error in cancelling the order: " + error.toString());
        res.redirect(URLUtils.url("Order-Details", 'orderID', orderNo, 'email', email).toString());
        return next();
    }

    return next();
});

module.exports = server.exports();