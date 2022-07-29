"use strict";

/**
 * @namespace Address
 */

var server = require("server");
server.extend(module.superModule);

/**
 * Address-Validate : This endpoint is used to verify the customer input address.
 * @name Address-Validate
 * @function
 * @memberof Address
 * @param {querystringparameter} - formType - a field represents the submitted form
 * @param {renders} - isml
 * @param {serverfunction} - post
 */
server.post("Validate", function (req, res, next) {
    var addressHelper = require("*/cartridge/scripts/helpers/addressHelper");

    var avsResponse = addressHelper.validate(req);
    res.json(avsResponse);

    next();
});

module.exports = server.exports();
