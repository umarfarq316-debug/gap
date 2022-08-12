"use strict";

/**
 * @namespace Order
 */

var server = require("server");

server.extend(module.superModule);

var Resource = require("dw/web/Resource");
var URLUtils = require("dw/web/URLUtils");
var csrfProtection = require("*/cartridge/scripts/middleware/csrf");

/**
 * Order-CreateAccount : This endpoint is invoked when a shopper has already placed an Order as a guest and then tries to create an account
 * @name Base/Order-CreateAccount
 * @function
 * @memberof Order
 * @param {middleware} - server.middleware.https
 * @param {middleware} - csrfProtection.validateAjaxRequest
 * @param {querystringparameter} - ID: Order ID
 * @param {httpparameter} - csrf_token - CSRF token
 * @param {category} - sensitive
 * @param {serverfunction} - post
 */
server.replace(
    "CreateAccount",
    server.middleware.https,
    csrfProtection.validateAjaxRequest,
    function (req, res, next) {
        var OrderMgr = require("dw/order/OrderMgr");
        var Logger = require("dw/system/Logger").getLogger("Account", "Registration");

        try {
            var order = OrderMgr.getOrder(req.querystring.ID, req.querystring.secureToken);

            // checks if order exists and if the UUID is the same as the one in the order
            // this is to prevent someone from creating an account for someone else by guessing the order ID and UUID
            // the UUID is a unique string generated when the order is placed
            if (order && order.customer.ID == req.currentCustomer.raw.ID
                    && order.getUUID() == req.querystring.UUID) {
                var profileForm = server.forms.getForm("profile");

                // copies customer info from order to profile form
                profileForm.customer.firstname.value = order.billingAddress.firstName;
                profileForm.customer.lastname.value = order.billingAddress.lastName;
                profileForm.customer.email.value = order.customerEmail;
                profileForm.customer.postalCode.value = order.billingAddress.postalCode;

                res.json({
                    success: true,
                    redirectUrl: URLUtils.url("Login-Show", "action", "register").toString()
                });

                return next();
            }
        } catch (error) {
            Logger.error(error.message + " : " + error.stack);
        }

        // error response, if account creation fails
        res.json({
            error: [Resource.msg("error.message.unable.to.create.account", "login", null)]
        });

        return next();
    }
);

module.exports = server.exports();
