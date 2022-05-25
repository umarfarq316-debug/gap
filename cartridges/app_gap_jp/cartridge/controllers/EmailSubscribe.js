"use strict";

/**
 * @namespace EmailSubscribe
 */

var server = require("server");
server.extend(module.superModule);

var csrfProtection = require("*/cartridge/scripts/middleware/csrf");

/**
 * Checks if the email value entered is correct format
 * @param {string} email - email string to check if valid
 * @returns {boolean} Whether email is valid
 */
function validateEmail(email) {
    var regex = /^[\w.%+-]+@[\w.-]+\.[\w]{2,6}$/;
    return regex.test(email);
}

/**
 * EmailSubscribe-Subscribe : The EmailSubscribe-Subscribe enpoint allows the shopper to submit their eamil address to be added to a mailing list. OOB SFRA does not have a mailing list feature however this endpoint call a hook would allow for a customer to easily allow for custiomization
 * @name Base/EmailSubscribe-Subscribe
 * @function
 * @memberof EmailSubscribe
 * @param {httpparameter} - emailId - Input field, The shopper"s email address
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - post
 */
server.replace("Subscribe", server.middleware.https, csrfProtection.validateAjaxRequest, function (req, res, next) {
    var Resource = require("dw/web/Resource");

    var email = req.form.emailId;
    var isValidEmailId;
    if (email) {
        isValidEmailId = validateEmail(email);

        if (isValidEmailId) {
            // We will store the email subscribe through API in later sprint.
            //hooksHelper("app.mailingList.subscribe", "subscribe", [email], function () {});
            res.json({
                success: true,
                msg: Resource.msg("subscribe.email.success", "homePage", null)
            });
        } else {
            res.json({
                error: true,
                msg: Resource.msg("subscribe.email.invalid", "homePage", null)
            });
        }
    } else {
        res.json({
            error: true,
            msg: Resource.msg("subscribe.email.invalid", "homePage", null)
        });
    }

    next();
});

module.exports = server.exports();
